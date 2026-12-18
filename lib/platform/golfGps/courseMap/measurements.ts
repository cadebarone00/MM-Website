import { bearingDegrees, distanceMeters, moveAlong } from "../distance";
import type { GolfCoordinate, GolfPolygon } from "../domain";
import { bearingBetween, greenCenter, greenFrontBack } from "../targets/greenTargets";
import { chaikin, simplify } from "./autoTrace";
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

/** One-click preset shapes on the HQ Map (owner 2026-12-17). "draw" = trace it by hand. */
export type PresetShape = "rectangle" | "square" | "oval" | "circle";
export type ShapeChoice = PresetShape | "draw" | "auto";
/** Which presets each kind offers, the default, and each preset's starting size (length along the hole × width, yards). */
export const SHAPE_PRESETS: Partial<Record<"tee" | "green" | "bunker", { shapes: PresetShape[]; initial: ShapeChoice; sizes: Partial<Record<PresetShape, [number, number]>> }>> = {
  tee: { shapes: ["rectangle", "square", "oval", "circle"], initial: "rectangle",
    sizes: { rectangle: [TEE_BOX_LENGTH_YARDS, TEE_BOX_WIDTH_YARDS], square: [10, 10], oval: [12, 8], circle: [10, 10] } },
  green: { shapes: ["oval", "circle"], initial: "draw", sizes: { oval: [30, 25], circle: [28, 28] } },
  bunker: { shapes: ["oval", "circle"], initial: "draw", sizes: { oval: [12, 8], circle: [10, 10] } },
};
/** Points around an oval or circle: enough to look round, few enough to drag. */
const ROUND_POINTS = 24;

/**
 * A preset outline around `center`, `lengthYards` along the hole (`bearing` = compass direction of play) by
 * `widthYards` across. Positions are rounded to 9 decimals (well under a millimeter), the most the drawing tool accepts.
 */
export function presetShape(center: GolfCoordinate, bearing: number, shape: PresetShape, lengthYards: number, widthYards: number): Extract<MapGeometry, { type: "Polygon" }> {
  const at = (along: number, across: number): Position => {
    const p = moveAlong(moveAlong(center, bearing, along * (lengthYards / 2)), bearing + 90, across * (widthYards / 2));
    return [Number(p.lng.toFixed(9)), Number(p.lat.toFixed(9))];
  };
  const ring = shape === "oval" || shape === "circle"
    ? Array.from({ length: ROUND_POINTS }, (_, i) => at(Math.cos((2 * Math.PI * i) / ROUND_POINTS), Math.sin((2 * Math.PI * i) / ROUND_POINTS)))
    : [at(-1, -1), at(-1, 1), at(1, 1), at(1, -1)];
  return { type: "Polygon", coordinates: [[...ring, ring[0]]] };
}
/** The preset for a kind at its starting size (null when the kind has none or the choice is "draw"). */
export function presetFor(kind: string, choice: ShapeChoice, center: GolfCoordinate, bearing: number): Extract<MapGeometry, { type: "Polygon" }> | null {
  if (choice === "draw" || choice === "auto") return null;
  const size = SHAPE_PRESETS[kind as "tee"]?.sizes[choice];
  return size ? presetShape(center, bearing, choice, size[0], size[1]) : null;
}
/**
 * The starting tee box the mapping tool drops on a click: 12 by 8 yards around the click, long side along the hole.
 * It's then dragged, turned and resized to fit the photo.
 */
export function teeBox(center: GolfCoordinate, bearing: number): Extract<MapGeometry, { type: "Polygon" }> {
  return presetShape(center, bearing, "rectangle", TEE_BOX_LENGTH_YARDS, TEE_BOX_WIDTH_YARDS);
}

/**
 * Turns an outline or line `degrees` clockwise and/or resizes it by `scale` (1.1 = 10% bigger) around its middle
 * and/or stretches it by `stretch.factor` along compass direction `stretch.bearing` only (longer / narrower),
 * and/or slides it `moveYards` north / east (HQ Map turn / resize / move buttons, owner 2026-12-17). Points and multi-part outlines come back unchanged. Positions are
 * rounded to 9 decimals, the most the drawing tool accepts.
 */
export function transformShape(geometry: MapGeometry, change: { degrees?: number; scale?: number; moveYards?: { north: number; east: number }; stretch?: { bearing: number; factor: number } }): MapGeometry {
  if (geometry.type !== "Polygon" && geometry.type !== "LineString") return geometry;
  const points = geometry.type === "Polygon" ? geometry.coordinates[0].slice(0, -1) : geometry.coordinates;
  if (points.length === 0) return geometry;
  // Middle = average of the corners; meters east / north from it on a flat local grid (fine at golf-hole size).
  const lng0 = points.reduce((sum, p) => sum + p[0], 0) / points.length, lat0 = points.reduce((sum, p) => sum + p[1], 0) / points.length;
  const mPerLat = 111_195, mPerLng = 111_195 * Math.cos((lat0 * Math.PI) / 180);
  const turn = ((change.degrees ?? 0) * Math.PI) / 180, k = change.scale ?? 1;
  const dx = (change.moveYards?.east ?? 0) * 0.9144, dy = (change.moveYards?.north ?? 0) * 0.9144;
  const along = ((change.stretch?.bearing ?? 0) * Math.PI) / 180, ux = Math.sin(along), uy = Math.cos(along), f = change.stretch?.factor ?? 1;
  const move = (p: Position): Position => {
    let x = (p[0] - lng0) * mPerLng, y = (p[1] - lat0) * mPerLat;
    // Stretch: grow only the part of the offset that runs along the chosen direction.
    const d = (x * ux + y * uy) * (f - 1);
    x += d * ux; y += d * uy;
    // Clockwise on the map (compass direction): east-north axes, so negative math angle.
    const nx = k * (x * Math.cos(turn) + y * Math.sin(turn)) + dx, ny = k * (-x * Math.sin(turn) + y * Math.cos(turn)) + dy;
    return [Number((lng0 + nx / mPerLng).toFixed(9)), Number((lat0 + ny / mPerLat).toFixed(9))];
  };
  if (geometry.type === "LineString") return { type: "LineString", coordinates: geometry.coordinates.map(move) };
  return { type: "Polygon", coordinates: geometry.coordinates.map((ring) => ring.map(move)) };
}

/**
 * Smooth button (owner 2026-12-18): rounds jagged corners and drops extra dots, keeping the shape's size and place.
 * Outlines are scaled back to their area (corner cutting shrinks them a touch). Press again for smoother.
 */
export function smoothShape(geometry: MapGeometry): MapGeometry {
  if (geometry.type !== "Polygon" && geometry.type !== "LineString") return geometry;
  const closed = geometry.type === "Polygon";
  const points = closed ? geometry.coordinates[0].slice(0, -1) : geometry.coordinates;
  if (points.length < 3) return geometry;
  const lng0 = points.reduce((sum, p) => sum + p[0], 0) / points.length, lat0 = points.reduce((sum, p) => sum + p[1], 0) / points.length;
  const mPerLat = 111_195, mPerLng = 111_195 * Math.cos((lat0 * Math.PI) / 180);
  const local = points.map((p): [number, number] => [(p[0] - lng0) * mPerLng, (p[1] - lat0) * mPerLat]);
  const area = (ring: [number, number][]) => Math.abs(ring.reduce((sum, p, i) => { const q = ring[(i + 1) % ring.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  // Shake out: each dot moves to the average of itself and two neighbors each side (ends of a line stay put).
  const n = local.length;
  const steady = local.map((p, i): [number, number] => {
    if (!closed && (i < 2 || i > n - 3)) return p;
    let x = 0, y = 0;
    for (let d = -2; d <= 2; d++) { const q = local[(i + d + n) % n]; x += q[0]; y += q[1]; }
    return [x / 5, y / 5];
  });
  // Then trim dots that sit in a line, and round what's left.
  let out = chaikin(simplify(steady, 0.3), closed);
  if (closed && out.length < 3) return geometry;
  if (closed) {
    const before = area(local), after = area(out);
    if (before > 0 && after > 0) {
      const k = Math.sqrt(before / after), cx = out.reduce((sum, p) => sum + p[0], 0) / out.length, cy = out.reduce((sum, p) => sum + p[1], 0) / out.length;
      out = out.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);
    }
  }
  const back = out.map(([x, y]): Position => [Number((lng0 + x / mPerLng).toFixed(9)), Number((lat0 + y / mPerLat).toFixed(9))]);
  return closed ? { type: "Polygon", coordinates: [[...back, back[0]], ...geometry.coordinates.slice(1)] } : { type: "LineString", coordinates: back };
}
