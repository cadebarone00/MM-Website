import { test } from "node:test";
import assert from "node:assert/strict";
import { accentFor } from "./paperAccent.ts";
import { EDGE_GLOW_SKSL, edgeGlowUniforms } from "./edgeGlow.ts";

test("each box has its own glow: the corner glow top right, the lead colour alternating, its own seed", () => {
  assert.deepEqual(accentFor(0), { corner: "right", tone: "primary", seed: 0 });
  assert.deepEqual(accentFor(1), { corner: "right", tone: "gold", seed: 1 });
  assert.equal(accentFor(2).tone, accentFor(0).tone);
  for (let i = 0; i < 8; i++) { assert.equal(accentFor(i).corner, "right"); assert.notEqual(accentFor(i).tone, accentFor(i + 1).tone); assert.notEqual(accentFor(i).seed, accentFor(i + 1).seed); }
});

test("the edge glow's shader gets the box size, its corner rounding, both colours and the box's own motion as numbers", () => {
  const u = edgeGlowUniforms({ w: 320, h: 180 }, 16, "#4fd67a", "#e3c27f", "right", 0);
  assert.deepEqual(u.uSize, [320, 180]);
  assert.equal(u.uRadius, 16);
  assert.equal(u.uRight, 1);
  assert.deepEqual(u.uColorA.map((c) => Math.round(c * 255)), [0x4f, 0xd6, 0x7a]);
  assert.deepEqual(u.uColorB.map((c) => Math.round(c * 255)), [0xe3, 0xc2, 0x7f]);
  assert.equal(edgeGlowUniforms({ w: 10, h: 10 }, 40, "#fff", "#000", "left", 0).uRadius, 5, "rounding never more than half the box");
  for (const name of Object.keys(u)) assert.ok(EDGE_GLOW_SKSL.includes(name), `${name} is declared in the shader`);
  assert.ok(EDGE_GLOW_SKSL.includes("uPhase"));
  // Neighbours move differently: the light goes round the other way and starts somewhere else.
  const next = edgeGlowUniforms({ w: 320, h: 180 }, 16, "#4fd67a", "#e3c27f", "right", 1);
  assert.equal(u.uTurn, -next.uTurn);
  assert.notEqual(u.uStart, next.uStart);
  for (let seed = 0; seed < 12; seed++) { const x = edgeGlowUniforms({ w: 1, h: 1 }, 0, "#fff", "#000", "right", seed); assert.ok(Math.abs(x.uTurn) === 1 && x.uStart >= 0 && x.uStart < 1); }
});
