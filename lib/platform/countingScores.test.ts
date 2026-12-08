import assert from "node:assert/strict";
import test from "node:test";
import { countingResult, countingTotal } from "./countingScores";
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
