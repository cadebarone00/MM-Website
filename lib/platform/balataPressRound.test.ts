import test from "node:test";
import assert from "node:assert/strict";
import { scoreGame } from "./roundGames.ts";

test("Balata Press feeds shared round standings and rejects stale decisions", () => {
  const config = { id: "balata_press" as const, net: false, birdiesDouble: false };
  const players = [{ name: "Ben", handicap: null }, { name: "Lottie", handicap: null }];
  const course = { par: [4, 4], rating: null, slope: null };
  const strokes = [[4, 4], [6, 5]];
  const inputs = [{ balataPress: { press: true, scores: [4, 6], teams: [0, 1] } }, {}];
  const result = scoreGame(config, players, course, [0, 2], strokes, inputs);
  assert.equal(result.standings[0].value, "3 UP");
  const corrected = scoreGame(config, players, course, [0, 2], [[4, 4], [7, 5]], inputs);
  assert.match(corrected.note!, /choose bank or press/);
});
