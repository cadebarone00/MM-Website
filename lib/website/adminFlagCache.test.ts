import { test } from "node:test";
import { strict as assert } from "node:assert";
import { createAdminFlagCache } from "./adminFlagCache";

test("the admin answer is remembered for 60 seconds, then asked again (a removed admin loses access within a minute)", async () => {
  let clock = 0, asks = 0, isAdmin = true;
  const cache = createAdminFlagCache(60_000, 10, () => clock);
  const lookup = async () => { asks++; return isAdmin; };
  assert.equal(await cache.get("a", lookup), true);
  clock = 59_000;
  isAdmin = false; // removed as admin
  assert.equal(await cache.get("a", lookup), true, "still the remembered answer inside the minute");
  assert.equal(asks, 1);
  clock = 60_000;
  assert.equal(await cache.get("a", lookup), false, "asked again once the minute is up");
  assert.equal(asks, 2);
  assert.equal(await cache.get("b", lookup), false, "each account has its own answer");
  assert.equal(asks, 3);
});

test("a failed look-up is never remembered, and the memory stays small", async () => {
  let asks = 0;
  const cache = createAdminFlagCache(60_000, 2, () => 0);
  await assert.rejects(cache.get("a", async () => { asks++; throw new Error("down"); }));
  assert.equal(await cache.get("a", async () => { asks++; return true; }), true);
  assert.equal(asks, 2);
  await cache.get("b", async () => false);
  await cache.get("c", async () => false); // full: "a" (the oldest) is forgotten
  assert.equal(await cache.get("a", async () => { asks++; return false; }), false);
  assert.equal(asks, 3);
});
