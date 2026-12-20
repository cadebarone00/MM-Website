import assert from "node:assert/strict";
import test from "node:test";
import { toPosition, type CourseMapFeature } from "../courseMap/features";
import { distanceMeters, offsetByYards } from "../distance";
import { greenFramePoints, holeFramePoints, mapFrame } from "./mapFrame";
import { HOLE, PIN, TEE, at, rect } from "./fixtures";

const SIZE = { width: 390, height: 700 };
const PADDING = 24;
const near = (actual: number, expected: number, within: number, label = "") =>
  assert.ok(Math.abs(actual - expected) <= within, `${label} ${actual} is not within ${within} of ${expected}`);

const insideBox = (point: { x: number; y: number }, size = SIZE, padding = PADDING) => {
  const slack = 1e-6;
  assert.ok(point.x >= padding - slack && point.x <= size.width - padding + slack, `x ${point.x} outside the padded box`);
  assert.ok(point.y >= padding - slack && point.y <= size.height - padding + slack, `y ${point.y} outside the padded box`);
};

const POINTS = holeFramePoints(HOLE, TEE, PIN);

test("from lands at the bottom center and to straight above it", () => {
  const frame = mapFrame(POINTS, TEE, PIN, SIZE, PADDING);
  assert.equal(frame.width, SIZE.width);
  assert.equal(frame.height, SIZE.height);
  const from = frame.toScreen(TEE), to = frame.toScreen(PIN);
  near(from.x, SIZE.width / 2, 0.5, "from x");
  near(from.y, SIZE.height - PADDING, 0.5, "from y");
  near(to.x, from.x, 0.5, "to x");
  assert.ok(to.y < from.y);
});

test("every input point is inside the padded box", () => {
  const frame = mapFrame(POINTS, TEE, PIN, SIZE, PADDING);
  for (const point of POINTS) insideBox(frame.toScreen(point));
  // A wide box: the hole is limited by height instead.
  const wide = mapFrame(POINTS, TEE, PIN, { width: 900, height: 300 }, 10);
  for (const point of POINTS) insideBox(wide.toScreen(point), { width: 900, height: 300 }, 10);
});

test("the scale is the same both ways", () => {
  const frame = mapFrame(POINTS, TEE, PIN, SIZE, PADDING);
  const a = frame.toScreen(at(200, 0)), b = frame.toScreen(at(300, 0)), c = frame.toScreen(at(200, 30));
  const along = Math.hypot(b.x - a.x, b.y - a.y) / 100, across = Math.hypot(c.x - a.x, c.y - a.y) / 30;
  near(along / across, 1, 0.001, "ratio");
});

test("toPoint undoes toScreen", () => {
  const frame = mapFrame(POINTS, TEE, PIN, SIZE, PADDING);
  for (const point of [TEE, PIN, at(250, 15), at(-30, 80), at(400, -60)]) {
    const screen = frame.toScreen(point);
    assert.ok(distanceMeters(frame.toPoint(screen.x, screen.y), point) < 0.5);
  }
});

test("a hole running east to west is rotated upright", () => {
  const tee = { lat: 33.8, lng: -116.4 };
  const pin = offsetByYards(tee, 0, -400);
  const side = offsetByYards(tee, 30, -200); // 30 yards north of the middle of the hole = right of the line facing west
  const frame = mapFrame([tee, pin, side], tee, pin, SIZE, PADDING);
  const from = frame.toScreen(tee), to = frame.toScreen(pin), right = frame.toScreen(side);
  near(to.x, from.x, 0.5, "to x");
  assert.ok(to.y < from.y);
  assert.ok(right.x > from.x, "north should be on the right when playing west");
  for (const p of [tee, pin, side]) insideBox(frame.toScreen(p));
});

test("a zero-length from/to does not throw and does not rotate", () => {
  const frame = mapFrame([TEE, at(100, 0), at(0, 50)], TEE, TEE, SIZE, PADDING);
  const from = frame.toScreen(TEE), north = frame.toScreen(at(100, 0)), east = frame.toScreen(at(0, 50));
  near(north.x, from.x, 0.5, "north x");
  assert.ok(north.y < from.y);
  assert.ok(east.x > from.x);
  near(east.y, from.y, 0.5, "east y");
});

test("a single point does not throw and round-trips", () => {
  const frame = mapFrame([TEE], TEE, TEE, SIZE, PADDING);
  const screen = frame.toScreen(TEE);
  assert.ok(Number.isFinite(screen.x) && Number.isFinite(screen.y));
  assert.ok(distanceMeters(frame.toPoint(screen.x, screen.y), TEE) < 0.5);
});

test("holeFramePoints: tee, pin, hole line, fairway and the pin's green", () => {
  const line: CourseMapFeature = { id: "line", kind: "hole_line", source: "balata", holes: [1], geometry: { type: "LineString", coordinates: [at(0, 0), at(200, -40), at(350, 0)].map(toPosition) } };
  const otherGreen = rect("green", 600, 620, -10, 10, "other");
  const points = holeFramePoints([...HOLE, line, otherGreen], TEE, PIN);
  const has = (p: { lat: number; lng: number }) => points.some((q) => distanceMeters(p, q) < 0.01);
  assert.ok(has(TEE) && has(PIN));
  assert.ok(has(at(200, -40)), "hole line point");
  assert.ok(has(at(150, -20)) && has(at(300, 20)), "fairway corners");
  assert.ok(has(at(340, -10)) && has(at(360, 10)), "green corners");
  assert.ok(!has(at(600, -10)), "another green is left out");
  assert.ok(!has(at(210, 25)) && !has(at(150, -60)), "water and trees are left out");
});

test("greenFramePoints: the green holding the pin, plus 5 yards", () => {
  const otherGreen = rect("green", 600, 620, -10, 10, "other");
  const points = greenFramePoints([...HOLE, otherGreen], PIN);
  const ys = points.map((p) => distanceMeters(TEE, { lat: p.lat, lng: TEE.lng }) / 0.9144 * Math.sign(p.lat - TEE.lat));
  const xs = points.map((p) => distanceMeters(TEE, { lat: TEE.lat, lng: p.lng }) / 0.9144 * Math.sign(p.lng - TEE.lng));
  near(Math.min(...ys), 335, 0.5, "front"); near(Math.max(...ys), 365, 0.5, "back");
  near(Math.min(...xs), -15, 0.5, "left"); near(Math.max(...xs), 15, 0.5, "right");
});

test("greenFramePoints with no green mapped still frames the pin", () => {
  const points = greenFramePoints([], PIN);
  assert.ok(points.length > 1);
  assert.ok(points.every((p) => distanceMeters(p, PIN) < 30));
  assert.ok(points.some((p) => distanceMeters(p, PIN) > 5));
});
