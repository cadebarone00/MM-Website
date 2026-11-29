import { test } from "node:test";
import assert from "node:assert/strict";
import { automaticScoringAssignments, validateScoringAssignments } from "./scoringAssignments.ts";

test("automatic assignments cover each player once and never self-attest", () => {
  assert.deepEqual(automaticScoringAssignments(["a"]), { ok: false, reason: "too_few" });
  assert.deepEqual(automaticScoringAssignments(["a", "a"]), { ok: false, reason: "duplicate_player" });
  for (let count = 2; count <= 20; count++) {
    const players = Array.from({ length: count }, (_, i) => String(i));
    const result = automaticScoringAssignments(players);
    assert.equal(result.ok, true);
    if (result.ok) assert.deepEqual(validateScoringAssignments(players, result.assignments), result);
  }
});

test("organizer assignments reject self, outsiders, missing players and repeated attesters", () => {
  const players = ["a", "b", "c"];
  const valid = [{ playerId: "a", attesterId: "c" }, { playerId: "b", attesterId: "a" }, { playerId: "c", attesterId: "b" }];
  assert.equal(validateScoringAssignments(players, valid).ok, true);
  assert.equal(validateScoringAssignments(players, valid.slice(1)).ok, false);
  assert.equal(validateScoringAssignments(players, [{ ...valid[0], attesterId: "a" }, ...valid.slice(1)]).ok, false);
  assert.equal(validateScoringAssignments(players, [{ ...valid[0], attesterId: "x" }, ...valid.slice(1)]).ok, false);
  assert.equal(validateScoringAssignments(players, [valid[0], { ...valid[1], attesterId: "c" }, valid[2]]).ok, false);
});
