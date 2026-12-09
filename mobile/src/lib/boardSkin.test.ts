import { test } from "node:test";
import assert from "node:assert/strict";
import { boardSkinFor, msToNextSanta, santaFliesTonight, santaProgress, SANTA_EVERY_MS } from "./boardSkin.ts";

const at = (h: number, m: number, s = 0, ms = 0) => new Date(2026, 11, 8, h, m, s, ms);

test("the Christmas app build gets the Christmas scene; anything else is general", () => {
  assert.equal(boardSkinFor("christmas-1"), "christmas-1");
  assert.equal(boardSkinFor("general"), "general");
  assert.equal(boardSkinFor(""), "general");
});

test("Santa is in the sky for the first 12 seconds of every quarter hour", () => {
  for (const m of [0, 15, 30, 45]) assert.equal(santaProgress(at(9, m)), 0);
  assert.equal(santaProgress(at(9, 15, 6)), 0.5);
  assert.equal(santaProgress(at(9, 30, 11, 999)), 11.999 / 12);
  assert.equal(santaProgress(at(9, 30, 12)), null);
  assert.equal(santaProgress(at(9, 7)), null);
  assert.equal(santaProgress(at(9, 59, 59)), null);
});

test("Santa only flies at night", () => {
  assert.equal(santaFliesTonight(0), false);      // daytime
  assert.equal(santaFliesTonight(0.4), false);    // dusk, still light
  assert.equal(santaFliesTonight(0.55), true);
  assert.equal(santaFliesTonight(1), true);       // full night
});

test("the next flight is the next quarter hour on the clock", () => {
  assert.equal(msToNextSanta(at(9, 7)), 8 * 60_000);
  assert.equal(msToNextSanta(at(9, 59, 59, 500)), 500);
  assert.equal(msToNextSanta(at(23, 50)), 10 * 60_000); // across midnight
  // A flight starting right now: the next one is a full 15 minutes away.
  assert.equal(msToNextSanta(at(9, 45)), SANTA_EVERY_MS);
});
