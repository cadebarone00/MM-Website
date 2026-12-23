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

test("retire: the real account deletion works for a member and the organizer of a retired trip", async () => {
  const db = await database();
  await db.exec("alter table auth.users add column email text, add column confirmed_at timestamptz;");
  for (const f of ["golf_trips.sql", "golf_trip_invitations.sql", "golf_trip_flights.sql", "golf_trip_scoring.sql", "golf_trip_scoring_fix_groups.sql",
    "golf_trip_scoring_realtime.sql", "golf_trip_scoring_offline.sql", "golf_trip_scoring_submission.sql", "player_rounds.sql",
    "golf_trip_scoring_corrections.sql", "shared_rounds.sql", "profile_v1.sql", "profile_initialization.sql", "account_deletion.sql", "trip_folders.sql"]) await db.exec(sqlFile(f));
  const a = await profile(db, "a"), b = await profile(db, "b");
  const trip = await makeTrip(db, a, "Old Trip", "2024-03-01", "2024-03-03");
  await addMember(db, trip, b);
  await db.query("select delete_golf_trip($1,$2)", [a, trip]);
  for (const who of [b, a]) {
    await db.query("select request_account_deletion($1)", [who]);
    await db.query("select execute_account_deletion($1)", [who]);
  }
  assert.equal((await db.query("select 1 from golf_trips where id=$1 and retired_at is not null", [trip])).rows.length, 1, "the retired trip is still there");
});

test("retire: review fixes (blank trip column, join link, migration bypass)", async () => {
  const db = await setup();
  await db.exec(sqlFile("golf_trip_join_links.sql"));
  await db.exec(sqlFile("trip_folders.sql"));
  const a = await profile(db, "a"), b = await profile(db, "b");
  const trip = await makeTrip(db, a, "Old Trip", "2024-03-01", "2024-03-03");
  await addMember(db, trip, b);
  const groups = [{ players: [{ profileId: a, attesterProfileId: b, side: null }, { profileId: b, attesterProfileId: a, side: null }] }];
  const group = (await db.query<{ v: { groups: { id: string }[] } }>("select save_trip_scoring_groups($1,$2,1,$3) v", [a, trip, JSON.stringify(groups)])).rows[0].v.groups[0].id;
  await db.exec(`create table public.t_blank(golf_trip_id uuid, group_id uuid);
    create trigger refuse_retired_trip_write before insert on public.t_blank for each row execute function public.refuse_retired_trip_write();`);
  await db.query("select delete_golf_trip($1,$2)", [a, trip]);
  await assert.rejects(db.query("insert into t_blank values (null, $1)", [group]), /trip_retired/, "a blank trip column falls through to the group");
  assert.equal((await db.query<{ v: unknown }>("select golf_trip_join_code($1,$2,'NEWCODE1') v", [a, trip])).rows[0].v, null, "no join link for a retired trip");
  await db.query("select set_config('maroon.retire_bypass','on',false)");
  await db.query("update golf_trips set name='Fixed by a migration' where id=$1", [trip]);
  await db.query("select set_config('maroon.retire_bypass','off',false)");
  await assert.rejects(db.query("update golf_trips set name='x' where id=$1", [trip]), /trip_retired/, "the bypass is off again");
});

test("folders: a trip moved out belongs to its own organizer's new folder", async () => {
  const db = await setup();
  await db.exec(sqlFile("trip_folders.sql"));
  const a = await profile(db, "a"), b = await profile(db, "b");
  const t24 = await makeTrip(db, b, "B Trip", "2024-03-01", "2024-03-03");
  await addMember(db, t24, a);
  const t27 = await makeTrip(db, a, "The Maroon Masters", "2027-01-06", "2027-01-09");
  const folder = (await db.query<{ v: { id: string; folderId: string }[] }>("select list_my_golf_trips($1) v", [a])).rows[0].v.find((r) => r.id === t27)!.folderId;
  await db.query("select move_trip_into_folder($1,$2,$3)", [a, t24, folder]);
  await db.query("select move_trip_out_of_folder($1,$2)", [a, t24]);
  const owner = (await db.query<{ c: string }>("select f.created_by c from golf_trips t join trip_folders f on f.id=t.folder_id where t.id=$1", [t24])).rows[0].c;
  assert.equal(owner, b);
});

test("retire: presses, GPS shots and card revisions on a retired trip are refused", async () => {
  const db = await setup();
  for (const f of ["golf_trip_scoring_realtime.sql", "golf_trip_scoring_submission.sql", "player_rounds.sql", "golf_trip_scoring_corrections.sql", "golf_trip_press.sql"]) await db.exec(sqlFile(f));
  await db.exec("create table if not exists public.round_hole_shots(id uuid primary key default gen_random_uuid(), scope text not null, round_id uuid not null, profile_id uuid not null, hole int)");
  await db.exec(sqlFile("trip_folders.sql"));
  const has = async (t: string) => (await db.query("select 1 from pg_trigger g join pg_class r on r.oid=g.tgrelid where r.relname=$1 and g.tgname='refuse_retired_trip_write'", [t])).rows.length === 1;
  for (const t of ["golf_trip_press_decisions", "round_hole_shots", "scorecard_submission_revisions"]) assert.equal(await has(t), true, t);
  const a = await profile(db, "a");
  const trip = await makeTrip(db, a, "Old Trip", "2024-03-01", "2024-03-03");
  const round = (await db.query<{ id: string }>("select id from golf_trip_rounds where golf_trip_id=$1 limit 1", [trip])).rows[0].id;
  await db.query("select delete_golf_trip($1,$2)", [a, trip]);
  await assert.rejects(db.query("insert into round_hole_shots(scope,round_id,profile_id,hole) values('trip',$1,$2,1)", [round, a]), /trip_retired/);
  await db.query("insert into round_hole_shots(scope,round_id,profile_id,hole) values('play',$1,$2,1)", [round, a]);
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

// --- Folders and editions ----------------------------------------------------------------------------------------
type Listed = { id: string; name: string; folderId: string; folderName: string; editionName: string | null; folderOrganizer: boolean; retiredAt: string | null };
const list = async (db: PGlite, who: string) => (await db.query<{ v: Listed[] }>("select list_my_golf_trips($1) v", [who])).rows[0].v;
const bool = async (db: PGlite, sql: string, params: unknown[]) => (await db.query<{ v: boolean }>(sql + " v", params)).rows[0].v;
const into = (db: PGlite, who: string, trip: string, folder: string) => bool(db, "select move_trip_into_folder($1,$2,$3)", [who, trip, folder]);
const outOf = (db: PGlite, who: string, trip: string) => bool(db, "select move_trip_out_of_folder($1,$2)", [who, trip]);
const folderOf = async (db: PGlite, who: string, trip: string) => (await list(db, who)).find((r) => r.id === trip)!.folderId;

test("folders: trips made before the file run each get their own folder and a year edition name", async () => {
  const db = await setup();
  const a = await profile(db, "a");
  const t1 = await makeTrip(db, a, "Maroon Masters 2024", "2024-03-01", "2024-03-03");
  const t2 = await makeTrip(db, a, "Bama Boys", "2026-03-01", "2026-03-03");
  await db.exec(sqlFile("trip_folders.sql"));
  const rows = await list(db, a);
  const one = rows.find((r) => r.id === t1)!, two = rows.find((r) => r.id === t2)!;
  assert.notEqual(one.folderId, two.folderId);
  assert.equal(one.folderName, "Maroon Masters 2024");
  assert.equal(one.editionName, "2024");
  assert.equal(two.editionName, "2026");
  assert.equal(one.folderOrganizer, true);
});

test("folders: a trip made after the file run gets a folder too", async () => {
  const db = await setup();
  await db.exec(sqlFile("trip_folders.sql"));
  const a = await profile(db, "a");
  const t = await makeTrip(db, a, "Vegas", "2027-05-01", "2027-05-03");
  const row = (await list(db, a)).find((r) => r.id === t)!;
  assert.ok(row.folderId);
  assert.equal(row.folderName, "Vegas");
  assert.equal(row.editionName, "2027");
});

test("folders: only the folder organizer creates the next edition inside it", async () => {
  const db = await setup();
  await db.exec(sqlFile("trip_folders.sql"));
  const a = await profile(db, "a"), b = await profile(db, "b");
  const t27 = await makeTrip(db, a, "The Maroon Masters", "2027-01-06", "2027-01-09");
  const folder = await folderOf(db, a, t27);
  const p = golfTripPayloadFromBody({ requestId: randomUUID(), tripName: "The Maroon Masters", destination: "Palm Springs", startDate: "2028-01-05", endDate: "2028-01-08",
    playerCount: "2", yourName: "A", yourEmail: "a@example.com", golfDays: "1", day1Date: "2028-01-05", day1Rounds: "1", round1Course: "", includesTournament: "no",
    knowsLodging: "no", knowsFlights: "no", knowsTransportation: "no" });
  assert.ok(p.ok);
  await assert.rejects(db.query("select create_golf_trip_in_folder($1,$2,$3)", [b, JSON.stringify(p.payload), folder]), /folder_not_yours/);
  const t28 = (await db.query<{ v: { tripId: string } }>("select create_golf_trip_in_folder($1,$2,$3) v", [a, JSON.stringify(p.payload), folder])).rows[0].v.tripId;
  const rows = await list(db, a);
  assert.equal(rows.find((r) => r.id === t28)!.folderId, folder);
  assert.equal(rows.find((r) => r.id === t28)!.editionName, "2028");
  assert.equal((await db.query("select 1 from trip_folders")).rows.length, 1, "no stray empty folder");
});

test("folders: the organizer moves past trips in and out; privacy holds", async () => {
  const db = await setup();
  await db.exec(sqlFile("trip_folders.sql"));
  const a = await profile(db, "a"), jake = await profile(db, "jake"), c = await profile(db, "c");
  const t24 = await makeTrip(db, a, "Maroon Masters 2024", "2024-03-01", "2024-03-03");
  const t26 = await makeTrip(db, a, "Maroon 26", "2026-03-01", "2026-03-03");
  const t27 = await makeTrip(db, a, "The Maroon Masters", "2027-01-06", "2027-01-09");
  const upcoming = await makeTrip(db, a, "Later", "2099-01-01", "2099-01-02");
  const strangers = await makeTrip(db, c, "Not mine", "2023-01-01", "2023-01-02");
  await addMember(db, t24, jake);
  const folder = await folderOf(db, a, t27);
  const old24 = await folderOf(db, a, t24);

  assert.equal(await into(db, jake, t24, folder), false, "only the folder organizer");
  assert.equal(await into(db, a, upcoming, folder), false, "an upcoming trip is not in the Archive");
  assert.equal(await into(db, a, strangers, folder), false, "a trip you are not in");
  assert.equal(await into(db, a, t24, folder), true);
  assert.equal(await into(db, a, t24, folder), true, "again is a harmless no-op");
  assert.equal(await into(db, a, t26, folder), true);
  assert.equal((await db.query("select 1 from trip_folders where id=$1", [old24])).rows.length, 0, "the emptied old folder is removed");

  const mine = await list(db, a);
  assert.deepEqual(new Set(mine.filter((r) => r.folderId === folder).map((r) => r.id)), new Set([t24, t26, t27]));
  const jakes = await list(db, jake);
  assert.equal(jakes.length, 1, "Jake sees only the year he played");
  assert.equal(jakes[0].folderName, "The Maroon Masters");
  assert.equal(jakes[0].folderOrganizer, false);

  assert.equal(await outOf(db, jake, t26), false, "only the folder organizer moves out");
  assert.equal(await outOf(db, a, t26), true);
  const moved = (await list(db, a)).find((r) => r.id === t26)!;
  assert.notEqual(moved.folderId, folder);
  assert.equal(moved.folderName, "Maroon 26");
  assert.equal(await outOf(db, a, t26), true, "the only edition: no change");
  assert.equal(await folderOf(db, a, t26), moved.folderId);
});

test("folders: Trip name renames the folder; edition name is per edition", async () => {
  const db = await setup();
  await db.exec(sqlFile("golf_trip_details.sql"));
  await db.exec(sqlFile("trip_folders.sql"));
  const a = await profile(db, "a"), b = await profile(db, "b");
  // b organized 2024 (a played in it); a's folder holds it now.
  const t24 = await makeTrip(db, b, "Maroon Masters 2024", "2024-03-01", "2024-03-03");
  await addMember(db, t24, a);
  const t27 = await makeTrip(db, a, "Maroon Masters 2027", "2027-01-06", "2027-01-09");
  const folder = await folderOf(db, a, t27);
  assert.equal(await into(db, a, t24, folder), true);

  const details = (who: string, trip: string, name: string, place: string) =>
    db.query("select update_golf_trip_details($1,$2,$3,$4,null,null,null,'no')", [who, trip, name, place]);
  await details(b, t24, "Hijacked", "Scottsdale");
  let rows = await list(db, a);
  assert.equal(rows.find((r) => r.id === t27)!.folderName, "Maroon Masters 2027", "an edition organizer who is not the folder organizer cannot rename the folder");
  assert.equal((await db.query<{ d: string }>("select destination d from golf_trips where id=$1", [t24])).rows[0].d, "Scottsdale", "other details still save");
  await details(b, t24, "Maroon Masters 2024", "Palm Springs");
  await details(a, t27, "The Maroon Masters", "Palm Springs");
  rows = await list(db, a);
  assert.equal(rows.find((r) => r.id === t24)!.folderName, "The Maroon Masters", "every edition shows the new folder name");
  assert.equal(rows.find((r) => r.id === t24)!.name, "Maroon Masters 2024", "older editions keep their own name");

  assert.equal(await bool(db, "select set_trip_edition_name($1,$2,$3)", [a, t27, "  2027  "]), true);
  assert.equal((await list(db, a)).find((r) => r.id === t27)!.editionName, "2027");
  assert.equal(await bool(db, "select set_trip_edition_name($1,$2,$3)", [a, t24, "x"]), false, "members who are not organizers cannot");
  assert.equal(await bool(db, "select set_trip_edition_name($1,$2,$3)", [a, t27, "   "]), false, "blank is refused");
});

test("folders: a retired trip can still be moved into a folder", async () => {
  const db = await setup();
  await db.exec(sqlFile("trip_folders.sql"));
  const a = await profile(db, "a");
  const old = await makeTrip(db, a, "Old", "2025-03-01", "2025-03-03");
  const t27 = await makeTrip(db, a, "The Maroon Masters", "2027-01-06", "2027-01-09");
  await db.query("select delete_golf_trip($1,$2)", [a, old]);
  assert.equal(await into(db, a, old, await folderOf(db, a, t27)), true);
});
