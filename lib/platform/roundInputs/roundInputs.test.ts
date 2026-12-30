import { test } from "node:test";
import assert from "node:assert/strict";
import { courseHandicap, strokesReceived } from "../roundGames.ts";
import { skinsCards, skinsCount } from "../tripSkins.ts";
import { netTotal, roundInputs, type RoundCourse } from "./roundInputs.ts";

// A par 72 whose two hardest holes are 17 and 18, and whose easiest are 1 and 2.
const PARS = [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const INDEX = [18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
const course: RoundCourse = { pars: PARS, rating: 72, slope: 113, strokeIndex: INDEX };
const holesWith = (strokes: number[]) => strokes.flatMap((n, i) => (n ? [i + 1] : []));

test("strokes fall on the hardest holes, from the handicap the player had that day", () => {
  const inputs = roundInputs(course, ["ann", "ben"], { ann: 2, ben: 20 });
  assert.equal(inputs.perHole, true);
  assert.deepEqual(inputs.courseHandicap, { ann: 2, ben: 20 });
  assert.deepEqual(holesWith(inputs.strokes.ann), [17, 18]);
  assert.equal(inputs.strokes.ben[17], 2);                                 // two on the hardest hole
  assert.equal(inputs.strokes.ben.reduce((a, b) => a + b, 0), 20);
  assert.equal(netTotal(inputs, "ann", 80), 78);
});

test("rating and slope change the course handicap; a plus handicap gives strokes back on the easiest holes", () => {
  const hard = roundInputs({ ...course, rating: 74, slope: 140 }, ["ann"], { ann: 10 });
  assert.equal(hard.courseHandicap.ann, 14); // 10 x 140 / 113 + (74 - 72) = 14.4
  const plus = roundInputs(course, ["pro"], { pro: -2 });
  assert.deepEqual(plus.strokes.pro.flatMap((n, i) => (n ? [[i + 1, n]] : [])), [[1, -1], [2, -1]]);
});

test("H1 (owner 2026-12-30): a player with no handicap plays as a 0 and is named; everyone else still plays net", () => {
  const inputs = roundInputs(course, ["ann", "new"], { ann: 2 });
  assert.deepEqual(inputs.noHandicap, ["new"]);
  assert.deepEqual(holesWith(inputs.strokes.new), []);
  assert.deepEqual(holesWith(inputs.strokes.ann), [17, 18]);
  assert.equal(netTotal(inputs, "new", 80), null);
});

test("H3 (owner 2026-12-30): no hole handicaps = net totals still work, nobody gets strokes on particular holes", () => {
  const inputs = roundInputs({ ...course, strokeIndex: null }, ["ann"], { ann: 10 });
  assert.equal(inputs.perHole, false);
  assert.deepEqual(holesWith(inputs.strokes.ann), [], "never handed out in hole order 1, 2, 3");
  assert.equal(netTotal(inputs, "ann", 85), 75);
  assert.equal(roundInputs({ ...course, strokeIndex: [1, 1, ...INDEX.slice(2)] }, ["ann"], { ann: 10 }).perHole, false, "a hole handicap used twice is not a real set");
});

test("H2 (owner 2026-12-30): a round always has pars; if they are missing nothing is made up", () => {
  const inputs = roundInputs({ ...course, pars: null }, ["ann"], { ann: 10 });
  assert.deepEqual([inputs.pars, inputs.perHole, inputs.courseHandicap], [null, false, {}]);
  assert.deepEqual(holesWith(inputs.strokes.ann), []);
  assert.equal(roundInputs({ ...course, pars: Array(18).fill(0) }, ["ann"], { ann: 10 }).pars, null);
});

// ---- PROOF: today's other calculators give a different answer for the same player on the same round ----

test("WHY (was the bug in Counting Scores, team strokes, Pairs and skins until 2026-12-30): without hole handicaps the shared helper puts strokes on holes 1 and 2", () => {
  // The call those files used to make themselves (no rating, no slope, no hole handicaps). They now take roundInputs.
  const theirCourse = { par: PARS, rating: null, slope: null };
  const theirs = strokesReceived(courseHandicap(2, theirCourse, [0, 18]), theirCourse, [0, 18]);
  assert.deepEqual(holesWith(theirs), [1, 2]);
  assert.deepEqual(holesWith(roundInputs(course, ["ann"], { ann: 2 }).strokes.ann), [17, 18]);
});

test("WHY, part 2: with no rating or slope a 10 handicap gets 10 strokes on a course where the truth gives 14", () => {
  const theirCourse = { par: PARS, rating: null, slope: null };
  assert.equal(courseHandicap(10, theirCourse, [0, 18]), 10);
  assert.equal(roundInputs({ ...course, rating: 74, slope: 140 }, ["ann"], { ann: 10 }).courseHandicap.ann, 14);
});

test("SETTLED trip skins (net): the skin is won on the hole the truth gives the stroke on", () => {
  // Ann (2) and Ben (0) make the same score on every hole. Net, Ann wins a skin exactly where she gets a stroke: 17 and 18.
  const row = (name: string) => ({ golfer: { name, hcp: 0 }, holes: PARS });
  const truth = roundInputs(course, ["Ann", "Ben"], { Ann: 2, Ben: 0 });
  const match = { round: 1, par: PARS, leaderboard: [row("Ann"), row("Ben")], skins: [{ round: 1, players: null, net: true, strokes: truth.strokes }] } as never;
  assert.deepEqual(skinsCards(match)[0].winners.flatMap((w, h) => (w ? [h + 1] : [])), [17, 18]);
  assert.equal(skinsCount(match)?.get("Ann"), 2);
});
// ---- Counting Scores on THE strokes answer ----

test("Counting Scores, net: the stroke comes off on the hardest hole, so the right player counts", async () => {
  const { countingResult } = await import("../countingScores.ts");
  const { netStrokes } = await import("./roundInputs.ts");
  const names = new Map([["a", "Ann"], ["b", "Ben"]]);
  // Ann (1 handicap) bogeys the hardest hole, 18, and pars the rest: net level par. Ben (0) pars everything.
  const holes = { Ann: PARS.map((p, i) => (i === 17 ? p + 1 : p)), Ben: PARS };
  const inputs = roundInputs(course, ["a", "b"], { a: 1, b: 0 });
  const result = countingResult({ teams: [["Ann"], ["Ben"]], holes, par: PARS, count: 1, points: 1, ...netStrokes(inputs, ["a", "b"], names) });
  assert.deepEqual([result.teams[0].toPar, result.teams[1].toPar, result.final, result.points], [0, 0, true, [0.5, 0.5]]);
});

test("Counting Scores on a course with no hole handicaps: the whole course handicap comes off the finished total only", async () => {
  const { countingResult } = await import("../countingScores.ts");
  const { netStrokes } = await import("./roundInputs.ts");
  const names = new Map([["a", "Ann"], ["b", "Ben"]]);
  const inputs = roundInputs({ ...course, strokeIndex: null }, ["a", "b"], { a: 5, b: 0 });
  const strokes = netStrokes(inputs, ["a", "b"], names);
  assert.deepEqual(strokes, { totals: { Ann: 5, Ben: 0 } });
  const full = countingResult({ teams: [["Ann"], ["Ben"]], holes: { Ann: PARS.map((p) => p + 1), Ben: PARS.map((p) => p + 1) }, par: PARS, count: 1, points: 1, ...strokes });
  assert.deepEqual([full.teams[0].toPar, full.teams[1].toPar, full.points], [13, 18, [1, 0]]);
  const half = countingResult({ teams: [["Ann"], ["Ben"]], holes: { Ann: PARS.map((p, i) => (i < 9 ? p + 1 : null)), Ben: PARS }, par: PARS, count: 1, points: 1, ...strokes });
  assert.equal(half.teams[0].toPar, 9, "mid-round her score is gross so far: no stroke is placed on a hole");
});

test("no pars: nothing is worked out and the round is never final", async () => {
  const { countingResult } = await import("../countingScores.ts");
  const result = countingResult({ teams: [["Ann"], ["Ben"]], holes: { Ann: PARS, Ben: PARS }, par: [], count: 1, points: 1 });
  assert.deepEqual([result.final, result.points, result.teams[0].toPar], [false, [0, 0], null]);
});

test("net setup gaps, in the organizer's words", async () => {
  const { netSetupGaps } = await import("./roundInputs.ts");
  assert.deepEqual(netSetupGaps(course, ["a", "b"], { a: 4, b: 12 }), []);
  assert.deepEqual(netSetupGaps(course, ["a", "b", "c"], { a: 4 }), ["2 players have no handicap, so they get no strokes"]);
  assert.deepEqual(netSetupGaps({ strokeIndex: null }, ["a", "b"], { a: 4 }), ["1 player has no handicap, so they get no strokes", "the course has no hole handicaps, so net matches and skins play gross"]);
});
