import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultRoundComp, groupRoomLeft, playersForTeeSlots, playersLeftOver, pointsPerMatchTotal, roundMatchCount, roundMatches, roundPointsAvailable } from "./roundCompetition.ts";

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

test("Nassau doubles what each match pays: front ½, back ½, overall 1 (owner 2026-12-14)", () => {
  const round = { ...defaultRoundComp(8), nassau: true, pointsPerMatch: 0.5 };
  assert.equal(pointsPerMatchTotal(round), 1);
  assert.equal(roundPointsAvailable(round), 4);
});

test("stroke play has no matches and no match points", () => {
  const round = { ...defaultRoundComp(8), matchType: "Stroke Play" as const };
  assert.equal(roundMatches(round), 0);
  assert.equal(roundPointsAvailable(round), 0);
  assert.equal(playersLeftOver(round), 0);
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
  assert.equal(teeTimesNeeded({ ...defaultRoundComp(16), matchType: "Stroke Play" }), 0);
});

test("Tee Sheet slots decide the matches and points (owner 2026-12-09), with or without a time set", () => {
  const slots = ["08:00", "", "08:20"];
  const fourball = { ...defaultRoundComp(12), format: "Fourball" as const };
  assert.equal(roundMatchCount(fourball, slots), 3);
  assert.equal(roundPointsAvailable(fourball, slots), 3);
  assert.equal(roundPointsAvailable({ ...fourball, nassau: true }, slots), 6);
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
  // Stroke play has no matches, whatever the slots.
  assert.equal(roundMatchCount({ ...singles, matchType: "Stroke Play" }, slots), 0);
});

test("a round's groups never hold more players than the trip is set up for", () => {
  assert.equal(groupRoomLeft([], 2), 2);
  assert.equal(groupRoomLeft([2], 2), 0);
  assert.equal(groupRoomLeft([4, 3], 8), 1);
  assert.equal(groupRoomLeft([4, 4], 8), 0);
  assert.equal(groupRoomLeft([4, 4], 2), 0); // an older round saved over the limit: no room, never negative
});
