import { strokesFromShots, type HoleShots } from "./model";

/** none = no shots; in_progress = shots but not ended; complete = holed out, or Picked up / Conceded with a typed score. */
export type HoleGpsState = "none" | "in_progress" | "complete";

export function holeGpsState(hole: HoleShots | null | undefined): HoleGpsState {
  if (!hole) return "none";
  if (hole.ending === "holed" && hole.shots[hole.shots.length - 1]?.holed === true) return "complete";
  if (hole.ending === "picked_up" && Number.isInteger(hole.typedStrokes) && (hole.typedStrokes as number) >= 1) return "complete";
  if (hole.shots.length === 0 && !hole.ending) return "none";
  return "in_progress";
}

/** Require GPS scoring: hole numbers (1-based, ascending) that still need shots dropped and ended. */
export function holesNeedingShots(holes: (HoleShots | null | undefined)[], holesPlayed: 9 | 18): number[] {
  const needed: number[] = [];
  for (let i = 0; i < holesPlayed; i++) if (holeGpsState(holes[i]) !== "complete") needed.push(i + 1);
  return needed;
}

/** A typed score that disagrees with a holed-out hole's dots. Never true for a picked-up hole or an unfinished one. */
export function scoreMismatch(typedStrokes: number | null, hole: HoleShots | null | undefined): boolean {
  if (typedStrokes === null || !hole || hole.ending !== "holed" || holeGpsState(hole) !== "complete") return false;
  return typedStrokes !== strokesFromShots(hole.shots);
}

/** "Holes 2, 7, 11 need shots" / "Hole 4 needs shots" / "" when none. */
export function holesNeededLabel(holes: number[]): string {
  if (holes.length === 0) return "";
  return holes.length === 1 ? `Hole ${holes[0]} needs shots` : `Holes ${holes.join(", ")} need shots`;
}
