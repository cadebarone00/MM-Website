import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarEventFor, zonedInstant } from "./tripCalendar.ts";

test("a Pinehurst 8:30 tee time is 8:30 New York time wherever the phone is", () => {
  assert.equal(zonedInstant("2027-04-10T08:30", "America/New_York").toISOString(), "2027-04-10T12:30:00.000Z"); // EDT = UTC-4
  assert.equal(zonedInstant("2027-01-10T08:30", "America/New_York").toISOString(), "2027-01-10T13:30:00.000Z"); // EST = UTC-5
  assert.equal(zonedInstant("2027-04-10T08:30", "America/Phoenix").toISOString(), "2027-04-10T15:30:00.000Z"); // no DST
});

test("an unknown zone falls back to the phone's own time instead of crashing", () => {
  const d = zonedInstant("2027-04-10T08:30", "Not/AZone");
  assert.equal(d.getHours(), 8);
  assert.equal(d.getMinutes(), 30);
});

test("tee time: 5 hours, the course as the place, trip name in the notes", () => {
  const e = calendarEventFor({ kind: "teeTime", title: "Pinehurst No. 2", detail: "Round 1", startsAt: "2027-04-10T08:30" }, "America/New_York", { tripName: "The Maroon" });
  assert.equal(e.allDay, false);
  assert.equal(e.endDate.getTime() - e.startDate.getTime(), 5 * 3_600_000);
  assert.equal(e.location, "Pinehurst No. 2");
  assert.equal(e.notes, "Round 1\nThe Maroon on Balata");
  assert.equal(e.timeZone, "America/New_York");
});

test("flight uses its landing time; tee time TBD is all day", () => {
  const f = calendarEventFor({ kind: "flight", title: "AA1234 · RDU → DFW", startsAt: "2027-04-09T07:00", endsAt: "2027-04-09T09:10" }, null);
  assert.equal(f.endDate.getTime() - f.startDate.getTime(), 130 * 60_000);
  const tbd = calendarEventFor({ kind: "teeTime", title: "Pinehurst No. 4", startsAt: "2027-04-11T07:00", timeTbd: true }, null);
  assert.equal(tbd.allDay, true);
});

test("an end before the start is ignored (default length instead)", () => {
  const e = calendarEventFor({ kind: "dining", title: "Dinner", startsAt: "2027-04-10T19:00", endsAt: "2027-04-10T18:00" }, null);
  assert.equal(e.endDate.getTime() - e.startDate.getTime(), 2 * 3_600_000);
});
