import { test } from "node:test";
import assert from "node:assert/strict";
import { isBirdieOrBetter } from "../../golf/holeResult.ts";
import { roundStats } from "../../profile/roundStats.ts";
import { liveTripStats } from "../liveTripStats.ts";
import { playerRoundNumbers } from "../matchSideStats.ts";
import { buildPlayerRound, type PlayerRound, type PlayerRoundHole } from "../playerRounds.ts";
import { fixHole } from "../tripRecords/fixCard.ts";
import { tripStats } from "../tripStats.ts";
import type { TripRoundScoring } from "../tripScoring.ts";
import { statsFor } from "./count.ts";
import { cardFromSavedRound, cardsFromTripRound } from "./readers.ts";

/**
 * PROOF that today's calculators disagree with each other (truths audit 2026-12-30, findings S1 to S8), and what the Stats
 * truth says instead. Each test pins TODAY's two different answers. When a caller moves onto `statsFor`, its old math is
 * deleted and its half of the test goes with it; when both sides have moved, the test is removed.
 * Not shown here yet (written when that caller moves): S4 Highlights streaks, S6 stat edits, S9 the board ticker,
 * S11 / S12 / S13 imported and shared-ball rounds in Records.
 */

const PARS = [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const holesOf = (change: Record<number, Partial<PlayerRoundHole>> = {}, count = 18): PlayerRoundHole[] =>
  PARS.slice(0, count).map((par, i) => ({ number: i + 1, par, strokes: par, putts: 2, fairway: par > 3 ? "center" : null, green: "center", ...change[i + 1] }));
const saved = (id: string, holes: PlayerRoundHole[], extra: Partial<PlayerRound> = {}): PlayerRound => buildPlayerRound({
  id, profileId: "cade", source: "trip", tripId: "t1", tripRoundId: "round-1", datePlayed: "2027-01-06", course: { ref: null, name: "Pine", place: "" }, tee: null,
  holesPlayed: 18, format: "Stroke play", enteredBy: "player", holes, ...extra });
const truth = (rounds: PlayerRound[]) => statsFor(rounds.map((r) => cardFromSavedRound(r, "cade")));

test("S1 green in regulation: Records overrule the ticked box, Trip Stats trust it. Truth = the ticked box", () => {
  const round = saved("a", holesOf({ 1: { strokes: 4, putts: 1, green: "center" } })); // par 4, on in 3, ticked as hit
  const records = fixHole({ n: 1, par: 4, strokes: 4, putts: 1, fairway: "center", green: true }, () => {});
  assert.equal(records.gir, false);                                // Records: a miss
  assert.equal(tripStats([round], "t1").players[0].greenPct, 100); // Trip Stats: 18 of 18
  assert.deepEqual(truth([round]).greens, { holes: 18, hit: 18 });
});

test("S2 putts equal to the score: Records change them, Trip Stats count them. Truth = not entered, and reported", () => {
  const round = saved("a", holesOf({ 3: { strokes: 2, putts: 2 } }));
  assert.equal(fixHole({ n: 3, par: 3, strokes: 2, putts: 2, fairway: null, green: true }, () => {}).putts, 1); // Records: 1
  assert.equal(tripStats([round], "t1").players[0].puttsAvg, 36);                                               // Trip Stats: 2 (36 for the round)
  assert.deepEqual([truth([round]).putts?.total, truth([round]).putts?.holes], [34, 17]);
});

test("S3 birdies: the same word means two things today. Truth = Birdies is exact, Birdies or Better is its own name", () => {
  const round = saved("a", holesOf({ 4: { strokes: 3 }, 1: { strokes: 3 }, 2: { strokes: 3 } })); // an eagle and two birdies
  assert.equal(roundStats([round])!.scoring!.birdies, 2); // Profile "Birdies": exactly birdies (per 18 holes, one 18-hole round)
  assert.equal(isBirdieOrBetter(-2), true);               // Golf → Stats, Records, Predict: their "birdies" count the eagle too (3)
  assert.deepEqual([truth([round]).mix.birdies, truth([round]).birdiesOrBetter], [2, 3]);
});

test("S5 unsubmitted cards: the in-app Stats tab counts a full card nobody submitted. Truth = submitted only", () => {
  const scoring = { roundId: "r1", roundNumber: 1, pars: { pars: PARS, courseName: "Pine", courseRef: null }, groups: [{ id: "g", groupNumber: 1, lockedAt: null, players: [{ profileId: "cade", displayName: "Cade", playOrder: 1, side: null, attesterProfileId: null, submittedAt: null }] }],
    entries: PARS.map((par, i) => ({ hole: i + 1, scoredProfileId: "cade", enteredByProfileId: "cade", strokes: par, putts: 2, fairway: "center", green: "center" })) } as unknown as TripRoundScoring;
  assert.equal(liveTripStats("t1", [scoring], [{ profileId: "cade", name: "Cade" }]).players[0].rounds, 1);
  const cards = cardsFromTripRound("t1", scoring, { date: null, ownBall: true });
  assert.equal(statsFor(cards).cards, 0);
  assert.equal(statsFor(cards, { includeInProgress: true }).cards, 1); // a live screen may ask
});

test("S7 putts per round: Trip Stats use full 18s, the Profile scales every hole to 18. Truth = full 18s", () => {
  const nine = saved("n", holesOf({ 6: { putts: 1 }, 7: { putts: 1 }, 8: { putts: 1 }, 9: { putts: 1 } }, 9), { holesPlayed: 9, tripRoundId: "round-2" }); // 14 putts
  const rounds = [saved("a", holesOf()), nine];
  assert.equal(tripStats(rounds, "t1").players[0].puttsAvg, 36);
  assert.equal(roundStats(rounds)!.putting!.perRound, 33.3);
  assert.equal(truth(rounds).putts?.perRound, 36);
});

test("S8 putts per green: the match box divides by every putted hole. Truth = greens hit only, with putts per hole as its own number", () => {
  const round = saved("a", holesOf({ 1: { green: "left", putts: 1 }, 2: { green: "left", putts: 1 } }));
  const matchBox = playerRoundNumbers({ putts: undefined, holeDetails: round.holes as never });
  assert.equal(matchBox.ppg, 34 / 18);
  assert.equal(truth([round]).putts?.perGreenHit, 2);
  assert.equal(truth([round]).putts?.perHole, 34 / 18);
});
