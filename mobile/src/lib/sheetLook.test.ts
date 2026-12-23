import { test } from "node:test";
import assert from "node:assert/strict";
import { CALM_BACKDROP_OPACITY, sheetLook } from "./sheetLook.ts";

// The real palettes from theme.ts (theme.ts itself needs Expo, so it can't load here).
const green = { page: "#123c2d", raised: "#174d39", cream: "#fbf8f1" };
const maroon = { page: "#3a0b11", raised: "#500001", cream: "#fbf8f1" };

test("gradient runs from raised at the top into page", () => {
  const look = sheetLook(green);
  assert.deepEqual(look.gradient, ["#174d39", "#123c2d"]);
  assert.deepEqual(look.gradientStops, [0, 0.35]);
});

test("Maroon Masters uses its own colors", () => {
  assert.equal(sheetLook(maroon).gradient[0], "#500001");
  assert.equal(sheetLook(maroon).gradient[1], "#3a0b11");
});

test("top line and grab line are partial ivory", () => {
  const look = sheetLook(green);
  assert.equal(look.topLine, "rgba(251,248,241,0.28)");
  assert.equal(look.grabber, "rgba(251,248,241,0.55)");
});

test("backdrop is darker than today's 55%", () => {
  assert.ok(CALM_BACKDROP_OPACITY > 0.55);
  assert.equal(sheetLook(green).backdrop, `rgba(0,0,0,${CALM_BACKDROP_OPACITY})`);
});

test("glass tint is the page at partial strength", () => {
  assert.equal(sheetLook(green).glassTint, "rgba(18,60,45,0.6)");
});

test("see-through gradient for glass phones keeps the same colors at 0.85", () => {
  assert.deepEqual(sheetLook(green).glassGradient, ["rgba(23,77,57,0.85)", "rgba(18,60,45,0.85)"]);
});
