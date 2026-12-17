import { test } from "node:test";
import assert from "node:assert/strict";
import { sqlFile } from "./testDatabase.ts";
import { call, refused, scoringDatabase, tripWithPlayers } from "./tripScoringDatabase.test.ts";

// REAL database tests for supabase/golf_trip_withdrawals.sql (Round Moments Step 5c, approved 2026-12-17).
const FILES = ["golf_trip_start_round.sql", "golf_trip_round_moments.sql", "golf_trip_withdrawals.sql"];
type Wd = { profileId: string; memberId: string; round: number; match: string | null; removed: boolean };

test("WD: organizer only; Forfeit / Nullify; undo; the organizer can't be withdrawn", async () => {
  const db = await scoringDatabase(FILES);
  await db.exec(sqlFile("golf_trip_withdrawals.sql")); // safe to run twice
  const { trip, cade, jake, mike, stranger } = await tripWithPlayers(db);
  await refused(call(db, "withdraw_golf_trip_player", jake, trip, mike, 2, "forfeit", false), /Only the organizer/);
  await refused(call(db, "withdraw_golf_trip_player", cade, trip, cade, 2, null, false), /organizer can't be withdrawn/);
  await refused(call(db, "withdraw_golf_trip_player", cade, trip, stranger, 2, null, false), /isn't on this trip/);
  await refused(call(db, "withdraw_golf_trip_player", cade, trip, mike, 2, "quit", false), /Forfeit or Nullify/);

  const wd = await call<Wd>(db, "withdraw_golf_trip_player", cade, trip, mike, 2, "forfeit", false);
  assert.deepEqual([wd.round, wd.match, wd.removed], [2, "forfeit", false]);
  const changed = await call<Wd>(db, "withdraw_golf_trip_player", cade, trip, mike, 2, "nullify", false);
  assert.equal(changed.match, "nullify", "the organizer can change the match choice");
  assert.equal(await call(db, "undo_golf_trip_withdrawal", cade, trip, mike), true);
  assert.equal(await call(db, "undo_golf_trip_withdrawal", cade, trip, mike), false, "nothing to undo");
  await db.close();
});

test("WD + remove: the row keeps its place but loses the account; undo is refused", async () => {
  const db = await scoringDatabase(FILES);
  const { trip, cade, jake } = await tripWithPlayers(db);
  const order = async () => (await db.query<{ id: string; profile_id: string | null }>("select id, profile_id from golf_trip_members where golf_trip_id = $1 order by created_at, id", [trip])).rows;
  const before = await order();
  const wd = await call<Wd>(db, "withdraw_golf_trip_player", cade, trip, jake, 1, null, true);
  assert.equal(wd.removed, true);
  const after = await order();
  assert.deepEqual(after.map((r) => r.id), before.map((r) => r.id), "every row keeps its place");
  assert.equal(after.find((r) => r.id === wd.memberId)?.profile_id, null, "no account: no access");
  const kept = (await db.query<{ profile_id: string; display_name: string }>("select profile_id, display_name from golf_trip_withdrawals where golf_trip_id = $1", [trip])).rows[0];
  assert.deepEqual(kept, { profile_id: jake, display_name: "Jake" });
  await refused(call(db, "undo_golf_trip_withdrawal", cade, trip, jake), /Invite them again/);
  await db.close();
});
