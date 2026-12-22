import { test } from "node:test";
import assert from "node:assert/strict";
import { authBanDuration, banIsOn, banProblem, banUntil, parseBanDays } from "./bans.ts";

const now = Date.parse("2026-12-21T18:00:00Z");

test("a ban is on until it ends or is lifted; for good never ends", () => {
  assert.equal(banIsOn({ until: null, lifted_at: null }, now), true);
  assert.equal(banIsOn({ until: "2026-12-22T00:00:00Z", lifted_at: null }, now), true);
  assert.equal(banIsOn({ until: "2026-12-20T00:00:00Z", lifted_at: null }, now), false);
  assert.equal(banIsOn({ until: null, lifted_at: "2026-12-21T00:00:00Z" }, now), false);
});

test("what a banned person sees", () => {
  assert.equal(banProblem([], now), null);
  assert.equal(banProblem([{ until: "2026-12-01T00:00:00Z", lifted_at: null }], now), null);
  assert.match(banProblem([{ until: null, lifted_at: null }], now)!, /removed from Balata/);
  assert.match(banProblem([{ until: banUntil(7, now), lifted_at: null }], now)!, /can't post until December 28/);
});

test("ban lengths HQ may ask for", () => {
  assert.equal(parseBanDays(1), 1);
  assert.equal(parseBanDays(null), null);
  assert.equal(parseBanDays(3), "bad");
  assert.equal(parseBanDays("7"), "bad");
  assert.equal(authBanDuration(1), "24h");
  assert.equal(authBanDuration(null), "876000h");
});
