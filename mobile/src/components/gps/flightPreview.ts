import { APEX_MAX_FEET, flightPath } from "@/lib/platform/golfGps/shots/flight";

/**
 * The shot details sheet's little tracer, seen from BEHIND THE BALL (the player's own view), flying away. Generic on
 * purpose: one made-up 165-yard shot, no real hole. A simple perspective looking down the target line from a camera
 * CAMERA_BACK meters behind the ball and CAMERA_UP meters above the ground: x from side / depth, y from the horizon
 * minus height / depth. The sideways scale is set so a full curve uses the box's width (a real 8 degree start line
 * would be a few pixels); the up scale so the highest apex reaches the top. Every height and shape stays in the box.
 */
export const PREVIEW_SHOT_METERS = 165 * 0.9144;
const CAMERA_BACK = 2;
const CAMERA_UP = 1.7;
const MARGIN = 8;

export type PreviewPoint = { x: number; y: number; depth: number };
type Size = { width: number; height: number };

// The worst cases the scales are fitted to: how far above eye level (per meter of depth) the highest apex climbs, and
// how far sideways a full curve goes. Neither depends on the box, so worked out once.
const rise = (p: { along: number; up: number }) => (p.up - CAMERA_UP) / (p.along + CAMERA_BACK);
const MAX_RISE = Math.max(...flightPath({ lengthMeters: PREVIEW_SHOT_METERS, apexFeet: APEX_MAX_FEET, curve: 0, roll: false }).map(rise));
const MAX_SIDE = Math.max(...flightPath({ lengthMeters: PREVIEW_SHOT_METERS, apexFeet: APEX_MAX_FEET, curve: 1, roll: false })
  .map((p) => Math.abs(p.side) / (p.along + CAMERA_BACK)));
/** The ball at the camera's feet: how far below eye level (per meter of depth) the start is. */
const START_DROP = CAMERA_UP / CAMERA_BACK;

function scales({ width, height }: Size) {
  // The start sits MARGIN above the bottom and the highest apex MARGIN below the top.
  const up = (height - 2 * MARGIN) / (MAX_RISE + START_DROP);
  return { up, side: (width / 2 - MARGIN) / MAX_SIDE, horizon: MARGIN + MAX_RISE * up, center: width / 2 };
}

/** The tracer's points on screen (pixels from the box's top left), start first. `depth` = meters from the camera. */
export function previewPoints(apexFeet: number, curve: number, size: Size): PreviewPoint[] {
  const s = scales(size);
  return flightPath({ lengthMeters: PREVIEW_SHOT_METERS, apexFeet, curve, roll: false }).map((p) => {
    const depth = p.along + CAMERA_BACK;
    return { x: s.center + (s.side * p.side) / depth, y: s.horizon + (s.up * (CAMERA_UP - p.up)) / depth, depth };
  });
}

/** Where to draw the ground: the horizon, the vanishing point, and lines across the ground every so many meters (near first). */
export function previewGuides(size: Size): { horizon: number; vanishX: number; depthLines: number[] } {
  const s = scales(size);
  const depthLines = [4, 10, 25, 60].map((meters) => s.horizon + (s.up * CAMERA_UP) / (meters + CAMERA_BACK));
  return { horizon: s.horizon, vanishX: s.center, depthLines };
}
