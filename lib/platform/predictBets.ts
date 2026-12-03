import type { ProfileHistoryRound } from "./playerRoundsRows";
import { buildPlayerModel, simulateTrip, type CourseSetup, type LiveScores, type PlayerModel, type SimResult } from "./predictModel";
import { courseHandicap, strokesReceived } from "./roundGames";
import { countAbove, evenLine as nearMiddleLine, lineRange, statLines, type Rates, type StatKey } from "./predictStats";

/**
 * Golf Trip → Predict: the bet catalogue (owner list 2026-10-11) and each bet's odds, all read off one Monte Carlo run
 * of the trip (lib/platform/predictModel.ts). Odds come only from the model (owner decision 2026-10-11): before the trip
 * from history, then re-run with the live scores locked in (`setup.live`), so they move with play, not with bets. Team matches are played hole by hole: singles = each player,
 * four-ball = best ball; scramble / alternate shot / shamble / Chapman are approximated as best ball.
 */

export type BetCategory = "Winners" | "Scoring" | "Props" | "Today";
export const BET_CATEGORIES: BetCategory[] = ["Winners", "Scoring", "Props", "Today"];
export type BetId = "teamWinner" | "teamSpread" | "individualWinner" | "topPointEarner" | "bottomPointEarner"
  | "lowTotal" | "lowRound" | "highTotal" | "highRound" | "birdies" | "doubles" | "holeInOne" | "matchMargin" | "todayMatches"
  | "roundBirdies" | "roundDoubles" | "roundStats" | "tripStats" | "roundScore" | "tripScore"
  | "winMargin" | "topThree" | "lastPlace" | "headToHead" | "lowRoundToday" | "frontNine" | "backNine";

export interface BetDef { id: BetId; category: BetCategory; title: string; blurb: string; teamOnly: boolean }
export const BETS: BetDef[] = [
  { id: "teamWinner", category: "Winners", title: "Team Winner", blurb: "Which team finishes with the most points.", teamOnly: true },
  { id: "teamSpread", category: "Winners", title: "Team Winner Spread", blurb: "Winning margin in points, with a slider for alternate spreads.", teamOnly: true },
  { id: "individualWinner", category: "Winners", title: "Individual Winner", blurb: "Lowest total score for the trip.", teamOnly: false },
  { id: "winMargin", category: "Winners", title: "Winning Margin", blurb: "How many strokes the Individual Winner wins by.", teamOnly: false },
  { id: "topThree", category: "Winners", title: "Top 3 Finish", blurb: "Does each player finish top 3 in the individual standings?", teamOnly: false },
  { id: "lastPlace", category: "Winners", title: "Last Place", blurb: "Who finishes last in the individual standings.", teamOnly: false },
  { id: "headToHead", category: "Winners", title: "Head To Head", blurb: "Pick two players: who shoots lower.", teamOnly: false },
  { id: "topPointEarner", category: "Winners", title: "Highest Point Earner", blurb: "Who wins the most match points.", teamOnly: true },
  { id: "bottomPointEarner", category: "Winners", title: "Lowest Point Earner", blurb: "Who wins the fewest match points.", teamOnly: true },
  { id: "lowTotal", category: "Scoring", title: "Lowest Total To Par", blurb: "Best gross score to par over the whole trip.", teamOnly: false },
  { id: "lowRound", category: "Scoring", title: "Lowest Round Of The Trip", blurb: "Will anyone shoot under each line in a single round?", teamOnly: false },
  { id: "highTotal", category: "Scoring", title: "Highest Total To Par", blurb: "Will the worst trip total go over each line?", teamOnly: false },
  { id: "highRound", category: "Scoring", title: "Highest Round To Par", blurb: "Will anyone's worst round go over each line?", teamOnly: false },
  { id: "tripScore", category: "Scoring", title: "Player Score (Trip)", blurb: "Each player's score to par for the whole trip: over or under their line.", teamOnly: false },
  { id: "birdies", category: "Props", title: "Birdies", blurb: "Most or fewest birdies (or better) on the trip.", teamOnly: false },
  { id: "doubles", category: "Props", title: "Doubles Or Worse", blurb: "Most or fewest double bogeys or worse on the trip.", teamOnly: false },
  { id: "holeInOne", category: "Props", title: "Hole In One", blurb: "Does anyone make an ace on the trip?", teamOnly: false },
  { id: "matchMargin", category: "Props", title: "Largest Match Margin", blurb: "How big the biggest win in any match will be: pick the margin.", teamOnly: true },
  { id: "tripStats", category: "Props", title: "Greens, Fairways & Putts (Trip)", blurb: "Each player's greens hit, fairways hit or putts for the whole trip: over or under their line.", teamOnly: false },
  { id: "todayMatches", category: "Today", title: "Today's Matches", blurb: "Odds for each of today's matches, updated hole by hole.", teamOnly: true },
  { id: "roundBirdies", category: "Today", title: "Birdies This Round", blurb: "Each player's birdies (or better) this round: over or under their line.", teamOnly: false },
  { id: "roundDoubles", category: "Today", title: "Doubles Or Worse This Round", blurb: "Each player's doubles or worse this round: over or under their line.", teamOnly: false },
  { id: "lowRoundToday", category: "Today", title: "Low Round Today", blurb: "Who shoots the best round today.", teamOnly: false },
  { id: "frontNine", category: "Today", title: "Front 9 Score", blurb: "Each player's score on holes 1–9 today: over or under their line.", teamOnly: false },
  { id: "backNine", category: "Today", title: "Back 9 Score", blurb: "Each player's score on holes 10–18 today: over or under their line.", teamOnly: false },
  { id: "roundScore", category: "Today", title: "Player Score This Round", blurb: "Each player's strokes this round: over or under their line.", teamOnly: false },
  { id: "roundStats", category: "Today", title: "Greens, Fairways & Putts This Round", blurb: "Each player's greens hit, fairways hit or putts this round: over or under their line.", teamOnly: false },
];
export const betDef = (id: BetId) => BETS.find((b) => b.id === id)!;
/** Where a market's pools live: the bet, plus "@net" / "@gross" for the other-way version on a net trip. */
export const marketKey = (market: Pick<Market, "bet" | "variant">) => market.variant ? `${market.bet}@${market.variant}` : market.bet;
/** Bets that come both ways on a net trip. */
export const NET_GROSS_BETS: BetId[] = ["individualWinner", "lowTotal", "lowRound", "highTotal", "highRound", "tripScore", "roundScore"];
/** Bets an organizer can turn on for this trip (team bets need a team competition). */
export const betAllowed = (id: BetId, teamEvent: boolean) => teamEvent || !betDef(id).teamOnly;

/**
 * `model` / `rates`: the player's profile already built on the server from all their rounds (predictProfiles.ts), so
 * phones get the numbers without anyone's rounds; when set, `rounds` can be empty.
 */
export interface TripPlayer { id: string; name: string; team: 0 | 1 | null; rounds: ProfileHistoryRound[]; handicapIndex: number | null; model?: PlayerModel; rates?: Rates }
/** `net`: handicap strokes come off on the hardest holes before holes are compared (net match play). */
export interface TripMatch { left: string[]; right: string[]; points: number; nassau: boolean; net?: boolean }
export interface TripRound { course: CourseSetup; /** Empty = stroke play (no matches this round). */ matches: TripMatch[] }
/** Real scores so far, by player id: `holes[id][round][hole]` (null = not played) and finished rounds' totals. */
export interface TripLive { holes?: Record<string, (number | null)[][]>; roundTotals?: Record<string, (number | null)[]> }
/** `currentRound`: today's round (0-based) for the Today tab; unset = the first round. `net`: a net trip (scoring bets also come net). */
export interface TripSetup { players: TripPlayer[]; rounds: TripRound[]; teamNames: [string, string]; teamEvent: boolean; live?: TripLive; currentRound?: number; net?: boolean }

export interface Outcome { id: string; label: string; chance: number }
export interface LadderLine { label: string; line: number; chance: number }
/**
 * `variant` (owner 2026-12-02): on a net trip, a scoring bet also comes the other way (net, or gross for Individual
 * Winner, which is net by default). Its pools get their own keys (`marketKey`); the card switches Gross | Net.
 */
export type Market = MarketBody & { variant?: "net" | "gross" };
type MarketBody =
  | { bet: BetId; kind: "outcomes"; outcomes: Outcome[] }
  | { bet: BetId; kind: "twoSided"; most: Outcome[]; least: Outcome[] }
  | { bet: BetId; kind: "ladder"; lines: LadderLine[] }
  | { bet: BetId; kind: "spread"; teams: [string, string]; lines: { spread: number; chanceA: number }[]; defaultSpread: number }
  | { bet: BetId; kind: "yesNo"; chance: number }
  | { bet: BetId; kind: "matches"; round: number; matches: TodayMatch[] }
  /** `round`: null = the whole trip. */
  | { bet: BetId; kind: "playerLines"; round: number | null; rows: PlayerLine[]; /** Shown to par (owner 2026-12-03): the par to take off each line. */ par?: number }
  /** `round`: null = the whole trip. */
  | { bet: BetId; kind: "statLines"; round: number | null; stats: Record<StatKey, PlayerLine[]> }
  /** Each player: chance of Yes (e.g. finishes top 3). */
  | { bet: BetId; kind: "playerYesNo"; rows: { id: string; name: string; chance: number }[] }
  /** Every pair of players, today (`round`) and for the trip. */
  | { bet: BetId; kind: "headToHead"; round: number; pairs: HeadToHeadPair[] };

/**
 * Two players, who shoots lower (owner 2026-12-03): `spread` = strokes added to A's side (−1.5 = A must win by 2+);
 * `chanceA` = A covers. Every line ends in .5, so no ties. Net on a net trip.
 */
export interface HeadToHeadPair { a: string; b: string; names: [string, string]; today: SpreadLine[]; trip: SpreadLine[] }
export interface SpreadLine { spread: number; chanceA: number }

/** One player's over / under for this round: the half-number line closest to 50 / 50, and the chance of going over. */
/** `line` / `over` = the 50 / 50 line; `lines` = every .5 line on the Over / Under wheel (includes `line`). */
export interface PlayerLine { id: string; name: string; line: number; over: number; count: number; lines: { line: number; over: number }[]; /** Par of the holes `count` was made on (lines shown to par). */ parSoFar?: number }

/** A line or score shown to par: "+12.5", "-0.5", "E". */
export const toParText = (n: number) => n === 0 ? "E" : n > 0 ? `+${n}` : String(n);

/** One of today's matches: each side's players, where it stands from the real holes, and [left wins, halved, right wins]. */
export interface TodayMatch { left: string; right: string; status: string; chances: [number, number, number] }

/** One in 12,500 per par-3 tee shot: the usual figure for an average amateur. */
export const ACE_CHANCE_PER_PAR3 = 1 / 12500;

/** Any ace on the trip: already made = 1; otherwise 1 in 12,500 for every par-3 tee shot still to be played. */
export function holeInOneChance(setup: TripSetup): number {
  let shotsLeft = 0;
  for (const player of setup.players) setup.rounds.forEach((round, r) => {
    const played = setup.live?.holes?.[player.id]?.[r];
    const finished = setup.live?.roundTotals?.[player.id]?.[r] != null;
    round.course.par.forEach((par, h) => {
      const strokes = played?.[h];
      if (par !== 3) return;
      if (strokes === 1) shotsLeft = -Infinity;
      else if (strokes == null && !finished) shotsLeft++;
    });
  });
  return shotsLeft === -Infinity ? 1 : 1 - (1 - ACE_CHANCE_PER_PAR3) ** shotsLeft;
}

/** Splits wins evenly between everyone tied for the best value (`better(a, b)` true when a beats b). */
function shareWins(values: number[], pickLow: boolean, wins: number[]) {
  const best = pickLow ? Math.min(...values) : Math.max(...values);
  const tied = values.flatMap((v, i) => v === best ? [i] : []);
  for (const i of tied) wins[i] += 1 / tied.length;
}

/** Up to `count` evenly spaced whole-number lines where the yes chance is between 5% and 95%. */
/**
 * Largest match margin as separate results, each with its chance (they add up to 1), smallest first: "2&1 or smaller",
 * then one row per margin that can happen (m up with m - 1 to play: "5&4"), until what's left is under 2%, which is one
 * last row ("X or bigger", or just "X" when nothing bigger can happen: a decided margin is a single exact row).
 */
export function marginOutcomes(maxLead: number[]): Outcome[] {
  const n = maxLead.length || 1, share = (test: (m: number) => boolean) => maxLead.filter(test).length / n;
  const label = (m: number) => `${m}&${m - 1}`;
  const rows: Outcome[] = [{ id: "margin:2-", label: "2&1 or smaller", chance: share((m) => m <= 2) }];
  let m = 3;
  for (; m < 9 && share((x) => x > m) >= 0.02; m++) if (share((x) => x === m) > 0) rows.push({ id: `margin:${m}`, label: label(m), chance: share((x) => x === m) });
  rows.push({ id: `margin:${m}+`, label: share((x) => x > m) > 0 ? `${label(m)} or bigger` : label(m), chance: share((x) => x >= m) });
  return rows.filter((r) => r.chance > 0);
}

/** The ladder's wheel lines (owner 2026-12-02): every .5 line (no ties) between about 5% and 95% likely, one apart. */
function ladderLines(samples: number[], under: boolean): number[] {
  const sorted = Float64Array.from(samples).sort() as unknown as number[];
  // .5 lines never equal a score, so "under" = everything not above.
  const chance = (line: number) => (under ? sorted.length - countAbove(sorted, line) : countAbove(sorted, line)) / sorted.length;
  const lines: number[] = [];
  for (let line = Math.floor(sorted[0]) - 0.5; line <= sorted[sorted.length - 1] + 0.5; line++) {
    const c = chance(line);
    if (c >= 0.05 && c <= 0.95) lines.push(line);
  }
  return lines;
}

const toPar = (n: number) => n === 0 ? "E" : n > 0 ? `+${n}` : String(n);

/** The half-number line (at least `floor` + 0.5, the count already made) where over / under is closest to 50 / 50. */
function evenLine(samples: number[], floor: number): number {
  let best = floor + 0.5, gap = Infinity;
  for (let line = floor + 0.5; line <= Math.max(...samples) + 0.5; line += 1) {
    const over = samples.filter((v) => v > line).length / samples.length;
    if (Math.abs(over - 0.5) < gap) { gap = Math.abs(over - 0.5); best = line; }
  }
  return best;
}

/** Where a match stands from the holes both sides have played: "Not started", "Thru 9 · Ace 2 UP", "Ace won 3&2". */
function matchStatus(match: TripMatch, setup: TripSetup, round: number, holeCount: number, received: number[][] | null): string {
  const index = (id: string) => setup.players.findIndex((p) => p.id === id);
  const side = (ids: string[]) => ids.map((id) => ({ card: setup.live?.holes?.[id]?.[round] ?? [], strokes: received?.[index(id)] ?? [] }));
  const left = side(match.left), right = side(match.right);
  const best = (cards: { card: (number | null)[]; strokes: number[] }[], h: number) => {
    const scores = cards.flatMap(({ card, strokes }) => card[h] == null ? [] : [(card[h] as number) - (strokes[h] ?? 0)]);
    return scores.length ? Math.min(...scores) : null;
  };
  let lead = 0, thru = 0;
  for (let h = 0; h < holeCount; h++) {
    const l = best(left, h), r = best(right, h);
    if (l === null || r === null) break;
    lead += l < r ? 1 : l > r ? -1 : 0;
    thru = h + 1;
    if (Math.abs(lead) > holeCount - thru) break;
  }
  const name = (ids: string[]) => ids.map((id) => setup.players.find((p) => p.id === id)?.name.split(/\s+/)[0] ?? id).join(" & ");
  const leader = lead > 0 ? name(match.left) : name(match.right);
  if (thru === 0) return "Not started";
  const left_ = holeCount - thru;
  if (Math.abs(lead) > left_) return `${leader} won ${Math.abs(lead)}&${left_}`;
  if (thru === holeCount) return lead === 0 ? "Halved" : `${leader} won ${Math.abs(lead)} UP`;
  return `Thru ${thru} · ${lead === 0 ? "All square" : `${leader} ${Math.abs(lead)} UP`}`;
}

/** Prices every bet for this trip. Team bets are left out for individual-only trips. */
/** The share of a player list's odds kept for upsets before a ball is hit (falls to 0 as the trip is played). */
export const UPSET_SHARE = 0.08; // 15% → 8% (owner audit 2026-12-03) now the model's swings are real

export function priceTrip(setup: TripSetup, sims = 10000, seed = 1): Market[] {
  const { players, rounds } = setup;
  const models = players.map((p) => p.model ? { ...p.model, id: p.id, name: p.name } : buildPlayerModel(p.id, p.name, p.rounds, p.handicapIndex));
  const index = new Map(players.map((p, i) => [p.id, i]));
  const coursePars = rounds.map((r) => r.course.par.reduce((a, b) => a + b, 0));
  const teamPoints: number[][] = [], playerPoints: number[][] = [], maxLead: number[] = [];
  const today = Math.min(Math.max(setup.currentRound ?? 0, 0), rounds.length - 1);
  // Net matches: each player's handicap strokes per hole, per round (hardest holes first, by stroke index).
  const received = rounds.map((round) => {
    const course = { par: round.course.par, strokeIndex: round.course.strokeIndex, rating: round.course.rating, slope: round.course.slope };
    const range: [number, number] = [0, round.course.par.length];
    // Only a real handicap gets strokes (owner 2026-12-02): an unknown one gets none, so "no data" is never a free 18.
    return players.map((p) => strokesReceived(courseHandicap(p.handicapIndex ?? 0, course, range), course, range));
  });
  const todayResults = rounds[today]?.matches.map(() => [0, 0, 0]) ?? [];
  let simTeam = [0, 0], simPlayer = players.map(() => 0), simLead = 0;

  const live: LiveScores = {
    holes: players.map((p) => setup.live?.holes?.[p.id] ?? []),
    roundTotals: players.map((p) => setup.live?.roundTotals?.[p.id] ?? []),
  };
  const sim: SimResult = simulateTrip(models, rounds.map((r) => r.course), sims, seed, (s, r, holes) => {
    if (r === 0) { simTeam = [0, 0]; simPlayer = players.map(() => 0); simLead = 0; }
    for (const match of rounds[r].matches) {
      const side = (ids: string[]) => ids.map((id) => index.get(id)!).filter((i) => i !== undefined);
      const left = side(match.left), right = side(match.right);
      if (!left.length || !right.length) continue;
      const leftTeam = players[left[0]].team ?? 0;
      const segments = match.nassau ? [[0, 9], [9, 18], [0, 18]] : [[0, 18]];
      for (const [from, to] of segments) {
        let lead = 0, closed: number | null = null;
        for (let h = from; h < to; h++) {
          const score = (p: number) => holes[p][h] - (match.net ? received[r][p][h] : 0);
          const l = Math.min(...left.map(score)), rr = Math.min(...right.map(score));
          lead += l < rr ? 1 : l > rr ? -1 : 0;
          if (closed === null && Math.abs(lead) > to - h - 1) closed = Math.abs(lead);
        }
        if (from === 0 && to === 18) {
          simLead = Math.max(simLead, closed ?? Math.abs(lead));
          if (r === today) { const index = rounds[r].matches.indexOf(match); todayResults[index][lead > 0 ? 0 : lead < 0 ? 2 : 1]++; }
        }
        const result = lead > 0 ? 1 : lead < 0 ? 0 : 0.5;
        simTeam[leftTeam] += match.points * result;
        simTeam[1 - leftTeam] += match.points * (1 - result);
        for (const p of left) simPlayer[p] += match.points * result;
        for (const p of right) simPlayer[p] += match.points * (1 - result);
      }
    }
    if (r === rounds.length - 1) { teamPoints[s] = simTeam; playerPoints[s] = simPlayer; maxLead[s] = simLead; }
  }, live);

  const n = sim.sims;
  const totals = sim.results.map((s) => s.map((rs) => rs.reduce((a, r) => a + r.total, 0)));
  const toParTotals = totals.map((t) => t.map((x) => x - coursePars.reduce((a, b) => a + b, 0)));
  // Room for upsets (owner 2026-12-03: "7 rounds posted and 0% to have the most or the fewest doubles makes no sense"):
  // the model is surer than golf is — anyone can have a blow-up or a career day — so player lists keep a slice of the
  // odds shared evenly. The slice shrinks as holes are played and is gone once everything is in (results stay certain).
  const holesTotal = players.length * rounds.reduce((a, r) => a + r.course.par.length, 0);
  const holesPlayed = players.reduce((a, p) => a + rounds.reduce((b, r, ri) =>
    b + (setup.live?.roundTotals?.[p.id]?.[ri] != null ? r.course.par.length : (setup.live?.holes?.[p.id]?.[ri] ?? []).filter((h) => h != null).length), 0), 0);
  const upset = UPSET_SHARE * Math.max(0, 1 - holesPlayed / Math.max(1, holesTotal));
  const outcomes = (wins: number[]): Outcome[] => players.map((p, i) => ({ id: p.id, label: p.name, chance: (1 - upset) * (wins[i] / n) + upset / players.length })).sort((a, b) => b.chance - a.chance);
  const markets: Market[] = [];
  const hasMatches = rounds.some((r) => r.matches.length > 0);

  if (setup.teamEvent && hasMatches) {
    let a = 0, b = 0, tie = 0;
    const margins = teamPoints.map((t) => t[0] - t[1]);
    for (const m of margins) { if (m > 0) a++; else if (m < 0) b++; else tie++; }
    markets.push({ bet: "teamWinner", kind: "outcomes", outcomes: [
      { id: "team0", label: setup.teamNames[0], chance: a / n }, { id: "team1", label: setup.teamNames[1], chance: b / n },
      ...(tie ? [{ id: "tie", label: "Tie", chance: tie / n }] : [])] });
    // Spreads in half points (no pushes): Team A -1.5 = A wins by 2 or more.
    const maxPts = Math.max(1, ...margins.map(Math.abs));
    const lines = [];
    for (let s = -Math.ceil(maxPts) - 0.5; s <= Math.ceil(maxPts) + 0.5; s += 1) lines.push({ spread: s, chanceA: margins.filter((m) => m + s > 0).length / n });
    const useful = lines.filter((l) => l.chanceA > 0.02 && l.chanceA < 0.98);
    const shown = useful.length ? useful : lines;
    const defaultSpread = shown.reduce((best, l) => Math.abs(l.chanceA - 0.5) < Math.abs(best.chanceA - 0.5) ? l : best).spread;
    markets.push({ bet: "teamSpread", kind: "spread", teams: setup.teamNames, lines: shown, defaultSpread });
    const top = players.map(() => 0), bottom = players.map(() => 0);
    for (const pts of playerPoints) { shareWins(pts, false, top); shareWins(pts, true, bottom); }
    markets.push({ bet: "topPointEarner", kind: "outcomes", outcomes: outcomes(top) });
    markets.push({ bet: "bottomPointEarner", kind: "outcomes", outcomes: outcomes(bottom) });
    markets.push({ bet: "matchMargin", kind: "outcomes", outcomes: marginOutcomes(maxLead) });
  }

  // Course handicap strokes off each round (net). Unknown handicap = no strokes (see `received`).
  const roundStrokes = players.map((p) => rounds.map((r) => {
    const hcp = p.handicapIndex ?? 0;
    const { rating, slope, par } = r.course;
    const coursePar = par.reduce((x, y) => x + y, 0);
    return Math.round(rating !== null && slope !== null ? hcp * slope / 113 + (rating - coursePar) : hcp) * (par.length / 18);
  }));
  const strokes = roundStrokes.map((list) => list.reduce((a, b) => a + b, 0));
  const netWins = players.map(() => 0), grossWins = players.map(() => 0);
  for (const t of totals) { shareWins(t.map((x, i) => x - strokes[i]), true, netWins); shareWins(t, true, grossWins); }
  // Individual Winner: net on a net trip (with a gross version), gross on a gross trip (owner 2026-12-02: no net
  // anywhere on a gross trip). Lowest Total To Par is gross, plus a net version on a net trip.
  markets.push({ bet: "individualWinner", kind: "outcomes", outcomes: outcomes(setup.net ? netWins : grossWins) });
  if (setup.net) markets.push({ bet: "individualWinner", variant: "gross", kind: "outcomes", outcomes: outcomes(grossWins) });
  markets.push({ bet: "lowTotal", kind: "outcomes", outcomes: outcomes(grossWins) });
  if (setup.net) markets.push({ bet: "lowTotal", variant: "net", kind: "outcomes", outcomes: outcomes(netWins) });

  // Ladders (gross; net too on a net trip).
  for (const net of setup.net ? [false, true] : [false]) {
    const off = (i: number, ri: number) => (net ? roundStrokes[i][ri] : 0);
    const variant = net ? { variant: "net" as const } : {};
    const lowRounds = sim.results.map((s) => Math.min(...s.flatMap((rs, i) => rs.map((r, ri) => r.total - off(i, ri)))));
    markets.push({ bet: "lowRound", ...variant, kind: "ladder", lines: ladderLines(lowRounds, true).map((l) => ({ label: `Under ${l}`, line: l, chance: lowRounds.filter((v) => v < l).length / n })) });
    const highTotals = toParTotals.map((t) => Math.max(...t.map((x, i) => x - (net ? strokes[i] : 0))));
    markets.push({ bet: "highTotal", ...variant, kind: "ladder", lines: ladderLines(highTotals, false).map((l) => ({ label: `Over ${toPar(l)}`, line: l, chance: highTotals.filter((v) => v > l).length / n })) });
    const highRounds = sim.results.map((s) => Math.max(...s.flatMap((rs, i) => rs.map((r, ri) => r.total - coursePars[ri] - off(i, ri)))));
    markets.push({ bet: "highRound", ...variant, kind: "ladder", lines: ladderLines(highRounds, false).map((l) => ({ label: `Over ${toPar(l)}`, line: l, chance: highRounds.filter((v) => v > l).length / n })) });
  }

  // Most / least (switch on the card).
  for (const [bet, key] of [["birdies", "birdies"], ["doubles", "doubles"]] as const) {
    const most = players.map(() => 0), least = players.map(() => 0);
    for (const s of sim.results) { const counts = s.map((rs) => rs.reduce((a, r) => a + r[key], 0)); shareWins(counts, false, most); shareWins(counts, true, least); }
    markets.push({ bet, kind: "twoSided", most: outcomes(most), least: outcomes(least) });
  }

  markets.push({ bet: "holeInOne", kind: "yesNo", chance: holeInOneChance(setup) });

  // Player over / unders for today's round (one round, even on a 36-hole day): birdies and doubles or worse.
  for (const [bet, key] of [["roundBirdies", "birdies"], ["roundDoubles", "doubles"]] as const) {
    markets.push({ bet, kind: "playerLines", round: today, rows: players.map((p, i) => {
      const samples = sim.results.map((s) => s[i][today][key]);
      const played = (setup.live?.holes?.[p.id]?.[today] ?? []).reduce<number>((a, strokes, h) => {
        const par = rounds[today].course.par[h];
        return strokes == null ? a : a + (key === "birdies" ? Number(strokes < par) : Number(strokes >= par + 2));
      }, 0);
      const line = evenLine(samples, played);
      return { id: p.id, name: p.name, line, over: samples.filter((v) => v > line).length / n, count: played, lines: lineRange(samples, played, line) };
    }) });
  }

  // Player score over / unders (gross strokes): this round (Today) and the whole trip (Scoring). "So far" = strokes already made.
  const strokesSoFar = (id: string, r: number) => setup.live?.roundTotals?.[id]?.[r] ?? (setup.live?.holes?.[id]?.[r] ?? []).reduce<number>((a, x) => a + (x ?? 0), 0);
  // Net (net trip): strokes off; the line stays above what's already locked in (made − strokes), "so far" isn't shown.
  for (const net of setup.net ? [false, true] : [false]) for (const scope of [today, null]) {
    // Player Score (Trip) reads to par (owner 2026-12-03): same lines and pools, shown as e.g. "+12.5".
    const tripPar = coursePars.reduce((a, b) => a + b, 0);
    const parPlayed = (id: string, r: number) => setup.live?.roundTotals?.[id]?.[r] != null ? coursePars[r]
      : (setup.live?.holes?.[id]?.[r] ?? []).reduce<number>((a, x, h) => a + (x == null ? 0 : rounds[r].course.par[h] ?? 0), 0);
    markets.push({ bet: scope === null ? "tripScore" : "roundScore", ...(net ? { variant: "net" as const } : {}), kind: "playerLines", round: scope, ...(scope === null ? { par: tripPar } : {}), rows: players.map((p, i) => {
      const off = net ? (scope === null ? strokes[i] : roundStrokes[i][scope]) : 0;
      const samples = (scope === null ? totals.map((t) => t[i]) : sim.results.map((s) => s[i][scope].total)).map((v) => v - off);
      const made = scope === null ? rounds.reduce((a, _, r) => a + strokesSoFar(p.id, r), 0) : strokesSoFar(p.id, scope);
      const line = nearMiddleLine(samples, Math.max(0, made - off));
      return { id: p.id, name: p.name, line, over: samples.filter((v) => v > line).length / n, count: net ? 0 : made, lines: lineRange(samples, Math.max(0, made - off), line),
        ...(scope === null ? { parSoFar: rounds.reduce((a, _, r) => a + parPlayed(p.id, r), 0) } : {}) };
    }) });
  }

  // Greens, fairways and putts: this round (Today) and the whole trip (Props).
  markets.push({ bet: "roundStats", kind: "statLines", round: today, stats: statLines(setup, today) });
  markets.push({ bet: "tripStats", kind: "statLines", round: null, stats: statLines(setup, "trip") });

  // New bets (owner 2026-12-03). The individual standings: net on a net trip, gross on a gross one (as Individual Winner).
  const standing = totals.map((t) => t.map((x, i) => x - (setup.net ? strokes[i] : 0)));
  if (players.length >= 2) {
    // Winning Margin: runner-up minus winner (0 = a tie for first), Over each .5 line.
    const margins = standing.map((t) => { const [first, second] = [...t].sort((a, b) => a - b); return second - first; });
    markets.push({ bet: "winMargin", kind: "ladder", lines: ladderLines(margins, false).filter((l) => l > 0).map((l) => ({ label: `Over ${l}`, line: l, chance: margins.filter((v) => v > l).length / n })) });
    // Last Place: the highest standing total (ties split).
    const last = players.map(() => 0);
    for (const t of standing) shareWins(t, false, last);
    markets.push({ bet: "lastPlace", kind: "outcomes", outcomes: outcomes(last) });
    // Head To Head: every pair, today and the trip.
    const todayStanding = sim.results.map((s) => s.map((rs, i) => rs[today].total - (setup.net ? roundStrokes[i][today] : 0)));
    const spreadLines = (raw: number[]): SpreadLine[] => { // raw = B − A (positive = A lower)
      const diffs = Float64Array.from(raw).sort() as unknown as number[];
      const lines: SpreadLine[] = [];
      const top = Math.ceil(Math.max(Math.abs(diffs[0]), Math.abs(diffs[diffs.length - 1]))) + 0.5;
      for (let spread = -top; spread <= top; spread += 1) {
        const chanceA = countAbove(diffs, -spread) / diffs.length;
        if (chanceA >= 0.03 && chanceA <= 0.97) lines.push({ spread, chanceA });
      }
      return lines.length ? lines : [{ spread: 0.5, chanceA: countAbove(diffs, -0.5) / diffs.length }];
    };
    const pairs: HeadToHeadPair[] = [];
    for (let a = 0; a < players.length; a++) for (let b = a + 1; b < players.length; b++) pairs.push({
      a: players[a].id, b: players[b].id, names: [players[a].name, players[b].name],
      today: spreadLines(todayStanding.map((t) => t[b] - t[a])), trip: spreadLines(standing.map((t) => t[b] - t[a])),
    });
    markets.push({ bet: "headToHead", kind: "headToHead", round: today, pairs });
  }
  if (players.length >= 4) {
    // Top 3 Finish: places 1–3 in the standings; a tie across 3rd shares the spot (two tied for 3rd = half each).
    const top = players.map(() => 0);
    for (const t of standing) t.forEach((x, i) => {
      const better = t.filter((y) => y < x).length, tied = t.filter((y) => y === x).length;
      if (better < 3) top[i] += Math.min(1, (3 - better) / tied);
    });
    markets.push({ bet: "topThree", kind: "playerYesNo", rows: players.map((p, i) => ({ id: p.id, name: p.name, chance: (1 - upset) * top[i] / n + upset * 3 / players.length })).sort((x, y) => y.chance - x.chance) });
  }
  // Low Round Today: the best round today (net on a net trip).
  const lowToday = players.map(() => 0);
  for (const s of sim.results) shareWins(s.map((rs, i) => rs[today].total - (setup.net ? roundStrokes[i][today] : 0)), true, lowToday);
  markets.push({ bet: "lowRoundToday", kind: "outcomes", outcomes: outcomes(lowToday) });
  // Front 9 / Back 9 score today (gross strokes), Over / Under each player's line; "so far" = strokes made on those holes.
  if (rounds[today].course.par.length === 18) for (const [bet, nine] of [["frontNine", 0], ["backNine", 1]] as const) {
    markets.push({ bet, kind: "playerLines", round: today, rows: players.map((p, i) => {
      const samples = sim.results.map((s) => nine === 0 ? s[i][today].front : s[i][today].total - s[i][today].front);
      const made = (setup.live?.holes?.[p.id]?.[today] ?? []).slice(nine * 9, nine * 9 + 9).reduce<number>((a, x) => a + (x ?? 0), 0);
      const finished = setup.live?.roundTotals?.[p.id]?.[today] != null;
      const line = nearMiddleLine(samples, finished ? 0 : made);
      return { id: p.id, name: p.name, line, over: samples.filter((v) => v > line).length / n, count: made, lines: lineRange(samples, finished ? 0 : made, line) };
    }) });
  }

  // Today's matches: odds per match from the same run (real holes locked in), with the live standing.
  if (setup.teamEvent && rounds[today]?.matches.length) {
    const name = (id: string) => players.find((p) => p.id === id)?.name ?? id;
    markets.push({ bet: "todayMatches", kind: "matches", round: today, matches: rounds[today].matches.map((match, i) => ({
      left: match.left.map(name).join(" & "), right: match.right.map(name).join(" & "),
      status: matchStatus(match, setup, today, rounds[today].course.par.length, match.net ? received[today] : null),
      chances: todayResults[i].map((c) => c / n) as [number, number, number],
    })) });
  }
  return markets.filter((m) => betAllowed(m.bet, setup.teamEvent));
}
