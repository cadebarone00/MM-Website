import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sqlFile } from "./testDatabase.ts";
import { call, ops, refused, scoringDatabase, tripWithPlayers } from "./tripScoringDatabase.test.ts";

// REAL database tests for supabase/golf_trip_round_restart.sql (Round Moments Step 5b, approved 2026-12-17).
const FILES = ["golf_trip_start_round.sql", "golf_trip_round_moments.sql", "golf_trip_round_delays.sql", "golf_trip_round_restart.sql"];
const ring = (ids: string[]) => ({ players: ids.map((id, i) => ({ profileId: id, attesterProfileId: ids[(i + 1) % ids.length], side: null })) });
const op = (hole: number, strokes: number) => ({ opId: randomUUID(), baseVersion: 0, supersedes: [], clientUpdatedAt: new Date().toISOString(),
  entry: { hole, strokes, putts: 2, fairway: "center", green: "center", penaltyFairway: false, penaltyGreen: false } });

async function liveRound() {
  const db = await scoringDatabase(FILES);
  await db.exec(sqlFile("golf_trip_round_restart.sql")); // safe to run twice
  const people = await tripWithPlayers(db);
  const group = (await call<{ groups: { id: string }[] }>(db, "save_trip_scoring_groups", people.jake, people.trip, 1, [ring([people.jake, people.mike])])).groups[0].id;
  await call(db, "turn_on_trip_round", people.cade, people.trip, 1);
  await call(db, "start_trip_group", people.jake, people.trip, group);
  await ops(db, people.jake, group, people.jake, [op(1, 4), op(2, 5)]);
  return { db, group, ...people };
}

test("Restart: organizer only; scores, groups and the turn-on are cleared, the round itself stays", async () => {
  const { db, trip, cade, jake } = await liveRound();
  await call(db, "start_trip_round_delay", cade, trip, 1, "rain", null);
  await refused(call(db, "restart_trip_round", jake, trip, 1), /Only the organizer/);
  const done = await call<{ groupsCleared: number }>(db, "restart_trip_round", cade, trip, 1);
  assert.equal(done.groupsCleared, 1);
  const count = async (sql: string) => Number((await db.query<{ n: string }>(sql, [trip])).rows[0].n);
  assert.equal(await count("select count(*) n from hole_score_entries e join scoring_groups g on g.id = e.group_id where g.golf_trip_id = $1"), 0);
  assert.equal(await count("select count(*) n from scoring_groups where golf_trip_id = $1"), 0);
  assert.equal(await count("select count(*) n from golf_trip_rounds where golf_trip_id = $1 and turned_on_at is null"), 1);
  assert.equal(await count("select count(*) n from golf_trip_round_delays where golf_trip_id = $1 and ended_at is null"), 0, "the delay ended");
  // It can be turned on and started again.
  await call(db, "turn_on_trip_round", cade, trip, 1);
  await db.close();
});

test("End early: every card still out closes as it stands; organizer only; round must be on", async () => {
  const { db, trip, cade, jake, group } = await liveRound();
  await refused(call(db, "end_trip_round_early", jake, trip, 1), /Only the organizer/);
  const done = await call<{ cardsClosed: number }>(db, "end_trip_round_early", cade, trip, 1);
  assert.equal(done.cardsClosed, 2);
  const open = (await db.query<{ n: string }>("select count(*) n from scoring_group_players where group_id = $1 and submitted_at is null", [group])).rows[0].n;
  assert.equal(Number(open), 0);
  // Closed like a normal submit: Jake's card (2 holes) has its submission; Mike (no scores) just closes.
  const subs = (await db.query<{ golfer_profile_id: string; revision: number }>("select golfer_profile_id, revision from scorecard_submissions where group_id = $1", [group])).rows;
  assert.deepEqual(subs.map((r) => [r.golfer_profile_id, r.revision]), [[jake, 1]]);
  const history = (await db.query<{ n: string }>("select count(*) n from player_rounds where profile_id = $1", [jake])).rows[0].n;
  console.log(`profile rounds published for a 2-hole card: ${history}`);
  assert.equal((await call<{ cardsClosed: number }>(db, "end_trip_round_early", cade, trip, 1)).cardsClosed, 0, "a second tap changes nothing");
  await call(db, "restart_trip_round", cade, trip, 1);
  await refused(call(db, "end_trip_round_early", cade, trip, 1), /hasn't been turned on/);
  await db.close();
});
