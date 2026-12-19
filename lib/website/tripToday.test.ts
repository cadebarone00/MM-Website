import assert from "node:assert/strict";
import { test } from "node:test";
import { isSampleTrip, teeLookups, todaysRounds, totalYardsOf } from "./tripToday.ts";
import type { SetupBasis } from "../platform/savedTripSetup.ts";

const basis: SetupBasis = { startDate: "2027-04-22", endDate: "2027-04-24", rounds: [] };
// Day 0 = Apr 22 (1 round), day 1 = Apr 23 (2 rounds), day 2 = Apr 24 (1 round).
const values = { roundsPerDay: { 0: 1, 1: 2, 2: 1 } };

test("todaysRounds: two rounds today, one tomorrow gives the two numbers", () => {
  assert.deepEqual(todaysRounds(values, basis, "2027-04-22"), [1]);
  assert.deepEqual(todaysRounds(values, basis, "2027-04-23"), [2, 3]);
});

test("todaysRounds: no round today gives an empty list", () => {
  assert.deepEqual(todaysRounds(values, basis, "2027-05-01"), []);
});

test("teeLookups: needs a real ref and a tee; roundTees wins over the pick's tee", () => {
  const v = { ...values, pickedCourses: {
    "0-0": { ref: "abc", settings: { tees: "White" } },
    "1-0": { ref: "def", settings: { tees: "White" } },
    "1-1": { ref: "custom:x", settings: { tees: "Blue" } },
    "2-0": { name: "No ref", settings: { tees: "Blue" } },
  }, roundTees: { "1-0": { tee: "Blue" } } };
  assert.deepEqual(teeLookups(v, basis), [{ key: "0-0", ref: "abc", tee: "White" }, { key: "1-0", ref: "def", tee: "Blue" }]);
});

test("teeLookups: a ref with no tee is skipped", () => {
  assert.deepEqual(teeLookups({ ...values, pickedCourses: { "0-0": { ref: "abc" } } }, basis), []);
});

test("totalYardsOf: finds the tee, ignores case, null when missing", () => {
  const sets = [{ name: "Blue", totalYards: 6800 }, { name: "White" }];
  assert.equal(totalYardsOf(sets, "Blue"), 6800);
  assert.equal(totalYardsOf(sets, "blue"), 6800);
  assert.equal(totalYardsOf(sets, "White"), null);
  assert.equal(totalYardsOf(sets, "Red"), null);
});

test("the sample trip only opens on the local dev server: ?sample=1 elsewhere is the real trip", () => {
  assert.equal(isSampleTrip(true, "development"), true);
  assert.equal(isSampleTrip(true, "production"), false);
  assert.equal(isSampleTrip(true, "test"), false);
  assert.equal(isSampleTrip(true, undefined), false);
  assert.equal(isSampleTrip(false, "development"), false);
});
