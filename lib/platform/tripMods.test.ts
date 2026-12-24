import { test } from "node:test";
import assert from "node:assert/strict";
import { tripModForCode, tripModForCodes } from "./tripMods.ts";

test("a Mod applies only to its assigned Trip ID", () => {
  const assignments = { A1B2C3D4: "maroon-masters" } as const;
  assert.equal(tripModForCode(" a1b2c3d4 ", assignments), "maroon-masters");
  assert.equal(tripModForCode("A1B2C3D5", assignments), null);
  assert.equal(tripModForCode(null, assignments), null);
  assert.equal(tripModForCode("A1B2-C3D4", assignments), null);
  assert.equal(tripModForCode("A1B2C3D4"), null);
  assert.equal(tripModForCode("6538AE5A"), "maroon-masters");
});

test("a whole trip folder takes the Mod of any trip in it (owner 2026-12-24: every Maroon Masters year)", () => {
  const assignments = { A1B2C3D4: "maroon-masters" } as const;
  assert.equal(tripModForCodes([null, "FFFFFFFF", "a1b2c3d4"], assignments), "maroon-masters");
  assert.equal(tripModForCodes(["FFFFFFFF", null], assignments), null);
  assert.equal(tripModForCodes([], assignments), null);
});
