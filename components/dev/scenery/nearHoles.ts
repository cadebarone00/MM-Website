/**
 * Which holes each traced bunker belongs to, from where it is (owner 2026-12-19): the nearest hole line, plus any other
 * hole that runs right past it. A bunker far from every hole (practice area, next door's course) belongs to none.
 */
import type { TracedShapes } from "./scene";

type Feature = TracedShapes["features"][number];
const BESIDE = 35;  // meters from the hole line that still counts as in play
const FAR = 70;     // farther than this from every hole: not ours

const toSegment = ([px, py]: number[], [ax, ay]: number[], [bx, by]: number[]) => {
  const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
  const t = len ? Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / len)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};

export function nearHoles(shapes: TracedShapes | undefined, local: (lngLat: number[]) => number[]): Map<Feature, number[]> {
  const found = new Map<Feature, number[]>();
  const lines = (shapes?.features ?? []).filter((f) => f.properties.kind === "hole_line" && f.properties.holes?.length)
    .map((f) => ({ hole: f.properties.holes![0], pts: (f.geometry.coordinates as number[][]).map(local) }));
  if (!lines.length) return found;
  for (const f of shapes!.features) {
    if (f.properties.kind !== "bunker" || f.geometry.type !== "Polygon") continue;
    const ring = (f.geometry.coordinates as number[][][])[0].map(local);
    const away = lines.map(({ hole, pts }) => ({ hole, m: Math.min(...ring.flatMap((p) => pts.slice(1).map((b, i) => toSegment(p, pts[i], b)))) }))
      .sort((a, b) => a.m - b.m);
    found.set(f, away.filter((a, i) => a.m <= (i ? BESIDE : FAR)).map((a) => a.hole));
  }
  return found;
}
