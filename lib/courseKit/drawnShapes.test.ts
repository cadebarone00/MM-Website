import { test } from "node:test";
import assert from "node:assert/strict";
import type { CourseView } from "../platform/golfGps/courseMap/courseView";
import { resample, SHAPE_COLORS, SHAPE_LEGEND, shapeLines } from "./drawnShapes";

const ring = [[0, 0], [0, 1], [1, 1], [0, 0]];
const feat = (id: string, kind: string, geometry: unknown) => ({ id, kind, geometry, holes: [] });
const boundary = feat("b1", "course_boundary", { type: "Polygon", coordinates: [ring, [[0.2, 0.2], [0.2, 0.4], [0.4, 0.4], [0.2, 0.2]]] });
const view = { holes: [
  { number: 1, features: [boundary, feat("g1", "green", { type: "Polygon", coordinates: [ring] }), feat("t1", "tree", { type: "Point", coordinates: [0, 0] }), feat("c1", "cart_path", { type: "LineString", coordinates: [[0, 0], [1, 1]] }), feat("h1", "hole_line", { type: "LineString", coordinates: [[0, 0], [1, 1]] })] },
  { number: 2, features: [boundary] },
  { number: 3, features: [] },
] } as unknown as CourseView;

test("one entry per ring and line, each feature once, other kinds skipped", () => {
  const lines = shapeLines(view);
  assert.deepEqual(lines.map((l) => [l.kind, l.id, l.closed]), [["course_boundary", "b1", true], ["course_boundary", "b1", true], ["green", "g1", true], ["hole_line", "h1", false]]);
});

test("a multipolygon gives one entry per ring of each polygon", () => {
  const v = { holes: [{ number: 1, features: [feat("w", "water", { type: "MultiPolygon", coordinates: [[ring], [ring, ring]] })] }] } as unknown as CourseView;
  assert.equal(shapeLines(v).length, 3);
});

test("a hole with no shapes adds nothing", () => {
  assert.deepEqual(shapeLines({ holes: [{ number: 1, features: [] }] } as unknown as CourseView), []);
});

test("every kind has a color and a legend row", () => {
  assert.equal(SHAPE_LEGEND.length, 9);
  for (const row of SHAPE_LEGEND) assert.equal(SHAPE_COLORS[row.kind], row.color);
  assert.equal(SHAPE_COLORS.fairway, "#7ed957");
});

test("resample keeps the corners and leaves no gap above the step", () => {
  const out = resample([[0, 0], [10, 0], [10, 3]], 4, false);
  assert.deepEqual(out[0], [0, 0]); assert.deepEqual(out[out.length - 1], [10, 3]);
  assert.ok(out.some((p) => p[0] === 10 && p[1] === 0));
  for (let i = 1; i < out.length; i++) assert.ok(Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]) <= 4 + 1e-9);
  const closed = resample([[0, 0], [9, 0], [9, 9]], 4, true);
  const wrap = Math.hypot(closed[0][0] - closed[closed.length - 1][0], closed[0][1] - closed[closed.length - 1][1]);
  assert.ok(wrap <= 4 + 1e-9);
});
