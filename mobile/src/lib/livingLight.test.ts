import { test } from "node:test";
import { strict as assert } from "node:assert";
import { EDGE_GLOWS, LIGHTS, LOOP_SECONDS, SAMPLES, edgeGlowX, glintStrength, loopPhase, sampleEdgeGlowXs, lightCenter, sampleCenters, sampleInput } from "./livingLight.ts";

const gold = LIGHTS.find((l) => l.key === "gold")!;

test("the gold light starts at its design spot on a 320-wide screen", () => {
  assert.deepEqual(lightCenter(gold, 0, 320), { x: 150, y: 90 });
});

test("every light loops cleanly: the end of the loop is the start", () => {
  for (const light of LIGHTS) {
    const a = lightCenter(light, 0, 390), b = lightCenter(light, LOOP_SECONDS, 390);
    assert.ok(Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6, light.key);
  }
});

test("a wider screen scales the paths", () => {
  const a = lightCenter(gold, 5, 320), b = lightCenter(gold, 5, 640);
  assert.ok(Math.abs(b.x - 2 * a.x) < 1e-6 && Math.abs(b.y - 2 * a.y) < 1e-6);
});

test("samples run 0 to 1, one every half second", () => {
  const input = sampleInput();
  assert.equal(input.length, SAMPLES);
  assert.equal(SAMPLES, LOOP_SECONDS * 2 + 1);
  assert.equal(input[0], 0);
  assert.equal(input[input.length - 1], 1);
  const { xs, ys } = sampleCenters(gold, 320);
  assert.equal(xs.length, SAMPLES);
  assert.equal(ys.length, SAMPLES);
  for (const light of LIGHTS) for (const x of sampleCenters(light, 390).xs) assert.ok(x > -390 && x < 780);
});

test("an edge glints fully under the gold light and not at all far away", () => {
  assert.equal(glintStrength({ x: 150, y: 90 }, 320)[0], 1);
  assert.ok(glintStrength({ x: 1150, y: 1090 }, 320).every((v) => v === 0));
  assert.ok(glintStrength({ x: 100, y: 120 }, 320).every((v) => v >= 0 && v <= 1));
});

test("every page reads the same spot in the loop from the time of day, so switching tabs doesn't restart the light", () => {
  assert.equal(loopPhase(0), 0);
  assert.equal(loopPhase(210_000), 0.5);
  assert.equal(loopPhase(420_000), 0);
  assert.equal(loopPhase(420_000 * 1000 + 105_000), 0.25);
  const now = 1_797_886_757_123;
  assert.equal(loopPhase(now), loopPhase(now));
  assert.ok(loopPhase(now) >= 0 && loopPhase(now) < 1);
});

test("My Performance's edge glow drifts side to side, loops cleanly and stays on the screen", () => {
  for (const glow of EDGE_GLOWS) {
    assert.ok(Math.abs(edgeGlowX(glow, 0, 390) - edgeGlowX(glow, LOOP_SECONDS, 390)) < 1e-6, glow.key);
    const xs = sampleEdgeGlowXs(glow, 390);
    assert.equal(xs.length, SAMPLES);
    assert.ok(xs.every((x) => x >= 0 && x <= 390), glow.key);
  }
  const gold = EDGE_GLOWS.find((g) => g.key === "gold")!;
  assert.equal(edgeGlowX(gold, 0, 340), 170);
  assert.ok(Math.abs(edgeGlowX(gold, 3.5, 680) - 2 * edgeGlowX(gold, 3.5, 340)) < 1e-6);
});
