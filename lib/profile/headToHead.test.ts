import { test } from "node:test";
import assert from "node:assert/strict";
import { headToHead } from "./headToHead.ts";
import type { RoundStats } from "./roundStats.ts";

const stats = (extra: Partial<RoundStats>): RoundStats => ({
  rounds: 3, eighteens: 3, nines: 0, average18: null, adjustedAverage18: null, best18: null, average9: null, handicapIndex: null, lowIndex: null,
  countingRounds: 0, trend: [], scoring: null, byPar: [], putting: null, driving: null, approach: null, scrambling: null, courses: [], ...extra,
} as RoundStats);

test("head to head: lower wins for handicap / scoring, higher for fairways; signs and missing stats", () => {
  const rows = headToHead(
    stats({ handicapIndex: 4.2, average18: 80.4, driving: { holes: 14, fairwayPct: 60, missLeftPct: null, missRightPct: null } }),
    stats({ handicapIndex: -1, average18: 80.4, driving: { holes: 14, fairwayPct: 50, missLeftPct: null, missRightPct: null }, approach: { holes: 18, girPct: 40 } }));
  const by = Object.fromEntries(rows.map((r) => [r.key, r]));
  assert.deepEqual(by.handicap, { key: "handicap", label: "Handicap", mine: "-4.2", theirs: "+1.0", better: "theirs" });
  assert.equal(by.average.better, "even");
  assert.equal(by.fairways.better, "mine");
  assert.deepEqual([by.gir.mine, by.gir.better], ["—", null], "only one side has it: no colour");
  assert.equal(by.low, undefined, "neither side has it: left off");
});
