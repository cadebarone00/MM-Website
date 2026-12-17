import { test } from "node:test";
import assert from "node:assert/strict";
import { dueDraft, dueMatchReminders, dueTeeTimes, isTimeZone, localNow } from "./reminders.ts";

const basis = { startDate: "2027-04-22", endDate: "2027-04-24", rounds: [
  { roundNumber: 1, dayNumber: 1, playDate: "2027-04-22", courseName: "Pinehurst No. 2" },
] } as never;
const members = ["p0", "p1", null, "p3", "p4"];

test("time zones and the trip's wall clock", () => {
  assert.equal(isTimeZone("America/Phoenix"), true);
  assert.equal(isTimeZone("Mars/Base"), false);
  assert.equal(isTimeZone("drop table"), false);
  // 2027-04-22 15:00 UTC = 08:00 in Phoenix (no daylight saving), 10:00 in Chicago (daylight saving).
  const at = new Date(Date.UTC(2027, 3, 22, 15, 0));
  assert.equal(localNow("America/Phoenix", at), "2027-04-22T08:00");
  assert.equal(localNow("America/Chicago", at), "2027-04-22T10:00");
});

test("a tee time 30 minutes out goes to its group's players (placed + in its matches), skipping no-account places", () => {
  const values = { dayCount: 3, teeTimes: { "0-0": ["08:30", "08:40"] }, teePlayers: { "0-0": { 0: [0, 2], 1: [4] } }, teeMatches: { "0-0": { 0: { a: [1], b: [null] } } } };
  const due = dueTeeTimes("t1", values, basis, members, "2027-04-22T08:00");
  assert.deepEqual(due, [{ key: "t1:0-0:0", players: ["p0", "p1"], round: 1, course: "Pinehurst No. 2", time: "8:30" }].map((d) => ({ ...d, key: `tee:${d.key}:2027-04-22T08:30` })));
});

test("tee times outside the window, or already past, aren't due", () => {
  const values = { dayCount: 3, teeTimes: { "0-0": ["08:30"] }, teePlayers: { "0-0": { 0: [0] } } };
  assert.deepEqual(dueTeeTimes("t1", values, basis, members, "2027-04-22T07:30"), [], "an hour out");
  assert.deepEqual(dueTeeTimes("t1", values, basis, members, "2027-04-22T08:15"), [], "15 minutes out");
  assert.deepEqual(dueTeeTimes("t1", values, basis, members, "2027-04-22T09:00"), [], "past");
  assert.equal(dueTeeTimes("t1", values, basis, members, "2027-04-22T07:56").length, 1, "34 minutes out");
});

test("the draft 15 minutes out", () => {
  const values = { teamSelection: "Draft", draftDate: "2027-04-21", draftTime: "19:00" };
  assert.deepEqual(dueDraft("t1", values, "2027-04-21T18:45"), { key: "draft:t1:2027-04-21T19:00", time: "7:00" });
  assert.equal(dueDraft("t1", values, "2027-04-21T18:30"), null, "30 minutes out");
  assert.equal(dueDraft("t1", values, "2027-04-21T19:05"), null, "started");
  assert.equal(dueDraft("t1", { ...values, teamSelection: "Random" }, "2027-04-21T18:45"), null, "no draft");
  assert.equal(dueDraft("t1", { draftDate: "2027-04-21" }, "2027-04-21T18:45"), null, "no time");
});

test("Start round: 'Tee time in 5 minutes' goes to the group 0–5 minutes before, never after", async () => {
  const { dueStartPrompts } = await import("./reminders.ts");
  const values = { dayCount: 3, teeTimes: { "0-0": ["08:30"] }, teePlayers: { "0-0": { 0: [0, 1] } } };
  assert.deepEqual(dueStartPrompts("t1", values, basis, members, "2027-04-22T08:25").map((d) => [d.key, d.players]), [["start:t1:0-0:0:2027-04-22T08:30", ["p0", "p1"]]]);
  assert.deepEqual(dueStartPrompts("t1", values, basis, members, "2027-04-22T08:24"), [], "6 minutes out");
  assert.deepEqual(dueStartPrompts("t1", values, basis, members, "2027-04-22T08:30"), [], "tee time now");
  assert.equal(dueTeeTimes("t1", values, basis, members, "2027-04-22T08:00")[0].key, "tee:t1:0-0:0:2027-04-22T08:30", "30-minute reminder unchanged");
});

test("matches not picked: 6 PM the night before, then 3 hours before the first tee time; none once picked or started", () => {
  const values = { dayCount: 3, localCompetitionType: { team: "2 Teams" }, teeTimes: { "0-0": ["08:40", "08:30"] } };
  assert.deepEqual(dueMatchReminders("t1", values, basis, "2027-04-21T17:55"), []);
  assert.deepEqual(dueMatchReminders("t1", values, basis, "2027-04-21T18:00"), [{ key: "matches:t1:0-0:tomorrow", round: 1, course: "Pinehurst No. 2", when: "tomorrow" }]);
  assert.equal(dueMatchReminders("t1", values, basis, "2027-04-22T05:30")[0].key, "matches:t1:0-0:today");
  assert.deepEqual(dueMatchReminders("t1", values, basis, "2027-04-22T08:30"), [], "round started");
  assert.deepEqual(dueMatchReminders("t1", { ...values, completedMatchDrafts: ["0-0"] }, basis, "2027-04-22T06:00"), [], "matches picked");
  assert.deepEqual(dueMatchReminders("t1", { ...values, localCompetitionType: { team: null } }, basis, "2027-04-22T06:00"), [], "no teams");
  assert.deepEqual(dueMatchReminders("t1", { ...values, compFormats: { "0-0": { matchType: "Stroke Play" } } }, basis, "2027-04-22T06:00"), [], "not match play");
  // No tee time: 8:00 AM that day.
  const noTee = { dayCount: 3, localCompetitionType: { team: "2 Teams" } };
  assert.equal(dueMatchReminders("t1", noTee, basis, "2027-04-22T07:55")[0].when, "tomorrow");
  assert.equal(dueMatchReminders("t1", noTee, basis, "2027-04-22T08:00")[0].when, "today");
});

test("matches not picked: nothing when the team is won on strokes (no matches)", () => {
  const values = { dayCount: 3, localCompetitionType: { team: "2 Teams" }, teeTimes: { "0-0": ["08:30"] } };
  assert.equal(dueMatchReminders("t1", values, basis, "2027-04-21T18:00").length, 1);
  assert.deepEqual(dueMatchReminders("t1", { ...values, teamWinBy: "strokes" }, basis, "2027-04-21T18:00"), []);
});
