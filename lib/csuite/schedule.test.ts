import { test } from "node:test";
import assert from "node:assert/strict";
import { chicagoNow, dueSteps } from "./schedule.ts";

// The morning runs on Central time: facts at 6:30, the email at 7:00, each once per Central date (design section 4).

test("the date comes from Chicago, not UTC: 05:30 UTC on Dec 22 is still Dec 21 at 11:30 PM", () => {
  assert.deepEqual(chicagoNow(new Date("2026-12-22T05:30:00Z")), { date: "2026-12-21", minutes: 1410 });
});

test("summer time: 11:30 UTC on July 1 is 6:30 AM in Chicago", () => {
  assert.deepEqual(chicagoNow(new Date("2027-07-01T11:30:00Z")), { date: "2027-07-01", minutes: 390 });
});

const at = (hhmm: string) => new Date(`2026-12-22T${hhmm}:00-06:00`);
const none = { facts: false, email: false };

test("nothing is due before 6:30", () => assert.deepEqual(dueSteps(at("06:29"), none), []));
test("facts are due at 6:30", () => assert.deepEqual(dueSteps(at("06:30"), none), ["facts"]));
test("late timer: facts first, then the email", () => assert.deepEqual(dueSteps(at("07:05"), none), ["facts", "email"]));
test("facts done: only the email", () => assert.deepEqual(dueSteps(at("07:05"), { facts: true, email: false }), ["email"]));
test("both done: nothing", () => assert.deepEqual(dueSteps(at("07:05"), { facts: true, email: true }), []));
