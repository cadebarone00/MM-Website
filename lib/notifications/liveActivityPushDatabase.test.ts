import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { database, profile, sqlFile } from "../platform/testDatabase.ts";

// REAL database test (PGlite) for supabase/live_activity_push.sql (Live Activity S4): the token table's rules and the
// closed-account cleanup. Safe to run twice.
async function setup() {
  const db = await database();
  for (const file of ["golf_trips.sql", "push_devices.sql", "live_activity_push.sql", "live_activity_push.sql"]) await db.exec(sqlFile(file));
  const cade = await profile(db, "cade");
  const trip = randomUUID();
  await db.query("insert into golf_trips(id, name, destination, start_date, end_date, created_by, client_request_id) values ($1, 'Pinehurst', 'Pinehurst, NC', '2027-04-22', '2027-04-26', $2, $3)", [trip, cade, randomUUID()]);
  return { db, cade, trip };
}
const add = (db: Awaited<ReturnType<typeof setup>>["db"], row: { token: string; profile: string; kind: string; bundle?: string; trip?: string | null; round?: number | null }) =>
  db.query("insert into live_activity_tokens(token, profile_id, kind, bundle_id, golf_trip_id, round_number) values ($1,$2,$3,$4,$5,$6)",
    [row.token, row.profile, row.kind, row.bundle ?? "site.themaroon.app", row.trip ?? null, row.round ?? null]);

test("start and update addresses; update needs its trip round; bad tokens and other apps refused", async () => {
  const { db, cade, trip } = await setup();
  await add(db, { token: "ab12ab12ab12ab12", profile: cade, kind: "start", bundle: "site.themaroon.app.dev" });
  await add(db, { token: "cd34cd34cd34cd34", profile: cade, kind: "update", trip, round: 2 });
  await assert.rejects(add(db, { token: "ef56ef56ef56ef56", profile: cade, kind: "update" }));
  await assert.rejects(add(db, { token: "ExponentPushToken", profile: cade, kind: "start" }));
  await assert.rejects(add(db, { token: "ef56ef56ef56ef56", profile: cade, kind: "start", bundle: "com.other.app" }));
  await assert.rejects(add(db, { token: "ef56ef56ef56ef56", profile: cade, kind: "update", trip, round: 99 }));
  const rows = await db.query<{ ended: boolean; last_state: string | null }>("select ended, last_state from live_activity_tokens where token = 'cd34cd34cd34cd34'");
  assert.deepEqual(rows.rows, [{ ended: false, last_state: null }]);
});

test("closing an account or deleting the trip removes its addresses", async () => {
  const { db, cade, trip } = await setup();
  await add(db, { token: "ab12ab12ab12ab12", profile: cade, kind: "start" });
  await add(db, { token: "cd34cd34cd34cd34", profile: cade, kind: "update", trip, round: 1 });
  await db.query("delete from golf_trips where id = $1", [trip]);
  assert.equal((await db.query("select 1 from live_activity_tokens")).rows.length, 1);
  await db.query("update profiles set deleted_at = now() where id = $1", [cade]);
  assert.equal((await db.query("select 1 from live_activity_tokens")).rows.length, 0);
});
