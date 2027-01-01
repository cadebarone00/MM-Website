import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePoolKey } from "./keys.ts";

test("a player's score line: bet, round, player and line", () => {
  assert.deepEqual(parsePoolKey("roundScore:0:Cam:72.5"), { kind: "playerLine", bet: "roundScore", round: 0, id: "Cam", line: 72.5 });
  assert.deepEqual(parsePoolKey("frontNine:2:Mary Ann:36.5"), { kind: "playerLine", bet: "frontNine", round: 2, id: "Mary Ann", line: 36.5 });
  assert.deepEqual(parsePoolKey("backNine:1:Bo:40"), { kind: "playerLine", bet: "backNine", round: 1, id: "Bo", line: 40 });
});

test("a player id with a colon in it stays whole", () => {
  assert.deepEqual(parsePoolKey("roundScore:1:A:B:80.5"), { kind: "playerLine", bet: "roundScore", round: 1, id: "A:B", line: 80.5 });
});

test("a round's low or high round", () => {
  assert.deepEqual(parsePoolKey("lowRoundToday:r1"), { kind: "roundField", bet: "lowRoundToday", round: 1 });
  assert.deepEqual(parsePoolKey("highRoundToday:r0"), { kind: "roundField", bet: "highRoundToday", round: 0 });
});

test("anything not covered yet is null: other bets, the net / gross versions, bad numbers", () => {
  for (const key of ["teamWinner", "roundScore@net:0:Cam:72.5", "lowRoundToday@gross:r1", "roundScore:x:Cam:72.5", "roundScore:0:Cam:abc", "roundScore:0::72.5",
    "roundScore:0:Cam", "lowRoundToday", "lowRoundToday:s1", "lowRoundToday:r", "roundScore:-1:Cam:72.5", "", "holeBets:0:4:sc:Cam:4.5"]) assert.equal(parsePoolKey(key), null, key);
});
