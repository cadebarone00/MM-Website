import { test } from "node:test";
import assert from "node:assert/strict";
import { matchResult } from "./tripResults/matches.ts";
import { card, rules } from "./tripResults/fixtures.test-helpers.ts";
import { tripResults } from "./tripResults/index.ts";
import { pressMatchKey, pressSaveFromBody, pressSavedFromJson, simulatedPressCredits, type PressSaved } from "./tripPress.ts";

const par4 = (n: number) => Array(n).fill(4);
const singles = (over = {}) => rules({ format: "Press Singles", ...over });
const key = pressMatchKey(["A"], ["B"]);
const choice = (hole: number, press: boolean, scores: number[]): PressSaved => ({ matchKey: key, hole, press, scores });
const run = (scores: Record<string, (number | null)[]>, press: PressSaved[] = [], over = {}, strokes: Record<string, number[]> | null = null, mode: "gross" | "net" = "gross") =>
  matchResult({ rules: singles(over), index: 0, a: ["A"], b: ["B"], scoring: { ...card(1, scores), press }, mode, strokes });

test("Press: a won hole waits for Bank or Press before the match moves on", () => {
  const r = run({ A: [3, ...par4(17)], B: par4(18) });
  assert.deepEqual([r.thru, r.press?.awaiting?.hole, r.press?.awaiting?.winner, r.press?.awaiting?.margin], [0, 1, 0, 1]);
});

test("Press: banking scores 1; all halved after = 1–0, a win of the match's points", () => {
  const r = run({ A: [3, ...par4(17)], B: par4(18) }, [choice(1, false, [3, 4])]);
  assert.deepEqual([r.thru, r.finished, r.text, r.points, r.press?.a, r.press?.b], [18, true, "1–0", [1, 0], 1, 0]);
});

test("Press: pressing a 2-stroke win and winning the next hole collects 2", () => {
  const r = run({ A: [3, 3, ...par4(16)], B: [5, 4, ...par4(16)] }, [choice(1, true, [3, 5]), choice(2, false, [3, 4])]);
  // Hole 1 press settled by hole 2 (A wins it): 2. Hole 2 banked: 1.
  assert.deepEqual([r.press?.a, r.press?.b, r.text], [3, 0, "3–0"]);
});

test("Press: a press lost on the next hole gives the other side 1; tied next hole = 0", () => {
  const lost = run({ A: [3, 5, ...par4(16)], B: [5, 4, ...par4(16)] }, [choice(1, true, [3, 5]), choice(2, false, [5, 4])]);
  assert.deepEqual([lost.press?.a, lost.press?.b], [0, 2]); // B: 1 for the failed press + 1 banked on hole 2
  const tied = run({ A: [3, 4, ...par4(16)], B: [5, 4, ...par4(16)] }, [choice(1, true, [3, 5])]);
  assert.deepEqual([tied.press?.a, tied.press?.b, tied.points], [0, 0, [0.5, 0.5]]);
});

test("Press: changing a hole's score after the choice asks again", () => {
  const r = run({ A: [2, ...par4(17)], B: par4(18) }, [choice(1, false, [3, 4])]);
  assert.deepEqual([r.thru, r.press?.awaiting?.hole, r.press?.awaiting?.margin], [0, 1, 2]);
});

test("Press: the final hole is never asked about and pays 1", () => {
  const r = run({ A: [...par4(17), 3], B: par4(18) });
  assert.deepEqual([r.finished, r.press?.awaiting, r.text, r.points], [true, null, "1–0", [1, 0]]);
});

test("Press: never ends early, the match plays all 18", () => {
  const a = [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, ...par4(8)];
  const press = a.slice(0, 10).map((s, i) => choice(i + 1, false, [s, 4]));
  const r = run({ A: [...a.slice(0, 12), null, null, null, null, null, null], B: [...par4(12), null, null, null, null, null, null] }, press);
  assert.deepEqual([r.finished, r.thru, r.text], [false, 12, "10–0"]);
});

test("Press: net strokes decide the hole and the margin", () => {
  // B gets a stroke on hole 1: gross 4 v 4 becomes net 4 v 3, B wins by 1.
  const strokes = { A: Array(18).fill(0), B: [1, ...Array(17).fill(0)] };
  const r = run({ A: par4(18), B: par4(18) }, [], {}, strokes, "net");
  assert.deepEqual([r.mode, r.press?.awaiting?.hole, r.press?.awaiting?.winner, r.press?.awaiting?.margin], ["net", 1, 1, 1]);
});

test("Press Nassau: a press made on 9 and settled on 10 counts for the back", () => {
  const A = [...par4(8), 3, 3, ...par4(8)], B = [...par4(8), 5, 4, ...par4(8)];
  const r = run({ A, B }, [choice(9, true, [3, 5]), choice(10, false, [3, 4])], { nassau: true, pointsPerMatch: 1 });
  assert.deepEqual([r.nassau?.front.lead, r.nassau?.back.lead, r.nassau?.overall.lead], [0, 3, 3]);
  // Front halved (¼ each), back to A (½), overall to A (1).
  assert.deepEqual(r.points, [1.75, 0.25]);
});

test("Press Fourball: best ball wins the hole, the margin is against the other side's worst", () => {
  const scoring = { ...card(1, { A: [3, ...par4(17)], C: [6, ...par4(17)], B: [4, ...par4(17)], D: [5, ...par4(17)] }) };
  const r = matchResult({ rules: rules({ format: "Press Fourball" }), index: 0, a: ["A", "C"], b: ["B", "D"], scoring, mode: "gross", strokes: null });
  assert.deepEqual([r.press?.awaiting?.winner, r.press?.awaiting?.margin, r.press?.awaiting?.scores], [0, 2, [3, 6, 4, 5]]);
});

test("Press 'Both' scores once (net) in the trip results", () => {
  const scoring = { ...card(1, { A: [...par4(17), 3], B: par4(18) }) };
  const out = tripResults({ players: ["A", "B"], teams: [["A"], ["B"]], rounds: [singles({ scoring: "Both" })], matches: { 1: [{ a: ["A"], b: ["B"] }] },
    scores: { 1: scoring }, strokes: { 1: { A: Array(18).fill(0), B: Array(18).fill(0) } }, teamWin: { by: "points" } as never, individual: null, liveRound: null });
  assert.equal(out.matches.length, 1);
  assert.equal(out.matches[0].mode, "net");
});

test("Press saves are checked; malformed saved rows are dropped", () => {
  assert.equal(pressSaveFromBody({ round: 1, matchKey: "abc|def", hole: 3, press: true, scores: [4, 5] }).ok, true);
  assert.equal(pressSaveFromBody({ round: 1, matchKey: "abc|def", hole: 19, press: true, scores: [4, 5] }).ok, false);
  assert.equal(pressSaveFromBody({ round: 1, matchKey: "abc|def", hole: 3, press: "yes", scores: [4, 5] }).ok, false);
  assert.deepEqual(pressSavedFromJson([{ matchKey: "a|b", hole: 2, press: false, scores: [4, 5] }, { hole: "x" }]), [{ matchKey: "a|b", hole: 2, press: false, scores: [4, 5] }]);
  assert.equal(pressMatchKey(["b", "a"], ["d", "c"]), pressMatchKey(["a", "b"], ["c", "d"]));
});

test("Predict's simulated Press: presses a 2+ win, banks a 1-stroke win", () => {
  // Hole 1: A by 2 → pressed, hole 2 A wins → 2 on hole 2, plus hole 2 (by 1) banked → 1. Hole 3: B by 1, banked.
  assert.deepEqual(simulatedPressCredits([[3, 3, 5]], [[5, 4, 4]]), [0, 3, -1]);
});


test("Golf tab: a Press match shows its points and never ends early", async () => {
  const { matchStatus } = await import("./golfTripPreviewFixture.ts");
  const { sideScore } = await import("./golfTab.ts");
  const standing = { leader: "left" as const, up: 9, label: "9–0" };
  const status = matchStatus({ thru: "Thru 12", standing });
  assert.deepEqual(status, { kind: "thru", holes: 12 });
  assert.equal(sideScore(status, standing, "left"), "9–0");
  assert.equal(sideScore(status, standing, "right"), "");
  const level = { leader: null, up: 0, label: "3–3" };
  assert.equal(sideScore(matchStatus({ thru: "Thru 8", standing: level }), level, "right"), "3–3");
});
