import { test } from "node:test";
import assert from "node:assert/strict";
import { effectiveRoundSettings, hiddenFrom, parseSettingsChange, settingsRow } from "./liveRoundSettings.ts";

test("saved round's switches win, then the live choice, then the defaults", () => {
  assert.deepEqual(effectiveRoundSettings({ round_private: true, engagement_off: false }, { round_private: false, engagement_off: true }, true), { private: true, engagementOn: true });
  assert.deepEqual(effectiveRoundSettings(null, { round_private: true, engagement_off: true }, true), { private: true, engagementOn: false });
  assert.deepEqual(effectiveRoundSettings(null, null, false), { private: false, engagementOn: false });
  assert.deepEqual(effectiveRoundSettings(null, null, true), { private: false, engagementOn: true });
});

test("a change needs at least one switch; deleteAll only with turning comments off", () => {
  assert.deepEqual(parseSettingsChange({ private: true }), { private: true });
  assert.deepEqual(parseSettingsChange({ engagement: false, deleteAll: true }), { engagement: false, deleteAll: true });
  assert.equal(parseSettingsChange({ engagement: true, deleteAll: true }), null);
  assert.equal(parseSettingsChange({ deleteAll: true }), null);
  assert.equal(parseSettingsChange({ private: "yes" }), null);
  assert.equal(parseSettingsChange({}), null);
  assert.equal(parseSettingsChange(null), null);
  assert.deepEqual(parseSettingsChange({ engagement: false, deleteAll: "true" }), { engagement: false });
});

test("saving a change keeps the other switch as it was", () => {
  assert.deepEqual(settingsRow({ private: true, engagementOn: true }, { engagement: false }), { round_private: true, engagement_off: true });
  assert.deepEqual(settingsRow({ private: false, engagementOn: false }, { private: true }), { round_private: true, engagement_off: true });
});

test("a Private round is hidden from everyone but its golfer", () => {
  assert.equal(hiddenFrom(true, "friend", "me"), true);
  assert.equal(hiddenFrom(true, "me", "me"), false);
  assert.equal(hiddenFrom(false, "friend", "me"), false);
});

test("the Struggling alerts switch (round alerts, 2026-12-24) is a change of its own", () => {
  assert.deepEqual(parseSettingsChange({ struggling: false }), { struggling: false });
  assert.deepEqual(parseSettingsChange({ struggling: true, private: true }), { private: true, struggling: true });
  assert.equal(parseSettingsChange({ struggling: "no" }), null);
});
