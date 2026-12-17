import { test } from "node:test";
import assert from "node:assert/strict";
import { countOneLessPlan, withCounts } from "./countingOneLess.ts";
import { tripSchedule } from "./tripScheduleView.ts";

// Round Moments Step 5c: Counting Scores after a WD → "count one less for both teams" on the remaining rounds.
const basis = { startDate: "2027-04-22", endDate: "2027-04-24", rounds: [1, 2, 3].map((n) => ({ roundNumber: n, dayNumber: n, playDate: `2027-04-2${n + 1}`, courseName: "Pinehurst" })) } as never;
const places = ["a1", "a2", "a3", "b1", "b2", "b3"];
const counting = (count: number) => ({ format: "Counting Scores", count, matchType: "Stroke Play", players: 6, pointsPerMatch: 1, nassau: false, scoring: "Gross" });

test("a WD that leaves a team short: later counting rounds that count everyone drop to the smaller team's size", () => {
  const keys = tripSchedule({ dayCount: 3 }, basis).slots.map((s) => s.key);
  const values = { dayCount: 3, submittedTeams: [[0, 1, 2], [3, 4, 5]], compFormats: Object.fromEntries(keys.map((k) => [k, counting(3)])) };
  const plan = countOneLessPlan(values, basis, places, ["a2"], 2);
  assert.deepEqual(plan.map((c) => [c.round, c.from, c.to]), [[2, 3, 2], [3, 3, 2]], "round 1 (before the WD) stays");
  const next = withCounts(values, plan).compFormats as Record<string, { count: number }>;
  assert.deepEqual(keys.map((k) => next[k].count), [3, 2, 2]);
});

test("nothing to change: drops already cover it, no teams, or the round isn't Counting Scores", () => {
  const keys = tripSchedule({ dayCount: 3 }, basis).slots.map((s) => s.key);
  const values = { dayCount: 3, submittedTeams: [[0, 1, 2], [3, 4, 5]], compFormats: Object.fromEntries(keys.map((k) => [k, counting(2)])) };
  assert.deepEqual(countOneLessPlan(values, basis, places, ["a2"], 1), [], "best 2 of 3: still 2 left");
  assert.deepEqual(countOneLessPlan({ dayCount: 3 }, basis, places, ["a2"], 1), [], "no teams");
  assert.deepEqual(countOneLessPlan({ ...values, compFormats: {} }, basis, places, ["a2"], 1), [], "not Counting Scores");
});
