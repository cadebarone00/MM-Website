import assert from "node:assert/strict";
import test from "node:test";
import { offsetByYards } from "../distance";
import { gpsStrokes, isWholeScore, pinDistance, shotStart, strokesFromShots, type HoleShots } from "./model";

const TEE = { lat: 33.8, lng: -116.4 };
const at = (north: number, east: number) => offsetByYards(TEE, north, east);
const PIN = at(350, 0);

test("strokes are shots plus penalty strokes", () => {
  assert.equal(strokesFromShots([{ end: at(240, 0), lie: "fairway" }, { end: at(340, 20), lie: "water", penalty: 1 }, { end: PIN, lie: "green", holed: true }]), 4);
  assert.equal(strokesFromShots([]), 0);
});
test("gpsStrokes: a holed hole's shots and penalties; a picked-up hole's typed score when it has one", () => {
  const base: HoleShots = { hole: 1, tee: TEE, pin: PIN, ending: "holed", shots: [{ end: at(240, 0), lie: "fairway" }, { end: at(340, 20), lie: "water", penalty: 1 }, { end: PIN, lie: "green", holed: true }] };
  assert.equal(gpsStrokes(base), 4);
  assert.equal(gpsStrokes({ ...base, ending: "picked_up", shots: base.shots.slice(0, 1), typedStrokes: 6 }), 6);
  assert.equal(gpsStrokes({ ...base, ending: "picked_up", shots: base.shots.slice(0, 2) }), 3, "no typed score yet: the dots");
});
test("pin distance is whole yards off the green and whole feet on it", () => {
  assert.deepEqual(pinDistance(at(262, 0), PIN, false), { value: 88, unit: "yd" });
  assert.deepEqual(pinDistance(at(348, 0), PIN, true), { value: 6, unit: "ft" });
});
test("shot 1 starts on the tee marker; each next shot starts where the last one stopped", () => {
  const hole: HoleShots = { hole: 1, tee: TEE, pin: PIN, ending: null, shots: [{ end: at(240, 0), lie: "fairway" }, { end: at(345, 0), lie: "green" }] };
  assert.deepEqual(shotStart(hole, 0), { point: TEE, lie: "tee" });
  assert.deepEqual(shotStart(hole, 1), { point: at(240, 0), lie: "fairway" });
});
test("after Lost / OB the next shot starts where that shot started", () => {
  const hole: HoleShots = { hole: 1, tee: TEE, pin: PIN, ending: null, shots: [{ end: null, lie: null, penalty: 1, replay: true }, { end: at(240, 0), lie: "fairway" }] };
  assert.deepEqual(shotStart(hole, 1), { point: TEE, lie: "tee" });
});
test("after a water drop the next shot starts at the drop spot, in the rough", () => {
  const hole: HoleShots = { hole: 1, tee: TEE, pin: PIN, ending: null, shots: [{ end: at(200, 30), lie: "water", penalty: 1, drop: at(190, 20) }, { end: at(340, 0), lie: "fairway" }] };
  assert.deepEqual(shotStart(hole, 1), { point: at(190, 20), lie: "rough" });
});
test("two replay shots in a row both start at the same spot", () => {
  const hole: HoleShots = { hole: 1, tee: TEE, pin: PIN, ending: null, shots: [{ end: null, lie: null, penalty: 1, replay: true }, { end: null, lie: null, penalty: 1, replay: true }, { end: at(240, 0), lie: "fairway" }] };
  assert.deepEqual(shotStart(hole, 1), { point: TEE, lie: "tee" });
  assert.deepEqual(shotStart(hole, 2), { point: TEE, lie: "tee" });
});
test("a drop starts on the lie the player placed it on", () => {
  const hole: HoleShots = { hole: 1, tee: TEE, pin: PIN, ending: null, shots: [{ end: at(200, 30), lie: "water", penalty: 1, drop: at(190, 20), dropLie: "fairway" }, { end: at(340, 0), lie: "fairway" }] };
  assert.deepEqual(shotStart(hole, 1), { point: at(190, 20), lie: "fairway" });
});
test("isWholeScore accepts whole numbers of 1 or more only", () => {
  assert.deepEqual([4, 1, 0, 2.5, NaN, -1, null, undefined].map(isWholeScore), [true, true, false, false, false, false, false, false]);
});
