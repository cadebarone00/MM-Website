import { test } from "node:test";
import assert from "node:assert/strict";
import { validSetup } from "../platform/savedTripSetup.ts";
import { tripHomeView } from "../platform/tripHome.ts";
import { sampleTripPage, type SampleTripOptions } from "./sampleTripPage.ts";

const base: SampleTripOptions = { competition: "both", players: 8, state: "live", seed: 3, predict: true, stats: true, teamColors: ["maroon", "white"], viewAs: "organizer", today: "2027-04-23", now: "2027-04-23T15:00:00.000Z" };
const page = (over: Partial<SampleTripOptions> = {}) => sampleTripPage({ ...base, ...over });

test("the setup is one a real organizer could save (the server's own check)", () => {
  for (const competition of ["team", "indi", "both", "none"] as const) assert.ok(validSetup(page({ competition }).setupSnapshot.values), competition);
});

test("live: today's round has started groups and scores; the real trip page shows it live", () => {
  const p = page();
  assert.equal(p.scoring?.scoring.roundNumber, 2);
  assert.ok(p.scoring!.scoring.groups.every((g) => g.startedAt));
  assert.ok(p.scoring!.scoring.entries.length > 0);
  const view = tripHomeView(p, "2027-04-23T10:00", []);
  assert.equal(view.roundLive, true);
  assert.equal(view.match.leaderboard.length, 8);
});

test("trip states move the calendar; player view isn't the organizer", () => {
  assert.equal(page({ state: "scheduled" }).scoring, null);
  assert.equal(page({ state: "between" }).scoring, null);
  assert.ok(page({ state: "roundEnd" }).scoring!.scoring.groups[0].players.every((pl) => pl.submittedAt));
  assert.equal(page({ viewAs: "player" }).viewer.isOrganizer, false);
  assert.deepEqual(page().savedTrip.members.map((m) => m.displayName), page().savedTrip.members.map((m) => m.displayName), "same seed, same trip");
});
