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

// Hole by hole (owner 2026-12-30, results truth Part A): the walk the engine already does, kept in the result.
const counted = (r: ReturnType<typeof matchResult>) => r.holes.filter((h) => h.won !== null);
const run = (over: Parameters<typeof rules>[0], cards: Record<string, (number | null)[]>, a: string[], b: string[], extra: Partial<Parameters<typeof matchResult>[0]> = {}, startHole?: number) =>
  matchResult({ rules: rules(over), index: 0, a, b, scoring: card(1, cards, startHole), mode: "gross", strokes: null, ...extra });

test("holes: all 18 in card order; the counted ones give the result; holes after a close-out keep their scores but aren't counted", () => {
  const r = run({}, { A: Array(18).fill(3), B: Array(18).fill(4) }, ["A"], ["B"]);
  assert.equal(r.holes.length, 18);
  assert.deepEqual(r.holes[0], { hole: 1, par: 4, a: 3, b: 4, won: 1, lead: 1 });
  assert.equal(r.holes[9].lead, 10);
  assert.deepEqual([r.holes[10].a, r.holes[10].b, r.holes[10].won, r.holes[10].lead], [3, 4, null, null]);
  assert.deepEqual([r.thru, r.lead, r.text, r.decidedBy], [10, 10, "10&8", "holes"]);
  assert.equal(counted(r).length, r.thru);
  assert.equal(counted(r).at(-1)!.lead, r.lead);
  assert.deepEqual(r.order.slice(0, 3), [1, 2, 3]);
  assert.deepEqual(r.players, [{ id: "A", side: 0, gross: Array(18).fill(3), strokes: null }, { id: "B", side: 1, gross: Array(18).fill(4), strokes: null }]);
});

test("holes: a back-nine start is walked in the order played, listed in card order", () => {
  const a = Array(18).fill(4), b = Array(18).fill(4); a[9] = 3; // A wins hole 10, the first hole played
  const r = run({}, { A: a, B: b }, ["A"], ["B"], { startHole: 10 }, 10);
  assert.equal(r.order[0], 10);
  assert.deepEqual([r.holes[9].hole, r.holes[9].won, r.holes[9].lead], [10, 1, 1]);
  assert.equal(r.holes[0].lead, 1); // hole 1 is the 10th hole played: still 1 up
  assert.deepEqual([r.text, r.thru], ["1 UP", 18]);
});

test("holes: fourball waits for every partner; nothing after the open hole is counted", () => {
  const four = Array(18).fill(4), open = four.map((s, i) => (i === 2 ? null : s));
  const r = run({ format: "Fourball" }, { A: Array(18).fill(3), A2: open, B: four, B2: four }, ["A", "A2"], ["B", "B2"]);
  assert.equal(r.thru, 2);
  assert.deepEqual(counted(r).map((h) => h.hole), [1, 2]);
  assert.equal(r.holes[2].a, null);
  assert.equal(r.holes[3].a, 3); // scored, shown, not counted yet
  assert.equal(r.holes[3].won, null);
});

test("holes: a net result carries the strokes it gave and net side scores; the gross result of the same match carries none", () => {
  const strokes = { A: Array(18).fill(0), B: [1, ...Array(17).fill(0)] };
  const cards = { A: Array(18).fill(4), B: Array(18).fill(4) };
  const net = run({ scoring: "Net" }, cards, ["A"], ["B"], { mode: "net", strokes });
  assert.equal(net.mode, "net");
  assert.deepEqual(net.players[1].strokes, strokes.B);
  assert.deepEqual([net.holes[0].a, net.holes[0].b, net.holes[0].won], [4, 3, -1]);
  const gross = run({ scoring: "Both" }, cards, ["A"], ["B"], { mode: "gross", strokes });
  assert.deepEqual([gross.players[1].strokes, gross.holes[0].b, gross.holes[0].won], [null, 4, 0]);
  // Net asked for but someone has no strokes: played gross, and no dots.
  const fell = run({ scoring: "Net" }, cards, ["A"], ["B"], { mode: "net", strokes: { A: strokes.A } });
  assert.deepEqual([fell.mode, fell.players[0].strokes], ["gross", null]);
});

test("holes: a shared-ball net match has side strokes, so no player has strokes of their own", () => {
  const cards = { A: Array(18).fill(4), A2: Array(18).fill(4), B: Array(18).fill(4), B2: Array(18).fill(4) };
  const r = run({ format: "Scramble", scoring: "Net" }, cards, ["A", "A2"], ["B", "B2"], { mode: "net", strokes: null, sideStrokes: [[1, ...Array(17).fill(0)], Array(18).fill(0)] });
  assert.equal(r.mode, "net");
  assert.ok(r.players.every((p) => p.strokes === null));
  assert.deepEqual([r.holes[0].a, r.holes[0].b, r.holes[0].won], [3, 4, 1]);
});

test("holes: a stroke-play match lists the strokes saved and the running difference", () => {
  const a = [3, 4, 6, ...Array(15).fill(4)], b = Array(18).fill(4);
  const r = run({ matchType: "Stroke Play" }, { A: a, B: b }, ["A"], ["B"]);
  assert.deepEqual(r.holes.slice(0, 3).map((h) => [h.won, h.lead]), [[1, 1], [0, 1], [-1, -1]]);
  assert.equal(counted(r).length, 18);
  assert.equal(r.kind, "stroke");
});

test("holes: Nassau plays all 18, and an ended-early round is decided where it stands", () => {
  const nassau = run({ nassau: true }, { A: Array(18).fill(3), B: Array(18).fill(4) }, ["A"], ["B"]);
  assert.equal(counted(nassau).length, 18);
  const early = run({ endedEarly: true }, { A: Array(9).fill(3), B: Array(9).fill(4) }, ["A"], ["B"]);
  assert.deepEqual([early.decidedBy, counted(early).length, early.finished], ["endedEarly", 9, true]);
});

test("holes: a Press match lists who won each hole; its score stays the press points", () => {
  const r = run({ format: "Press Singles" }, { A: [3, ...Array(17).fill(4)], B: Array(18).fill(4) }, ["A"], ["B"]);
  assert.equal(r.decidedBy, "press");
  assert.equal(r.holes.length, 18);
  assert.deepEqual([r.holes[0].won, r.holes[1].won], [1, 0]);
  assert.ok(r.press);
});

test("holes: in an ended-early round, a match the holes already decided is still 'holes'; only one cut short is 'endedEarly'", () => {
  const all18 = run({ endedEarly: true }, { A: Array(18).fill(3), B: Array(18).fill(4) }, ["A"], ["B"], {});
  assert.equal(all18.decidedBy, "holes"); // closed out 10&8 on its own
  const full = run({ endedEarly: true, nassau: true }, { A: Array(18).fill(4), B: Array(18).fill(4) }, ["A"], ["B"]);
  assert.equal(full.decidedBy, "holes"); // played all 18
  const cut = run({ endedEarly: true }, { A: [3, ...Array(8).fill(4)], B: Array(9).fill(4) }, ["A"], ["B"]);
  assert.deepEqual([cut.decidedBy, cut.finished, cut.text], ["endedEarly", true, "1 UP"]);
});

test("holes: a net fourball that starts on hole 10, closed out before the turn back to hole 1", () => {
  const four = Array(18).fill(4), strokes = { A: Array(18).fill(0), A2: Array(18).fill(0), B: Array(18).fill(0), B2: Array(18).fill(0) };
  strokes.A2[9] = 1; // A2 gets a stroke on hole 10, the first hole played
  const r = run({ format: "Fourball", scoring: "Net" }, { A: four, A2: four, B: four, B2: four }, ["A", "A2"], ["B", "B2"], { mode: "net", strokes, startHole: 10 }, 10);
  assert.deepEqual([r.mode, r.order[0], r.holes[9].a, r.holes[9].b, r.holes[9].won, r.holes[9].lead], ["net", 10, 3, 4, 1, 1]);
  assert.deepEqual([r.text, r.thru, r.holes[8].lead], ["1 UP", 18, 1]); // hole 9 is the last hole played
  assert.deepEqual(r.players[1].strokes, strokes.A2);
});
