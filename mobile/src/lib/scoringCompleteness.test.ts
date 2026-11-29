import { test } from "node:test";
import assert from "node:assert/strict";
import { allScoresEntered } from "./scoringCompleteness.ts";
test("requires a real score for every player and every selected hole", () => {
  const full = Array(18).fill(4);
  assert.equal(allScoresEntered([], [0, 18]), false);
  assert.equal(allScoresEntered([{ strokes: full }, { strokes: [...full.slice(0, 17), null] }], [0, 18]), false);
  assert.equal(allScoresEntered([{ strokes: full }, { strokes: [...full.slice(0, 17), null] }], [0, 9]), true);
  assert.equal(allScoresEntered([{ strokes: [...full.slice(0, 4), 0, ...full.slice(5)] }], [0, 18]), false);
  assert.equal(allScoresEntered([{ strokes: full }], [0, 18]), true);
});
