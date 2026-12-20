// The pure part of the "drawn shapes" overlay: which HQ-drawn shapes to show, their colors, and path re-sampling.
// Kept free of three.js so it runs in a plain node test. The three.js group lives in components/courseKit/drawnShapes.ts.
import type { CourseView } from "../platform/golfGps/courseMap/courseView";
import type { Position } from "../platform/golfGps/courseMap/features";

export type ShapeKind = "fairway" | "green" | "tee" | "bunker" | "water" | "penalty_area" | "hole_line" | "course_boundary" | "out_of_bounds";

export const SHAPE_COLORS: Record<ShapeKind, string> = {
  fairway: "#7ed957", green: "#1fd17a", tee: "#ffffff", bunker: "#f2d08a", water: "#3aa0ff",
  penalty_area: "#ff4d4d", hole_line: "#ffd400", course_boundary: "#ff8a00", out_of_bounds: "#ff00c8",
};

export const SHAPE_LEGEND: { kind: ShapeKind; label: string; color: string }[] = [
  { kind: "fairway", label: "Fairway", color: SHAPE_COLORS.fairway },
  { kind: "green", label: "Green", color: SHAPE_COLORS.green },
  { kind: "tee", label: "Tee", color: SHAPE_COLORS.tee },
  { kind: "bunker", label: "Bunker", color: SHAPE_COLORS.bunker },
  { kind: "water", label: "Water", color: SHAPE_COLORS.water },
  { kind: "penalty_area", label: "Penalty Area", color: SHAPE_COLORS.penalty_area },
  { kind: "hole_line", label: "Hole Line", color: SHAPE_COLORS.hole_line },
  { kind: "course_boundary", label: "Course Boundary", color: SHAPE_COLORS.course_boundary },
  { kind: "out_of_bounds", label: "Out of Bounds", color: SHAPE_COLORS.out_of_bounds },
];

export interface ShapeLine { kind: ShapeKind; id: string; path: Position[]; closed: boolean }

const SHOWN = new Set<string>(SHAPE_LEGEND.map((row) => row.kind));

/** Every ring and line of the shown kinds. A shape can sit under several holes (whole-course shapes sit under all), so each id is taken once. */
export function shapeLines(view: CourseView): ShapeLine[] {
  const out: ShapeLine[] = [], seen = new Set<string>();
  for (const hole of view.holes) for (const f of hole.features) {
    if (!SHOWN.has(f.kind) || seen.has(f.id)) continue;
    seen.add(f.id);
    const kind = f.kind as ShapeKind, g = f.geometry;
    if (g.type === "Polygon") for (const ring of g.coordinates) out.push({ kind, id: f.id, path: ring, closed: true });
    else if (g.type === "MultiPolygon") for (const polygon of g.coordinates) for (const ring of polygon) out.push({ kind, id: f.id, path: ring, closed: true });
    else if (g.type === "LineString") out.push({ kind, id: f.id, path: g.coordinates, closed: false });
  }
  return out;
}

/**
 * Adds points along a path (scene meters) so no gap is longer than maxStep; the original corners are all kept.
 * A closed path does not repeat its first point at the end, and its closing gap is split too.
 */
export function resample(path: [number, number][], maxStep: number, closed: boolean): [number, number][] {
  let pts = path;
  if (closed && pts.length > 1) {
    const a = pts[0], b = pts[pts.length - 1];
    if (a[0] === b[0] && a[1] === b[1]) pts = pts.slice(0, -1);
  }
  if (pts.length < 2) return pts.map((p) => [p[0], p[1]]);
  const out: [number, number][] = [];
  const segments = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < segments; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const parts = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / maxStep));
    for (let k = 0; k < parts; k++) out.push([a[0] + (b[0] - a[0]) * k / parts, a[1] + (b[1] - a[1]) * k / parts]);
  }
  if (!closed) out.push([pts[pts.length - 1][0], pts[pts.length - 1][1]]);
  return out;
}
