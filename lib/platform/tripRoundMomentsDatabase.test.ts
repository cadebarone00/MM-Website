import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { sqlFile } from "./testDatabase.ts";
import { call, ops, refused, scoringDatabase, tripWithPlayers } from "./tripScoringDatabase.test.ts";

// REAL database tests for supabase/golf_trip_round_moments.sql (Round Moments Step 2, approved 2026-12-17):
// the organizer turns a round on, each player presses Start, a group counts as started at all but one.

const FILES = ["golf_trip_start_round.sql", "golf_trip_round_moments.sql"];
type Start = { groupId: string; startedAt: string | null; startedBy: string | null; myStartedAt: string | null };
const ring = (ids: string[]) => ({ players: ids.map((id, i) => ({ profileId: id, attesterProfileId: ids[(i + 1) % ids.length], side: null })) });
const groups = (db: PGlite, who: string, trip: string, round: number, list: unknown) =>
  call<{ groups: { id: string }[] }>(db, "save_trip_scoring_groups", who, trip, round, list);
const op = (hole: number, strokes: number) => ({ opId: randomUUID(), baseVersion: 0, supersedes: [], clientUpdatedAt: new Date().toISOString(),
  entry: { hole, strokes, putts: 2, fairway: "center", green: "center", penaltyFairway: false, penaltyGreen: false } });

async function setup() {
  const db = await scoringDatabase(FILES);
  await db.exec(sqlFile("golf_trip_round_moments.sql")); // safe to run twice
  const people = await tripWithPlayers(db);
  await db.query("insert into golf_trip_rounds (golf_trip_id, round_number, day_number, play_date) values ($1, 2, 1, '2027-04-23')", [people.trip]);
  return { db, ...people };
}

test("Round moments: nobody starts until the organizer turns the round on; rounds go in order", async () => {
  const { db, trip, cade, jake, mike } = await setup();
  const g1 = (await groups(db, jake, trip, 1, [ring([jake, mike])])).groups[0].id;
  await refused(call(db, "start_trip_group", jake, trip, g1), /Waiting for the organizer/);
  await refused(call(db, "turn_on_trip_round", jake, trip, 1), /Only the organizer/);
  await refused(call(db, "turn_on_trip_round", cade, trip, 2), /Round 1 hasn't been started yet/);

  const on = await call<{ roundNumber: number; turnedOnAt: string; turnedOnBy: string }>(db, "turn_on_trip_round", cade, trip, 1);
  assert.equal(on.turnedOnBy, cade);
  assert.deepEqual(await call(db, "turn_on_trip_round", cade, trip, 1), on, "a second tap changes nothing");
  assert.equal((await call<{ roundNumber: number }>(db, "turn_on_trip_round", cade, trip, 2)).roundNumber, 2, "round 2 after round 1");
  await db.close();
});

test("Round moments: each player presses Start; the group counts as started at all but one; scores right after my Start", async () => {
  const { db, trip, cade, jake, mike } = await setup();
  const g = (await groups(db, cade, trip, 1, [ring([cade, jake, mike])])).groups[0].id;
  await call(db, "turn_on_trip_round", cade, trip, 1);

  const first = await call<Start>(db, "start_trip_group", jake, trip, g);
  assert.ok(first.myStartedAt);
  assert.equal(first.startedAt, null, "1 of 3 pressed: not started yet");
  assert.equal((await ops(db, jake, g, jake, [op(1, 4)])).results[0].status, "applied", "Jake scores right after his Start");
  await refused(ops(db, mike, g, mike, [op(1, 4)]), /Start the round first/);

  const second = await call<Start>(db, "start_trip_group", mike, trip, g);
  assert.ok(second.startedAt, "2 of 3 pressed: the group counts as started");
  assert.equal(second.startedBy, mike);
  assert.equal((await ops(db, cade, g, cade, [op(1, 5)])).results[0].status, "applied", "a started group takes everyone's scores");
  const again = await call<Start>(db, "start_trip_group", jake, trip, g);
  assert.equal(again.myStartedAt, first.myStartedAt, "a second tap changes nothing");
  await db.close();
});

test("Round moments: one press starts a twosome; the organizer's own Start turns the round on", async () => {
  const { db, trip, cade, jake } = await setup();
  const g = (await groups(db, cade, trip, 1, [ring([cade, jake])])).groups[0].id;
  const start = await call<Start>(db, "start_trip_group", cade, trip, g);
  assert.ok(start.startedAt, "1 of 2 starts a twosome");
  const round = (await db.query<{ turned_on_at: string | null }>("select turned_on_at from golf_trip_rounds where golf_trip_id = $1 and round_number = 1", [trip])).rows[0];
  assert.ok(round.turned_on_at);
  await db.close();
});

test("Round moments: Submit Round 1 before starting Round 2", async () => {
  const { db, trip, cade, jake, mike } = await setup();
  const r1 = (await groups(db, cade, trip, 1, [ring([jake, mike])])).groups[0].id;
  const r2 = (await groups(db, cade, trip, 2, [ring([jake, mike])])).groups[0].id;
  await call(db, "turn_on_trip_round", cade, trip, 1);
  await call(db, "turn_on_trip_round", cade, trip, 2);
  await call(db, "start_trip_group", jake, trip, r1);
  await refused(call(db, "start_trip_group", jake, trip, r2), /Submit Round 1 first/);
  assert.ok((await call<Start>(db, "start_trip_group", mike, trip, r2)).myStartedAt, "Mike never started Round 1, so Round 2 is fine");
  await db.query("update scoring_group_players set submitted_at = now() where group_id = $1 and profile_id = $2", [r1, jake]);
  assert.ok((await call<Start>(db, "start_trip_group", jake, trip, r2)).myStartedAt);
  await db.close();
});

test("Round moments: old app buttons still work (organizer outside the group, start everyone); started rounds backfill", async () => {
  const { db, trip, cade, jake, mike, stranger } = await setup();
  const g = (await groups(db, jake, trip, 1, [ring([jake, mike])])).groups[0].id;
  await refused(call(db, "start_trip_group", stranger, trip, g), /Only a player in this group or the organizer/);
  const old = await call<Start>(db, "start_trip_group", cade, trip, g);
  assert.equal(old.startedAt, null, "the organizer outside the group turns the round on, doesn't start the group");
  assert.equal(await call(db, "start_trip_round_all", cade, trip, 1), 0, "already on");
  assert.equal(await call(db, "start_trip_round_all", cade, trip, 2), 1);
  await refused(call(db, "start_trip_round_all", jake, trip, 2), /Only the organizer/);

  // A group started the old way (before this file) counts as turned on + everyone pressed after running it again.
  const fresh = await scoringDatabase(["golf_trip_start_round.sql"]);
  const p = await tripWithPlayers(fresh);
  const fg = (await groups(fresh, p.jake, p.trip, 1, [ring([p.jake, p.mike])])).groups[0].id;
  await call(fresh, "start_trip_group", p.jake, p.trip, fg);
  await fresh.exec(sqlFile("golf_trip_round_moments.sql"));
  const players = (await fresh.query<{ started_at: string | null }>("select started_at from scoring_group_players where group_id = $1", [fg])).rows;
  assert.ok(players.every((row) => row.started_at));
  const round = (await fresh.query<{ turned_on_at: string | null }>("select turned_on_at from golf_trip_rounds where golf_trip_id = $1 and round_number = 1", [p.trip])).rows[0];
  assert.ok(round.turned_on_at);
  await fresh.close();
  await db.close();
});
