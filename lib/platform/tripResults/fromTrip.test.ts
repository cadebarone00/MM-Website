import assert from "node:assert/strict";
import { test } from "node:test";
import type { SavedGolfTrip } from "../golfTripCreate.ts";
import type { TripSetupSnapshot } from "../savedTripSetup.ts";
import type { BoardNetInputs } from "../boardTripMatches.ts";
import { resultsInputFromTrip } from "./fromTrip.ts";
import { tripResults } from "./index.ts";
import { card } from "./fixtures.test-helpers.ts";
import { DEFAULT_PAR } from "./types.ts";

const member = (profileId: string, role = "member") => ({ id: `m-${profileId}`, profileId, displayName: profileId.toUpperCase(), email: null, role, invitationStatus: "accepted" });
const trip = { members: [member("a", "organizer"), member("b"), member("c"), member("d")] } as unknown as SavedGolfTrip;
const basis = { startDate: "2026-12-09", endDate: "2026-12-10", rounds: [{ roundNumber: 1, dayNumber: 1, playDate: "2026-12-09", courseName: "North" }, { roundNumber: 2, dayNumber: 2, playDate: "2026-12-10", courseName: "South" }] };
const comp = (over: object = {}) => ({ matchType: "Match Play", format: "Singles", scoring: "Net", players: 4, pointsPerMatch: 2, nassau: false, ...over });
function setupWith(values: object): TripSetupSnapshot {
  return { basis, available: true, revision: 1, values: { submittedTeams: [[0, 1], [2, 3]], teamNames: ["Maroon", "White"], ...values } } as unknown as TripSetupSnapshot;
}
const netInputs = (handicapById: Record<string, number>): BoardNetInputs => ({ par: Array(18).fill(4), rating: 72, slope: 113, strokeIndex: Array.from({ length: 18 }, (_, i) => i + 1), handicapById });

test("fromTrip: compFormats / compRounds / teeMatches / submittedTeams become RoundRules, teams and matches by profile id", () => {
  const setup = setupWith({
    compFormats: { "0-0": comp(), "1-0": comp({ format: "Counting Scores", count: 3, scoring: "Gross" }) },
    compRounds: { "1-0": false },
    teeMatches: { "0-0": { "0": { a: [0], b: [2] }, "1": { a: [1], b: [3] } } },
    localCompetitionType: { individual: "Stableford", team: "2 Teams" },
  });
  const input = resultsInputFromTrip(trip, setup, [], {}, 1);
  assert.deepEqual(input.players, ["a", "b", "c", "d"]);
  assert.deepEqual(input.teams, [["a", "b"], ["c", "d"]]);
  assert.deepEqual(input.rounds.map(r => [r.round, r.inCompetition, r.format, r.scoring, r.pointsPerMatch, r.count]), [[1, true, "Singles", "Net", 2, undefined], [2, false, "Counting Scores", "Gross", 1, 3]]);
  assert.deepEqual(input.rounds[0].par, DEFAULT_PAR);
  assert.deepEqual(input.matches[1], [{ a: ["a"], b: ["c"] }, { a: ["b"], b: ["d"] }]);
  assert.equal(input.individual, "Stableford");
  assert.equal(input.teamWin.by, "points");
  assert.equal(input.liveRound, 1);
});

test("fromTrip: a stroke-play match round's saved matches are read (not only match play)", () => {
  const setup = setupWith({ compFormats: { "0-0": comp({ matchType: "Stroke Play" }) }, compRounds: { "1-0": false }, teeMatches: { "0-0": { "0": { a: [0], b: [2] } } } });
  const input = resultsInputFromTrip(trip, setup, [], {}, 1);
  assert.deepEqual(input.matches[1], [{ a: ["a"], b: ["c"] }]);
  // Planning (Settings, TO WIN before matches are saved) still counts no stroke-play matches; once saved, the engine counts them.
  assert.equal(input.rounds[0].pointsAvailable, 0);
  assert.equal(tripResults(input).team!.available, 2, "one saved match × 2 points");
});

test("fromTrip: no complete teams means teams null; no individual comp means null", () => {
  const input = resultsInputFromTrip(trip, setupWith({ submittedTeams: null }), [], {}, null);
  assert.equal(input.teams, null);
  assert.equal(input.individual, null);
});

test("fromTrip: net strokes come from BoardNetInputs via courseHandicap + strokesReceived", () => {
  const setup = setupWith({ compFormats: { "0-0": comp() }, teeMatches: { "0-0": { "0": { a: [0], b: [2] } } } });
  const input = resultsInputFromTrip(trip, setup, [], { 1: netInputs({ a: 0, c: 18, b: Number.NaN }) }, null);
  assert.deepEqual(input.strokes[1].a, Array(18).fill(0));
  assert.deepEqual(input.strokes[1].c, Array(18).fill(1));
  assert.deepEqual(input.strokes[1].b, Array(18).fill(0), "no handicap = plays as a 0: no strokes, and everyone else still plays net (owner 2026-12-30)");
  assert.equal(input.strokes[2], undefined, "no inputs for round 2");
  // End to end: c is 1 net better per hole, so net wins for c even though gross is a tie.
  const par = Array(18).fill(4);
  const r = tripResults({ ...input, scores: { 1: card(1, { a: par, c: par }) } });
  assert.equal(r.matches[0].mode, "net");
  assert.ok(r.matches[0].lead < 0);
});

test("fromTrip: shared-ball matches get sideStrokes from each team's average handicap", () => {
  const setup = setupWith({ compFormats: { "0-0": comp({ format: "Scramble" }) }, teeMatches: { "0-0": { "0": { a: [0, 1], b: [2, 3] } } } });
  const input = resultsInputFromTrip(trip, setup, [], { 1: netInputs({ a: 0, b: 0, c: 18, d: 18 }) }, null);
  assert.deepEqual(input.matches[1][0].sideStrokes, [Array(18).fill(0), Array(18).fill(1)]);
  const missing = resultsInputFromTrip(trip, setup, [], { 1: netInputs({ a: 0, b: 0, c: 18 }) }, null);
  // A player with no handicap plays as a 0 (owner 2026-12-30): the side's average is (18 + 0) / 2 = 9 strokes.
  assert.equal(missing.matches[1][0].sideStrokes?.[1].reduce((a, b) => a + b, 0), 9);
});
