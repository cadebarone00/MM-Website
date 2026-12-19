import { test } from "node:test";
import assert from "node:assert/strict";
import { pinSpot, greenPins } from "./pins";
import { buildKitModel, inPolygon, type XY } from "./model";
import fixture from "../dev/peteDyeCourseView.json";
import type { CourseView } from "../platform/golfGps/courseMap/courseView";

const ring = (points: [number, number][]): XY[] => [...points, points[0]].map(([x, z]) => ({ x, z }));

test("on a simple green the pin stands in the middle", () => {
  const spot = pinSpot([ring([[0, 0], [20, 0], [20, 30], [0, 30]])])!;
  assert.ok(Math.abs(spot.x - 10) < 1e-6 && Math.abs(spot.z - 15) < 1e-6);
});

test("the middle is by area, not pulled toward the side with more outline points", () => {
  const spot = pinSpot([ring([[0, 0], [5, 0], [10, 0], [15, 0], [20, 0], [20, 30], [0, 30]])])!;
  assert.ok(Math.abs(spot.z - 15) < 1e-6);
});

test("on a bent green whose middle falls off the putting surface, the pin moves to the widest part of the green", () => {
  // An L: a 40 x 10 arm and a 10 x 40 arm. Its area middle lands in the empty corner.
  const green = [ring([[0, 0], [40, 0], [40, 10], [10, 10], [10, 40], [0, 40]])];
  const spot = pinSpot(green)!;
  assert.ok(inPolygon(spot, green));
  const edge = Math.min(spot.x, spot.z, 40 - spot.x, 40 - spot.z, Math.max(Math.abs(spot.x - 10) * (spot.z > 10 ? 1 : 99), Math.abs(spot.z - 10) * (spot.x > 10 ? 1 : 99)));
  assert.ok(edge >= 3, `pin is only ${edge.toFixed(1)} m from the edge`);
});

test("a shape that is not a real outline gets no pin", () => {
  assert.equal(pinSpot([[{ x: 0, z: 0 }, { x: 1, z: 1 }]]), null);
  assert.equal(pinSpot([]), null);
});

test("every Pete Dye green gets exactly one pin, standing on its own green", () => {
  const model = buildKitModel(fixture as unknown as CourseView), pins = greenPins(model);
  const greens = model.polygons.filter(p => p.feature.kind === "green");
  assert.equal(greens.length, 18);
  assert.equal(pins.length, 18);
  for (const pin of pins) assert.equal(greens.filter(g => inPolygon(pin, g.rings)).length, 1);
});
