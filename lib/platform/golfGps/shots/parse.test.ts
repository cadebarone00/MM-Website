import assert from "node:assert/strict";
import test from "node:test";
import { MAX_SHOTS_PER_HOLE, parseHoleShots } from "./parse";

const tee = { lat: 33.8, lng: -116.4 };
const pin = { lat: 33.801, lng: -116.401 };
const valid = () => ({
  hole: 3, tee, pin, ending: "holed",
  shots: [
    { end: { lat: 33.8005, lng: -116.4005 }, lie: "fairway" },
    { end: pin, lie: "green", holed: true },
  ],
});
const hole = (over: Record<string, unknown>) => ({ ...valid(), ...over });
const shot = (over: Record<string, unknown>) => hole({ shots: [{ end: { lat: 33.8005, lng: -116.4005 }, lie: "fairway", ...over }] });

test("a valid hole round-trips unchanged", () => {
  assert.deepEqual(parseHoleShots(valid()), valid());
});
test("a hole with every optional field round-trips", () => {
  const full = hole({
    typedStrokes: 5, manual: true, ending: "picked_up",
    shots: [{ end: null, lie: null, penalty: 2, replay: true, surface: "trees", drop: tee, dropLie: "rough", holed: false }],
  });
  assert.deepEqual(parseHoleShots(full), full);
});
test("unknown keys on the hole and on a shot are dropped", () => {
  const got = parseHoleShots({ ...valid(), extra: 1, shots: [{ end: null, lie: null, sneaky: "x" }] });
  assert.deepEqual(got, { hole: 3, tee, pin, ending: "holed", shots: [{ end: null, lie: null }] });
});
test("refuses a bad hole number", () => {
  for (const n of [0, 19, 1.5, "3", NaN]) assert.equal(parseHoleShots(hole({ hole: n })), null);
});
test("refuses a missing or bad tee or pin", () => {
  for (const key of ["tee", "pin"]) {
    for (const bad of [undefined, null, {}, { lat: NaN, lng: 1 }, { lat: Infinity, lng: 1 }, { lat: 91, lng: 1 }, { lat: 1, lng: 181 }, { lat: 0, lng: 0 }, { lat: "1", lng: 1 }])
      assert.equal(parseHoleShots(hole({ [key]: bad })), null, `${key} ${JSON.stringify(bad)}`);
  }
});
test("refuses non-objects", () => {
  for (const raw of [null, undefined, 5, "x", []]) assert.equal(parseHoleShots(raw), null);
});
test("refuses shots that is not an array, or too many", () => {
  assert.equal(parseHoleShots(hole({ shots: "no" })), null);
  assert.equal(parseHoleShots(hole({ shots: undefined })), null);
  const one = { end: null, lie: null };
  assert.equal(MAX_SHOTS_PER_HOLE, 30);
  assert.notEqual(parseHoleShots(hole({ shots: Array(30).fill(one) })), null);
  assert.equal(parseHoleShots(hole({ shots: Array(31).fill(one) })), null);
});
test("refuses a bad shot", () => {
  assert.equal(parseHoleShots(shot({ lie: "moon" })), null);
  assert.equal(parseHoleShots(shot({ end: null, lie: "fairway" })), null);
  assert.equal(parseHoleShots(shot({ end: { lat: 0, lng: 0 } })), null);
  assert.equal(parseHoleShots(shot({ penalty: 3 })), null);
  assert.equal(parseHoleShots(shot({ surface: "lava" })), null);
  assert.equal(parseHoleShots(shot({ replay: "yes" })), null);
  assert.equal(parseHoleShots(shot({ holed: 1 })), null);
  assert.equal(parseHoleShots(shot({ drop: { lat: 0, lng: 0 } })), null);
  assert.equal(parseHoleShots(shot({ dropLie: "moon" })), null);
  assert.equal(parseHoleShots(hole({ shots: [null] })), null);
});
test("refuses a bad ending, typedStrokes or manual", () => {
  assert.equal(parseHoleShots(hole({ ending: "done" })), null);
  assert.equal(parseHoleShots(hole({ typedStrokes: 0 })), null);
  assert.equal(parseHoleShots(hole({ typedStrokes: 2.5 })), null);
  assert.equal(parseHoleShots(hole({ manual: "yes" })), null);
});
test("a null ending is fine", () => {
  assert.equal(parseHoleShots(hole({ ending: null }))?.ending, null);
});
test("keeps the later-project fields when valid", () => {
  const extra = { club: "PW", flight: "low", shape: "draw", curveYards: 5, miss: "high" };
  assert.deepEqual(parseHoleShots(shot(extra))?.shots[0], { end: { lat: 33.8005, lng: -116.4005 }, lie: "fairway", ...extra });
});
test("drops the later-project fields when the wrong type", () => {
  const got = parseHoleShots(shot({ club: 7, flight: "sky", shape: 1, curveYards: "5", miss: "left" }));
  assert.deepEqual(got?.shots[0], { end: { lat: 33.8005, lng: -116.4005 }, lie: "fairway" });
  assert.equal(parseHoleShots(shot({ curveYards: Infinity }))?.shots[0].curveYards, undefined);
});
test("keeps the shot details apexFeet (5 to 150) and curve (-1 to 1)", () => {
  const got = parseHoleShots(shot({ club: "7 Iron", apexFeet: 92.5, curve: -0.35 }))?.shots[0];
  assert.deepEqual(got, { end: { lat: 33.8005, lng: -116.4005 }, lie: "fairway", club: "7 Iron", apexFeet: 92.5, curve: -0.35 });
  assert.equal(parseHoleShots(shot({ apexFeet: 5 }))?.shots[0].apexFeet, 5);
  assert.equal(parseHoleShots(shot({ apexFeet: 150 }))?.shots[0].apexFeet, 150);
  assert.equal(parseHoleShots(shot({ curve: -1 }))?.shots[0].curve, -1);
  assert.equal(parseHoleShots(shot({ curve: 1 }))?.shots[0].curve, 1);
  assert.equal(parseHoleShots(shot({ curve: 0 }))?.shots[0].curve, 0);
});
test("drops (does not refuse) a bad apexFeet or curve", () => {
  for (const apexFeet of [4.9, 150.1, NaN, Infinity, "90", null]) {
    const got = parseHoleShots(shot({ apexFeet }));
    assert.notEqual(got, null);
    assert.equal(got?.shots[0].apexFeet, undefined, String(apexFeet));
  }
  for (const curve of [-1.01, 1.01, NaN, -Infinity, "0", null]) {
    const got = parseHoleShots(shot({ curve }));
    assert.notEqual(got, null);
    assert.equal(got?.shots[0].curve, undefined, String(curve));
  }
});
test("the biggest valid hole stays well under the 16 KB database limit", () => {
  const coordinate = { lat: -33.123456789012345, lng: -116.12345678901234 };
  const every = {
    end: coordinate, lie: "out_of_bounds", surface: "bushes", penalty: 2, replay: true, drop: coordinate, dropLie: "penalty_area", holed: false,
    club: "x".repeat(20), apexFeet: 123.45678901234567, curve: -0.12345678901234567, flight: "stock", shape: "straight", curveYards: -12.345678901234567, miss: "high",
  };
  const biggest = parseHoleShots(hole({ hole: 18, tee: coordinate, pin: coordinate, ending: "picked_up", typedStrokes: 30, manual: true, shots: Array(30).fill(every) }));
  assert.notEqual(biggest, null);
  assert.equal(biggest?.shots.length, 30);
  assert.equal(biggest?.shots[29].apexFeet, every.apexFeet);
  assert.ok(JSON.stringify(biggest).length < 14000, `${JSON.stringify(biggest).length}`);
});
test("a club longer than 20 characters is dropped", () => {
  assert.equal(parseHoleShots(shot({ club: "x".repeat(21) }))?.shots[0].club, undefined);
  assert.equal(parseHoleShots(shot({ club: "x".repeat(20) }))?.shots[0].club, "x".repeat(20));
});
