import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { database, profile, sqlFile } from "./testDatabase.ts";
import { golfTripPayloadFromBody } from "./golfTripCreate.ts";

// Trip folders + Retire (docs/superpowers/specs/2026-12-23-trip-folders-editions-design.md). Practice database only.
const CHAIN = ["golf_trips.sql", "golf_trip_invitations.sql", "golf_trip_flights.sql", "golf_trip_scoring.sql", "golf_trip_scoring_fix_groups.sql",
  "golf_trip_scoring_offline.sql", "golf_trip_momentum.sql"];

async function setup() {
  const db = await database();
  for (const f of CHAIN) await db.exec(sqlFile(f));
  return db;
}

async function makeTrip(db: PGlite, organizer: string, name: string, start: string, end: string) {
  const p = golfTripPayloadFromBody({ requestId: randomUUID(), tripName: name, destination: "Palm Springs", startDate: start, endDate: end, playerCount: "2",
    yourName: "A", yourEmail: "a@example.com", golfDays: "1", day1Date: start, day1Rounds: "1", round1Course: "", includesTournament: "no",
    knowsLodging: "no", knowsFlights: "no", knowsTransportation: "no" });
  if (!p.ok) throw new Error(JSON.stringify(p.errors));
  return (await db.query<{ v: { tripId: string } }>("select create_golf_trip($1,$2) v", [organizer, JSON.stringify(p.payload)])).rows[0].v.tripId;
}

const addMember = (db: PGlite, trip: string, who: string, status = "accepted") =>
  db.query("insert into golf_trip_members(golf_trip_id,profile_id,display_name,role,invitation_status) values($1,$2,'M','member',$3)", [trip, who, status]);

test("retire: organizer delete keeps the trip, rounds and scores, and freezes it", async () => {
  const db = await setup();
  await db.exec(sqlFile("trip_folders.sql"));
  const a = await profile(db, "a"), b = await profile(db, "b");
  const trip = await makeTrip(db, a, "Maroon Masters 2027", "2027-01-06", "2027-01-09");
  await addMember(db, trip, b);
  const groups = [{ players: [{ profileId: a, attesterProfileId: b, side: null }, { profileId: b, attesterProfileId: a, side: null }] }];
  const group = (await db.query<{ v: { groups: { id: string }[] } }>("select save_trip_scoring_groups($1,$2,1,$3) v", [a, trip, JSON.stringify(groups)])).rows[0].v.groups[0].id;
  await db.query("select save_hole_scores($1,$2,$1,now(),$3)", [a, group, JSON.stringify([{ hole: 1, strokes: 4 }])]);

  const del = async (who: string) => (await db.query<{ v: boolean }>("select delete_golf_trip($1,$2) v", [who, trip])).rows[0].v;
  assert.equal(await del(b), false, "a member cannot delete");
  assert.equal(await del(a), true, "the organizer retires it");
  assert.equal(await del(a), false, "already retired");
  assert.equal((await db.query("select 1 from golf_trips where id=$1", [trip])).rows.length, 1, "the trip row is kept");
  assert.equal((await db.query("select 1 from hole_score_entries where group_id=$1", [group])).rows.length > 0, true, "scores are kept");
  const listed = (await db.query<{ v: { id: string; retiredAt: string | null }[] }>("select list_my_golf_trips($1) v", [b])).rows[0].v;
  assert.ok(listed.find((t) => t.id === trip)?.retiredAt, "members still get it, marked retired");

  const refused = async (sql: string, params: unknown[]) => assert.rejects(db.query(sql, params), /trip_retired/, sql);
  await refused("update golf_trips set name='x' where id=$1", [trip]);
  await refused("update golf_trips set retired_at=null where id=$1", [trip]);
  await refused("insert into golf_trip_members(golf_trip_id,profile_id,display_name,role,invitation_status) values($1,null,'Z','member','pending')", [trip]);
  await refused("select save_hole_scores($1,$2,$1,now(),$3)", [a, group, JSON.stringify([{ hole: 2, strokes: 5 }])]);
  await refused("select leave_golf_trip($1,$2)", [b, trip]);
  await refused("delete from golf_trips where id=$1", [trip]);
});

test("retire: account deletion paths still work on a retired trip", async () => {
  const db = await setup();
  await db.exec(sqlFile("trip_folders.sql"));
  const a = await profile(db, "a"), b = await profile(db, "b");
  const trip = await makeTrip(db, a, "Old Trip", "2024-03-01", "2024-03-03");
  await addMember(db, trip, b);
  await db.query("select delete_golf_trip($1,$2)", [a, trip]);
  // Organizer succession (account_deletion.sql) changes only role, and a deleted profile nulls profile_id by cascade.
  await db.query("update golf_trip_members set role='member' where golf_trip_id=$1 and profile_id=$2", [trip, a]);
  await db.query("delete from profiles where id=$1", [b]);
  assert.equal((await db.query("select 1 from golf_trip_members where golf_trip_id=$1 and profile_id is null", [trip])).rows.length, 1);
});

test("retire: every trip-linked table is frozen or a named exception", async () => {
  const db = await setup();
  await db.exec(sqlFile("trip_folders.sql"));
  const missing = (await db.query<{ t: string }>(`
    select distinct c.table_name t from information_schema.columns c
    where c.table_schema='public' and c.table_name <> 'golf_trips'
      and (c.column_name in ('golf_trip_id','golf_trip_round_id') or (c.column_name='group_id' and c.table_name in ('hole_score_entries','scoring_group_players')))
      and not exists (select 1 from pg_trigger g join pg_class r on r.oid=g.tgrelid where r.relname=c.table_name and g.tgname='refuse_retired_trip_write')
      and c.table_name <> all (public.retired_trip_unfrozen_tables())`)).rows.map((r) => r.t);
  assert.deepEqual(missing, []);
  const gt = await db.query("select 1 from pg_trigger g join pg_class r on r.oid=g.tgrelid where r.relname='golf_trips' and g.tgname='refuse_retired_trip_change'");
  assert.equal(gt.rows.length, 1);
});

test("retire: rerunning trip_folders.sql is safe", async () => {
  const db = await setup();
  await db.exec(sqlFile("trip_folders.sql"));
  await db.exec(sqlFile("trip_folders.sql"));
});
