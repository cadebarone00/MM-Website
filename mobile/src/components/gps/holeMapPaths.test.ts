import assert from "node:assert/strict";
import test from "node:test";
import type { CourseMapFeature, Position } from "@/lib/platform/golfGps/courseMap/features";
import type { MapFrame } from "@/lib/platform/golfGps/shots/mapFrame";
import { DRAW_ORDER, featurePath, magnifierCenter } from "./holeMapPaths.ts";

/** A frame that puts lng on x and lat on y, times 10, so expected paths are easy to read. */
const FRAME: MapFrame = {
  width: 100,
  height: 100,
  toScreen: (p) => ({ x: p.lng * 10, y: p.lat * 10 }),
  toPoint: (x, y) => ({ lat: y / 10, lng: x / 10 }),
};

const ring = (corners: Position[]): Position[] => [...corners, corners[0]];
const feature = (kind: CourseMapFeature["kind"], geometry: CourseMapFeature["geometry"]): CourseMapFeature =>
  ({ id: `test:${kind}`, kind, source: "balata", geometry, holes: [1] });

test("a square polygon gives one closed path, one decimal", () => {
  const square = feature("green", { type: "Polygon", coordinates: [ring([[0, 0], [1, 0], [1, 1], [0.123, 1]])] });
  assert.equal(featurePath(square, FRAME), "M 0 0 L 10 0 L 10 10 L 1.2 10 Z");
});

test("a polygon with a hole gives two closed rings", () => {
  const withHole = feature("fairway", {
    type: "Polygon",
    coordinates: [ring([[0, 0], [4, 0], [4, 4], [0, 4]]), ring([[1, 1], [2, 1], [2, 2]])],
  });
  assert.equal(featurePath(withHole, FRAME), "M 0 0 L 40 0 L 40 40 L 0 40 Z M 10 10 L 20 10 L 20 20 Z");
});

test("a multipolygon draws every part", () => {
  const two = feature("bunker", {
    type: "MultiPolygon",
    coordinates: [[ring([[0, 0], [1, 0], [1, 1]])], [[...ring([[5, 5], [6, 5], [6, 6]])]]],
  });
  assert.equal(featurePath(two, FRAME), "M 0 0 L 10 0 L 10 10 Z M 50 50 L 60 50 L 60 60 Z");
});

test("a hole_line gives an open path with no Z", () => {
  const line = feature("hole_line", { type: "LineString", coordinates: [[0, 0], [0, 5], [1, 10]] });
  const path = featurePath(line, FRAME);
  assert.equal(path, "M 0 0 L 0 50 L 10 100");
  assert.ok(!path.includes("Z"));
});

test("a point shape has nothing to outline", () => {
  assert.equal(featurePath(feature("tree", { type: "Point", coordinates: [1, 1] }), FRAME), "");
});

test("DRAW_ORDER paints the green and bunkers on top of the fairway", () => {
  assert.deepEqual(DRAW_ORDER, ["course_boundary", "out_of_bounds", "trees", "bushes", "fairway", "water", "penalty_area", "bunker", "green", "tee"]);
  assert.ok(DRAW_ORDER.indexOf("green") > DRAW_ORDER.indexOf("fairway"));
  assert.ok(DRAW_ORDER.indexOf("bunker") > DRAW_ORDER.indexOf("fairway"));
});

// Magnifier: 64pt circle (radius 32), 72pt from the finger.
const BOX = { width: 390, height: 600 };
const insideMap = (c: { x: number; y: number }, box: { width: number; height: number }) => {
  assert.ok(c.x >= 32 && c.x <= box.width - 32, `x ${c.x} leaves the map`);
  assert.ok(c.y >= 32 && c.y <= box.height - 32, `y ${c.y} leaves the map`);
};

test("magnifier sits 72pt above a finger in the middle of the map", () => {
  assert.deepEqual(magnifierCenter({ x: 200, y: 300 }, BOX), { x: 200, y: 228 });
});

test("magnifier goes below a finger near the top", () => {
  assert.deepEqual(magnifierCenter({ x: 200, y: 50 }, BOX), { x: 200, y: 122 });
});

test("on a short map the magnifier is clamped inside", () => {
  const short = { width: 390, height: 150 };
  for (const y of [0, 40, 100, 150]) insideMap(magnifierCenter({ x: 200, y }, short), short);
});

test("near the left and right edges the magnifier is clamped inside", () => {
  assert.equal(magnifierCenter({ x: 0, y: 300 }, BOX).x, 32);
  assert.equal(magnifierCenter({ x: 390, y: 300 }, BOX).x, 358);
  insideMap(magnifierCenter({ x: 5, y: 10 }, BOX), BOX);
});
