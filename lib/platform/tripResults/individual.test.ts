import test from "node:test";
import assert from "node:assert/strict";
import { individualBoard, outOfContention, rankIndividual, type IndividualRow } from "./individual.ts";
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

// Results truth Part A (owner 2026-12-30): one ranking function for every view of the board.
const irow = (id: string, over: Partial<IndividualRow> = {}): IndividualRow => ({ id, position: "", inContention: true, gross: null, net: null, points: null,
  todayGross: null, todayNet: null, todayPoints: null, thru: "", rounds: 0, ...over });
const BOARD = [
  irow("a", { gross: 5, net: 1, points: 30, todayGross: 2, todayNet: 0, todayPoints: 16 }),
  irow("b", { gross: 3, net: 1, points: 34, todayGross: null, todayNet: null, todayPoints: null }),
  irow("c", { gross: 3, net: -2, points: 34, todayGross: 4, todayNet: 2, todayPoints: 14 }),
  irow("d"),
  irow("e", { gross: 1, net: 0, points: 36, inContention: false }),
  irow("f", { gross: -4, net: -6, points: 40, withdrawn: true }),
];
const view = (v: Parameters<typeof rankIndividual>[1]) => rankIndividual(BOARD, v).map((r) => `${r.id}:${r.position}`);

test("rankIndividual: gross is the default; ties share a place; no score, Not in Contention and WD go last in that order", () => {
  assert.deepEqual(view({}), ["b:T1", "c:T1", "a:3", "d:—", "e:", "f:WD"]);
});

test("rankIndividual: net, today and Stableford each re-rank by their own column", () => {
  assert.deepEqual(view({ net: true }), ["c:1", "a:T2", "b:T2", "d:—", "e:", "f:WD"]);
  assert.deepEqual(view({ today: true }), ["a:1", "c:2", "b:—", "d:—", "e:", "f:WD"]);
  assert.deepEqual(view({ today: true, net: true }), ["a:1", "c:2", "b:—", "d:—", "e:", "f:WD"]);
  assert.deepEqual(view({ stableford: true }), ["b:T1", "c:T1", "a:3", "d:—", "e:", "f:WD"]);
  assert.deepEqual(view({ stableford: true, today: true }), ["a:1", "c:2", "b:—", "d:—", "e:", "f:WD"]);
});

test("rankIndividual: the rows passed in are not changed, and the board's own order is this function's default view", () => {
  const before = JSON.stringify(BOARD);
  rankIndividual(BOARD, { net: true });
  assert.equal(JSON.stringify(BOARD), before);
  const par = Array(18).fill(4);
  const board = individualBoard({ players: ["x", "y", "z"], rounds: [rules({ format: "Stroke Play", par })], scores: { 1: card(1, { x: par.map((p) => p + 1), y: par, z: par }) }, strokes: {}, kind: "Stroke Play", liveRound: 1 });
  assert.deepEqual(board.map((r) => `${r.id}:${r.position}`), ["y:T1", "z:T1", "x:3"]);
  assert.deepEqual(rankIndividual(board, {}).map((r) => `${r.id}:${r.position}`), ["y:T1", "z:T1", "x:3"]);
});

// Owner 2027-01-01: the row follows the PLAYER's own round. TDY is the round being played, never the calendar day.
const two = [rules({ round: 1, format: "Stroke Play", teeTimeOf: { a: "07:49" } }), rules({ round: 2, format: "Stroke Play", teeTimeOf: { a: "13:30" } })];
const parTotal = DEFAULT_PAR.reduce((sum, p) => sum + p, 0);
/** A round's card with the player's Start pressed or not, and their card submitted or not. */
const seated = (round: number, holes: (number | null)[], at: { started?: boolean; submitted?: boolean } = {}) => {
  const scoring = card(round, { a: holes });
  for (const group of scoring.groups) for (const p of group.players) { p.startedAt = at.started ? "2027-01-07T15:00:00Z" : null; p.submittedAt = at.submitted ? "2027-01-07T19:00:00Z" : null; }
  for (const group of scoring.groups) group.startedAt = null;
  return scoring;
};
const row = (scores: Record<number, ReturnType<typeof card>>) => individualBoard({ ...base, players: ["a"], rounds: two, scores })[0];

test("before their first round: their first round, no holes, its tee time (null when none is set)", () => {
  assert.deepEqual(row({}).current, { round: 1, holes: 0, strokes: null, netStrokes: null, teeTime: "07:49" });
  const noTime = individualBoard({ ...base, players: ["a"], rounds: [rules({ round: 1, format: "Stroke Play" })], scores: {} })[0];
  assert.equal(noTime.current?.teeTime, null);
  assert.equal(row({}).todayGross, null);
});

test("playing: the holes done and that round to par", () => {
  const r = row({ 1: seated(1, par(1, 9), { started: true }) });
  assert.deepEqual(r.current, { round: 1, holes: 9, strokes: null, netStrokes: null, teeTime: "07:49" });
  assert.equal(r.todayGross, 9); assert.equal(r.thru, "Thru 9");
});

test("card in: THRU is the round's score, TDY its to-par, TOT the trip", () => {
  const r = row({ 1: seated(1, par(0).map((p, i) => (i < 4 ? p + 1 : p)), { started: true, submitted: true }) });
  assert.equal(r.current?.strokes, parTotal + 4); assert.equal(r.todayGross, 4); assert.equal(r.gross, 4);
});

test("the organizer turning the next round on changes nothing: the row stays on the finished round", () => {
  // Round 2 exists with the player seated in it, but they have not pressed Start.
  const r = row({ 1: seated(1, par(0).map((p, i) => (i < 4 ? p + 1 : p)), { started: true, submitted: true }), 2: seated(2, []) });
  assert.equal(r.current?.round, 1); assert.equal(r.current?.strokes, parTotal + 4); assert.equal(r.todayGross, 4);
});

test("the player presses Start on the next round: TDY starts over, THRU is that round's tee time until hole 1 is in", () => {
  const first = seated(1, par(0).map((p, i) => (i < 4 ? p + 1 : p)), { started: true, submitted: true });
  const started = row({ 1: first, 2: seated(2, [], { started: true }) });
  assert.deepEqual(started.current, { round: 2, holes: 0, strokes: null, netStrokes: null, teeTime: "13:30" });
  assert.equal(started.todayGross, null); assert.equal(started.gross, 4, "TOT keeps the trip total");
  const holeOne = row({ 1: first, 2: seated(2, [DEFAULT_PAR[0] - 1], { started: true }) });
  assert.equal(holeOne.current?.holes, 1); assert.equal(holeOne.todayGross, -1); assert.equal(holeOne.gross, 3);
});

test("two players on different rounds show their own round on the same board", () => {
  const one = card(1, { a: par(0), b: par(1) }), next = card(2, { a: par(0, 3), b: [] });
  for (const p of one.groups.flatMap(g => g.players)) { p.startedAt = "x"; p.submittedAt = "y"; }
  for (const group of next.groups) { group.startedAt = null; for (const p of group.players) { p.startedAt = p.profileId === "a" ? "x" : null; p.submittedAt = null; } }
  const rows = individualBoard({ ...base, players: ["a", "b"], rounds: two, scores: { 1: one, 2: next } });
  assert.equal(rows.find(r => r.id === "a")!.current?.round, 2);
  assert.equal(rows.find(r => r.id === "b")!.current?.round, 1);
  assert.equal(rows.find(r => r.id === "b")!.current?.strokes, parTotal + 18);
});

test("a round that does not count for the Individual (a shared ball) never becomes the row's round", () => {
  const rounds = [rules({ round: 1, format: "Stroke Play" }), rules({ round: 2, format: "Scramble" })];
  const r = individualBoard({ ...base, players: ["a"], rounds, scores: { 1: seated(1, par(0), { started: true, submitted: true }), 2: seated(2, par(0, 5), { started: true }) } })[0];
  assert.equal(r.current?.round, 1);
});
