import { test } from "node:test";
import assert from "node:assert/strict";
import { DRAFT_TRIP_ID, draftReply, draftTripRecord, draftTripState, startDraftTrip, stopDraftTrip } from "./draftTripServer.ts";

const trip = (endDate = "2027-04-25") => draftTripRecord({ name: "Scottsdale", destination: "Scottsdale, AZ", startDate: "2027-04-22", endDate, profileId: "p1", displayName: "Cade" });
const setup = `/api/golf-trips/${DRAFT_TRIP_ID}/setup`;
const body = (r: { text: string } | null) => JSON.parse(r!.text);

test("only the draft trip's calls are answered here", () => {
  startDraftTrip(trip());
  assert.equal(draftReply("/api/golf-trips/real-id/setup", "GET", null), null);
  assert.equal(draftReply("/api/courses/search?q=x", "GET", null), null);
  stopDraftTrip();
});

test("settings: read, save with the right revision, refuse a stale one, keep it for Create Trip", () => {
  startDraftTrip(trip());
  const first = body(draftReply(setup, "GET", null));
  assert.equal(first.revision, 0);
  assert.equal(first.values.dayCount, 4);
  const saved = draftReply(setup, "PUT", { values: { ...first.values, teeTimes: { "0-0": ["08:00"] } }, revision: 0 })!;
  assert.equal(saved.status, 200);
  assert.equal(draftReply(setup, "PUT", { values: first.values, revision: 0 })!.status, 409);
  assert.equal(draftReply(setup, "PUT", { values: "nope", revision: 1 })!.status, 400);
  assert.deepEqual(draftTripState()!.values.teeTimes, { "0-0": ["08:00"] });
  stopDraftTrip();
  assert.equal(draftTripState(), null);
});

test("changing the dates keeps what's filled in and follows the new day count", () => {
  startDraftTrip(trip());
  const v = body(draftReply(setup, "GET", null)).values;
  draftReply(setup, "PUT", { values: { ...v, teeTimes: { "0-0": ["09:00"] } }, revision: 0 });
  startDraftTrip(trip("2027-04-23"), draftTripState()!);
  const after = draftTripState()!.values;
  assert.equal(after.dayCount, 2);
  assert.deepEqual(after.teeTimes, { "0-0": ["09:00"] });
  stopDraftTrip();
});

test("pars are kept (one per round) for after Create Trip; other calls wait for the real trip", () => {
  startDraftTrip(trip());
  const pars = `/api/golf-trips/${DRAFT_TRIP_ID}/round-pars`;
  assert.equal(body(draftReply(`${pars}?round=1`, "GET", null)).snapshot, null);
  draftReply(pars, "POST", { action: "confirm", round: 1, source: "manual", pars: [4] });
  draftReply(pars, "POST", { action: "confirm", round: 1, source: "manual", pars: [5] });
  assert.deepEqual(draftTripState()!.pars, [{ action: "confirm", round: 1, source: "manual", pars: [5] }]);
  assert.equal(draftReply(pars, "POST", { action: "nope" })!.status, 400);
  assert.equal(draftReply(`/api/golf-trips/${DRAFT_TRIP_ID}/scoring/start`, "POST", {})!.status, 409);
  stopDraftTrip();
  assert.equal(draftReply(setup, "GET", null)!.status, 404);
});

test("reopening a round in the trip builder gets its confirmed pars back (Save stays usable)", () => {
  startDraftTrip(trip());
  const parsPath = `/api/golf-trips/${DRAFT_TRIP_ID}/round-pars`;
  assert.deepEqual(body(draftReply(`${parsPath}?round=1`, "GET", null)), { snapshot: null });
  const pars = Array(18).fill(4);
  draftReply(parsPath, "POST", { action: "confirm", round: 1, source: "manual", pars });
  assert.deepEqual(body(draftReply(`${parsPath}?round=1`, "GET", null)), { snapshot: { pars } });
  assert.deepEqual(body(draftReply(`${parsPath}?round=2`, "GET", null)), { snapshot: null });
  stopDraftTrip();
});

test("competition card off then on again saves (undefined fields drop out like real JSON)", () => {
  startDraftTrip(trip());
  const first = body(draftReply(setup, "GET", null));
  const values = { ...first.values, localCompetitionType: { team: "2 Teams", individual: null }, competitionTypeParked: { team: undefined }, competitionParked: undefined };
  assert.equal(draftReply(setup, "PUT", { values, revision: 0 })!.status, 200);
  assert.equal((draftTripState()!.values.localCompetitionType as { team: string }).team, "2 Teams");
  stopDraftTrip();
});

test("extras: longest drive and closest to the pin save", () => {
  startDraftTrip(trip());
  const first = body(draftReply(setup, "GET", null));
  assert.equal(draftReply(setup, "PUT", { values: { ...first.values, longestDriveOn: true, closestPinOn: true, playerStats: true }, revision: 0 })!.status, 200);
  assert.equal(draftTripState()!.values.closestPinOn, true);
  assert.equal(draftReply(setup, "PUT", { values: { ...first.values, longestDriveOn: "yes" }, revision: 1 })!.status, 400);
  stopDraftTrip();
});
