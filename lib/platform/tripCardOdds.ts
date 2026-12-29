import { matchShifts, matchSkill } from "./predictMatchPlay";
import { buildPlayerModel, rookieShifts, shifted, modelIndexes, forCourse, OUTCOMES, profileMean, tiltTo, todayForm, type CourseSetup, type PlayerModel } from "./predictModel";
import { courseHandicap, strokesReceived } from "./roundGames";
import type { TripSetup } from "./predictBets";

/**
 * My Trips cards → live odds, worked out EXACTLY instead of with pretend rounds (project_specs.md "My Trips cards").
 * Same player profiles as Predict (predictModel.ts: their real history, tilted for the course), same match rules as
 * priceTrip (best ball, net strokes on the hardest holes, Nassau = front + back + overall), so the numbers line up with
 * the Predict tab — but each match is added up hole by hole over every possible lead, which takes thousandths of a
 * second, so it can re-run on every score. Holes already scored count as real. Each match is treated on its own.
 */

/** Chances from one side's view: [win, halve, lose]. */
export type Chances = [number, number, number];
export interface MatchOdds {
  chances: Chances; /** Already decided (or every hole played): the chances are certain. */ done: boolean;
  /** Points the left side is expected to get (exact once done) out of `worth` (points × 2 for an 18-hole Nassau: ½ + ½ + 1). */
  leftPoints: number; worth: number;
}
export interface CardOdds {
  /** [team 0 wins, tie, team 1 wins]; null when the trip has no team matches. */
  team: Chances | null;
  /** Per round, per match (same order as setup.rounds[r].matches), from the LEFT side's view. */
  matches: MatchOdds[][];
}
export interface NextMatch { round: number; index: number; side: "left" | "right"; /** [mine wins, halve, theirs wins]. */ chances: Chances }

type Dist = Map<number, number>; // value → chance
const clampPar = (par: number) => Math.min(5, Math.max(3, par)) as 3 | 4 | 5;

/** One player's chance of each net score on a hole (a real score = certain). */
function holeDist(model: PlayerModel, par: number, real: number | null | undefined, stroke: number): Dist {
  if (real !== null && real !== undefined) return new Map([[real - stroke, 1]]);
  const d = new Map<number, number>();
  model.byPar[clampPar(par)].forEach((p, k) => d.set(par + OUTCOMES[k] - stroke, p));
  return d;
}

/** Best ball: chance of each lowest score across the side's players. */
function bestOf(dists: Dist[]): Dist {
  if (dists.length === 1) return dists[0];
  const values = [...new Set(dists.flatMap((d) => [...d.keys()]))].sort((a, b) => a - b);
  const out = new Map<number, number>();
  let prev = 0;
  const below = dists.map(() => 0); // P(score <= x) per player
  for (const x of values) {
    dists.forEach((d, i) => { below[i] += d.get(x) ?? 0; });
    const atMost = 1 - below.reduce((a, b) => a * (1 - b), 1);
    if (atMost - prev > 0) out.set(x, atMost - prev);
    prev = atMost;
  }
  return out;
}

/** Left side's [win, halve, lose] on one hole (lower wins). */
function holeChances(left: Dist, right: Dist): Chances {
  let w = 0, h = 0, l = 0;
  for (const [a, pa] of left) for (const [b, pb] of right) { if (a < b) w += pa * pb; else if (a > b) l += pa * pb; else h += pa * pb; }
  return [w, h, l];
}

const add = (d: Dist, k: number, p: number) => d.set(k, (d.get(k) ?? 0) + p);
const result = (lead: number) => (lead > 0 ? 1 : lead < 0 ? 0 : 0.5);
const key = (points: number) => Math.round(points * 1000);

/**
 * One match: the chance of each final [front lead, back lead] (back only used for Nassau on 18 holes), read into
 * the overall [win, halve, lose] and the left side's points.
 */
function matchOdds(holes: Chances[], nassau: boolean, points: number, configured?: [number, number, number]): { odds: MatchOdds; leftPoints: Dist } {
  const split = nassau && holes.length === 18 ? 9 : holes.length;
  let states = new Map<string, number>([["0,0", 1]]);
  holes.forEach(([w, h, l], i) => {
    const next = new Map<string, number>();
    for (const [state, p] of states) {
      const [front, back] = state.split(",").map(Number);
      const move = (d: number, q: number) => {
        if (q <= 0) return;
        const k = i < split ? `${front + d},${back}` : `${front},${back + d}`;
        next.set(k, (next.get(k) ?? 0) + p * q);
      };
      move(1, w); move(0, h); move(-1, l);
    }
    states = next;
  });
  const chances: Chances = [0, 0, 0];
  const leftPoints: Dist = new Map();
  for (const [state, p] of states) {
    const [front, back] = state.split(",").map(Number);
    const total = front + back;
    chances[total > 0 ? 0 : total < 0 ? 2 : 1] += p;
    const values = configured ?? [points / 2, points / 2, points];
    const won = split < holes.length ? values[0] * result(front) + values[1] * result(back) + values[2] * result(total) : points * result(total);
    add(leftPoints, key(won), p);
  }
  const done = Math.max(...chances) > 1 - 1e-9;
  const worth = split < holes.length ? (configured ?? [points / 2, points / 2, points]).reduce((sum, value) => sum + value, 0) : points;
  const expected = [...leftPoints].reduce((a, [k, p]) => a + (k / 1000) * p, 0);
  return { odds: { chances, done, leftPoints: expected, worth }, leftPoints };
}

/** Every card number for a trip: each match's odds and the team winner. Profiles are built once per call. */
export function cardOdds(setup: TripSetup, models: PlayerModel[] = buildCardModels(setup)): CardOdds {
  const { players, rounds } = setup;
  const index = new Map(players.map((p, i) => [p.id, i]));
  let team0: Dist = new Map([[0, 1]]);
  let totalPoints = 0, anyMatch = false;

  const matches = rounds.map((round, r) => {
    const course = round.course;
    const range: [number, number] = [0, course.par.length];
    // Same as Predict: today's form so far carries into the holes left (owner audit 2026-12-03).
    const tuned = models.map((m, p) => {
      const base = forCourse(m, course), form = todayForm(base, course, setup.live?.holes?.[players[p].id]?.[r] ?? []);
      if (!form.played) return base;
      const shift = form.mean / course.par.length, byPar = { ...base.byPar };
      for (const par of [3, 4, 5] as const) byPar[par] = tiltTo(base.byPar[par], profileMean(base.byPar[par]) + shift);
      return { ...base, byPar };
    });
    // Same as Predict: only a real handicap gets strokes.
    const received = players.map((p) => strokesReceived(courseHandicap(p.handicapIndex ?? 0, course, range), course, range));
    return round.matches.map((match) => {
      const side = (ids: string[]) => ids.map((id) => index.get(id)).filter((i): i is number => i !== undefined);
      const left = side(match.left), right = side(match.right);
      if (!left.length || !right.length) return { chances: [0, 1, 0] as Chances, done: false, leftPoints: 0, worth: 0 };
      // Matches are closer than scores say, as in Predict (owner 2026-12-29).
      const everyone = [...left, ...right], shifts = matchShifts(everyone.map((p) => matchSkill(forCourse(models[p], course), match.net ? received[p] : undefined)));
      const inMatch = new Map(everyone.map((p, i) => [p, shifted(tuned[p], shifts[i])]));
      const sideDist = (ps: number[], h: number) => bestOf(ps.map((p) => holeDist(inMatch.get(p)!, course.par[h], setup.live?.holes?.[players[p].id]?.[r]?.[h], match.net ? received[p][h] : 0)));
      const holes = course.par.map((_, h) => holeChances(sideDist(left, h), sideDist(right, h)));
      const { odds, leftPoints } = matchOdds(holes, match.nassau, match.points, match.nassauPoints);
      if (setup.teamEvent) {
        anyMatch = true;
        const leftIsTeam0 = (players[left[0]].team ?? 0) === 0;
        const isFullNassau = match.nassau && course.par.length === 18;
        const worth = isFullNassau ? (match.nassauPoints ?? [match.points / 2, match.points / 2, match.points]).reduce((sum, value) => sum + value, 0) : match.points;
        totalPoints += worth;
        // Convolve: team 0's points so far + this match's points for team 0.
        const next: Dist = new Map();
        for (const [a, pa] of team0) for (const [b, pb] of leftPoints) add(next, a + (leftIsTeam0 ? b : key(worth) - b), pa * pb);
        team0 = next;
      }
      return odds;
    });
  });

  let team: Chances | null = null;
  if (anyMatch) {
    team = [0, 0, 0];
    const half = key(totalPoints) / 2;
    for (const [pts, p] of team0) team[pts > half ? 0 : pts < half ? 2 : 1] += p;
  }
  return { team, matches };
}

/** Player profiles from history (the slow part): build once, reuse for every live update of the round. */
export function buildCardModels(setup: TripSetup): PlayerModel[] {
  const indexes = modelIndexes(setup.players);
  return setup.players.map((p, i) => p.model ? { ...p.model, id: p.id, name: p.name } : buildPlayerModel(p.id, p.name, p.rounds, indexes[i]));
}
/** The same for a real trip's players: rookies pulled toward the group, as Predict's own profiles are (owner 2026-12-29). */
export function buildTripCardModels(setup: TripSetup): PlayerModel[] {
  const own = buildCardModels(setup), net = setup.net ?? setup.rounds.some((r) => r.matches.some((m) => m.net));
  const shifts = rookieShifts(setup.players.map((p, i) => ({ model: own[i], rounds: p.rounds })), net);
  return own.map((m, i) => shifted(m, shifts[i]));
}

/** My next match: the first one I'm in, from the current round on, that isn't decided yet. Null = none left. */
export function nextMatchFor(setup: TripSetup, odds: CardOdds, playerId: string): NextMatch | null {
  for (let r = Math.max(0, setup.currentRound ?? 0); r < setup.rounds.length; r++) {
    for (const [i, match] of setup.rounds[r].matches.entries()) {
      const side = match.left.includes(playerId) ? "left" : match.right.includes(playerId) ? "right" : null;
      const o = odds.matches[r]?.[i];
      if (!side || !o || o.done) continue;
      const [w, h, l] = o.chances;
      return { round: r, index: i, side, chances: side === "left" ? [w, h, l] : [l, h, w] };
    }
  }
  return null;
}

/**
 * Matchup Stats (owner 2026-12-17): the chance one side beats the other in a match that isn't set yet, on one course,
 * by the same hole-by-hole rules as the card (best ball for pairs). `received`: each player's strokes per hole (left
 * players first, then right), or null for gross. Returns the left side's [win, halve, lose].
 */
export function headToHeadChances(left: PlayerModel[], right: PlayerModel[], course: CourseSetup, received: number[][] | null): Chances {
  const tuned = [...left, ...right].map((m) => forCourse(m, course));
  const side = (from: number, count: number, h: number) =>
    bestOf(tuned.slice(from, from + count).map((m, k) => holeDist(m, course.par[h], null, received?.[from + k]?.[h] ?? 0)));
  const holes = course.par.map((_, h) => holeChances(side(0, left.length, h), side(left.length, right.length, h)));
  return matchOdds(holes, false, 1).odds.chances;
}

/** Net match strokes: each player's course handicap less the lowest one in the match, spread over the hardest holes. */
export function matchStrokes(handicaps: (number | null)[], course: CourseSetup): { strokes: number[]; perHole: number[][] } {
  const range: [number, number] = [0, course.par.length];
  const full = handicaps.map((h) => courseHandicap(h ?? 0, course, range));
  const low = Math.min(...full);
  const strokes = full.map((c) => c - low);
  return { strokes, perHole: strokes.map((s) => strokesReceived(s, course, range)) };
}
