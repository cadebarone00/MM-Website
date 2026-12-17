import { test } from "node:test";
import assert from "node:assert/strict";
import { matchResult } from "./matches.ts";
import { ownStrokes } from "./holes.ts";
import { card, rules } from "./fixtures.test-helpers.ts";

const par4 = (n: number) => Array(n).fill(4);

test("singles: 4 holes won then halves → 4&3 after 15, final, 1 point", () => {
  const a = [3, 3, 3, 3, ...par4(14)], b = [4, 4, 4, 4, ...par4(14)];
  const r = matchResult({ rules: rules(), index: 0, a: ["A"], b: ["B"], scoring: card(1, { A: a, B: b }), mode: "gross", strokes: null });
  assert.deepEqual([r.finished, r.thru, r.text, r.points], [true, 15, "4&3", [1, 0]]);
});

test("1 up on the last = '1 UP'; all halved = 'AS' and half points", () => {
  const a = [...par4(17), 3], b = par4(18);
  const r = matchResult({ rules: rules(), index: 0, a: ["A"], b: ["B"], scoring: card(1, { A: a, B: b }), mode: "gross", strokes: null });
  assert.deepEqual([r.text, r.finished, r.points], ["1 UP", true, [1, 0]]);
  const h = matchResult({ rules: rules(), index: 0, a: ["A"], b: ["B"], scoring: card(1, { A: par4(18), B: par4(18) }), mode: "gross", strokes: null });
  assert.deepEqual([h.text, h.finished, h.points], ["AS", true, [0.5, 0.5]]);
});

test("live 2 UP thru 11: no points yet, projected [1, 0]", () => {
  const a = [3, 3, ...par4(9)], b = par4(11);
  const r = matchResult({ rules: rules(), index: 0, a: ["A"], b: ["B"], scoring: card(1, { A: a, B: b }), mode: "gross", strokes: null });
  assert.deepEqual([r.text, r.finished, r.thru, r.points, r.projected], ["2 UP", false, 11, [0, 0], [1, 0]]);
});

test("half-entered hole stops the match at the last hole both finished", () => {
  const r = matchResult({ rules: rules(), index: 0, a: ["A"], b: ["B"], scoring: card(1, { A: par4(5), B: par4(4) }), mode: "gross", strokes: null });
  assert.equal(r.thru, 4);
});

test("start hole wraps: a group starting on 10 plays 10..18 then 1..", () => {
  // Holes 10–18 halved, then hole 1 (after the wrap) won by A; holes 2–9 not played yet.
  const nulls = Array(8).fill(null), back = Array(9).fill(4);
  const scoring = card(1, { A: [3, ...nulls, ...back], B: [4, ...nulls, ...back] }, 10);
  const r = matchResult({ rules: rules(), index: 0, a: ["A"], b: ["B"], scoring, mode: "gross", strokes: null, startHole: 10 });
  assert.deepEqual([r.thru, r.lead, r.text], [10, 1, "1 UP"]);
});

test("fourball: better ball of each pair decides the hole", () => {
  const scoring = card(1, { A1: [4], A2: [6], B1: [5], B2: [5] });
  const r = matchResult({ rules: rules({ format: "Fourball" }), index: 0, a: ["A1", "A2"], b: ["B1", "B2"], scoring, mode: "gross", strokes: null });
  assert.deepEqual([r.thru, r.lead, r.text], [1, 1, "1 UP"]);
});

test("scramble: partners' equal entries count; disagreeing entries stop the match", () => {
  const rs = rules({ format: "Scramble" });
  const ok = card(1, { A1: [4, 4], A2: [4, 4], B1: [5, 4], B2: [5, 4] });
  assert.equal(matchResult({ rules: rs, index: 0, a: ["A1", "A2"], b: ["B1", "B2"], scoring: ok, mode: "gross", strokes: null }).thru, 2);
  const bad = card(1, { A1: [4, 4], A2: [4, 5], B1: [5, 4], B2: [5, 4] });
  assert.equal(matchResult({ rules: rs, index: 0, a: ["A1", "A2"], b: ["B1", "B2"], scoring: bad, mode: "gross", strokes: null }).thru, 1);
});

test("stroke play match: 72 vs 74 → final, 'Won by 2', points [1, 0]; live lead 1 thru 9 → 'Leads by 1', projected [1, 0]", () => {
  const sp = rules({ matchType: "Stroke Play" });
  const a = Array(18).fill(4), b = [5, 5, ...Array(16).fill(4)];
  const r = matchResult({ rules: sp, index: 0, a: ["A"], b: ["B"], scoring: card(1, { A: a, B: b }), mode: "gross", strokes: null });
  assert.deepEqual([r.kind, r.finished, r.text, r.points], ["stroke", true, "Won by 2", [1, 0]]);
  const live = matchResult({ rules: sp, index: 0, a: ["A"], b: ["B"], scoring: card(1, { A: par4(9), B: [5, ...par4(8)] }), mode: "gross", strokes: null });
  assert.deepEqual([live.finished, live.thru, live.text, live.points, live.projected], [false, 9, "Leads by 1", [0, 0], [1, 0]]);
});

test("net: B gets a stroke on hole 1 → 4 vs 5 halves", () => {
  const scoring = card(1, { A: [4], B: [5] });
  const strokes = { A: Array(18).fill(0), B: [1, ...Array(17).fill(0)] };
  const r = matchResult({ rules: rules({ scoring: "Net" }), index: 0, a: ["A"], b: ["B"], scoring, mode: "net", strokes });
  assert.deepEqual([r.mode, r.text], ["net", "AS"]);
});

test("net requested but a player has no strokes → whole match scored gross", () => {
  const scoring = card(1, { A: [4], B: [5] });
  const r = matchResult({ rules: rules(), index: 0, a: ["A"], b: ["B"], scoring, mode: "net", strokes: { A: Array(18).fill(0) } });
  assert.deepEqual([r.mode, r.text], ["gross", "1 UP"]);
});

test("shared-ball net subtracts the side's strokes", () => {
  const scoring = card(1, { A1: [4], A2: [4], B1: [5], B2: [5] });
  const sideStrokes: [number[], number[]] = [Array(18).fill(0), [1, ...Array(17).fill(0)]];
  const r = matchResult({ rules: rules({ format: "Scramble" }), index: 0, a: ["A1", "A2"], b: ["B1", "B2"], scoring, mode: "net", strokes: null, sideStrokes });
  assert.deepEqual([r.mode, r.text], ["net", "AS"]);
});

test("nassau 2 pts: front A (1), back B (1), overall halved (1 each) → points [2, 2]", () => {
  const a = [...Array(9).fill(3), ...Array(9).fill(4)], b = [...Array(9).fill(4), ...Array(9).fill(3)];
  const r = matchResult({ rules: rules({ nassau: true, pointsPerMatch: 2 }), index: 0, a: ["A"], b: ["B"], scoring: card(1, { A: a, B: b }), mode: "gross", strokes: null });
  assert.deepEqual(r.points, [2, 2]);
  assert.deepEqual([r.nassau!.front.lead, r.nassau!.back.lead, r.nassau!.overall.lead], [9, -9, 0]);
});

test("not started → thru 0, text '', points [0,0], projected half", () => {
  const r = matchResult({ rules: rules({ pointsPerMatch: 2 }), index: 0, a: ["A"], b: ["B"], scoring: card(1, { A: [], B: [] }), mode: "gross", strokes: null });
  assert.deepEqual([r.thru, r.text, r.points, r.projected, r.finished], [0, "", [0, 0], [1, 1], false]);
});

test("ownStrokes reads only a player's own entries", () => {
  const scoring = card(1, { A: [4, null, 5] });
  scoring.entries.push({ ...scoring.entries[0], enteredByProfileId: "X", hole: 2, strokes: 9 });
  assert.deepEqual(ownStrokes(scoring, "A", 3), [4, null, 5]);
});

// Round Moments Step 5b: End round early -> Count it as is. Whoever is ahead wins; level = halved; nothing played = halved.
test("ended early: 2 UP thru 11 wins the point; level halves; an unplayed match halves", () => {
  const early = rules({ endedEarly: true });
  const up = matchResult({ rules: early, index: 0, a: ["A"], b: ["B"], scoring: card(1, { A: [3, 3, ...par4(9)], B: par4(11) }), mode: "gross", strokes: null });
  assert.deepEqual([up.finished, up.text, up.points], [true, "2 UP", [1, 0]]);
  const level = matchResult({ rules: early, index: 0, a: ["A"], b: ["B"], scoring: card(1, { A: par4(9), B: par4(9) }), mode: "gross", strokes: null });
  assert.deepEqual([level.finished, level.text, level.points], [true, "Halved", [0.5, 0.5]]);
  const none = matchResult({ rules: early, index: 0, a: ["A"], b: ["B"], scoring: card(1, { A: [], B: [] }), mode: "gross", strokes: null });
  assert.deepEqual([none.finished, none.text, none.points], [true, "Halved", [0.5, 0.5]]);
});
