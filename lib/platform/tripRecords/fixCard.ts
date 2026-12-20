import type { Fix, RecHole } from "./types.ts";

export interface RawHole { n: number; par: number | null; strokes: number | null; putts: number | null; fairway: RecHole["fairway"]; green: boolean | null }

/**
 * The owner's fix rules (2026-12-20), applied to every card when it's read; saved cards never change.
 * 1. Score beats putts: putts can't reach the score, so too many = score minus 1. 2. App beats website: only the app's
 * numbers come in. 3. A blank in the app is filled by the caller from the website. 4. Greens follow the math: hit when
 * score minus putts is par minus 2 or better; with no putts, the marked green.
 */
export function fixHole(raw: RawHole, note: (fix: Pick<Fix, "hole" | "rule" | "from" | "to">) => void): RecHole {
  const { n, par, strokes } = raw;
  let putts = strokes === null ? null : raw.putts;
  if (strokes !== null && putts !== null && putts >= strokes) {
    note({ hole: n, rule: "score-beats-putts", from: `${putts} putts on a ${strokes}`, to: `${strokes - 1}` });
    putts = strokes - 1;
  }
  let gir = strokes === null ? null : raw.green;
  if (strokes !== null && putts !== null && par !== null && raw.green !== null) {
    gir = strokes - putts <= par - 2;
    if (gir !== raw.green) note({ hole: n, rule: "green-from-score", from: raw.green ? "hit" : "missed", to: gir ? "hit" : "missed" });
  }
  return { n, par, strokes, putts, fairway: strokes === null || (par !== null && par <= 3) ? null : raw.fairway, gir };
}

/** The same course however it was typed: "Mission Hills Country Club – Arnold Palmer Course" = "Mission Hills CC - Arnold Palmer". */
export const courseKey = (name: string) => name.toLowerCase().replace(/country club/g, "cc").replace(/golf (club|course)/g, " ")
  .replace(/[^a-z0-9]+/g, " ").replace(/\b(the|course|gc)\b/g, " ").replace(/\s+/g, " ").trim();
export const nameKey = (name: string) => `name:${name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()}`;
