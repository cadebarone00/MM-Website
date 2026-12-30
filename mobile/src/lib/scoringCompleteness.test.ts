import { test } from "node:test";
import assert from "node:assert/strict";
import { allScoresEntered, inconsistentPuttHoles, defaultParEntries } from "./scoringCompleteness.ts";
test("requires a real score for every player and every selected hole", () => {
  const full = Array(18).fill(4);
  assert.equal(allScoresEntered([], [0, 18]), false);
  assert.equal(allScoresEntered([{ strokes: full }, { strokes: [...full.slice(0, 17), null] }], [0, 18]), false);
  assert.equal(allScoresEntered([{ strokes: full }, { strokes: [...full.slice(0, 17), null] }], [0, 9]), true);
  assert.equal(allScoresEntered([{ strokes: [...full.slice(0, 4), 0, ...full.slice(5)] }], [0, 18]), false);
  assert.equal(allScoresEntered([{ strokes: full }], [0, 18]), true);
});

test("flags putts greater than strokes only within the played holes", () => {
  assert.deepEqual(inconsistentPuttHoles([3, null, 2], [4, 4, 3], [0, 2]), [1]);
  assert.deepEqual(inconsistentPuttHoles([3], [3], [0, 1]), [1]); // equal is refused too (owner 2026-12-30)
  assert.deepEqual(inconsistentPuttHoles([3, 1], [2, 0], [0, 2]), []); // a hole in one has no putts
});

test("submitting a hole records displayed par only for unentered players", () => {
  const people = [{ key: "me", strokes: [5, null] }, { key: "partner", strokes: [null, 3] }];
  assert.deepEqual(defaultParEntries(people, 1, 4), [{ key: "me", strokes: 4 }]);
  assert.deepEqual(defaultParEntries(people, 0, 5), [{ key: "partner", strokes: 5 }]);
  assert.deepEqual(defaultParEntries(people, 1, 0), []);
});

test("hole submission requires only enabled stats, with no fairway on par 3", async () => {
  const { holeStatsDone } = await import("../../../lib/platform/roundScoring.ts");
  const hole = { hole: 0, par: [4], putts: [null], fairways: [null], greens: [null] };
  assert.equal(holeStatsDone({ ...hole, stats: false }), true);
  assert.equal(holeStatsDone({ ...hole, stats: true }), false);
  assert.equal(holeStatsDone({ ...hole, putts: [2], fairways: ["center"], greens: ["center"], stats: true }), true);
  assert.equal(holeStatsDone({ ...hole, par: [3], putts: [2], greens: ["center"], stats: true }), true);
  assert.equal(holeStatsDone({ ...hole, putts: [2], stats: { putts: true, fairways: false, greens: false, penalties: false } }), true);
});
