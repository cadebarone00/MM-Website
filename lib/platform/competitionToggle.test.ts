import assert from "node:assert/strict";
import test from "node:test";
import { competitionIsOn, defaultCompetitionPatch, parkCompetition, unparkCompetition } from "./competitionToggle.ts";
import { validSetup } from "./savedTripSetup.ts";

/** Saving drops undefined values (JSON), like the real save. */
const saved = (values: Record<string, unknown>, patch: Record<string, unknown>) => JSON.parse(JSON.stringify({ ...values, ...patch })) as Record<string, unknown>;

const trip = {
  localCompetitionType: { team: "2 Teams", individual: "Stroke Play" },
  skinsOn: true,
  gameRounds: { 1: ["wolf"] },
  predictSettings: { on: true, off: ["mvp"] },
  compFormats: { "0-0": { players: 8, pointsPerMatch: 1, matchType: "Match Play", nassau: false, scoring: "Gross", format: "Fourball" } },
  teamNames: ["Maroon", "White"],
};

test("on / off follows the competition switches", () => {
  assert.equal(competitionIsOn({}), false);
  assert.equal(competitionIsOn({ predictSettings: { on: true, off: [] } }), false); // Predict alone isn't a competition
  assert.equal(competitionIsOn({ localCompetitionType: { team: "Pairs", individual: null } }), true);
  assert.equal(competitionIsOn({ skinsOn: true }), true);
  assert.equal(competitionIsOn({ gameRounds: { 1: ["wolf"] } }), true);
  assert.equal(competitionIsOn({ gameRounds: { 1: [] } }), false);
  assert.equal(competitionIsOn({ ...trip, competitionParked: { skinsOn: true } }), false);
});

test("off parks the switches, keeps everything else, and the server accepts it", () => {
  const off = saved(trip, parkCompetition(trip));
  assert.equal(competitionIsOn(off), false);
  assert.deepEqual(off.localCompetitionType, { individual: null, team: null });
  assert.equal(off.skinsOn, false);
  assert.deepEqual(off.gameRounds, {});
  assert.deepEqual(off.predictSettings, { on: false, off: ["mvp"] });
  assert.deepEqual(off.compFormats, trip.compFormats);
  assert.deepEqual(off.teamNames, trip.teamNames);
  assert.equal(validSetup(off), true);
});

test("on puts back exactly what was there", () => {
  const off = saved(trip, parkCompetition(trip));
  const on = saved(off, unparkCompetition(off));
  assert.deepEqual(on, trip);
  assert.equal(validSetup(on), true);
});

test("a setting that wasn't set before is removed again on the way back", () => {
  const plain = { localCompetitionType: { team: "Pairs", individual: null } };
  const off = saved(plain, parkCompetition(plain));
  assert.ok(off.predictSettings); // Predict switched off while parked
  assert.deepEqual(saved(off, unparkCompetition(off)), plain);
});

test("restore to default sets the approved defaults and leaves teams alone", () => {
  const reset = saved(trip, defaultCompetitionPatch());
  assert.deepEqual(reset.localCompetitionType, { team: "2 Teams", individual: null });
  assert.deepEqual(reset.compFormats, {});
  assert.deepEqual(reset.compRounds, {});
  assert.equal(reset.skinsOn, false);
  assert.deepEqual(reset.predictSettings, { on: false, off: [] });
  assert.deepEqual(reset.gameRounds, {});
  assert.deepEqual(reset.teamNames, trip.teamNames);
  assert.equal(validSetup(reset), true);
  assert.notEqual(defaultCompetitionPatch().compFormats, defaultCompetitionPatch().compFormats);
});

test("the server refuses a bad parked value", () => {
  assert.equal(validSetup({ competitionParked: { skinsOn: "yes" } }), false);
  assert.equal(validSetup({ competitionParked: { teeTimes: {} } }), false);
  assert.equal(validSetup({ competitionParked: { localCompetitionType: { team: "Nine Teams", individual: null } } }), false);
  assert.equal(validSetup({ competitionParked: [] }), false);
});
