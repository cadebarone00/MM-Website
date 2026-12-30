import assert from "node:assert/strict";
import test from "node:test";
import { predictStamp } from "./predictRun";
import type { TripSetup } from "./predictBets";

const par = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const setup = (): TripSetup => ({
  players: [{ id: "Ace", name: "Ace", team: 0, rounds: [], handicapIndex: 4 }, { id: "Bo", name: "Bo", team: 1, rounds: [], handicapIndex: 12 }],
  rounds: [{ course: { par, rating: null, slope: null }, matches: [{ left: ["Ace"], right: ["Bo"], points: 1, nassau: false }] }],
  teamNames: ["Maroon", "Gold"], teamEvent: true, live: { holes: { Ace: [[4, 5, null]] }, roundTotals: {} }, currentRound: 0,
});

test("odds stamp (owner 2026-12-08): the same for the same scores / players / pairings, whatever the order or names", () => {
  const a = setup(), b = setup();
  b.players.reverse();
  b.teamNames = ["Red", "Blue"];
  assert.equal(predictStamp(a), predictStamp(b));
});

test("odds stamp changes with a score, a handicap, a pairing or today's round", () => {
  const base = predictStamp(setup());
  const score = setup(); score.live!.holes!.Ace[0][2] = 3;
  const hcp = setup(); hcp.players[1].handicapIndex = 11;
  const pairing = setup(); pairing.rounds[0].matches = [];
  const today = setup(); today.currentRound = 1;
  for (const changed of [score, hcp, pairing, today]) assert.notEqual(predictStamp(changed), base);
});

test("a round becoming finished (the last card submitted) changes the stamp, so the odds are worked out again", () => {
  const open = { ...setup(), finished: [false] }, closed = { ...setup(), finished: [true] };
  assert.notEqual(predictStamp(open), predictStamp(closed));
  assert.equal(predictStamp(open), predictStamp({ ...setup(), finished: [false] }));
});
