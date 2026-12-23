import { test } from "node:test";
import assert from "node:assert/strict";
import { parsFromScorecard } from "./tripRoundParsFill.ts";

const blank = Array<number | null>(18).fill(null);
const card = [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5];

test("an existing round with no pars yet takes the course scorecard's pars", () => {
  assert.deepEqual(parsFromScorecard(blank, card), card);
});

test("pars already there (saved or typed) are kept", () => {
  const typed = [...card]; typed[0] = 5;
  assert.equal(parsFromScorecard(typed, card), null);
  const someTyped = [...blank]; someTyped[3] = 4;
  assert.equal(parsFromScorecard(someTyped, card), null);
});

test("a scorecard without all 18 pars fills nothing", () => {
  assert.equal(parsFromScorecard(blank, card.slice(0, 9)), null);
  assert.equal(parsFromScorecard(blank, []), null);
});
