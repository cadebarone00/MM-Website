import { isKnownPar } from "../../golf/holeResult.ts";
import type { Fairway, StatHole } from "./types.ts";

/**
 * THE score-and-putts rule (owner 2026-12-30): putts must be lower than the score, because at least one stroke is not a
 * putt (a hole-in-one is 1 stroke, 0 putts). The round sheet, the stat-edit screen, imports and the server all ask this
 * one function. A number that fails is never corrected quietly: the player is stopped when they enter it.
 */
export const puttsFit = (strokes: number, putts: number) => Number.isInteger(putts) && putts >= 0 && putts < strokes;

/** The words shown when they do not fit ("Score 2 and Putts 2 do not align"). */
export const puttsMisfitMessage = (strokes: number, putts: number) => `Score ${strokes} and Putts ${putts} do not align`;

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
