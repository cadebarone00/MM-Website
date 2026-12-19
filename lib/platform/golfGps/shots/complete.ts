import { isWholeScore, strokesFromShots, type HoleShots } from "./model";

/** none = no shots; in_progress = shots but not ended; complete = holed out, or Picked up / Conceded with a typed score. */
export type HoleGpsState = "none" | "in_progress" | "complete";

export function holeGpsState(hole: HoleShots | null | undefined): HoleGpsState {
  if (!hole) return "none";
  // A score typed on the card never counts as GPS scored, even when it has dots.
  if (hole.manual) return hole.shots.length > 0 || hole.ending ? "in_progress" : "none";
  if (hole.ending === "holed" && hole.shots[hole.shots.length - 1]?.holed === true) return "complete";
  if (hole.ending === "picked_up" && isWholeScore(hole.typedStrokes)) return "complete";
  if (hole.shots.length === 0 && !hole.ending) return "none";
  return "in_progress";
}

/** Require GPS scoring: the numbers in `holeNumbers`, ascending, that have no complete entry (matched by `HoleShots.hole`, not position). */
export function holesNeedingShots(holes: (HoleShots | null | undefined)[], holeNumbers: number[]): number[] {
  return [...holeNumbers].sort((a, b) => a - b).filter((n) => !holes.some((h) => h?.hole === n && holeGpsState(h) === "complete"));
}

/** A typed score that disagrees with a holed-out hole's dots. Never true for a picked-up hole or an unfinished one. */
export function scoreMismatch(typedStrokes: number | null, hole: HoleShots | null | undefined): boolean {
  if (!isWholeScore(typedStrokes) || !hole || hole.ending !== "holed" || holeGpsState(hole) !== "complete") return false;
  return typedStrokes !== strokesFromShots(hole.shots);
}

/** "Holes 2, 7, 11 need shots" / "Hole 4 needs shots" / "" when none. */
export function holesNeededLabel(holes: number[]): string {
  if (holes.length === 0) return "";
  return holes.length === 1 ? `Hole ${holes[0]} needs shots` : `Holes ${holes.join(", ")} need shots`;
}
