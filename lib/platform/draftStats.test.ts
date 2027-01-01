import assert from "node:assert/strict";
import test from "node:test";
import { draftStatCells, draftStatsFrom } from "./draftStats";
import type { ProfileHistoryRound } from "./playerRoundsRows";

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
/** 18 holes: an eagle, a birdie and a 9 (caps at 6); 2 putts everywhere but one 3-putt. */
const round = (extra: Partial<ProfileHistoryRound> = {}, tracked = true) => {
  const holes = PAR.map((par, i) => ({ number: i + 1, par, strokes: i === 0 ? 9 : i === 1 ? 3 : i === 2 ? 2 : par,
    putts: tracked ? (i === 0 ? 3 : 2) : null, fairway: tracked && par !== 3 ? (i < 7 ? "center" : "left") : null, green: tracked ? (i < 9 ? "center" : "left") : null }));
  return { id: "r", source: "personal", datePlayed: "2026-10-01", course: { ref: null, name: "Stevens", place: "" }, tee: { name: "Blue", rating: 72, slope: 113 }, holesPlayed: 18, format: "Stroke Play",
    holes, total: holes.reduce((s, h) => s + h.strokes, 0), countsForHandicap: true, notCountedReason: null, differential: 0, enteredBy: "player", status: "submitted", ...extra } as unknown as ProfileHistoryRound;
};

test("a player's rounds fill every stat", () => {
  const stats = draftStatsFrom([round()], 8.4);
  assert.deepEqual(stats, { handicap: 8.4, average: 74, adjusted: 71, ppg: 2.06, fairwayPct: 36, girPct: 50, birdiesPerRound: 2 });
  assert.deepEqual(draftStatCells(stats).map(([, value]) => value), ["8.4", "74.0", "71.0", "2.06", "36%", "50%", "2.0"]);
});

test("only what wasn't recorded is a dash; a shared-ball round says nothing about one player", () => {
  assert.deepEqual(draftStatCells(draftStatsFrom([round({}, false)], null)).map(([, value]) => value), ["—", "74.0", "71.0", "—", "—", "—", "2.0"]);
  assert.ok(draftStatCells(draftStatsFrom([round({ format: "Scramble" })], null)).every(([, value]) => value === "—"));
  assert.ok(draftStatCells(draftStatsFrom([], null)).every(([, value]) => value === "—"));
  assert.ok(draftStatCells(undefined).every(([, value]) => value === "—"));
  assert.equal(draftStatCells({ handicap: -1.2 })[0][1], "+1.2");
});
