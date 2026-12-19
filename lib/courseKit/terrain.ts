import type { CourseView } from "../platform/golfGps/courseMap/courseView";
import type { Position } from "../platform/golfGps/courseMap/features";
import { boundsOf, type KitModel } from "./model";

/**
 * Real ground heights for a course, as a grid. Measured data only (USGS 3DEP lidar), never invented.
 * Row 0 = the north edge, west to east. Height in meters above the tile's own floor = value * step.
 * The values arrive either as `heights` (fetched as a file) or as `data` (base64 of little-endian uint16).
 */
export interface TerrainTile {
  west: number; south: number; east: number; north: number;
  cols: number; rows: number;
  step: number;
  /** Meters over which the ground eases down to 0 at the edge of what is shown, so it meets the flat course around it. */
  fadeM: number;
  data?: string;
  heights?: Uint16Array;
  source?: string;
}
export type HeightAt = (x: number, z: number) => number;
export type Area = { minX: number; maxX: number; minZ: number; maxZ: number };
export const flatGround: HeightAt = () => 0;

const METERS = Math.PI * 6371008.8 / 180;
/** The lowest ground shown sits this far above the flat course, so nothing flat pokes through it. */
const CLEARANCE_M = .5;
/** How far around a hole's tee-to-green line the real ground is shown. */
const HOLE_MARGIN_M = 90;

/**
 * Kit meters (x east, z south, same origin and math as buildKitModel) → height in meters.
 * With no focus: the whole tile, 0 outside it. With a focus (one hole's surroundings): only that area is raised, measured
 * from its own lowest point, and it eases to 0 at its edge. A whole course varies by many meters; one hole shown on its
 * own floor meets the flat course around it with a gentle bank and not a cliff.
 */
export function createHeightAt(tile: TerrainTile, origin: Position, focus?: Area): HeightAt {
  const { cols, rows } = tile;
  const raw = tile.heights ?? (tile.data !== undefined ? new Uint16Array(Uint8Array.from(atob(tile.data), c => c.charCodeAt(0)).buffer) : new Uint16Array(0));
  if (!(cols >= 2 && rows >= 2) || raw.length !== cols * rows || !(tile.east > tile.west) || !(tile.north > tile.south)) throw new Error("That terrain tile is broken (its size and its data don't match).");
  const kitCos = Math.cos(origin[1] * Math.PI / 180);
  const smooth = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  const all = tileBounds(tile, origin);
  const area: Area = focus ? { minX: Math.max(all.minX, focus.minX), maxX: Math.min(all.maxX, focus.maxX), minZ: Math.max(all.minZ, focus.minZ), maxZ: Math.min(all.maxZ, focus.maxZ) } : all;
  if (!(area.maxX > area.minX) || !(area.maxZ > area.minZ)) return flatGround;
  const column = (x: number) => (x / (METERS * kitCos) + origin[0] - tile.west) / (tile.east - tile.west) * cols - .5;
  const row = (z: number) => (tile.north - (-z / METERS + origin[1])) / (tile.north - tile.south) * rows - .5;
  let floor = 0;
  if (focus) {
    const c0 = Math.max(0, Math.floor(column(area.minX))), c1 = Math.min(cols - 1, Math.ceil(column(area.maxX))), r0 = Math.max(0, Math.floor(row(area.minZ))), r1 = Math.min(rows - 1, Math.ceil(row(area.maxZ)));
    let lowest = Infinity;
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) lowest = Math.min(lowest, raw[r * cols + c]);
    floor = Number.isFinite(lowest) ? lowest * tile.step - CLEARANCE_M : 0;
  }
  return (x, z) => {
    if (x < area.minX || x > area.maxX || z < area.minZ || z > area.maxZ) return 0;
    const c = Math.max(0, Math.min(cols - 1, column(x))), r = Math.max(0, Math.min(rows - 1, row(z)));
    const ci = Math.min(cols - 2, Math.floor(c)), ri = Math.min(rows - 2, Math.floor(r)), fc = c - ci, fr = r - ri, i = ri * cols + ci;
    const height = ((raw[i] * (1 - fc) + raw[i + 1] * fc) * (1 - fr) + (raw[i + cols] * (1 - fc) + raw[i + cols + 1] * fc) * fr) * tile.step - floor;
    if (!(tile.fadeM > 0)) return height;
    return height * smooth(Math.min(x - area.minX, area.maxX - x, z - area.minZ, area.maxZ - z) / tile.fadeM);
  };
}

/** The tile's outline in kit meters. */
export function tileBounds(tile: TerrainTile, origin: Position): Area {
  const c = Math.cos(origin[1] * Math.PI / 180);
  return { minX: (tile.west - origin[0]) * METERS * c, maxX: (tile.east - origin[0]) * METERS * c, minZ: -(tile.north - origin[1]) * METERS, maxZ: -(tile.south - origin[1]) * METERS };
}

/** The area to show real ground for one hole: its tee-to-green line plus room for the mounds and banks beside it. */
export function holeFocus(model: Pick<KitModel, "project">, view: CourseView, hole: number): Area | null {
  const line = view.holes.find(h => h.number === hole)?.features.find(f => f.kind === "hole_line" && f.geometry.type === "LineString" && f.holes.includes(hole));
  if (line?.geometry.type !== "LineString" || line.geometry.coordinates.length < 2) return null;
  const b = boundsOf(line.geometry.coordinates.map(model.project));
  return { minX: b.minX - HOLE_MARGIN_M, maxX: b.maxX + HOLE_MARGIN_M, minZ: b.minZ - HOLE_MARGIN_M, maxZ: b.maxZ + HOLE_MARGIN_M };
}

/**
 * Fetches a course's ground, if we have surveyed it: /course-terrain/<course id>.json (the grid's place and size) and
 * .bin (the heights). Null when there is none, which simply means a flat course.
 */
export async function loadTerrain(courseId: string): Promise<TerrainTile | null> {
  try {
    const meta = await fetch(`/course-terrain/${courseId}.json`);
    if (!meta.ok) return null;
    const tile = await meta.json() as TerrainTile, bin = await fetch(`/course-terrain/${courseId}.bin`);
    if (!bin.ok) return null;
    const heights = new Uint16Array(await bin.arrayBuffer());
    return heights.length === tile.cols * tile.rows ? { ...tile, heights } : null;
  } catch { return null; }
}
