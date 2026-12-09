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

test("Comp Info: each round's format is the one the organizer saved in Golf Schedule / Settings", () => {
  const p = page({ state: "scheduled" });
  const values = p.setupSnapshot.values as Record<string, unknown>;
  const keys = Object.keys(values.compFormats as object);
  assert.ok(keys.length >= 3, "sample has at least three rounds");
  const saved = values.compFormats as Record<string, Record<string, unknown>>;
  values.compFormats = { ...saved, [keys[0]]: { ...saved[keys[0]], format: "Fourball" }, [keys[1]]: { ...saved[keys[1]], format: "Counting Scores", matchType: "Stroke Play", count: 3 } };
  values.compRounds = { [keys[2]]: false };
  const rounds = tripHomeView(p, "2027-04-20T10:00", []).competition!.rounds;
  assert.equal(rounds[0].format, "Fourball · Stroke Play");
  assert.equal(rounds[1].format, "Counting Scores (best 3) · Stroke Play");
  assert.equal(rounds[2].format, "Not in the competition");
  assert.ok(rounds.every((round) => round.format !== "Format not set"));
});

test("trip states move the calendar; player view isn't the organizer", () => {
  assert.equal(page({ state: "scheduled" }).scoring, null);
  assert.equal(page({ state: "between" }).scoring, null);
  assert.ok(page({ state: "roundEnd" }).scoring!.scoring.groups[0].players.every((pl) => pl.submittedAt));
  assert.equal(page({ viewAs: "player" }).viewer.isOrganizer, false);
  assert.deepEqual(page().savedTrip.members.map((m) => m.displayName), page().savedTrip.members.map((m) => m.displayName), "same seed, same trip");
});
