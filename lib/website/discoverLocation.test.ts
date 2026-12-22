import { test } from "node:test";
import assert from "node:assert/strict";
import { discoverLocation } from "./discoverLocation.ts";
test("location search handles city, state and literal wildcard characters", () => {
  assert.deepEqual(discoverLocation(" Pinehurst, NC "), { city: "Pinehurst", state: "NC" });
  assert.deepEqual(discoverLocation("  Myrtle  Beach  "), { city: "Myrtle Beach", state: null });
  assert.deepEqual(discoverLocation("%_()"), { city: "", state: null });
  assert.equal(discoverLocation("a".repeat(100)).city.length, 80);
});
