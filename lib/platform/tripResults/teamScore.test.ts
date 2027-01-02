import { test } from "node:test";
import assert from "node:assert/strict";
import { dayPoints, decidingMatches, teamPointsScore, teamStrokesScore } from "./teamScore.ts";
import { countingResult } from "../countingScores.ts";
import { toParLabel } from "../teamWin.ts";
import { rules } from "./fixtures.test-helpers.ts";
import type { MatchResult } from "./types.ts";

const m = (round: number, index: number, over: Partial<MatchResult> = {}): MatchResult => ({
  round, index, a: ["A"], b: ["B"], kind: "match", mode: "gross", lead: 0, thru: 18, finished: true, text: "AS", nassau: null,
  points: [0, 0], projected: [0, 0], holes: [], order: [], players: [], decidedBy: "holes", ...over,
});

test("points: two rounds of matches add up; available = matches × points (× 2 with Nassau: front ½, back ½, overall 1)", () => {
  const matches = [
    m(1, 0, { points: [1, 0], projected: [1, 0] }), m(1, 1, { points: [0.5, 0.5], projected: [0.5, 0.5] }),
    m(2, 0, { points: [0, 3], projected: [0, 3] }),
  ];
  const s = teamPointsScore(matches, [], [rules({ round: 1 }), rules({ round: 2, pointsPerMatch: 1, nassau: true })]);
  assert.equal(s.by, "points");
  assert.deepEqual([s.won, s.projected, s.available, s.strokes, s.counted], [[1.5, 3.5], [1.5, 3.5], 4, null, null]);
});

test("points: projected adds live matches by their current lead", () => {
  const matches = [m(1, 0, { points: [1, 0], projected: [1, 0] }), m(1, 1, { points: [1, 0], projected: [1, 0] }), m(1, 2, { finished: false, thru: 9, lead: 1, points: [0, 0], projected: [1, 0] }), m(1, 3, { points: [0, 1], projected: [0, 1] })];
  const s = teamPointsScore(matches, [], [rules()]);
  assert.deepEqual([s.won, s.projected], [[2, 1], [3, 1]]);
});

test("points: Counting Scores round pays its points to the lower team total; tie splits", () => {
  const par = Array(18).fill(4);
  const low = Array(18).fill(4), high = Array(18).fill(5);
  const win = countingResult({ teams: [["a"], ["b"]], holes: { a: low, b: high }, par, count: 1, points: 2 });
  const tie = countingResult({ teams: [["a"], ["b"]], holes: { a: low, b: low }, par, count: 1, points: 2 });
  const s = teamPointsScore([], [
    { round: 1, points: win.points, final: win.final, available: 2 }, { round: 2, points: tie.points, final: tie.final, available: 2 },
  ], [rules({ round: 1 }), rules({ round: 2 })]);
  assert.deepEqual([s.won, s.projected, s.available], [[3, 1], [3, 1], 4]);
});

test("points: Both rounds count net matches only; Gross rounds count gross", () => {
  const matches = [
    m(1, 0, { mode: "gross", points: [1, 0], projected: [1, 0] }), m(1, 0, { mode: "net", points: [0, 1], projected: [0, 1] }),
    m(2, 0, { mode: "gross", points: [1, 0], projected: [1, 0] }), m(2, 0, { mode: "net", points: [0, 1], projected: [0, 1] }),
  ];
  const s = teamPointsScore(matches, [], [rules({ round: 1, scoring: "Both" }), rules({ round: 2, scoring: "Gross" })]);
  assert.deepEqual([s.won, s.available], [[1, 1], 2]);
});

test("rounds off for competition don't count (points)", () => {
  const s = teamPointsScore([m(1, 0, { points: [1, 0], projected: [1, 0] }), m(2, 0, { points: [1, 0], projected: [1, 0] })], [{ round: 2, points: [2, 0], final: true, available: 2 }], [rules({ round: 1 }), rules({ round: 2, inCompetition: false })]);
  assert.deepEqual([s.won, s.available], [[1, 0], 1]);
});

test("counting, count 4: −1,−1,−1,+3,+7,+10 → team E", () => {
  const s = teamStrokesScore({ by: "counting", count: 4 }, [["a", "b", "c", "d", "e", "f"], ["g", "h", "i", "j", "k"]], [rules({ round: 1 })],
    { 1: { a: -1, b: -1, c: -1, d: 3, e: 7, f: 10, g: 0, h: 0, i: 0, j: 0, k: 0 } }, new Set());
  assert.equal(toParLabel(s.strokes![0]!), "E");
  assert.equal(s.counted, 4);
});

test("counting never counts more than the smaller team has", () => {
  const s = teamStrokesScore({ by: "counting", count: 4 }, [["a", "b", "c", "d"], ["g"]], [rules({ round: 1 })],
    { 1: { a: -1, b: -1, c: -1, d: 3, g: 0 } }, new Set());
  assert.deepEqual([s.strokes, s.counted], [[-1, 0], 1]);
});

test("total strokes: uneven teams drop the bigger team's worst so both count the same number", () => {
  const s = teamStrokesScore({ by: "strokes", count: 4 }, [["a", "b", "c"], ["d", "e"]], [rules({ round: 1 }), rules({ round: 2 })],
    { 1: { a: -1, b: 0, c: 8, d: 1, e: 2 }, 2: { a: 0, b: 1, c: 9, d: 0, e: 0 } }, new Set());
  assert.deepEqual([s.strokes, s.counted, s.by, s.won], [[0, 3], 2, "strokes", null]);
});

test("best players (trip), count 2: each player's trip total, team keeps its best 2 players", () => {
  const s = teamStrokesScore({ by: "players", count: 2 }, [["a", "b", "c"], ["d", "e", "f"]], [rules({ round: 1 }), rules({ round: 2 })],
    { 1: { a: -2, b: 0, c: 4, d: 0, e: 0, f: 0 }, 2: { a: 0, b: 1, c: 5, d: 1, e: 1, f: 1 } }, new Set());
  assert.deepEqual(s.strokes, [-1, 2]);
});

test("best players: a Not in Contention player can't be counted", () => {
  const s = teamStrokesScore({ by: "players", count: 2 }, [["a", "b", "c"], ["d", "e"]], [rules({ round: 1 })],
    { 1: { a: -5, b: 1, c: 2, d: 0, e: 0 } }, new Set(["a"]));
  assert.equal(s.strokes![0], 3);
});

test("rounds off for competition don't count (strokes)", () => {
  const s = teamStrokesScore({ by: "strokes", count: 4 }, [["a"], ["b"]], [rules({ round: 1 }), rules({ round: 2, inCompetition: false })],
    { 1: { a: 1, b: 2 }, 2: { a: 10, b: -10 } }, new Set());
  assert.deepEqual(s.strokes, [1, 2]);
});

test("strokes: a team with nothing yet is null", () => {
  const s = teamStrokesScore({ by: "strokes", count: 4 }, [["a"], ["b"]], [rules()], { 1: { a: 1, b: null } }, new Set());
  assert.deepEqual(s.strokes, [1, null]);
});

// Results truth Part A (owner 2026-12-30): points by round, TO WIN / RETAIN, the one "which result decides" rule.
test("byRound: each round's points; they add up to the trip's; a Counting Scores round is one of them", () => {
  const matches = [
    m(1, 0, { points: [1, 0], projected: [1, 0] }), m(1, 1, { finished: false, thru: 9, lead: -1, points: [0, 0], projected: [0, 1] }),
    m(2, 0, { points: [0.5, 1.5], projected: [0.5, 1.5] }),
  ];
  const s = teamPointsScore(matches, [{ round: 3, points: [2, 0], final: true, available: 2 }],
    [rules({ round: 1 }), rules({ round: 2, nassau: true }), rules({ round: 3, format: "Counting Scores", pointsPerMatch: 2 }), rules({ round: 4 })]);
  assert.deepEqual(s.byRound, [
    { round: 1, won: [1, 0], projected: [1, 1] }, { round: 2, won: [0.5, 1.5], projected: [0.5, 1.5] }, { round: 3, won: [2, 0], projected: [2, 0] },
  ]);
  assert.deepEqual(s.byRound.reduce((sum, r) => [sum[0] + r.won[0], sum[1] + r.won[1]], [0, 0]), s.won);
  assert.deepEqual(s.byRound.reduce((sum, r) => [sum[0] + r.projected[0], sum[1] + r.projected[1]], [0, 0]), s.projected);
});

test("TO WIN is half the points plus a half; RETAIN is half; a strokes trip has neither", () => {
  const sixteen = Array.from({ length: 16 }, (_, i) => m(1, i, { points: [1, 0], projected: [1, 0] }));
  const s = teamPointsScore(sixteen, [], [rules()]);
  assert.deepEqual([s.available, s.toWin, s.retain], [16, 8.5, 8]);
  const strokes = teamStrokesScore({ by: "strokes", count: 2 }, [["a"], ["b"]], [rules()], { 1: { a: 0, b: 1 } }, new Set());
  assert.deepEqual([strokes.toWin, strokes.retain, strokes.byRound], [null, null, []]);
});

test("dayPoints: the points from one day's rounds; null when none of them has a result", () => {
  const s = teamPointsScore([m(1, 0, { points: [1, 0] }), m(2, 0, { points: [0.5, 0.5] }), m(3, 0, { points: [0, 1] })], [], [rules({ round: 1 }), rules({ round: 2 }), rules({ round: 3 })]);
  assert.deepEqual(dayPoints(s, [1, 2]), [1.5, 0.5]);
  assert.deepEqual(dayPoints(s, [3]), [0, 1]);
  assert.equal(dayPoints(s, [9]), null);
  assert.equal(dayPoints(s, []), null);
});

test("decidingMatches: gross rounds count gross, Net / Both count net, a net round with only a gross result counts that; rounds out of the competition never", () => {
  const all = [m(1, 0, { mode: "gross" }), m(2, 0, { mode: "gross" }), m(2, 0, { mode: "net" }), m(3, 0, { mode: "gross" }), m(4, 0, { mode: "gross" })];
  const kept = decidingMatches(all, [rules({ round: 1 }), rules({ round: 2, scoring: "Both" }), rules({ round: 3, scoring: "Net" }), rules({ round: 4, inCompetition: false })]);
  assert.deepEqual(kept.map((x) => [x.round, x.mode]), [[1, "gross"], [2, "net"], [3, "gross"]]);
});

test("TO WIN is not known while a match-play round has no groups and no matches (owner 2027-01-01: show it blank)", () => {
  const noGroups = [rules({ round: 1, format: "Singles", matchType: "Match Play", pointsAvailable: 6, groupsSet: false })];
  assert.equal(teamPointsScore([], [], noGroups).pending, true);
  // Its groups are set: the number is real.
  assert.equal(teamPointsScore([], [], [{ ...noGroups[0], groupsSet: true }]).pending, undefined);
  // Older callers (no flag): as before.
  assert.equal(teamPointsScore([], [], [rules({ round: 1, format: "Singles", matchType: "Match Play", pointsAvailable: 6 })]).pending, undefined);
  // Matches picked for it: they count, so it is known.
  assert.equal(teamPointsScore([], [], noGroups, { 1: 3 }).pending, undefined);
});

test("strokes after a withdrawal (owner 2027-01-02): from that round on both teams count what the smaller team can post", () => {
  const win = { by: "strokes" } as Parameters<typeof teamStrokesScore>[0];
  const teams: [string[], string[]] = [["a", "b", "c"], ["x", "y", "z"]];
  const rounds = [rules({ round: 1, format: "Stroke Play", matchType: "Stroke Play" }), rules({ round: 2, format: "Stroke Play", matchType: "Stroke Play" })];
  // Round 1: everyone counts (3 v 3). z withdraws in Round 2 after 4 holes (a low partial score that must not count).
  const toPar = { 1: { a: 1, b: 2, c: 3, x: 1, y: 2, z: 3 }, 2: { a: 5, b: 1, c: 0, x: 1, y: 1, z: -2 } };
  const score = teamStrokesScore(win, teams, rounds, toPar, new Set(), { z: 2 });
  // Round 1: 6 v 6. Round 2: each team counts its best 2 (the smaller team has 2 left): a, b, c → 0 + 1 = 1; x, y → 2.
  assert.deepEqual(score.strokes, [6 + 1, 6 + 2]);
  assert.equal(score.counted, 2);
  // Without the withdrawal the same scores count all three (z's partial -2 would have counted).
  assert.deepEqual(teamStrokesScore(win, teams, rounds, toPar, new Set()).strokes, [6 + 6, 6 + 0]);
});
