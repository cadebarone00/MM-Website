import assert from "node:assert/strict";
import test from "node:test";
import { distanceMeters } from "@/lib/platform/golfGps/distance";
import { at, TEE } from "@/lib/platform/golfGps/shots/fixtures";
import { strokesFromShots } from "@/lib/platform/golfGps/shots/model";
import { parseHoleShots } from "@/lib/platform/golfGps/shots/parse";
import { flightPath, shotFlightInput } from "@/lib/platform/golfGps/shots/flight";
import { lineLength, pointOnLine, sampleHole } from "./sampleHole";

const YARD = 0.9144;
const ll = (p: { lat: number; lng: number }): [number, number] => [p.lng, p.lat];
// A straight hole due north, 400 yards: along = yards north of the tee, right (seen from the tee) = east.
const STRAIGHT: [number, number][] = [ll(TEE), ll(at(200, 0)), ll(at(400, 0))];
const L = 400 * YARD;
const close = (a: { lat: number; lng: number }, b: { lat: number; lng: number }, what: string) =>
  assert.ok(distanceMeters(a, b) <= 1, `${what}: ${distanceMeters(a, b).toFixed(2)} m off`);
const spot = (alongM: number, rightM: number) => at(alongM / YARD, rightM / YARD);

test("five shots, five strokes, holed, and it passes the parser as hole 18", () => {
  const hole = sampleHole(STRAIGHT, 18);
  assert.equal(hole.shots.length, 5);
  assert.equal(strokesFromShots(hole.shots), 5);
  assert.equal(hole.hole, 18);
  assert.equal(hole.ending, "holed");
  assert.deepEqual(parseHoleShots(JSON.parse(JSON.stringify(hole))), hole);
  assert.deepEqual(hole.tee, TEE);
  assert.deepEqual(hole.shots[4], { end: hole.pin, lie: "green", holed: true });
  // Shots 4 and 5 are putts (played from a green lie): no height, they roll.
  assert.equal(shotFlightInput(hole, 3)?.roll, true);
  assert.equal(shotFlightInput(hole, 4)?.roll, true);
  assert.equal(shotFlightInput(hole, 2)?.roll, false);
  assert.ok(flightPath(shotFlightInput(hole, 0)!).length > 2);
});

test("each finish is where it should be along and beside the line (within 1 m)", () => {
  const [one, two, three, four] = sampleHole(STRAIGHT, 18).shots;
  assert.ok(Math.abs(lineLength(STRAIGHT) - L) < 1);
  close(one.end!, spot(L * 0.62, 12), "driver: 62% down, 12 m right");
  close(two.end!, spot(L - 18, -6), "7 iron: 18 m short, 6 m left");
  close(three.end!, spot(L + 4, 2), "wedge: 4 m past, 2 m right");
  close(four.end!, spot(L - 0.6, 0), "putt: 0.6 m short");
  assert.deepEqual([one.club, two.club, three.club], ["Driver", "7 Iron", "SW"]);
  assert.deepEqual([one.lie, two.lie, three.lie, four.lie], ["rough", "fairway", "green", "green"]);
  assert.deepEqual([one.apexFeet, two.apexFeet, three.apexFeet], [98, 88, 55]);
  assert.deepEqual([one.curve, two.curve, three.curve], [-0.6, 0.35, 0]);
});

test("a dogleg is walked by distance, and right is right of the leg it is on", () => {
  // 200 yards north, then 150 yards east: right on the second leg is south.
  const dogleg: [number, number][] = [ll(TEE), ll(at(200, 0)), ll(at(200, 150))];
  close(pointOnLine(dogleg, 250 * YARD, 10), at(200 - 10 / YARD, 50), "50 yards into the east leg, 10 m right (south)");
  close(pointOnLine(dogleg, 100 * YARD, -5), at(100, -5 / YARD), "first leg, 5 m left (west)");
  const hole = sampleHole(dogleg, 18);
  assert.ok(Math.abs(distanceMeters(hole.shots[1].end!, hole.pin) - Math.hypot(18, 6)) < 1);
  assert.ok(parseHoleShots(hole));
});
