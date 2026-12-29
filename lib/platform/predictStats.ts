import type { ProfileHistoryRound } from "./playerRoundsRows";
import { roundWeightAt, seeded, type WeightFocus } from "./predictModel";
import { weatherStats } from "./predictWeather";

function normal(rand: () => number) { let u = 0; while (u === 0) u = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand()); }
import type { PlayerLine, TripSetup } from "./predictBets";
import type { PlayerCard } from "./predictHoles";

/**
 * Golf Trip → Predict: over / unders on each player's greens in regulation, fairways hit and putts — for one round or
 * the whole trip. Each player's rates come from their own holes (greens hit %, fairways hit % on par 4s and 5s, putts
 * per hole), blended with typical numbers for their handicap when they have little history; then the holes still to
 * play are simulated. Holes already played (live) count as real. Old Maroon rounds recorded only hits, so in a round
 * that recorded any hit, a blank counts as a miss (same rule as the Stats tab).
 */

export type StatKey = "gir" | "fairways" | "putts" | "threePutts";
export const STAT_LABELS: Record<StatKey, string> = { gir: "Greens", fairways: "Fairways", putts: "Putts", threePutts: "3-Putts" };

export interface Rates { gir: number; fairway: number; putts: number[] /* chance of 1, 2, 3, 4+ putts */ }
/** A player the server has no card for: nothing tapped, still open. */
const NO_CARD: Pick<PlayerCard, "greens" | "fairways" | "putts" | "closed"> = { greens: [], fairways: [], putts: [], closed: false };
const PRIOR_HOLES = 54;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Typical numbers for a handicap: scratch ≈ 67% greens, 62% fairways, 29.5 putts; a 20 ≈ 21% greens, 46% fairways, 34 putts. */
export function typicalRates(index: number): Rates {
  const h = clamp(index, -4, 36);
  const avgPutts = 1.64 + 0.0125 * h;
  const three = clamp(0.03 + 0.004 * h, 0.01, 0.25), one = clamp(0.36 - 0.6 * (avgPutts - 1.64), 0.15, 0.45);
  // Greens (owner audit 2026-12-03): −2.3% a handicap stroke to a 20, then −1% (a 30 hits ~2 greens, not 0.7).
  const gir = h <= 20 ? 0.67 - 0.023 * h : 0.21 - 0.01 * (h - 20);
  return { gir: clamp(gir, 0.04, 0.8), fairway: clamp(0.62 - 0.008 * h, 0.25, 0.75), putts: [one, 1 - one - three - 0.005, three, 0.005] };
}

/** A player's rates: their own holes (where recorded) blended with the typical rates for their handicap. */
export function playerRates(rounds: ProfileHistoryRound[], index: number | null, asOf: number = Date.now(),
  /** The trip round's course and the trip (owner 2026-12-17): see roundWeightAt. */ focus: WeightFocus | null = null): Rates {
  const prior = typicalRates(index ?? 18);
  let girHits = 0, girHoles = 0, fwHits = 0, fwHoles = 0;
  const putts = [0, 0, 0, 0];
  for (const r of rounds) {
    const legacy = r.source === "legacy";
    const greensTracked = !legacy || r.holes.some((h) => h.green);
    const fairwaysTracked = !legacy || r.holes.some((h) => h.fairway);
    const w = roundWeightAt(r, asOf, focus); // newer rounds count more (2026-12-15); same course and this trip 3x (2026-12-17)
    for (const h of r.holes) {
      const green = h.green ?? (legacy && greensTracked ? "miss" : null);
      if (green) { girHoles += w; if (green === "center") girHits += w; }
      const fairway = h.par === 3 ? null : h.fairway ?? (legacy && fairwaysTracked ? "miss" : null);
      if (fairway) { fwHoles += w; if (fairway === "center") fwHits += w; }
      if (h.putts != null) putts[Math.min(3, Math.max(0, h.putts - 1))] += w;
    }
  }
  const blend = (hits: number, n: number, p: number) => (hits + p * PRIOR_HOLES) / (n + PRIOR_HOLES);
  const puttHoles = putts.reduce((a, b) => a + b, 0);
  return {
    gir: blend(girHits, girHoles, prior.gir),
    fairway: blend(fwHits, fwHoles, prior.fairway),
    putts: putts.map((c, i) => (c + prior.putts[i] * PRIOR_HOLES) / (puttHoles + PRIOR_HOLES)),
  };
}

/** Each player's over / under on a stat, for round `round` (0-based) or the whole trip. */
/** `scope`: one round, the trip, or several rounds (a Day, owner 2026-12-08). */
/** `held`: lines someone has a bet on (owner 2026-12-29), priced even when they'd no longer be offered. */
export function statLines(setup: TripSetup, scope: number | number[] | "trip", sims = 4000, seed = 3, held: (stat: StatKey, id: string) => number[] = () => []): Record<StatKey, PlayerLine[]> {
  const out: Record<StatKey, PlayerLine[]> = { gir: [], fairways: [], putts: [], threePutts: [] };
  for (const { player, known, samples, blank, most, finished, closed } of statSamples(setup, scope, sims, seed)) for (const key of Object.keys(out) as StatKey[]) {
    const line = evenLine(samples[key], known[key]);
    const lines = lineRange(samples[key], known[key], line, held(key, player.id));
    // Every hole played, some never tapped (owner 2026-12-29): until the card is submitted they can still be filled in;
    // after that the bet pays only if the blanks can't change it, else the coins come back.
    const over = (l: number) => known[key] > l ? 1 : known[key] + most[key] < l ? 0 : 0.5;
    const final = finished && blank[key] > 0 && closed;
    out[key].push({ id: player.id, name: player.name, line, over: final ? over(line) : samples[key].filter((v) => v > line).length / sims, count: known[key], lines: final ? lines.map((l) => ({ ...l, over: over(l.line) })) : lines,
      ...(finished && blank[key] > 0 && !closed ? { open: true as const } : {}) });
  }
  return out;
}

/** Each player's simulated stat totals for the rounds in `scope` (run s of every player is one shared run). */
export function statSamples(setup: TripSetup, scope: number | number[] | "trip", sims = 4000, seed = 3) {
  // The trip's stats leave out rounds that can't count for handicap (owner 2026-12-07: shared-ball formats).
  // …and rounds with stats off (owner 2026-12-09).
  const counts = (i: number) => setup.rounds[i]?.ownBall !== false && setup.rounds[i]?.stats !== false;
  const rounds = scope === "trip" ? setup.rounds.map((_, i) => i).filter(counts)
    : Array.isArray(scope) ? scope.filter(counts) : [scope];
  const keys: StatKey[] = ["gir", "fairways", "putts", "threePutts"];
  const out: { player: TripSetup["players"][number]; known: Record<StatKey, number>; samples: Record<StatKey, number[]>;
    /** Played holes where nothing was tapped, the most they could add, whether every hole is played, and whether every card with blanks is submitted. */
    blank: Record<StatKey, number>; most: Record<StatKey, number>; finished: boolean; closed: boolean }[] = [];
  for (const [index, player] of setup.players.entries()) {
    // Each player's own random numbers (owner 2026-12-07): another player's holes can't shift their stat odds.
    const rand = seeded(seed * 7919 + (index + 1) * 104729);
    const baseRates = player.rates ?? playerRates(player.rounds, player.handicapIndex);
    // Holes already played count as what the player tapped (owner 2026-12-29; it was guessed from the score). A hole with
    // nothing tapped is played out like the ones left. The sample trip has no taps: there it's still guessed.
    const known: Record<StatKey, number> = { gir: 0, fairways: 0, putts: 0, threePutts: 0 };
    const blank = { ...known }, most = { ...known };
    let finished = true, closed = true;
    const left: { par: number; round: number; need: Record<"gir" | "fairways" | "putts", boolean> }[] = []; // holes still to play (or never tapped)
    const every = { gir: true, fairways: true, putts: true };
    for (const r of rounds) setup.rounds[r].course.par.forEach((par, h) => {
      const strokes = setup.live?.holes?.[player.id]?.[r]?.[h];
      const card = setup.live?.cards ? setup.live.cards[player.id]?.[r] ?? NO_CARD : null;
      if (strokes == null) { finished = false; left.push({ par, round: r, need: every }); }
      else if (card) {
        const green = card.greens[h] ?? null, fairway = par === 3 ? 0 : card.fairways[h] ?? null, putts = card.putts[h] ?? null;
        known.gir += green ?? 0; known.fairways += fairway ?? 0; known.putts += putts ?? 0; known.threePutts += putts !== null && putts >= 3 ? 1 : 0;
        const need = { gir: green === null, fairways: fairway === null, putts: putts === null };
        if (need.gir) { blank.gir++; most.gir++; }
        if (need.fairways) { blank.fairways++; most.fairways++; }
        if (need.putts) { blank.putts++; blank.threePutts++; most.putts += strokes; most.threePutts++; }
        if (need.gir || need.fairways || need.putts) { left.push({ par, round: r, need }); if (!card.closed) closed = false; }
      } else { known.gir += strokes <= par ? 1 : 0; known.fairways += par !== 3 && strokes <= par ? 1 : 0; known.putts += strokes <= par - 1 ? 1 : 2; }
    });
    const samples: Record<StatKey, number[]> = { gir: [], fairways: [], putts: [], threePutts: [] };
    for (let s = 0; s < sims; s++) {
      const count = { ...known };
      // The day's form (owner audit 2026-12-03): a bad day = fewer greens and fairways, more 3-putts; a good one the reverse.
      const form: number[] = []; for (const r of rounds) form[r] = Math.max(-2.5, Math.min(2.5, normal(rand)));
      for (const { par, round, need } of left) {
        const z = form[round];
        // That round's course rates when they've played it (owner 2026-12-17).
        const rates = player.roundRates?.[round] ?? baseRates;
        const wx = weatherStats(setup.rounds[round].course.weather); // wind / rain cost greens and fairways (owner 2026-12-17)
        if (rand() < clamp(rates.gir * wx.hit * (1 - 0.2 * z), 0.01, 0.95) && need.gir) count.gir++;
        if (par !== 3 && rand() < clamp(rates.fairway * wx.hit * (1 - 0.12 * z), 0.05, 0.95) && need.fairways) count.fairways++;
        const one = rates.putts[0] * clamp(1 - 0.15 * z, 0.3, 1.7), three = rates.putts[2] * wx.threePutt * clamp(1 + 0.35 * z, 0.2, 2.5), four = rates.putts[3];
        const u = rand(), putts = u < one ? 1 : u < 1 - three - four ? 2 : u < 1 - four ? 3 : 4;
        if (!need.putts) continue;
        count.putts += putts;
        if (putts >= 3) count.threePutts++;
      }
      for (const key of keys) samples[key].push(count[key]);
    }
    out.push({ player, known, samples, blank, most, finished, closed });
  }
  return out;
}

/** How many of `sorted` (smallest first) are above `x`, by binary search (the odds count thousands of runs per line). */
export function countAbove(sorted: number[], x: number): number {
  let lo = 0, hi = sorted.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (sorted[mid] > x) hi = mid; else lo = mid + 1; }
  return sorted.length - lo;
}
const sortedCopy = (samples: number[]) => Float64Array.from(samples).sort() as unknown as number[];

/** The half-number line (at least what's already been made + 0.5) where over / under is closest to 50 / 50. */
export function evenLine(samples: number[], floor: number): number {
  const sorted = sortedCopy(samples);
  const mid = sorted[Math.floor(sorted.length / 2)];
  let best = Math.max(floor + 0.5, mid + 0.5), gap = Infinity;
  for (let line = Math.max(floor + 0.5, mid - 3.5); line <= mid + 3.5; line += 1) {
    const over = countAbove(sorted, line) / sorted.length;
    if (Math.abs(over - 0.5) < gap) { gap = Math.abs(over - 0.5); best = line; }
  }
  return best;
}

/**
 * Every .5 line a player's Over / Under can be moved to (owner 2026-12-02/03): one apart, from about 98% over down to
 * about 2% over, plus always at least 2 lines above the 50 / 50 one (the long shot, e.g. 2 doubles for a low handicap),
 * never below what's already been made (`floor` + 0.5), always including the 50 / 50 `center` line. Each with its over chance.
 */
/** `held`: lines someone has a bet on, always kept (owner 2026-12-29: a line that dropped off left its bets unpaid). */
export function lineRange(samples: number[], floor: number, center: number, held: number[] = []): { line: number; over: number }[] {
  const sorted = sortedCopy(samples);
  const over = (line: number) => countAbove(sorted, line) / sorted.length;
  const lines: { line: number; over: number }[] = [];
  for (let line = center; line - 1 >= floor + 0.5 && over(line - 1) <= 0.98; line -= 1) lines.unshift({ line: line - 1, over: over(line - 1) });
  lines.push({ line: center, over: over(center) });
  for (let line = center + 1, extra = 0; over(line) >= 0.02 || extra < 2; line += 1, extra++) lines.push({ line, over: over(line) });
  const extra = held.filter((h) => !lines.some((l) => l.line === h));
  return extra.length ? [...lines, ...extra.map((line) => ({ line, over: over(line) }))].sort((a, b) => a.line - b.line) : lines;
}

/**
 * A Greens, Fairways & Putts bet whose round(s) had stats switched off after it was placed (owner 2026-12-09: "cancelled
 * and the coins given back"). Keys: `roundStats:<round>:…` (0-based round), `roundStats:s<round>:…` (a Session),
 * `roundStats:d<day>:…` (a Day: every round that day off), `tripStats:…` (every round off).
 */
export function statsBetCancelled(key: string, rounds: Pick<TripSetup["rounds"][number], "stats" | "ownBall" | "day">[]): boolean {
  const parts = key.split(":"), bet = parts[0].split("@")[0];
  const off = (r: number) => rounds[r] !== undefined && rounds[r].stats === false;
  if (bet === "tripStats") return rounds.length > 0 && rounds.every((r) => r.stats === false || r.ownBall === false);
  if (bet !== "roundStats") return false;
  const scope = parts[1] ?? "";
  if (/^\d+$/.test(scope)) return off(Number(scope));
  const session = scope.match(/^s(\d+)$/);
  if (session) return off(Number(session[1]));
  const day = scope.match(/^d(\d+)$/);
  if (day) { const that = rounds.flatMap((r, i) => r.day === Number(day[1]) ? [i] : []); return that.length > 0 && that.every((i) => off(i) || rounds[i].ownBall === false); }
  return false;
}
