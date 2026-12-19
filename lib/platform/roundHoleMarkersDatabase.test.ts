import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { database, profile, sqlFile } from "./testDatabase.ts";
import { golfTripPayloadFromBody, type CreateGolfTripPayload } from "./golfTripCreate.ts";

// REAL database tests (PGlite = Postgres in-process) for supabase/round_hole_markers.sql: tee and pin markers for
// GPS scoring. PGlite is one connection, so "at the same time" calls run one after the other here; the unique index
// is what keeps one row when two phones really race.

type Marker = { id: string; lat: number; lng: number; hole: number; kind: string; revision: number; set_by: string; set_by_name: string; owner_profile_id: string | null; previous: { lat: number; lng: number; set_by: string; set_at: string }[] };
type SetResult = { status: "saved" | "already_set"; marker: Marker };
type ChangeResult = { status: "changed" | "stale"; marker: Marker };

// golf_trip_round_moments.sql (golf_trip_runs_rounds) needs the trip scoring chain before it, as in tripScoringDatabase.test.ts.
const FILES = ["golf_trips.sql", "golf_trip_co_organizers.sql", "golf_trip_setup.sql", "golf_trip_invitations.sql", "golf_trip_flights.sql",
  "golf_trip_scoring.sql", "golf_trip_scoring_fix_groups.sql", "golf_trip_scoring_realtime.sql", "golf_trip_scoring_offline.sql",
  "golf_trip_scoring_submission.sql", "player_rounds.sql", "golf_trip_scoring_corrections.sql", "golf_trip_start_round.sql",
  "golf_trip_round_moments.sql", "shared_rounds.sql", "round_hole_markers.sql"];

async function setupDatabase() {
  const db = await database();
  for (const file of FILES) await db.exec(sqlFile(file));
  return db;
}

/** Organizer O, accepted members A, B, C, one round R, settings { teesAndPins: 'setters', pinSetters: [A, B] }. */
async function tripWithSetters(db: PGlite) {
  const o = await profile(db, "olivia"), a = await profile(db, "alex"), b = await profile(db, "ben"), c = await profile(db, "cal");
  const input = golfTripPayloadFromBody({ requestId: randomUUID(), tripName: "Trip", destination: "NC", startDate: "2027-04-22", endDate: "2027-04-26", playerCount: "8", yourName: "Olivia", yourEmail: "olivia@example.com", golfDays: "1", day1Date: "2027-04-23", day1Rounds: "1", round1Course: "", includesTournament: "no", knowsLodging: "no", knowsFlights: "yes", knowsTransportation: "no" }) as { ok: true; payload: CreateGolfTripPayload };
  const trip = (await db.query<{ r: { tripId: string } }>("select create_golf_trip($1,$2) r", [o, JSON.stringify(input.payload)])).rows[0].r.tripId;
  for (const [id, name] of [[a, "Alex"], [b, "Ben"], [c, "Cal"]]) {
    await db.query("insert into golf_trip_members(golf_trip_id,profile_id,display_name,role,invitation_status) values($1,$2,$3,'member','accepted')", [trip, id, name]);
  }
  const round = (await db.query<{ id: string }>("select id from golf_trip_rounds where golf_trip_id=$1 order by round_number limit 1", [trip])).rows[0].id;
  await db.query("insert into golf_trip_setup(golf_trip_id,settings,basis,last_write_id) values($1,$2,'{}',$3)",
    [trip, JSON.stringify({ teesAndPins: "setters", pinSetters: [a, b] }), randomUUID()]);
  return { trip, round, o, a, b, c };
}

const setSettings = (db: PGlite, trip: string, settings: Record<string, unknown>) =>
  db.query("update golf_trip_setup set settings=$2 where golf_trip_id=$1", [trip, JSON.stringify(settings)]);

async function setMarker(db: PGlite, who: string, scope: string, round: string, hole: number, kind: string, lat: number, lng: number, shared: boolean) {
  return (await db.query<{ r: SetResult }>("select set_round_hole_marker($1,$2,$3,$4,$5,$6,$7,$8) r", [who, scope, round, hole, kind, lat, lng, shared])).rows[0].r;
}
async function changeMarker(db: PGlite, who: string, scope: string, round: string, marker: string, expected: number, lat: number, lng: number) {
  return (await db.query<{ r: ChangeResult }>("select change_round_hole_marker($1,$2,$3,$4,$5,$6,$7) r", [who, scope, round, marker, expected, lat, lng])).rows[0].r;
}
async function markersFor(db: PGlite, who: string, scope: string, round: string) {
  return (await db.query<{ r: Marker[] }>("select round_hole_markers_for($1,$2,$3) r", [who, scope, round])).rows[0].r;
}
const code = (expected: string) => (e: unknown) => (e as { code?: string }).code === expected;
const count = async (db: PGlite, where = "true", params: unknown[] = []) =>
  Number((await db.query<{ n: number }>(`select count(*)::int n from round_hole_markers where ${where}`, params)).rows[0].n);

test("a pin setter saves a shared pin; a second save of the same pin does not replace it", async () => {
  const db = await setupDatabase();
  const { round, a, b } = await tripWithSetters(db);
  const first = await setMarker(db, a, "trip", round, 2, "pin", 33.80, -116.40, true);
  assert.equal(first.status, "saved");
  assert.equal(first.marker.revision, 1);
  assert.equal(first.marker.owner_profile_id, null);
  assert.equal(first.marker.set_by_name, "alex");
  const second = await setMarker(db, b, "trip", round, 2, "pin", 33.81, -116.41, true);
  assert.equal(second.status, "already_set");
  assert.equal(second.marker.lat, 33.80);
  assert.equal(second.marker.id, first.marker.id);
  assert.equal(second.marker.set_by_name, "alex");
  assert.equal(await count(db, "golf_trip_round_id=$1 and hole=2 and kind='pin'", [round]), 1);
  await db.close();
});

test("two saves at the same time leave one row", async () => {
  const db = await setupDatabase();
  const { round, a, b } = await tripWithSetters(db);
  const results = await Promise.all([
    setMarker(db, a, "trip", round, 2, "pin", 33.80, -116.40, true),
    setMarker(db, b, "trip", round, 2, "pin", 33.81, -116.41, true),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), ["already_set", "saved"]);
  const winner = results.find((r) => r.status === "saved")!, loser = results.find((r) => r.status === "already_set")!;
  assert.equal(loser.marker.id, winner.marker.id);
  assert.equal(loser.marker.set_by_name, winner.marker.set_by_name);
  assert.equal(await count(db, "golf_trip_round_id=$1 and hole=2 and kind='pin'", [round]), 1);
  await db.close();
});

test("a member who is not a setter is refused; the organizer is allowed", async () => {
  const db = await setupDatabase();
  const { round, o, c } = await tripWithSetters(db);
  await assert.rejects(setMarker(db, c, "trip", round, 3, "tee", 33.80, -116.40, true), code("42501"));
  assert.equal(await count(db), 0);
  const saved = await setMarker(db, o, "trip", round, 3, "tee", 33.80, -116.40, true);
  assert.equal(saved.status, "saved");
  assert.equal(saved.marker.kind, "tee");
  await db.close();
});

test("a setter removed from the list is refused, their earlier markers stay", async () => {
  const db = await setupDatabase();
  const { trip, round, a, b } = await tripWithSetters(db);
  assert.equal((await setMarker(db, a, "trip", round, 4, "pin", 33.80, -116.40, true)).status, "saved");
  await setSettings(db, trip, { teesAndPins: "setters", pinSetters: [b] });
  await assert.rejects(setMarker(db, a, "trip", round, 5, "pin", 33.80, -116.40, true), code("42501"));
  assert.equal(await count(db, "golf_trip_round_id=$1 and hole=4 and kind='pin' and set_by=$2", [round, a]), 1);
  assert.equal(await count(db, "hole=5"), 0);
  await db.close();
});

test("a pin setter who is no longer on the trip is refused", async () => {
  const db = await setupDatabase();
  const { trip, round, a } = await tripWithSetters(db);
  const pin = (await setMarker(db, a, "trip", round, 4, "pin", 33.80, -116.40, true)).marker;
  await db.query("delete from golf_trip_members where golf_trip_id=$1 and profile_id=$2", [trip, a]);
  await assert.rejects(setMarker(db, a, "trip", round, 5, "pin", 33.80, -116.40, true), code("42501"));
  await assert.rejects(changeMarker(db, a, "trip", round, pin.id, 1, 33.81, -116.41), code("42501"));
  assert.equal(await count(db, "hole=5"), 0);
  await db.close();
});

test("a pin setter id saved in upper case still matches", async () => {
  const db = await setupDatabase();
  const { trip, round, a } = await tripWithSetters(db);
  await setSettings(db, trip, { teesAndPins: "setters", pinSetters: [a.toUpperCase()] });
  assert.equal((await setMarker(db, a, "trip", round, 7, "pin", 33.80, -116.40, true)).status, "saved");
  await db.close();
});

test("changing a marker needs the current revision", async () => {
  const db = await setupDatabase();
  const { round, a, b } = await tripWithSetters(db);
  const pin = (await setMarker(db, a, "trip", round, 2, "pin", 33.80, -116.40, true)).marker;
  const changed = await changeMarker(db, b, "trip", round, pin.id, 1, 33.82, -116.42);
  assert.equal(changed.status, "changed");
  assert.equal(changed.marker.revision, 2);
  assert.equal(changed.marker.lat, 33.82);
  assert.equal(changed.marker.set_by, b);
  assert.equal(changed.marker.previous.length, 1);
  assert.equal(changed.marker.previous[0].lat, 33.80);
  assert.equal(changed.marker.previous[0].lng, -116.40);
  assert.equal(changed.marker.previous[0].set_by, a);
  const stale = await changeMarker(db, a, "trip", round, pin.id, 1, 33.79, -116.39);
  assert.equal(stale.status, "stale");
  assert.equal(stale.marker.revision, 2);
  assert.equal(stale.marker.lat, 33.82);
  assert.equal(stale.marker.set_by, b);
  await db.close();
});

test("everyone-sets-their-own mode: personal markers only", async () => {
  const db = await setupDatabase();
  const { trip, round, a, c } = await tripWithSetters(db);
  await setSettings(db, trip, { teesAndPins: "own", pinSetters: [a] });
  await assert.rejects(setMarker(db, a, "trip", round, 1, "tee", 33.80, -116.40, true), code("42501"));
  const mine = await setMarker(db, a, "trip", round, 1, "tee", 33.80, -116.40, false);
  assert.equal(mine.status, "saved");
  assert.equal(mine.marker.owner_profile_id, a);
  const theirs = await setMarker(db, c, "trip", round, 1, "tee", 33.81, -116.41, false);
  assert.equal(theirs.status, "saved");
  assert.notEqual(theirs.marker.id, mine.marker.id);
  assert.equal(await count(db, "golf_trip_round_id=$1 and hole=1 and kind='tee'", [round]), 2);
  const list = await markersFor(db, a, "trip", round);
  assert.deepEqual(list.map((m) => m.id), [mine.marker.id]);
  // C changing A's own marker is refused.
  await assert.rejects(changeMarker(db, c, "trip", round, mine.marker.id, 1, 33.82, -116.42), code("42501"));
  await db.close();
});

test("pin setters mode refuses personal markers", async () => {
  const db = await setupDatabase();
  const { round, a, c } = await tripWithSetters(db);
  await assert.rejects(setMarker(db, a, "trip", round, 1, "pin", 33.80, -116.40, false), code("42501"));
  await assert.rejects(setMarker(db, c, "trip", round, 1, "pin", 33.80, -116.40, false), code("42501"));
  assert.equal(await count(db), 0);
  await db.close();
});

test("switching own -> setters: the list shows the shared marker, not a player's own", async () => {
  const db = await setupDatabase();
  const { trip, round, a, c } = await tripWithSetters(db);
  await setSettings(db, trip, { teesAndPins: "own", pinSetters: [a] });
  const mine = (await setMarker(db, c, "trip", round, 2, "pin", 33.80, -116.40, false)).marker;
  await setSettings(db, trip, { teesAndPins: "setters", pinSetters: [a] });
  const shared = (await setMarker(db, a, "trip", round, 2, "pin", 33.81, -116.41, true)).marker;
  assert.deepEqual((await markersFor(db, c, "trip", round)).map((m) => m.id), [shared.id]);
  // C's own pin stays in the table untouched.
  assert.equal(await count(db, "id=$1 and revision=1", [mine.id]), 1);
  await db.close();
});

test("switching setters -> own: the list shows the player's own marker, not the shared one; switching back shows each again", async () => {
  const db = await setupDatabase();
  const { trip, round, a, c } = await tripWithSetters(db);
  const shared = (await setMarker(db, a, "trip", round, 3, "tee", 33.80, -116.40, true)).marker;
  await setSettings(db, trip, { teesAndPins: "own", pinSetters: [a] });
  assert.deepEqual(await markersFor(db, c, "trip", round), []);
  const mine = (await setMarker(db, c, "trip", round, 3, "tee", 33.81, -116.41, false)).marker;
  assert.deepEqual((await markersFor(db, c, "trip", round)).map((m) => m.id), [mine.id]);
  await setSettings(db, trip, { teesAndPins: "setters", pinSetters: [a] });
  assert.deepEqual((await markersFor(db, c, "trip", round)).map((m) => m.id), [shared.id]);
  await setSettings(db, trip, { teesAndPins: "own", pinSetters: [a] });
  assert.deepEqual((await markersFor(db, c, "trip", round)).map((m) => m.id), [mine.id]);
  await db.close();
});

test("Play rounds: a player's own markers, never shared", async () => {
  const db = await setupDatabase();
  const h = await profile(db, "hank"), p = await profile(db, "pat"), stranger = await profile(db, "stranger");
  const round = (await db.query<{ r: string }>("select create_shared_round($1,$2,$3) r", [h, JSON.stringify({ course: "X" }), `{${p}}`])).rows[0].r;
  await db.query("select answer_shared_round_invite($1,$2,true)", [p, round]);
  const saved = await setMarker(db, p, "play", round, 1, "tee", 33.80, -116.40, false);
  assert.equal(saved.status, "saved");
  assert.equal(saved.marker.owner_profile_id, p);
  assert.equal(saved.marker.set_by_name, "pat");
  assert.equal((await setMarker(db, h, "play", round, 1, "tee", 33.81, -116.41, false)).status, "saved");
  await assert.rejects(setMarker(db, stranger, "play", round, 1, "tee", 33.80, -116.40, false), code("42501"));
  await assert.rejects(setMarker(db, p, "play", round, 2, "pin", 33.80, -116.40, true), code("42501"));
  assert.deepEqual((await markersFor(db, p, "play", round)).map((m) => m.id), [saved.marker.id]);
  assert.equal(await count(db, "shared_round_id=$1", [round]), 2);
  await db.close();
});

test("bad input", async () => {
  const db = await setupDatabase();
  const { round, a } = await tripWithSetters(db);
  await assert.rejects(setMarker(db, a, "trip", round, 0, "pin", 33.80, -116.40, true), code("22023"));
  await assert.rejects(setMarker(db, a, "trip", round, 19, "pin", 33.80, -116.40, true), code("22023"));
  await assert.rejects(setMarker(db, a, "trip", round, 1, "flag", 33.80, -116.40, true), code("22023"));
  await assert.rejects(setMarker(db, a, "league", round, 1, "pin", 33.80, -116.40, true), code("22023"));
  await assert.rejects(setMarker(db, a, "trip", randomUUID(), 1, "pin", 33.80, -116.40, true), code("P0002"));
  await assert.rejects(setMarker(db, a, "play", randomUUID(), 1, "pin", 33.80, -116.40, false), code("P0002"));
  await assert.rejects(changeMarker(db, a, "trip", round, randomUUID(), 1, 33.80, -116.40), code("P0002"));
  await assert.rejects(markersFor(db, a, "trip", randomUUID()), code("P0002"));
  assert.equal(await count(db), 0);
  await db.close();
});

test("a marker can only be changed through its own round", async () => {
  const db = await setupDatabase();
  const { trip, round, a } = await tripWithSetters(db);
  const other = (await db.query<{ id: string }>("insert into golf_trip_rounds(golf_trip_id,round_number,day_number) values($1,2,1) returning id", [trip])).rows[0].id;
  const pin = (await setMarker(db, a, "trip", round, 2, "pin", 33.80, -116.40, true)).marker;
  // Another round's id, a round that does not exist, and the Play scope all miss: the marker is not there.
  await assert.rejects(changeMarker(db, a, "trip", other, pin.id, 1, 33.81, -116.41), code("P0002"));
  await assert.rejects(changeMarker(db, a, "trip", randomUUID(), pin.id, 1, 33.81, -116.41), code("P0002"));
  await assert.rejects(changeMarker(db, a, "play", round, pin.id, 1, 33.81, -116.41), code("P0002"));
  await assert.rejects(changeMarker(db, a, "league", round, pin.id, 1, 33.81, -116.41), code("22023"));
  const [row] = (await markersFor(db, a, "trip", round)).filter((m) => m.id === pin.id);
  assert.equal(row.revision, 1);
  assert.equal(row.lat, 33.80);
  assert.equal((await changeMarker(db, a, "trip", round, pin.id, 1, 33.81, -116.41)).status, "changed");
  await db.close();
});

test("safe to run twice", async () => {
  const db = await setupDatabase();
  const { round, a } = await tripWithSetters(db);
  const saved = await setMarker(db, a, "trip", round, 6, "pin", 33.80, -116.40, true);
  await db.exec(sqlFile("round_hole_markers.sql"));
  assert.equal(await count(db), 1);
  assert.deepEqual((await markersFor(db, a, "trip", round)).map((m) => m.id), [saved.marker.id]);
  assert.equal((await setMarker(db, a, "trip", round, 6, "pin", 33.81, -116.41, true)).status, "already_set");
  await db.close();
});
