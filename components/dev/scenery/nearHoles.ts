/**
 * Which holes each traced bunker and pond belongs to, from where it is (owner 2026-12-19): the nearest hole line, plus any
 * other hole that runs right past it. One far from every hole (practice area, next door's course) belongs to none.
 */
import { insideDistance } from "./bunkers";
import type { TracedShapes } from "./scene";

type Feature = TracedShapes["features"][number];
const BESIDE = 35;  // meters from the hole line that still counts as in play
const FAR = 70;     // farther than this from every hole: not ours
const KINDS = ["bunker", "water", "penalty_area"];

/** A point every few meters along a line. */
export function along(pts: number[][], step = 5): number[][] {
  return pts.slice(1).flatMap((b, i) => {
    const a = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    return Array.from({ length: n + 1 }, (_, j) => [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
  });
}

export function nearHoles(shapes: TracedShapes | undefined, local: (lngLat: number[]) => number[]): Map<Feature, number[]> {
  const found = new Map<Feature, number[]>();
  const lines = (shapes?.features ?? []).filter((f) => f.properties.kind === "hole_line" && f.properties.holes?.length)
    .map((f) => ({ hole: f.properties.holes![0], pts: along((f.geometry.coordinates as number[][]).map(local)) }));
  if (!lines.length) return found;
  for (const f of shapes!.features) {
    if (!KINDS.includes(f.properties.kind) || f.geometry.type !== "Polygon") continue;
    const ring = (f.geometry.coordinates as number[][][])[0].map(local);
    // 0 when the hole line crosses it.
    const away = lines.map(({ hole, pts }) => ({ hole, m: Math.min(...pts.map(([x, y]) => Math.max(0, -insideDistance(ring, x, y)))) }))
      .sort((a, b) => a.m - b.m);
    found.set(f, away.filter((a, i) => a.m <= (i ? BESIDE : FAR)).map((a) => a.hole));
  }
  return found;
}
