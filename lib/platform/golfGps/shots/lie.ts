import type { CourseMapFeature, MapFeatureKind, Position } from "../courseMap/features";
import type { GolfCoordinate } from "../domain";
import { FRINGE_YARDS, type Lie } from "./model";

const METERS_PER_YARD = 0.9144;
const METERS_PER_DEGREE_LAT = 110540;
const METERS_PER_DEGREE_LNG = 111320;

type Xy = [x: number, y: number];
/** Every polygon of a shape as a list of rings (outline first, cut-outs after). Non-polygon shapes have none. */
export function polygonsOf(feature: CourseMapFeature): Position[][][] {
  const { geometry } = feature;
  if (geometry.type === "Polygon") return [geometry.coordinates];
  if (geometry.type === "MultiPolygon") return geometry.coordinates;
  return [];
}

/** Positions as flat meters east/north of the point being tested, so the point is the origin. */
function project(ringPositions: Position[], point: GolfCoordinate): Xy[] {
  const metersPerLng = METERS_PER_DEGREE_LNG * Math.cos((point.lat * Math.PI) / 180);
  return ringPositions.map(([lng, lat]): Xy => [(lng - point.lng) * metersPerLng, (lat - point.lat) * METERS_PER_DEGREE_LAT]);
}

/** Even-odd test: is the origin inside this ring? (Same answer every time for a point on an edge.) */
function originInRing(ring: Xy[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > 0) !== (yj > 0) && xi + ((0 - yi) / (yj - yi)) * (xj - xi) > 0) inside = !inside;
  }
  return inside;
}

/** Meters from the origin to the nearest point of a ring's edges. */
function originToRing(ring: Xy[]): number {
  let best = Infinity;
  for (let i = 0; i < ring.length - 1; i++) {
    const [ax, ay] = ring[i];
    const [bx, by] = ring[i + 1];
    const dx = bx - ax, dy = by - ay;
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lengthSquared));
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}

/** True inside the outline and outside every inner ring. Polygon and MultiPolygon only; other geometry is false. */
export function insideFeature(point: GolfCoordinate, feature: CourseMapFeature): boolean {
  return polygonsOf(feature).some(([outline, ...cutOuts]) =>
    outline !== undefined && originInRing(project(outline, point)) && !cutOuts.some((cutOut) => originInRing(project(cutOut, point))));
}

/** Meters from the point to the nearest edge of the feature's outline(s) (cut-out edges count too). */
export function metersToOutline(point: GolfCoordinate, feature: CourseMapFeature): number {
  let best = Infinity;
  for (const rings of polygonsOf(feature)) for (const ring of rings) best = Math.min(best, originToRing(project(ring, point)));
  return best;
}

/**
 * The outline ring of the green that holds the pin, else the one whose outline is nearest it. Each MultiPolygon part
 * is judged on its own; parts with an empty outline are skipped. The one green finder: the card and the map both use it.
 */
export function greenOutline(features: CourseMapFeature[], pin: GolfCoordinate): Position[] | null {
  const parts = features.filter((f) => f.kind === "green").flatMap((f) =>
    polygonsOf(f).filter((rings) => rings[0]?.length).map((rings) => ({ outline: rings[0], shape: { ...f, geometry: { type: "Polygon" as const, coordinates: rings } } })));
  const holder = parts.find((p) => insideFeature(pin, p.shape));
  if (holder) return holder.outline;
  let nearest: (typeof parts)[number] | null = null, nearestMeters = Infinity;
  for (const part of parts) {
    const meters = metersToOutline(pin, part.shape);
    if (meters < nearestMeters) { nearest = part; nearestMeters = meters; }
  }
  return nearest?.outline ?? null;
}

/** The middle of a shape's outline: halfway across its bounding box (simple, and on the green for any normal shape). */
export function outlineCenter(outline: Position[]): GolfCoordinate {
  const lngs = outline.map(([lng]) => lng), lats = outline.map(([, lat]) => lat);
  return { lat: (Math.min(...lats) + Math.max(...lats)) / 2, lng: (Math.min(...lngs) + Math.max(...lngs)) / 2 };
}

/**
 * What a dot is lying on. `features` = one hole's shapes (HoleView.features, which already includes whole-course shapes).
 * First match wins: out of bounds, water, penalty area, sand, green, fringe (within FRINGE_YARDS of a green), tee,
 * fairway, else rough (with `surface` when it is in trees or bushes).
 */
export function lieAt(point: GolfCoordinate, features: CourseMapFeature[]): { lie: Lie; surface?: "trees" | "bushes" } {
  const ofKind = (kind: MapFeatureKind) => features.filter((f) => f.kind === kind);
  const inside = (kind: MapFeatureKind) => ofKind(kind).some((f) => insideFeature(point, f));

  const boundaries = ofKind("course_boundary").filter((f) => polygonsOf(f).length > 0);
  if (inside("out_of_bounds") || (boundaries.length > 0 && !boundaries.some((f) => insideFeature(point, f)))) return { lie: "out_of_bounds" };
  if (inside("water")) return { lie: "water" };
  if (inside("penalty_area")) return { lie: "penalty_area" };
  if (inside("bunker")) return { lie: "sand" };
  if (inside("green")) return { lie: "green" };
  const fringeMeters = FRINGE_YARDS * METERS_PER_YARD;
  if (ofKind("green").some((f) => metersToOutline(point, f) <= fringeMeters)) return { lie: "fringe" };
  if (inside("tee")) return { lie: "tee" };
  if (inside("fairway")) return { lie: "fairway" };
  if (inside("trees")) return { lie: "rough", surface: "trees" };
  if (inside("bushes")) return { lie: "rough", surface: "bushes" };
  return { lie: "rough" };
}
