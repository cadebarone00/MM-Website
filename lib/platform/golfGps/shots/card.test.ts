import assert from "node:assert/strict";
import test from "node:test";
import { holeCardFromShots } from "./card";
import { offsetByYards } from "../distance";
import { toPosition, type CourseMapFeature } from "../courseMap/features";
import type { HoleShots } from "./model";
import { HOLE, PIN, TEE, at, holeOf, rect } from "./fixtures";

const line = (...points: { lat: number; lng: number }[]): CourseMapFeature =>
  ({ id: "line", kind: "hole_line", source: "balata", holes: [1], geometry: { type: "LineString", coordinates: points.map(toPosition) } });
const REAL_GREEN = HOLE.filter((f) => f.kind === "green");

test("fairway hit, green in regulation, two putts on a par 4", () => {
  const hole = holeOf([{ end: at(250, 0), lie: "fairway" }, { end: at(345, 3), lie: "green" }, { end: at(349, 0), lie: "green" }, { end: PIN, lie: "green", holed: true }]);
  assert.deepEqual(holeCardFromShots(hole, 4, HOLE), { strokes: 4, putts: 2, fairway: "center", green: "center", penalties: { fairway: false, green: false } });
});
test("missed fairway right, missed green short, chip and one putt", () => {
  const hole = holeOf([{ end: at(240, 40), lie: "rough" }, { end: at(320, 0), lie: "rough" }, { end: at(348, 0), lie: "green" }, { end: PIN, lie: "green", holed: true }]);
  const card = holeCardFromShots(hole, 4, HOLE);
  assert.equal(card.fairway, "right"); assert.equal(card.green, "down"); assert.equal(card.putts, 1); assert.equal(card.strokes, 4);
});
test("a shot from the fringe is not a putt", () => {
  const hole = holeOf([{ end: at(250, 0), lie: "fairway" }, { end: at(339, 0), lie: "fringe" }, { end: PIN, lie: "green", holed: true }]);
  assert.equal(holeCardFromShots(hole, 4, HOLE).putts, 0);
});
test("a par 3 has no fairway result", () => assert.equal(holeCardFromShots(holeOf([{ end: at(350, 0), lie: "green" }, { end: PIN, lie: "green", holed: true }]), 3, HOLE).fairway, null));
test("no fairway shape or hole line still works", () => {
  const card = holeCardFromShots(holeOf([{ end: at(240, -40), lie: "rough" }]), 4, HOLE.filter((f) => f.kind === "green"));
  assert.equal(card.fairway, "left");
});
test("water then a lost ball: every stroke counted, both flags set", () => {
  const hole = holeOf([{ end: at(210, 18), lie: "water", penalty: 1, drop: at(200, 10) }, { end: null, lie: null, penalty: 1, replay: true }, { end: at(345, 0), lie: "green" }, { end: PIN, lie: "green", holed: true }]);
  const card = holeCardFromShots(hole, 4, HOLE);
  assert.equal(card.strokes, 6); assert.deepEqual(card.penalties, { fairway: true, green: true });
});
test("picked up after one shot: typed score, unknown stats are null", () => {
  const hole = { ...holeOf([{ end: at(240, 40), lie: "rough" }]), ending: "picked_up" as const, typedStrokes: 7 };
  assert.deepEqual(holeCardFromShots(hole, 4, HOLE), { strokes: 7, putts: null, fairway: "right", green: null, penalties: { fairway: false, green: false } });
});
test("picked up with no shots dropped", () => {
  const hole = { ...holeOf([]), ending: "picked_up" as const, typedStrokes: 6 };
  assert.deepEqual(holeCardFromShots(hole, 4, HOLE), { strokes: 6, putts: null, fairway: null, green: null, penalties: { fairway: false, green: false } });
});
test("a typed score that is not a whole number falls back to the dots", () => {
  const hole = { ...holeOf([{ end: at(240, 40), lie: "rough" }, { end: at(300, 0), lie: "rough" }]), ending: "picked_up" as const, typedStrokes: NaN };
  assert.equal(holeCardFromShots(hole, 4, HOLE).strokes, 2);
});

test("green in regulation counts strokes: a water penalty on a par 4 is not a green in regulation", () => {
  const hole = holeOf([{ end: at(210, 18), lie: "water", penalty: 1, drop: at(200, 10) }, { end: at(345, 0), lie: "green" }, { end: PIN, lie: "green", holed: true }]);
  assert.notEqual(holeCardFromShots(hole, 4, HOLE).green, "center");
});
test("green in regulation counts strokes: an OB re-tee on a par 5 is not a green in regulation", () => {
  const hole = holeOf([{ end: null, lie: null, penalty: 1, replay: true }, { end: at(250, 0), lie: "fairway" }, { end: at(345, 0), lie: "green" }, { end: PIN, lie: "green", holed: true }]);
  assert.notEqual(holeCardFromShots(hole, 5, HOLE).green, "center");
});
test("a par 5 on the green in three is a green in regulation", () => {
  const hole = holeOf([{ end: at(250, 0), lie: "fairway" }, { end: at(320, 0), lie: "fairway" }, { end: at(345, 0), lie: "green" }, { end: PIN, lie: "green", holed: true }]);
  assert.equal(holeCardFromShots(hole, 5, HOLE).green, "center");
});
test("a water penalty keeps the miss direction", () => {
  const hole = holeOf([{ end: at(250, 0), lie: "fairway" }, { end: at(335, 0), lie: "water", penalty: 1, drop: at(330, 0) }]);
  assert.equal(holeCardFromShots(hole, 4, HOLE).green, "down");
});
test("a par-4 ace is a fairway center", () => {
  assert.equal(holeCardFromShots(holeOf([{ end: PIN, lie: "green", holed: true }]), 4, HOLE).fairway, "center");
});
test("a tee shot on the line, or tee equal to pin, has no side", () => {
  const tiny: HoleShots = { hole: 1, tee: TEE, pin: TEE, shots: [{ end: at(100, 20), lie: "rough" }], ending: null };
  assert.equal(holeCardFromShots(tiny, 4, []).fairway, null);
  assert.equal(holeCardFromShots(holeOf([{ end: at(240, 0), lie: "rough" }]), 4, []).fairway, null);
});
test("fairway side follows a dogleg hole line, not the straight tee-to-pin line", () => {
  const hole: HoleShots = { hole: 1, tee: TEE, pin: at(300, -150), shots: [{ end: at(250, -30), lie: "rough" }], ending: null };
  assert.equal(holeCardFromShots(hole, 4, []).fairway, "right"); // the straight line would say right
  assert.equal(holeCardFromShots(hole, 4, [line(TEE, at(250, 0), at(300, -150))]).fairway, "left");
});
test("a hole running due west: south of the line is left, north is right", () => {
  const west: HoleShots = { hole: 1, tee: TEE, pin: offsetByYards(TEE, 0, -350), shots: [], ending: null };
  for (const features of [[], [line(TEE, west.pin)]]) {
    assert.equal(holeCardFromShots({ ...west, shots: [{ end: at(-20, -200), lie: "rough" }] }, 4, features).fairway, "left");
    assert.equal(holeCardFromShots({ ...west, shots: [{ end: at(20, -200), lie: "rough" }] }, 4, features).fairway, "right");
  }
});
test("southern hemisphere: east of a north-running hole is right", () => {
  const tee = { lat: -33.9, lng: 151.2 };
  const hole: HoleShots = { hole: 1, tee, pin: offsetByYards(tee, 350, 0), shots: [{ end: offsetByYards(tee, 240, 25), lie: "rough" }], ending: null };
  assert.equal(holeCardFromShots(hole, 4, []).fairway, "right");
  assert.equal(holeCardFromShots(hole, 4, [line(tee, hole.pin)]).fairway, "right");
});
test("the green that holds the pin is the one measured, even when another is listed first", () => {
  const decoy = rect("green", 340, 360, 60, 80, "decoy");
  const hole = holeOf([{ end: at(250, 0), lie: "fairway" }, { end: at(368, 0), lie: "rough" }]);
  assert.equal(holeCardFromShots(hole, 4, [decoy, ...REAL_GREEN]).green, "up");
});
test("a MultiPolygon green uses the part that holds the pin", () => {
  const [decoy, real] = [rect("green", 340, 360, 60, 80), REAL_GREEN[0]];
  const parts = [decoy, real].map((f) => (f.geometry.type === "Polygon" ? f.geometry.coordinates : []));
  const multi: CourseMapFeature = { ...real, geometry: { type: "MultiPolygon", coordinates: parts } };
  const hole = holeOf([{ end: at(250, 0), lie: "fairway" }, { end: at(368, 0), lie: "rough" }]);
  assert.equal(holeCardFromShots(hole, 4, [multi]).green, "up");
});
test("no green shape at all gives no green result", () => {
  const hole = holeOf([{ end: at(250, 0), lie: "fairway" }, { end: at(368, 0), lie: "rough" }]);
  assert.equal(holeCardFromShots(hole, 4, []).green, null);
});
test("green misses to the left, right and long", () => {
  const miss = (north: number, east: number) => holeCardFromShots(holeOf([{ end: at(250, 0), lie: "fairway" }, { end: at(north, east), lie: "rough" }]), 4, HOLE).green;
  assert.equal(miss(350, -25), "left");
  assert.equal(miss(350, 25), "right");
  assert.equal(miss(375, 0), "up");
});
test("a green dot stored as fringe is not a putt and not a green hit", () => {
  const hole = holeOf([{ end: at(250, 0), lie: "fairway" }, { end: at(350, 0), lie: "fringe" }, { end: PIN, lie: "green", holed: true }]);
  const card = holeCardFromShots(hole, 4, HOLE);
  assert.equal(card.putts, 0); assert.notEqual(card.green, "center");
});
