import { test } from "node:test";
import assert from "node:assert/strict";
import type { GolfMatchPairing, GolfMatchPreview } from "./golfTripPreviewFixture.ts";
import { roundTeamNames } from "./matchTeamNames.ts";

const g = (name: string) => ({ name, hcp: 0, thru: "", score: "", teeTime: "", course: "" });
const pair = (round: number, left: string, right: string): GolfMatchPairing => ({ round, left: { name: left, golfers: [g("A")] }, right: { name: right, golfers: [g("B")] }, gross: null, net: null });
const board = (matches: GolfMatchPairing[]) => ({ round: 2, matches, sides: [{ name: "Maroon" }, { name: "White" }] }) as unknown as GolfMatchPreview;

test("every match of the round names the same two sides → those names", () => {
  assert.deepEqual(roundTeamNames(board([pair(2, "Maroon", "White"), pair(2, "Maroon", "White")]), 2), ["Maroon", "White"]);
  assert.deepEqual(roundTeamNames(board([pair(2, "Reds", "Blues")]), 2), ["Reds", "Blues"]);
});

test("pairs matches are named after their players → the competition's two team names instead", () => {
  assert.deepEqual(roundTeamNames(board([pair(2, "Cade Barone / Cam Latto", "Nate Poe / Sam Roe"), pair(2, "Al Gray / Bo Hill", "Cy Ray / Di Fox")]), 2), ["Maroon", "White"]);
});

test("other rounds' matches don't count; no matches → the competition's team names", () => {
  assert.deepEqual(roundTeamNames(board([pair(1, "Reds", "Blues"), pair(2, "Maroon", "White")]), 2), ["Maroon", "White"]);
  assert.deepEqual(roundTeamNames(board([]), 2), ["Maroon", "White"]);
});
