import assert from "node:assert/strict";
import test from "node:test";
import { countingResult, countingTotal, stablefordMixError, stablefordPoints } from "./countingScores";
import { countOf, isCountingScores, roundPointsAvailable, teeTimesNeeded, roundMatches } from "./roundCompetition";

const par = Array.from({ length: 18 }, () => 4);
const card = (toPar: number, played = 18) => Array.from({ length: 18 }, (_, h) => h < played ? 4 + (h === 0 ? toPar : 0) : null);

test("best X of each team count; the lower total wins the point (owner 2026-12-08)", () => {
  const r = countingResult({ teams: [["A1", "A2", "A3"], ["B1", "B2", "B3"]], count: 2, points: 1, par,
    holes: { A1: card(1), A2: card(2), A3: card(9), B1: card(0), B2: card(5), B3: card(6) } });
  assert.equal(r.final, true);
  assert.equal(r.teams[0].toPar, 3, "A1 + A2; A3 dropped");
  assert.equal(r.teams[1].toPar, 5, "B1 + B2");
  assert.deepEqual(r.teams[0].players.map((p) => p.counted), [true, true, false]);
  assert.deepEqual(r.points, [1, 0]);
});

test("a tie splits the points; everyone can count (5 play, 5 count)", () => {
  const tie = countingResult({ teams: [["A1", "A2"], ["B1", "B2"]], count: 5, points: 1, par, holes: { A1: card(1), A2: card(1), B1: card(0), B2: card(2) } });
  assert.equal(tie.teams[0].toPar, 2);
  assert.equal(tie.teams[1].toPar, 2);
  assert.deepEqual(tie.points, [0.5, 0.5]);
  assert.ok(tie.teams.every((t) => t.players.every((p) => p.counted)), "a team with fewer players than Count: all count");
});

test("not final until every card is full: running score from holes played, no points yet", () => {
  const r = countingResult({ teams: [["A1", "A2"], ["B1"]], count: 1, points: 1, par, holes: { A1: card(-1, 9), B1: card(0) } });
  assert.equal(r.final, false);
  assert.equal(r.teams[0].toPar, -1, "A2 hasn't started: A1 counts");
  assert.equal(r.teams[0].players[1].toPar, null);
  assert.deepEqual(r.points, [0, 0]);
});

test("net: handicap strokes come off before counting", () => {
  const received = { A1: Array.from({ length: 18 }, (_, h) => h < 10 ? 1 : 0) };
  const r = countingResult({ teams: [["A1"], ["B1"]], count: 1, points: 2, par, holes: { A1: card(8), B1: card(0) }, received });
  assert.equal(r.teams[0].toPar, -2);
  assert.deepEqual(r.points, [2, 0]);
});

test("counting total for simulated rounds; the format's settings", () => {
  assert.equal(countingTotal([75, 70, 80, 72], 3), 217);
  assert.equal(countingTotal([75], 3), 75);
  const settings = { players: 10, pointsPerMatch: 1, matchType: "Stroke Play" as const, nassau: false, scoring: "Net" as const, format: "Counting Scores" as const, count: 4 };
  assert.equal(isCountingScores(settings), true);
  assert.equal(roundMatches(settings), 0);
  assert.equal(roundPointsAvailable(settings), 1);
  assert.equal(teeTimesNeeded(settings), 3);
  assert.equal(countOf({}), 4);
  assert.equal(countOf({ count: 500 }), 100);
});

test("Stableford counting (owner 2026-12-16): best X Stableford point totals, most points wins, net strokes first", () => {
  const par = Array(18).fill(4);
  const card = (n: number) => Array(18).fill(n);
  // A: two pars (36 pts each) + a bogey card (18). B: a birdie card (54) + two double-bogey cards (0).
  const holes = { a1: card(4), a2: card(4), a3: card(5), b1: card(3), b2: card(6), b3: card(6) };
  const r = countingResult({ teams: [["a1", "a2", "a3"], ["b1", "b2", "b3"]], holes, par, count: 2, points: 1, by: "stableford" });
  assert.equal(r.by, "stableford");
  assert.deepEqual([r.teams[0].points, r.teams[1].points], [72, 54]);
  assert.deepEqual(r.points, [1, 0]);
  assert.equal(r.teams[0].toPar, null);
  assert.deepEqual(r.teams[1].players.map((p) => p.counted), [true, true, false].map((_, i) => i < 2));
  // Strokes on the same cards: A 0 + 0 = E, B −18 + 36 = +18 → A still wins, and lower is better.
  const s = countingResult({ teams: [["a1", "a2", "a3"], ["b1", "b2", "b3"]], holes, par, count: 2, points: 1 });
  assert.deepEqual([s.by, s.teams[0].toPar, s.teams[1].toPar, s.teams[0].points], ["strokes", 0, 18, null]);
  // Net: a stroke received on every hole turns a bogey card into 36 points.
  const net = countingResult({ teams: [["a3"], ["b1"]], holes, par, count: 1, points: 1, by: "stableford", received: { a3: Array(18).fill(1) } });
  assert.deepEqual([net.teams[0].points, net.teams[1].points, net.points], [36, 54, [0, 1]]);
  assert.equal(stablefordPoints(1, 4), 5);
  assert.equal(stablefordPoints(9, 4), 0);
});

test("Stableford can't be mixed with strokes when the trip adds strokes across rounds (owner rule a)", () => {
  const stable = { format: "Counting Scores", countBy: "stableford" };
  assert.equal(stablefordMixError({ teamWinBy: "points", compFormats: { "0-0": stable } }), null);
  assert.equal(stablefordMixError({ compFormats: { "0-0": stable } }), null);
  assert.match(stablefordMixError({ teamWinBy: "counting", compFormats: { "0-0": stable } })!, /can't count Stableford/);
  assert.equal(stablefordMixError({ teamWinBy: "strokes", compFormats: { "0-0": stable }, compRounds: { "0-0": false } }), null);
  assert.equal(stablefordMixError({ teamWinBy: "players", compFormats: { "0-0": { format: "Counting Scores" } } }), null);
});
