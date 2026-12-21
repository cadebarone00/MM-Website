import assert from "node:assert/strict";
import test from "node:test";
import { capKeys, underCap } from "./predictCap";

test("capKeys: the 3 claim keys for one person in one UTC clock hour", () => {
  assert.deepEqual(capKeys("p", new Date("2026-12-21T15:42:00Z")), ["predict-cap:p:2026-12-21T15:1", "predict-cap:p:2026-12-21T15:2", "predict-cap:p:2026-12-21T15:3"]);
});

test("underCap: 3 an hour per person, the 4th is dropped (not sent later)", async () => {
  const taken = new Set<string>();
  const claim = async (key: string) => { if (taken.has(key)) return false; taken.add(key); return true; };
  const now = new Date("2026-12-21T15:42:00Z");
  assert.deepEqual(await underCap(["p"], claim, now), ["p"]);
  assert.deepEqual(await underCap(["p"], claim, now), ["p"]);
  assert.deepEqual(await underCap(["p"], claim, now), ["p"]);
  assert.deepEqual(await underCap(["p"], claim, now), []);
  assert.deepEqual(await underCap(["p", "q"], claim, now), ["q"], "others keep their own 3");
  assert.deepEqual(await underCap(["p"], claim, new Date("2026-12-21T16:01:00Z")), ["p"], "a new hour");
});
