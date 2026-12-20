/**
 * Top-down scoring view (owner 2026-12-19): the pure math behind /course-3d/score.html (phone/score.ts).
 * The 3D hole seen from straight above, turned so the tee is at the bottom and the green at the top.
 * Local meters: x east, y north, from the middle of the scenery's mercatorBox (the same as scene.ts's local()).
 * Screen: CSS px, x right, y down, (0, 0) = top-left of the page.
 * The app covers the top and bottom of the page with its own buttons (`inset`); fits and pan limits use the band between.
 */
import type { TracedShapes } from "./scene";

export type XY = [number, number];
export type LngLat = [number, number];
export type Inset = { top: number; bottom: number };
/** Where the camera looks: (cx, cy) = the ground at the middle of the page; rot = the screen-up direction (radians, from east toward north); mpp = meters per CSS px. */
export type View = { cx: number; cy: number; rot: number; mpp: number; w: number; h: number; inset: Inset };
/** One hole, turned tee-to-green. box = the pan limits in the turned frame (a = along toward the green, b = across to the right). */
export type Hole = { rot: number; box: { a0: number; a1: number; b0: number; b1: number }; tee: XY; end: XY; green: XY[] | null; greens: XY[][] };

export const PIN_LIFT = 56;        // a dragged pin's tip sits this far above the finger
export const PIN_HOME_UP = 28;     // the pin's home: bottom middle, this far above the covered bottom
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

export function toScreen(v: View, p: readonly number[]): XY {
  const { up, right } = axes(v.rot), d = [p[0] - v.cx, p[1] - v.cy];
  return [v.w / 2 + dot(d, right) / v.mpp, v.h / 2 - dot(d, up) / v.mpp];
}
export function toGround(v: View, [sx, sy]: readonly number[]): XY {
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
  return { rot, tee, end, green, greens, box: { a0: Math.min(...as) - PAD_END, a1: Math.max(...as) + PAD_END, b0: Math.min(...bs) - PAD_SIDE, b1: Math.max(...bs) + PAD_SIDE } };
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

/** The finger moved (dx, dy) px: the ground under it moves with it. */
export function pan(hole: Hole, v: View, dx: number, dy: number): View {
  const { up, right } = axes(v.rot);
  return clampView(hole, { ...v, cx: v.cx - right[0] * dx * v.mpp + up[0] * dy * v.mpp, cy: v.cy - right[1] * dx * v.mpp + up[1] * dy * v.mpp });
}

/** factor > 1 zooms in; the ground under (sx, sy) stays under it (unless a limit stops it). */
export function zoomAbout(hole: Hole, v: View, factor: number, sx: number, sy: number): View {
  const g = toGround(v, [sx, sy]), lim = zoomLimits(hole, v.w, v.h, v.inset);
  const mpp = Math.min(lim.max, Math.max(lim.min, v.mpp / factor)), { up, right } = axes(v.rot);
  const r = (sx - v.w / 2) * mpp, u = (v.h / 2 - sy) * mpp;
  return clampView(hole, { ...v, mpp, cx: g[0] - right[0] * r - up[0] * u, cy: g[1] - right[1] * r - up[1] * u });
}

export const pinHome = (w: number, h: number, inset: Inset): XY => [w / 2, bandOf({ h, inset }).bottom - PIN_HOME_UP];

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
  const [sx, sy] = toScreen(v, g);
  return pan(hole, v, v.w / 2 - sx, bandOf(v).mid - sy);
}
export const dragTip = ([x, y]: readonly number[]): XY => [x, y - PIN_LIFT];
const gap = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** maxMove = the farthest the finger got from where it started. */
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
