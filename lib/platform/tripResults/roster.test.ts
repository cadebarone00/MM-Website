import { test } from "node:test";
import assert from "node:assert/strict";
import { roundRoster } from "./roster.ts";
import { tripResults, type ResultsInput } from "./index.ts";
import { card, rules } from "./fixtures.test-helpers.ts";

const four = Array(18).fill(4);

test("roster: a seat = playing, no seat = sitting out, withdrawn from their round on (seat or not)", () => {
  const scores = { 1: card(1, { a: four, b: four, c: four }), 2: card(2, { a: four, c: four }), 3: card(3, { a: four, b: four, c: four }) };
  const roster = roundRoster(["a", "b", "c", "d"], scores, { c: { round: 2 } });
  assert.deepEqual(roster[1], { a: "playing", b: "playing", c: "playing", d: "sittingOut" });
  assert.deepEqual(roster[2], { a: "playing", b: "sittingOut", c: "withdrawn", d: "sittingOut" });
  assert.deepEqual(roster[3], { a: "playing", b: "playing", c: "withdrawn", d: "sittingOut" });
  assert.equal(roster[4], undefined); // no scoring loaded for it: nothing is known
});

const base = (over: Partial<ResultsInput> = {}): ResultsInput =>
  ({ players: ["a", "b"], teams: [["a"], ["b"]], rounds: [rules()], matches: { 1: [{ a: ["a"], b: ["b"] }] }, scores: { 1: card(1, { a: four, b: four }) }, strokes: {}, teamWin: { by: "points", count: 1 }, individual: null, liveRound: null, ...over });

test("results carry the roster and say when the answer is whole", () => {
  const r = tripResults(base());
  assert.deepEqual(r.roster, { 1: { a: "playing", b: "playing" } });
  assert.deepEqual([r.complete, r.incomplete], [true, []]);
});

test("a round that was played but couldn't be loaded makes the answer not whole", () => {
  const r = tripResults(base({ notLoaded: [2] }));
  assert.deepEqual([r.complete, r.incomplete], [false, ["round 2: scores not loaded"]]);
});

test("a net round where someone has no strokes is played gross, and the answer says so once", () => {
  const twoMatches = { 1: [{ a: ["a"], b: ["b"] }, { a: ["a"], b: ["b"] }] };
  const r = tripResults(base({ rounds: [rules({ scoring: "Net" })], matches: twoMatches, strokes: { 1: { a: Array(18).fill(0) } } }));
  assert.equal(r.matches[0].mode, "gross");
  assert.deepEqual([r.complete, r.incomplete], [false, ["round 1: net not possible, played gross"]]);
  const ok = tripResults(base({ rounds: [rules({ scoring: "Net" })], strokes: { 1: { a: Array(18).fill(0), b: Array(18).fill(0) } } }));
  assert.equal(ok.complete, true);
  const gross = tripResults(base({ rounds: [rules({ scoring: "Gross" })] }));
  assert.equal(gross.complete, true);
});

test("results carry each player's points", () => {
  const r = tripResults(base({ scores: { 1: card(1, { a: Array(18).fill(3), b: four }) } }));
  assert.deepEqual(r.players.a, { played: 1, won: 1, lost: 0, halved: 0, points: 1 });
  assert.deepEqual(r.players.b, { played: 1, won: 0, lost: 1, halved: 0, points: 0 });
});

// Final review fixes (2026-12-30).
const three = Array(18).fill(3);
const twoRounds = (over: Partial<ResultsInput> = {}): ResultsInput => base({
  rounds: [rules({ round: 1 }), rules({ round: 2 })], matches: { 1: [{ a: ["a"], b: ["b"] }], 2: [{ a: ["a"], b: ["b"] }] },
  scores: { 1: card(1, { a: three, b: four }), 2: card(2, { b: four }) }, ...over });

test("a player who withdrew is not given a loss for a later round they never played; the opponent still gets the forfeit win", () => {
  const r = tripResults(twoRounds({ withdrawn: { a: { round: 2, match: null } } }));
  assert.equal(r.roster[2].a, "withdrawn");
  assert.deepEqual(r.players.a, { played: 1, won: 1, lost: 0, halved: 0, points: 1 }); // round 1 only
  assert.deepEqual(r.players.b, { played: 2, won: 1, lost: 1, halved: 0, points: 1 });
});

test("a player who withdrew DURING a round and forfeited their match takes that loss", () => {
  const r = tripResults(twoRounds({ scores: { 1: card(1, { a: three, b: four }), 2: card(2, { a: Array(9).fill(3), b: Array(9).fill(4) }) }, withdrawn: { a: { round: 2, match: "forfeit" } } }));
  const forfeit = r.matches.find((m) => m.round === 2)!;
  assert.deepEqual([forfeit.decidedBy, forfeit.text, forfeit.points], ["forfeit", "Forfeit", [0, 1]]);
  assert.equal(forfeit.holes.filter((h) => h.won !== null).length, 9); // the nine holes played are still listed
  assert.deepEqual(forfeit.players.map((p) => p.id), ["a", "b"]);
  assert.deepEqual(r.players.a, { played: 2, won: 1, lost: 1, halved: 0, points: 1 });
});

test("a nullified match keeps its holes and counts for nobody", () => {
  const r = tripResults(twoRounds({ scores: { 1: card(1, { a: three, b: four }), 2: card(2, { a: Array(9).fill(3), b: Array(9).fill(4) }) }, withdrawn: { a: { round: 2, match: "nullify" } } }));
  const gone = r.matches.find((m) => m.round === 2)!;
  assert.deepEqual([gone.decidedBy, gone.points], ["nullified", [0, 0]]);
  assert.equal(gone.holes.filter((h) => h.won !== null).length, 9);
  assert.equal(r.players.b.played, 1);
});

test("a loaded round with no groups yet is left out of the roster (nobody is 'sitting out' of a round that hasn't been set up)", () => {
  const empty = { ...card(2, {}), groups: [] };
  const r = tripResults(base({ scores: { 1: card(1, { a: four, b: four }), 2: empty } }));
  assert.deepEqual(Object.keys(r.roster), ["1"]);
});

test("a net round played gross is reported for strokes trips and Counting Scores rounds too, not only matches", () => {
  const strokesTrip = tripResults(base({ teamWin: { by: "strokes", count: 1 }, rounds: [rules({ scoring: "Net", format: "Stroke Play" })], matches: {}, strokes: { 1: { a: Array(18).fill(0) } } }));
  assert.deepEqual(strokesTrip.incomplete, ["round 1: net not possible, played gross"]);
  const counting = tripResults(base({ rounds: [rules({ scoring: "Net", format: "Counting Scores", count: 1 })], matches: {}, strokes: {} }));
  assert.deepEqual(counting.incomplete, ["round 1: net not possible, played gross"]);
  const fine = tripResults(base({ teamWin: { by: "strokes", count: 1 }, rounds: [rules({ scoring: "Net", format: "Stroke Play" })], matches: {}, strokes: { 1: { a: Array(18).fill(0), b: Array(18).fill(0) } } }));
  assert.equal(fine.complete, true);
});
