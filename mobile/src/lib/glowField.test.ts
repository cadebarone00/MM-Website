import { test } from "node:test";
import { strict as assert } from "node:assert";
import { EDGE_GLOWS, LIGHTS, LOOP_SECONDS, SAMPLES } from "./livingLight.ts";
import { GLOW_POINTS, GLOW_REACH_FULL, GLOW_REACH_TABS, GLOW_SKSL, glowGlintStrength, glowPhase, glowPointCenter, hexToVec3 } from "./glowField.ts";

test("the loop is 7 minutes and every old path still divides it", () => {
  assert.equal(LOOP_SECONDS, 420);
  for (const l of LIGHTS) { assert.equal(420 % l.px, 0); assert.equal(420 % l.py, 0); }
  for (const g of EDGE_GLOWS) assert.equal(420 % g.period, 0);
});

test("every colour point ends the loop where it started", () => {
  for (const p of GLOW_POINTS) {
    const a = glowPointCenter(p, 0, 390, GLOW_REACH_TABS), b = glowPointCenter(p, 1, 390, GLOW_REACH_TABS);
    assert.ok(Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6, p.key);
  }
});

test("points stay on the screen and above the reach", () => {
  for (const p of GLOW_POINTS) for (let i = 0; i <= 200; i++) {
    const c = glowPointCenter(p, i / 200, 390, GLOW_REACH_TABS);
    assert.ok(c.x >= 0 && c.x <= 390);
    assert.ok(c.y >= 0 && c.y <= 390 * (300 / 420) + 1e-9);
  }
});

test("the tabs reach is shorter than the full reach", () => {
  assert.deepEqual(GLOW_REACH_TABS, { start: 170, end: 300 });
  assert.deepEqual(GLOW_REACH_FULL, { start: 230, end: 420 });
});

test("an edge glints fully under the gold point and not at all far away", () => {
  const gold = glowPointCenter(GLOW_POINTS[0], 0, 320, GLOW_REACH_TABS);
  const s = glowGlintStrength(gold, 320, GLOW_REACH_TABS);
  assert.equal(s.length, SAMPLES);
  assert.equal(s[0], 1);
  assert.ok(glowGlintStrength({ x: 2000, y: 2000 }, 320, GLOW_REACH_TABS).every((v) => v === 0));
  assert.ok(s.every((v) => v >= 0 && v <= 1));
});

test("Reduce Motion holds the light still", () => {
  assert.equal(glowPhase(123_456_789, true), 0);
  assert.equal(glowPhase(210_000, false), 0.5);
});

test("colours turn into shader numbers, and a bad colour falls back to gold", () => {
  assert.deepEqual(hexToVec3("#ffffff"), [1, 1, 1]);
  assert.deepEqual(hexToVec3("000"), [0, 0, 0]);
  assert.deepEqual(hexToVec3("not a colour"), hexToVec3("#c9a86e"));
});

test("the shader is built from the same point numbers and has no lattice noise", () => {
  for (const u of ["uSize", "uPhase", "uFade", "uMode", "uStrength", "uGold", "uIvory", "uGreen", "uDarkA", "uDarkB"]) assert.ok(GLOW_SKSL.includes(u), u);
  assert.ok(!GLOW_SKSL.includes("floor("));
  for (const p of GLOW_POINTS) assert.ok(GLOW_SKSL.includes(p.px.toFixed(4)) && GLOW_SKSL.includes(p.py.toFixed(4)), p.key);
});
