import { readHole } from "../stats/hole.ts";
import type { Fix, RecHole } from "./types.ts";

export interface RawHole { n: number; par: number | null; strokes: number | null; putts: number | null; fairway: RecHole["fairway"]; green: boolean | null }

/**
 * A Records hole is read by the Stats truth's one reading step (lib/platform/stats/hole.ts `readHole`), so Records count
 * the same hole every other screen does (owner 2026-12-30, replacing the 2026-12-20 fix rules): nothing is corrected.
 * The green is the box the player ticked. Putts that are not possible for the score (cards saved before the entry check)
 * count as not entered and are reported; they are never changed to a guess.
 */
export function fixHole(raw: RawHole, note: (fix: Pick<Fix, "hole" | "rule" | "from" | "to">) => void): RecHole {
  return readHole({ n: raw.n, par: raw.par, strokes: raw.strokes, putts: raw.putts, fairway: raw.fairway, green: raw.green },
    () => note({ hole: raw.n, rule: "putts-not-possible", from: `${raw.putts} putts on a ${raw.strokes}`, to: "not counted" }));
}

/** The same course however it was typed: "Mission Hills Country Club – Arnold Palmer Course" = "Mission Hills CC - Arnold Palmer". */
export const courseKey = (name: string) => name.toLowerCase().replace(/country club/g, "cc").replace(/golf (club|course)/g, " ")
  .replace(/[^a-z0-9]+/g, " ").replace(/\b(the|course|gc)\b/g, " ").replace(/\s+/g, " ").trim();
export const nameKey = (name: string) => `name:${name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()}`;
