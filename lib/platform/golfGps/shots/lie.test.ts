import assert from "node:assert/strict";
import test from "node:test";
import { toPosition, type CourseMapFeature } from "../courseMap/features";
import { greenOutline, insideFeature, lieAt, metersToOutline } from "./lie";
import { GREEN, HOLE, at, rect, ring } from "./fixtures";

const GREEN_WITH_HOLE: CourseMapFeature = { ...GREEN, geometry: { type: "Polygon", coordinates: [ring(340, 360, -10, 10), ring(348, 352, -2, 2)] } };
const MULTI_GREEN: CourseMapFeature = { ...GREEN, geometry: { type: "MultiPolygon", coordinates: [[ring(340, 360, -10, 10)], [ring(400, 410, -10, 10)]] } };
const BOUNDARY = rect("course_boundary", -50, 500, -400, 400);

test("reads each surface", () => {
  assert.equal(lieAt(at(5, 5), HOLE).lie, "tee");
  assert.equal(lieAt(at(250, 0), HOLE).lie, "fairway");
  assert.equal(lieAt(at(350, 0), HOLE).lie, "green");
  assert.equal(lieAt(at(347, 13), HOLE).lie, "sand");
  assert.equal(lieAt(at(100, 60), HOLE).lie, "rough");
});
test("water beats the fairway it overlaps", () => assert.equal(lieAt(at(210, 18), HOLE).lie, "water"));
test("just off the green is fringe, a little further is rough", () => {
  assert.equal(lieAt(at(339, 0), HOLE).lie, "fringe");   // 1 yard short of the green
  assert.equal(lieAt(at(337, 0), HOLE).lie, "rough");    // 3 yards short
});
test("trees count as rough and keep their kind", () => assert.deepEqual(lieAt(at(250, -40), HOLE), { lie: "rough", surface: "trees" }));
test("a dot on an edge gets one lie, the same every time", () => {
  const edge = at(150, 0); // the fairway's front edge
  const first = lieAt(edge, HOLE).lie;
  assert.ok(first === "fairway" || first === "rough");
  assert.equal(lieAt(edge, HOLE).lie, first);
});
test("a cut-out inside a green is not green", () => {
  assert.notEqual(lieAt(at(350, 0), [GREEN_WITH_HOLE]).lie, "green");
  assert.equal(lieAt(at(350, 0), [GREEN_WITH_HOLE]).lie, "rough"); // 2 yards from the cut-out's edge, past the fringe
  assert.equal(lieAt(at(350, 1.2), [GREEN_WITH_HOLE]).lie, "fringe"); // inside the cut-out but within 1.5 yards of its edge
  assert.equal(lieAt(at(350, 2.5), [GREEN_WITH_HOLE]).lie, "green");
});
test("a MultiPolygon green works", () => assert.equal(lieAt(at(350, 0), [MULTI_GREEN]).lie, "green"));
test("outside the course boundary is out of bounds", () => assert.equal(lieAt(at(250, 500), [...HOLE, BOUNDARY]).lie, "out_of_bounds"));
test("no shapes at all is rough, not a crash", () => assert.equal(lieAt(at(1, 1), []).lie, "rough"));
test("an out of bounds line is ignored", () => {
  const line: CourseMapFeature = { id: "oob", kind: "out_of_bounds", source: "balata", holes: [1], geometry: { type: "LineString", coordinates: [at(0, 0), at(300, 0)].map(toPosition) } };
  assert.equal(lieAt(at(250, 0), [...HOLE, line]).lie, "fairway");
});
test("an out of bounds polygon beats everything", () => {
  assert.equal(lieAt(at(250, 0), [...HOLE, rect("out_of_bounds", 240, 260, -5, 5)]).lie, "out_of_bounds");
});
test("greenOutline: the green holding the pin, else the nearest, skipping empty outlines", () => {
  const far = rect("green", 600, 620, -10, 10, "far");
  assert.deepEqual(greenOutline([far, GREEN], at(350, 0)), ring(340, 360, -10, 10));
  assert.deepEqual(greenOutline([far, GREEN], at(330, 0)), ring(340, 360, -10, 10));
  const empty: CourseMapFeature = { ...GREEN, id: "empty", geometry: { type: "Polygon", coordinates: [[]] } };
  assert.deepEqual(greenOutline([empty, far], at(350, 0)), ring(600, 620, -10, 10));
  assert.equal(greenOutline([empty], at(350, 0)), null);
  assert.equal(greenOutline(HOLE.filter((f) => f.kind !== "green"), at(350, 0)), null);
});
test("insideFeature and metersToOutline", () => {
  assert.equal(insideFeature(at(250, 0), HOLE[1]), true);
  assert.equal(insideFeature(at(100, 0), HOLE[1]), false);
  assert.equal(insideFeature(at(350, 0), GREEN_WITH_HOLE), false);
  assert.equal(insideFeature(at(350, 0), { ...GREEN, geometry: { type: "Point", coordinates: toPosition(at(350, 0)) } }), false);
  assert.ok(Math.abs(metersToOutline(at(339, 0), GREEN) - 0.9144) < 0.01);
});
