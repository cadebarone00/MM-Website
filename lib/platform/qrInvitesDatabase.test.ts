import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { golfTripPayloadFromBody, type CreateGolfTripPayload } from "./golfTripCreate.ts";
import { database, profile, sqlFile } from "./testDatabase.ts";
import { newJoinCode } from "./golfTripJoinLinks.ts";

// --- Database: supabase/qr_invites.sql --------------------------------------------------------------------------
// QR Invites (docs/superpowers/specs/2026-12-08-qr-invites-design.md): who can show an event's QR, my events list with
// greyed reasons, the link value, and instant friends by scanning a friend QR.

const TRIP_DRAFT = {
  requestId: "", tripName: "Pinehurst", destination: "Pinehurst, NC", startDate: "2027-04-22", endDate: "2027-04-26",
  playerCount: "8", yourName: "Cade", yourEmail: "cade@example.com", golfDays: "1", day1Date: "2027-04-23", day1Rounds: "1", round1Course: "",
  includesTournament: "no", knowsLodging: "no", knowsFlights: "yes", knowsTransportation: "no",
};
const KEY = () => newJoinCode();
type Ev = { kind: string; id: string; name: string; canInvite: boolean; reason: string | null };

async function setup() {
  const db = await database();
  for (const file of ["golf_trips.sql", "golf_trip_invitations.sql", "golf_trip_join_links.sql", "golf_trip_codes.sql", "golf_trip_co_organizers.sql",
    "profile_friends.sql", "profile_suggestions.sql", "tournament_codes.sql", "tournament_invites.sql", "leagues.sql", "leave_tourney.sql",
    "leave_league.sql", "shared_rounds.sql", "join_codes.sql", "event_friend_invites.sql", "direct_messages.sql", "invites_cleanup.sql",
    "qr_invites.sql", "qr_invites.sql"]) {
    await db.exec(sqlFile(file).replace(/^﻿/, "")); // golf_trip_codes.sql starts with a BOM
  }
  const [cade, cam, jake] = [await profile(db, "cade"), await profile(db, "cam"), await profile(db, "jake")];
  return { db, cade, cam, jake };
}
const one = async <T>(db: PGlite, sql: string, params: unknown[]) => (await db.query<{ r: T }>(sql, params)).rows[0].r;
const canInvite = (db: PGlite, who: string, kind: string, id: string) => one<boolean>(db, "select event_can_invite($1, $2, $3) as r", [who, kind, id]);
const events = (db: PGlite, who: string) => one<Ev[]>(db, "select my_invitable_events($1) as r", [who]);
const link = (db: PGlite, who: string, kind: string, id: string, key = KEY()) => one<string>(db, "select event_invite_link($1, $2, $3, $4) as r", [who, kind, id, key]);
const addByQr = (db: PGlite, scanner: string, owner: string) => one<string>(db, "select add_friend_by_qr($1, $2) as r", [scanner, owner]);
const rejects = (p: Promise<unknown>, message: string) => assert.rejects(p, (e: Error) => e.message.includes(message));

/** Trip organized by Cade with Cam and Jake as accepted players. */
async function trip() {
  const s = await setup();
  const p = golfTripPayloadFromBody({ ...TRIP_DRAFT, requestId: randomUUID() }) as { ok: true; payload: CreateGolfTripPayload };
  const id = (await s.db.query<{ r: { tripId: string } }>("select create_golf_trip($1, $2) as r", [s.cade, JSON.stringify(p.payload)])).rows[0].r.tripId;
  for (const [who, name] of [[s.cam, "Cam"], [s.jake, "Jake"]]) {
    await s.db.query("insert into golf_trip_members (golf_trip_id, profile_id, display_name, role, invitation_status) values ($1, $2, $3, 'member', 'accepted')", [id, who, name]);
  }
  return { ...s, trip: id };
}
const memberId = async (db: PGlite, tripId: string, who: string) =>
  (await db.query<{ id: string }>("select id from golf_trip_members where golf_trip_id = $1 and profile_id = $2", [tripId, who])).rows[0].id;

test("trip co-organizer can always invite; a plain player only when Players can invite friends is on", async () => {
  const { db, cade, cam, jake, trip: t } = await trip();
  assert.equal(await canInvite(db, cade, "trip", t), true);
  assert.equal(await canInvite(db, cam, "trip", t), false);
  await db.query("select set_golf_trip_co_organizer($1, $2, $3, true)", [cade, t, await memberId(db, t, cam)]);
  assert.equal(await canInvite(db, cam, "trip", t), true);
  assert.equal(await canInvite(db, jake, "trip", t), false);
  await db.query("select set_players_can_invite($1, 'trip', $2, true)", [cade, t]);
  assert.equal(await canInvite(db, jake, "trip", t), true);
});

test("my events list shows the trip greyed for a plain player, with the reason", async () => {
  const { db, cade, jake, trip: t } = await trip();
  const jakes = await events(db, jake);
  assert.deepEqual(jakes.map((e) => [e.kind, e.id, e.name, e.canInvite, e.reason]), [["trip", t, "Pinehurst", false, "Only the organizer can invite"]]);
  const cades = await events(db, cade);
  assert.deepEqual(cades.map((e) => [e.kind, e.canInvite, e.reason]), [["trip", true, null]]);
});

test("event link: refused for a plain player; co-organizer gets TRIPID-key, made the first time and then kept", async () => {
  const { db, cade, cam, jake, trip: t } = await trip();
  await rejects(link(db, jake, "trip", t), "Only the organizer can invite");
  await db.query("select set_golf_trip_co_organizer($1, $2, $3, true)", [cade, t, await memberId(db, t, cam)]);
  const first = await link(db, cam, "trip", t);
  const code = (await db.query<{ trip_code: string }>("select trip_code from golf_trips where id = $1", [t])).rows[0].trip_code;
  assert.ok(first.startsWith(`${code}-`));
  assert.equal(await link(db, cam, "trip", t), first);
  assert.equal(await link(db, cade, "trip", t), first);
});

test("a live Play round: everyone in it can show its code; it leaves the list once it ends", async () => {
  const { db, cade, cam } = await setup();
  const setupJson = JSON.stringify({ course: { name: "Pinehurst No. 2" }, holes: "18" });
  const round = await one<string>(db, "select create_shared_round($1, $2, $3) as r", [cade, setupJson, [cam]]);
  await db.query("update shared_round_players set status = 'joined' where round_id = $1 and profile_id = $2", [round, cam]);
  const cams = await events(db, cam);
  assert.deepEqual(cams.map((e) => [e.kind, e.name, e.canInvite]), [["round", "Pinehurst No. 2", true]]);
  const code = await link(db, cam, "round", round);
  assert.match(code, /^[A-Z0-9]{6}$/);
  await db.query("update shared_rounds set status = 'ended' where id = $1", [round]);
  assert.deepEqual(await events(db, cam), []);
  await rejects(link(db, cam, "round", round), "This round has ended");
});

test("friend by QR: instant friends, once; never yourself or a blocked golfer; a waiting request becomes friends", async () => {
  const { db, cade, cam, jake } = await setup();
  assert.equal(await addByQr(db, cam, cade), "friends");
  assert.equal(await addByQr(db, cam, cade), "friends");
  const rows = await db.query<{ status: string }>("select status from profile_friend_requests where (from_profile = $1 and to_profile = $2) or (from_profile = $2 and to_profile = $1)", [cam, cade]);
  assert.deepEqual(rows.rows.map((r) => r.status), ["accepted"]);
  assert.equal(await addByQr(db, cade, cade), "self");
  await db.query("insert into profile_blocks (blocker, blocked) values ($1, $2)", [jake, cade]);
  assert.equal(await addByQr(db, cade, jake), "blocked");
  assert.equal(await addByQr(db, jake, cade), "blocked");
  const mike = await profile(db, "mike");
  await db.query("select send_friend_request($1, $2)", [mike, cade]);
  assert.equal(await addByQr(db, mike, cade), "friends");
  const mikeRows = await db.query<{ status: string }>("select status from profile_friend_requests where from_profile = $1 and to_profile = $2", [mike, cade]);
  assert.deepEqual(mikeRows.rows.map((r) => r.status), ["accepted"]);
});
