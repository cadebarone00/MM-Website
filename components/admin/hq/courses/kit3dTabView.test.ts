import { test } from "node:test";
import assert from "node:assert/strict";
import { tabButtons, tabHint } from "./kit3dTabView";

const OPENER = "This course uses the enhanced 3D, the same one players see in the app. It is rebuilt by hand, not by this page.";
const SQL = "Run supabase/course_tournament_setups.sql before a layout can be saved.";

test("scenery toolbar is in the brief's order and has no kit-only buttons", () => {
  const off = tabButtons({ kind: "scenery" }, { puttTest: false });
  assert.deepEqual(off, ["puttTest", "shapes", "wholeCourse", "backToMap"]);
  const on = tabButtons({ kind: "scenery" }, { puttTest: true });
  assert.deepEqual(on, ["puttTest", "again", "shapes", "wholeCourse", "backToMap"]);
  // A tile never adds Real ground to a top-tier course.
  const tiled = tabButtons({ kind: "scenery" }, { puttTest: true, hasTile: true });
  for (const id of [...off, ...on, ...tiled]) assert.ok(!["realGround", "oldView", "new3d"].includes(id));
});

test("kit toolbar is today's", () => {
  assert.deepEqual(tabButtons({ kind: "kit" }, { puttTest: false, hasTile: true }),
    ["realGround", "puttTest", "oldView", "backToMap", "new3d"]);
  assert.deepEqual(tabButtons({ kind: "kit" }, { puttTest: true, hasTile: true }),
    ["realGround", "puttTest", "again", "oldView", "backToMap", "new3d"]);
  assert.deepEqual(tabButtons({ kind: "kit" }, { puttTest: false, hasTile: false }),
    ["puttTest", "oldView", "backToMap", "new3d"]);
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
