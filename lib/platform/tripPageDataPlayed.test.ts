import test from "node:test";
import assert from "node:assert/strict";
import { handicapDate, roundsToLoad } from "./tripPlayedRounds";

// 6 rounds over 4 days: R1 day 1, R2+R3 day 2, R4+R5 day 3, R6 day 4.
const rounds = [
  { roundNumber: 1, playDate: "2026-06-01" }, { roundNumber: 2, playDate: "2026-06-02" },
  { roundNumber: 3, playDate: "2026-06-02" }, { roundNumber: 4, playDate: "2026-06-03" },
  { roundNumber: 5, playDate: "2026-06-03" }, { roundNumber: 6, playDate: "2026-06-04" },
];

test("today = day 2, live round 3: earlier rounds only, not the live one", () => {
  assert.deepEqual(roundsToLoad(rounds, "2026-06-02", 3), [1, 2]);
});
test("today = day 3, no live round: everything up to day 3", () => {
  assert.deepEqual(roundsToLoad(rounds, "2026-06-03", null), [1, 2, 3, 4, 5]);
});
test("unscheduled rounds are skipped", () => {
  assert.deepEqual(roundsToLoad([{ roundNumber: 1, playDate: null }], "2026-06-03", null), []);
});
test("quiet reload (?played=skip): only today's rounds that aren't live — the afternoon round still refreshes", () => {
  assert.deepEqual(roundsToLoad(rounds, "2026-06-02", 2, true), [3]);
  assert.deepEqual(roundsToLoad(rounds, "2026-06-03", null, true), [4, 5]);
  assert.deepEqual(roundsToLoad(rounds, "2026-06-05", null, true), []);
});
test("handicaps are frozen at each round's play date; today / future / undated rounds use today", () => {
  assert.equal(handicapDate(rounds, 1, "2026-06-03"), "2026-06-01");
  assert.equal(handicapDate(rounds, 4, "2026-06-03"), "2026-06-03");
  assert.equal(handicapDate(rounds, 6, "2026-06-03"), "2026-06-03");
  assert.equal(handicapDate([{ roundNumber: 1, playDate: null }], 1, "2026-06-03"), "2026-06-03");
});
