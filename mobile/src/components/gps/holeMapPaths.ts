import { toCoordinate, type CourseMapFeature, type MapFeatureKind, type Position } from "@/lib/platform/golfGps/courseMap/features";
import type { MapFrame } from "@/lib/platform/golfGps/shots/mapFrame";
import { polygonsOf } from "@/lib/platform/golfGps/shots/lie";

/** The shapes the hole map paints, bottom layer first (so the green and bunkers sit on top of the fairway). */
export const DRAW_ORDER: MapFeatureKind[] = ["course_boundary", "out_of_bounds", "trees", "bushes", "fairway", "water", "penalty_area", "bunker", "green", "tee"];

const oneDecimal = (n: number) => String(Math.round(n * 10) / 10 + 0);

function pathThrough(positions: Position[], frame: MapFrame, close: boolean): string {
  // A closed ring repeats its first corner at the end; "Z" already closes it.
  const first = positions[0], last = positions[positions.length - 1];
  const corners = close && positions.length > 1 && first[0] === last[0] && first[1] === last[1] ? positions.slice(0, -1) : positions;
  if (corners.length === 0) return "";
  const steps = corners.map((position, i) => {
    const { x, y } = frame.toScreen(toCoordinate(position));
    return `${i === 0 ? "M" : "L"} ${oneDecimal(x)} ${oneDecimal(y)}`;
  });
  return steps.join(" ") + (close ? " Z" : "");
}

/** One shape as an SVG path on the frame: a closed "M x y L ... Z" per ring, or an open path for a line. Points draw nothing. */
export function featurePath(feature: CourseMapFeature, frame: MapFrame): string {
  if (feature.geometry.type === "LineString") return pathThrough(feature.geometry.coordinates, frame, false);
  return polygonsOf(feature).flat().map((ring) => pathThrough(ring, frame, true)).filter(Boolean).join(" ");
}

const MAGNIFIER_RADIUS = 32;
const MAGNIFIER_LIFT = 72;
/** Keeps v in [lo, hi]; a box too small for the circle centers it. */
const clamp = (v: number, lo: number, hi: number) => (hi < lo ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));

/**
 * Where the 64pt magnifier's center goes for a finger at `finger`: 72pt above it, or 72pt below it when the finger is
 * within 72 + 64pt of the top edge. Always clamped so the whole circle stays inside the map box.
 */
export function magnifierCenter(finger: { x: number; y: number }, size: { width: number; height: number }): { x: number; y: number } {
  const below = finger.y < MAGNIFIER_LIFT + 2 * MAGNIFIER_RADIUS;
  const y = finger.y + (below ? MAGNIFIER_LIFT : -MAGNIFIER_LIFT);
  return {
    x: clamp(finger.x, MAGNIFIER_RADIUS, size.width - MAGNIFIER_RADIUS),
    y: clamp(y, MAGNIFIER_RADIUS, size.height - MAGNIFIER_RADIUS),
  };
}
