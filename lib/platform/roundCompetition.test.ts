import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultRoundComp, playersForTeeSlots, playersLeftOver, pointsPerMatchTotal, roundMatchCount, roundMatches, roundPointsAvailable } from "./roundCompetition.ts";

test("singles match play: one match per two players, one point each", () => {
  const round = defaultRoundComp(8);
  assert.equal(roundMatches(round), 4);
  assert.equal(roundPointsAvailable(round), 4);
  assert.equal(playersLeftOver(round), 0);
});

test("two-player sides need four players per match; extras are left over", () => {
  const round = { ...defaultRoundComp(10), format: "Fourball" as const };
  assert.equal(roundMatches(round), 2);
  assert.equal(playersLeftOver(round), 2);
});

test("Nassau triples what each match pays", () => {
  const round = { ...defaultRoundComp(8), nassau: true, pointsPerMatch: 0.5 };
  assert.equal(pointsPerMatchTotal(round), 1.5);
  assert.equal(roundPointsAvailable(round), 6);
});

test("stroke play matches (owner 2026-12-14: points come from stroke play OR match play matches) pay like match play", () => {
  const round = { ...defaultRoundComp(8), matchType: "Stroke Play" as const };
  assert.equal(roundMatches(round), 4);
  assert.equal(roundPointsAvailable(round), 4);
  assert.equal(playersLeftOver(round), 0);
  assert.equal(roundMatchCount(round, ["08:00", "08:10"]), 4);
});

test("an individual Stroke Play / Stableford round has no matches and no match points", () => {
  for (const format of ["Stroke Play", "Stableford"] as const) {
    const round = { ...defaultRoundComp(8), matchType: "Stroke Play" as const, format };
    assert.equal(roundMatches(round), 0, format);
    assert.equal(roundPointsAvailable(round), 0, format);
  }
});

test("empty or tiny fields give zero matches", () => {
  assert.equal(roundMatches(defaultRoundComp(0)), 0);
  assert.equal(roundMatches(defaultRoundComp(1)), 0);
  assert.equal(playersLeftOver(defaultRoundComp(1)), 1);
});

test("tee times needed: one 2 v 2 match per tee time, or two 1 v 1 matches", async () => {
  const { teeTimesNeeded, matchesPerTeeTime } = await import("./roundCompetition.ts");
  assert.equal(teeTimesNeeded({ ...defaultRoundComp(16), format: "Fourball" }), 4);
  assert.equal(teeTimesNeeded({ ...defaultRoundComp(16), format: "Singles" }), 4);
  assert.equal(matchesPerTeeTime("Singles"), 2);
  assert.equal(teeTimesNeeded({ ...defaultRoundComp(10), format: "Singles" }), 3);
  assert.equal(teeTimesNeeded({ ...defaultRoundComp(16), matchType: "Stroke Play" }), 4); // stroke play singles matches: 8 matches, 2 per tee time
  assert.equal(teeTimesNeeded({ ...defaultRoundComp(16), matchType: "Stroke Play", format: "Stroke Play" }), 0); // individual stroke play: no matches
});

test("Tee Sheet slots decide the matches and points (owner 2026-12-09), with or without a time set", () => {
  const slots = ["08:00", "", "08:20"];
  const fourball = { ...defaultRoundComp(12), format: "Fourball" as const };
  assert.equal(roundMatchCount(fourball, slots), 3);
  assert.equal(roundPointsAvailable(fourball, slots), 3);
  assert.equal(roundPointsAvailable({ ...fourball, nassau: true }, slots), 9);
  const singles = defaultRoundComp(12);
  assert.equal(roundMatchCount(singles, slots), 6);
  assert.equal(roundPointsAvailable(singles, slots), 6);
  // No slots: the player count decides, as before.
  assert.equal(roundMatchCount(singles, []), 6);
  assert.equal(roundPointsAvailable(singles), 6);
  // Slots win over the player count: 4 singles slots = 8 matches, needing 16 players.
  assert.equal(roundMatchCount(singles, ["", "", "", ""]), 8);
  assert.equal(playersForTeeSlots(singles, ["", "", "", ""]), 16);
  assert.equal(playersForTeeSlots(fourball, slots), 12);
  assert.equal(playersForTeeSlots(singles, []), null);
  // Stroke play matches fill the slots like match play; an individual Stroke Play round has no matches, whatever the slots.
  assert.equal(roundMatchCount({ ...singles, matchType: "Stroke Play" }, slots), 6);
  assert.equal(roundMatchCount({ ...singles, matchType: "Stroke Play", format: "Stroke Play" }, slots), 0);
});
