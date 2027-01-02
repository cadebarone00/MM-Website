import type { PlayerRound, PlayerRoundHole } from "./playerRounds";
import { isBirdieOrBetter, isBogeyOrWorse } from "../golf/holeResult";
import { countable, statsFor } from "./stats/count";
import { STAT_DEFINITIONS } from "./stats/definitions";
import { cardFromHoles } from "./stats/readers";
import { holeTable, stretchTable } from "./stats/tables";

/**
 * Golf → Stats (owner request 2026-10-15): two views of the trip's saved rounds.
 * Course: every course played, ranked, plus its standout holes and 3-hole stretches. Individual: the best and worst
 * player for each stat (with everyone ranked). A hole only counts for a stat when it was recorded (blank = not tracked).
 */

/** `roundNumber`: which trip round it was (owner 2026-12-17: the same course can be played more than once). */
export type TripRound = Pick<PlayerRound, "profileId" | "course" | "holes" | "total" | "holesPlayed"> & { roundNumber?: number;
  /** Still being played: not submitted yet (owner 2027-01-02, live trip Stats). Only Stats screens get these. */ live?: true;
  /** The hole the player's group started on (a shotgun start): streaks follow the order played. */ startHole?: number };

export interface HoleStat { course: string; hole: number; par: number; plays: number; avgToPar: number; birdies: number; bogeys: number }
export interface StretchStat { course: string; from: number; to: number; plays: number; avgToPar: number }
export interface CourseRank { course: string; rounds: number; avgToPar: number; avgScore: number; birdies: number }
/** `index`: the round's place in the rounds given, so its scorecard can be opened (owner 2026-12-17). */
export interface RoundHighlight { name: string; course: string; total: number; toPar: number; index: number;
  /** Not submitted yet (owner 2027-01-02). */ live: boolean; roundNumber?: number }
export interface CourseInsights {
  courses: CourseRank[];
  mostBirdied: HoleStat | null; mostBogeyed: HoleStat | null; hardestHole: HoleStat | null; easiestHole: HoleStat | null;
  hardestStretch: StretchStat | null; easiestStretch: StretchStat | null;
  byPar: { par: 3 | 4 | 5; avgToPar: number | null }[];
  totals: { eagles: number; birdies: number; pars: number; bogeys: number; doubles: number };
  bestRound: RoundHighlight | null; worstRound: RoundHighlight | null;
  /** Full lists for the leaderboards (owner 2027-01-02): every hole and stretch hardest first, every full 18 best first. */
  holes: HoleStat[]; stretches: StretchStat[]; rounds: RoundHighlight[];
}

/** One stat for the Individual view: everyone with enough holes, best first. `unit` formats the value. */
export interface PlayerStat { id: string; label: string; detail: string; unit: "toPar" | "pct" | "num"; ranking: { name: string; value: number }[] }

const toPar = (h: PlayerRoundHole) => h.strokes - h.par;
const avg = (values: number[]) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
const round2 = (n: number) => Math.round(n * 100) / 100;
const full = (r: TripRound) => r.holesPlayed === 18 && r.holes.length === 18;

export function courseInsights(rounds: TripRound[], nameOf: (id: string) => string): CourseInsights {
  // Holes and 3-hole stretches come from the Stats truth's tables (lib/platform/stats/tables.ts); this rounds and sorts.
  const cards = rounds.map(statCard);
  const holes: HoleStat[] = holeTable(cards, { includeInProgress: true }).map((h) => ({ ...h, avgToPar: round2(h.avgToPar) }))
    .sort((a, b) => b.avgToPar - a.avgToPar || a.course.localeCompare(b.course) || a.hole - b.hole);
  const pick = <T,>(list: T[], better: (a: T, b: T) => number) => list.length ? [...list].sort(better)[0] : null;
  const stretches: StretchStat[] = stretchTable(cards, { includeInProgress: true }).map((x) => ({ ...x, avgToPar: round2(x.avgToPar) }))
    .sort((a, b) => b.avgToPar - a.avgToPar || a.course.localeCompare(b.course) || a.from - b.from);

  // Courses: average score to par per 18-hole round (9-hole rounds left out so courses compare fairly).
  // A round the truth leaves out (a scored hole with no par) is never scored against par 0 (final review 2027-01-02).
  const counts = (r: TripRound) => countable(statCard(r), { includeInProgress: true }) === true;
  const byCourse = new Map<string, TripRound[]>();
  for (const r of rounds.filter((r) => full(r) && counts(r))) byCourse.set(r.course.name, [...(byCourse.get(r.course.name) ?? []), r]);
  const courses: CourseRank[] = [...byCourse].map(([course, list]) => ({ course, rounds: list.length,
    avgToPar: round2(avg(list.map((r) => r.holes.reduce((a, h) => a + toPar(h), 0)))!),
    avgScore: round2(avg(list.map((r) => r.total))!),
    birdies: list.reduce((a, r) => a + r.holes.filter((h) => isBirdieOrBetter(toPar(h))).length, 0) })).sort((a, b) => b.avgToPar - a.avgToPar);

  const trip = statsFor(cards, { includeInProgress: true });
  const scored: RoundHighlight[] = rounds.flatMap((r, index) => full(r) && counts(r) ? [{ name: nameOf(r.profileId), course: r.course.name, total: r.total, toPar: r.holes.reduce((a, h) => a + toPar(h), 0), index,
    live: !!r.live, ...(r.roundNumber ? { roundNumber: r.roundNumber } : {}) }] : []);
  return {
    courses,
    mostBirdied: pick(holes.filter((h) => h.birdies > 0), (a, b) => b.birdies / b.plays - a.birdies / a.plays || b.birdies - a.birdies),
    mostBogeyed: pick(holes.filter((h) => h.bogeys > 0), (a, b) => b.bogeys / b.plays - a.bogeys / a.plays || b.bogeys - a.bogeys),
    hardestHole: pick(holes, (a, b) => b.avgToPar - a.avgToPar),
    easiestHole: pick(holes, (a, b) => a.avgToPar - b.avgToPar),
    hardestStretch: pick(stretches, (a, b) => b.avgToPar - a.avgToPar),
    easiestStretch: pick(stretches, (a, b) => a.avgToPar - b.avgToPar),
    // The trip's scoring by par and its scoring mix come straight from the Stats truth (eagles are 2 or more under).
    byPar: ([3, 4, 5] as const).map((par) => { const of = trip.byPar.find((p) => p.par === par); return { par, avgToPar: of ? round2(of.strokes / of.holes - par) : null }; }),
    totals: trip.mix,
    bestRound: pick(scored, (a, b) => a.toPar - b.toPar),
    worstRound: pick(scored, (a, b) => b.toPar - a.toPar),
    holes, stretches, rounds: [...scored].sort((a, b) => a.toPar - b.toPar || a.total - b.total || a.name.localeCompare(b.name)),
  };
}

/**
 * Per-player stats, best first. Minimums so one lucky hole doesn't top a list: 3 chances for bounce back / fall off /
 * scrambling, 3 holes of a par type, 5 tracked holes for fairways / greens, one round with every putt for putts.
 */
/** `anySample`: show a number from the first hole on (a live round's "Today", owner 2026-12-07) instead of waiting for
 *  enough holes to rank players fairly. */
export function playerStats(rounds: TripRound[], nameOf: (id: string) => string, { anySample = false }: { anySample?: boolean } = {}): PlayerStat[] {
  const rows = rankRows(rounds, nameOf, anySample);
  return PLAYER_STAT_DEFS.flatMap((d) => {
    const ranking = ranked(rows[d.id] ?? [], d).map(({ name, value }) => ({ name, value }));
    return ranking.length ? [{ id: d.id, label: d.label, detail: d.detail, unit: d.unit, ranking }] : [];
  });
}

/** One leaderboard row (owner 2027-01-02): who, their number, and whether it counts a card not submitted yet. */
export interface RankRow { profileId: string; name: string; value: number; live: boolean }
export type StatGroup = "Totals" | "Streaks" | "One Round" | "Rates";
/** A stat's full leaderboard: everyone with a number, best first. `count` / `strokes` show as whole numbers. */
export interface BoardStat { id: string; label: string; detail: string; unit: PlayerStat["unit"] | "count" | "strokes"; group: StatGroup; higher: boolean; ranking: RankRow[] }
export type BoardDef = Omit<BoardStat, "ranking">;

/** The this-trip stats beside the Rates (owner 2027-01-02, live trip Stats), in the Stats tab's order. Labels from the
 *  truth's definitions where it has one. No minimum sample: they are counts. */
export const TRIP_STAT_DEFS: BoardDef[] = [
  { id: "birdiesOrBetterTotal", label: STAT_DEFINITIONS.birdiesOrBetter.label, detail: "Holes under par", unit: "count", group: "Totals", higher: true },
  { id: "birdiesTotal", label: STAT_DEFINITIONS.birdies.label, detail: "Exactly one under", unit: "count", group: "Totals", higher: true },
  { id: "eaglesTotal", label: STAT_DEFINITIONS.eagles.label, detail: "Two or more under", unit: "count", group: "Totals", higher: true },
  { id: "parsTotal", label: "Pars", detail: "Holes at par", unit: "count", group: "Totals", higher: true },
  { id: "bogeysTotal", label: "Bogeys", detail: "Holes one over", unit: "count", group: "Totals", higher: false },
  { id: "doublesTotal", label: STAT_DEFINITIONS.doubles.label, detail: "Two or more over", unit: "count", group: "Totals", higher: false },
  { id: "onePuttsTotal", label: "One-Putts", detail: "Holes with one putt", unit: "count", group: "Totals", higher: true },
  { id: "threePuttsTotal", label: "3-Putts", detail: "Holes with three or more putts", unit: "count", group: "Totals", higher: false },
  { id: "fairwaysTotal", label: STAT_DEFINITIONS.fairways.label, detail: "Fairways hit", unit: "count", group: "Totals", higher: true },
  { id: "greensTotal", label: "Greens Hit", detail: "Greens in regulation", unit: "count", group: "Totals", higher: true },
  { id: "scramblesTotal", label: "Scrambles", detail: "Par or better after missing the green", unit: "count", group: "Totals", higher: true },
  { id: "holesPlayed", label: "Holes Played", detail: "Holes with a score", unit: "count", group: "Totals", higher: true },
  { id: "toParSoFar", label: "To Par So Far", detail: "Every hole played", unit: "toPar", group: "Totals", higher: false },
  { id: "birdieStreak", label: STAT_DEFINITIONS.birdieStreak.label, detail: "Holes in a row, birdie or better", unit: "count", group: "Streaks", higher: true },
  { id: "parStreak", label: STAT_DEFINITIONS.parStreak.label, detail: "Holes in a row, par or better", unit: "count", group: "Streaks", higher: true },
  { id: "onePuttStreak", label: STAT_DEFINITIONS.onePuttStreak.label, detail: "Holes in a row, one putt", unit: "count", group: "Streaks", higher: true },
  { id: "low18", label: "Low Round", detail: "Full 18", unit: "strokes", group: "One Round", higher: false },
  { id: "high18", label: STAT_DEFINITIONS.high18.label, detail: "Full 18", unit: "strokes", group: "One Round", higher: true },
  { id: "front9", label: STAT_DEFINITIONS.front9.label, detail: "Holes 1 to 9", unit: "strokes", group: "One Round", higher: false },
  { id: "back9", label: STAT_DEFINITIONS.back9.label, detail: "Holes 10 to 18", unit: "strokes", group: "One Round", higher: false },
  { id: "birdiesInRound", label: STAT_DEFINITIONS.birdiesInRound.label, detail: "One card", unit: "count", group: "One Round", higher: true },
  { id: "fewestPutts", label: STAT_DEFINITIONS.fewestPutts.label, detail: "Full 18", unit: "count", group: "One Round", higher: false },
  { id: "fairwaysInRound", label: STAT_DEFINITIONS.fairwaysInRound.label, detail: "One card", unit: "count", group: "One Round", higher: true },
  { id: "greensInRound", label: STAT_DEFINITIONS.greensInRound.label, detail: "One card", unit: "count", group: "One Round", higher: true },
];

/** Every stat's full leaderboard for the Stats tab (owner 2027-01-02): Totals, Streaks, One Round, then the Rates. A stat
 *  nobody has a number for yet is left out (the screen shows its blank row from BOARD_DEFS). */
export function tripStatBoards(rounds: TripRound[], nameOf: (id: string) => string): BoardStat[] {
  const rows = rankRows(rounds, nameOf, false);
  return BOARD_DEFS.flatMap((d) => {
    const ranking = ranked(rows[d.id] ?? [], d);
    return ranking.length ? [{ ...d, ranking }] : [];
  });
}

type Row = { profileId: string; name: string; value: number | null; live: boolean };
const ranked = (rows: Row[], d: { unit: string; higher: boolean }): RankRow[] => rows.filter((r): r is RankRow => r.value !== null)
  .map((r) => ({ ...r, value: d.unit === "pct" ? Math.round(r.value) : round2(r.value) }))
  .sort((a, b) => (d.higher ? b.value - a.value : a.value - b.value) || a.name.localeCompare(b.name));

/** Every player's number for every stat, by stat id. A VIEW only (Stats truth, owner 2026-12-30): each number is
 *  `statsFor`'s; this applies the Rates' minimum samples (so one lucky hole doesn't top a list) and nothing else. */
function rankRows(rounds: TripRound[], nameOf: (id: string) => string, anySample: boolean): Record<string, Row[]> {
  const need = (n: number) => anySample ? 1 : n;
  const byPlayer = new Map<string, TripRound[]>();
  for (const r of rounds) byPlayer.set(r.profileId, [...(byPlayer.get(r.profileId) ?? []), r]);
  const rows: Record<string, Row[]> = {};
  const share = (part: { made?: number; hit?: number; chances?: number; holes?: number } | null, min: number) => {
    const of = part?.chances ?? part?.holes ?? 0;
    return part && of >= need(min) ? ((part.made ?? part.hit ?? 0) / of) * 100 : null;
  };
  for (const [profileId, list] of byPlayer) {
    const name = nameOf(profileId), live = list.some((r) => !!r.live);
    const add = (id: string, value: number | null) => (rows[id] ??= []).push({ profileId, name, value, live });
    const stats = statsFor(list.map(statCard), { roundInProgress: anySample, includeInProgress: true });
    for (const par of [3, 4, 5] as const) { const of = stats.byPar.find((p) => p.par === par); add(`par${par}`, of && of.holes >= need(3) ? of.strokes / of.holes - par : null); }
    add("bounceBack", share(stats.bounceBack, 3));
    add("fallOff", share(stats.fallOff, 3));
    add("scrambling", share(stats.scrambling, 3));
    add("fairways", share(stats.fairways, 5));
    add("gir", share(stats.greens, 5));
    add("putts", stats.putts?.perRound ?? null);
    add("threePutts", stats.putts && stats.putts.holes >= need(9) ? stats.putts.threePuttsPerRound : null);
    add("birdies", stats.perRound?.birdiesOrBetter ?? null);
    add("parOrBetter", stats.holes ? stats.parOrBetter / stats.holes * 100 : null);
    add("scoring", stats.holes >= need(9) ? stats.perRound?.toPar ?? null : null);
    // This-trip counts (owner 2027-01-02): a player with a hole in gets every count, zeros included.
    const played = stats.holes > 0;
    const count = (n: number) => played ? n : null;
    add("birdiesOrBetterTotal", count(stats.birdiesOrBetter));
    add("birdiesTotal", count(stats.mix.birdies));
    add("eaglesTotal", count(stats.mix.eagles));
    add("parsTotal", count(stats.mix.pars));
    add("bogeysTotal", count(stats.mix.bogeys));
    add("doublesTotal", count(stats.mix.doubles));
    add("onePuttsTotal", stats.putts ? stats.putts.onePutts : null);
    add("threePuttsTotal", stats.putts ? stats.putts.threePutts : null);
    add("fairwaysTotal", stats.fairways ? stats.fairways.hit : null);
    add("greensTotal", stats.greens ? stats.greens.hit : null);
    add("scramblesTotal", stats.scrambling ? stats.scrambling.made : null);
    add("holesPlayed", count(stats.holes));
    add("toParSoFar", count(stats.toPar));
    add("birdieStreak", count(stats.birdieStreak.holes));
    add("parStreak", count(stats.parStreak));
    add("onePuttStreak", stats.putts ? stats.onePuttStreak : null);
    add("low18", stats.low18);
    add("high18", stats.bests.high18);
    add("front9", stats.bests.front9);
    add("back9", stats.bests.back9);
    add("birdiesInRound", stats.bests.birdiesInRound);
    add("fewestPutts", stats.bests.fewestPutts);
    add("fairwaysInRound", stats.bests.fairwaysInRound);
    add("greensInRound", stats.bests.greensInRound);
  }
  return rows;
}

/** One saved round as the Stats truth's card (lib/platform/stats). */
/** One trip round as the Stats truth's card. The caller already chose which rounds to show, so every caller counts cards in
 *  progress (a `live` round is one). */
export const statCard = (round: TripRound, index = 0) => {
  const card = cardFromHoles(`${round.profileId}:${round.roundNumber ?? index}:${round.course.name}`, round.profileId, round.holes, !round.live,
    { size: round.holesPlayed, round: round.roundNumber, course: round.course.name });
  if (round.holesPlayed !== 18) return card;
  // An 18 in the order it was played, with a blank for a hole not scored, so a skipped hole ends a streak and a shotgun
  // start runs 10..18 then 1..9 (final review 2027-01-02).
  const start = round.startHole && round.startHole >= 1 && round.startHole <= 18 ? round.startHole : 1;
  const byNumber = new Map(card.holes.map((h) => [h.n, h]));
  return { ...card, holes: Array.from({ length: 18 }, (_, i) => (start + i - 1) % 18 + 1)
    .map((n) => byNumber.get(n) ?? { n, par: null, strokes: null, putts: null, fairway: null, gir: null }) };
};

/** Every Individual stat, in the Stats tab's order; `higher`: a bigger number is better. */
export const PLAYER_STAT_DEFS: { id: string; label: string; detail: string; unit: PlayerStat["unit"]; higher: boolean }[] = [
  { id: "scoring", label: "Scoring average", detail: "To par per round", unit: "toPar", higher: false },
  { id: "par3", label: "Par 3s", detail: "Average to par", unit: "toPar", higher: false },
  { id: "par4", label: "Par 4s", detail: "Average to par", unit: "toPar", higher: false },
  { id: "par5", label: "Par 5s", detail: "Average to par", unit: "toPar", higher: false },
  { id: "bounceBack", label: "Bounce back", detail: "Birdie or better after a bogey or worse", unit: "pct", higher: true },
  { id: "fallOff", label: "Fall off", detail: "Bogey or worse after a birdie or better", unit: "pct", higher: false },
  { id: "fairways", label: "Fairways hit", detail: "Par 4s and 5s", unit: "pct", higher: true },
  { id: "gir", label: "GIR", detail: "Greens in regulation", unit: "pct", higher: true },
  { id: "putts", label: "Putts per round", detail: "Average per round", unit: "num", higher: false },
  { id: "threePutts", label: "3-putts per round", detail: "Average per round", unit: "num", higher: false },
  { id: "scrambling", label: "Scrambling", detail: "Par or better after missing the green", unit: "pct", higher: true },
  { id: "birdies", label: "Birdies or better per round", detail: "Average per round", unit: "num", higher: true },
  { id: "parOrBetter", label: "Par or better", detail: "Share of holes", unit: "pct", higher: true },
];
/** Every board the Stats tab lists, in order: this-trip stats, then the Rates. */
export const BOARD_DEFS: BoardDef[] = [...TRIP_STAT_DEFS, ...PLAYER_STAT_DEFS.map((d): BoardDef => ({ ...d, group: "Rates" }))];

/** One player's play of a standout hole or stretch (owner 2026-12-17: tap a Course tile to see everyone). */
export interface StandoutPlay { name: string; strokes: number[]; toPar: number; roundNumber?: number }

/** Everyone who played that course's holes `from`–`to` (one hole when from = to), one line per round, best first. */
export function standoutPlays(rounds: TripRound[], nameOf: (id: string) => string, course: string, from: number, to = from): StandoutPlay[] {
  const numbers = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  return rounds.flatMap((r) => {
    if (r.course.name !== course) return [];
    const holes = numbers.map((n) => r.holes.find((h) => h.number === n));
    if (holes.some((h) => !h)) return [];
    const played = holes as TripRound["holes"];
    return [{ name: nameOf(r.profileId), strokes: played.map((h) => h.strokes), toPar: played.reduce((a, h) => a + toPar(h), 0), ...(r.roundNumber ? { roundNumber: r.roundNumber } : {}) }];
  }).sort((a, b) => a.toPar - b.toPar || a.name.localeCompare(b.name));
}
