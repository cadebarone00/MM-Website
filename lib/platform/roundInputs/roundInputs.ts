import { courseHandicap, strokesReceived } from "../roundGames.ts";

/**
 * THE strokes answer and THE pars reader for a trip round (docs/superpowers/specs/2026-12-30-strokes-and-pars-truth-design.md,
 * owner 2026-12-30). Every calculator that needs "which holes does this player get a stroke on" or "what are the pars"
 * is handed this one answer; none of them works it out again.
 *
 * The owner's rules:
 *  - A round always has pars: only a course with its full scorecard can be played. If they are somehow missing, `pars`
 *    is null and nothing that needs par is worked out. There is no made-up course.
 *  - A player's handicap for a round is the one they had on that round's date (the caller passes it in already frozen),
 *    so a finished net result never changes later.
 *  - A player in a net round with no handicap gets no strokes (they play as a 0) and is listed in `noHandicap`, so the
 *    organizer can be warned. Everyone else still plays net.
 *  - A course with no hole handicaps (which holes are hardest): net TOTALS still work (gross minus the course handicap),
 *    but nobody gets strokes on particular holes (`perHole` is false), so net match play and net skins play gross for
 *    that round and the organizer is warned. Strokes are never handed out in hole order 1, 2, 3.
 */
export interface RoundCourse {
  /** The round's 18 pars, or null when there are none. */
  pars: number[] | null;
  /** The tee's rating and slope; null when the tee has none (the course handicap is then the handicap index). */
  rating: number | null; slope: number | null;
  /** Each hole's handicap, 1 = hardest, all 18 different; null when the course has none. */
  strokeIndex: number[] | null;
}

export interface RoundInputs {
  pars: number[] | null;
  /** Whole strokes each player gets for the round (their course handicap). Only players with a known handicap. */
  courseHandicap: Record<string, number>;
  /** True when strokes can be placed on holes (pars and hole handicaps are both known). */
  perHole: boolean;
  /** Strokes on each hole (index 0 = hole 1) for every player; all zeros for a player with no handicap, or when `perHole` is false. */
  strokes: Record<string, number[]>;
  /** Players in the round with no handicap: they play as a 0. */
  noHandicap: string[];
}

const validPars = (pars: number[] | null | undefined): number[] | null =>
  Array.isArray(pars) && pars.length === 18 && pars.every((p) => Number.isInteger(p) && p >= 2 && p <= 7) ? pars : null;
const validIndex = (index: number[] | null | undefined): number[] | null =>
  Array.isArray(index) && index.length === 18 && index.every((n) => Number.isInteger(n) && n >= 1 && n <= 18) && new Set(index).size === 18 ? index : null;

/** `handicaps`: player → handicap index as of the round's date; a player missing from it has no handicap. */
export function roundInputs(course: RoundCourse, players: string[], handicaps: Record<string, number | null | undefined>): RoundInputs {
  const pars = validPars(course.pars), strokeIndex = validIndex(course.strokeIndex);
  const perHole = pars !== null && strokeIndex !== null;
  const none = () => Array<number>(18).fill(0);
  const out: RoundInputs = { pars, courseHandicap: {}, perHole, strokes: {}, noHandicap: [] };
  for (const id of players) {
    const index = handicaps[id];
    out.strokes[id] = none();
    if (typeof index !== "number" || !Number.isFinite(index)) { out.noHandicap.push(id); continue; }
    if (!pars) continue; // no pars: a course handicap needs the course par
    const gameCourse = { par: pars, rating: course.rating, slope: course.slope, ...(strokeIndex ? { strokeIndex } : {}) };
    out.courseHandicap[id] = courseHandicap(index, gameCourse, [0, 18]);
    if (perHole) out.strokes[id] = strokesReceived(out.courseHandicap[id], gameCourse, [0, 18]);
  }
  return out;
}

/** A player's net total for the round from their gross total; null when they have no handicap or there are no pars. */
export const netTotal = (inputs: RoundInputs, player: string, gross: number): number | null =>
  player in inputs.courseHandicap ? gross - inputs.courseHandicap[player] : null;

/**
 * A net round's strokes for these players, keyed by the name a calculator knows them by (Counting Scores, team strokes
 * and Pairs work by trip name). Nothing is worked out here: it only re-keys THE strokes answer.
 * `received`: strokes on each hole. `totals`: on a course with no hole handicaps, each player's whole course handicap
 * instead (net totals still work; no strokes on particular holes). A round with no inputs plays gross.
 */
export function netStrokes(inputs: RoundInputs | undefined, ids: string[], nameOf: Map<string, string>): { received?: Record<string, number[]>; totals?: Record<string, number> } {
  if (!inputs) return {};
  const byName = <T,>(pick: (id: string) => T | undefined) => Object.fromEntries(ids.flatMap((id) => { const value = pick(id); return value === undefined ? [] : [[nameOf.get(id) ?? id, value] as const]; }));
  return inputs.perHole ? { received: byName((id) => inputs.strokes[id]) } : { totals: byName((id) => inputs.courseHandicap[id]) };
}

/**
 * What a NET round is still missing, in the organizer's words, for the "Round isn't set up yet" warning (owner
 * 2026-12-30). Empty = all set. Pars are not checked here: before a round starts they come with the course.
 */
export function netSetupGaps(course: Pick<RoundCourse, "strokeIndex">, players: string[], handicaps: Record<string, number | null | undefined>): string[] {
  const gaps: string[] = [];
  const none = players.filter((id) => typeof handicaps[id] !== "number" || !Number.isFinite(handicaps[id] as number)).length;
  if (none) gaps.push(`${none} ${none === 1 ? "player has" : "players have"} no handicap, so they get no strokes`);
  if (!validIndex(course.strokeIndex)) gaps.push("the course has no hole handicaps, so net matches and skins play gross");
  return gaps;
}
