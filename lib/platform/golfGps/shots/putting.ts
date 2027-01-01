import type { GolfCoordinate } from "../domain";
import { bearingDegrees, moveAlong } from "../distance";
import { pinDistance, shotStart, type HoleShots } from "./model";

/**
 * Putting (owner 2026-12-31): the cursor marks each ball on the green, so a putt's length is simply how far its ball was from
 * the pin. Nothing extra is saved: lengths, the TV's putts and the stats all come from the same spots.
 */
/** Where a ball left for a tap-in is put: this far past the hole. */
export const TAP_IN_FEET = 2;

const FEET_PER_YARD = 3;
/** Feet from the pin, never 0 for a ball that isn't in. */
export const puttFeet = (ball: GolfCoordinate, pin: GolfCoordinate): number => Math.max(1, pinDistance(ball, pin, true).value);

/** Where a ball putted from `ball` stops for a tap-in: just past the hole. */
export const tapInSpot = (pin: GolfCoordinate, ball: GolfCoordinate): GolfCoordinate =>
  moveAlong(pin, bearingDegrees(ball, pin), TAP_IN_FEET / FEET_PER_YARD);

/** Every putt's length in feet, in order. A putt = a shot played from the green (as on the card). */
export function puttLengths(hole: HoleShots): number[] {
  return hole.shots.flatMap((_, i) => { const start = shotStart(hole, i); return start.lie === "green" ? [puttFeet(start.point, hole.pin)] : []; });
}
