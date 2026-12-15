import { test } from "node:test";
import assert from "node:assert/strict";
import { BALATA_PRESS, BALATA_PRESS_SUMMARY, EXAMPLE_HOLES, OWNER_REVIEW_NOTES, pressOutcomes, workedExample } from "./balataPressContent.ts";
import { scorePressMatch } from "./pressMatch.ts";

test("the worked example is exactly what the real scoring engine says", () => {
  const ex = workedExample();
  const engine = scorePressMatch(EXAMPLE_HOLES, EXAMPLE_HOLES.length);
  assert.equal(ex.youPoints, engine.a);
  assert.equal(ex.themPoints, engine.b);
  assert.deepEqual([ex.youPoints, ex.themPoints], [3, 2]);
  assert.equal(engine.pending, false);
  assert.equal(engine.complete, true);
});

test("each hole of the example reads the way the rules describe", () => {
  const cells = workedExample().cells;
  assert.deepEqual(cells.map((c) => [c.pointsTo, c.points]), [
    ["you", 1],   // won and banked
    ["them", 2],  // pressed, then won the next hole: the press pays its margin (2)
    [null, 0],    // pressed again, next hole tied: worth nothing
    [null, 0],    // tied hole
    ["you", 1],
    ["you", 1],   // the last hole is banked
  ]);
  assert.equal(cells[1].press && cells[2].press, true);
  assert.equal(cells[5].press, false, "the last hole is never pressed");
});

test("what a press is worth: win = the margin, tie = nothing, loss = 1 point to the opponent", () => {
  assert.deepEqual(pressOutcomes(2), { margin: 2, nextHoleWon: 2, nextHoleTied: 0, nextHoleLostGivesOpponent: 1 });
  assert.deepEqual(pressOutcomes(3), { margin: 3, nextHoleWon: 3, nextHoleTied: 0, nextHoleLostGivesOpponent: 1 });
});

test("the words describe the engine's rules, and the app's summary is the sentence the app already used", () => {
  const rules = BALATA_PRESS.rules.map((r) => `${r.title} ${r.body}`).join(" ").toLowerCase();
  for (const phrase of ["gross", "best ball", "last hole", "tie", "margin", "every hole", "most points"]) assert.ok(rules.includes(phrase), phrase);
  assert.match(BALATA_PRESS_SUMMARY, /tie for zero/);
  assert.ok(OWNER_REVIEW_NOTES.some((n) => n.startsWith("TIE HANDLING")));
  assert.ok(OWNER_REVIEW_NOTES.some((n) => n.startsWith("DOWNSTREAM CORRECTION")));
});

test("no money, betting or prize wording on the public page (the spec has no money feature)", () => {
  const all = JSON.stringify(BALATA_PRESS).toLowerCase();
  for (const word of ["bet", "bets", "betting", "wager", "wagers", "stake", "stakes", "payout", "prize", "prizes", "money", "cash"]) assert.ok(!new RegExp(`\\b${word}\\b`).test(all), word);
  assert.ok(!all.includes("$"));
});

test("search text stays within normal limits", () => {
  for (const t of [BALATA_PRESS.homeTitle, BALATA_PRESS.guideTitle]) assert.ok(t.length <= 65, t);
  for (const d of [BALATA_PRESS.homeDescription, BALATA_PRESS.guideDescription]) assert.ok(d.length >= 80 && d.length <= 160, `${d.length}: ${d}`);
});
