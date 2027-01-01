import assert from "node:assert/strict";
import test from "node:test";
import { distanceMeters } from "../distance";
import { APEX_MAX_FEET, APEX_MIN_FEET, CLUBS, CURVE_START_DEGREES, DEFAULT_CLUBS, curveLabel, flightPath, guessApexFeet, shotFlightInput, stockApexFeet } from "./flight";
import { PIN, TEE, at, holeOf } from "./fixtures";

const FOOT = 0.3048;
const degrees = (radians: number) => (radians * 180) / Math.PI;

test("the clubs, in the owner's order, and the slider limits", () => {
  assert.ok(DEFAULT_CLUBS.every((c) => CLUBS.includes(c)));
  assert.deepEqual([...DEFAULT_CLUBS], ["Driver", "3 Wood", "5 Wood", "Hybrid", "3 Iron", "4 Iron", "5 Iron", "6 Iron", "7 Iron", "8 Iron", "9 Iron", "PW", "GW", "SW", "LW"]);
  assert.equal(APEX_MIN_FEET, 5);
  assert.equal(APEX_MAX_FEET, 150);
  assert.equal(CURVE_START_DEGREES, 8);
});

test("every club's stock apex is inside the height slider", () => {
  for (const club of CLUBS) {
    const apex = stockApexFeet(club);
    assert.ok(Number.isFinite(apex) && apex >= APEX_MIN_FEET && apex <= APEX_MAX_FEET, `${club} ${apex}`);
  }
  assert.equal(stockApexFeet("Driver"), 95);
});

test("the path starts exactly on the start and finishes exactly on the end", () => {
  for (const input of [
    { lengthMeters: 150, apexFeet: 90, curve: 0.7, roll: false },
    { lengthMeters: 220, apexFeet: null, curve: null, roll: false },
    { lengthMeters: 6, apexFeet: null, curve: null, roll: true },
  ]) {
    const path = flightPath(input);
    assert.equal(path.length, 49);
    assert.deepEqual(path[0], { along: 0, side: 0, up: 0 });
    assert.deepEqual(path[path.length - 1], { along: input.lengthMeters, side: 0, up: 0 });
  }
  assert.equal(flightPath({ lengthMeters: 100, apexFeet: 50, curve: 0, roll: false }, 10).length, 11);
});

test("height peaks at the apex a little past halfway", () => {
  const path = flightPath({ lengthMeters: 150, apexFeet: 100, curve: 0, roll: false });
  const top = path.reduce((best, p) => (p.up > best.up ? p : best));
  assert.ok(Math.abs(top.up - 100 * FOOT) <= 100 * FOOT * 0.01, `apex ${top.up}`);
  assert.ok(top.along >= 150 * 0.45 && top.along <= 150 * 0.65, `peak at ${top.along}`);
  assert.ok(path.every((p) => p.up >= 0));
});

test("a negative curve starts left, then comes back to the line", () => {
  const path = flightPath({ lengthMeters: 150, apexFeet: 90, curve: -1, roll: false });
  assert.ok(path[1].side < 0 && path[12].side < 0 && path[24].side < 0);
  assert.equal(path[path.length - 1].side, 0);
  const right = flightPath({ lengthMeters: 150, apexFeet: 90, curve: 0.5, roll: false });
  assert.ok(right[1].side > 0);
  assert.ok(flightPath({ lengthMeters: 150, apexFeet: 90, curve: 0, roll: false }).every((p) => p.side === 0));
});

test("the ball leaves the line at curve times 8 degrees", () => {
  for (const curve of [-1, -0.5, 0.25, 1]) {
    const [a, b] = flightPath({ lengthMeters: 150, apexFeet: 90, curve, roll: false });
    const off = degrees(Math.atan2(b.side - a.side, b.along - a.along));
    assert.ok(Math.abs(off - curve * 8) <= 0.5, `curve ${curve}: ${off}`);
  }
});

test("a roll stays on the ground and on the line", () => {
  const path = flightPath({ lengthMeters: 8, apexFeet: 120, curve: 1, roll: true });
  assert.ok(path.every((p) => p.up === 0 && p.side === 0));
});

test("no saved apex: a height guessed from the length", () => {
  assert.ok(Math.abs(guessApexFeet(150 * 0.9144) - 150 / 2.2) < 1e-9);
  assert.equal(guessApexFeet(1), 5);
  assert.equal(guessApexFeet(400), 110);
  const path = flightPath({ lengthMeters: 150 * 0.9144, apexFeet: null, curve: null, roll: false });
  const top = Math.max(...path.map((p) => p.up));
  assert.ok(Math.abs(top - (150 / 2.2) * FOOT) <= (150 / 2.2) * FOOT * 0.01);
  assert.ok(path.every((p) => p.side === 0));
});

test("curveLabel", () => {
  assert.equal(curveLabel(null), "Straight");
  assert.equal(curveLabel(0), "Straight");
  assert.equal(curveLabel(0.04), "Straight");
  assert.equal(curveLabel(-0.04), "Straight");
  assert.equal(curveLabel(-0.3), "Starts left");
  assert.equal(curveLabel(0.3), "Starts right");
});

test("shotFlightInput: a tee shot with its saved details", () => {
  const end = at(250, 0);
  const hole = holeOf([{ end, lie: "fairway", club: "Driver", apexFeet: 98, curve: -0.4 }]);
  assert.deepEqual(shotFlightInput(hole, 0), { lengthMeters: distanceMeters(TEE, end), apexFeet: 98, curve: -0.4, roll: false });
});

test("shotFlightInput: an old shot with no details flies straight on a guessed height", () => {
  const hole = holeOf([{ end: at(250, 0), lie: "fairway" }]);
  assert.deepEqual(shotFlightInput(hole, 0), { lengthMeters: distanceMeters(TEE, at(250, 0)), apexFeet: null, curve: null, roll: false });
});

test("shotFlightInput: a putt rolls from the green", () => {
  const onGreen = at(345, 0);
  const hole = holeOf([{ end: at(250, 0), lie: "fairway" }, { end: onGreen, lie: "green" }, { end: PIN, lie: "green", holed: true }]);
  const putt = shotFlightInput(hole, 2);
  assert.equal(putt?.roll, true);
  assert.equal(putt?.lengthMeters, distanceMeters(onGreen, PIN));
  assert.equal(shotFlightInput(hole, 1)?.roll, false);
});

test("shotFlightInput: a lost ball (no spot) and a missing shot have no flight", () => {
  const hole = holeOf([{ end: null, lie: null, penalty: 1, replay: true }, { end: at(240, 0), lie: "fairway" }]);
  assert.equal(shotFlightInput(hole, 0), null);
  assert.equal(shotFlightInput(hole, 5), null);
  // The replayed shot is played from the tee again.
  assert.equal(shotFlightInput(hole, 1)?.lengthMeters, distanceMeters(TEE, at(240, 0)));
});

test("shotFlightInput: the shot after a penalty drop starts on the drop spot", () => {
  const drop = at(200, 10);
  const end = at(330, 0);
  const hole = holeOf([{ end: at(210, 25), lie: "water", penalty: 1, drop, dropLie: "rough", apexFeet: 80, curve: 0.2 }, { end, lie: "rough" }]);
  // The penalty shot itself still flew to where it went in.
  assert.deepEqual(shotFlightInput(hole, 0), { lengthMeters: distanceMeters(TEE, at(210, 25)), apexFeet: 80, curve: 0.2, roll: false });
  assert.deepEqual(shotFlightInput(hole, 1), { lengthMeters: distanceMeters(drop, end), apexFeet: null, curve: null, roll: false });
});
