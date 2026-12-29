import type { ProfileHistoryRound } from "./playerRoundsRows";
import type { RoundConditions } from "./weather/types.ts";
import { weatherShift, weatherSwing } from "./predictWeather";

/**
 * Golf Trip → Predict: opening odds from each player's real history, by Monte Carlo simulation.
 *
 * 1. A scoring profile per player: how often they make eagle, birdie, par, bogey, double, triple+ — separately for par
 *    3s, 4s and 5s — from every hole they've scored. Few holes = blended toward a typical profile for their handicap
 *    (more holes, the more it's their own).
 * 2. Good / bad days: the extra round-to-round swing in their 18-hole totals beyond what hole-by-hole luck explains.
 * 3. Course difficulty: the profile is tilted so its average matches what they'd shoot on this course (rating / slope),
 *    the same adjustment handicaps use.
 * 4. Thousands of simulated rounds on the trip's real pars; markets are read off the results (ties split).
 * Plain math with a seeded random generator, so the same inputs always give the same odds.
 */

/** Score relative to par buckets: eagle or better, birdie, par, bogey, double, triple or worse. */
export const OUTCOMES = [-2, -1, 0, 1, 2, 3] as const;
type Dist = number[]; // probabilities over OUTCOMES

export interface PlayerModel {
  id: string;
  name: string;
  /** Per par type (3 / 4 / 5): chance of each outcome. */
  byPar: Record<3 | 4 | 5, Dist>;
  /** Extra per-round swing in strokes (good / bad days), as a standard deviation. */
  daySd: number;
  /** Holes of real data behind the profile (0 = handicap profile only). */
  holes: number;
  handicapIndex: number | null;
  /** Strokes per hole of course difficulty already in the profile (from their own rounds' ratings); unset = 0. */
  courseExtra?: number;
  /** Chance of a blow-up round (owner 2026-12-15): learned from their own 18-hole totals; unset = BLOW_UP_CHANCE. */
  blowUpChance?: number;
  /** Per trip round (owner 2026-12-17): this player's profile with their rounds at that round's course counting
   *  SAME_COURSE_WEIGHT times; null = never played it (the main profile is used). */
  atRound?: (PlayerModel | null)[];
}

/** `strokeIndex`: hardest (1) to easiest per hole, for net matches; unset = hole order. */
export interface CourseSetup { par: number[]; rating: number | null; slope: number | null; strokeIndex?: (number | null)[];
  /** The round's forecast (owner 2026-12-17): moves every player's score; unset = random conditions only. */ weather?: RoundConditions | null }

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const normalise = (d: Dist) => { const s = d.reduce((a, b) => a + b, 0); return d.map((x) => x / s); };
/**
 * "Triple or worse" is more than a triple (owner audit 2026-12-03: a 9 on a par 4 used to count as a 7): past a triple,
 * each extra stroke is TAIL as likely as the one before (quad, quintuple …), so the bucket averages 3 + TAIL / (1 − TAIL).
 */
const TAIL = 0.4;
const VALUE = OUTCOMES.map((o) => o === 3 ? 3 + TAIL / (1 - TAIL) : o);
const TAIL_VARIANCE = TAIL / (1 - TAIL) ** 2;
/** Average strokes over par per hole for a profile (the triple-or-worse tail included). */
export const profileMean = (d: Dist) => d.reduce((a, p, i) => a + p * VALUE[i], 0);
const mean = profileMean;
const variance = (d: Dist) => { const m = mean(d); return d.reduce((a, p, i) => a + p * (VALUE[i] - m) ** 2, 0) + d[OUTCOMES.length - 1] * TAIL_VARIANCE; };

/**
 * A typical profile for a handicap index on a par type (owner audit 2026-12-03), from real scoring averages per round
 * at 0 / 10 / 20 / 30 (on a course rated at par, slope 113): birdies ≈ 3 / 1.4 / 0.6 / 0.3, doubles or worse ≈ 0.8 /
 * 2.8 / 6 / 10, and a typical round = index + AVERAGE_OVER_INDEX over par. In between: straight lines; beyond: the end
 * lines carried on. Par 3s play a little harder, par 5s easier.
 */
const ANCHORS: [number, Dist][] = [
  [0, [0.005, 0.162, 0.576, 0.213, 0.038, 0.006]],
  [10, [0.002, 0.076, 0.356, 0.41, 0.125, 0.031]],
  [20, [0.0005, 0.0325, 0.1885, 0.4455, 0.23, 0.103]],
  [30, [0.0002, 0.0168, 0.117, 0.31, 0.32, 0.236]],
];
export function handicapProfile(index: number, par: 3 | 4 | 5): Dist {
  const h = clamp(index, -4, 36);
  const seg = h < 10 ? 0 : h < 20 ? 1 : 2;
  const [h0, a] = ANCHORS[seg], [h1, b] = ANCHORS[seg + 1], t = (h - h0) / (h1 - h0);
  const blend = normalise(a.map((x, i) => Math.max(0.0002, x + (b[i] - x) * t)));
  const tilt = par === 3 ? 0.12 : par === 5 ? -0.12 : 0;
  return tiltTo(blend, (h + AVERAGE_OVER_INDEX) / 18 + tilt);
}

/** Exponentially tilt a profile so its average becomes `target` strokes over par per hole (keeps its shape). */
export function tiltTo(d: Dist, target: number): Dist {
  let lo = -6, hi = 6;
  for (let i = 0; i < 60; i++) {
    const k = (lo + hi) / 2;
    const m = mean(normalise(d.map((p, j) => p * Math.exp(k * OUTCOMES[j]))));
    if (m > target) hi = k; else lo = k;
  }
  const k = (lo + hi) / 2;
  return normalise(d.map((p, j) => p * Math.exp(k * OUTCOMES[j])));
}

/** How many holes of a player's own data count as much as the handicap profile (more data = more their own). */
const PRIOR_HOLES = 54;
/**
 * A handicap index comes from a player's best rounds, so a typical round runs a few strokes above it (owner report
 * 2026-12-02: lines were too low). The handicap profile plays to index + this; real holes still win as they pile up.
 * The index itself (net strokes) is unchanged.
 */
export const AVERAGE_OVER_INDEX = 2.5;

/**
 * Good / bad days by handicap (owner audit 2026-12-03): with the hole-by-hole luck, the shared day and blow-ups, a
 * round lands about ±3.5 strokes from usual for scratch, ±4.5 for a 10, ±5.5 for a 20, ±6.5 for a 30 (real golf is
 * about half a stroke tighter; kept a touch wide for the long shots).
 */
export const daySdFor = (index: number) => clamp(0.3 + 0.03 * index, 0.3, 2);

/** Strokes per hole a course adds for this index vs a course rated at par with slope 113 (what handicaps use). */
const courseExtra = (index: number, rating: number, slope: number, par: number, holes: number) => (index * (slope / 113 - 1) + (rating - par)) / holes;

/**
 * Newer rounds count more (owner 2026-12-15): a round's weight halves every year of age (yesterday 1.0, 6 months 0.71,
 * 1 year 0.5, 2 years 0.25, 4 years 0.06). A round with no date counts fully. `asOf`: when the odds are for (ms).
 */
export const ROUND_HALF_LIFE_DAYS = 365;
/** Trip rounds fade slower (owner 2026-12-29): half every 3 years, so how someone plays on trips isn't forgotten after one. */
export const TRIP_HALF_LIFE_DAYS = 3 * 365;
export function roundWeight(datePlayed: string | null | undefined, asOf: number = Date.now(), halfLifeDays = ROUND_HALF_LIFE_DAYS): number {
  const at = typeof datePlayed === "string" ? Date.parse(`${datePlayed.slice(0, 10)}T12:00:00Z`) : NaN;
  if (!Number.isFinite(at)) return 1;
  return 0.5 ** (Math.max(0, (asOf - at) / 86_400_000) / halfLifeDays);
}

/**
 * Same course counts more (owner 2026-12-17, project_specs.md "weight a player's history at the same course"): a round
 * played at the trip round's course counts 3x, on top of its age. Every other round still counts (not course-only).
 * Same course = same course library ref, or the same course name (case and spacing ignored).
 */
export const SAME_COURSE_WEIGHT = 3;
export interface CourseKey { ref: string | null; name: string | null }
const courseName = (s: string | null | undefined) => (s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export function sameCourse(round: Pick<ProfileHistoryRound, "course">, key: CourseKey | null | undefined): boolean {
  if (!key) return false;
  const ref = round.course?.ref?.trim(), keyRef = key.ref?.trim();
  if (ref && keyRef && ref === keyRef) return true;
  const a = courseName(round.course?.name), b = courseName(key.name);
  return !!a && a === b;
}
/**
 * This trip's own rounds count more (owner 2026-12-17): once a trip round is submitted, it counts TRIP_ROUND_WEIGHT
 * times for the trip's later rounds, so a player whose saved rounds flatter them is pulled toward how they're really
 * playing. Stacks with the same-course weight.
 */
export const TRIP_ROUND_WEIGHT = 3;
/**
 * Rounds from past trips count more (owner 2026-12-29: "weigh heavier on past trips"): PAST_TRIP_WEIGHT times a casual
 * round, since they show how someone plays on a trip. On top of age and the same-course weight. Past trips = any other golf
 * trip, a Maroon Masters, a trip added in History, and the rounds from the original Maroon system.
 */
export const PAST_TRIP_WEIGHT = 2;
const TRIP_SOURCES = new Set<string>(["trip", "tournament", "history", "legacy"]);
/** What a player's odds are for: the trip round's course, and the trip. */
export interface WeightFocus { course?: CourseKey | null; tripId?: string | null }
/** A round's weight: its age, times SAME_COURSE_WEIGHT when it was at the course, times TRIP_ROUND_WEIGHT when on this trip
 *  (PAST_TRIP_WEIGHT when on an earlier one). */
export function roundWeightAt(round: ProfileHistoryRound, asOf: number, focus?: WeightFocus | null): number {
  return roundWeight(round.datePlayed, asOf, TRIP_SOURCES.has(round.source) ? TRIP_HALF_LIFE_DAYS : ROUND_HALF_LIFE_DAYS) * (sameCourse(round, focus?.course) ? SAME_COURSE_WEIGHT : 1)
    * (focus?.tripId && round.tripId === focus.tripId ? TRIP_ROUND_WEIGHT : TRIP_SOURCES.has(round.source) ? PAST_TRIP_WEIGHT : 1);
}

/**
 * Players with nothing to go on (no handicap and no scored holes) play like the trip's average player (owner 2026-12-20:
 * two players without rounds counted as 18s on a scratch-level trip and made the other team a 99% favorite). Returns the
 * handicap each player is modeled from: their own, null when their rounds decide it, or the average of everyone known.
 * Nobody known = null (an 18, as before). Only for how well they play: no handicap strokes come from it.
 */
export function modelIndexes(players: { rounds: ProfileHistoryRound[]; handicapIndex: number | null; model?: PlayerModel }[]): (number | null)[] {
  const played = (rounds: ProfileHistoryRound[]) => rounds.some((r) => r.holes.some((h) => Number.isInteger(h.par) && Number.isInteger(h.strokes) && h.par >= 3 && h.par <= 5));
  const known = players.flatMap((p) => {
    const index = p.handicapIndex ?? p.model?.handicapIndex ?? (played(p.rounds) ? buildPlayerModel("", "", p.rounds, null).handicapIndex : null);
    return index === null ? [] : [index];
  });
  const average = known.length ? known.reduce((a, b) => a + b, 0) / known.length : null;
  return players.map((p) => p.handicapIndex ?? (played(p.rounds) ? null : average));
}

/** A player's scoring profile from their rounds (holes with a par and a score), blended with their handicap profile.
 *  Each round counts by its age (roundWeight), so recent form leads and old rounds fade. */
export function buildPlayerModel(id: string, name: string, rounds: ProfileHistoryRound[], handicapIndex: number | null, asOf: number = Date.now(),
  /** The trip round's course and the trip (owner 2026-12-17): see roundWeightAt. */ focus: WeightFocus | null = null): PlayerModel {
  const weightOf = new Map(rounds.map((r) => [r, roundWeightAt(r, asOf, focus)]));
  const holes = rounds.flatMap((r) => r.holes.filter((h) => Number.isInteger(h.par) && Number.isInteger(h.strokes) && h.par >= 3 && h.par <= 5).map((h) => ({ ...h, w: weightOf.get(r)! })));
  const weightedHoles = holes.reduce((a, h) => a + h.w, 0);
  // No index given: estimate one from their average over par (≈ 1 stroke per hole over = index ~18).
  const avgOver = weightedHoles > 0 ? holes.reduce((a, h) => a + (h.strokes - h.par) * h.w, 0) / weightedHoles : null;
  const index = handicapIndex ?? (avgOver !== null ? clamp(avgOver * 18 - 4, -4, 36) : 18);
  // Past rounds already include how hard their courses were (owner audit 2026-12-03: it was added again on top):
  // the average course extra over their holes, so forCourse only adds the trip course's difference.
  let rated = 0, extraSum = 0;
  for (const r of rounds) {
    const n = r.holes.filter((h) => Number.isInteger(h.par) && Number.isInteger(h.strokes) && h.par >= 3 && h.par <= 5).length;
    const par = r.holes.reduce((a, h) => a + (Number.isInteger(h.par) ? h.par : 0), 0);
    if (!n || r.tee?.rating == null || r.tee?.slope == null || r.holes.length !== 18) continue;
    const w = weightOf.get(r)! * n;
    extraSum += courseExtra(index, r.tee.rating, r.tee.slope, par, 18) * w; rated += w;
  }
  const historyExtra = rated ? extraSum / rated : 0;
  const byPar = {} as Record<3 | 4 | 5, Dist>;
  for (const par of [3, 4, 5] as const) {
    const counts = OUTCOMES.map(() => 0);
    for (const h of holes) if (h.par === par) counts[OUTCOMES.indexOf(clamp(h.strokes - h.par, -2, 3) as (typeof OUTCOMES)[number])] += h.w;
    const n = counts.reduce((a, b) => a + b, 0);
    const prior = handicapProfile(index, par);
    // Weight the prior as PRIOR_HOLES / 3 holes of this par type.
    const w = PRIOR_HOLES / 3;
    byPar[par] = normalise(counts.map((c, i) => c + prior[i] * w).map((x) => x / (n + w)));
  }
  // Good / bad days: their handicap's usual swing, moved toward the swing in their own 18-hole totals (each measured
  // against its course, beyond what hole-by-hole luck explains) as rounds pile up.
  const full = rounds.filter((r) => r.holesPlayed === 18 && r.holes.length === 18);
  const totalWeights = full.map((r) => weightOf.get(r)!);
  const totals = full.map((r) => {
    const par = r.holes.reduce((a, h) => a + h.par, 0);
    return r.total - par - (r.tee?.rating != null && r.tee?.slope != null ? courseExtra(index, r.tee.rating, r.tee.slope, par, 1) : 18 * historyExtra);
  });
  let daySd = daySdFor(index), blowUpChance = BLOW_UP_CHANCE;
  const W = totalWeights.reduce((a, b) => a + b, 0), W2 = totalWeights.reduce((a, b) => a + b * b, 0);
  if (totals.length >= 4 && W > 1 && W - W2 / W > 0) {
    // Weighted by age: the mean and the swing lean on recent rounds.
    const m = totals.reduce((a, t, i) => a + t * totalWeights[i], 0) / W;
    const observed = totals.reduce((a, t, i) => a + totalWeights[i] * (t - m) ** 2, 0) / (W - W2 / W);
    const independent = 4 * variance(byPar[3]) + 10 * variance(byPar[4]) + 4 * variance(byPar[5]);
    const own = clamp(Math.sqrt(Math.max(0, observed - independent - SHARED_DAY_SD ** 2)), 0.5, 4);
    const k = W / (W + 6);
    daySd = Math.sqrt(k * own ** 2 + (1 - k) * daySd ** 2);
    // Blow-up risk per player: how often a round lands well above their usual (a blow-up's smallest size past a
    // normal bad day), weighted by age and moved from the usual chance toward their own as rounds pile up.
    const [lo] = blowUpRange(index), cut = m + Math.max(lo, 1.5 * daySd) + 1;
    const blownW = totals.reduce((a, t, i) => a + (t >= cut ? totalWeights[i] : 0), 0);
    blowUpChance = clamp((blownW + BLOW_UP_CHANCE * BLOW_UP_PRIOR_ROUNDS) / (W + BLOW_UP_PRIOR_ROUNDS), 0.02, 0.3);
  }
  return { id, name, byPar, daySd, holes: weightedHoles, handicapIndex: index, courseExtra: historyExtra * weightedHoles / (weightedHoles + PRIOR_HOLES), blowUpChance };
}

/**
 * Rookies are pulled toward the group (owner 2026-12-29): good scores at home may not hold up on a trip. A player with no
 * trip rounds keeps ROOKIE_GAP_KEPT of the gap between them and the trip's average player, rising evenly to all of it at
 * ROOKIE_ROUNDS trip rounds (9 holes = half a round). Both ways: a rookie with bad scores is pulled up.
 */
export const ROOKIE_GAP_KEPT = 0.5;
export const ROOKIE_ROUNDS = 6;
export function rookieGapKept(rounds: Pick<ProfileHistoryRound, "source" | "holesPlayed">[]): number {
  const played = rounds.reduce((a, r) => a + (TRIP_SOURCES.has(r.source) ? r.holesPlayed / 18 : 0), 0);
  return ROOKIE_GAP_KEPT + (1 - ROOKIE_GAP_KEPT) * Math.min(1, played / ROOKIE_ROUNDS);
}
/** Strokes per hole to add to each player's profile for the rookie rule (0 = not a rookie). `net`: the gap is measured
 *  after handicap, or a high handicap would be pulled toward the group and still get every stroke. */
export function rookieShifts(players: { model: PlayerModel; rounds: ProfileHistoryRound[] }[], net = false): number[] {
  const usual = players.map(({ model: m }) => (4 * mean(m.byPar[3]) + 10 * mean(m.byPar[4]) + 4 * mean(m.byPar[5])) / 18 - (m.courseExtra ?? 0) - (net ? (m.handicapIndex ?? 0) / 18 : 0));
  const group = usual.reduce((a, b) => a + b, 0) / (usual.length || 1);
  return players.map((p, i) => (1 - rookieGapKept(p.rounds)) * (group - usual[i]));
}
/** The profile moved by `perHole` strokes on every hole. */
export function shifted(model: PlayerModel, perHole: number): PlayerModel {
  if (Math.abs(perHole) < 1e-9) return model;
  const byPar = { ...model.byPar };
  for (const par of [3, 4, 5] as const) byPar[par] = tiltTo(model.byPar[par], mean(model.byPar[par]) + perHole);
  return { ...model, byPar };
}

/**
 * The profile tilted for this course: their expected score here = their usual over-par + (course handicap − their
 * usual course handicap), spread across the holes, minus the course difficulty already in their own rounds.
 * Without a rating / slope the profile is used as is.
 */
export function forCourse(model: PlayerModel, course: CourseSetup): PlayerModel {
  if (course.rating === null || course.slope === null || model.handicapIndex === null) return model;
  const coursePar = course.par.reduce((a, b) => a + b, 0);
  const extra = courseExtra(model.handicapIndex, course.rating, course.slope, coursePar, course.par.length) - (model.courseExtra ?? 0);
  const byPar = { ...model.byPar };
  for (const par of [3, 4, 5] as const) byPar[par] = tiltTo(model.byPar[par], mean(model.byPar[par]) + extra);
  return { ...model, byPar };
}

/** A small, fast seeded random generator (mulberry32). */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function normal(rand: () => number) { let u = 0; while (u === 0) u = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand()); }

/** `front` = strokes on holes 1–9. */
export interface SimRound { total: number; birdies: number; /** Holes at double bogey or worse. */ doubles: number; front: number }
export interface SimResult { players: PlayerModel[]; rounds: number; sims: number; /** [sim][player][round] */ results: SimRound[][][] }

/**
 * What's already been played, so the simulation only plays out the rest: `holes[player][round][hole]` = real strokes
 * (null = not played yet). `roundTotals[player][round]` = a finished round's real total when its holes aren't known.
 */
export interface LiveScores { holes?: (number | null)[][][]; roundTotals?: (number | null)[][] }

/**
 * Fat tail (owner 2026-12-03): about 1 round in 12 is a blow-up, worse than the player's usual swing — 2–5 strokes for
 * scratch, up to 5–11 for a 30 — the doubles-heavy day everyone has, even players with few rounds in the app.
 */
export const BLOW_UP_CHANCE = 0.08;
/** The usual chance counts as this many rounds when a player's own blow-up rate is blended in. */
const BLOW_UP_PRIOR_ROUNDS = 10;
const chanceOf = (m: PlayerModel) => m.blowUpChance ?? BLOW_UP_CHANCE;
const blowUpRange = (index: number): [number, number] => [Math.round(clamp(2 + index / 10, 2, 6)), Math.round(clamp(5 + index / 5, 5, 12))];
/** Wind, rain, pins: the whole group's scores move together by this much on a day (strokes, standard deviation). */
export const SHARED_DAY_SD = 0.8;
/** How much harder the hardest hole plays than the easiest (strokes, half the gap): more for higher handicaps. */
const holeSpread = (index: number) => clamp(0.1 + 0.012 * index, 0.05, 0.5);

/**
 * Plays every player through every round `sims` times. `courses[r]` = round r's course (pars, rating, slope, hole
 * handicaps). `live` locks in real scores already posted: played holes / finished rounds use the real numbers, and only
 * what's left is simulated. Each round a player gets a day's form that moves every hole (owner 2026-12-03): their own
 * swing (read partly from how today's holes are going, when some are in), the group's shared conditions, and now and
 * then a blow-up. `onRound(sim, round, holes)` sees each round hole by hole (`holes[player][hole]` = strokes) — used
 * for matches — without keeping every hole in memory.
 */
/**
 * Today's form so far (owner audit 2026-12-03): a player +6 through 9 is likely having a bad day, so part of it carries
 * into the holes left. Day form D (a whole round's strokes) has their usual swing; each played hole shows D / 18 plus
 * that hole's luck. Returns D's best guess (`mean`) and spread (`sd`), and the share of the round played. `model` is
 * already tuned for this course.
 */
export function todayForm(model: PlayerModel, course: CourseSetup, known: (number | null)[], holeShift: number[] = []) {
  let k = 0, off = 0, luck = 0;
  course.par.forEach((par, h) => {
    const strokes = known[h];
    if (strokes == null) return;
    const d = model.byPar[clamp(par, 3, 5) as 3 | 4 | 5];
    k++; off += strokes - par - mean(d) - (holeShift[h] ?? 0); luck += variance(d);
  });
  if (!k) return { mean: 0, sd: model.daySd, played: 0 };
  // How much a whole day can swing: their own swing + the group's conditions + a blow-up's spread.
  const [lo, hi] = blowUpRange(model.handicapIndex ?? 18), size = (lo + hi) / 2;
  const c = chanceOf(model);
  const swing = model.daySd ** 2 + SHARED_DAY_SD ** 2 + c * (size ** 2 + ((hi - lo + 1) ** 2 - 1) / 12) - (c * size) ** 2;
  const n = course.par.length, precision = 1 / swing + (k / n) ** 2 / luck;
  return { mean: ((k / n) * off / luck) / precision, sd: Math.sqrt(1 / precision), played: k / n };
}

export function simulateTrip(models: PlayerModel[], courses: CourseSetup[], sims = 10000, seed = 1,
  onRound?: (sim: number, round: number, holes: number[][]) => void, live: LiveScores = {}): SimResult {
  const rand = seeded(seed);
  // Each round's own profile when the player has played that course (owner 2026-12-17), else their main one.
  const tuned = courses.map((c, r) => models.map((m) => forCourse(m.atRound?.[r] ?? m, c)));
  // Hardest holes play harder (owner audit 2026-12-03): each hole's shift from its handicap (1 = hardest), 0 without one.
  const holeShift = courses.map((c) => models.map((m) => c.par.map((_, h) => {
    const si = c.strokeIndex?.[h];
    return si == null ? 0 : Math.round(holeSpread(m.handicapIndex ?? 18) * (9.5 - si) / 8.5 * 20) / 20;
  })));
  // Every hole's table for a player, round and day (strokes off their usual), built once and reused.
  const tables = courses.map((_, r) => models.map(() => new Map<number, number[][]>()));
  const tilted = new Map<string, number[]>(); // same par + same shift = same table
  const tablesFor = (r: number, p: number, day: number) => {
    let list = tables[r][p].get(day);
    if (!list) {
      list = courses[r].par.map((par, h) => {
        const key = `${r}:${p}:${day}:${clamp(par, 3, 5)}:${holeShift[r][p][h]}`;
        let t = tilted.get(key);
        if (!t) {
          const d = tuned[r][p].byPar[clamp(par, 3, 5) as 3 | 4 | 5], move = day / courses[r].par.length + holeShift[r][p][h];
          t = cum(move === 0 ? d : tiltTo(d, mean(d) + move));
          tilted.set(key, t);
        }
        return t;
      });
      tables[r][p].set(day, list);
    }
    return list;
  };
  const form = courses.map((course, r) => tuned[r].map((m, p) => todayForm(m, course, live.holes?.[p]?.[r] ?? [], holeShift[r][p])));
  const average = models.map((m) => { const [lo, hi] = blowUpRange(m.handicapIndex ?? 18); return chanceOf(m) * (lo + hi) / 2; });
  // Each player draws from their own random numbers (owner 2026-12-07: a player who hadn't played showed a big move):
  // with one shared stream, another player's new rounds changed how many numbers were used before them and shifted their
  // draws. The day's shared conditions keep the main stream.
  const playerRand = models.map((_, p) => seeded(seed * 7919 + (p + 1) * 104729));
  const results: SimRound[][][] = [];
  for (let s = 0; s < sims; s++) {
    const perPlayer: SimRound[][] = models.map(() => []);
    courses.forEach((course, r) => {
      const holeScores: number[][] = onRound ? models.map(() => []) : [];
      // The day's shared conditions, wider in bad weather (owner 2026-12-17).
      const shared = normal(rand) * SHARED_DAY_SD * weatherSwing(course.weather);
      models.forEach((m, p) => {
        const rand = playerRand[p];
        let total = 0, birdies = 0, doubles = 0, front = 0;
        const known = live.holes?.[p]?.[r];
        const f = form[r][p], rest = 1 - f.played;
        // Today's form (centred so blow-ups don't raise their average: their past rounds already include some).
        const [lo, hi] = blowUpRange(m.handicapIndex ?? 18);
        const blowUp = rand() < chanceOf(m) * rest ? lo + Math.floor(rand() * (hi - lo + 1)) : 0;
        // The forecast's extra shots (owner 2026-12-17), only for holes still to play.
        const weather = weatherShift(course.weather, m.handicapIndex) * rest;
        const day = clamp(Math.round(f.mean + normal(rand) * f.sd + shared * rest + weather - average[p] * rest) + blowUp, -8, 16);
        const holeTables = tablesFor(r, p, day);
        course.par.forEach((par, h) => {
          const real = known?.[h];
          let strokes: number;
          if (real !== null && real !== undefined) strokes = real;
          else {
            const c = holeTables[h];
            const u = rand();
            let k = 0; while (k < c.length - 1 && u > c[k]) k++;
            strokes = par + OUTCOMES[k];
            if (k === OUTCOMES.length - 1) while (rand() < TAIL) strokes++; // quad or worse
          }
          total += strokes;
          if (h < 9) front += strokes;
          if (strokes < par) birdies++;
          if (strokes >= par + 2) doubles++;
          if (onRound) holeScores[p].push(strokes);
        });
        // A finished round known only by its total: the real total wins (birdies / doubles / the front 9 stay estimated).
        const finished = live.roundTotals?.[p]?.[r];
        if (finished !== null && finished !== undefined) { front = Math.round(front * finished / Math.max(1, total)); total = finished; }
        perPlayer[p].push({ total, birdies, doubles, front });
      });
      onRound?.(s, r, holeScores);
    });
    results.push(perPlayer);
  }
  return { players: models, rounds: courses.length, sims, results };
}
function cum(d: Dist) { let a = 0; return d.map((p) => (a += p)); }

// --- Reading markets off the simulation -----------------------------------------------------------------------

/** Chance each player has the outright / shared low score (ties split evenly). `round` = a round index, or "trip" for the total. */
export function chanceOfLowest(sim: SimResult, round: number | "trip"): number[] {
  const wins = sim.players.map(() => 0);
  for (const s of sim.results) {
    const scores = s.map((rounds) => round === "trip" ? rounds.reduce((a, r) => a + r.total, 0) : rounds[round].total);
    const low = Math.min(...scores);
    const tied = scores.flatMap((x, i) => x === low ? [i] : []);
    for (const i of tied) wins[i] += 1 / tied.length;
  }
  return wins.map((w) => w / sim.sims);
}

/** Chance each player makes the most birdies (in a round, or the whole trip); ties split. */
export function chanceOfMostBirdies(sim: SimResult, round: number | "trip"): number[] {
  const wins = sim.players.map(() => 0);
  for (const s of sim.results) {
    const counts = s.map((rounds) => round === "trip" ? rounds.reduce((a, r) => a + r.birdies, 0) : rounds[round].birdies);
    const top = Math.max(...counts);
    const tied = counts.flatMap((x, i) => x === top ? [i] : []);
    for (const i of tied) wins[i] += 1 / tied.length;
  }
  return wins.map((w) => w / sim.sims);
}

/** Chance a player shoots under `score` in a round (e.g. breaks 80), or anyone does when `player` is "anyone". */
export function chanceToBreak(sim: SimResult, player: number | "anyone", round: number, score: number): number {
  let hits = 0;
  for (const s of sim.results) {
    const ok = player === "anyone" ? s.some((rounds) => rounds[round].total < score) : s[player][round].total < score;
    if (ok) hits++;
  }
  return hits / sim.sims;
}

/** Head to head over a round or the trip: [a wins, b wins, tie]. */
export function headToHead(sim: SimResult, a: number, b: number, round: number | "trip"): [number, number, number] {
  let wa = 0, wb = 0, tie = 0;
  for (const s of sim.results) {
    const sa = round === "trip" ? s[a].reduce((x, r) => x + r.total, 0) : s[a][round].total;
    const sb = round === "trip" ? s[b].reduce((x, r) => x + r.total, 0) : s[b][round].total;
    if (sa < sb) wa++; else if (sb < sa) wb++; else tie++;
  }
  return [wa / sim.sims, wb / sim.sims, tie / sim.sims];
}

/** Over / under for the group's total birdies (a round or the trip): the line where it's closest to 50 / 50, and the chance of over. */
export function totalBirdiesLine(sim: SimResult, round: number | "trip"): { line: number; over: number } {
  const totals = sim.results.map((s) => s.reduce((a, rounds) => a + (round === "trip" ? rounds.reduce((x, r) => x + r.birdies, 0) : rounds[round].birdies), 0)).sort((x, y) => x - y);
  // Try each half-number line around the middle and keep the one closest to an even split.
  const mid = totals[Math.floor(totals.length / 2)];
  let best = { line: mid + 0.5, over: 0 }, gap = Infinity;
  for (let line = Math.max(0.5, mid - 2.5); line <= mid + 2.5; line += 1) {
    const over = totals.filter((t) => t > line).length / totals.length;
    if (Math.abs(over - 0.5) < gap) { gap = Math.abs(over - 0.5); best = { line, over }; }
  }
  return best;
}

/** A player's expected score and a typical range (10th–90th percentile) for a round. */
export function scoreRange(sim: SimResult, player: number, round: number): { expected: number; low: number; high: number } {
  const totals = sim.results.map((s) => s[player][round].total).sort((x, y) => x - y);
  const at = (q: number) => totals[Math.min(totals.length - 1, Math.floor(q * totals.length))];
  return { expected: Math.round((totals.reduce((a, b) => a + b, 0) / totals.length) * 10) / 10, low: at(0.1), high: at(0.9) };
}
