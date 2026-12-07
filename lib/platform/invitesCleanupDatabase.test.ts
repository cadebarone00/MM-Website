import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { golfTripPayloadFromBody, type CreateGolfTripPayload } from "./golfTripCreate.ts";
import { database, profile, sqlFile } from "./testDatabase.ts";

// --- Database: supabase/invites_cleanup.sql -----------------------------------------------------------------------
// project_specs.md "Invites cleanup" (approved 2026-12-06): resend in Messages, max 5 sends per friend per 30 minutes,
// older cards say "resent"; and one Trip link per trip (<TRIPID>-<key>), organizer only, Reset swaps the key.

async function setup() {
  const db = await database();
  for (const file of ["golf_trips.sql", "golf_trip_invitations.sql", "golf_trip_join_links.sql", "golf_trip_codes.sql", "profile_friends.sql",
    "profile_suggestions.sql", "tournament_codes.sql", "tournament_invites.sql", "leagues.sql", "event_friend_invites.sql", "direct_messages.sql",
    "invites_cleanup.sql", "invites_cleanup.sql"]) {
    await db.exec(sqlFile(file).replace(/^﻿/, "")); // golf_trip_codes.sql starts with a BOM
  }
  const [ann, bob, cal] = [await profile(db, "ann"), await profile(db, "bob"), await profile(db, "cal")];
  return { db, ann, bob, cal };
}

const TRIP_DRAFT = {
  requestId: "", tripName: "Pinehurst", destination: "Pinehurst, NC", startDate: "2027-04-22", endDate: "2027-04-26",
  playerCount: "8", yourName: "Ann", yourEmail: "ann@example.com", golfDays: "1", day1Date: "2027-04-23", day1Rounds: "1", round1Course: "",
  includesTournament: "no", knowsLodging: "no", knowsFlights: "yes", knowsTransportation: "no",
};
async function makeTrip(db: PGlite, who: string) {
  const p = golfTripPayloadFromBody({ ...TRIP_DRAFT, requestId: randomUUID() }) as { ok: true; payload: CreateGolfTripPayload };
  return (await db.query<{ r: { tripId: string } }>("select create_golf_trip($1, $2) as r", [who, JSON.stringify(p.payload)])).rows[0].r.tripId;
}
const one = async <T>(db: PGlite, sql: string, params: unknown[]) => (await db.query<{ r: T }>(sql, params)).rows[0].r;
const rejects = (promise: Promise<unknown>, message: string) => assert.rejects(promise, (e: Error) => e.message.includes(message));
const befriend = (db: PGlite, a: string, b: string) =>
  db.query("insert into profile_friend_requests (from_profile, to_profile, status) values ($1, $2, 'accepted')", [a, b]);
const tick = () => new Promise((done) => setTimeout(done, 25));
const invite = (db: PGlite, who: string, trip: string, friend: string) =>
  one<{ inviteId: string; retryAt: string | null }>(db, "select invite_friend($1, 'trip', $2, $3, $4) as r", [who, trip, friend, `friend-invite-${randomUUID()}`]);
type Card = { inviteId: string; status: string };
const cards = async (db: PGlite, me: string, other: string) =>
  (await one<{ messages: { invite: Card | null }[] }>(db, "select dm_thread($1, $2, null) as r", [me, other])).messages
    .map((m) => m.invite).filter((c): c is Card => !!c);
const friendRow = async (db: PGlite, me: string, trip: string, friend: string) =>
  (await one<{ friends: { id: string; status: string; retryAt: string | null }[] }>(db, "select friend_invite_list($1, 'trip', $2) as r", [me, trip]))
    .friends.find((f) => f.id === friend)!;

test("trip invitations reach non-friends as message requests while permissions, blocks and rate limits remain enforced", async () => {
  const { db, ann, bob, cal } = await setup();
  await db.exec(sqlFile("golf_trip_invite_users.sql"));
  await db.exec(sqlFile("golf_trip_invite_users.sql"));
  const trip = await makeTrip(db, ann);
  const made = await invite(db, ann, trip, bob);
  assert.ok(made.inviteId);
  const request = await db.query<{ state: string }>("select state from dm_members where profile_id=$1", [bob]);
  assert.equal(request.rows[0].state, "request");
  await rejects(invite(db, cal, trip, bob), "can't invite people");
  await db.query("select dm_block($1, $2)", [cal, ann]);
  await rejects(invite(db, ann, trip, cal), "can't invite this golfer");
  for (let i = 0; i < 4; i++) await invite(db, ann, trip, bob);
  await rejects(invite(db, ann, trip, bob), "5 invites in the last 30 minutes");
});

test("resending an open invite reuses it, posts a new card, and the older card says resent", async () => {
  const { db, ann, bob } = await setup();
  await befriend(db, ann, bob);
  const trip = await makeTrip(db, ann);
  const first = await invite(db, ann, trip, bob);
  assert.equal(first.retryAt, null);
  await tick();
  const again = await invite(db, ann, trip, bob);
  assert.equal(again.inviteId, first.inviteId, "same invite row");
  assert.deepEqual((await cards(db, bob, ann)).map((c) => c.status), ["resent", "waiting"]);
  assert.equal((await friendRow(db, ann, trip, bob)).status, "invited");
  await db.query("select answer_event_invite($1, 'trip', $2, true, null)", [bob, again.inviteId]);
  assert.deepEqual((await cards(db, ann, bob)).map((c) => c.status), ["accepted", "accepted"]);
});

test("5 sends to one friend in 30 minutes; the 6th is refused with the wait; other friends still work; OK again after 30 min", async () => {
  const { db, ann, bob, cal } = await setup();
  await befriend(db, ann, bob);
  await befriend(db, ann, cal);
  const trip = await makeTrip(db, ann);
  let last: { retryAt: string | null } = { retryAt: null };
  for (let i = 0; i < 5; i++) { last = await invite(db, ann, trip, bob); await tick(); }
  assert.ok(last.retryAt, "the 5th send says when I can send again");
  assert.ok((await friendRow(db, ann, trip, bob)).retryAt);
  await rejects(invite(db, ann, trip, bob), "You've sent bob 5 invites in the last 30 minutes. Try again in 30 min.");
  assert.equal((await cards(db, bob, ann)).length, 5, "a refused send posts no card");
  assert.ok((await invite(db, ann, trip, cal)).inviteId, "another friend is fine");
  await db.query("update event_invite_sends set created_at = created_at - interval '31 minutes'");
  assert.equal((await friendRow(db, ann, trip, bob)).retryAt, null);
  assert.ok((await invite(db, ann, trip, bob)).inviteId);
});

test("a declined trip invite can be sent again; tourney + league resends reuse the open row", async () => {
  const { db, ann, bob } = await setup();
  await befriend(db, ann, bob);
  const trip = await makeTrip(db, ann);
  const made = await invite(db, ann, trip, bob);
  await db.query("select answer_event_invite($1, 'trip', $2, false, null)", [bob, made.inviteId]);
  assert.equal((await friendRow(db, ann, trip, bob)).status, "none");
  await tick();
  assert.equal((await invite(db, ann, trip, bob)).inviteId, made.inviteId, "the declined row is reopened");
  assert.equal((await cards(db, bob, ann)).at(-1)!.status, "waiting");

  const rounds = JSON.stringify([{ setup: { course: { ref: "c1", name: "Pine Valley", place: "Dallas, TX", par: Array(18).fill(4) }, tee: null }, date: "2027-05-01" }]);
  const t = (await db.query<{ r: { id: string } }>("select create_code_tournament($1, $2, $3, $4, $5, $6) as r", [ann, "Member-Guest", "Gross", true, 8.4, rounds])).rows[0].r;
  const a = await one<{ inviteId: string }>(db, "select invite_friend($1, 'tourney', $2, $3, null) as r", [ann, t.id, bob]);
  const b = await one<{ inviteId: string }>(db, "select invite_friend($1, 'tourney', $2, $3, null) as r", [ann, t.id, bob]);
  assert.equal(a.inviteId, b.inviteId);
});

type Link = { tripCode: string; key: string; link: string } | null;
const KEY_A = "trip-link-key-A-0123456789abcdefgh";
const KEY_B = "trip-link-key-B-0123456789abcdefgh";
const getLink = (db: PGlite, who: string, trip: string, key: string) => one<Link>(db, "select golf_trip_link($1, $2, $3) as r", [who, trip, key]);
const join = (db: PGlite, who: string, link: string) => one<{ status: string; tripId?: string }>(db, "select join_golf_trip_by_code($1, $2) as r", [who, link]);
const preview = (db: PGlite, who: string | null, link: string) => one<{ status: string; tripName: string } | null>(db, "select get_golf_trip_join_preview($1, $2) as r", [who, link]);

test("the organizer's Trip link is the Trip ID + a key, stays the same, and joins straight in", async () => {
  const { db, ann, bob } = await setup();
  const trip = await makeTrip(db, ann);
  const code = (await db.query<{ trip_code: string }>("select trip_code from golf_trips where id = $1", [trip])).rows[0].trip_code;
  const link = (await getLink(db, ann, trip, KEY_A))!;
  assert.deepEqual(link, { tripCode: code, key: KEY_A, link: `${code}-${KEY_A}` });
  assert.equal((await getLink(db, ann, trip, KEY_B))!.key, KEY_A, "the same link every time");
  assert.equal((await preview(db, bob, link.link))!.status, "open");
  assert.equal((await preview(db, null, link.link.toLowerCase().slice(0, 8) + link.link.slice(8)))!.tripName, "Pinehurst", "the ID part ignores case");
  assert.deepEqual(await join(db, bob, link.link), { status: "joined", tripId: trip });
  assert.deepEqual(await join(db, bob, link.link), { status: "already_member", tripId: trip });
  assert.equal((await preview(db, bob, link.link))!.status, "member");
});

test("only the organizer can read or reset the link; Reset kills the old one and keeps the Trip ID", async () => {
  const { db, ann, bob, cal } = await setup();
  const trip = await makeTrip(db, ann);
  const old = (await getLink(db, ann, trip, KEY_A))!;
  await join(db, bob, old.link);
  await rejects(getLink(db, bob, trip, KEY_B), "Only the organizer can see the trip link.");
  await rejects(one(db, "select reset_golf_trip_link($1, $2, $3) as r", [bob, trip, KEY_B]), "Only the organizer can reset the trip link.");
  const fresh = (await one<Link>(db, "select reset_golf_trip_link($1, $2, $3) as r", [ann, trip, KEY_B]))!;
  assert.equal(fresh.tripCode, old.tripCode);
  assert.equal(await preview(db, cal, old.link), null);
  assert.deepEqual(await join(db, cal, old.link), { status: "not_found" });
  assert.equal((await join(db, cal, fresh.link)).status, "joined");
  const dee = await profile(db, "dee");
  assert.deepEqual(await join(db, dee, `${fresh.tripCode === "00000000" ? "11111111" : "00000000"}-${KEY_B}`), { status: "not_found" }, "the key with the wrong Trip ID isn't enough");
});

test("joining by the link claims a waiting friend invite; old 30-minute codes stop working", async () => {
  const { db, ann, bob } = await setup();
  await befriend(db, ann, bob);
  const trip = await makeTrip(db, ann);
  const made = await invite(db, ann, trip, bob);
  const link = (await getLink(db, ann, trip, KEY_A))!;
  await join(db, bob, link.link);
  assert.equal((await cards(db, bob, ann))[0].status, "accepted", "the invite row was claimed, not a second row");
  assert.equal((await db.query("select 1 from golf_trip_members where golf_trip_id = $1 and profile_id = $2", [trip, bob])).rows.length, 1);
  assert.ok(made.inviteId);

  // An old-style 30-minute code (has an expiry) is wiped when the file runs again.
  await db.query("update golf_trips set join_code = $2, join_code_expires_at = now() + interval '20 minutes' where id = $1", [trip, KEY_B]);
  await db.exec(sqlFile("invites_cleanup.sql"));
  assert.equal((await db.query<{ join_code: string | null }>("select join_code from golf_trips where id = $1", [trip])).rows[0].join_code, null);
  for (const fn of ["golf_trip_join_code", "reset_golf_trip_join_code", "find_golf_trip_by_code", "join_golf_trip_by_invite_code"]) {
    assert.equal((await db.query("select 1 from pg_proc where proname = $1", [fn])).rows.length, 0, `${fn} is gone`);
  }
});
