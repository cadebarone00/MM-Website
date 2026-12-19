import { test } from "node:test";
import assert from "node:assert/strict";
import { createHeightAt, type TerrainTile } from "./terrain";

/** A 4 x 3 tile near the equator-free test origin. Row 0 is the north edge. Stored value = meters / step. */
function tile(values: number[][], fadeM = 0): TerrainTile {
  const rows = values.length, cols = values[0].length, raw = new Uint16Array(values.flat());
  return { west: 0, south: 0, east: cols * 0.00001, north: rows * 0.00001, cols, rows, step: 0.01, fadeM, data: Buffer.from(raw.buffer).toString("base64") };
}
const METERS = Math.PI * 6371008.8 / 180;
/** Kit meters (x east, z south) for a lng/lat, with the kit origin at [0, 0]. */
const at = (lng: number, lat: number) => ({ x: lng * METERS, z: -lat * METERS });

test("a height is read at the middle of its own cell, north row first", () => {
  const h = createHeightAt(tile([[100, 200, 300, 400], [500, 600, 700, 800], [900, 1000, 1100, 1200]]), [0, 0]);
  const nw = at(0.000005, 0.000025), se = at(0.000035, 0.000005);
  assert.ok(Math.abs(h(nw.x, nw.z) - 1) < 1e-6);
  assert.ok(Math.abs(h(se.x, se.z) - 12) < 1e-6);
});

test("between cell middles the height is blended, east-west and north-south", () => {
  const h = createHeightAt(tile([[100, 200, 300, 400], [500, 600, 700, 800], [900, 1000, 1100, 1200]]), [0, 0]);
  const p = at(0.00001, 0.00002); // corner shared by the four north-west cells: 1, 2, 5, 6
  assert.ok(Math.abs(h(p.x, p.z) - 3.5) < 1e-6);
});

test("outside the tile the ground is 0, so the flat course around it is untouched", () => {
  const h = createHeightAt(tile([[500, 500], [500, 500]]), [0, 0]);
  for (const [lng, lat] of [[-0.00001, 0.00001], [0.00003, 0.00001], [0.00001, -0.00001], [0.00001, 0.00003]]) { const p = at(lng, lat); assert.equal(h(p.x, p.z), 0); }
});

test("near the tile edge the ground eases down to 0 over the fade distance, and is full height inside it", () => {
  const values = Array.from({ length: 40 }, () => Array.from({ length: 40 }, () => 500));
  const t = tile(values, 10), h = createHeightAt(t, [0, 0]);
  const middle = at(0.0002, 0.0002), edge = at(0.0000001, 0.0002), partway = at(0.00004, 0.0002); // about 22 m, 0 m and 4.4 m in from the west edge
  assert.ok(Math.abs(h(middle.x, middle.z) - 5) < 1e-6);
  assert.ok(h(edge.x, edge.z) < 0.01);
  const part = h(partway.x, partway.z); assert.ok(part > 0.5 && part < 4.5, `partway was ${part}`);
});

test("the kit origin shifts where the tile sits", () => {
  const h = createHeightAt(tile([[100, 200], [300, 400]]), [0.00001, 0.00001]); // origin at the tile's center
  assert.ok(Math.abs(h(0, 0) - 2.5) < 1e-6);
});

test("a broken tile is refused", () => {
  assert.throws(() => createHeightAt({ ...tile([[1, 2], [3, 4]]), cols: 3 }, [0, 0]), /terrain/i);
});

test("with a focus area, ground outside it is 0 and the lowest ground inside it sits just above 0", () => {
  // 60 x 60 cells of 10 m ground with one 14 m hill; the focus is the middle third.
  const values = Array.from({ length: 60 }, (_, r) => Array.from({ length: 60 }, (_, c) => (r > 25 && r < 35 && c > 25 && c < 35 ? 1400 : 1000)));
  const t = tile(values, 5), middle = at(0.0003, 0.0003), near = at(0.00022, 0.0003), outside = at(0.0001, 0.0003);
  const focus = { minX: at(0.0002, 0).x, maxX: at(0.0004, 0).x, minZ: at(0, 0.0004).z, maxZ: at(0, 0.0002).z };
  const h = createHeightAt(t, [0, 0], focus);
  assert.equal(h(outside.x, outside.z), 0);
  assert.ok(Math.abs(h(middle.x, middle.z) - 4.5) < 1e-6, `hill top was ${h(middle.x, middle.z)}`);   // 4 m hill + 0.5 m clearance
  assert.ok(h(near.x, near.z) > 0 && h(near.x, near.z) < 0.5);                                         // easing in from the focus edge
});

test("a focus area that misses the tile gives flat ground", () => {
  const h = createHeightAt(tile([[500, 500], [500, 500]]), [0, 0], { minX: 5000, maxX: 5100, minZ: 5000, maxZ: 5100 });
  assert.equal(h(5050, 5050), 0);
});

// Real data: guards the line-up between the mapping and the survey. If the tile were stretched or shifted, greens
// would stop being smooth pads.
import { readFileSync } from "node:fs";
import fixture from "../dev/peteDyeCourseView.json";
import type { CourseView } from "../platform/golfGps/courseMap/courseView";
import { buildKitModel, inPolygon, boundsOf } from "./model";
import { holeFocus } from "./terrain";

const COURSE = "8d216375-78d5-4c7a-aaa2-a70a947c7834";
function courseTile(): TerrainTile {
  const meta = JSON.parse(readFileSync(`public/course-terrain/${COURSE}.json`, "utf8")), raw = readFileSync(`public/course-terrain/${COURSE}.bin`);
  return { ...meta, heights: new Uint16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2) };
}

test("on every hole the mapped green lands on a smooth pad, and hole 1's sits above the ground around it", () => {
  const view = fixture as unknown as CourseView, model = buildKitModel(view), t = courseTile();
  for (const hole of view.holes) {
    const focus = holeFocus(model, view, hole.number)!; assert.ok(focus, `hole ${hole.number} has no focus`);
    const h = createHeightAt(t, model.origin, focus);
    const green = model.polygons.find(p => p.feature.kind === "green" && p.feature.holes.includes(hole.number))!;
    const b = boundsOf(green.rings[0]), on: number[] = [], around: number[] = [];
    for (let x = b.minX - 8; x <= b.maxX + 8; x += 1) for (let z = b.minZ - 8; z <= b.maxZ + 8; z += 1) {
      if (inPolygon({ x, z }, green.rings)) on.push(h(x, z));
      else if (Math.min(...green.rings[0].map(p => Math.hypot(p.x - x, p.z - z))) > 3) around.push(h(x, z));
    }
    const mean = (v: number[]) => v.reduce((a, c) => a + c, 0) / v.length, rise = Math.max(...on) - Math.min(...on);
    assert.ok(on.length > 150, `hole ${hole.number}: only ${on.length} readings on the green`);
    assert.ok(Math.min(...on) > 0.3, `hole ${hole.number}: green dips to ${Math.min(...on).toFixed(2)} m (inside the eased edge?)`);
    assert.ok(rise < 1.6, `hole ${hole.number}: green rises ${rise.toFixed(2)} m across`);
    if (hole.number === 1) { assert.ok(rise < 0.6); assert.ok(mean(on) - mean(around) > 0.15, `hole 1 green is ${(mean(on) - mean(around)).toFixed(2)} m above its surroundings`); }
  }
});
