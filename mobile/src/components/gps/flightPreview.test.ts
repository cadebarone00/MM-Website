import assert from "node:assert/strict";
import test from "node:test";
import { previewGuides, previewPoints } from "./flightPreview.ts";

const SIZE = { width: 260, height: 170 };
const top = (apex: number) => Math.min(...previewPoints(apex, 0, SIZE).map((p) => p.y));

test("the path starts at the bottom center, near the viewer, and shrinks toward the vanishing point", () => {
  const points = previewPoints(90, 0, SIZE);
  const first = points[0], last = points[points.length - 1];
  assert.ok(Math.abs(first.x - SIZE.width / 2) < 0.001);
  assert.ok(first.y > SIZE.height * 0.85, `start y ${first.y}`);
  const { horizon } = previewGuides(SIZE);
  assert.ok(Math.abs(last.x - SIZE.width / 2) < 0.001);
  assert.ok(last.y > horizon && last.y - horizon < 3, `lands at ${last.y}, horizon ${horizon}`);
  assert.ok(last.depth > first.depth);
  for (let i = 1; i < points.length; i++) assert.ok(points[i].depth > points[i - 1].depth);
});

test("a higher apex rises higher on screen", () => {
  assert.ok(top(150) < top(95));
  assert.ok(top(95) < top(40));
  assert.ok(top(40) < top(5));
});

test("a negative curve bows left on screen, a positive one right, zero stays centered", () => {
  const left = previewPoints(90, -1, SIZE), right = previewPoints(90, 1, SIZE), straight = previewPoints(90, 0, SIZE);
  const mid = SIZE.width / 2;
  assert.ok(left.slice(1, -1).every((p) => p.x < mid));
  assert.ok(right.slice(1, -1).every((p) => p.x > mid));
  assert.ok(straight.every((p) => Math.abs(p.x - mid) < 0.001));
  // Clearly visible, not a pixel or two.
  assert.ok(Math.min(...left.map((p) => p.x)) < mid - SIZE.width * 0.2);
});

test("every point stays inside the box for every height and shape", () => {
  for (const size of [SIZE, { width: 200, height: 200 }, { width: 330, height: 150 }]) {
    for (let apex = 5; apex <= 150; apex += 5) {
      for (let curve = -1; curve <= 1.0001; curve += 0.1) {
        for (const p of previewPoints(apex, curve, size)) {
          assert.ok(p.x >= 0 && p.x <= size.width && p.y >= 0 && p.y <= size.height, `${size.width}x${size.height} apex ${apex} curve ${curve}: ${p.x},${p.y}`);
        }
      }
    }
  }
});

test("the ground guides: depth lines below the horizon, getting closer together far away", () => {
  const { horizon, vanishX, depthLines } = previewGuides(SIZE);
  assert.equal(vanishX, SIZE.width / 2);
  assert.ok(horizon > 0 && horizon < SIZE.height);
  assert.ok(depthLines.every((y) => y > horizon && y <= SIZE.height));
  for (let i = 1; i < depthLines.length; i++) assert.ok(depthLines[i] < depthLines[i - 1]);
});
