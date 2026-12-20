import { test } from "node:test";
import assert from "node:assert/strict";
import { leaderLine, savedVideoBoard, SAMPLE_BOARD_PAGES, shortName, thruText, wantsBigType, VIDEO_BOARD, videoBoardSize, videoBoardSpec } from "./videoBoard";

test("a board's settings are tidied: size kept in range, title trimmed, both panels on and plain by default", () => {
  assert.deepEqual(videoBoardSpec(), { scale: 1, title: "", leftPanel: true, rightPanel: true, leftSponsor: "none", rightSponsor: "none", base: false });
  assert.equal(videoBoardSpec({ scale: 9 }).scale, 2.4);
  assert.equal(videoBoardSpec({ scale: 0.1 }).scale, 0.6);
  assert.equal(videoBoardSpec({ scale: Number.NaN }).scale, 1);
  assert.equal(videoBoardSpec({ title: `  ${"x".repeat(60)}  ` }).title.length, 40);
});

test("size: panels add width, one panel pushes the screen off-center, scale grows everything", () => {
  const both = videoBoardSize(videoBoardSpec()), none = videoBoardSize(videoBoardSpec({ leftPanel: false, rightPanel: false }));
  assert.ok(Math.abs(none.width - VIDEO_BOARD.screenW) < 1e-9 && both.width > none.width + 5);
  assert.equal(both.screenX, 0);
  assert.ok(videoBoardSize(videoBoardSpec({ rightPanel: false })).screenX > 0, "left panel only: the screen sits to the right");
  assert.ok(Math.abs(videoBoardSize(videoBoardSpec({ scale: 1.5 })).top - both.top * 1.5) < 1e-9);
});

test("leader line: one leader or several, E for even", () => {
  assert.equal(leaderLine([{ position: "1", name: "A", toPar: -6, thru: 18 }, { position: "2", name: "B", toPar: -5, thru: 18 }]), "LEADER  -6");
  assert.equal(leaderLine([{ position: "T1", name: "A", toPar: 0, thru: 9 }, { position: "T1", name: "B", toPar: 0, thru: 9 }]), "LEADERS  E");
  assert.equal(leaderLine([]), "");
});

test("last column: today's strokes when finished, Thru on the course, a dash before the start", () => {
  assert.equal(thruText({ position: "1", name: "A", toPar: -6, thru: 18, today: 66 }), "66");
  assert.equal(thruText({ position: "1", name: "A", toPar: -6, thru: 18 }), "F");
  assert.equal(thruText({ position: "1", name: "A", toPar: -2, thru: 12 }), "Thru 12");
  assert.equal(thruText({ position: "1", name: "A", toPar: 0, thru: 0 }), "-");
});

test("the sample pages cover a leaders list and both kinds of player moment", () => {
  assert.deepEqual(SAMPLE_BOARD_PAGES.map((p) => p.kind), ["leaders", "player", "player"]);
});

test("big type: short names, and the switch does not flicker at one distance", () => {
  assert.equal(shortName("Marcus Bell"), "M. BELL");
  assert.equal(shortName(" mary jo van der Berg "), "M. BERG");
  assert.equal(shortName("Cher"), "CHER");
  assert.deepEqual([wantsBigType(100, false), wantsBigType(170, false), wantsBigType(170, true), wantsBigType(200, true)], [true, false, true, false]);
});

test("a saved board is tidied: bad values fall back, a made-up sponsor shows plain, the base is kept", () => {
  const id = "5b1d7a52-1c7e-4b0a-9f3e-0a1b2c3d4e5f";
  assert.deepEqual(savedVideoBoard({ scale: 99, leftPanel: false, rightPanel: "yes", leftSponsor: "Michelob", rightSponsor: id.toUpperCase(), base: true, title: "x" }),
    { scale: 2.4, title: "", leftPanel: false, rightPanel: true, leftSponsor: "none", rightSponsor: id, base: true });
  assert.deepEqual(savedVideoBoard(null), videoBoardSpec());
  assert.ok(videoBoardSize(videoBoardSpec({ base: true })).top > videoBoardSize(videoBoardSpec()).top);
});
