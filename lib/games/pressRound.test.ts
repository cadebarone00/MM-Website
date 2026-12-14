import test from "node:test";
import assert from "node:assert/strict";
import { scorePressRound } from "./pressRound.ts";

test("waits for the winner's decision instead of treating it as a bank", () => {
  const v = scorePressRound({ holes: [0, 1], scores: [[4, 4], [6, 5]], teams: [0, 1], decisions: [] });
  assert.equal(v.awaiting, "decision");
  assert.equal(v.nextHole, 0);
  assert.equal(v.result.a, 0);
});
test("does not resolve a press across a missing hole", () => {
  const v = scorePressRound({ holes: [0, 1, 2], scores: [[4, null, 4], [6, null, 5]], teams: [0, 1], decisions: [true, undefined, false] });
  assert.equal(v.awaiting, "scores");
  assert.equal(v.result.pending, true);
  assert.equal(v.nextHole, 1);
});
test("uses supplied playing order, including a start on ten", () => {
  const scores = [[null, null, 4, 4], [null, null, 6, 5]];
  const v = scorePressRound({ holes: [2, 3], scores, teams: [0, 1], decisions: [undefined, undefined, true] });
  assert.equal(v.result.a, 3);
  assert.equal(v.result.complete, true);
});
test("rejects uneven teams", () => {
  assert.throws(() => scorePressRound({ holes: [0], scores: [[4], [5], [6], [7]], teams: [0, 0, 0, 1], decisions: [] }));
});

test("a score or team correction invalidates the old press decision", async () => {
  const { confirmedPressDecision } = await import("./pressRound.ts");
  const decision = { press: true, scores: [4, 6], teams: [0, 1] };
  assert.equal(confirmedPressDecision(decision, [4, 6], [0, 1]), true);
  assert.equal(confirmedPressDecision(decision, [4, 5], [0, 1]), undefined);
  assert.equal(confirmedPressDecision(decision, [4, 6], [1, 0]), undefined);
});
