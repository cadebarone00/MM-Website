import assert from "node:assert/strict";
import test from "node:test";
import { holeGpsState, holesNeedingShots, holesNeededLabel, scoreMismatch } from "./complete";
import { PIN, at, holeOf } from "./fixtures";

test("hole states", () => {
  assert.equal(holeGpsState(undefined), "none");
  assert.equal(holeGpsState(holeOf([])), "none");
  assert.equal(holeGpsState(holeOf([{ end: at(250, 0), lie: "fairway" }])), "in_progress");
  assert.equal(holeGpsState({ ...holeOf([{ end: PIN, lie: "green", holed: true }]), ending: "holed" }), "complete");
  assert.equal(holeGpsState({ ...holeOf([]), ending: "picked_up", typedStrokes: 6 }), "complete");
  assert.equal(holeGpsState({ ...holeOf([]), ending: "picked_up" }), "in_progress"); // no typed score yet
  assert.equal(holeGpsState({ ...holeOf([{ end: at(250, 0), lie: "fairway" }]), ending: "holed" }), "in_progress"); // says holed, last shot is not
});
test("holes still needing shots, for 18 and for 9", () => {
  const done = { ...holeOf([{ end: PIN, lie: "green", holed: true }]), ending: "holed" as const };
  const round = Array.from({ length: 18 }, (_, i) => ([1, 6, 10].includes(i) ? undefined : { ...done, hole: i + 1 }));
  assert.deepEqual(holesNeedingShots(round, 18), [2, 7, 11]);
  assert.deepEqual(holesNeedingShots(round, 9), [2, 7]);
  assert.deepEqual(holesNeedingShots([], 18), Array.from({ length: 18 }, (_, i) => i + 1));
});
test("typed score against the dots", () => {
  const six = { ...holeOf([...Array(5).fill({ end: at(100, 0), lie: "rough" }), { end: PIN, lie: "green", holed: true }]), ending: "holed" as const };
  assert.equal(scoreMismatch(5, six), true);
  assert.equal(scoreMismatch(6, six), false);
  assert.equal(scoreMismatch(null, six), false);
  assert.equal(scoreMismatch(5, { ...holeOf([]), ending: "picked_up", typedStrokes: 7 }), false);
  assert.equal(scoreMismatch(5, holeOf([{ end: at(250, 0), lie: "fairway" }])), false);
});
test("the holes-left line", () => {
  assert.equal(holesNeededLabel([2, 7, 11]), "Holes 2, 7, 11 need shots");
  assert.equal(holesNeededLabel([4]), "Hole 4 needs shots");
  assert.equal(holesNeededLabel([]), "");
});
