import { test } from "node:test";
import assert from "node:assert/strict";
import { labelTops, lengthOf, pointAt, stepPath, stepPoints, type Pt } from "./predictChart.ts";

test("a step line stays flat, then jumps straight to the new price", () => {
  const pts: Pt[] = [[0, 50], [10, 50], [20, 30], [30, 30]];
  assert.deepEqual(stepPoints(pts), [[0, 50], [10, 50], [20, 50], [20, 30], [30, 30]]);
  assert.equal(stepPath(pts), "M0 50 L10 50 L20 50 L20 30 L30 30");
});

test("step line: one point or none, no crash", () => {
  assert.equal(stepPath([]), "");
  assert.equal(stepPath([[5, 5]]), "M5 5");
});

test("a finger picks the nearest point, kept on the chart", () => {
  assert.equal(pointAt(0, 10, 60), 0);
  assert.equal(pointAt(14, 10, 60), 1);
  assert.equal(pointAt(16, 10, 60), 2);
  assert.equal(pointAt(-30, 10, 60), 0);
  assert.equal(pointAt(9999, 10, 60), 59); // past the line's end (over the labels): today's point
  assert.equal(pointAt(5, 0, 1), 0);
});

test("line length adds up its pieces", () => {
  assert.equal(lengthOf([[0, 0], [3, 4], [6, 8]]), 10);
});

test("labels sit on their line's end when there's room", () => {
  assert.deepEqual(labelTops([40, 160], 50, 220), [15, 135]);
});

test("two labels close together are pushed apart, not stacked", () => {
  const [a, b] = labelTops([100, 110], 50, 220);
  assert.ok(Math.abs(a - b) >= 50);
});

test("labels stay inside the chart at the top and bottom", () => {
  const tops = labelTops([0, 215, 218], 50, 220);
  for (const t of tops) assert.ok(t >= 0 && t <= 170, `top ${t}`);
  const sorted = [...tops].sort((x, y) => x - y);
  assert.ok(sorted[1] - sorted[0] >= 50 && sorted[2] - sorted[1] >= 50);
});
