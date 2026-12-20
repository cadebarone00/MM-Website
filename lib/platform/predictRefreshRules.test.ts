import { test } from "node:test";
import assert from "node:assert/strict";
import { oddsSettingsChanged, oddsUpToDateRule, waitBeforeRun, BURST_MS, RUN_GAP_MS } from "./predictRefreshRules.ts";

const now = Date.parse("2026-12-16T18:00:00Z");
const ago = (s: number) => new Date(now - s * 1000).toISOString();
const row = { requested_at: ago(120), started_at: ago(100), running_until: null, morning_at: ago(600) };

test("nothing new since the last run: opening Predict does no work", () => {
  assert.equal(oddsUpToDateRule(row, true, now, 60), true);
});
test("a score saved after the last run started: work to do", () => {
  assert.equal(oddsUpToDateRule({ ...row, requested_at: ago(50) }, true, now, 60), false);
});
test("a new model version: work to do", () => {
  assert.equal(oddsUpToDateRule(row, false, now, 60), false);
});
test("midnight odds over an hour old, or never worked out: work to do", () => {
  assert.equal(oddsUpToDateRule({ ...row, morning_at: ago(3601) }, true, now, 60), false);
  assert.equal(oddsUpToDateRule({ ...row, morning_at: null }, true, now, 60), false);
});
test("never run yet: work to do", () => {
  assert.equal(oddsUpToDateRule({ ...row, started_at: null }, true, now, 60), false);
});
test("a run is going on another server: no second one", () => {
  assert.equal(oddsUpToDateRule({ ...row, requested_at: ago(5), running_until: new Date(now + 30_000).toISOString() }, true, now, 60), true);
});
test("a crashed run's claim ran out: work to do", () => {
  assert.equal(oddsUpToDateRule({ ...row, requested_at: ago(5), running_until: ago(1) }, true, now, 60), false);
});
test("runs are spaced a minute apart, with a short pause for a burst of saves first", () => {
  assert.equal(RUN_GAP_MS, 60_000);
  assert.equal(waitBeforeRun(true, 0, now), BURST_MS);                   // no run for ages: just the burst pause
  assert.equal(waitBeforeRun(true, now - 5_000, now), 55_000);           // last run 5 s ago: wait 55 s
  assert.equal(waitBeforeRun(false, now, now), RUN_GAP_MS);             // straight after its own run: a full gap
  assert.equal(waitBeforeRun(false, now - 70_000, now), 0);
});

test("settings that move the odds: teams and formats do, colors and key order don't", () => {
  const before = { submittedTeams: [[0], [1]], compFormats: { "0-0": { format: "Singles", players: 12 } }, teamColors: ["maroon", null] };
  assert.equal(oddsSettingsChanged(before, { ...before, compFormats: { "0-0": { players: 12, format: "Singles" } }, teamColors: ["#123456", null] }), false);
  assert.equal(oddsSettingsChanged(before, { ...before, submittedTeams: [[0, 1], []] }), true);
  assert.equal(oddsSettingsChanged(null, before), true);
  assert.equal(oddsSettingsChanged(null, {}), false);
});
