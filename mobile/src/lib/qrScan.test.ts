import { test } from "node:test";
import assert from "node:assert/strict";
import { scanResult } from "./qrScan.ts";

test("a Balata QR link goes to its screen; anything else isn't ours", () => {
  assert.deepEqual(scanResult("https://www.themaroon.site/golf-trips/join/AB12CD-key"), { path: "/trips/join?code=AB12CD-key" });
  assert.deepEqual(scanResult("https://www.themaroon.site/f/tok"), { path: "/friend-qr/tok" });
  assert.deepEqual(scanResult("https://google.com"), { error: "not_ours" });
  assert.deepEqual(scanResult(""), { error: "not_ours" });
});
