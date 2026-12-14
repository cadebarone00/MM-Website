import type { TripRoundScoring } from "../tripScoring.ts";

/** A player's own score per hole (hole 1 first): the entry they scored and entered themselves; null = not entered. */
export function ownStrokes(scoring: TripRoundScoring, id: string, holeCount: number): (number | null)[] {
  const out: (number | null)[] = Array.from({ length: holeCount }, () => null);
  for (const e of scoring.entries) {
    if (e.scoredProfileId === id && e.enteredByProfileId === id && e.hole >= 1 && e.hole <= holeCount) out[e.hole - 1] = e.strokes;
  }
  return out;
}
