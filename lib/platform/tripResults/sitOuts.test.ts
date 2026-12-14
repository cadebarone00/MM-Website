import assert from "node:assert/strict";
import { test } from "node:test";
import { sitOutLine, sitOutCounts } from "./sitOuts.ts";

const names: [string, string] = ["Maroon", "White"];

test("sitOutLine: one team, singular and plural", () => {
  assert.equal(sitOutLine([1, 0], names), "1 Maroon player sits out");
  assert.equal(sitOutLine([0, 2], names), "2 White players sit out");
});
test("sitOutLine: both teams, nobody", () => {
  assert.equal(sitOutLine([2, 1], names), "2 Maroon and 1 White sit out");
  assert.equal(sitOutLine([1, 1], names), "1 Maroon and 1 White sit out");
  assert.equal(sitOutLine([0, 0], names), "");
});
test("sitOutCounts: counts per team for one round", () => {
  const sitOuts = [{ round: 1, team: 0 as const, ids: ["a", "b"] }, { round: 1, team: 1 as const, ids: ["c"] }, { round: 2, team: 0 as const, ids: ["a"] }];
  assert.deepEqual(sitOutCounts(sitOuts, 1), [2, 1]);
  assert.deepEqual(sitOutCounts(sitOuts, 3), [0, 0]);
});
