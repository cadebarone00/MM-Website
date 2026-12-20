import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { database, profile, sqlFile } from "./testDatabase.ts";
import { golfTripPayloadFromBody, type CreateGolfTripPayload } from "./golfTripCreate.ts";

// REAL database tests (PGlite = Postgres in-process) for supabase/round_hole_shots.sql: each golfer's own dropped
// GPS shots, one row per hole of a round. Every row is personal; a save replaces that player's row for that hole.

type ShotRow = { hole: number; shots: Record<string, unknown>; updated_at: string };

// Same chain as roundHoleMarkersDatabase.test.ts (trip membership, golf_trip_runs_rounds, shared rounds).
const FILES = ["golf_trips.sql", "golf_trip_co_organizers.sql", "golf_trip_setup.sql", "golf_trip_invitations.sql", "golf_trip_flights.sql",
  "golf_trip_scoring.sql", "golf_trip_scoring_fix_groups.sql", "golf_trip_scoring_realtime.sql", "golf_trip_scoring_offline.sql",
  "golf_trip_scoring_submission.sql", "player_rounds.sql", "golf_trip_scoring_corrections.sql", "golf_trip_start_round.sql",
  "golf_trip_round_moments.sql", "shared_rounds.sql", "round_hole_shots.sql"];

async function setupDatabase() {
  const db = await database();
  for (const file of FILES) await db.exec(sqlFile(file));
  return db;
}

/** Host H with joined player P, invited-only player I, and a stranger S, on one Play round. */
async function playRound(db: PGlite) {
  const h = await profile(db, "hank"), p = await profile(db, "pat"), i = await profile(db, "ivy"), s = await profile(db, "stranger");
  const round = (await db.query<{ r: string }>("select create_shared_round($1,$2,$3) r", [h, JSON.stringify({ course: "X" }), `{${p},${i}}`])).rows[0].r;
  await db.query("select answer_shared_round_invite($1,$2,true)", [p, round]);
  return { round, h, p, i, s };
}

/** Organizer O, accepted member A, pending (not yet accepted) member N, stranger S, one trip round R. */
async function tripRound(db: PGlite) {
  const o = await profile(db, "olivia"), a = await profile(db, "alex"), n = await profile(db, "nina"), s = await profile(db, "sam");
  const input = golfTripPayloadFromBody({ requestId: randomUUID(), tripName: "Trip", destination: "NC", startDate: "2027-04-22", endDate: "2027-04-26", playerCount: "8", yourName: "Olivia", yourEmail: "olivia@example.com", golfDays: "1", day1Date: "2027-04-23", day1Rounds: "1", round1Course: "", includesTournament: "no", knowsLodging: "no", knowsFlights: "yes", knowsTransportation: "no" }) as { ok: true; payload: CreateGolfTripPayload };
  const trip = (await db.query<{ r: { tripId: string } }>("select create_golf_trip($1,$2) r", [o, JSON.stringify(input.payload)])).rows[0].r.tripId;
  await db.query("insert into golf_trip_members(golf_trip_id,profile_id,display_name,role,invitation_status) values($1,$2,'Alex','member','accepted')", [trip, a]);
  await db.query("insert into golf_trip_members(golf_trip_id,profile_id,display_name,role,invitation_status) values($1,$2,'Nina','member','pending')", [trip, n]);
  const round = (await db.query<{ id: string }>("select id from golf_trip_rounds where golf_trip_id=$1 order by round_number limit 1", [trip])).rows[0].id;
  return { trip, round, o, a, n, s };
}

async function save(db: PGlite, who: string | null, scope: string, round: string, hole: number, shots: unknown) {
  return (await db.query<{ r: { status: string } }>("select save_round_hole_shots($1,$2,$3,$4,$5) r", [who, scope, round, hole, JSON.stringify(shots)])).rows[0].r;
}
async function shotsFor(db: PGlite, who: string | null, scope: string, round: string) {
  return (await db.query<ShotRow>("select * from round_hole_shots_for($1,$2,$3)", [who, scope, round])).rows;
}
const code = (expected: string) => (e: unknown) => (e as { code?: string }).code === expected;
const count = async (db: PGlite, where = "true", params: unknown[] = []) =>
  Number((await db.query<{ n: number }>(`select count(*)::int n from round_hole_shots where ${where}`, params)).rows[0].n);

const twoShots = { shots: [{ lat: 33.8, lng: -116.4, club: "D" }, { lat: 33.81, lng: -116.41, club: "7i" }] };

test("save then read returns the hole", async () => {
  const db = await setupDatabase();
  const { round, p } = await playRound(db);
  assert.deepEqual(await save(db, p, "play", round, 3, twoShots), { status: "saved" });
  const rows = await shotsFor(db, p, "play", round);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].hole, 3);
  assert.deepEqual(rows[0].shots, twoShots);
  assert.ok(rows[0].updated_at);
  await db.close();
});

test("saving the same hole twice keeps one row with the newer shots", async () => {
  const db = await setupDatabase();
  const { round, p } = await playRound(db);
  await save(db, p, "play", round, 3, twoShots);
  const before = (await db.query<{ t: string }>("select updated_at::text t from round_hole_shots")).rows[0].t;
  const newer = { shots: [{ lat: 33.9, lng: -116.5, club: "3w" }] };
  assert.deepEqual(await save(db, p, "play", round, 3, newer), { status: "saved" });
  assert.equal(await count(db), 1);
  const rows = await shotsFor(db, p, "play", round);
  assert.deepEqual(rows.map((r) => r.shots), [newer]);
  const after = (await db.query<{ t: string }>("select updated_at::text t from round_hole_shots")).rows[0].t;
  assert.ok(after >= before);
  await db.close();
});

test("another player in the same round reads nothing of mine; rows come back by hole", async () => {
  const db = await setupDatabase();
  const { round, h, p } = await playRound(db);
  await save(db, p, "play", round, 5, twoShots);
  await save(db, p, "play", round, 2, twoShots);
  assert.deepEqual(await shotsFor(db, h, "play", round), []);
  await save(db, h, "play", round, 5, { shots: [] });
  assert.deepEqual((await shotsFor(db, p, "play", round)).map((r) => r.hole), [2, 5]);
  assert.deepEqual((await shotsFor(db, h, "play", round)).map((r) => r.hole), [5]);
  assert.equal(await count(db), 3);
  await db.close();
});

test("a non-member of a Play round gets 42501 (invited but not joined too, and no profile)", async () => {
  const db = await setupDatabase();
  const { round, i, s } = await playRound(db);
  await assert.rejects(save(db, s, "play", round, 1, twoShots), code("42501"));
  await assert.rejects(save(db, i, "play", round, 1, twoShots), code("42501"));
  await assert.rejects(save(db, null, "play", round, 1, twoShots), code("42501"));
  await assert.rejects(shotsFor(db, s, "play", round), code("42501"));
  await assert.rejects(shotsFor(db, null, "play", round), code("42501"));
  assert.equal(await count(db), 0);
  await db.close();
});

test("unknown round is P0002", async () => {
  const db = await setupDatabase();
  const { p } = await playRound(db);
  await assert.rejects(save(db, p, "play", randomUUID(), 1, twoShots), code("P0002"));
  await assert.rejects(save(db, p, "trip", randomUUID(), 1, twoShots), code("P0002"));
  await assert.rejects(shotsFor(db, p, "play", randomUUID()), code("P0002"));
  await assert.rejects(shotsFor(db, p, "trip", randomUUID()), code("P0002"));
  await db.close();
});

test("bad input is 22023: hole 0 or 19, not an object, bad scope", async () => {
  const db = await setupDatabase();
  const { round, p } = await playRound(db);
  await assert.rejects(save(db, p, "play", round, 0, twoShots), code("22023"));
  await assert.rejects(save(db, p, "play", round, 19, twoShots), code("22023"));
  await assert.rejects(save(db, p, "play", round, 1, [1, 2]), code("22023"));
  await assert.rejects(save(db, p, "play", round, 1, "text"), code("22023"));
  await assert.rejects(save(db, p, "play", round, 1, null), code("22023"));
  await assert.rejects(save(db, p, "league", round, 1, twoShots), code("22023"));
  await assert.rejects(shotsFor(db, p, "league", round), code("22023"));
  assert.equal(await count(db), 0);
  await db.close();
});

test("a 20 kB payload is 22023", async () => {
  const db = await setupDatabase();
  const { round, p } = await playRound(db);
  // Random hex does not compress, so the stored size really is over 16384 bytes.
  const big = { shots: Array.from({ length: 160 }, () => ({ note: randomUUID() + randomUUID() + randomUUID() + randomUUID() })) };
  const size = (await db.query<{ n: number }>("select pg_column_size($1::jsonb)::int n", [JSON.stringify(big)])).rows[0].n;
  assert.ok(size > 16384, `payload is only ${size} bytes`);
  await assert.rejects(save(db, p, "play", round, 1, big), code("22023"));
  assert.equal(await count(db), 0);
  await db.close();
});

test("trip rounds: an accepted member and the organizer save; a pending member and strangers are refused", async () => {
  const db = await setupDatabase();
  const { round, o, a, n, s } = await tripRound(db);
  assert.deepEqual(await save(db, a, "trip", round, 1, twoShots), { status: "saved" });
  assert.deepEqual(await save(db, o, "trip", round, 1, { shots: [] }), { status: "saved" });
  await assert.rejects(save(db, n, "trip", round, 1, twoShots), code("42501"));
  await assert.rejects(save(db, s, "trip", round, 1, twoShots), code("42501"));
  await assert.rejects(shotsFor(db, s, "trip", round), code("42501"));
  assert.deepEqual((await shotsFor(db, a, "trip", round)).map((r) => r.shots), [twoShots]);
  // The same round id under the other scope is a different round (and unknown there).
  await assert.rejects(save(db, a, "play", round, 1, twoShots), code("P0002"));
  assert.equal(await count(db), 2);
  await db.close();
});

test("safe to run twice", async () => {
  const db = await setupDatabase();
  const { round, p } = await playRound(db);
  await save(db, p, "play", round, 4, twoShots);
  await db.exec(sqlFile("round_hole_shots.sql"));
  assert.equal(await count(db), 1);
  assert.deepEqual((await shotsFor(db, p, "play", round)).map((r) => r.hole), [4]);
  await db.close();
});
