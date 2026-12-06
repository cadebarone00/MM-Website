import { test } from "node:test";
import assert from "node:assert/strict";
import { finishedWords, momentAllowed, momentFor, momentWords, pushEventKey } from "./friendRoundMoments.ts";

test("momentFor: hole-in-one, eagle or better, otherwise nothing", () => {
  assert.equal(momentFor(3, 1), "ace");
  assert.equal(momentFor(4, 1), "ace");
  assert.equal(momentFor(5, 3), "eagle");
  assert.equal(momentFor(5, 2), "eagle");
  assert.equal(momentFor(4, 2), "eagle");
  assert.equal(momentFor(4, 3), null);
  assert.equal(momentFor(4, null), null);
});

test("pushEventKey: one key per event, per hole for moments", () => {
  assert.equal(pushEventKey("start"), "start");
  assert.equal(pushEventKey("finish"), "finish");
  assert.equal(pushEventKey({ hole: 7 }), "moment:7");
});

test("momentWords: the approved copy", () => {
  assert.deepEqual(momentWords("ace", "Cade", 12, "Pebble Beach"), { title: "Hole-in-one! Cade aced 12", body: "Pebble Beach" });
  assert.deepEqual(momentWords("eagle", "Cade", 7, "Pebble Beach"), { title: "Cade made eagle on 7!", body: "Pebble Beach" });
});

test("finishedWords values: total strokes and score to par", () => {
  assert.deepEqual(finishedWords([4, 5, 3], [4, 4, 4]), { Score: "12", ToPar: "E" });
  assert.deepEqual(finishedWords([5, 5], [4, 4]), { Score: "10", ToPar: "+2" });
});

test("momentAllowed: an ace always counts; an eagle only when the pars are known", () => {
  assert.equal(momentAllowed("ace", false), true);
  assert.equal(momentAllowed("eagle", false), false);
  assert.equal(momentAllowed("eagle", true), true);
});
