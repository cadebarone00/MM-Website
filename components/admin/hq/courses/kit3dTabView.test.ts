import { test } from "node:test";
import assert from "node:assert/strict";
import { tabButtons, tabHint } from "./kit3dTabView";

const OPENER = "This course uses the enhanced 3D, the same one players see in the app. It is rebuilt by hand, not by this page.";
const SQL = "Run supabase/course_tournament_setups.sql before a layout can be saved.";

test("scenery toolbar is in the brief's order and has no kit-only buttons", () => {
  const off = tabButtons({ kind: "scenery" }, { puttTest: false, shapes: false });
  assert.deepEqual(off, ["Putt test off", "Show drawn shapes off", "Whole course", "Back to the map"]);
  const on = tabButtons({ kind: "scenery" }, { puttTest: true, shapes: true });
  assert.deepEqual(on, ["Putt test on", "Again", "Show drawn shapes on", "Whole course", "Back to the map"]);
  for (const label of [...off, ...on]) assert.ok(!/Real ground|Old view|New 3D/.test(label));
});

test("kit toolbar is today's", () => {
  assert.deepEqual(tabButtons({ kind: "kit" }, { puttTest: false, realGround: true, hasTile: true }),
    ["Real ground on", "Putt test off", "Old view", "Back to the map", "New 3D"]);
  assert.deepEqual(tabButtons({ kind: "kit" }, { puttTest: true, realGround: false, hasTile: true }),
    ["Real ground off", "Putt test on", "Again", "Old view", "Back to the map", "New 3D"]);
  assert.deepEqual(tabButtons({ kind: "kit" }, { puttTest: false, realGround: true, hasTile: false }),
    ["Putt test off", "Old view", "Back to the map", "New 3D"]);
});

test("scenery hint starts with the exact sentence and never mentions New 3D", () => {
  for (const puttTest of [true, false]) {
    const hint = tabHint({ kind: "scenery" }, { puttTest, setUp: true });
    assert.ok(hint.startsWith(OPENER));
    assert.ok(!hint.includes("New 3D"));
    assert.ok(hint.includes("Press Build to place grandstands"));
    assert.ok(!hint.includes(SQL));
  }
  assert.ok(tabHint({ kind: "scenery" }, { puttTest: false, setUp: true }).includes("Drag to look around, scroll to zoom."));
  assert.ok(tabHint({ kind: "scenery" }, { puttTest: true, setUp: true }).includes("Putt test is on"));
});

test("the SQL sentence appears only when saving is not set up", () => {
  assert.ok(tabHint({ kind: "scenery" }, { puttTest: false, setUp: false }).endsWith(SQL));
  assert.ok(tabHint({ kind: "kit" }, { puttTest: false, setUp: false, ground: "G." }).endsWith(SQL));
  assert.ok(!tabHint({ kind: "kit" }, { puttTest: false, setUp: true, ground: "G." }).includes(SQL));
});

test("kit hint keeps the New 3D sentence and the ground sentence first", () => {
  const hint = tabHint({ kind: "kit" }, { puttTest: false, setUp: true, ground: "Loading the ground." });
  assert.ok(hint.startsWith("Loading the ground. Drag to look around"));
  assert.ok(hint.includes("Press New 3D to rebuild it from everything saved since."));
});
