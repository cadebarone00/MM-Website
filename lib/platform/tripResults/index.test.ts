import assert from "node:assert/strict";
import { test } from "node:test";
import { tripResults, type ResultsInput } from "./index.ts";
import { card, rules } from "./fixtures.test-helpers.ts";
import { DEFAULT_PAR } from "./types.ts";

const par = DEFAULT_PAR;
const holes = (delta: number) => par.map(p => p + delta);
const M = ["m1", "m2", "m3", "m4", "m5", "m6"], W = ["w1", "w2", "w3", "w4", "w5"];

function base(over: Partial<ResultsInput> = {}): ResultsInput {
  return { players: [...M, ...W], teams: [M, W], rounds: [rules()], matches: {}, scores: {}, strokes: {}, teamWin: { by: "points", count: 1 }, individual: null, liveRound: null, ...over };
}

test("6 v 5 singles: 5 matches, sitOuts = 1 Maroon player for that round", () => {
  const pairs = W.map((w, i) => ({ a: [M[i]], b: [w] }));
  const players = Object.fromEntries([...M.slice(0, 5).map(id => [id, holes(0)]), ...W.map(id => [id, holes(1)])]);
  const r = tripResults(base({ matches: { 1: pairs }, scores: { 1: card(1, players) } }));
  assert.equal(r.matches.length, 5);
  assert.deepEqual(r.sitOuts, [{ round: 1, team: 0, ids: ["m6"] }]);
  assert.deepEqual(r.team?.won, [5, 0]);
});

test("6 v 5 fourball (2 matches): 2 Maroon + 1 White sit out", () => {
  const matches = [{ a: ["m1", "m2"], b: ["w1", "w2"] }, { a: ["m3", "m4"], b: ["w3", "w4"] }];
  const r = tripResults(base({ rounds: [rules({ format: "Fourball" })], matches: { 1: matches }, scores: { 1: card(1, { m1: holes(0), w1: holes(0), m2: holes(0), w2: holes(0), m3: holes(0), w3: holes(0), m4: holes(0), w4: holes(0) }) } }));
  assert.deepEqual(r.sitOuts, [{ round: 1, team: 0, ids: ["m5", "m6"] }, { round: 1, team: 1, ids: ["w5"] }]);
});

test("Both net and gross on a 'Both' round: two MatchResults per match, net decides team points", () => {
  // m1 beats w1 gross (par vs bogey), but w1 gets a stroke every hole -> net w1 ahead.
  const scores = { 1: card(1, { m1: holes(0), w1: holes(1) }) };
  const ones = par.map(() => 2);
  const r = tripResults(base({ teams: [["m1"], ["w1"]], players: ["m1", "w1"], rounds: [rules({ scoring: "Both" })], matches: { 1: [{ a: ["m1"], b: ["w1"] }] }, scores, strokes: { 1: { m1: par.map(() => 0), w1: ones } } }));
  assert.deepEqual(r.matches.map(m => m.mode), ["gross", "net"]);
  assert.ok(r.matches[0].lead > 0);
  assert.ok(r.matches[1].lead < 0);
  assert.deepEqual(r.team?.won, [0, 1]);
});

test("Both round with no strokes: one gross result, still counted", () => {
  const scores = { 1: card(1, { m1: holes(0), w1: holes(1) }) };
  const r = tripResults(base({ teams: [["m1"], ["w1"]], players: ["m1", "w1"], rounds: [rules({ scoring: "Both" })], matches: { 1: [{ a: ["m1"], b: ["w1"] }] }, scores }));
  assert.equal(r.matches.length, 1);
  assert.equal(r.matches[0].mode, "gross");
  assert.deepEqual(r.team?.won, [1, 0]);
});

test("no teams -> team null; individual null -> individual []", () => {
  const r = tripResults(base({ teams: null }));
  assert.equal(r.team, null);
  assert.deepEqual(r.individual, []);
  assert.deepEqual(r.sitOuts, []);
});

test("rounds out of the competition are skipped", () => {
  const r = tripResults(base({ rounds: [rules({ inCompetition: false })], matches: { 1: [{ a: ["m1"], b: ["w1"] }] }, scores: { 1: card(1, { m1: holes(0), w1: holes(1) }) } }));
  assert.equal(r.matches.length, 0);
  assert.deepEqual(r.sitOuts, []);
});

test("whole trip: 3 rounds (Fourball, Scramble, Singles) -> points add, scramble round absent from individual", () => {
  const T: [string[], string[]] = [["m1", "m2"], ["w1", "w2"]];
  const all = { m1: holes(0), m2: holes(0), w1: holes(1), w2: holes(1) };
  const scramble = { m1: holes(0), m2: holes(0), w1: holes(1), w2: holes(1) };
  const r = tripResults(base({
    players: [...T[0], ...T[1]], teams: T, individual: "Stroke Play",
    rounds: [rules({ round: 1, format: "Fourball" }), rules({ round: 2, format: "Scramble" }), rules({ round: 3, format: "Singles" })],
    matches: { 1: [{ a: T[0], b: T[1] }], 2: [{ a: T[0], b: T[1] }], 3: [{ a: ["m1"], b: ["w1"] }, { a: ["m2"], b: ["w2"] }] },
    scores: { 1: card(1, all), 2: card(2, scramble), 3: card(3, all) },
  }));
  assert.equal(r.matches.length, 4);
  assert.deepEqual(r.team?.won, [4, 0]);
  const m1 = r.individual.find(x => x.id === "m1")!;
  assert.equal(m1.rounds, 2); // rounds 1 and 3 only
  assert.equal(m1.gross, 0);
});

test("Counting Scores round adds its points", () => {
  const T: [string[], string[]] = [["m1", "m2"], ["w1", "w2"]];
  const r = tripResults(base({
    players: [...T[0], ...T[1]], teams: T, rounds: [rules({ format: "Counting Scores", pointsPerMatch: 2, count: 2 })],
    scores: { 1: card(1, { m1: holes(0), m2: holes(0), w1: holes(1), w2: holes(1) }) },
  }));
  assert.deepEqual(r.team?.won, [2, 0]);
  assert.equal(r.matches.length, 0);
});

test("strokes trips: team toPar from entered holes", () => {
  const T: [string[], string[]] = [["m1"], ["w1"]];
  const r = tripResults(base({ players: ["m1", "w1"], teams: T, teamWin: { by: "strokes", count: 1 }, rounds: [rules()], scores: { 1: card(1, { m1: holes(0), w1: holes(1) }) } }));
  assert.equal(r.team?.by, "strokes");
  assert.deepEqual(r.team?.strokes, [0, 18]);
});

test("TO WIN covers every competition round, even ones not played yet (only round 1 scored)", () => {
  const T: [string[], string[]] = [["m1", "m2"], ["w1", "w2"]];
  const r = tripResults(base({
    players: [...T[0], ...T[1]], teams: T,
    // R1 Singles (2 matches × 1), R2 Fourball Nassau (1 match × 1 × 2), R3 no matches set yet (its settings say 4), R4 out.
    rounds: [rules({ round: 1 }), rules({ round: 2, format: "Fourball", nassau: true }), rules({ round: 3, pointsAvailable: 4 }), rules({ round: 4, inCompetition: false, pointsAvailable: 9 })],
    matches: { 1: [{ a: ["m1"], b: ["w1"] }, { a: ["m2"], b: ["w2"] }], 2: [{ a: T[0], b: T[1] }] },
    scores: { 1: card(1, { m1: holes(0), m2: holes(0), w1: holes(1), w2: holes(1) }) },
  }));
  assert.deepEqual(r.team?.won, [2, 0]);
  assert.equal(r.team?.available, 2 + 2 + 4);
});

test("a live Counting Scores round adds half its points to each team's Projected", () => {
  const T: [string[], string[]] = [["m1", "m2"], ["w1", "w2"]];
  const front = (delta: number) => holes(delta).map((s, i) => i < 9 ? s : null);
  const r = tripResults(base({
    players: [...T[0], ...T[1]], teams: T, rounds: [rules({ format: "Counting Scores", pointsPerMatch: 2, count: 2 })],
    scores: { 1: card(1, { m1: front(0), m2: front(0), w1: front(1), w2: front(1) }) }, liveRound: 1,
  }));
  assert.deepEqual(r.team?.won, [0, 0]);
  assert.deepEqual(r.team?.projected, [1, 1]);
  assert.equal(r.team?.available, 2);
});

test("strokes trips, Net round: one scored player without strokes → gross for everyone that round", () => {
  const T: [string[], string[]] = [["m1"], ["w1"]];
  const ones = par.map(() => 1);
  const input = { players: ["m1", "w1"], teams: T, teamWin: { by: "strokes", count: 1 } as const, rounds: [rules({ scoring: "Net" })], scores: { 1: card(1, { m1: holes(0), w1: holes(1) }) } };
  assert.deepEqual(tripResults(base({ ...input, strokes: { 1: { w1: ones } } })).team?.strokes, [0, 18]);
  assert.deepEqual(tripResults(base({ ...input, strokes: { 1: { m1: par.map(() => 0), w1: ones } } })).team?.strokes, [0, 0]);
});

test("a match takes the start hole of the group holding all its players", () => {
  const scores = card(1, { m1: holes(0), w1: holes(0) }, 10);
  const other = { id: "g0", groupNumber: 0, lockedAt: null, startHole: 1, players: [{ profileId: "m1" }, { profileId: "x" }] };
  const s = { ...scores, groups: [other, ...scores.groups] } as typeof scores;
  // Holes 10–18 entered only: from hole 10 the match is thru 9; from hole 1 it would be thru 0.
  const back = holes(0).map((x, i) => i >= 9 ? x : null);
  const withBack = { ...s, entries: card(1, { m1: back, w1: back }).entries };
  const r = tripResults(base({ teams: [["m1"], ["w1"]], players: ["m1", "w1"], matches: { 1: [{ a: ["m1"], b: ["w1"] }] }, scores: { 1: withBack } }));
  assert.equal(r.matches[0].thru, 9);
});

// Round Moments Step 5c: Withdrawn (WD).
test("WD: Forfeit gives the other side the match, Nullify counts nothing, earlier rounds stay", () => {
  const two = [rules({ round: 1 }), rules({ round: 2 })];
  const scores = { 1: card(1, { m1: holes(0), w1: holes(1) }), 2: card(2, { m1: holes(-1), w1: holes(0) }) };
  const run = (match: "forfeit" | "nullify") => tripResults(base({ teams: [["m1"], ["w1"]], players: ["m1", "w1"], rounds: two,
    matches: { 1: [{ a: ["m1"], b: ["w1"] }], 2: [{ a: ["m1"], b: ["w1"] }] }, scores, withdrawn: { m1: { round: 2, match } } }));
  const forfeit = run("forfeit");
  assert.deepEqual(forfeit.matches.map((m) => [m.round, m.text, m.points]), [[1, "10&8", [1, 0]], [2, "Forfeit", [0, 1]]], "round 1 counts as played; round 2 goes to White");
  const nullified = run("nullify");
  assert.deepEqual(nullified.matches[1].points, [0, 0]);
  assert.equal(nullified.matches[1].text, "Nullified");
});

test("WD: later rounds drop the player; a singles side left empty forfeits; Alternate Shot one short forfeits; Fourball plays on", () => {
  const rounds = [rules({ round: 1 }), rules({ round: 2, format: "Alternate Shot" }), rules({ round: 3, format: "Fourball" })];
  const scores = { 2: card(2, { m1: holes(0), m2: holes(0), w1: holes(1), w2: holes(1) }), 3: card(3, { m2: holes(-1), w1: holes(0), w2: holes(0) }) };
  const r = tripResults(base({ teams: [["m1", "m2"], ["w1", "w2"]], players: ["m1", "m2", "w1", "w2"], rounds, scores,
    matches: { 1: [{ a: ["m1"], b: ["w1"] }], 2: [{ a: ["m1", "m2"], b: ["w1", "w2"] }], 3: [{ a: ["m1", "m2"], b: ["w1", "w2"] }] },
    withdrawn: { m1: { round: 1, match: null } } }));
  const byRound = (n: number) => r.matches.filter((m) => m.round === n);
  assert.equal(byRound(1).length, 0, "no scores in round 1, so no match rows there");
  assert.deepEqual([byRound(2)[0].text, byRound(2)[0].points], ["Forfeit", [0, 1]], "can't alternate alone");
  assert.deepEqual(byRound(3)[0].a, ["m2"], "Fourball: Maroon plays on one short");
  assert.ok(byRound(3)[0].lead > 0, "and m2's birdies still win holes");
});

test("WD: bottom of the individual board as WD, scores kept", () => {
  const r = tripResults(base({ individual: "Stroke Play", teams: null, players: ["m1", "w1", "w2"], rounds: [rules({ format: "Stroke Play", matchType: "Stroke Play" })],
    scores: { 1: card(1, { m1: holes(-2), w1: holes(1), w2: holes(0) }) }, withdrawn: { m1: { round: 1, match: null } } }));
  assert.deepEqual(r.individual.map((row) => [row.id, row.position]), [["w2", "1"], ["w1", "2"], ["m1", "WD"]]);
  assert.equal(r.individual[2].gross, -36, "their scores stay");
});
