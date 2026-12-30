import { isKnownPar } from "../../golf/holeResult.ts";
import type { Fairway, StatHole } from "./types.ts";

/**
 * THE score-and-putts rule (owner 2026-12-30): putts must be lower than the score, because at least one stroke is not a
 * putt (a hole-in-one is 1 stroke, 0 putts). The round sheet, the stat-edit screen, imports and the server all ask this
 * one function. A number that fails is never corrected quietly: the player is stopped when they enter it.
 */
export const puttsFit = (strokes: number, putts: number) => Number.isInteger(putts) && putts >= 0 && putts < strokes;

/** The words shown when they do not fit (owner 2026-12-30: name the two values, "X & Y are not possible"). */
export const PUTTS_MISFIT = "Score & Putts are not possible";
export const puttsMisfitMessage = (_strokes?: number, _putts?: number) => PUTTS_MISFIT;

/**
 * THE green-and-putts rule (owner 2026-12-30): the ticked box is the truth for a green, but a tick that cannot be true is
 * stopped at entry like any other impossibility. A green hit in regulation means on the green in par minus 2 or fewer,
 * and every stroke after that is a putt, so score minus putts can be at most par minus 2. A green ticked HIT with numbers
 * that say otherwise (par 4, score 5, 2 putts) is not possible. The other way round is allowed: a green ticked MISS with
 * "regulation" numbers happens whenever a player putts from the fringe.
 * Nothing to check without putts, a known par, or a tick.
 */
export const greenFits = (par: number | null | undefined, strokes: number, putts: number | null | undefined, greenHit: boolean | null | undefined) =>
  !(greenHit === true && typeof putts === "number" && isKnownPar(par) && strokes - putts > par - 2);
export const GREEN_MISFIT = "Green & Putts are not possible";

/**
 * Why a hole cannot be submitted as entered, in the player's words, or null when it is fine. The round sheet, the
 * stat-edit screen and imports all ask this one function, then stop (a small haptic and these words) until it is fixed.
 */
export function holeStop(hole: { par: number | null | undefined; strokes: number; putts: number | null | undefined; greenHit: boolean | null | undefined }): string | null {
  if (typeof hole.putts === "number" && !puttsFit(hole.strokes, hole.putts)) return PUTTS_MISFIT;
  if (!greenFits(hole.par, hole.strokes, hole.putts, hole.greenHit)) return GREEN_MISFIT;
  return null;
}

export interface RawHole {
  n: number; par: number | null | undefined; strokes: number | null | undefined; putts: number | null | undefined;
  /** "center" = hit; "left" / "right" keep their side; anything else recorded ("up", "down", "miss") = a miss. */
  fairway: string | null | undefined;
  /** The ticked box: true / false, or the app's shot result where "center" = hit and anything else = a miss. */
  green: string | boolean | null | undefined;
}

/**
 * The one reading step every hole passes through before it is counted. It corrects nothing (owner 2026-12-30: the ticked
 * green counts; putts are never changed). Plain rules only:
 *  - no score = nothing on the hole counts;
 *  - a par that is not a real par (2 to 7) is unknown;
 *  - a fairway only exists on a par 4 or longer with a known par;
 *  - putts that do not fit the score (cards saved before the entry check) count as not entered, and are reported.
 */
export function readHole(raw: RawHole, misfit?: (detail: string) => void): StatHole {
  const par = isKnownPar(raw.par) ? raw.par : null;
  const strokes = typeof raw.strokes === "number" && Number.isInteger(raw.strokes) && raw.strokes >= 1 ? raw.strokes : null;
  if (strokes === null) return { n: raw.n, par, strokes: null, putts: null, fairway: null, gir: null };
  let putts = typeof raw.putts === "number" ? raw.putts : null;
  if (putts !== null && !puttsFit(strokes, putts)) { misfit?.(puttsMisfitMessage(strokes, putts)); putts = null; }
  const side = raw.fairway;
  const fairway: Fairway | null = par === null || par <= 3 || !side ? null : side === "center" || side === "left" || side === "right" ? side : "miss";
  const gir = typeof raw.green === "boolean" ? raw.green : raw.green ? raw.green === "center" : null;
  return { n: raw.n, par, strokes, putts, fairway, gir };
}
