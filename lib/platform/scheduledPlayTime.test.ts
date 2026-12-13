import { test } from "node:test";
import assert from "node:assert/strict";
import { scheduledPlayInstant, scheduledPlayState } from "./scheduledPlayTime.ts";

test("a selected local day and time round-trip through an instant", () => {
  const value = scheduledPlayInstant("2027-04-13", "09:30");
  assert.ok(value);
  const date = new Date(value);
  assert.equal(date.getFullYear(), 2027);
  assert.equal(date.getMonth(), 3);
  assert.equal(date.getDate(), 13);
  assert.equal(date.getHours(), 9);
  assert.equal(date.getMinutes(), 30);
});

test("invalid calendar dates and times are rejected", () => {
  for (const [day, time] of [["2027-02-29", "09:30"], ["2027-13-01", "09:30"], ["2027-01-01", "24:00"], ["bad", "09:30"]]) assert.equal(scheduledPlayInstant(day, time), null);
});

test("a daylight-saving time that never occurs is rejected", () => {
  const previous = process.env.TZ;
  try {
    process.env.TZ = "America/Chicago";
    assert.equal(scheduledPlayInstant("2027-03-14", "02:30"), null);
    assert.ok(scheduledPlayInstant("2027-03-14", "03:30"));
  } finally {
    if (previous === undefined) delete process.env.TZ; else process.env.TZ = previous;
  }
});

test("Now, future and expired schedule choices are distinct", () => {
  const now = Date.parse("2027-01-01T12:00:00Z");
  assert.equal(scheduledPlayState(null, now), "now");
  assert.equal(scheduledPlayState("2027-01-01T12:01:00Z", now), "upcoming");
  assert.equal(scheduledPlayState("2027-01-01T12:00:00Z", now), "invalid");
  assert.equal(scheduledPlayState("not a date", now), "invalid");
});
