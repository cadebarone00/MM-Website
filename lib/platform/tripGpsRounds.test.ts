import { test } from "node:test";
import assert from "node:assert/strict";
import { gpsRound, gpsRoundOn, gpsRoundValues, gpsRounds, gpsSwitchValues, pinSetterWarning } from "./tripGpsRounds.ts";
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
test("GPS per round: a saved list picks the rounds; empty or missing = every covered round", () => {
  const two = { ...values, compFormats: {}, pickedCourses: { ...values.pickedCourses, "1-0": { name: "Pete Dye", ref: "maroon:aaa" } } };
  assert.deepEqual(gpsRounds(two, basis, list).map((r) => r.key), ["0-0", "0-1", "1-0"]);
  assert.equal(gpsRound(two, basis, list, 2)?.key, "0-1", "old trip, no list: on");
  const picked = { ...two, gpsOnRounds: { "0-0": true } };
  assert.equal(gpsRound(picked, basis, list, 1)?.key, "0-0");
  assert.equal(gpsRound(picked, basis, list, 2), null, "not in the list: off");
  assert.equal(gpsRoundOn({ ...two, gpsOnRounds: {} }, "1-0"), true);
  assert.equal(gpsRoundOn({ ...picked, gpsScoring: false }, "0-0"), false);
});
test("one round's Scoring Type turns GPS on or off for that round only", () => {
  const covered = ["0-0", "0-1", "1-0"];
  // An old trip with every round on: taking one off keeps the others on.
  assert.deepEqual(gpsRoundValues({ gpsScoring: true }, covered, "0-1", false), { gpsScoring: true, gpsOnRounds: { "0-0": true, "1-0": true } });
  // GPS off for the trip: turning it on for one round turns the trip's switch on, with shared tees and pins.
  assert.deepEqual(gpsRoundValues({ gpsScoring: false }, covered, "1-0", true), { gpsScoring: true, gpsOnRounds: { "1-0": true }, teesAndPins: "setters" });
  // The last one off turns the trip's switch off.
  assert.deepEqual(gpsRoundValues({ gpsScoring: true, gpsOnRounds: { "1-0": true } }, covered, "1-0", false), { gpsScoring: false, gpsOnRounds: {} });
  assert.equal(validSetup(gpsRoundValues({ gpsScoring: false }, covered, "1-0", true)), true);
  assert.equal(validSetup({ gpsOnRounds: { "0-0": "yes" } }), false);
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
