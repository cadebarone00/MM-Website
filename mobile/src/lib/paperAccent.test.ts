import { test } from "node:test";
import assert from "node:assert/strict";
import { accentFor } from "./paperAccent.ts";
import { EDGE_GLOW_SKSL, edgeGlowUniforms } from "./edgeGlow.ts";

test("the glow is always in the right corner; its colour is fixed per place and neighbours differ", () => {
  assert.deepEqual(accentFor(0), { corner: "right", tone: "primary" });
  assert.deepEqual(accentFor(1), { corner: "right", tone: "gold" });
  assert.deepEqual(accentFor(2), accentFor(0));
  for (let i = 0; i < 8; i++) { assert.equal(accentFor(i).corner, "right"); assert.notDeepEqual(accentFor(i), accentFor(i + 1)); }
});

test("the edge glow's shader gets the box size, its corner rounding and the colour as numbers", () => {
  const u = edgeGlowUniforms({ w: 320, h: 180 }, 16, "#4fd67a", "right");
  assert.deepEqual(u.uSize, [320, 180]);
  assert.equal(u.uRadius, 16);
  assert.equal(u.uRight, 1);
  assert.deepEqual(u.uColor.map((c) => Math.round(c * 255)), [0x4f, 0xd6, 0x7a]);
  assert.equal(edgeGlowUniforms({ w: 10, h: 10 }, 40, "#fff", "left").uRadius, 5, "rounding never more than half the box");
  for (const name of Object.keys(u)) assert.ok(EDGE_GLOW_SKSL.includes(name), `${name} is declared in the shader`);
  assert.ok(EDGE_GLOW_SKSL.includes("uPhase"));
});
