import test from "node:test";
import assert from "node:assert/strict";
import { individualBoard, outOfContention } from "./individual.ts";
import { card, rules } from "./fixtures.test-helpers.ts";
import { DEFAULT_PAR } from "./types.ts";

const par = (delta: number, n = 18) => DEFAULT_PAR.slice(0, n).map(p => p + delta);
const base = { kind: "Stroke Play" as const, liveRound: null, strokes: {} };

test("only own-ball rounds count: a Scramble round adds nothing", () => {
  const rows = individualBoard({ ...base, players: ["a"], rounds: [rules({ round: 1, format: "Stroke Play" }), rules({ round: 2, format: "Scramble" })],
    scores: { 1: card(1, { a: par(0) }), 2: card(2, { a: par(1) }) } });
  assert.equal(rows[0].gross, 0);
  assert.equal(rows[0].rounds, 1);
});

test("stroke play: lowest to par first; ties share 'T2'", () => {
  const rows = individualBoard({ ...base, players: ["a", "b", "c", "d"], rounds: [rules({ format: "Stroke Play" })],
    scores: { 1: card(1, { a: par(0).map((x, i) => i < 5 ? x - 1 : x), b: par(0), c: par(0), d: par(1) }) } });
  assert.deepEqual(rows.map(r => r.position), ["1", "T2", "T2", "4"]);
  assert.equal(rows[0].id, "a");
});

test("stableford: most points first (bogey 1, par 2, birdie 3, eagle 4, double+ 0)", () => {
  const holes = [DEFAULT_PAR[0] + 1, DEFAULT_PAR[1], DEFAULT_PAR[2] - 1, DEFAULT_PAR[3] - 2, DEFAULT_PAR[4] + 2];
  const rows = individualBoard({ ...base, kind: "Stableford", players: ["b", "a"], rounds: [rules({ format: "Stableford" })],
    scores: { 1: card(1, { a: holes, b: [DEFAULT_PAR[0], DEFAULT_PAR[1]] }) } });
  assert.equal(rows[0].id, "a"); assert.equal(rows[0].points, 1 + 2 + 3 + 4 + 0);
  assert.equal(rows[1].points, 4);
});

test("today + thru come from the live round ('Thru 7'), 'F' when finished", () => {
  const rows = individualBoard({ ...base, liveRound: 2, players: ["a", "b"], rounds: [rules({ round: 1, format: "Stroke Play" }), rules({ round: 2, format: "Stroke Play" })],
    scores: { 1: card(1, { a: par(0), b: par(0) }), 2: card(2, { a: par(-1, 7), b: par(1) }) } });
  const a = rows.find(r => r.id === "a")!, b = rows.find(r => r.id === "b")!;
  assert.equal(a.thru, "Thru 7"); assert.equal(a.todayGross, -7); assert.equal(a.gross, -7);
  assert.equal(b.thru, "F"); assert.equal(b.todayGross, 18);
});

test("missing a counted round that has groups → Not in Contention, listed last, position ''", () => {
  const rounds = [rules({ format: "Stroke Play" })];
  const scores = { 1: card(1, { a: par(0) }) };
  assert.deepEqual([...outOfContention(["a", "b"], rounds, scores)], ["b"]);
  const rows = individualBoard({ ...base, players: ["b", "a"], rounds, scores });
  assert.equal(rows[1].id, "b"); assert.equal(rows[1].position, ""); assert.equal(rows[1].inContention, false);
  assert.equal(rows[0].inContention, true);
});

test("no holes yet → position '—' after players with scores", () => {
  const rows = individualBoard({ ...base, players: ["a", "b"], rounds: [rules({ format: "Stroke Play" })],
    scores: { 1: card(1, { a: [], b: par(0, 3) }) } });
  assert.deepEqual(rows.map(r => [r.id, r.position]), [["b", "1"], ["a", "—"]]);
  assert.equal(rows[1].gross, null); assert.equal(rows[1].thru, "");
});

test("net totals use the round's strokes; rounds without strokes give net = gross", () => {
  const rounds = [rules({ round: 1, format: "Stroke Play" }), rules({ round: 2, format: "Stroke Play" })];
  const scores = { 1: card(1, { a: par(1) }), 2: card(2, { a: par(0) }) };
  const withS = individualBoard({ ...base, players: ["a"], rounds, scores, strokes: { 1: { a: Array.from({ length: 18 }, (_, i) => i < 4 ? 1 : 0) } } });
  assert.equal(withS[0].gross, 18); assert.equal(withS[0].net, 14);
  const none = individualBoard({ ...base, players: ["a"], rounds, scores });
  assert.equal(none[0].net, none[0].gross);
});
