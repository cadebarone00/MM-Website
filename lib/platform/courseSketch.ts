/**
 * Round Wrapped's sketch-style course card (owner 2026-12-17, project_specs.md "Round Wrapped: sketch-style course card"):
 * a course's real shapes from OpenStreetMap, kept small, then laid out and drawn hand-sketched on the phone.
 * Safe to import anywhere (no server code): the server builds a CourseSketch, the app lays it out and draws it.
 */
import type { OsmElement, OsmPoint } from "./golfGps/providers/openStreetMap/types";

/** [lat, lng], rounded to 6 decimals (about 10 cm). */
export type SketchPoint = [number, number];
export type SketchShape = SketchPoint[];
export interface CourseSketch {
  v: 1;
  /** The course's outline (one or more rings). */
  boundary: SketchShape[];
  /** Tee-to-green line per hole number. */
  holes: { n: number; line: SketchShape }[];
  fairways: SketchShape[];
  greens: SketchShape[];
  tees: SketchShape[];
  bunkers: SketchShape[];
  water: SketchShape[];
  /** Nearby coastline (open lines), e.g. Pebble Beach's ocean. */
  coast: SketchShape[];
}
/** Too few holes drawn to be worth a map: the card shows the scorecard only. */
export const MIN_SKETCH_HOLES = 9;

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;
const pt = (p: OsmPoint): SketchPoint => [round6(p.lat), round6(p.lon)];

function inside([lat, lng]: SketchPoint, ring: SketchShape): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [y1, x1] = ring[i], [y2, x2] = ring[j];
    if ((y1 > lat) !== (y2 > lat) && lng < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) c = !c;
  }
  return c;
}
const centroid = (s: SketchShape): SketchPoint => [s.reduce((a, p) => a + p[0], 0) / s.length, s.reduce((a, p) => a + p[1], 0) / s.length];

/** Fewer points, same shape (Douglas–Peucker, `tolerance` in metres). */
export function simplify(line: SketchShape, tolerance = 1.2): SketchShape {
  if (line.length < 4) return line;
  // A closed ring starts and ends on the same point: split it at the point farthest from the start, then each half.
  const [s0, e0] = [line[0], line[line.length - 1]];
  if (s0[0] === e0[0] && s0[1] === e0[1]) {
    let far = 1, dist = -1;
    line.forEach((p, i) => { const d = (p[0] - s0[0]) ** 2 + (p[1] - s0[1]) ** 2; if (d > dist) { dist = d; far = i; } });
    return [...simplify(line.slice(0, far + 1), tolerance).slice(0, -1), ...simplify(line.slice(far), tolerance)];
  }
  const k = Math.cos((line[0][0] * Math.PI) / 180) * 111_320;
  const xy = line.map(([lat, lng]) => [lng * k, lat * 110_540] as const);
  const keep = new Array(line.length).fill(false);
  keep[0] = keep[line.length - 1] = true;
  const stack: [number, number][] = [[0, line.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = xy[a], [bx, by] = xy[b];
    const len = Math.hypot(bx - ax, by - ay) || 1e-9;
    let far = -1, dist = 0;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((bx - ax) * (ay - xy[i][1]) - (ax - xy[i][0]) * (by - ay)) / len;
      if (d > dist) { dist = d; far = i; }
    }
    if (far > 0 && dist > tolerance) { keep[far] = true; stack.push([a, far], [far, b]); }
  }
  return line.filter((_, i) => keep[i]);
}

/** Join way pieces end to end into rings (a multipolygon's outer ring often comes in pieces). */
function joinPieces(pieces: SketchShape[]): SketchShape[] {
  const left = pieces.map((p) => [...p]);
  const rings: SketchShape[] = [];
  const same = (a: SketchPoint, b: SketchPoint) => a[0] === b[0] && a[1] === b[1];
  while (left.length) {
    const cur = left.shift()!;
    let grew = true;
    while (grew && !same(cur[0], cur[cur.length - 1])) {
      grew = false;
      for (let i = 0; i < left.length; i++) {
        const p = left[i];
        if (same(p[0], cur[cur.length - 1])) { cur.push(...p.slice(1)); left.splice(i, 1); grew = true; break; }
        if (same(p[p.length - 1], cur[cur.length - 1])) { cur.push(...p.slice(0, -1).reverse()); left.splice(i, 1); grew = true; break; }
      }
    }
    rings.push(cur);
  }
  return rings;
}

/** The course's outline rings from its OSM element (a way, or a relation's outer members). */
export function courseRings(course: OsmElement): SketchShape[] {
  if (course.geometry) return [course.geometry.map(pt)];
  const members = course.members ?? [];
  return joinPieces(members.filter((m) => m.role === "outer" && m.geometry).map((m) => m.geometry!.map(pt)));
}

/**
 * A course's sketch from its outline and the OSM elements around it. A feature counts when its middle is on the course;
 * a hole line when any of it is (its best-placed line per number wins). Null when fewer than MIN_SKETCH_HOLES holes are drawn.
 */
export function buildSketch(boundary: SketchShape[], elements: OsmElement[]): CourseSketch | null {
  if (!boundary.length) return null;
  const onCourse = (p: SketchPoint) => boundary.some((r) => inside(p, r));
  const sketch: CourseSketch = { v: 1, boundary: boundary.map((r) => simplify(r, 2)), holes: [], fairways: [], greens: [], tees: [], bunkers: [], water: [], coast: [] };
  const holes = new Map<number, { share: number; line: SketchShape }>();
  for (const e of elements) {
    if (e.type !== "way" || !e.geometry || e.geometry.length < 2) continue;
    const shape = e.geometry.map(pt);
    const golf = e.tags.golf;
    if (e.tags.natural === "coastline") { sketch.coast.push(simplify(shape, 3)); continue; }
    if (golf === "hole") {
      const n = Number(e.tags.ref);
      if (!Number.isInteger(n) || n < 1 || n > 18) continue;
      const share = shape.filter(onCourse).length / shape.length;
      if (share > 0 && share > (holes.get(n)?.share ?? 0)) holes.set(n, { share, line: simplify(shape, 2) });
      continue;
    }
    if (!onCourse(centroid(shape))) continue;
    const kind = golf === "fairway" ? "fairways" : golf === "green" ? "greens" : golf === "tee" ? "tees" : golf === "bunker" ? "bunkers"
      : golf === "water_hazard" || golf === "lateral_water_hazard" || golf === "penalty_area" || e.tags.natural === "water" ? "water" : null;
    if (kind) sketch[kind].push(simplify(shape));
  }
  sketch.holes = [...holes.entries()].sort((a, b) => a[0] - b[0]).map(([n, h]) => ({ n, line: h.line }));
  return sketch.holes.length >= MIN_SKETCH_HOLES ? sketch : null;
}

/** A sketch read back from storage or the network; anything malformed = null (the card shows the scorecard only). */
export function parseSketch(value: unknown): CourseSketch | null {
  const v = value as Partial<CourseSketch> | null;
  const shape = (s: unknown): s is SketchShape => Array.isArray(s) && s.length >= 2 && s.length <= 5000
    && s.every((p) => Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === "number" && Number.isFinite(n)));
  const list = (l: unknown) => Array.isArray(l) && l.length <= 2000 && l.every(shape) ? l as SketchShape[] : null;
  if (!v || v.v !== 1 || !Array.isArray(v.holes)) return null;
  const holes = v.holes.filter((h): h is { n: number; line: SketchShape } => !!h && Number.isInteger(h.n) && shape(h.line));
  const parts = { boundary: list(v.boundary), fairways: list(v.fairways), greens: list(v.greens), tees: list(v.tees), bunkers: list(v.bunkers), water: list(v.water), coast: list(v.coast) };
  if (Object.values(parts).some((p) => p === null) || holes.length < MIN_SKETCH_HOLES) return null;
  return { v: 1, holes, ...(parts as Omit<CourseSketch, "v" | "holes">) };
}

// --- Layout: turned to fill the card ------------------------------------------------------------------------------

export type XY = [number, number];
export interface SketchLayout {
  boundary: XY[][]; fairways: XY[][]; greens: XY[][]; tees: XY[][]; bunkers: XY[][]; water: XY[][]; coast: XY[][];
  holes: { n: number; line: XY[]; mid: XY }[];
  /** Degrees the drawing is turned (north points this many degrees clockwise from straight up). */
  north: number;
}

/** The point halfway along a line (where the hole's score goes). */
export function midpoint(line: XY[]): XY {
  const lens = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1]));
  let half = lens.reduce((a, b) => a + b, 0) / 2;
  for (let i = 0; i < lens.length; i++) {
    if (half <= lens[i]) { const t = lens[i] ? half / lens[i] : 0; return [line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t]; }
    half -= lens[i];
  }
  return line[line.length - 1];
}

/** The sketch in a `width` × `height` box, turned (3° steps) to fill it as fully as possible, with `pad` around it. */
export function layoutSketch(sketch: CourseSketch, width: number, height: number, pad = 0.04): SketchLayout {
  const all = sketch.boundary.flat();
  const lat0 = all.reduce((a, p) => a + p[0], 0) / all.length;
  const kx = Math.cos((lat0 * Math.PI) / 180) * 111_320, ky = 110_540;
  const raw = ([lat, lng]: SketchPoint): XY => [lng * kx, -lat * ky];
  const turn = ([x, y]: XY, a: number): XY => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const base = all.map(raw);
  let best = { scale: 0, angle: 0, minX: 0, minY: 0, w: 1, h: 1 };
  for (let deg = 0; deg < 180; deg += 3) {
    const a = (deg * Math.PI) / 180, pts = base.map((p) => turn(p, a));
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const w = Math.max(...xs) - Math.min(...xs) || 1, h = Math.max(...ys) - Math.min(...ys) || 1;
    const scale = Math.min(width / w, height / h);
    if (scale > best.scale) best = { scale, angle: a, minX: Math.min(...xs), minY: Math.min(...ys), w, h };
  }
  const s = best.scale * (1 - pad * 2);
  const ox = (width - best.w * s) / 2 - best.minX * s, oy = (height - best.h * s) / 2 - best.minY * s;
  const P = (p: SketchPoint): XY => { const [x, y] = turn(raw(p), best.angle); return [x * s + ox, y * s + oy]; };
  const map = (l: SketchShape[]) => l.map((shape) => shape.map(P));
  return {
    boundary: map(sketch.boundary), fairways: map(sketch.fairways), greens: map(sketch.greens), tees: map(sketch.tees),
    bunkers: map(sketch.bunkers), water: map(sketch.water), coast: map(sketch.coast),
    holes: sketch.holes.map((h) => { const line = h.line.map(P); return { n: h.n, line, mid: midpoint(line) }; }),
    north: (best.angle * 180) / Math.PI,
  };
}

// --- Hand-drawn lines -----------------------------------------------------------------------------------------------

/** A small repeatable wobble (the same course always draws the same). */
function noise(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) / 4294967296) * 2 - 1; };
}

/**
 * An SVG path through `points` that looks drawn by hand: long sides are split, every point nudged up to `wobble` px,
 * joined with soft curves. `closed` closes the shape. Same `seed` = same drawing.
 */
export function sketchPath(points: XY[], seed: number, wobble = 1.4, closed = true, step = 14): string {
  if (points.length < 2) return "";
  const rand = noise(seed);
  const dense: XY[] = [];
  const list = closed ? [...points, points[0]] : points;
  for (let i = 0; i < list.length - 1; i++) {
    const [x1, y1] = list[i], [x2, y2] = list[i + 1];
    const parts = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / step));
    for (let k = 0; k < parts; k++) dense.push([x1 + ((x2 - x1) * k) / parts, y1 + ((y2 - y1) * k) / parts]);
  }
  if (!closed) dense.push(list[list.length - 1]);
  const pts = dense.map(([x, y]) => [x + rand() * wobble, y + rand() * wobble] as XY);
  const f = (n: number) => n.toFixed(1);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    const [px, py] = pts[i - 1], [x, y] = pts[i];
    d += ` Q${f(px)} ${f(py)} ${f((px + x) / 2)} ${f((py + y) / 2)}`;
  }
  d += ` L${f(pts[pts.length - 1][0])} ${f(pts[pts.length - 1][1])}`;
  return closed ? `${d} Z` : d;
}

/** Score mark for a hole: under par circles (2+ under = two), over par squares (2+ over = two). */
export function scoreMark(strokes: number, par: number): { shape: "circle" | "square" | null; double: boolean } {
  const diff = strokes - par;
  if (diff < 0) return { shape: "circle", double: diff <= -2 };
  if (diff > 0) return { shape: "square", double: diff >= 2 };
  return { shape: null, double: false };
}
