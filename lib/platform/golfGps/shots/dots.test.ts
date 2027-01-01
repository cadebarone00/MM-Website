import assert from "node:assert/strict";
import test from "node:test";
import { lineStart, shotMarks } from "./dots";
import { at, holeOf } from "./fixtures";

const A = at(100, 0), B = at(200, 0), C = at(300, 0), D = at(190, 10);
test("a penalty shot is marked, and the next line starts at the drop", () => {
  const dots = shotMarks(holeOf([{ end: A, lie: "fairway" }, { end: B, lie: "water", penalty: 1, drop: D, dropLie: "rough" }, { end: C, lie: "fairway" }]));
  assert.deepEqual(dots.map((d) => [d.label, !!d.penalty]), [["1", false], ["2", true], ["3", false]]);
  assert.equal(lineStart(dots, 0), "tee");
  assert.deepEqual(lineStart(dots, 1), { dot: 0, drop: false });
  assert.deepEqual(lineStart(dots, 2), { dot: 1, drop: true });
});
test("played again: the next line starts where the penalty shot did, past any lost balls", () => {
  const dots = shotMarks(holeOf([{ end: A, lie: "fairway" }, { end: B, lie: "out_of_bounds", penalty: 1, replay: true }, { end: null, lie: null, penalty: 1, replay: true }, { end: C, lie: "fairway" }]));
  assert.deepEqual(dots.map((d) => [d.key, d.label]), [[0, "1"], [1, "2"], [3, "3"]]);
  assert.deepEqual(lineStart(dots, 2), { dot: 0, drop: false });
  assert.equal(lineStart(shotMarks(holeOf([{ end: B, lie: "out_of_bounds", penalty: 1, replay: true }])), 1), "tee");
});
test("a stroke added on the green breaks nothing", () => {
  assert.deepEqual(shotMarks(holeOf([{ end: C, lie: "green", penalty: 1, drop: C, dropLie: "green" }])), [{ key: 0, point: C, label: "1" }]);
});
