import type { RoundConditions } from "./weather/types.ts";

/**
 * Weather moves the odds (owner 2026-12-17, project_specs.md "Predict: weather moves the odds"). Shots added for
 * everyone in the round (before the handicap scale):
 *   wind: +1 per 5 mph above 10 mph, up to +4 · rain chance 60%+: +1.5 · under 50°F +1, under 40°F +2.
 * Higher handicaps lose a bit more; bad weather also widens the shared swing (more upsets) and costs greens / fairways.
 */
export function weatherShots(c: RoundConditions | null | undefined): number {
  if (!c) return 0;
  const wind = Math.min(4, Math.max(0, (c.windMph - 10) / 5));
  const rain = c.rainChance >= 60 ? 1.5 : 0;
  const cold = c.tempF < 40 ? 2 : c.tempF < 50 ? 1 : 0;
  return wind + rain + cold;
}
/** Scale by handicap: a 9 takes the shots as they are, scratch 75%, an 18 125%, up to 180%. */
export const weatherScale = (index: number | null | undefined) => Math.min(1.8, Math.max(0.6, 0.75 + (index ?? 18) / 36));
/** A player's extra shots for the round. */
export const weatherShift = (c: RoundConditions | null | undefined, index: number | null | undefined) => weatherShots(c) * weatherScale(index);
/** How much wider the round's shared swing gets (1 = calm). */
export const weatherSwing = (c: RoundConditions | null | undefined) => Math.min(1.6, 1 + 0.1 * weatherShots(c));
/** Greens / fairways hit get multiplied by `hit`, 3-putts by `threePutt`. */
export function weatherStats(c: RoundConditions | null | undefined): { hit: number; threePutt: number } {
  const shots = weatherShots(c);
  return { hit: Math.max(0.75, 1 - 0.03 * shots), threePutt: Math.min(1.35, 1 + 0.04 * shots) };
}
