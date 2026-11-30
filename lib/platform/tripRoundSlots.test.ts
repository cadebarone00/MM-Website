import { test } from "node:test";
import assert from "node:assert/strict";
import type { SetupBasis } from "./savedTripSetup.ts";
import { addRoundSlot, daysWithRoom, moveRoundSlot, removeRoundSlot } from "./tripRoundSlots.ts";
import { tripSchedule } from "./tripScheduleView.ts";

// Thursday–Sunday trip; golf on all 4 days, one round each from the trip's dates.
const basis: SetupBasis = { startDate: "2027-04-22", endDate: "2027-04-25", rounds: [
  { roundNumber: 1, dayNumber: 1, playDate: "2027-04-22", courseName: "Pine" },
  { roundNumber: 2, dayNumber: 2, playDate: "2027-04-23", courseName: null },
  { roundNumber: 3, dayNumber: 3, playDate: "2027-04-24", courseName: null },
  { roundNumber: 4, dayNumber: 4, playDate: "2027-04-25", courseName: null },
] as SetupBasis["rounds"] };
const apply = (values: Record<string, unknown>, patch: Record<string, unknown>) => ({ ...values, ...patch });

test("Add Round: a day gets a second round, never a third", () => {
  const first = addRoundSlot({}, basis, 1)!;
  assert.equal(first.key, "1-1");
  const values = apply({}, first.patch);
  assert.equal(tripSchedule(values, basis).days[1].count, 2);
  assert.equal(addRoundSlot(values, basis, 1), null);
  assert.deepEqual(daysWithRoom(values, basis).map((d) => d.index), [0, 2, 3]);
});

test("Delete round: the day's later round moves down a slot with all its settings", () => {
  const values = { roundsPerDay: { 0: 1, 1: 2, 2: 1, 3: 1 },
    pickedCourses: { "1-0": { name: "Ocean" }, "1-1": { ref: "x", name: "Dunes" } }, teeTimes: { "1-1": ["13:00"] },
    roundStartHoles: { "1-1": 10 }, completedMatchDrafts: ["1-0", "1-1"] };
  const after = apply(values, removeRoundSlot(values, basis, "1-0"));
  assert.deepEqual(after.pickedCourses, { "1-0": { ref: "x", name: "Dunes" } });
  assert.deepEqual(after.teeTimes, { "1-0": ["13:00"] });
  assert.deepEqual(after.roundStartHoles, { "1-0": 10 });
  assert.deepEqual(after.completedMatchDrafts, ["1-0"]);
  assert.equal(tripSchedule(after, basis).days[1].count, 1);
});

test("Delete round: a name that came from the trip's dates stays with its round", () => {
  const values = { roundsPerDay: { 0: 2, 1: 1, 2: 1, 3: 1 } };
  const after = apply(values, removeRoundSlot(values, basis, "0-0"));
  assert.equal(tripSchedule(after, basis).days[0].slots.length, 1);
});

test("Changing a round's date carries its settings to the new day", () => {
  const values = { pickedCourses: { "2-0": { ref: "r", name: "Links" } }, teeTimes: { "2-0": ["08:10", "08:20"] } };
  const moved = moveRoundSlot(values, basis, "2-0", 3)!;
  assert.equal(moved.key, "3-1");
  const after = apply(values, moved.patch);
  assert.deepEqual((after.pickedCourses as Record<string, unknown>)["3-1"], { ref: "r", name: "Links" });
  assert.equal((after.pickedCourses as Record<string, unknown>)["2-0"], undefined);
  assert.deepEqual((after.teeTimes as Record<string, unknown>)["3-1"], ["08:10", "08:20"]);
  assert.equal(tripSchedule(after, basis).days[2].count, 0);
});
