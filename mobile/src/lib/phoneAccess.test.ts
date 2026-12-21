import { test } from "node:test";
import assert from "node:assert/strict";
import { accessRow, liveActivityRow } from "./phoneAccess.ts";

test("access rows: on opens Settings, never asked or askable asks, refused opens Settings", () => {
  assert.deepEqual(accessRow({ status: "granted", canAskAgain: true }), { detail: "On", tap: "settings" });
  assert.deepEqual(accessRow({ status: "granted", canAskAgain: true, limited: true }), { detail: "Some", tap: "settings" });
  assert.deepEqual(accessRow({ status: "undetermined", canAskAgain: true }), { detail: "Off", tap: "ask" });
  assert.deepEqual(accessRow({ status: "denied", canAskAgain: true }), { detail: "Off", tap: "ask" });
  assert.deepEqual(accessRow({ status: "denied", canAskAgain: false }), { detail: "Off", tap: "settings" });
  assert.equal(accessRow(null), null);
});

test("Live Activities: only when the app has them (not Expo Go); always iPhone Settings", () => {
  assert.deepEqual(liveActivityRow(true, true), { detail: "On", tap: "settings" });
  assert.deepEqual(liveActivityRow(true, false), { detail: "Off", tap: "settings" });
  assert.equal(liveActivityRow(false, false), null);
});
