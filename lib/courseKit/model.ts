import type { CourseView } from "../platform/golfGps/courseMap/courseView";
import type { CourseMapFeature, MapGeometry, Position } from "../platform/golfGps/courseMap/features";

export const TREE_TYPES = ["fan_palm", "date_palm", "pine", "olive", "eucalyptus", "mesquite", "shrub"] as const;
export type TreeType = typeof TREE_TYPES[number];
/** Local extension until the mapping owner adds the field to the shared contract. */
export type KitFeature = CourseMapFeature & { treeType?: TreeType };
export type XY = { x: number; z: number };
export type Polygon = XY[][];
export type Plant = XY & { id: string; featureId: string; type: TreeType; variant: number; scale: number; rotation: number; radius: number; mappedPoint: boolean };
export interface KitModel {
  features: KitFeature[];
  polygons: { feature: KitFeature; rings: Polygon }[];
  plants: Plant[];
  project: (point: Position) => XY;
  /** The other way: kit meters back to [lng, lat]. */
  unproject: (point: XY) => Position;
  /** The lng/lat that sits at x 0, z 0. */
  origin: Position;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** Reserved card-fit hook. Phase 1 always uses 1; no stretching implemented. */
  scaleAlongLine: 1;
  truncated: boolean;
}

export function hash(text: string) { let n = 2166136261; for (const c of text) { n ^= c.charCodeAt(0); n = Math.imul(n, 16777619); } return n >>> 0; }
export function seeded(seed: number) { let n = seed; return () => { n = (Math.imul(n, 1664525) + 1013904223) | 0; return (n >>> 0) / 4294967296; }; }
export function uniqueFeatures(view: CourseView): KitFeature[] {
  return [...new Map(view.holes.flatMap(h => h.features).map(f => [f.id, f as KitFeature])).values()].sort((a, b) => a.id.localeCompare(b.id));
}
export function positions(geometry: MapGeometry): Position[] {
  switch (geometry.type) {
    case "Point": return [geometry.coordinates];
    case "LineString": return geometry.coordinates;
    case "Polygon": return geometry.coordinates.flat();
    case "MultiPolygon": return geometry.coordinates.flat(2);
  }
}
export function polygonCoordinates(geometry: MapGeometry): Position[][][] {
  return geometry.type === "Polygon" ? [geometry.coordinates] : geometry.type === "MultiPolygon" ? geometry.coordinates : [];
}
function inRing(p: XY, ring: XY[]) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((a.z > p.z) !== (b.z > p.z) && p.x < (b.x - a.x) * (p.z - a.z) / (b.z - a.z) + a.x) hit = !hit;
  }
  return hit;
}
export function inPolygon(p: XY, polygon: Polygon) { return Boolean(polygon[0]?.length) && inRing(p, polygon[0]) && !polygon.slice(1).some(r => inRing(p, r)); }
export function boundsOf(points: XY[]) {
  if (!points.length) return { minX: -50, maxX: 50, minZ: -50, maxZ: 50 };
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of points) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z); }
  return { minX, maxX, minZ, maxZ };
}
const MIX: TreeType[] = ["fan_palm", "date_palm", "fan_palm", "olive", "mesquite", "date_palm", "pine", "eucalyptus", "shrub"];
const RADIUS: Record<TreeType, number> = { fan_palm: 3.4, date_palm: 4.9, pine: 4.5, olive: 3.5, eucalyptus: 3.6, mesquite: 3.7, shrub: 1.5 };
function validType(value: unknown): value is TreeType { return TREE_TYPES.includes(value as TreeType); }

export function buildKitModel(view: CourseView): KitModel {
  const features = uniqueFeatures(view);
  const all = features.flatMap(f => positions(f.geometry));
  const origin: Position = view.location ? [view.location.lng, view.location.lat] : all[0] ?? [0, 0];
  const meters = Math.PI * 6371008.8 / 180, c = Math.cos(origin[1] * Math.PI / 180);
  const project = ([lng, lat]: Position): XY => ({ x: (lng - origin[0]) * meters * c, z: -(lat - origin[1]) * meters });
  const unproject = (p: XY): Position => [p.x / (meters * c) + origin[0], -p.z / meters + origin[1]];
  const polygons = features.flatMap(feature => polygonCoordinates(feature.geometry).map(rings => ({ feature, rings: rings.map(r => r.map(project)) })));
  const exclusions = polygons.filter(p => ["water", "fairway", "green", "tee", "bunker"].includes(p.feature.kind)).map(p => ({ ...p, bounds: boundsOf(p.rings[0]) }));
  const plants: Plant[] = [], buckets = new Map<string, Plant[]>();
  const cell = 12, maxPlants = 2400;
  let truncated = false;
  const key = (x: number, z: number) => `${x},${z}`;
  const insert = (p: Plant) => { plants.push(p); const k = key(Math.floor(p.x / cell), Math.floor(p.z / cell)); const list = buckets.get(k) ?? []; list.push(p); buckets.set(k, list); };
  const blocked = (p: Plant) => {
    const x = Math.floor(p.x / cell), z = Math.floor(p.z / cell);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const q of buckets.get(key(x + i, z + j)) ?? []) {
      if (Math.hypot(p.x - q.x, p.z - q.z) < (p.radius + q.radius) * .86) return true;
    }
    return exclusions.some(e => p.x >= e.bounds.minX && p.x <= e.bounds.maxX && p.z >= e.bounds.minZ && p.z <= e.bounds.maxZ && inPolygon(p, e.rings));
  };
  function plant(f: KitFeature, at: XY, index: number, point: boolean): Plant {
    const r = seeded(hash(`${f.id}:${index}:plant`));
    const type = validType(f.treeType) ? f.treeType : f.kind === "bushes" ? "shrub" : MIX[Math.floor(r() * MIX.length)];
    const scale = .82 + r() * .36;
    return { ...at, id: `${f.id}:${index}`, featureId: f.id, type, variant: Math.floor(r() * 3), scale, rotation: r() * Math.PI * 2, radius: RADIUS[type] * scale, mappedPoint: point };
  }
  // Explicit points always win and are never moved to accommodate automatic area population.
  for (const f of features) if (f.kind === "tree" && f.geometry.type === "Point") insert(plant(f, project(f.geometry.coordinates), 0, true));
  for (const f of features.filter(f => f.kind === "trees" || f.kind === "bushes")) {
    const r = seeded(hash(f.id)), parts = polygons.filter(p => p.feature.id === f.id);
    let index = 0;
    for (const part of parts) {
      const b = boundsOf(part.rings[0]), area = (b.maxX - b.minX) * (b.maxZ - b.minZ);
      const attempts = Math.min(45000, Math.ceil(area * (f.kind === "bushes" ? 1.4 : .5)));
      // Rejection sampling produces loose clumps without a visible square planting grid.
      for (let i = 0; i < attempts; i++) {
        if (plants.length >= maxPlants) { truncated = true; break; }
        const p = plant(f, { x: b.minX + r() * (b.maxX - b.minX), z: b.minZ + r() * (b.maxZ - b.minZ) }, index++, false);
        if (inPolygon(p, part.rings) && !blocked(p)) insert(p);
      }
      if (truncated) break;
    }
    if (truncated) break;
  }
  return { features, polygons, plants, project, unproject, origin, bounds: boundsOf(all.map(project)), scaleAlongLine: 1, truncated };
}

export function holeFrame(model: KitModel, view: CourseView, hole: number) {
  const h = view.holes.find(h => h.number === hole);
  const centerline = h?.features.find(f => f.kind === "hole_line" && f.geometry.type === "LineString");
  const line = centerline?.geometry.type === "LineString" ? centerline.geometry.coordinates.map(model.project) : [];
  const local = h?.features.filter(f => f.holes.includes(hole) && f.kind !== "course_boundary").flatMap(f => positions(f.geometry).map(model.project)) ?? [];
  const b = boundsOf(line.length ? line : local), center = { x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2 };
  const start = line[0] ?? { x: center.x, z: b.maxZ }, end = line.at(-1) ?? { x: center.x, z: b.minZ };
  const distance = Math.max(80, Math.hypot(b.maxX - b.minX, b.maxZ - b.minZ));
  return { center, start, end, distance };
}
