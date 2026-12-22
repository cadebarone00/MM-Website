import { test } from "node:test";
import assert from "node:assert/strict";
import { GOLD_LINE, VOL_DOWN, VOL_FLAT, VOL_UP, glowColor, volumeBar } from "./predictGlow.ts";

test("glow is Balata green, maroon on Maroon Masters", () => {
  assert.equal(glowColor(false), "#2f7a57");
  assert.equal(glowColor(true), "#7a1f2b");
  assert.equal(GOLD_LINE, "#c9a86e");
});

test("volume bar: height share of the tallest, green up / red down", () => {
  assert.deepEqual(volumeBar({ o: 0.4, c: 0.5, v: 10 }, 20), { share: 0.5, color: VOL_UP });
  assert.deepEqual(volumeBar({ o: 0.5, c: 0.4, v: 20 }, 20), { share: 1, color: VOL_DOWN });
});

test("volume bar: a flat candle is grey", () => {
  assert.equal(volumeBar({ o: 0.5, c: 0.5, v: 5 }, 10)?.color, VOL_FLAT);
});

test("volume bar: no bets or no tallest bar = no bar", () => {
  assert.equal(volumeBar({ o: 0.4, c: 0.5, v: 0 }, 20), null);
  assert.equal(volumeBar({ o: 0.4, c: 0.5, v: 3 }, 0), null);
});
