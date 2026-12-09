import type { SkyPoint } from "./astro.ts";

/**
 * Placing real sky objects on the Play box (project_specs.md "Earth-sky simulator on the Play box", owner 2026-12-08).
 * Pure and tested. The photo looks north (heading 0). The SKY is drawn as a wide panorama (owner 2026-12-08: "wide sky,
 * keep north"): the box's width spans WIDE_SKY_DEGREES (east edge on the right, west edge on the left), so moonrise /
 * moonset and sunrise / sunset land in view; up / down keeps the photo's real scale.
 */

/** How many degrees of sky the box's width shows (east edge to west edge through north). */
export const WIDE_SKY_DEGREES = 180;
/** Things just past an edge (sun / moon) peek in at that edge until they're this far round. */
export const PEEK_DEGREES = 115;

export type SkyView = { heading: number; pxPerDegX: number; pxPerDegY: number; centerX: number; horizonY: number };

/** Degrees left (-) / right (+) of straight ahead. */
export function aheadOf(azimuth: number, heading = 0): number {
  return ((azimuth - heading + 540) % 360) - 180;
}

/** Sky position (azimuth / altitude) → a point on screen. Off-screen points come back off-screen; the caller skips them. */
export function project(point: SkyPoint, view: SkyView): { x: number; y: number } {
  return { x: view.centerX + aheadOf(point.azimuth, view.heading) * view.pxPerDegX, y: view.horizonY - point.altitude * view.pxPerDegY };
}

/** Like project, but a sun / moon just past an edge is pinned half-in at that edge; null when it's too far round. */
export function projectPeeking(point: SkyPoint, view: SkyView, width: number, disc: number): { x: number; y: number } | null {
  const rel = aheadOf(point.azimuth, view.heading);
  if (Math.abs(rel) > PEEK_DEGREES) return null;
  const { x, y } = project(point, view);
  return { x: Math.min(width + disc * 0.1, Math.max(-disc * 0.1, x)), y };
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * How visible a star is (0..1) for how far the sun is below the horizon. Brighter stars come out first at dusk and go last
 * at dawn: a magnitude-0 star shows once the sun is ~4° down, a faint magnitude-5 one needs ~14°.
 */
export function starVisibility(mag: number, sunElevation: number): number {
  const needsSunBelow = -4 - mag * 2;
  return clamp01((needsSunBelow - sunElevation) / 4);
}

/** Star dot size in points: bright stars bigger. */
export function starSize(mag: number): number {
  return Math.max(0.8, 2.8 - mag * 0.45);
}

/** How bright the moon disc shows: pale by day, full at night, fading as it touches the horizon. 0 = below it. */
export function moonVisibility(moonAltitude: number, sunElevation: number): number {
  if (moonAltitude < -1) return 0;
  const day = clamp01((sunElevation + 6) / 12);
  return (1 - 0.5 * day) * clamp01((moonAltitude + 1) / 3);
}
