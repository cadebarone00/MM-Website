/**
 * Top-down scoring view (owner 2026-12-19): the pure math behind /course-3d/score.html (phone/score.ts).
 * The 3D hole seen from straight above, turned so the tee is at the bottom and the green at the top.
 * Local meters: x east, y north, from the middle of the scenery's mercatorBox (the same as scene.ts's local()).
 * Screen: CSS px, x right, y down, (0, 0) = top-left of the page.
 * The app covers the top and bottom of the page with its own buttons (`inset`); fits and pan limits use the band between.
 */
import { flightPath } from "../../../lib/platform/golfGps/shots/flight.ts";
import type { TracedShapes } from "./scene";
import { eyeShare, keepNear, LOOK_SIDE, pointsAhead, roamLine } from "./roam";

export type XY = [number, number];
export type LngLat = [number, number];
export type Inset = { top: number; bottom: number };
/** Where the camera looks: (cx, cy) = the ground at the middle of the page; rot = the screen-up direction (radians, from east toward north); mpp = meters per CSS px. */
export type View = { cx: number; cy: number; rot: number; mpp: number; w: number; h: number; inset: Inset;
  /** Set = the 3D view (free roam like Scout's, owner 2026-12-31): looking at (cx, cy) on this ground, facing `rot`. mpp then holds at (cx, cy). */
  ground?: Ground;
  /** 3D only: how far the camera leans from straight down (radians). */
  tilt?: number };
/** Ground height in meters at local (x east, y north). */
export type Ground = (x: number, y: number) => number;
/** One hole, turned tee-to-green. box = the pan limits in the turned frame (a = along toward the green, b = across to the right). */
export type Hole = { rot: number; box: { a0: number; a1: number; b0: number; b1: number }; tee: XY; end: XY; green: XY[] | null; greens: XY[][]; line: XY[] };

export const PIN_LIFT = 56;        // a dragged pin's tip sits this far above the finger
export const FLAG_TAP_RADIUS = 22; // a flag tap starts and ends this close to the flag...
export const FLAG_TAP_MOVE = 8;    // ...and moves less than this
export const GREEN_MARGIN = 12;    // meters shown all round the green in the "green" view
export const MIN_ACROSS = 12;      // closest zoom: this many meters across the short side
const PAD_SIDE = 30, PAD_END = 25; // meters kept beside the hole and behind the tee / past the green
const MIN_BAND = 40;               // the uncovered band is never treated as thinner than this

const EARTH = 6378137;
export type Frame = { k: number; mx: number; my: number };
export function frameOf(mercatorBox: number[], widthMeters: number): Frame {
  const [x0, y0, x1, y1] = mercatorBox;
  return { k: widthMeters / (x1 - x0), mx: (x0 + x1) / 2, my: (y0 + y1) / 2 };
}
export function toLocal(f: Frame, [lng, lat]: readonly number[]): XY {
  return [(((lng * Math.PI) / 180) * EARTH - f.mx) * f.k, (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * EARTH - f.my) * f.k];
}
export function toLngLat(f: Frame, [x, y]: readonly number[]): LngLat {
  const mx = x / f.k + f.mx, my = y / f.k + f.my;
  return [((mx / EARTH) * 180) / Math.PI, ((2 * Math.atan(Math.exp(my / EARTH)) - Math.PI / 2) * 180) / Math.PI];
}

const axes = (rot: number) => ({ up: [Math.cos(rot), Math.sin(rot)] as XY, right: [Math.sin(rot), -Math.cos(rot)] as XY });
const dot = (p: readonly number[], q: XY) => p[0] * q[0] + p[1] * q[1];

/** The 3D view: its lean over the green (degrees), and how wide the camera sees (as Scout's). */
export const TILT_DEGREES = 52, TILT_FOV = 52;
const focalOf = (h: number) => h / 2 / Math.tan((TILT_FOV * Math.PI) / 360);
/** The tilted camera for a view: where it is (x east, y north, z up), its directions, and pixels per meter at 1 m. */
export function tiltCamera(v: View) {
  const { up, right } = axes(v.rot), t = v.tilt ?? (TILT_DEGREES * Math.PI) / 180, s = Math.sin(t), c = Math.cos(t);
  const focal = focalOf(v.h), away = v.mpp * focal, z = v.ground?.(v.cx, v.cy) ?? 0;
  const forward = [up[0] * s, up[1] * s, -c], above = [up[0] * c, up[1] * c, s];
  return { eye: [v.cx - forward[0] * away, v.cy - forward[1] * away, z - forward[2] * away], look: [v.cx, v.cy, z], forward, above, right: [right[0], right[1], 0], focal };
}
const dot3 = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/**
 * Where to write each ball's name tag (`widths`, all `height` high): right beside it, else left, above, below or further
 * out, in the first spot that covers no ball (radius `ball`) and no tag already placed. Too crowded: the least covered spot.
 */
export function placeTags(balls: readonly XY[], widths: readonly number[], height: number, ball: number): XY[] {
  const placed: XY[] = [];
  balls.forEach(([x, y], i) => {
    const half = widths[i] / 2, tall = height / 2;
    const covered = ([a, b]: XY) => balls.reduce((n, q) => n + Math.max(0, half + ball - Math.abs(q[0] - a)) * Math.max(0, tall + ball - Math.abs(q[1] - b)), 0)
      + placed.reduce((n, q, k) => n + 2 * Math.max(0, half + widths[k] / 2 + 2 - Math.abs(q[0] - a)) * Math.max(0, height + 2 - Math.abs(q[1] - b)), 0);
    let best: XY = [x + ball + half + 3, y], least = covered(best);
    for (let ring = 0; ring < 7 && least > 0; ring++) for (const turn of [0, 180, -30, 210, 30, 150, -60, 240, 60, 120, -90, 90]) {
      const angle = (turn * Math.PI) / 180, spot: XY = [x + Math.cos(angle) * (ball + half + 3 + ring * 14), y + Math.sin(angle) * (ball + tall + 3 + ring * 14)], much = covered(spot);
      if (much < least) { best = spot; least = much; }
      if (least <= 0) break;
    }
    placed.push(best);
  });
  return placed;
}

/** Where a shot is on the screen, bent and (in 3D) in the air: pieces of line, cut where it passes behind the camera. `upTo` = the share of it drawn. */
export function flightLine(v: View, a: XY, b: XY, flight: { apexFeet: number | null; curve: number | null; roll: boolean }, upTo = 1): XY[][] {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, along = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
  const path = flightPath({ lengthMeters: length, ...flight }), cam = v.ground ? tiltCamera(v) : null;
  const z0 = v.ground?.(a[0], a[1]) ?? 0, z1 = v.ground?.(b[0], b[1]) ?? 0;
  const pieces: XY[][] = [[]];
  path.slice(0, Math.max(1, Math.round((path.length - 1) * Math.min(1, Math.max(0, upTo)))) + 1).forEach((p) => {
    const x = a[0] + along[0] * p.along + along[1] * p.side, y = a[1] + along[1] * p.along - along[0] * p.side;
    if (!cam) { pieces[pieces.length - 1].push(toScreen(v, [x, y])); return; }
    const straight = z0 + (z1 - z0) * (p.along / length) + p.up; // never under a rise in the ground between
    const d = [x - cam.eye[0], y - cam.eye[1], Math.max(straight, v.ground!(x, y)) - cam.eye[2]], depth = dot3(d, cam.forward);
    if (depth < 2) { if (pieces[pieces.length - 1].length) pieces.push([]); return; }
    pieces[pieces.length - 1].push([v.w / 2 + (dot3(d, cam.right) / depth) * cam.focal, v.h / 2 - (dot3(d, cam.above) / depth) * cam.focal]);
  });
  return pieces.filter((piece) => piece.length > 1);
}
function tiltToScreen(v: View, p: readonly number[]): XY {
  const cam = tiltCamera(v), d = [p[0] - cam.eye[0], p[1] - cam.eye[1], (v.ground?.(p[0], p[1]) ?? 0) - cam.eye[2]], depth = dot3(d, cam.forward);
  if (depth < 1) return [v.w / 2, v.h + 1e5]; // behind the camera: far below the page
  return [v.w / 2 + (dot3(d, cam.right) / depth) * cam.focal, v.h / 2 - (dot3(d, cam.above) / depth) * cam.focal];
}
function tiltToGround(v: View, [sx, sy]: readonly number[]): XY {
  const cam = tiltCamera(v), r = (sx - v.w / 2) / cam.focal, u = (v.h / 2 - sy) / cam.focal;
  const ray = [0, 1, 2].map((i) => cam.forward[i] + cam.right[i] * r + cam.above[i] * u);
  const down = Math.min(ray[2], -0.05); // never level with, or above, the horizon
  let z = cam.look[2], at: XY = [v.cx, v.cy];
  for (let i = 0; i < 12; i++) { const k = (z - cam.eye[2]) / down; at = [cam.eye[0] + ray[0] * k, cam.eye[1] + ray[1] * k]; z += ((v.ground?.(at[0], at[1]) ?? 0) - z) * 0.8; }
  return at;
}

/** A straight line on the ground as the screen sees it: the part behind the 3D camera is cut off. Null when none is in front. */
export function toScreenLine(v: View, a: readonly number[], b: readonly number[]): [XY, XY] | null {
  if (!v.ground) return [toScreen(v, a), toScreen(v, b)];
  const cam = tiltCamera(v), deep = (p: readonly number[]) => dot3([p[0] - cam.eye[0], p[1] - cam.eye[1], v.ground!(p[0], p[1]) - cam.eye[2]], cam.forward);
  const near = 4, da = deep(a), db = deep(b);
  if (da < near && db < near) return null;
  const cut = (from: readonly number[], to: readonly number[]): readonly number[] => { // halving: the ground between them isn't flat
    let lo = 0, hi = 1;
    for (let i = 0; i < 14; i++) { const t = (lo + hi) / 2; if (deep([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]) < near) lo = t; else hi = t; }
    return [from[0] + (to[0] - from[0]) * hi, from[1] + (to[1] - from[1]) * hi];
  };
  return [toScreen(v, da < near ? cut(a, b) : a), toScreen(v, db < near ? cut(b, a) : b)];
}

export function toScreen(v: View, p: readonly number[]): XY {
  if (v.ground) return tiltToScreen(v, p);
  const { up, right } = axes(v.rot), d = [p[0] - v.cx, p[1] - v.cy];
  return [v.w / 2 + dot(d, right) / v.mpp, v.h / 2 - dot(d, up) / v.mpp];
}
export function toGround(v: View, [sx, sy]: readonly number[]): XY {
  if (v.ground) return tiltToGround(v, [sx, sy]);
  const { up, right } = axes(v.rot), r = (sx - v.w / 2) * v.mpp, u = (v.h / 2 - sy) * v.mpp;
  return [v.cx + right[0] * r + up[0] * u, v.cy + right[1] * r + up[1] * u];
}

/** The uncovered band of the page (screen y). */
export function bandOf(v: { h: number; inset: Inset }) {
  const top = Math.max(0, v.inset.top), bottom = Math.max(top + MIN_BAND, v.h - Math.max(0, v.inset.bottom));
  return { top, bottom, height: bottom - top, mid: (top + bottom) / 2 };
}

/** Which shapes in a hole file belong to hole n (local meters). Null when its hole line is missing. */
export function holeShapes(shapes: TracedShapes, n: number, f: Frame): { line: XY[]; green: XY[] | null; greens: XY[][] } | null {
  const line = shapes.features.find((s) => s.properties.kind === "hole_line" && s.properties.holes?.includes(n));
  if (!line) return null;
  const greens = shapes.features.filter((s) => s.properties.kind === "green" && s.geometry.type === "Polygon");
  const ring = (s: (typeof greens)[number]) => (s.geometry.coordinates as number[][][])[0].map((p) => toLocal(f, p));
  const mine = greens.find((s) => s.properties.holes?.includes(n));
  return { line: (line.geometry.coordinates as number[][]).map((p) => toLocal(f, p)), green: mine ? ring(mine) : null, greens: greens.map(ring) };
}

export function holeFrame(line: XY[], green: XY[] | null, greens: XY[][]): Hole {
  const tee = line[0], end = line[line.length - 1];
  const rot = Math.atan2(end[1] - tee[1], end[0] - tee[0]), { up, right } = axes(rot);
  const pts = [...line, ...(green ?? [])], as = pts.map((p) => dot(p, up)), bs = pts.map((p) => dot(p, right));
  return { rot, tee, end, green, greens, line, box: { a0: Math.min(...as) - PAD_END, a1: Math.max(...as) + PAD_END, b0: Math.min(...bs) - PAD_SIDE, b1: Math.max(...bs) + PAD_SIDE } };
}

/** max = the whole hole fits the band; min = MIN_ACROSS meters across the band's short side. */
export function zoomLimits(hole: Hole, w: number, h: number, inset: Inset) {
  const { a0, a1, b0, b1 } = hole.box, band = bandOf({ h, inset }).height;
  const max = Math.max((b1 - b0) / w, (a1 - a0) / band);
  return { min: Math.min(max, MIN_ACROSS / Math.min(w, band)), max };
}

const hold = (value: number, lo: number, hi: number, half: number) => (hi - lo <= 2 * half ? (lo + hi) / 2 : Math.min(hi - half, Math.max(lo + half, value)));

/** Zoom inside the limits, then keep the band's view inside the hole's box (centered when the box is smaller than it). */
export function clampView(hole: Hole, v: View): View {
  const lim = zoomLimits(hole, v.w, v.h, v.inset), mpp = Math.min(lim.max, Math.max(lim.min, v.mpp));
  const { up, right } = axes(hole.rot), band = bandOf(v), lift = (v.h / 2 - band.mid) * mpp;
  // The ground at the middle of the band, in the hole's turned frame.
  const c: XY = [v.cx, v.cy], a = dot(c, up) + lift, b = dot(c, right);
  const { a0, a1, b0, b1 } = hole.box;
  const na = hold(a, a0, a1, (band.height / 2) * mpp) - lift, nb = hold(b, b0, b1, (v.w / 2) * mpp);
  return { ...v, rot: hole.rot, mpp, cx: up[0] * na + right[0] * nb, cy: up[1] * na + right[1] * nb };
}

/** Center the band on (a, b) in the hole frame at this zoom. */
function centerBand(hole: Hole, w: number, h: number, inset: Inset, a: number, b: number, mpp: number): View {
  const { up, right } = axes(hole.rot), lift = (h / 2 - bandOf({ h, inset }).mid) * mpp, na = a - lift;
  return clampView(hole, { cx: up[0] * na + right[0] * b, cy: up[1] * na + right[1] * b, rot: hole.rot, mpp, w, h, inset });
}

export function fitHole(hole: Hole, w: number, h: number, inset: Inset): View {
  const { a0, a1, b0, b1 } = hole.box;
  return centerBand(hole, w, h, inset, (a0 + a1) / 2, (b0 + b1) / 2, zoomLimits(hole, w, h, inset).max);
}

/** The green holding the flag (else the hole's green) plus GREEN_MARGIN all round. No green: the whole hole. */
export function fitGreen(hole: Hole, w: number, h: number, inset: Inset, flag: XY | null): View {
  const ring = (flag && hole.greens.find((g) => inside(flag, g))) || hole.green;
  if (!ring?.length) return fitHole(hole, w, h, inset);
  const { up, right } = axes(hole.rot), as = ring.map((p) => dot(p, up)), bs = ring.map((p) => dot(p, right));
  const a0 = Math.min(...as), a1 = Math.max(...as), b0 = Math.min(...bs), b1 = Math.max(...bs);
  const mpp = Math.max((b1 - b0 + 2 * GREEN_MARGIN) / w, (a1 - a0 + 2 * GREEN_MARGIN) / bandOf({ h, inset }).height);
  return centerBand(hole, w, h, inset, (a0 + a1) / 2, (b0 + b1) / 2, mpp);
}

/**
 * The tilted view that shows these points (local meters) inside the band: starts from the flat fit and settles the
 * middle and the zoom by looking at where the points land.
 */
function settle(v: View, points: XY[], side: number, end: number): View {
  let next = v;
  const band = bandOf(v);
  for (let i = 0; i < 40; i++) {
    const at = points.map((p) => toScreen(next, p)), xs = at.map((p) => p[0]), ys = at.map((p) => p[1]);
    const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const grow = Math.min(1.25, Math.max(0.8, Math.max((r - l) / (v.w - side * 2), (b - t) / Math.max(40, band.height - end * 2))));
    const from = toGround(next, [(l + r) / 2, (t + b) / 2]), to = toGround(next, [v.w / 2, band.mid]);
    next = { ...next, mpp: next.mpp * grow, cx: next.cx + (from[0] - to[0]) * 0.8, cy: next.cy + (from[1] - to[1]) * 0.8 };
  }
  return next;
}
const LOW = 0.09, LEVEL = 1.4; // the 3D lean: nearly straight down to nearly level (radians)
/** Where free roam opens (as Scout's): behind and above the ball, facing the next bend, with the ball still on the screen. */
export function fitBehind(hole: Hole, w: number, h: number, inset: Inset, ball: XY, ground: Ground): View {
  const next = pointsAhead(hole.line, ball)[0] ?? hole.end, togo = Math.max(1, Math.hypot(hole.end[0] - ball[0], hole.end[1] - ball[1]));
  const at = Math.hypot(next[0] - ball[0], next[1] - ball[1]) > 1 ? next : [ball[0] + Math.cos(hole.rot), ball[1] + Math.sin(hole.rot)];
  const rot = Math.atan2(at[1] - ball[1], at[0] - ball[0]), ahead = togo * 0.3;
  const cx = ball[0] + Math.cos(rot) * ahead, cy = ball[1] + Math.sin(rot) * ahead;
  const high = Math.max(10, ground(ball[0], ball[1]) + 18 + togo * 0.09 - ground(cx, cy)), clear = bandOf({ h, inset }).bottom - 40;
  let view!: View;
  // Farther back until the ball clears the app's buttons (a long hole looks far ahead).
  for (let back = Math.max(45, togo * 0.2); back < 200; back *= 1.12) {
    const across = back + ahead;
    view = clampTilt(hole, { cx, cy, rot, tilt: Math.atan2(across, high), mpp: Math.hypot(across, high) / focalOf(h), w, h, inset, ground });
    if (toScreen(view, ball)[1] <= clear) break;
  }
  return view;
}
/** The green, tilted. */
export function fitGreenTilted(hole: Hole, w: number, h: number, inset: Inset, flag: XY | null, ground: Ground): View {
  const ring = (flag && hole.greens.find((g) => inside(flag, g))) || hole.green;
  if (!ring?.length) return fitBehind(hole, w, h, inset, hole.tee, ground);
  return clampTilt(hole, settle({ ...fitGreen(hole, w, h, inset, flag), ground }, ring, 30, 44));
}
/** Free roam's bounds, the same as Scout's (roam.ts): the spot looked at, the distance, then the eye over the hole's land and above the ground. */
function clampTilt(hole: Hole, v: View): View {
  const line = roamLine(hole.line), focal = focalOf(v.h), length = Math.hypot(hole.end[0] - hole.tee[0], hole.end[1] - hole.tee[1]);
  const away = Math.min(Math.max(150, length + 70), Math.max(25, v.mpp * focal)), [cx, cy] = keepNear(line, [v.cx, v.cy], LOOK_SIDE);
  let tilt = Math.min(LEVEL, Math.max(LOW, v.tilt ?? (TILT_DEGREES * Math.PI) / 180));
  // Too far out: keep the distance but come over the hole, so zooming out ends in a bird's-eye view.
  const out = away * Math.sin(tilt), share = eyeShare(line, [cx, cy], [cx - Math.cos(v.rot) * out, cy - Math.sin(v.rot) * out]);
  if (share < 1) tilt = Math.max(0.01, Math.asin(Math.sin(tilt) * share)); // never exactly straight down: the camera would lose which way is up
  const next = { ...v, cx, cy, mpp: away / focal, tilt };
  for (let i = 0; i < 70 && next.tilt > LOW && v.ground; i++) {
    const { eye } = tiltCamera(next);
    if (eye[2] >= v.ground(eye[0], eye[1]) + 3) break;
    next.tilt = Math.max(LOW, next.tilt - 0.02);
  }
  return next;
}
/** 3D: turn around the spot looked at (radians, counter-clockwise from above) and lean (more = lower and more level). */
export const turnView = (hole: Hole, v: View, turn: number, lean: number): View =>
  clampTilt(hole, { ...v, rot: v.rot + turn, tilt: Math.min(LEVEL, Math.max(LOW, (v.tilt ?? 0) + lean)) });
/** Part of the way (0 to 1) from one 3D view to another, turning the short way round. */
export function between(a: View, b: View, t: number): View {
  const mix = (p: number, q: number) => p + (q - p) * t, turn = Math.atan2(Math.sin(b.rot - a.rot), Math.cos(b.rot - a.rot));
  return { ...b, cx: mix(a.cx, b.cx), cy: mix(a.cy, b.cy), rot: a.rot + turn * t, tilt: mix(a.tilt ?? 0, b.tilt ?? 0), mpp: a.mpp * (b.mpp / a.mpp) ** t };
}
/** Where a finger may put something in 3D: a spot near the horizon is far away, so it is held to this hole's land. */
export const holdOnHole = (hole: Hole, p: XY): XY => keepNear(roamLine(hole.line), p, 90);

/** Is a point on this hole (its pan box: the hole, 30 m each side, 25 m past each end)? */
export function onHole(hole: Hole, p: readonly number[]): boolean {
  const { up, right } = axes(hole.rot), a = dot(p, up), b = dot(p, right), { a0, a1, b0, b1 } = hole.box;
  return a >= a0 && a <= a1 && b >= b0 && b <= b1;
}

/** The finger moved (dx, dy) px: the ground under it moves with it. */
export function pan(hole: Hole, v: View, dx: number, dy: number): View {
  const { up, right } = axes(v.rot);
  return (v.ground ? clampTilt : clampView)(hole, { ...v, cx: v.cx - right[0] * dx * v.mpp + up[0] * dy * v.mpp, cy: v.cy - right[1] * dx * v.mpp + up[1] * dy * v.mpp });
}

/** factor > 1 zooms in; the ground under (sx, sy) stays under it (unless a limit stops it). */
export function zoomAbout(hole: Hole, v: View, factor: number, sx: number, sy: number): View {
  if (v.ground) return clampTilt(hole, { ...v, mpp: v.mpp / factor }); // toward the spot looked at, as Scout's
  const g = toGround(v, [sx, sy]), lim = zoomLimits(hole, v.w, v.h, v.inset);
  const mpp = Math.min(lim.max, Math.max(lim.min, v.mpp / factor)), { up, right } = axes(v.rot);
  const r = (sx - v.w / 2) * mpp, u = (v.h / 2 - sy) * mpp;
  return clampView(hole, { ...v, mpp, cx: g[0] - right[0] * r - up[0] * u, cy: g[1] - right[1] * r - up[1] * u });
}

/** Where a fresh pin waits: the middle of the part of the map the app doesn't cover (owner 2026-12-31). */
export const pinHome = (w: number, h: number, inset: Inset): XY => [w / 2, bandOf({ h, inset }).mid];

export const CHIP_W = 84, CHIP_H = 44, CHIP_GAP = 8; // the "pin is over here" chip and its gap from the band's edges
/** Can the player reach a pin whose tip is at screen `tip`: inside the uncovered band and the page's width. */
export function pinReachable(v: { w: number; h: number; inset: Inset }, [x, y]: readonly number[]): boolean {
  const band = bandOf(v);
  return x >= 0 && x <= v.w && y >= band.top && y <= band.bottom;
}
/**
 * A pin out of reach (tip at screen `tip`): where its chip goes (center, screen px), at the nearest edge of the band,
 * and which way the pin is from it. Null when the pin can be reached.
 */
export function pinChip(v: { w: number; h: number; inset: Inset }, tip: readonly number[]): { x: number; y: number; toward: XY } | null {
  if (pinReachable(v, tip)) return null;
  const band = bandOf(v), clamp = (n: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, n)));
  const x = clamp(tip[0], CHIP_GAP + CHIP_W / 2, v.w - CHIP_GAP - CHIP_W / 2);
  const y = clamp(tip[1], band.top + CHIP_GAP + CHIP_H / 2, band.bottom - CHIP_GAP - CHIP_H / 2);
  const dx = tip[0] - x, dy = tip[1] - y, len = Math.hypot(dx, dy) || 1;
  return { x, y, toward: [dx / len, dy / len] };
}
/** Pan (same zoom) so the ground point `g` sits in the middle of the band, as far as the pan limits allow. */
export function centerInBand(hole: Hole, v: View, g: readonly number[]): View {
  if (v.ground) return clampTilt(hole, { ...v, cx: g[0], cy: g[1] });
  const [sx, sy] = toScreen(v, g);
  return pan(hole, v, v.w / 2 - sx, bandOf(v).mid - sy);
}
export const dragTip = ([x, y]: readonly number[]): XY => [x, y - PIN_LIFT];
const gap = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** A finger that hardly moved: a tap, not a pan. maxMove = the farthest it got from where it started. */
export const isTap = (maxMove: number): boolean => maxMove < FLAG_TAP_MOVE;

export function isFlagTap(start: readonly number[], end: readonly number[], maxMove: number, flag: readonly number[] | null): boolean {
  return !!flag && gap(start, flag) <= FLAG_TAP_RADIUS && gap(end, flag) <= FLAG_TAP_RADIUS && maxMove < FLAG_TAP_MOVE;
}

export function inside([x, y]: readonly number[], ring: readonly (readonly number[])[]): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if ((ay > y) !== (by > y) && x < ax + ((y - ay) * (bx - ax)) / (by - ay)) c = !c;
  }
  return c;
}
