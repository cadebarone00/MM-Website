import assert from "node:assert/strict";
import { test } from "node:test";
import type { HoleCard } from "@/lib/platform/golfGps/shots/card";
import type { HoleShots } from "@/lib/platform/golfGps/shots/model";
import type { MyStats } from "./useRoundScoring.ts";
import { becomesManual, gpsStatsSoFar, movedShotDistance, statsWithHole } from "./gpsCard.ts";
import { sampleGpsCourse, sampleGpsDraft } from "./mockScoringServer.ts";

// Same shape as useRoundScoring's emptyStats (that module needs the app runtime).
const none = () => Array.from({ length: 18 }, () => null);
const emptyStats = (): MyStats => ({ putts: none(), fairways: none(), greens: none(), penalties: none() });

const tee = { lat: 30.6, lng: -96.3 };
const pin = { lat: 30.601, lng: -96.3 };
const card: HoleCard = { strokes: 5, putts: 2, fairway: "left", green: "center", penalties: { fairway: true, green: false } };

// A holed hole: tee shot, approach, two putts (the last holed) = 4 strokes.
const holed: HoleShots = {
  hole: 4, tee, pin, ending: "holed",
  shots: [
    { end: { lat: 30.6004, lng: -96.3 }, lie: "fairway" },
    { end: { lat: 30.6009, lng: -96.3 }, lie: "green" },
    { end: { lat: 30.60095, lng: -96.3 }, lie: "green" },
    { end: pin, lie: "green", holed: true },
  ],
};

test("statsWithHole fills putts, fairway, green and penalties at the hole only", () => {
  const before = emptyStats();
  before.putts[2] = 1;
  const after = statsWithHole(before, 3, card);
  assert.equal(after.putts[3], 2);
  assert.equal(after.fairways[3], "left");
  assert.equal(after.greens[3], "center");
  assert.deepEqual(after.penalties[3], { fairway: true, green: false });
  assert.equal(after.putts[2], 1);
  assert.equal(after.fairways[2], null);
  assert.equal(after.penalties[4], null);
});

test("statsWithHole does not change its input", () => {
  const before = emptyStats();
  const copy = JSON.parse(JSON.stringify(before));
  statsWithHole(before, 3, card);
  assert.deepEqual(before, copy);
});

test("becomesManual: a finished GPS hole with a different typed score", () => {
  assert.equal(becomesManual(holed, 5), true);
});

test("becomesManual: false when the typed score matches the dots", () => {
  assert.equal(becomesManual(holed, 4), false);
});

test("becomesManual: false when the hole is already manual", () => {
  assert.equal(becomesManual({ ...holed, manual: true }, 5), false);
});

test("becomesManual: false with no saved shots", () => {
  assert.equal(becomesManual(undefined, 5), false);
});

test("becomesManual: false while the hole is in progress", () => {
  assert.equal(becomesManual({ ...holed, ending: null, shots: holed.shots.slice(0, 2) }, 5), false);
});

test("becomesManual: a picked-up hole compares with its typed score", () => {
  const picked: HoleShots = { ...holed, ending: "picked_up", shots: holed.shots.slice(0, 2), typedStrokes: 6 };
  assert.equal(becomesManual(picked, 6), false);
  assert.equal(becomesManual(picked, 7), true);
});

test("becomesManual: false when the score is cleared", () => {
  assert.equal(becomesManual(holed, null), false);
});

test("movedShotDistance: yards to the pin from the dragged spot for a shot off the green", () => {
  // 0.0005 degrees of latitude is about 55.6 m, about 61 yards.
  const d = movedShotDistance(holed, 0, { lat: pin.lat - 0.0005, lng: pin.lng });
  assert.deepEqual(d, { value: 61, unit: "yd" });
});

test("movedShotDistance: feet when the moved shot is a putt (stored lie green)", () => {
  const d = movedShotDistance(holed, 1, { lat: pin.lat - 0.00005, lng: pin.lng });
  assert.deepEqual(d, { value: 18, unit: "ft" });
});

test("movedShotDistance: a fringe shot stays in yards even close to the pin", () => {
  const fringe: HoleShots = { ...holed, shots: [{ end: { lat: pin.lat - 0.00005, lng: pin.lng }, lie: "fringe" }] };
  assert.equal(movedShotDistance(fringe, 0, { lat: pin.lat - 0.00005, lng: pin.lng }).unit, "yd");
});

test("stats so far: fairways, greens, putts and putt lengths come from the submitted holes' shots", () => {
  const course = sampleGpsCourse("sim", Array.from({ length: 18 }, () => 4));
  const none = gpsStatsSoFar([sampleGpsDraft(1, "on_green")], course);
  assert.deepEqual([none.holes, none.firstPutt], [0, null], "a hole still being played doesn't count");
  const stats = gpsStatsSoFar([sampleGpsDraft(1, "rundown"), sampleGpsDraft(2, "picked_up")], course);
  assert.equal(stats.holes, 2);
  assert.deepEqual(stats.fairways, [2, 2]);
  assert.deepEqual(stats.greens, [1, 2]);
  assert.equal(stats.putts, 2);
  assert.deepEqual([stats.firstPutt, stats.longestMade], [13, 11]);
});
