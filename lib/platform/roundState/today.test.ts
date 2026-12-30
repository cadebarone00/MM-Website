import { test } from "node:test";
import assert from "node:assert/strict";
import { tripDate } from "./today.ts";

const evening = new Date("2027-01-07T04:30:00Z"); // 8:30 PM Pacific and 10:30 PM Central on Jan 6

test("the date is the trip's own, not the server's UTC date", () => {
  assert.equal(tripDate("America/Los_Angeles", evening), "2027-01-06");
  assert.equal(tripDate("Pacific/Honolulu", new Date("2027-01-07T09:00:00Z")), "2027-01-06"); // 11 PM Hawaii, already Jan 7 in Central
  assert.equal(tripDate("Europe/London", evening), "2027-01-07");
});

test("no zone, or a bad one, is Central and never throws", () => {
  assert.equal(tripDate(null, evening), "2027-01-06");
  assert.equal(tripDate("Not/AZone", evening), "2027-01-06");
  assert.equal(tripDate("", evening), "2027-01-06");
  assert.equal(tripDate(undefined, new Date("2027-01-07T06:30:00Z")), "2027-01-07"); // 12:30 AM Central
});
