import { test } from "node:test";
import assert from "node:assert/strict";
import { countdown, lockLeft, soundFromSaved, videoButtons } from "./boardVideo.ts";

test("first play is locked for the lock time, later plays never", () => {
  assert.equal(lockLeft(true, 0, 120), 120);
  assert.equal(lockLeft(true, 18.2, 120), 102);
  assert.equal(lockLeft(true, 119.5, 120), 1);
  assert.equal(lockLeft(true, 120, 120), 0);
  assert.equal(lockLeft(true, 500, 120), 0);
  assert.equal(lockLeft(false, 0, 120), 0);
  assert.equal(lockLeft(true, Number.NaN, 120), 120);
  assert.equal(lockLeft(true, 0, 0), 0);
});

test("countdown reads like a clock", () => {
  assert.equal(countdown(120), "2:00");
  assert.equal(countdown(102), "1:42");
  assert.equal(countdown(9), "0:09");
  assert.equal(countdown(-3), "0:00");
});

test("buttons for each phase", () => {
  assert.deepEqual(videoButtons("idle"), ["play"]);
  assert.deepEqual(videoButtons("playing"), ["pause", "stop"]);
  assert.deepEqual(videoButtons("paused"), ["resume", "stop"]);
});

test("saved sound: good, bad and missing", () => {
  assert.deepEqual(soundFromSaved(null), { muted: false, volume: 0.5 });
  assert.deepEqual(soundFromSaved("not json"), { muted: false, volume: 0.5 });
  assert.deepEqual(soundFromSaved('{"muted":true,"volume":0.2}'), { muted: true, volume: 0.2 });
  assert.deepEqual(soundFromSaved('{"volume":7}'), { muted: false, volume: 1 });
  assert.deepEqual(soundFromSaved('{"volume":"loud"}'), { muted: false, volume: 0.5 });
});
