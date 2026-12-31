import { test } from "node:test";
import assert from "node:assert/strict";
import { finishButtonLabel, finishHeadline, finishWarning, namesList } from "./finishRoundWords.ts";

test("the button's label grows with what it finishes", () => {
  assert.equal(finishButtonLabel("round"), "Finish Round");
  assert.equal(finishButtonLabel("day"), "Finish Round and Day");
  assert.equal(finishButtonLabel("trip"), "Finish Round, Day and Trip");
});

test("names read like a sentence", () => {
  assert.equal(namesList(["Ann"]), "Ann");
  assert.equal(namesList(["Ann", "Bo"]), "Ann and Bo");
  assert.equal(namesList(["Ann", "Bo", "Cy"]), "Ann, Bo and Cy");
  assert.equal(namesList(["Ann", "Bo", "Cy", "Di", "Ed"]), "Ann, Bo and 3 more");
});

test("all cards in: the warning only says what becomes official", () => {
  assert.equal(finishWarning(2, "round", []), "Round 2 becomes official: results lock and Predict pays out.");
  assert.equal(finishWarning(2, "day", []), "Round 2 and the day become official: results lock and Predict pays out.");
  assert.equal(finishWarning(8, "trip", []), "Round 8, the day and the trip become official: results lock and Predict pays out.");
});

test("a card still out: the warning names who, and what happens to their card and matches", () => {
  assert.match(finishWarning(3, "round", ["Ann"]), /^Ann's card is still out\. It closes as it stands, and any unfinished match goes to whoever is ahead/);
  assert.match(finishWarning(3, "round", ["Ann", "Bo"]), /^Ann and Bo still have cards out\. They close as they stand/);
});

test("Home's line", () => {
  assert.equal(finishHeadline(1, []), "All cards are in for Round 1");
  assert.equal(finishHeadline(1, ["Ann"]), "Round 1: Ann's card is still out");
  assert.equal(finishHeadline(1, ["Ann", "Bo"]), "Round 1: 2 cards are still out");
});
