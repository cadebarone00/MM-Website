import type { HolesChoice, ScoringCourse } from "@/lib/platform/personalRound";
import { holeRange } from "@/lib/platform/personalRound";
import type { MyStats } from "./useRoundScoring.ts";

/**
 * Made-up data for the scoring simulators (Building blocks → Simulators → Import Round / Play, 2026-12-06): one sample
 * course and pre-filled scores / stats for a "Start at" choice. Nothing here is a real course or a real round.
 */
const PAR = [4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4];
const yards = (base: number) => PAR.map((p, i) => (p === 3 ? 150 : p === 4 ? 370 : 510) + base + (i % 4) * 12);

export const SAMPLE_SCORING_COURSE: ScoringCourse = {
  ref: "simulator-sample-course",
  name: "Simulator Sample Links",
  place: "Pretend City, TX",
  par: PAR,
  strokeIndex: [7, 11, 17, 1, 9, 5, 15, 3, 13, 8, 12, 18, 2, 10, 6, 16, 4, 14],
  tees: [
    { name: "Blue", rating: 71.8, slope: 129, yards: yards(25).reduce((a, b) => a + b, 0), holeYards: yards(25) },
    { name: "White", rating: 69.9, slope: 123, yards: yards(0).reduce((a, b) => a + b, 0), holeYards: yards(0) },
  ],
};

/** How far into the round the simulator starts: nothing, half the holes, or every hole but none / the last one. */
export type SampleStart = "empty" | "half" | "lastHole" | "all";
const OFF = [1, 0, 0, 1, 0, -1, 0, 1, 0, 0, 2, 0, 0, 1, 0, 0, -1, 1]; // a mix of pars, bogeys, a birdie, a double

/** Holes filled in for a start choice, in playing order (index 0–17, null = not entered yet). */
export function sampleStrokes(holes: HolesChoice, start: SampleStart): (number | null)[] {
  const [from, to] = holeRange(holes);
  const filled = start === "empty" ? 0 : start === "half" ? Math.floor((to - from) / 2) : start === "lastHole" ? to - from - 1 : to - from;
  return PAR.map((p, h) => (h >= from && h < from + filled ? p + OFF[h] : null));
}

/** Putts / fairway / green / penalties for every hole that has a score (no fairway on a par 3), like a real card. */
export function sampleStats(strokes: (number | null)[]): MyStats {
  // A possible card (owner 2026-12-30): putts lower than the score, and a green is hit only when score minus putts allows it.
  const putts = strokes.map((s, h) => (s == null ? null : Math.min(s - 1, h % 3 === 0 ? 1 : 2)));
  return {
    putts,
    fairways: strokes.map((s, h) => (s == null || PAR[h] === 3 ? null : h % 4 === 1 ? "left" : "center")),
    greens: strokes.map((s, h) => (s == null ? null : s - (putts[h] ?? 0) <= PAR[h] - 2 ? "center" : "down")),
    penalties: strokes.map((s, h) => ({ fairway: s != null && OFF[h] === 2, green: false })),
  };
}
