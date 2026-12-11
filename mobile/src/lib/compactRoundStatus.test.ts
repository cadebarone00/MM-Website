import { test } from "node:test";
import assert from "node:assert/strict";
import { compactRoundStatus } from "./compactRoundStatus.ts";
test("compact status formats tee time, live score and completed score", () => {
  const live = { status: "live" as const, thru: 8, toPar: 5, total: 37, hasPar: true };
  assert.equal(compactRoundStatus({ ...live, teeTime: "3:45 PM" }), "3:45 PM");
  assert.equal(compactRoundStatus(live), "+5 Thru 8");
  assert.equal(compactRoundStatus({ ...live, status: "final", total: 77 }), "77 (+5)");
  assert.equal(compactRoundStatus({ ...live, status: "final", total: 72, toPar: 0 }), "72 (E)");
  assert.equal(compactRoundStatus({ ...live, status: "final", total: 77, hasPar: false }), "77");
});
