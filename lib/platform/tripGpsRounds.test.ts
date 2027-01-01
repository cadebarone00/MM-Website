import { test } from "node:test";
import assert from "node:assert/strict";
import { gpsRound, gpsRounds, gpsSwitchValues, pinSetterWarning } from "./tripGpsRounds.ts";
import { validSetup, type SetupBasis } from "./savedTripSetup.ts";

const list = { "aaa": "pete-dye", "bbb": "arnold-palmer" };
const basis: SetupBasis = { startDate: "2027-01-06", endDate: "2027-01-07", rounds: [] };
const values = {
  dayCount: 2, golfOnArrival: true, golfOnDeparture: true, roundsPerDay: { 0: 2, 1: 1 }, gpsScoring: true,
  pickedCourses: { "0-0": { name: "Pete Dye", ref: "maroon:aaa" }, "0-1": { name: "Arnold Palmer", ref: "maroon:bbb" }, "1-0": { name: "Other", ref: "maroon:zzz" } },
  compFormats: { "0-1": { format: "Alternate Shot" } }, teeTimes: { "0-0": ["08:10", "08:00"] }, gpsRequiredRounds: { "0-0": true },
};
test("covers only rounds on a 3D course where everyone plays their own ball", () => {
  assert.deepEqual(gpsRounds(values, basis, list).map((r) => [r.key, r.number, r.folder, r.required]), [["0-0", 1, "pete-dye", true]]);
  assert.equal(gpsRound({ ...values, gpsScoring: false }, basis, list, 1), null);
  assert.equal(gpsRound(values, basis, list, 2), null);
  assert.deepEqual(gpsRounds(values, basis, null), [], "no list, no button");
});
test("the settings are accepted, and bad ones are not", () => {
  assert.equal(validSetup({ ...gpsSwitchValues(true), gpsRequiredRounds: { "0-0": true } }), true);
  assert.equal(validSetup({ gpsScoring: "yes" }), false);
  assert.equal(validSetup({ gpsRequiredRounds: { "0-0": 1 } }), false);
});
test("the warning comes in the hour before the first tee time, only with no pin setters", () => {
  const at = (now: string, extra = {}) => pinSetterWarning("t", { ...values, ...extra }, basis, list, now);
  assert.equal(at("2027-01-06T06:59"), null);
  assert.deepEqual(at("2027-01-06T07:00"), { key: "pinsetters:t:0-0", round: 1, time: "8:00 AM" });
  assert.equal(at("2027-01-06T08:00"), null, "already teed off");
  assert.equal(at("2027-01-06T07:30", { pinSetters: ["x"] }), null);
  assert.equal(at("2027-01-06T07:30", { gpsScoring: false }), null);
  assert.equal(at("2027-01-06T07:30", { teeTimes: {} }), null, "no tee time, no warning");
});
