import type { GolfCoordinate } from "../domain";
import type { HoleShots } from "./model";

/** A shot's dot on the hole maps. */
export interface ShotMark {
  /** The shot's index in the hole's shots. */
  key: number;
  point: GolfCoordinate;
  /** Numbered in the order they show (a lost ball has no spot, so no dot). */
  label: string;
  /** The ball ended in trouble: drawn red, and its line stops there (owner 2026-12-31). */
  penalty?: true;
  /** Where the next shot was dropped. */
  drop?: GolfCoordinate;
  /** The next shot was played again from where this one started. */
  replay?: true;
}

export function shotMarks(hole: HoleShots): ShotMark[] {
  return hole.shots.flatMap((shot, key) => (shot.end ? [{ shot, key, point: shot.end }] : [])).map(({ shot, key, point }, n) => {
    // A stroke added on the green is played from the ball itself: not in trouble, so nothing breaks.
    const inPlace = !!shot.drop && shot.drop.lat === point.lat && shot.drop.lng === point.lng;
    return { key, point, label: String(n + 1), ...(shot.penalty && !inPlace ? { penalty: true as const } : {}), ...(shot.drop && !inPlace ? { drop: shot.drop } : {}), ...(shot.replay ? { replay: true as const } : {}) };
  });
}

/** Where the line to dot `index` starts (index = the number of dots: the next shot): the tee, a dot, or that dot's drop spot. */
export function lineStart(dots: readonly { drop?: unknown; replay?: boolean }[], index: number): "tee" | { dot: number; drop: boolean } {
  let i = index;
  while (i > 0 && dots[i - 1].replay) i--;
  return i === 0 ? "tee" : { dot: i - 1, drop: !!dots[i - 1].drop };
}
