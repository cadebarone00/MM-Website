import assert from "node:assert/strict";
import test from "node:test";
import { holeCardFromShots } from "./card";
import { HOLE, PIN, at, holeOf } from "./fixtures";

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
