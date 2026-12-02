import { test } from "node:test";
import assert from "node:assert/strict";
import type { PGlite } from "@electric-sql/pglite";
import { database, profile, sqlFile } from "./testDatabase.ts";

// REAL database tests (PGlite) for supabase/leave_tourney.sql + leave_league.sql: a player leaves a Tourney or League. It drops off
// their list and they can't open it; everyone else sees the same leaderboard; submitted rounds stay on their profile;
// joining again with the code brings it back (old scores, old handicap); the organizer can't leave.

const CHAIN = ["golf_trips.sql", "golf_trip_invitations.sql", "golf_trip_flights.sql", "golf_trip_scoring.sql", "golf_trip_scoring_fix_groups.sql",
  "golf_trip_scoring_realtime.sql", "golf_trip_scoring_offline.sql", "golf_trip_scoring_submission.sql", "player_rounds.sql", "golf_trip_scoring_corrections.sql",
  "golf_trip_momentum.sql", "golf_trip_round_pars.sql", "tournament_codes.sql", "leagues.sql", "rounds_everywhere.sql"];
const PARS = Array(18).fill(4);
const COURSE = { ref: "c-1", name: "Test GC", place: "Dallas, TX", par: PARS };
const TEE = { name: "Blue", rating: 72, slope: 113 };

async function call<T = unknown>(db: PGlite, fn: string, ...args: unknown[]): Promise<T> {
  const params = args.map((_, i) => `$${i + 1}`).join(", ");
  const value = (a: unknown) => typeof a === "object" && a !== null ? JSON.stringify(a) : a;
  return (await db.query<{ r: T }>(`select ${fn}(${params}) as r`, args.map(value))).rows[0].r;
}
const profileRounds = async (db: PGlite, who: string) => (await db.query("select 1 from player_rounds where profile_id = $1", [who])).rows.length;
const ids = (list: { id: string }[]) => list.map((x) => x.id);

async function setup() {
  const db = await database();
  for (const file of CHAIN) await db.exec(sqlFile(file));
  for (const file of ["leave_tourney.sql", "leave_league.sql"]) await db.exec(sqlFile(file));
  for (const file of ["leave_tourney.sql", "leave_league.sql"]) await db.exec(sqlFile(file)); // safe to run twice
  return { db, host: await profile(db, "host"), amy: await profile(db, "amy"), ben: await profile(db, "ben") };
}

test("league: leave hides it from me only, keeps my round and scores, and joining again brings it back", async () => {
  const { db, host, amy, ben } = await setup();
  const made = await call<{ id: string; code: string }>(db, "create_league", host, "Thursday", { ...COURSE, tee: TEE }, "2026-11-12", "Gross", true, 5);
  await call(db, "join_league", amy, made.code, 12);
  await call(db, "join_league", ben, made.code, 8);
  await call(db, "set_league_groups", host, made.id, [{ time: "08:00", hole: 1, scorer: host, players: [host, amy, ben] }]);
  for (const p of [host, amy, ben]) for (let hole = 1; hole <= 18; hole++) await call(db, "set_league_strokes", host, made.id, p, hole, 4);
  await call(db, "submit_league_group", host, made.id, 1);
  assert.equal(await profileRounds(db, amy), 1);
  const before = await call(db, "get_league", ben, made.id);

  // The organizer can't leave; someone not in it can't either.
  await assert.rejects(call(db, "leave_league", host, made.id), /organizer can't leave/);
  const stranger = await profile(db, "stranger");
  await assert.rejects(call(db, "leave_league", stranger, made.id), /not in this league/);

  await call(db, "leave_league", amy, made.id);
  await assert.rejects(call(db, "leave_league", amy, made.id), /not in this league/, "leaving twice");
  assert.deepEqual(ids(await call(db, "list_my_leagues", amy)), [], "off my list");
  assert.equal(await call(db, "get_league", amy, made.id), null, "I can't open it");
  assert.equal((await call<{ member: boolean }>(db, "find_league", amy, made.code)).member, false, "the code shows Join again");
  assert.deepEqual(await call(db, "get_league", ben, made.id), before, "nothing changes for everyone else");
  assert.equal(await profileRounds(db, amy), 1, "my round stays on my profile");

  // Join again (with a different handicap): back on my list, same scores, old handicap kept.
  await call(db, "join_league", amy, made.code, 20);
  assert.deepEqual(ids(await call(db, "list_my_leagues", amy)), [made.id]);
  assert.deepEqual(await call(db, "get_league", ben, made.id), before);
  db.close();
});

test("tourney: leave hides it from me only, keeps my round and scores, and joining again brings it back", async () => {
  const { db, host, amy, ben } = await setup();
  const t = await call<{ id: string; code: string }>(db, "create_code_tournament", host, "Club Champ", "Gross", true, null, [{ setup: { course: COURSE, tee: TEE }, date: "2026-11-01" }]);
  await call(db, "join_code_tournament", amy, t.code, 10);
  await call(db, "join_code_tournament", ben, t.code, 6);
  for (let hole = 1; hole <= 18; hole++) await call(db, "set_code_tournament_strokes", amy, t.id, 1, hole, 4);
  await call(db, "submit_code_tournament_card", amy, t.id, 1);
  assert.equal(await profileRounds(db, amy), 1);
  const before = await call(db, "get_code_tournament", ben, t.id);

  await assert.rejects(call(db, "leave_code_tournament", host, t.id), /organizer can't leave/);
  await call(db, "leave_code_tournament", amy, t.id);
  assert.deepEqual(ids(await call(db, "list_my_code_tournaments", amy)), [], "off my list");
  assert.equal(await call(db, "get_code_tournament", amy, t.id), null, "I can't open it");
  assert.deepEqual(await call(db, "get_code_tournament", ben, t.id), before, "nothing changes for everyone else");
  assert.equal(await profileRounds(db, amy), 1, "my round stays on my profile");

  await call(db, "join_code_tournament", amy, t.code, 25);
  assert.deepEqual(ids(await call(db, "list_my_code_tournaments", amy)), [t.id]);
  assert.deepEqual(await call(db, "get_code_tournament", ben, t.id), before, "old scores and old handicap");
  db.close();
});

test("tourney with the field lock: leave and rejoin work after scoring starts", async () => {
  const db = await database();
  await db.exec("alter table storage.buckets add column file_size_limit bigint, add column allowed_mime_types text[]");
  for (const file of ["tournament_codes.sql", "tournament_tee_sheets.sql", "tournament_cuts.sql", "tournament_public.sql", "tournament_documents.sql", "tournament_attests.sql",
    "tournament_score_locks.sql", "tournament_atomic_submission.sql", "tournament_atomic_attestation.sql", "tournament_field_lock.sql", "tournament_attestation_setting.sql",
    "leave_tourney.sql"]) await db.exec(sqlFile(file));
  const host = await profile(db, "host"), amy = await profile(db, "amy"), late = await profile(db, "late");
  const t = await call<{ id: string; code: string }>(db, "create_code_tournament", host, "Event", "Gross", true, 0, [{ setup: { course: COURSE, tee: null }, date: "2026-11-30" }]);
  await call(db, "join_code_tournament", amy, t.code, 3);
  await call(db, "set_code_tournament_strokes", amy, t.id, 1, 1, 4); // scoring has started
  await call(db, "leave_code_tournament", amy, t.id);
  assert.equal(await call(db, "get_code_tournament", amy, t.id), null);
  await assert.rejects(call(db, "join_code_tournament", late, t.code, 0), /cannot join/, "new players still can't join after scoring starts");
  await call(db, "join_code_tournament", amy, t.code, 9); // a different handicap is ignored on rejoin
  const handicap = (await db.query<{ handicap: string; left_at: string | null }>("select handicap, left_at from code_tournament_players where tournament_id = $1 and profile_id = $2", [t.id, amy])).rows[0];
  assert.deepEqual([Number(handicap.handicap), handicap.left_at], [3, null]);
  assert.ok(await call(db, "get_code_tournament", amy, t.id));
  db.close();
});
