import { test } from "node:test";
import { strict as assert } from "node:assert";
import { boardEventScores } from "../../../lib/platform/boardEventScores.ts";
import type { League } from "../../../lib/platform/leagues.ts";
import type { WatchView } from "../../../lib/platform/watchView.ts";

test("event ticker shows played league scores and skips unstarted players", () => {
  const league: League = {
    id: "league", code: "", name: "League", organizer: "", date: "2026-12-09", status: "live", scoring: "Gross",
    course: { name: "Course", place: null, par: Array(18).fill(4), strokeIndex: null, tee: null },
    players: [{ profileId: "a", name: "Alex", handicap: null }, { profileId: "b", name: "Blair", handicap: null }],
    groups: [], skins: { on: false, net: false, carryover: false }, pairs: { on: false, format: "bestball", net: false, segments: 18, rule: "random", locked: false, teams: [] },
    holes: [{ profileId: "a", hole: 1, strokes: 3 }],
  };
  assert.deepEqual(boardEventScores({ kind: "league", league }, "2026-12-09"), ["Alex  -1  THRU 1"]);
});

test("trip score includes a course only when today's rounds use different courses", () => {
  const trip = { kind: "trip", trip: { savedTrip: { trip: { name: "Trip", status: "live" }, members: [], rounds: [
    { roundNumber: 1, dayNumber: 1, playDate: "2026-12-09", courseName: "North" },
    { roundNumber: 2, dayNumber: 1, playDate: "2026-12-09", courseName: "North" },
  ] }, setup: { values: {}, basis: { startDate: "2026-12-09", endDate: "2026-12-09", rounds: [] } }, scoring: {
    roundNumber: 1, pars: { pars: Array(18).fill(4) }, groups: [{ players: [{ profileId: "p1", displayName: "Alex" }] }],
    entries: [{ scoredProfileId: "p1", enteredByProfileId: "p1", hole: 1, strokes: 3 }],
  } } } as unknown as WatchView;
  assert.deepEqual(boardEventScores(trip, "2026-12-09"), ["Alex  GROSS -1  THRU 1"]);
  if (trip.kind !== "trip") throw new Error("Expected trip");
  trip.trip.savedTrip.rounds[1].courseName = "South";
  assert.deepEqual(boardEventScores(trip, "2026-12-09"), ["Alex  North  GROSS -1  THRU 1"]);
});
