import { bearingDegrees, distanceMeters, moveAlong } from "../distance";
import type { GolfCoordinate, GolfPolygon } from "../domain";
import { bearingBetween, greenCenter, greenFrontBack } from "../targets/greenTargets";
import { toCoordinate, toPosition, type CourseMapFeature, type MapGeometry, type Position } from "./features";

/** Yardage math on map shapes (see features.ts for the coordinate conventions). */

const METERS_PER_YARD = 0.9144;
/** Where the target circle starts on a par 4 or 5: this far down the hole line from the tee. */
export const DEFAULT_TARGET_YARDS = 250;
/** A hole line shorter than this starts the target on the green instead. */
export const SHORT_HOLE_YARDS = 290;

/** A feature's outline as the domain polygon (open rings); null when it isn't an outline. A multi-part shape gives its first part. */
export function featurePolygon(feature: CourseMapFeature): GolfPolygon | null {
  const g = feature.geometry;
  const rings = g.type === "Polygon" ? g.coordinates : g.type === "MultiPolygon" ? g.coordinates[0] : null;
  if (!rings || rings.length === 0) return null;
  const open = (ring: Position[]) => ring.slice(0, -1).map(toCoordinate);
  return { coordinates: open(rings[0]), ...(rings.length > 1 && { innerRings: rings.slice(1).map(open) }) };
}

const segmentYards = (a: Position, b: Position) => distanceMeters(toCoordinate(a), toCoordinate(b)) / METERS_PER_YARD;
export const lineLengthYards = (line: Position[]) => line.slice(1).reduce((sum, p, i) => sum + segmentYards(line[i], p), 0);

/** The point `yards` along a line from its start (its last point when the line is shorter). */
function pointAlong(line: Position[], yards: number): GolfCoordinate {
  let left = yards;
  for (let i = 1; i < line.length; i++) {
    const length = segmentYards(line[i - 1], line[i]);
    if (left <= length) {
      const from = toCoordinate(line[i - 1]);
      return moveAlong(from, bearingDegrees(from, toCoordinate(line[i])), left);
    }
    left -= length;
  }
  return toCoordinate(line[line.length - 1]);
}

/** The middle of a shape: an outline's center (always on the shape), a line's halfway point, or the point itself. */
export function featureCenter(feature: CourseMapFeature): GolfCoordinate {
  const g = feature.geometry;
  if (g.type === "Point") return toCoordinate(g.coordinates);
  if (g.type === "LineString") return pointAlong(g.coordinates, lineLengthYards(g.coordinates) / 2);
  const polygon = featurePolygon(feature)!;
  return greenCenter(polygon)?.center ?? polygon.coordinates[0];
}

/**
 * Front, center and back of a green as seen from where the player stands: the line from the player through the
 * green's center, where it enters (front) and leaves (back) the outline. Null when the shape isn't an outline or the
 * player is standing on the center.
 */
export function greenFromPoint(green: CourseMapFeature, from: GolfCoordinate): { front: GolfCoordinate; center: GolfCoordinate; back: GolfCoordinate } | null {
  const polygon = featurePolygon(green);
  const center = polygon && greenCenter(polygon)?.center;
  if (!polygon || !center) return null;
  const bearing = bearingBetween(from, center);
  const ends = bearing === null ? null : greenFrontBack(polygon, center, bearing);
  return ends ? { front: ends.front, center, back: ends.back } : null;
}

/**
 * A straight tee-to-green line for a hole that has no stored hole line. Never saved: it's worked out each time.
 * Uses the tee box of `teeSetKey` when given and mapped, otherwise the tee farthest from the green.
 */
export function autoHoleLine(hole: number, features: CourseMapFeature[], teeSetKey?: string): CourseMapFeature | null {
  const own = features.filter((f) => f.holes.includes(hole));
  if (own.some((f) => f.kind === "hole_line")) return null;
  const green = own.find((f) => f.kind === "green");
  const tees = own.filter((f) => f.kind === "tee");
  if (!green || tees.length === 0) return null;
  const end = featureCenter(green);
  const tee = (teeSetKey && tees.find((t) => t.teeSetKeys?.includes(teeSetKey)))
    || tees.reduce((far, t) => (distanceMeters(featureCenter(t), end) > distanceMeters(featureCenter(far), end) ? t : far));
  return { id: `auto:hole_line:${hole}`, kind: "hole_line", source: "auto", holes: [hole], geometry: { type: "LineString", coordinates: [toPosition(featureCenter(tee)), toPosition(end)] } };
}

/** Where the GPS target circle starts: 250 yards down the hole line, or the end of the line (the green) on a par 3 or a short hole. */
export function defaultTarget(par: number, line: Position[]): GolfCoordinate {
  if (par <= 3 || lineLengthYards(line) < SHORT_HOLE_YARDS) return toCoordinate(line[line.length - 1]);
  return pointAlong(line, DEFAULT_TARGET_YARDS);
}

export const TEE_BOX_LENGTH_YARDS = 12;
export const TEE_BOX_WIDTH_YARDS = 8;
/**
 * The starting tee box the mapping tool drops on a click: 12 by 8 yards around the click, long side along the hole
 * (`bearing` = compass direction of play). It's then dragged, turned and resized to fit the photo. Positions are
 * rounded to 9 decimals (well under a millimeter), the most the drawing tool accepts.
 */
export function teeBox(center: GolfCoordinate, bearing: number): Extract<MapGeometry, { type: "Polygon" }> {
  const corner = (along: number, across: number): Position => {
    const p = moveAlong(moveAlong(center, bearing, along * (TEE_BOX_LENGTH_YARDS / 2)), bearing + 90, across * (TEE_BOX_WIDTH_YARDS / 2));
    return [Number(p.lng.toFixed(9)), Number(p.lat.toFixed(9))];
  };
  const first = corner(-1, -1);
  return { type: "Polygon", coordinates: [[first, corner(-1, 1), corner(1, 1), corner(1, -1), first]] };
}
