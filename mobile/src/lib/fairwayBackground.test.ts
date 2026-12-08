import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseFairwayMode, clampTint, DEFAULT_FAIRWAY_TINT } from "./fairwayBackground.ts";

test("plays the video only when the phone can and Reduce Motion is off", () => {
  assert.equal(chooseFairwayMode({ videoAvailable: true, reduceMotion: false }), "video");
  assert.equal(chooseFairwayMode({ videoAvailable: true, reduceMotion: true }), "poster");
  assert.equal(chooseFairwayMode({ videoAvailable: false, reduceMotion: false }), "poster");
});

test("tint defaults to 0.45 and stays between 0 and 1", () => {
  assert.equal(DEFAULT_FAIRWAY_TINT, 0.45);
  assert.equal(clampTint(undefined), 0.45);
  assert.equal(clampTint(2), 1);
  assert.equal(clampTint(-1), 0);
  assert.equal(clampTint(NaN), 0.45);
  assert.equal(clampTint(0.2), 0.2);
});
