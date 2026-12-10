import { test } from "node:test";
import { strict as assert } from "node:assert";
import { boardTripMatches } from "../../../lib/platform/boardTripMatches.ts";
import type { SavedGolfTrip } from "../../../lib/platform/golfTripCreate.ts";
import type { TripSetupSnapshot } from "../../../lib/platform/savedTripSetup.ts";
import type { TripRoundScoring } from "../../../lib/platform/tripScoring.ts";

test("member match ticker reports played gross singles and skips unsupported scoring", () => {
  const trip = { members: [{ profileId: "a", displayName: "Alex", role: "organizer", invitationStatus: "accepted" }, { profileId: "b", displayName: "Blair", role: "member", invitationStatus: "accepted" }] } as SavedGolfTrip;
  const basis = { startDate: "2026-12-09", endDate: "2026-12-09", rounds: [{ roundNumber: 1, dayNumber: 1, playDate: "2026-12-09", courseName: "North" }] };
  const settings = { matchType: "Match Play", format: "Singles", scoring: "Gross", players: 2, pointsPerMatch: 1, nassau: false };
  const setup = { basis, values: { compFormats: { "0-0": settings }, teeMatches: { "0-0": { "0": { a: [0], b: [1] } } } }, available: true, revision: 1 } as unknown as TripSetupSnapshot;
  const scoring = { roundNumber: 1, groups: [{ players: [{ profileId: "a" }, { profileId: "b" }] }], entries: [
    { scoredProfileId: "a", enteredByProfileId: "a", hole: 1, strokes: 3 }, { scoredProfileId: "b", enteredByProfileId: "b", hole: 1, strokes: 4 },
  ] } as TripRoundScoring;
  assert.deepEqual(boardTripMatches(trip, setup, scoring), ["Alex VS Blair  GROSS  Alex 1 UP  THRU 1"]);
  settings.scoring = "Net";
  assert.deepEqual(boardTripMatches(trip, setup, scoring), []);
  const net = { par: Array(18).fill(4), rating: 72, slope: 113, strokeIndex: Array.from({ length: 18 }, (_, i) => i + 1), handicapById: { a: 0, b: 18 } };
  assert.deepEqual(boardTripMatches(trip, setup, scoring, net), ["Alex VS Blair  NET  AS  THRU 1"]);
  settings.scoring = "Gross";
  scoring.groups[0].startHole = 10;
  scoring.entries.forEach(e => { e.hole = 10; });
  assert.deepEqual(boardTripMatches(trip, setup, scoring), ["Alex VS Blair  GROSS  Alex 1 UP  THRU 1"]);
});

test("fourball waits for every player's score before deciding a hole", () => {
  const trip = { members: ["a", "b", "c", "d"].map(id => ({ profileId: id, displayName: id.toUpperCase(), role: "member", invitationStatus: "accepted" })) } as SavedGolfTrip;
  const basis = { startDate: "2026-12-09", endDate: "2026-12-09", rounds: [{ roundNumber: 1, dayNumber: 1, playDate: "2026-12-09", courseName: "North" }] };
  const setup = { basis, values: { compFormats: { "0-0": { matchType: "Match Play", format: "Fourball", scoring: "Gross" } }, teeMatches: { "0-0": { "0": { a: [0, 1], b: [2, 3] } } } }, available: true, revision: 1 } as unknown as TripSetupSnapshot;
  const scoring = { roundNumber: 1, groups: [{ players: ["a", "b", "c", "d"].map(profileId => ({ profileId })) }], entries: [
    ...[3, 5, 4].map((strokes, i) => ({ scoredProfileId: ["a", "b", "c"][i], enteredByProfileId: ["a", "b", "c"][i], hole: 1, strokes })),
  ] } as TripRoundScoring;
  assert.deepEqual(boardTripMatches(trip, setup, scoring), []);
  scoring.entries.push({ scoredProfileId: "d", enteredByProfileId: "d", hole: 1, strokes: 4 } as TripRoundScoring["entries"][number]);
  assert.deepEqual(boardTripMatches(trip, setup, scoring), ["A / B VS C / D  GROSS  A / B 1 UP  THRU 1"]);
  const settings = (setup.values.compFormats as Record<string, { format: string; scoring: string }>)["0-0"];
  settings.scoring = "Both";
  const net = { par: Array(18).fill(4), rating: 72, slope: 113, strokeIndex: Array.from({ length: 18 }, (_, i) => i + 1), handicapById: { a: 0, b: 0, c: 18, d: 18 } };
  assert.deepEqual(boardTripMatches(trip, setup, scoring, net), ["A / B VS C / D  GROSS  A / B 1 UP  THRU 1", "A / B VS C / D  NET  AS  THRU 1"]);
  delete (net.handicapById as Partial<typeof net.handicapById>).d;
  assert.deepEqual(boardTripMatches(trip, setup, scoring, net), ["A / B VS C / D  GROSS  A / B 1 UP  THRU 1"]);
  settings.scoring = "Gross";
  (setup.values.compFormats as Record<string, { format: string }>)["0-0"].format = "Scramble";
  assert.deepEqual(boardTripMatches(trip, setup, scoring), [], "conflicting team-ball scores do not decide a hole");
  scoring.entries = scoring.entries.filter(e => e.scoredProfileId === "a" || e.scoredProfileId === "c");
  assert.deepEqual(boardTripMatches(trip, setup, scoring), ["A / B VS C / D  GROSS  A / B 1 UP  THRU 1"]);
  settings.scoring = "Net";
  net.handicapById.d = 18;
  setup.values.submittedTeams = [[0, 1], [2, 3]];
  assert.deepEqual(boardTripMatches(trip, setup, scoring, net), ["A / B VS C / D  EST NET  AS  THRU 1"]);
});
