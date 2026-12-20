import assert from "node:assert/strict";
import { test } from "node:test";
import { followRound, scheduleRows, showTeeTime, teeAfterCourseChange } from "./tripSchedule.ts";
import type { SetupBasis } from "../platform/savedTripSetup.ts";
import type { TripRoundScoring } from "../platform/tripScoring.ts";

const basis = (startDate: string, endDate: string): SetupBasis => ({ startDate, endDate, rounds: [] });
const threeDays = basis("2027-04-22", "2027-04-24");
const none: Record<number, TripRoundScoring | null> = {};
const started = (roundNumber: number) => ({ roundNumber, groups: [{ startedAt: "2027-04-23T09:00:00Z", teeIndex: 0 }] }) as unknown as TripRoundScoring;
const pick = (name: string) => ({ ref: `ref-${name}`, name, place: "Pebble Beach, CA", par: 72, settings: { tees: "White" } });

test("no golf days: nothing to show, nothing to add", () => {
  const out = scheduleRows({ golfOnArrival: false }, basis("2027-04-22", "2027-04-22"), "2027-04-01", none, {});
  assert.deepEqual(out, { days: [], canAdd: false, count: 0 });
});

test("rows carry course, tee, yards, par, times, start hole and format", () => {
  const values = {
    roundsPerDay: { 0: 1, 1: 0, 2: 0 },
    pickedCourses: { "0-0": pick("Pebble Beach Golf Links Golf Course") },
    roundTees: { "0-0": { tee: "Blue", perHole: false, holeTees: {}, rating: 72.1, slope: 130 } },
    teeTimes: { "0-0": ["08:00", "13:10"] },
    roundStartHoles: { "0-0": 10 },
  };
  const out = scheduleRows(values, threeDays, "2027-04-01", none, { "0-0": 6828 });
  assert.equal(out.count, 1);
  assert.equal(out.days[0].index, 0);
  assert.equal(out.days[0].date, "2027-04-22");
  const row = out.days[0].rows[0];
  assert.equal(row.key, "0-0");
  assert.equal(row.number, 1);
  assert.equal(row.day, 0);
  assert.equal(row.date, "2027-04-22");
  assert.equal(row.course, "Pebble Beach Golf Links");
  assert.equal(row.courseRef, "ref-Pebble Beach Golf Links Golf Course");
  assert.equal(row.place, "Pebble Beach, CA");
  assert.equal(row.par, 72);
  assert.equal(row.tee, "Blue");
  assert.equal(row.yards, 6828);
  assert.equal(row.rating, 72.1);
  assert.equal(row.slope, 130);
  assert.deepEqual(row.teeTimes, ["08:00", "13:10"]);
  assert.equal(row.startHole, 10);
  assert.equal(row.format, null);
  assert.equal(row.tag, "Ready");
});

test("a missing start hole is 1, the tee falls back to the course's, and a hand-typed course has no ref", () => {
  const values = { roundsPerDay: { 0: 2, 1: 0, 2: 0 }, pickedCourses: { "0-0": pick("Pine"), "0-1": { name: "Backyard Links" } } };
  const [a, b] = scheduleRows(values, threeDays, "2027-04-01", none, {}).days[0].rows;
  assert.equal(a.startHole, 1);
  assert.equal(a.tee, "White");
  assert.equal(a.yards, null);
  assert.equal(b.courseRef, null);
  assert.equal(b.place, null);
  assert.equal(b.par, null);
  assert.equal(b.tee, null);
});

test("tags", () => {
  const values = {
    roundsPerDay: { 0: 2, 1: 2, 2: 1 },
    pickedCourses: { "0-0": pick("A"), "1-0": { name: "Typed" }, "1-1": pick("B"), "2-0": pick("C") },
    roundTees: { "0-0": { tee: "Blue" }, "1-1": { tee: "Blue" }, "2-0": { tee: "Blue" } },
  };
  const rows = scheduleRows(values, threeDays, "2027-04-23", { 4: started(4) }, {}).days.flatMap((d) => d.rows);
  assert.deepEqual(rows.map((r) => [r.key, r.tag]), [
    ["0-0", "Played"], ["0-1", "Needs a course"], ["1-0", "Needs a tee box"], ["1-1", "Live"], ["2-0", "Ready"],
  ]);
  assert.equal(rows[1].course, null);
  // Today with no group started yet is Ready, not Live.
  const quiet = scheduleRows(values, threeDays, "2027-04-23", none, {}).days[1].rows;
  assert.equal(quiet[1].tag, "Ready");
});

test("a picked course with an empty or missing name never shows the placeholder as a course", () => {
  const values = { roundsPerDay: { 0: 2, 1: 0, 2: 0 }, pickedCourses: { "0-0": { ref: "ref-x", name: "" }, "0-1": { ref: "ref-y" } } };
  const rows = scheduleRows(values, threeDays, "2027-04-01", none, {}).days[0].rows;
  for (const row of rows) {
    assert.notEqual(row.course, "Course TBD");
    assert.equal(row.course, null);
    assert.equal(row.tag, "Needs a course");
  }
});

test("a name from the trip's own dates counts as a course, like a hand-typed one", () => {
  const dated: SetupBasis = { ...threeDays, rounds: [{ roundNumber: 1, dayNumber: 1, playDate: "2027-04-22", courseName: "Dated Course" }] as SetupBasis["rounds"] };
  const row = scheduleRows({}, dated, "2027-04-01", none, {}).days[0].rows[0];
  assert.equal(row.course, "Dated Course");
  assert.equal(row.courseRef, null);
  assert.equal(row.tag, "Needs a tee box");
});

test("a played round is locked with the app's reason; an unlocked one is not", () => {
  const values = { roundsPerDay: { 0: 1, 1: 0, 2: 0 }, pickedCourses: { "0-0": pick("A") } };
  const locked = scheduleRows(values, threeDays, "2027-04-23", none, {}).days[0].rows[0].locks;
  assert.equal(locked.round, true);
  assert.equal(locked.reason, "This round has been played, so it's locked.");
  const open = scheduleRows({ ...values, unlockedRounds: { "0-0": true } }, threeDays, "2027-04-23", none, {}).days[0].rows[0].locks;
  assert.equal(open.round, false);
  assert.equal(open.unlocked, true);
});

test("canAdd is false when every day has two rounds", () => {
  const full = scheduleRows({ roundsPerDay: { 0: 2, 1: 2, 2: 2 } }, threeDays, "2027-04-01", none, {});
  assert.equal(full.canAdd, false);
  assert.equal(full.count, 6);
  assert.equal(scheduleRows({ roundsPerDay: { 0: 2, 1: 1, 2: 2 } }, threeDays, "2027-04-01", none, {}).canAdd, true);
});

test("followRound", () => {
  assert.equal(followRound("1-1", "1-0"), "1-0");
  assert.equal(followRound("1-0", "1-0"), null);
  assert.equal(followRound("2-0", "1-0"), "2-0");
  assert.equal(followRound(null, "1-0"), null);
});

test("teeAfterCourseChange", () => {
  assert.equal(teeAfterCourseChange("White", ["Blue", "White"]), "White");
  assert.equal(teeAfterCourseChange("White", ["Blue"]), "Blue");
  assert.equal(teeAfterCourseChange("White", []), null);
  assert.equal(teeAfterCourseChange(null, ["Blue", "White"]), "Blue");
});

test("showTeeTime", () => {
  assert.equal(showTeeTime("13:00"), "1:00 PM");
  assert.equal(showTeeTime("08:10"), "8:10 AM");
  assert.equal(showTeeTime("00:05"), "12:05 AM");
  assert.equal(showTeeTime("12:30"), "12:30 PM");
  assert.equal(showTeeTime("noon-ish"), "noon-ish");
  assert.equal(showTeeTime(""), "");
});
