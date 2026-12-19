import { distanceMeters } from "../distance";
import type { GolfCoordinate, GolfCourse, GolfHazardGeometry, GolfPolygon, GolfSourceMetadata } from "../domain";

/**
 * The Balata Course Library's map shapes (spec: docs/superpowers/specs/2026-12-17-golf-gps-design.md, sections 5-7).
 * One list of shapes feeds the mapping tool, the GPS screen and Round Wrapped.
 *
 * Conventions, everywhere in this folder:
 * - Coordinates are WGS84 degrees. Geometry is GeoJSON-style, so positions are [lng, lat] (the domain model's
 *   GolfCoordinate is { lat, lng }; convert at the edges with toPosition / toCoordinate).
 * - Polygon rings are closed (first position repeated at the end); the first ring is the outline, the rest are holes.
 * - Distances are meters inside the code and whole yards on screen.
 *
 * Sources: "osm" shapes come from OpenStreetMap (ODbL, credit required); "balata" shapes were drawn by us on USGS
 * photos and are stored in their own table; "auto" shapes are worked out on the fly and never stored. Per course and
 * kind, shown shapes come from ONE source (no mixing inside a layer): see mergeCourseFeatures.
 */

export const MAP_FEATURE_KINDS = ["tee", "green", "hole_line", "fairway", "bunker", "water", "penalty_area", "trees", "tree", "bushes", "cart_path", "course_boundary", "out_of_bounds"] as const;
export type MapFeatureKind = (typeof MAP_FEATURE_KINDS)[number];

export type Position = [lng: number, lat: number];
export type MapGeometry =
  | { type: "Point"; coordinates: Position }
  | { type: "LineString"; coordinates: Position[] }
  | { type: "Polygon"; coordinates: Position[][] }
  | { type: "MultiPolygon"; coordinates: Position[][][] };

const OUTLINE: MapGeometry["type"][] = ["Polygon", "MultiPolygon"];
/** How each kind may be drawn by us. (OpenStreetMap sometimes maps a tee as one point; osmFeaturesOf keeps those.) */
export const GEOMETRY_FOR_KIND: Record<MapFeatureKind, MapGeometry["type"][]> = {
  tee: OUTLINE, green: OUTLINE, fairway: OUTLINE, bunker: OUTLINE, water: OUTLINE, penalty_area: OUTLINE, trees: OUTLINE, bushes: OUTLINE, course_boundary: OUTLINE,
  hole_line: ["LineString"], cart_path: ["LineString"], tree: ["Point"], out_of_bounds: ["LineString", "Polygon"],
};

export type FeatureSource = "balata" | "osm" | "auto";
export type LayerSource = "osm" | "balata";
export type LayerChoices = Partial<Record<MapFeatureKind, LayerSource>>;

export interface CourseMapFeature {
  /** balata: a uuid. osm: `osm:<kind>:<hole number>:<index>`. auto: `auto:<kind>:<hole number>`. */
  id: string;
  kind: MapFeatureKind;
  source: FeatureSource;
  geometry: MapGeometry;
  /** Hole numbers this shape belongs to. Empty = the whole course. */
  holes: number[];
  /** Tee boxes only: which tee sets play from this box. */
  teeSetKeys?: string[];
  /** Penalty areas only. */
  penaltyColor?: "red" | "yellow";
  osmId?: string;
  revision?: number;
  drawnBy?: string;
  drawnAt?: string;
  /** The photo product a Balata shape was drawn on. */
  imagery?: { product: string };
}

/** What the mapping tool sends when it saves a shape. `id` + `expectedRevision` = change an existing one. */
export interface FeatureInput {
  id?: string;
  expectedRevision?: number;
  kind: MapFeatureKind;
  geometry: MapGeometry;
  holes: number[];
  teeSetKeys?: string[];
  penaltyColor?: "red" | "yellow";
  imagery: { product: string };
}

/** A drawing we refuse, with a reason a person can read. */
export class MapInputError extends Error {}

export const toPosition = (c: GolfCoordinate): Position => [c.lng, c.lat];
export const toCoordinate = ([lng, lat]: Position): GolfCoordinate => ({ lat, lng });
const closedRing = (points: GolfCoordinate[]): Position[] => [...points.map(toPosition), toPosition(points[0])];
const polygonGeometry = (polygon: GolfPolygon): MapGeometry =>
  ({ type: "Polygon", coordinates: [closedRing(polygon.coordinates), ...(polygon.innerRings ?? []).map(closedRing)] });

/** Every mapped shape on a library course, as features. Shapes with no outline (a point-only bunker, a scorecard tee) are skipped. */
export function osmFeaturesOf(course: GolfCourse): CourseMapFeature[] {
  const features: CourseMapFeature[] = [];
  for (const hole of course.holes) {
    const counts = new Map<MapFeatureKind, number>();
    const add = (kind: MapFeatureKind, geometry: MapGeometry, source?: GolfSourceMetadata) => {
      const index = counts.get(kind) ?? 0;
      counts.set(kind, index + 1);
      features.push({ id: `osm:${kind}:${hole.number}:${index}`, kind, source: "osm", geometry, holes: [hole.number], ...(source?.providerRecordId && { osmId: source.providerRecordId }) });
    };
    const hazard = (kind: MapFeatureKind, geometry: GolfHazardGeometry) => {
      if (geometry.kind === "polygon" && geometry.polygon.coordinates.length >= 3) add(kind, polygonGeometry(geometry.polygon), geometry.polygon.source);
    };
    for (const tee of hole.tees) {
      if (tee.location?.kind === "polygon" && tee.location.polygon.coordinates.length >= 3) add("tee", polygonGeometry(tee.location.polygon), tee.location.polygon.source);
      else if (tee.location?.kind === "point") add("tee", { type: "Point", coordinates: toPosition(tee.location.coordinate) }, tee.location.source);
    }
    const green = hole.green?.polygon;
    if (green && green.coordinates.length >= 3) add("green", polygonGeometry(green), green.source);
    if (hole.centerline && hole.centerline.coordinates.length >= 2) add("hole_line", { type: "LineString", coordinates: hole.centerline.coordinates.map(toPosition) }, hole.centerline.source);
    for (const fairway of hole.fairways) if (fairway.polygon.coordinates.length >= 3) add("fairway", polygonGeometry(fairway.polygon), fairway.polygon.source);
    for (const bunker of hole.bunkers) hazard("bunker", bunker.geometry);
    for (const area of hole.penaltyAreas) hazard(area.kind === "water" ? "water" : "penalty_area", area.geometry);
  }
  return features;
}

/** Which source each kind is shown from. A kind nobody chose is OpenStreetMap's. */
export function effectiveLayers(choices: LayerChoices): Record<MapFeatureKind, LayerSource> {
  return Object.fromEntries(MAP_FEATURE_KINDS.map((kind) => [kind, choices[kind] ?? "osm"])) as Record<MapFeatureKind, LayerSource>;
}

/** The shapes to show: per kind, all from OpenStreetMap or all from Balata, never a mix. */
export function mergeCourseFeatures(osm: CourseMapFeature[], balata: CourseMapFeature[], choices: LayerChoices): CourseMapFeature[] {
  const layers = effectiveLayers(choices);
  return [...osm.filter((f) => layers[f.kind] === "osm"), ...balata.filter((f) => layers[f.kind] === "balata")];
}

/** A hole's shapes, plus the shapes that belong to the whole course. */
export function featuresForHole(features: CourseMapFeature[], hole: number): CourseMapFeature[] {
  return features.filter((f) => f.holes.length === 0 || f.holes.includes(hole));
}

/** Every position in a geometry, in order. */
export function geometryPositions(geometry: MapGeometry): Position[] {
  if (geometry.type === "Point") return [geometry.coordinates];
  if (geometry.type === "LineString") return geometry.coordinates;
  if (geometry.type === "Polygon") return geometry.coordinates.flat();
  return geometry.coordinates.flat(2);
}

// --- Checking a drawing before it's saved ------------------------------------------------------------------------------

export const MAX_SHAPE_POSITIONS = 2000;
export const MAX_METERS_FROM_COURSE = 5000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DRAWN_AS: Record<MapGeometry["type"], string> = { Point: "a point", LineString: "a line", Polygon: "an outline", MultiPolygon: "an outline" };
const NAMES: Record<MapFeatureKind, string> = {
  tee: "tee box", green: "green", hole_line: "hole line", fairway: "fairway", bunker: "bunker", water: "water", penalty_area: "penalty area",
  trees: "tree area", tree: "tree", bushes: "bush area", cart_path: "cart path", course_boundary: "course boundary", out_of_bounds: "out of bounds",
};
/** Plain-English name of a kind ("tee box", "tree area"). */
export const kindName = (kind: MapFeatureKind) => NAMES[kind];

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

function position(raw: unknown): Position {
  if (!Array.isArray(raw) || raw.length !== 2 || !raw.every((n) => typeof n === "number" && Number.isFinite(n))) throw new MapInputError("That shape has a point that isn't a map position.");
  const [lng, lat] = raw as Position;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) throw new MapInputError("Latitude or longitude is out of range.");
  return [lng, lat];
}

const cross = (o: Position, a: Position, b: Position) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
/** True when segments ab and cd properly cross (touching at an end doesn't count). */
const segmentsCross = (a: Position, b: Position, c: Position, d: Position) =>
  cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0;

/**
 * Fixes an outline that crosses itself (owner 2026-12-17: a freehand fairway whose end runs over its start, or that
 * loops on a bend, used to be refused and vanish). At each crossing it cuts the outline there and keeps the bigger of
 * the two loops, until nothing crosses. Takes and returns a closed ring; gives the ring back unchanged if it can't fix it.
 */
export function untangleRing(closed: Position[]): Position[] {
  let open = closed.slice(0, -1);
  const area = (pts: Position[]) => Math.abs(pts.reduce((sum, p, k) => { const q = pts[(k + 1) % pts.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0));
  for (let guard = 0; guard < 200; guard++) {
    const n = open.length;
    if (n < 3) return closed;
    let hit: [number, number] | null = null;
    for (let i = 0; i < n && !hit; i++) {
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue; // neighbours through the closing corner
        if (segmentsCross(open[i], open[i + 1], open[j], open[(j + 1) % n])) { hit = [i, j]; break; }
      }
    }
    if (!hit) return [...open, open[0]];
    const [i, j] = hit;
    const a = open[i], b = open[i + 1], c = open[j], d = open[(j + 1) % n];
    const t = cross(c, d, a) / (cross(c, d, a) - cross(c, d, b));
    const meet: Position = [Number((a[0] + t * (b[0] - a[0])).toFixed(9)), Number((a[1] + t * (b[1] - a[1])).toFixed(9))];
    const inner = [meet, ...open.slice(i + 1, j + 1)];
    const outer = [meet, ...open.slice(j + 1), ...open.slice(0, i + 1)];
    open = area(inner) >= area(outer) ? inner : outer;
  }
  return closed;
}

/**
 * Adds one traced piece to an outline being traced in pieces (owner 2026-12-18: on an iPad, lifting the Pencil to move
 * the map ends a stroke, so an outline is traced in several). The piece joins whichever end of the path it starts or
 * finishes nearest, turned round if it was traced the other way.
 */
export function joinPiece(path: Position[], piece: Position[]): Position[] {
  if (path.length === 0) return [...piece];
  if (piece.length === 0) return [...path];
  const gap = (a: Position, b: Position) => Math.hypot(a[0] - b[0], (a[1] - b[1]));
  const head = path[0], tail = path[path.length - 1], first = piece[0], last = piece[piece.length - 1];
  const options: [number, () => Position[]][] = [
    [gap(tail, first), () => [...path, ...piece]],
    [gap(tail, last), () => [...path, ...[...piece].reverse()]],
    [gap(head, last), () => [...piece, ...path]],
    [gap(head, first), () => [...[...piece].reverse(), ...path]],
  ];
  return options.reduce((best, option) => (option[0] < best[0] ? option : best))[1]();
}

function ring(raw: unknown): Position[] {
  if (!Array.isArray(raw)) throw new MapInputError("That shape has an outline that isn't a list of points.");
  const points = raw.map(position);
  if (points.length < 4) throw new MapInputError("An outline needs at least 3 corners.");
  const first = points[0], last = points[points.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) throw new MapInputError("The outline isn't closed.");
  const edges = points.length - 1;
  for (let i = 0; i < edges; i++) {
    for (let j = i + 2; j < edges; j++) {
      if (i === 0 && j === edges - 1) continue; // first and last edges meet at the closing corner
      if (segmentsCross(points[i], points[i + 1], points[j], points[j + 1])) throw new MapInputError("The outline crosses itself.");
    }
  }
  // A double-click can finish an outline with only two different points: a flat sliver with no inside (under 1 square meter).
  const east = Math.cos((first[1] * Math.PI) / 180) * 111_320, north = 110_540;
  let twiceArea = 0;
  for (let i = 0; i < points.length - 1; i++) twiceArea += (points[i][0] * points[i + 1][1] - points[i + 1][0] * points[i][1]) * east * north;
  if (Math.abs(twiceArea) / 2 < 1) throw new MapInputError("That outline is flat (its corners are all in one spot or one line). Click at least 3 separate corners.");
  return points;
}

function geometry(raw: unknown, kind: MapFeatureKind): MapGeometry {
  const type = isObject(raw) ? raw.type : undefined;
  const allowed = GEOMETRY_FOR_KIND[kind];
  if (typeof type !== "string" || !allowed.includes(type as MapGeometry["type"])) {
    throw new MapInputError(`A ${NAMES[kind]} must be drawn as ${[...new Set(allowed.map((t) => DRAWN_AS[t]))].join(" or ")}.`);
  }
  const coordinates = (raw as Record<string, unknown>).coordinates;
  const list = (value: unknown): unknown[] => { if (!Array.isArray(value)) throw new MapInputError("That shape has no points."); return value; };
  if (type === "Point") return { type, coordinates: position(coordinates) };
  if (type === "LineString") {
    const points = list(coordinates).map(position);
    if (points.length < 2) throw new MapInputError("A line needs at least 2 points.");
    return { type, coordinates: points };
  }
  const polygon = (value: unknown) => { const rings = list(value).map(ring); if (rings.length === 0) throw new MapInputError("That shape has no outline."); return rings; };
  if (type === "Polygon") return { type, coordinates: polygon(coordinates) };
  const parts = list(coordinates).map(polygon);
  if (parts.length === 0) throw new MapInputError("That shape has no outline.");
  return { type: "MultiPolygon", coordinates: parts };
}

/**
 * Checks a shape from the mapping tool. Throws MapInputError (with a reason to show) for anything we won't save.
 * `near` is the course's location (null = unknown, so the distance check is skipped).
 */
export function parseFeatureInput(raw: unknown, near: GolfCoordinate | null, holeCount: number): FeatureInput {
  if (!isObject(raw)) throw new MapInputError("That isn't a shape.");
  const kind = raw.kind as MapFeatureKind;
  if (typeof kind !== "string" || !MAP_FEATURE_KINDS.includes(kind)) throw new MapInputError("Unknown kind of shape.");
  const shape = geometry(raw.geometry, kind);
  const positions = geometryPositions(shape);
  if (positions.length > MAX_SHAPE_POSITIONS) throw new MapInputError("That shape has too many points.");
  if (near && distanceMeters(near, toCoordinate(positions[0])) > MAX_METERS_FROM_COURSE) throw new MapInputError("That shape is too far from the course.");

  const holes = raw.holes;
  if (!Array.isArray(holes) || holes.length > holeCount || new Set(holes).size !== holes.length
    || !holes.every((n) => Number.isInteger(n) && n >= 1 && n <= holeCount)) throw new MapInputError("Unknown hole number.");

  const input: FeatureInput = { kind, geometry: shape, holes: holes as number[], imagery: { product: "" } };
  if (raw.teeSetKeys !== undefined) {
    if (kind !== "tee") throw new MapInputError("Only a tee box can have tee sets.");
    const keys = raw.teeSetKeys;
    if (!Array.isArray(keys) || keys.length > 12 || !keys.every((k) => typeof k === "string" && k.length >= 1 && k.length <= 80)) throw new MapInputError("Those tee sets aren't valid.");
    input.teeSetKeys = keys as string[];
  }
  if (raw.penaltyColor !== undefined) {
    if (kind !== "penalty_area") throw new MapInputError("Only a penalty area has a red or yellow color.");
    if (raw.penaltyColor !== "red" && raw.penaltyColor !== "yellow") throw new MapInputError("A penalty area is red or yellow.");
    input.penaltyColor = raw.penaltyColor;
  }
  const product = isObject(raw.imagery) ? raw.imagery.product : undefined;
  if (typeof product !== "string" || product.length < 1 || product.length > 80) throw new MapInputError("Missing imagery product (which photo it was drawn on).");
  input.imagery = { product };
  if (raw.id !== undefined) {
    if (typeof raw.id !== "string" || !UUID.test(raw.id)) throw new MapInputError("That shape id isn't valid.");
    input.id = raw.id;
  }
  if (raw.expectedRevision !== undefined) {
    if (!Number.isInteger(raw.expectedRevision) || (raw.expectedRevision as number) < 1) throw new MapInputError("That revision number isn't valid.");
    input.expectedRevision = raw.expectedRevision as number;
  }
  return input;
}
