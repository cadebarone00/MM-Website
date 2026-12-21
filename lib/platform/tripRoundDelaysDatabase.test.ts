import { test } from "node:test";
import assert from "node:assert/strict";
import { sqlFile } from "./testDatabase.ts";
import { call, refused, scoringDatabase, tripWithPlayers } from "./tripScoringDatabase.test.ts";

// REAL database tests for supabase/golf_trip_round_delays.sql (Round Moments Step 5a, approved 2026-12-17).
type Delay = { roundNumber: number; kind: string; reason: string | null; since: string; id: string };

test("Delays: organizer only, round must be on, one at a time, resume ends it", async () => {
  const db = await scoringDatabase(["golf_trip_start_round.sql", "golf_trip_round_moments.sql", "golf_trip_round_delays.sql"]);
  await db.exec(sqlFile("golf_trip_round_delays.sql")); // safe to run twice
  const { trip, cade, jake } = await tripWithPlayers(db);

  await refused(call(db, "start_trip_round_delay", jake, trip, 1, "rain", null), /Only the organizer/);
  await refused(call(db, "start_trip_round_delay", cade, trip, 1, "rain", null), /Turn the round on first/);
  await call(db, "turn_on_trip_round", cade, trip, 1);
  await refused(call(db, "start_trip_round_delay", cade, trip, 1, "hail", null), /rain, frost or other/);
  await refused(call(db, "start_trip_round_delay", cade, trip, 1, "other", "  "), /Type the reason/);

  const rain = await call<Delay>(db, "start_trip_round_delay", cade, trip, 1, "rain", "ignored");
  assert.equal(rain.kind, "rain");
  assert.equal(rain.reason, null, "only Other keeps a reason");
  const again = await call<Delay>(db, "start_trip_round_delay", cade, trip, 1, "frost", null);
  assert.equal(again.id, rain.id, "one delay at a time: the open one comes back");

  await refused(call(db, "end_trip_round_delay", jake, trip, 1), /Only the organizer/);
  const resumed = await call<{ id: string | null; resumedAt: string | null }>(db, "end_trip_round_delay", cade, trip, 1);
  assert.equal(resumed.id, rain.id);
  assert.ok(resumed.resumedAt);
  assert.equal((await call<{ id: string | null }>(db, "end_trip_round_delay", cade, trip, 1)).id, null, "nothing on: nothing changes");

  const other = await call<Delay>(db, "start_trip_round_delay", cade, trip, 1, "other", "Course backed up");
  assert.notEqual(other.id, rain.id);
  assert.equal(other.reason, "Course backed up");
  await db.close();
});

test("Delays before the start (owner 2026-12-21): golf_trip_round_delays_before_start.sql lets the organizer delay a round not yet on", async () => {
  const db = await scoringDatabase(["golf_trip_start_round.sql", "golf_trip_round_moments.sql", "golf_trip_round_delays.sql", "golf_trip_round_delays_before_start.sql"]);
  await db.exec(sqlFile("golf_trip_round_delays_before_start.sql")); // safe to run twice
  const { trip, cade, jake } = await tripWithPlayers(db);
  await refused(call(db, "start_trip_round_delay", jake, trip, 1, "frost", null), /Only the organizer/);
  const frost = await call<Delay>(db, "start_trip_round_delay", cade, trip, 1, "frost", null);
  assert.equal(frost.kind, "frost");
  const resumed = await call<{ id: string | null }>(db, "end_trip_round_delay", cade, trip, 1);
  assert.equal(resumed.id, frost.id);
});
