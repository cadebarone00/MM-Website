import type { CourseMapFeature, Position } from "@/lib/platform/golfGps/courseMap/features";
import type { GolfCoordinate } from "@/lib/platform/golfGps/domain";

export type GreenYards = { back: number; middle: number; front: number };
const YARD = 0.9144;

/**
 * Whole yards from a spot to the back, middle and front of the hole's green, the way Scout In 3D works them out: straight
 * at the green's middle (the end of the traced hole line, else the pin), front and back where that line crosses the
 * green's edge. Null = no traced green there, or the spot is already on it.
 */
export function greenYards(features: CourseMapFeature[], from: GolfCoordinate, pin: GolfCoordinate): GreenYards | null {
  // Flat meters around the spot: plenty exact over one golf hole.
  const east = 111320 * Math.cos((from.lat * Math.PI) / 180), north = 110574;
  const flat = ([lng, lat]: Position) => [(lng - from.lng) * east, (lat - from.lat) * north] as const;
  const line = features.find((f) => f.kind === "hole_line" && f.geometry.type === "LineString")?.geometry;
  const mid = flat((line?.type === "LineString" ? line.coordinates[line.coordinates.length - 1] : null) ?? [pin.lng, pin.lat]);
  let best: { away: number; ring: (readonly [number, number])[] } | null = null;
  for (const { kind, geometry } of features) {
    if (kind !== "green") continue;
    const outlines = geometry.type === "Polygon" ? [geometry.coordinates[0]] : geometry.type === "MultiPolygon" ? geometry.coordinates.map((p) => p[0]) : [];
    for (const outline of outlines) {
      if (!outline || outline.length < 4) continue;
      const ring = outline.map(flat);
      const away = Math.min(...ring.map(([x, y]) => Math.hypot(x - mid[0], y - mid[1])));
      if (!best || away < best.away) best = { away, ring };
    }
  }
  if (!best) return null;
  const length = Math.hypot(mid[0], mid[1]);
  if (length < 1) return null;
  const ux = mid[0] / length, uy = mid[1] / length;
  const crossings: number[] = [];
  for (let i = 0; i < best.ring.length - 1; i++) {
    const [ax, ay] = best.ring[i], [bx, by] = best.ring[i + 1], ex = bx - ax, ey = by - ay;
    const den = ux * ey - uy * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = (ax * ey - ay * ex) / den, u = (ax * uy - ay * ux) / den;
    if (u >= 0 && u <= 1) crossings.push(t);
  }
  // An edge behind the spot as well as ahead of it: the spot is on the green.
  if (crossings.length < 2 || Math.min(...crossings) <= 0) return null;
  const yards = (meters: number) => Math.round(meters / YARD);
  return { back: yards(Math.max(...crossings)), middle: yards(length), front: yards(Math.min(...crossings)) };
}
