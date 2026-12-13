import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanText, drillShowsToday, drillStatus, isDrillId } from "./liveDrills.ts";

const now = new Date("2026-12-12T15:00:00");

test("drillStatus: finished = final, open and recent = live, open and old = gone", () => {
  assert.equal(drillStatus({ startedAt: new Date("2026-12-12T14:00:00").toISOString(), finishedAt: new Date("2026-12-12T14:20:00").toISOString() }, now), "final");
  assert.equal(drillStatus({ startedAt: new Date("2026-12-12T14:00:00").toISOString(), finishedAt: null }, now), "live");
  assert.equal(drillStatus({ startedAt: new Date("2026-12-12T11:00:00").toISOString(), finishedAt: null }, now), null);
});

test("drillShowsToday: live always; final only the same local day", () => {
  assert.equal(drillShowsToday({ status: "live", finishedAt: null }, now), true);
  assert.equal(drillShowsToday({ status: "final", finishedAt: new Date("2026-12-12T09:00:00").toISOString() }, now), true);
  assert.equal(drillShowsToday({ status: "final", finishedAt: new Date("2026-12-11T23:30:00").toISOString() }, now), false);
});

test("input checks", () => {
  assert.equal(isDrillId("around-the-world"), true);
  assert.equal(isDrillId("Around The World"), false);
  assert.equal(isDrillId(""), false);
  assert.equal(cleanText("  Putting ", 40), "Putting");
  assert.equal(cleanText("", 40), null);
  assert.equal(cleanText("x".repeat(41), 40), null);
  assert.equal(cleanText(5, 40), null);
});
