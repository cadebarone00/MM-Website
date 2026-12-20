import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { SceneryData, TracedShapes } from "./scene";
import {
  CHIP_GAP, CHIP_H, CHIP_W, FLAG_TAP_MOVE, FLAG_TAP_RADIUS, GREEN_MARGIN, MIN_ACROSS, PIN_HOME_UP, PIN_LIFT,
  bandOf, centerInBand, clampView, dragTip, fitGreen, fitHole, frameOf, holeFrame, holeShapes, inside, isFlagTap, pan, pinChip, pinHome, pinReachable,
  toGround, toLngLat, toLocal, toScreen, zoomAbout, zoomLimits, type View, type XY,
} from "./topDown";

const file = JSON.parse(readFileSync("public/course-3d/pete-dye/1.json", "utf8")) as { hole: number; scenery: SceneryData; shapes: TracedShapes };
const frame = frameOf(file.scenery.mercatorBox, file.scenery.widthMeters);
const shapes = holeShapes(file.shapes, 1, frame)!;
const hole = holeFrame(shapes.line, shapes.green, shapes.greens);
const W = 390, H = 760, NONE = { top: 0, bottom: 0 };
const near = (a: number, b: number, eps: number, what = "") => assert.ok(Math.abs(a - b) <= eps, `${what} ${a} vs ${b} (±${eps})`);

test("lng-lat -> local -> lng-lat round-trips on the real Pete Dye hole 1 box", () => {
  for (const p of [[-116.43488585, 33.798766627], [-116.4362907, 33.8014294], [-116.4371, 33.7999], [-116.4339, 33.8027]]) {
    const back = toLngLat(frame, toLocal(frame, p));
    near(back[0], p[0], 1e-7, "lng"); near(back[1], p[1], 1e-7, "lat");
  }
});

test("toLocal matches scene.ts's local() formula", () => {
  const [x0, y0, x1, y1] = file.scenery.mercatorBox, width = file.scenery.widthMeters;
  // Copied from scene.ts (Hole-by-hole GPS view): kk, cmx, cmy, local.
  const kk = width / (x1 - x0), cmx = (x0 + x1) / 2, cmy = (y0 + y1) / 2;
  const local = ([lng, lat]: number[]): [number, number] => [
    (((lng * Math.PI) / 180) * 6378137 - cmx) * kk, (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 6378137 - cmy) * kk];
  const p = [-116.435811726, 33.800542585], a = local(p), b = toLocal(frame, p);
  near(b[0], a[0], 1e-9, "x"); near(b[1], a[1], 1e-9, "y");
});

test("screen -> ground -> screen round-trips at several zooms and turns", () => {
  for (const rot of [0, 0.7, Math.PI / 2, 2.4, -1.9]) for (const mpp of [0.02, 0.3, 1.7]) {
    const v: View = { cx: 12, cy: -40, rot, mpp, w: W, h: H, inset: NONE };
    for (const s of [[0, 0], [W, H], [101.5, 622.25], [W / 2, H / 2]] as XY[]) {
      const back = toScreen(v, toGround(v, s));
      near(back[0], s[0], 1e-6, "sx"); near(back[1], s[1], 1e-6, "sy");
    }
    const g: XY = [33, 71], back = toGround(v, toScreen(v, g));
    near(back[0], g[0], 1e-6); near(back[1], g[1], 1e-6);
  }
});

test("a north-up view puts east on the right and north on top", () => {
  const v: View = { cx: 0, cy: 0, rot: Math.PI / 2, mpp: 1, w: 100, h: 100, inset: NONE };
  assert.deepEqual(toScreen(v, [10, 0]).map(Math.round), [60, 50]);
  assert.deepEqual(toScreen(v, [0, 10]).map(Math.round), [50, 40]);
});

test("whole-hole fit: tee at the bottom, green at the top, everything on screen", () => {
  const v = fitHole(hole, W, H, NONE), tee = toScreen(v, hole.tee), end = toScreen(v, hole.end);
  assert.ok(tee[1] > end[1] + 200, `tee ${tee[1]} below green ${end[1]}`);
  near(tee[0], end[0], 1, "tee and green in one column");
  for (const p of [...shapes.line, ...shapes.green!]) { const s = toScreen(v, p); assert.ok(s[0] >= 0 && s[0] <= W && s[1] >= 0 && s[1] <= H, `on screen ${s}`); }
});

test("a fit with a 200 px bottom inset keeps the tee above the covered area", () => {
  const inset = { top: 90, bottom: 200 }, v = fitHole(hole, W, H, inset);
  for (const p of [...shapes.line, ...shapes.green!]) { const s = toScreen(v, p); assert.ok(s[1] >= inset.top && s[1] <= H - inset.bottom, `in band ${s[1]}`); }
  assert.ok(toScreen(v, hole.tee)[1] < H - 200);
});

test("zooming about a point keeps that ground point under the same pixel", () => {
  const v0 = zoomAbout(hole, fitHole(hole, W, H, NONE), 3, W / 2, H / 2);
  const s: XY = [150, 300], g = toGround(v0, s), v1 = zoomAbout(hole, v0, 1.4, s[0], s[1]);
  assert.ok(v1.mpp < v0.mpp);
  const back = toScreen(v1, g);
  near(back[0], s[0], 1e-6); near(back[1], s[1], 1e-6);
});

test("zoom stays between whole-hole and 12 m across the short side of the uncovered band", () => {
  for (const inset of [NONE, { top: 100, bottom: 250 }]) {
    const fit = fitHole(hole, W, H, inset), lim = zoomLimits(hole, W, H, inset);
    near(fit.mpp, lim.max, 1e-9);
    const out = zoomAbout(hole, fit, 0.1, 50, 50);
    near(out.mpp, lim.max, 1e-9, "can't zoom out past the whole hole");
    let v = fit;
    for (let i = 0; i < 40; i++) v = zoomAbout(hole, v, 2, 200, 300);
    const band = H - inset.top - inset.bottom;
    near(v.mpp * Math.min(W, band), MIN_ACROSS, 1e-6, "12 m across");
  }
});

test("pan is clamped to the hole's box, and any part of the box can reach the uncovered band", () => {
  for (const inset of [NONE, { top: 80, bottom: 220 }]) {
    let v = zoomAbout(hole, fitHole(hole, W, H, inset), 6, W / 2, H / 2);
    const { a0, a1, b0, b1 } = hole.box, band = bandOf(v);
    const along = (p: XY) => p[0] * Math.cos(hole.rot) + p[1] * Math.sin(hole.rot);
    const across = (p: XY) => p[0] * Math.sin(hole.rot) - p[1] * Math.cos(hole.rot);
    // Drag far down (map moves down = look further up the hole): the box's far end reaches the band's top, no further.
    for (let i = 0; i < 50; i++) v = pan(hole, v, 0, 200);
    near(along(toGround(v, [W / 2, band.top])), a1, 1e-6, "far end at band top");
    for (let i = 0; i < 50; i++) v = pan(hole, v, 0, -200);
    near(along(toGround(v, [W / 2, band.bottom])), a0, 1e-6, "near end at band bottom");
    for (let i = 0; i < 50; i++) v = pan(hole, v, 300, 0);
    near(across(toGround(v, [0, H / 2])), b0, 1e-6, "left edge");
    for (let i = 0; i < 50; i++) v = pan(hole, v, -300, 0);
    near(across(toGround(v, [W, H / 2])), b1, 1e-6, "right edge");
  }
});

test("a small pan inside the box moves the map with the finger", () => {
  const v0 = zoomAbout(hole, fitHole(hole, W, H, NONE), 4, W / 2, H / 2), g = toGround(v0, [200, 400]);
  const v1 = pan(hole, v0, 13, -21), s = toScreen(v1, g);
  near(s[0], 213, 1e-6); near(s[1], 379, 1e-6);
});

test("green fit shows the whole green plus the margin, inside the band", () => {
  for (const inset of [NONE, { top: 100, bottom: 240 }]) {
    const v = fitGreen(hole, W, H, inset, toLocal(frame, [-116.4362907, 33.8014294]));
    const ring = shapes.green!, band = bandOf(v), m = GREEN_MARGIN / v.mpp - 1e-6;
    for (const p of ring) {
      const s = toScreen(v, p);
      assert.ok(s[0] >= m && s[0] <= W - m && s[1] >= band.top + m && s[1] <= band.bottom - m, `green point ${s} with margin ${m}`);
    }
    assert.ok(v.mpp < fitHole(hole, W, H, inset).mpp / 3, "much closer than the whole hole");
  }
});

test("green fit uses the green holding the flag, else the hole's green", () => {
  const other: XY[] = [[500, 500], [520, 500], [520, 520], [500, 520], [500, 500]];
  const h2 = holeFrame(shapes.line, shapes.green, [shapes.green!, other]);
  const onOther = fitGreen(h2, W, H, NONE, [510, 510]), band = bandOf(onOther);
  const mid = toGround(onOther, [W / 2, (band.top + band.bottom) / 2]);
  // That green is outside the hole's box, so the view is held at the box edge but zoomed to the small green.
  assert.ok(onOther.mpp < 0.2);
  const plain = fitGreen(h2, W, H, NONE, null), ref = fitGreen(hole, W, H, NONE, null);
  near(plain.cx, ref.cx, 1e-9); near(plain.cy, ref.cy, 1e-9);
  assert.ok(Number.isFinite(mid[0]));
});

test("pin home is the bottom middle, 28 px above the covered bottom", () => {
  assert.deepEqual(pinHome(W, H, NONE), [W / 2, H - PIN_HOME_UP]);
  assert.deepEqual(pinHome(W, H, { top: 50, bottom: 200 }), [W / 2, H - 200 - PIN_HOME_UP]);
  assert.equal(PIN_HOME_UP, 28);
});

test("a dragged pin's tip sits 56 px above the finger", () => {
  assert.equal(PIN_LIFT, 56);
  assert.deepEqual(dragTip([100, 300]), [100, 244]);
});

test("flag tap: starts and ends within 22 px and moves less than 8 px", () => {
  const flag: XY = [200, 200];
  assert.equal(FLAG_TAP_RADIUS, 22); assert.equal(FLAG_TAP_MOVE, 8);
  assert.equal(isFlagTap([210, 210], [212, 212], 3, flag), true);
  assert.equal(isFlagTap([230, 200], [230, 200], 0, flag), false, "too far");
  assert.equal(isFlagTap([200, 200], [207, 200], 8, flag), false, "moved 8 px");
  assert.equal(isFlagTap([215, 200], [223, 200], 7.9, flag), false, "ended outside");
  assert.equal(isFlagTap([200, 200], [200, 200], 0, null), false, "no flag");
});

test("clampView keeps a view inside the limits after the screen size changes", () => {
  const v = clampView(hole, { ...fitHole(hole, W, H, NONE), w: 800, h: 300 }), lim = zoomLimits(hole, 800, 300, NONE);
  assert.ok(v.mpp <= lim.max + 1e-12 && v.mpp >= lim.min - 1e-12);
});

test("inside() finds points in a ring", () => {
  const sq: XY[] = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
  assert.equal(inside([5, 5], sq), true); assert.equal(inside([15, 5], sq), false);
});

test("holeShapes returns null for a hole that isn't in the file", () => {
  assert.equal(holeShapes({ features: [] }, 1, frame), null);
});

test("a pin inside the uncovered band is reachable: no chip", () => {
  const v = { w: W, h: H, inset: { top: 90, bottom: 260 } };
  assert.equal(pinReachable(v, [200, 300]), true);
  assert.equal(pinChip(v, [200, 300]), null);
  assert.equal(pinChip(v, [0, 90]), null, "on the band's corner");
});

test("a pin under the panel, above the top bar or off the side gets a chip at the band's nearest edge", () => {
  const v = { w: W, h: H, inset: { top: 90, bottom: 260 } }, band = bandOf(v);
  const under = pinChip(v, [200, 600])!; // under the bottom panel
  assert.deepEqual([under.x, under.y], [200, band.bottom - CHIP_GAP - CHIP_H / 2]);
  assert.deepEqual(under.toward, [0, 1]);
  const above = pinChip(v, [5, 20])!; // under the top bar, near the left edge
  assert.deepEqual([above.x, above.y], [CHIP_GAP + CHIP_W / 2, band.top + CHIP_GAP + CHIP_H / 2]);
  const side = pinChip(v, [W + 40, 300])!; // off the right edge
  assert.deepEqual([side.x, side.y], [W - CHIP_GAP - CHIP_W / 2, 300]);
  assert.deepEqual(side.toward, [1, 0]);
  // The chip never sits under the bars.
  for (const c of [under, above, side]) assert.ok(c.y - CHIP_H / 2 >= band.top && c.y + CHIP_H / 2 <= band.bottom);
});

test("tapping the chip centers the pin in the band (same zoom), and then it is reachable", () => {
  const inset = { top: 90, bottom: 260 }, start = fitGreen(hole, W, H, inset, null), band = bandOf(start);
  // A pin placed on the hole, well down the fairway: from the green view it is below the band (under the panel).
  const g: XY = [hole.tee[0] + (hole.end[0] - hole.tee[0]) * 0.5, hole.tee[1] + (hole.end[1] - hole.tee[1]) * 0.5];
  assert.ok(pinChip(start, toScreen(start, g)), "out of reach first");
  const v = centerInBand(hole, start, g), s = toScreen(v, g);
  assert.equal(v.mpp, start.mpp);
  assert.ok(pinReachable(v, s));
  near(s[0], W / 2, 1, "x"); near(s[1], band.mid, 1, "y");
});
