import assert from "node:assert/strict";
import test from "node:test";
import { shotgunOpensOn, startChoiceOf, startHoleNote, startHoleTitle, stepShotgunHole } from "./startHoleChoice.ts";

test("startChoiceOf: 1 and 10 have their own buttons, any other hole is Shotgun", () => {
  assert.equal(startChoiceOf(undefined), "1");
  assert.equal(startChoiceOf(1), "1");
  assert.equal(startChoiceOf(10), "10");
  assert.equal(startChoiceOf(7), "shotgun");
  assert.equal(startChoiceOf(18), "shotgun");
});

test("stepShotgunHole goes around the course", () => {
  assert.equal(stepShotgunHole(7, 1), 8);
  assert.equal(stepShotgunHole(18, 1), 1);
  assert.equal(stepShotgunHole(1, -1), 18);
});

test("the Shotgun pop-up opens on the saved hole, else 2", () => {
  assert.equal(shotgunOpensOn(7), 7);
  assert.equal(shotgunOpensOn(10), 2);
  assert.equal(shotgunOpensOn(undefined), 2);
});

test("titles and notes", () => {
  assert.equal(startHoleTitle(7), "18 Holes | Starting Hole 7");
  assert.equal(startHoleTitle(undefined), "18 Holes | Starting Hole 1");
  assert.equal(startHoleNote(1), null);
  assert.equal(startHoleNote(10), "You'll play 10 through 18, then 1 through 9.");
  assert.equal(startHoleNote(18), "You'll play 18, then 1 through 17.");
});
