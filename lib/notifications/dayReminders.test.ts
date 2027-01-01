import { test } from "node:test";
import assert from "node:assert/strict";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import { dueDayReminders } from "./dayReminders.ts";

const ROUNDS = [{ roundNumber: 1, dayNumber: 1, playDate: "2027-01-06", courseName: "Stadium" }, { roundNumber: 2, dayNumber: 2, playDate: "2027-01-07", courseName: "Dunes" }];
const basis = { startDate: "2027-01-06", endDate: "2027-01-07", rounds: ROUNDS } as unknown as SetupBasis;
const slots = tripSchedule({}, basis).slots;
const [one, two] = slots;
const kinds = (values: Record<string, unknown>, now: string) => dueDayReminders("t", values, basis, now).map((r) => `${r.kind}:${r.day}`);

test("Start Day: on the golf day, from an hour before the first tee time", () => {
  const values = { compStarted: true, teeTimes: { [one.key]: ["09:30", "09:40"] } };
  assert.deepEqual(kinds(values, "2027-01-06T08:29"), []);
  assert.deepEqual(kinds(values, "2027-01-06T08:30"), ["startDayReminder:1"]);
  assert.deepEqual(kinds(values, "2027-01-05T12:00"), [], "not the day before");
});

test("Start Day with no tee time set: from 7:00 AM", () => {
  assert.deepEqual(kinds({}, "2027-01-06T06:59"), []);
  assert.deepEqual(kinds({}, "2027-01-06T07:00"), ["startDayReminder:1"]);
});

test("a started day gets no Start Day reminder; an ended trip comp gets none at all", () => {
  assert.deepEqual(kinds({ daysStarted: { [String(one.day)]: true } }, "2027-01-06T12:00"), []);
  assert.deepEqual(kinds({ compEnded: true }, "2027-01-06T12:00"), []);
});

test("End Day: every round ended and the day still open at 8:00 PM, or the next morning", () => {
  const values = { daysStarted: { [String(one.day)]: true }, roundsFinal: { [one.key]: true } };
  assert.deepEqual(kinds(values, "2027-01-06T19:59"), []);
  assert.deepEqual(kinds(values, "2027-01-06T20:00"), ["endDayReminder:1"]);
  // Forgot last night: the next morning both are due, in order (end yesterday, then start today).
  assert.deepEqual(kinds(values, "2027-01-07T07:30"), ["endDayReminder:1", "startDayReminder:2"]);
  assert.deepEqual(kinds({ ...values, daysEnded: { [String(one.day)]: true } }, "2027-01-06T21:00"), []);
});

test("End Day is not nudged while a round is still open", () => {
  assert.deepEqual(kinds({ daysStarted: { [String(one.day)]: true }, roundsFinal: {} }, "2027-01-06T21:00"), []);
});

test("each reminder has its own once-only key per day", () => {
  const due = dueDayReminders("trip-1", { daysStarted: { [String(one.day)]: true }, roundsFinal: { [one.key]: true } }, basis, "2027-01-07T07:30");
  assert.deepEqual(due.map((r) => r.key), [`end-day-remind:trip-1:${one.day}`, `start-day-remind:trip-1:${two.day}`]);
});
