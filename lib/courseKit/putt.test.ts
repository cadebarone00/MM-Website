import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { solvePutt, GREEN_DRAG, HOLING_OVERRUN_M } from "./putt";
import type { XY } from "./model";
import { buildKitModel, inPolygon, boundsOf } from "./model";
import { createHeightAt, holeFocus, type TerrainTile } from "./terrain";
import { pinSpot } from "./pins";
import fixture from "../dev/peteDyeCourseView.json";
import type { CourseView } from "../platform/golfGps/courseMap/courseView";

const flat = () => 0, cup: XY = { x: 6, z: 0 }, start: XY = { x: 0, z: 0 };
const end = (path: { x: number; z: number }[]) => path[path.length - 1];
const speedOf = (v: XY) => Math.hypot(v.x, v.z);
/** Furthest the path strays from the straight line between its two ends. */
function bow(path: XY[]) {
  const a = path[0], b = end(path), dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
  return Math.max(...path.map(p => Math.abs((p.x - a.x) * dz - (p.z - a.z) * dx) / length));
}

test("on a flat green the ball rolls straight at the cup with just enough pace to finish a little past it", () => {
  const putt = solvePutt(flat, start, cup);
  assert.ok(bow(putt.path) < .01, `strayed ${bow(putt.path)} m`);
  assert.ok(Math.hypot(end(putt.path).x - cup.x, end(putt.path).z - cup.z) < 1e-6);
  const expected = Math.sqrt(2 * GREEN_DRAG * (6 + HOLING_OVERRUN_M));
  assert.ok(Math.abs(speedOf(putt.velocity) - expected) / expected < .05, `pace ${speedOf(putt.velocity)} vs ${expected}`);
});

test("time moves forward along the path and the ball is still rolling when it reaches the cup", () => {
  const putt = solvePutt(flat, start, cup);
  for (let i = 1; i < putt.path.length; i++) assert.ok(putt.path[i].t > putt.path[i - 1].t);
  assert.ok(putt.arrivalSpeed > .2 && putt.arrivalSpeed < 1.3, `arrived at ${putt.arrivalSpeed} m/s`);
  assert.ok(putt.duration > 3 && putt.duration < 12);
});

test("across a slope the ball is aimed uphill of the cup and curves down into it", () => {
  const tilted = (_x: number, z: number) => .03 * z;   // ground rises toward +z, so the ball falls toward -z
  const putt = solvePutt(tilted, start, cup);
  assert.ok(putt.velocity.z > 0, "should start out uphill");
  assert.ok(bow(putt.path) > .1, `only bowed ${bow(putt.path)} m`);
  assert.ok(Math.max(...putt.path.map(p => p.z)) > .1);
  assert.ok(Math.hypot(end(putt.path).x - cup.x, end(putt.path).z - cup.z) < 1e-6);
});

test("an uphill putt is hit harder than a flat one, and a downhill putt softer", () => {
  const rising = (x: number) => .03 * x;
  const level = speedOf(solvePutt(flat, start, cup).velocity), up = speedOf(solvePutt(rising, start, cup).velocity), down = speedOf(solvePutt(rising, cup, start).velocity);
  assert.ok(up > level * 1.1, `uphill ${up} vs flat ${level}`);
  assert.ok(down < level * .9, `downhill ${down} vs flat ${level}`);
});

test("the same putt is the same every time", () => {
  const tilted = (x: number, z: number) => .02 * z + .01 * x;
  assert.deepEqual(solvePutt(tilted, start, cup), solvePutt(tilted, start, cup));
});

test("a ball already at the cup simply drops", () => {
  const putt = solvePutt(flat, { x: 6.01, z: 0 }, cup);
  assert.ok(putt.path.length >= 2 && putt.duration < 1);
});

// Real greens: every putt holes, and the most tilted green breaks more than the flattest.
const COURSE = "8d216375-78d5-4c7a-aaa2-a70a947c7834";
function realGreen(hole: number) {
  const meta = JSON.parse(readFileSync(`public/course-terrain/${COURSE}.json`, "utf8")), raw = readFileSync(`public/course-terrain/${COURSE}.bin`);
  const tile: TerrainTile = { ...meta, heights: new Uint16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2) };
  const view = fixture as unknown as CourseView, model = buildKitModel(view), surface = createHeightAt(tile, model.origin, holeFocus(model, view, hole)!);
  const green = model.polygons.find(p => p.feature.kind === "green" && p.feature.holes.includes(hole))!, b = boundsOf(green.rings[0]), pin = pinSpot(green.rings)!;
  const starts: XY[] = [];
  for (let x = b.minX + 2; x < b.maxX; x += 4) for (let z = b.minZ + 2; z < b.maxZ; z += 4) if (inPolygon({ x, z }, green.rings) && Math.hypot(x - pin.x, z - pin.z) > 3) starts.push({ x, z });
  return { surface, pin, starts };
}

test("from all over the real greens on holes 1 and 6 the ball rolls into the cup in a sensible time", () => {
  let breakOn1 = 0, breakOn6 = 0;
  for (const hole of [1, 6]) {
    const { surface, pin, starts } = realGreen(hole);
    assert.ok(starts.length >= 8, `hole ${hole}: only ${starts.length} test spots`);
    for (const from of starts) {
      const putt = solvePutt(surface, from, pin), last = end(putt.path);
      assert.ok(Math.hypot(last.x - pin.x, last.z - pin.z) < 1e-6, `hole ${hole}: finished off the cup`);
      assert.ok(putt.duration > .5 && putt.duration < 30, `hole ${hole}: took ${putt.duration.toFixed(1)} s`);
      assert.ok(putt.path.every(p => Number.isFinite(p.x) && Number.isFinite(p.z)));
      const per = bow(putt.path) / Math.hypot(pin.x - from.x, pin.z - from.z);
      if (hole === 1) breakOn1 = Math.max(breakOn1, per); else breakOn6 = Math.max(breakOn6, per);
    }
  }
  assert.ok(breakOn6 > breakOn1, `hole 6 broke ${breakOn6.toFixed(3)} per meter, hole 1 ${breakOn1.toFixed(3)}`);
});
