import { test } from "node:test";
import assert from "node:assert/strict";
import { finishHoleSends, nextHoleLabel, nextPar, stepStrokes, submitCard, toggleChoice, withDaytonaLeft, withDaytonaMiddle, withDouble, withSidePick, withWolfPick, wolfView } from "./roundScoring.ts";

const PAR = [4, 4, 3, 4, 5, 4, 4, 3, 4, 4, 4, 3, 4, 5, 4, 4, 3, 4];

test("Next hole: my box (par when untouched) is sent only when the round differs; empty players get par", () => {
  assert.deepEqual(finishHoleSends({ hole: 2, par: PAR, myBox: undefined, myInRound: null, others: [{ key: "c", inRound: null }, { key: "g1", inRound: 4 }] }),
    { mine: 3, others: [{ key: "c", strokes: 3 }] });
  assert.deepEqual(finishHoleSends({ hole: 0, par: PAR, myBox: 5, myInRound: 5, others: [] }), { mine: null, others: [] });
});

test("score boxes step from par and stay between 1 and 15", () => {
  assert.equal(stepStrokes(null, 4, 1), 5);
  assert.equal(stepStrokes(null, 4, -1), 3);
  assert.equal(stepStrokes(1, 3, -1), 1);
  assert.equal(stepStrokes(15, 4, 1), 16);
  assert.equal(stepStrokes(20, 4, 1), 20); // 1 to 20, as the server allows
  assert.equal(stepStrokes(17, 4, 1), 18); // a score an organizer set above 15 is never pulled down by a tap
});

test("Wolf: rotates in order, words for you and others, partners exclude the Wolf", () => {
  const names = ["You", "Cam", "Rob", "Max"];
  const first = wolfView(0, [0, 18], names, undefined);
  assert.equal(first.title, "You are the Wolf");
  assert.equal(first.hint, "Pick a partner, or go it alone");
  assert.deepEqual(first.partners, [1, 2, 3]);
  assert.equal(wolfView(1, [0, 18], names, null).hint, "Cam goes Lone Wolf · 1 point per player");
  assert.equal(wolfView(1, [0, 18], names, 2).hint, "Cam + Rob vs the rest");
  assert.equal(wolfView(9, [9, 18], names, undefined).title, "You are the Wolf");
});

test("taps toggle: pick, tap again to clear; double on and off; side games drop the key when cleared", () => {
  assert.equal(toggleChoice(undefined, 2), 2);
  assert.equal(toggleChoice(2, 2), undefined);
  assert.deepEqual(withWolfPick({}, 1), { wolfPartner: 1 });
  assert.deepEqual(withWolfPick({ wolfPartner: 1 }, 1), { wolfPartner: undefined });
  assert.deepEqual(withWolfPick({ wolfPartner: 1 }, null), { wolfPartner: null });
  assert.deepEqual(withDouble({}), { doubled: true });
  assert.deepEqual(withDouble({ doubled: true }), { doubled: false });
  assert.deepEqual(withSidePick({}, "greenie", null), { greenie: null });
  assert.deepEqual(withSidePick({ greenie: null }, "greenie", null), {});
  assert.deepEqual(withSidePick({ closestPin: 0 }, "closestPin", 1), { closestPin: 1 });
});

test("Daytona: middle splits the rest; tapping someone moves them into the left pair", () => {
  const set = withDaytonaMiddle({}, 5, 2);
  assert.deepEqual(set.daytona, { middle: 2, left: [0, 1], right: [3, 4] });
  assert.deepEqual(withDaytonaMiddle(set, 5, 2).daytona, undefined);
  assert.deepEqual(withDaytonaLeft(set, 5, 4).daytona, { middle: 2, left: [1, 4], right: [0, 3] });
});

test("Submit card: untouched holes in play count as par, holes not played are par, stats only when tracked", () => {
  const strokes = Array.from({ length: 18 }, () => null as number | null);
  strokes[0] = 6;
  const card = submitCard({ par: PAR, holes: "front", strokes, putts: [2], fairways: ["left"], greens: [], stats: false });
  assert.equal(card.strokes[0], 6);
  assert.equal(card.strokes[1], 4);
  assert.equal(card.strokes[17], 4);
  assert.equal(card.putts[0], null);
  const withStats = submitCard({ par: PAR, holes: "18", strokes, putts: [2], fairways: ["left"], greens: [], stats: true });
  assert.equal(withStats.putts[0], 2);
  assert.equal(withStats.fairways[0], "left");
  assert.equal(withStats.greens[0], null);
});

test("labels and par cycling", () => {
  assert.equal(nextHoleLabel(16, [0, 18]), "Next hole");
  assert.equal(nextHoleLabel(17, [0, 18]), "Scorecard");
  assert.equal(nextHoleLabel(8, [0, 9]), "Scorecard");
  assert.equal(nextPar(4), 5);
  assert.equal(nextPar(6), 3);
});

test("Submit & Save needs every hole's stats when Track stats is on (no fairway on par 3s)", async () => {
  const { cardDone, holeStatsDone } = await import("./roundScoring.ts");
  const none = Array.from({ length: 18 }, () => null);
  assert.equal(cardDone({ range: [0, 18], par: PAR, putts: none, fairways: none, greens: none, stats: false }), true);
  assert.equal(cardDone({ range: [0, 18], par: PAR, putts: none, fairways: none, greens: none, stats: true }), false);
  assert.equal(holeStatsDone({ hole: 2, par: PAR, putts: [0, 0, 2], fairways: [], greens: [null, null, "center"], stats: true }), true);
  assert.equal(holeStatsDone({ hole: 0, par: PAR, putts: [2], fairways: [], greens: ["center"], stats: true }), false);
  const all = <T,>(v: T) => Array.from({ length: 18 }, () => v);
  assert.equal(cardDone({ range: [0, 9], par: PAR, putts: all(2), fairways: all("center" as const), greens: all("center" as const), stats: true }), true);
});

test("putts choices, to-par text and thru match the website sheet; penalties ride along with stats", async () => {
  const { PUTT_CHOICES, puttLabel, toParText, thruAndToPar, submitCard } = await import("./roundScoring.ts");
  assert.deepEqual([...PUTT_CHOICES].map(puttLabel), ["0", "1", "2", "3", "4+"]);
  assert.equal(toParText(0), "E");
  assert.equal(toParText(2), "+2");
  assert.equal(toParText(-1), "-1");
  const strokes = Array.from({ length: 18 }, () => null as number | null);
  assert.deepEqual(thruAndToPar(strokes, PAR, [0, 18]), { thru: 0, toPar: null });
  strokes[0] = 5; strokes[2] = 2;
  assert.deepEqual(thruAndToPar(strokes, PAR, [0, 18]), { thru: 2, toPar: 0 });
  const pens = Array.from({ length: 18 }, () => null as { fairway: boolean; green: boolean } | null);
  pens[0] = { fairway: true, green: false };
  const card = submitCard({ par: PAR, holes: "18", strokes, putts: [], fairways: [], greens: [], penalties: pens, stats: true });
  assert.deepEqual(card.penalties?.[0], { fairway: true, green: false });
  assert.deepEqual(card.penalties?.[1], { fairway: false, green: false });
  assert.equal(submitCard({ par: PAR, holes: "18", strokes, putts: [], fairways: [], greens: [], penalties: pens, stats: false }).penalties, undefined);
});

test("red hole square (owner 2026-12-01): Wolf with no pick; Daytona with no middle", async () => {
  const { holePickMissing } = await import("./roundScoring.ts");
  assert.equal(holePickMissing({ id: "wolf" }, {}), true);
  assert.equal(holePickMissing({ id: "wolf" }, { wolfPartner: null }), false, "Lone Wolf is a pick");
  assert.equal(holePickMissing({ id: "daytona" }, {}), true);
  assert.equal(holePickMissing({ id: "daytona" }, { daytona: { middle: 2, left: [0, 1], right: [3, 4] } }), false);
  assert.equal(holePickMissing({ id: "skins" }, {}), false);
});

test("Vegas each-hole picker: two in the left pair, a third tap swaps out the earlier one; red square until two are picked", async () => {
  const { withVegasLeft, holePickMissing } = await import("./roundScoring.ts");
  let input = withVegasLeft({}, 0);
  input = withVegasLeft(input, 2);
  assert.deepEqual(input.vegasLeft, [0, 2]);
  assert.deepEqual(withVegasLeft(input, 3).vegasLeft, [2, 3]);
  assert.equal(withVegasLeft(withVegasLeft({}, 1), 1).vegasLeft, undefined, "tap again to take them out");
  assert.equal(holePickMissing({ id: "vegas", vegasTeams: "hole" }, { vegasLeft: [0] }), true);
  assert.equal(holePickMissing({ id: "vegas", vegasTeams: "hole" }, input), false);
  assert.equal(holePickMissing({ id: "vegas" }, {}), false, "teams set at the start: nothing to pick");
});

test("Snake tracking (owner 2026-12-01): manual taps in order; From Stats reads putts (3+, most putts holds it)", async () => {
  const { withSnakePutt, snakeList } = await import("./roundScoring.ts");
  const { snakeStatsInputs } = await import("./roundBoard.ts");
  let input = withSnakePutt({}, 2);
  input = withSnakePutt(input, 0);
  assert.deepEqual(snakeList(input), [2, 0]);
  assert.deepEqual(snakeList(withSnakePutt(input, 2)), [0], "tap again to take them out");
  assert.deepEqual(snakeList({ snake: 1 }), [1], "older rounds");
  const people = [{ key: "a" }, { key: "b" }, { key: "c" }];
  const putts: Record<string, (number | null)[]> = { a: [3, 2], b: [4, 1], c: [2, 3] };
  const from = snakeStatsInputs([{ snake: 2 }, {}], { id: "snake", snakeTrack: "stats" }, people, (k, h) => putts[k][h]);
  assert.deepEqual(from[0].snakePutts, [0, 1], "a 3, b 4 → b holds it (most putts last)");
  assert.equal(from[0].snake, undefined, "manual taps ignored when tracking from stats");
  assert.deepEqual(from[1].snakePutts, [2]);
  assert.deepEqual(snakeStatsInputs([{ snake: 2 }], { id: "snake" }, people, () => 5), [{ snake: 2 }], "manual tracking: unchanged");
});

test("stat strip: running totals for the holes before the current one (owner 2026-12-16)", async () => {
  const { runningStats } = await import("./roundScoring.ts");
  const putts = [2, 1, 2, null, 3, ...Array(13).fill(null)];
  const fairways = ["center", "left", null, "center", "right", ...Array(13).fill(null)];
  const greens = ["center", "center", "down", null, "center", ...Array(13).fill(null)];
  const penalties = [null, { fairway: true, green: false }, null, null, { fairway: true, green: true }, ...Array(13).fill(null)];
  // On hole 6: holes 1-5. Hole 3 is a par 3, so FWY counts holes 1, 2, 4, 5 (2 of 4 hit).
  assert.deepEqual(runningStats({ before: [0, 1, 2, 3, 4], par: PAR, putts, fairways, greens, penalties }), { putts: 8, fwyPct: 50, girPct: 75, pen: 3 });
  // On hole 1: nothing yet.
  assert.deepEqual(runningStats({ before: [], par: PAR, putts, fairways, greens, penalties }), { putts: null, fwyPct: null, girPct: null, pen: null });
});
