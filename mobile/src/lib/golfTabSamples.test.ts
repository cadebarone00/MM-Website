/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import { golfTabSample, type GolfSampleOptions } from "./golfTabSamples.ts";

const base: GolfSampleOptions = { competition: "both", players: 12, state: "live", seed: 7, predict: true, stats: true, teamColors: ["maroon", "white"] };

test("builds the asked-for field size, Maroon vs White, same trip for the same picks", () => {
  const sample = golfTabSample(base);
  assert.equal(sample.match.leaderboard.length, 12);
  assert.deepEqual(sample.match.sides.map((s) => s.name), ["Maroon", "White"]);
  assert.deepEqual(golfTabSample(base).match.leaderboard.map((r) => r.golfer.name), sample.match.leaderboard.map((r) => r.golfer.name));
  assert.equal(sample.viewerName, sample.match.leaderboard[0].golfer.name);
});

test("competition picks map to the Golf tab's structure", () => {
  assert.deepEqual(golfTabSample({ ...base, competition: "team" }).structure, { individual: false, team: true });
  assert.deepEqual(golfTabSample({ ...base, competition: "indi" }).structure, { individual: true, team: false });
  assert.deepEqual(golfTabSample({ ...base, competition: "none" }).structure, { individual: false, team: false });
});

test("round states: live is being played, pre-trip and trip over are not; stats only when switched on", () => {
  assert.equal(golfTabSample(base).roundLive, true);
  assert.equal(golfTabSample({ ...base, state: "scheduled" }).roundLive, false);
  assert.equal(golfTabSample({ ...base, state: "complete" }).roundLive, false);
  assert.equal(golfTabSample({ ...base, stats: false }).tripStats, undefined);
  assert.ok(golfTabSample({ ...base, state: "complete" }).tripStats?.trip, "a finished trip has trip stats");
});

test("every player count from 4 to 32 builds without crashing", () => {
  for (const players of [4, 8, 12, 16, 24, 32]) for (const state of ["scheduled", "live", "roundEnd", "between", "complete"] as const) {
    const sample = golfTabSample({ ...base, players, state });
    assert.equal(sample.match.leaderboard.length, players);
  }
});
