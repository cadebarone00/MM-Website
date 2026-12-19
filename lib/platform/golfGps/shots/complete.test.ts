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
  const nums = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  assert.deepEqual(holesNeedingShots(round, nums(1, 18)), [2, 7, 11]);
  assert.deepEqual(holesNeedingShots(round, nums(1, 9)), [2, 7]);
  assert.deepEqual(holesNeedingShots(round, nums(10, 18)), [11]);
  assert.deepEqual(holesNeedingShots([], nums(1, 18)), nums(1, 18));
});
test("holes are matched by number, not by position", () => {
  const done = (hole: number) => ({ ...holeOf([{ end: PIN, lie: "green", holed: true }]), hole, ending: "holed" as const });
  assert.deepEqual(holesNeedingShots([done(3), done(1)], [1, 2, 3]), [2]);
  assert.deepEqual(holesNeedingShots([null, done(2)], [1, 2]), [1]);
});
test("a hole typed on the card still needs its shots", () => {
  const typed = { ...holeOf([{ end: PIN, lie: "green", holed: true }]), ending: "holed" as const, manual: true };
  assert.equal(holeGpsState(typed), "in_progress");
  assert.equal(holeGpsState({ ...holeOf([]), manual: true }), "none");
  assert.deepEqual(holesNeedingShots([typed], [1]), [1]);
});
test("typed score against the dots", () => {
  const six = { ...holeOf([...Array(5).fill({ end: at(100, 0), lie: "rough" }), { end: PIN, lie: "green", holed: true }]), ending: "holed" as const };
  assert.equal(scoreMismatch(5, six), true);
  assert.equal(scoreMismatch(6, six), false);
  assert.equal(scoreMismatch(null, six), false);
  for (const bad of [NaN, 0, 2.5]) assert.equal(scoreMismatch(bad, six), false);
  assert.equal(scoreMismatch(5, { ...holeOf([]), ending: "picked_up", typedStrokes: 7 }), false);
  assert.equal(scoreMismatch(5, holeOf([{ end: at(250, 0), lie: "fairway" }])), false);
});
test("the holes-left line", () => {
  assert.equal(holesNeededLabel([2, 7, 11]), "Holes 2, 7, 11 need shots");
  assert.equal(holesNeededLabel([4]), "Hole 4 needs shots");
  assert.equal(holesNeededLabel([]), "");
});
