import { test } from "node:test";
import assert from "node:assert/strict";
import { playerRecords } from "./playerPoints.ts";
import { rules } from "./fixtures.test-helpers.ts";
import type { MatchResult } from "./types.ts";

const m = (round: number, index: number, a: string[], b: string[], over: Partial<MatchResult> = {}): MatchResult => ({
  round, index, a, b, kind: "match", mode: "gross", lead: 0, thru: 18, finished: true, text: "AS", nassau: null,
  points: [0, 0], projected: [0, 0], holes: [], order: [], players: [], decidedBy: "holes", ...over,
});

test("each player in a match gets the match's real points for their side (owner 2026-12-30)", () => {
  const r = playerRecords([m(1, 0, ["a", "b"], ["c", "d"], { lead: 3, text: "3&2", points: [2, 0] })], [rules({ pointsPerMatch: 2, format: "Fourball" })]);
  assert.deepEqual(r.a, { played: 1, won: 1, lost: 0, halved: 0, points: 2 });
  assert.deepEqual(r.b, r.a);
  assert.deepEqual(r.c, { played: 1, won: 0, lost: 1, halved: 0, points: 0 });
});

test("a halved match gives each player their side's half", () => {
  const r = playerRecords([m(1, 0, ["a"], ["c"], { points: [0.5, 0.5] })], [rules()]);
  assert.deepEqual([r.a, r.c], [{ played: 1, won: 0, lost: 0, halved: 1, points: 0.5 }, { played: 1, won: 0, lost: 0, halved: 1, points: 0.5 }]);
});

test("Nassau: the points are the front, back and overall parts; won / lost goes by the overall match", () => {
  const r = playerRecords([m(1, 0, ["a"], ["c"], { lead: 1, text: "1 UP", points: [1.5, 0.5] })], [rules({ nassau: true })]);
  assert.deepEqual([r.a, r.c], [{ played: 1, won: 1, lost: 0, halved: 0, points: 1.5 }, { played: 1, won: 0, lost: 1, halved: 0, points: 0.5 }]);
});

test("matches add up across rounds; a live match, a nullified match and a round outside the competition add nothing", () => {
  const r = playerRecords([
    m(1, 0, ["a"], ["c"], { lead: 1, points: [1, 0] }), m(2, 0, ["a"], ["c"], { lead: -2, points: [0, 1] }),
    m(3, 0, ["a"], ["c"], { finished: false, thru: 9, lead: 1, points: [0, 0], projected: [1, 0] }),
    m(4, 0, ["a"], ["c"], { text: "Nullified", decidedBy: "nullified", points: [0, 0] }),
    m(5, 0, ["a"], ["c"], { lead: 1, points: [1, 0] }),
  ], [rules({ round: 1 }), rules({ round: 2 }), rules({ round: 3 }), rules({ round: 4 }), rules({ round: 5, inCompetition: false })]);
  assert.deepEqual(r.a, { played: 2, won: 1, lost: 1, halved: 0, points: 1 });
  assert.deepEqual(r.c, { played: 2, won: 1, lost: 1, halved: 0, points: 1 });
});

test("a 'Both' round counts its net result only; a forfeit counts as a win and a loss", () => {
  const both = playerRecords([m(1, 0, ["a"], ["c"], { mode: "gross", lead: 1, points: [1, 0] }), m(1, 0, ["a"], ["c"], { mode: "net", lead: -1, points: [0, 1] })], [rules({ scoring: "Both" })]);
  assert.deepEqual([both.a.won, both.a.lost, both.c.points], [0, 1, 1]);
  const forfeit = playerRecords([m(1, 0, ["a"], ["c"], { lead: 1, text: "Forfeit", decidedBy: "forfeit", points: [1, 0] })], [rules()]);
  assert.deepEqual([forfeit.a.won, forfeit.c.lost, forfeit.a.points], [1, 1, 1]);
});

test("nobody played: an empty table", () => {
  assert.deepEqual(playerRecords([], [rules()]), {});
});
