import { test } from "node:test";
import assert from "node:assert/strict";
import { GOLF_MATCH_PREVIEW_SINGLES } from "./golfTripPreviewFixture.ts";
import { initials, startRoundView } from "./startRoundView.ts";
import type { TripRoundScoring } from "./tripScoring.ts";

const player = (profileId: string, displayName: string, playOrder: number, attesterProfileId: string) =>
  ({ profileId, displayName, playOrder, side: null, attesterProfileId, submittedAt: null });
const scoring = (startedAt: string | null, startedBy: string | null = null): TripRoundScoring => ({
  roundId: "r2", roundNumber: 2, entries: [], groups: [
    { id: "g1", groupNumber: 1, lockedAt: null, startedAt, startedBy, teeIndex: 0, teeAt: "2027-04-23T10:44",
      players: [player("p1", "A. Organizer", 1, "p5"), player("p5", "J. Parker", 2, "p1")] },
    { id: "g2", groupNumber: 2, lockedAt: null, startedAt: null, startedBy: null, teeIndex: 1, teeAt: "2027-04-23T10:54",
      players: [player("p3", "M. Chen", 1, "p4"), player("p4", "D. Romero", 2, "p3")] },
  ],
});
const view = (s: TripRoundScoring, meId = "p1", me: string | null = "A. Organizer") => startRoundView({ scoring: s, meId, tripId: "t1", tripName: "Desert Classic", course: "Canyon Ridge",
  match: GOLF_MATCH_PREVIEW_SINGLES, structure: { individual: true, team: true }, setup: {}, me });

test("shows my round, tee time, group, match and who I score", () => {
  const v = view(scoring(null))!;
  assert.equal(v.groupId, "g1");
  assert.equal(v.groupLabel, "Group 1");
  assert.equal(v.teeClock, "10:44");
  assert.equal(v.course, "Canyon Ridge");
  assert.equal(v.format, "Singles Match Play");
  assert.equal(v.scoring, "Both");
  assert.deepEqual(v.match, { opponents: "J. Parker", team: "Team Alex" });
  assert.deepEqual(v.players.map((p) => p.name), ["You", "J. Parker"]);
  assert.equal(v.attestee, "J. Parker");
  assert.equal(v.attester, "J. Parker");
  assert.equal(v.started, null);
});

test("started: by whom and when", () => {
  assert.deepEqual(view(scoring("2027-04-23T15:40:00Z", "p5"))!.started, { by: "J. Parker", at: "2027-04-23T15:40:00Z" });
  assert.equal(view(scoring("2027-04-23T15:40:00Z", "p1"))!.started!.by, "you");
  assert.equal(view(scoring("2027-04-23T15:40:00Z", "p9"))!.started!.by, "the organizer");
});

test("not in a group: no Start round screen", () => {
  assert.equal(view(scoring(null), "p9"), null);
});

test("initials", () => {
  assert.deepEqual(["Jordan Parker", "J. Parker", "Cade", ""].map(initials), ["JP", "JP", "CA", "?"]);
});

test("Start round waits until the round's course (18 pars) is set", () => {
  assert.equal(view(scoring(null))!.ready, false, "no pars yet");
  const withPars = { ...scoring(null), pars: { pars: Array(18).fill(4) } } as unknown as TripRoundScoring;
  assert.equal(view(withPars)!.ready, true);
});

// Round Moments Step 2 (owner 2026-12-17): the organizer turns the round on; each player presses Start.
test("per-player Start: my Start opens my card; turned on; how many pressed", () => {
  const s = scoring(null);
  s.turnedOnAt = null;
  s.groups[0].players = s.groups[0].players.map((p) => ({ ...p, startedAt: null }));
  let v = view(s)!;
  assert.equal(v.turnedOn, false);
  assert.deepEqual(v.pressed, { count: 0, of: 2 });
  assert.equal(v.started, null);

  s.turnedOnAt = "2027-04-23T15:30:00Z";
  s.groups[0].players[0] = { ...s.groups[0].players[0], startedAt: "2027-04-23T15:41:00Z" };
  v = view(s)!;
  assert.equal(v.turnedOn, true);
  assert.deepEqual(v.started, { by: "you", at: "2027-04-23T15:41:00Z" });
  assert.deepEqual(v.pressed, { count: 1, of: 2 });
  assert.equal(view(s, "p5")!.started, null, "Parker hasn't pressed and the group hasn't counted as started");
});

test("old database (no turn-on, no per-player Start): turned on, nothing to count", () => {
  const v = view(scoring(null))!;
  assert.equal(v.turnedOn, true);
  assert.equal(v.pressed, null);
});
