import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { golfTripPayloadFromBody, type CreateGolfTripPayload } from "./golfTripCreate.ts";
import { database, profile, sqlFile } from "./testDatabase.ts";

// --- Database: supabase/direct_messages.sql ---------------------------------------------------------------------
// Messages (project_specs.md "Feature: Messages", approved 2026-12-01): one-on-one chats addressed by the other
// person's profile id. Friends land in Messages ("inbox"); anyone else lands in Message Requests ("request").

type Summary = { other: { id: string; name: string }; box: string; lastText: string; lastFromMe: boolean; unread: boolean };
type Thread = { other: { id: string }; myBox: string | null; canReply: boolean; seen: boolean; blocked: string;
  messages: { id: string; fromMe: boolean; text: string | null }[]; hasMore: boolean } | null;

async function setup() {
  const db = await database();
  for (const file of ["golf_trips.sql", "golf_trip_invitations.sql", "profile_friends.sql", "profile_suggestions.sql",
    "tournament_codes.sql", "tournament_invites.sql", "leagues.sql", "event_friend_invites.sql", "direct_messages.sql", "direct_messages.sql"]) {
    await db.exec(sqlFile(file));
  }
  const [ann, bob, cal, dee] = [await profile(db, "ann"), await profile(db, "bob"), await profile(db, "cal"), await profile(db, "dee")];
  return { db, ann, bob, cal, dee };
}
const befriend = (db: PGlite, a: string, b: string) =>
  db.query("insert into profile_friend_requests (from_profile, to_profile, status) values ($1, $2, 'accepted')", [a, b]);
const one = async <T>(db: PGlite, sql: string, params: unknown[]) => (await db.query<{ r: T }>(sql, params)).rows[0].r;
const send = (db: PGlite, me: string, to: string, body: string) => one<{ id: string }>(db, "select dm_send($1, $2, $3) as r", [me, to, body]);
const list = (db: PGlite, me: string, box: "inbox" | "request") => one<Summary[]>(db, "select dm_list($1, $2) as r", [me, box]);
const thread = (db: PGlite, me: string, other: string, before: string | null = null) => one<Thread>(db, "select dm_thread($1, $2, $3) as r", [me, other, before]);
const read = (db: PGlite, me: string, other: string) => db.query("select dm_mark_read($1, $2)", [me, other]);
const accept = (db: PGlite, me: string, other: string) => db.query("select dm_accept($1, $2)", [me, other]);
const remove = (db: PGlite, me: string, other: string) => db.query("select dm_delete($1, $2)", [me, other]);
const counts = (db: PGlite, me: string) => one<{ unread: number; requests: number }>(db, "select dm_counts($1) as r", [me]);
const rejects = (promise: Promise<unknown>, message: string) => assert.rejects(promise, (e: Error) => e.message.includes(message));
/** Move every message back in time, so tests can step past "just now" (read times, deletes, rate windows). */
/** Windows clocks are coarse: wait so the next statement gets a later timestamp than the one before. */
const tick = () => new Promise((done) => setTimeout(done, 25));
const age = (db: PGlite, interval: string) => db.query(`update dm_messages set created_at = created_at - interval '${interval}'`);

test("friends land in each other's Messages; unread, read and Seen", async () => {
  const { db, ann, bob } = await setup();
  await befriend(db, ann, bob);
  await send(db, ann, bob, "Tee time 8:10?");
  const inbox = await list(db, bob, "inbox");
  assert.deepEqual(inbox.map((t) => [t.other.name, t.lastText, t.unread, t.lastFromMe]), [["ann", "Tee time 8:10?", true, false]]);
  assert.deepEqual(await list(db, bob, "request"), []);
  assert.equal((await counts(db, bob)).unread, 1);
  assert.equal((await thread(db, ann, bob))!.seen, false);
  await read(db, bob, ann);
  assert.equal((await list(db, bob, "inbox"))[0].unread, false);
  assert.equal((await counts(db, bob)).unread, 0);
  assert.equal((await thread(db, ann, bob))!.seen, true);
  assert.equal((await list(db, ann, "inbox"))[0].lastFromMe, true);
});

test("a stranger lands in Requests; can't reply until accepted; Seen hidden until then", async () => {
  const { db, ann, bob } = await setup();
  await send(db, ann, bob, "Saw your round at Eagle Pointe!");
  assert.deepEqual(await list(db, bob, "inbox"), []);
  assert.deepEqual((await list(db, bob, "request")).map((t) => t.other.name), ["ann"]);
  assert.equal((await counts(db, bob)).requests, 1);
  assert.deepEqual((await list(db, ann, "inbox")).map((t) => t.other.name), ["bob"], "the sender sees it in their Messages");
  const asBob = await thread(db, bob, ann);
  assert.deepEqual([asBob!.myBox, asBob!.canReply], ["request", false]);
  await rejects(send(db, bob, ann, "hi"), "Accept the request to reply.");
  await read(db, bob, ann);
  assert.equal((await thread(db, ann, bob))!.seen, false, "no Seen before accepting");
  await accept(db, bob, ann);
  assert.equal((await counts(db, bob)).requests, 0);
  await send(db, bob, ann, "Thanks!");
  await read(db, bob, ann);
  assert.equal((await thread(db, bob, ann))!.myBox, "inbox");
  await read(db, ann, bob);
  assert.equal((await thread(db, bob, ann))!.seen, true);
});

test("becoming friends moves a request to Messages", async () => {
  const { db, ann, bob } = await setup();
  await send(db, ann, bob, "hey");
  await befriend(db, bob, ann);
  assert.deepEqual((await list(db, bob, "inbox")).map((t) => t.other.name), ["ann"]);
  assert.deepEqual(await list(db, bob, "request"), []);
  assert.equal((await thread(db, bob, ann))!.canReply, true);
});

test("delete hides the chat; a new message brings it back with only newer messages", async () => {
  const { db, ann, bob, cal } = await setup();
  await befriend(db, ann, bob);
  await send(db, ann, bob, "old one");
  await age(db, "1 minute");
  await remove(db, bob, ann);
  await tick();
  assert.deepEqual(await list(db, bob, "inbox"), []);
  await send(db, ann, bob, "new one");
  const back = await thread(db, bob, ann);
  assert.deepEqual(back!.messages.map((m) => m.text), ["new one"]);
  assert.deepEqual((await list(db, bob, "inbox")).map((t) => t.lastText), ["new one"]);
  // A stranger whose chat was deleted comes back as a request.
  await send(db, cal, bob, "first");
  await accept(db, bob, cal);
  await age(db, "1 minute");
  await remove(db, bob, cal);
  await tick();
  await send(db, cal, bob, "again");
  assert.deepEqual((await list(db, bob, "request")).map((t) => t.lastText), ["again"]);
});

test("refuses self, empty, too long, unknown golfer", async () => {
  const { db, ann, bob } = await setup();
  await rejects(send(db, ann, ann, "hi"), "That's you.");
  await rejects(send(db, ann, bob, "   "), "Write a message (up to 2,000 characters).");
  await rejects(send(db, ann, bob, "x".repeat(2001)), "Write a message (up to 2,000 characters).");
  await rejects(send(db, ann, "00000000-0000-4000-8000-000000000099", "hi"), "That golfer isn't here.");
  assert.ok(await send(db, ann, bob, "x".repeat(2000)));
});

test("rate limits: the 31st message in a minute and the 21st new request in a day are refused", async () => {
  const { db, ann, bob } = await setup();
  await befriend(db, ann, bob);
  for (let i = 0; i < 30; i++) await send(db, ann, bob, `m${i}`);
  await rejects(send(db, ann, bob, "one too many"), "Slow down. Try again in a minute.");
  await age(db, "2 minutes");
  assert.ok(await send(db, ann, bob, "ok again"));
  const strangers: string[] = [];
  for (let i = 0; i < 21; i++) strangers.push(await profile(db, `s${i}`));
  for (let i = 0; i < 20; i++) await send(db, ann, strangers[i], "hello");
  await rejects(send(db, ann, strangers[20], "hello"), "You've sent a lot of requests today. Try again tomorrow.");
});

test("nobody can open a chat they're not in", async () => {
  const { db, ann, bob, cal } = await setup();
  await befriend(db, ann, bob);
  await send(db, ann, bob, "private");
  const calWithAnn = await thread(db, cal, ann);
  assert.deepEqual([calWithAnn!.myBox, calWithAnn!.messages.length], [null, 0]);
  assert.deepEqual(await list(db, cal, "inbox"), []);
});

test("deleted account: its chats disappear for everyone", async () => {
  const { db, ann, bob } = await setup();
  await befriend(db, ann, bob);
  await send(db, ann, bob, "hi");
  await db.query("update profiles set deleted_at = now() where id = $1", [ann]);
  assert.deepEqual(await list(db, bob, "inbox"), []);
  assert.equal(await thread(db, bob, ann), null);
  await rejects(send(db, bob, ann, "hello?"), "That golfer isn't here.");
});

test("older messages: 50 at a time with hasMore", async () => {
  const { db, ann, bob } = await setup();
  await befriend(db, ann, bob);
  for (let i = 0; i < 55; i++) {
    await db.query("select dm_send($1, $2, $3)", [ann, bob, `m${i}`]);
    if (i % 25 === 24) await age(db, "2 minutes"); // stay under the per-minute limit
  }
  await db.query("update dm_messages m set created_at = now() - (55 - x.n) * interval '1 second' from (select id, row_number() over (order by created_at) n from dm_messages) x where x.id = m.id");
  const first = await thread(db, bob, ann);
  assert.equal(first!.messages.length, 50);
  assert.equal(first!.hasMore, true);
  assert.equal(first!.messages.at(-1)!.text, "m54");
  const oldestShown = (await db.query<{ t: string }>("select created_at::text t from dm_messages where body = 'm5'")).rows[0].t;
  const older = await thread(db, bob, ann, oldestShown);
  assert.deepEqual(older!.messages.map((m) => m.text), ["m0", "m1", "m2", "m3", "m4"]);
  assert.equal(older!.hasMore, false);
});

// --- Block and Report ------------------------------------------------------------------------------------------

const block = (db: PGlite, me: string, other: string) => db.query("select dm_block($1, $2)", [me, other]);
const unblock = (db: PGlite, me: string, other: string) => db.query("select dm_unblock($1, $2)", [me, other]);
const report = (db: PGlite, me: string, message: string, reason: string | null = null) => db.query("select dm_report($1, $2, $3)", [me, message, reason]);

test("blocking hides their chat from my lists and stops both sides sending", async () => {
  const { db, ann, bob, cal } = await setup();
  await befriend(db, ann, bob);
  await send(db, ann, bob, "hi");
  await send(db, cal, bob, "request");
  await block(db, bob, ann);
  await block(db, bob, cal);
  assert.deepEqual(await list(db, bob, "inbox"), []);
  assert.deepEqual(await list(db, bob, "request"), []);
  assert.deepEqual(await counts(db, bob), { unread: 0, requests: 0 });
  await rejects(send(db, ann, bob, "hello?"), "You can't message this golfer.");
  await rejects(send(db, bob, ann, "hello"), "You can't message this golfer.");
  // The blocked person still sees their old chat, but can't reply.
  const asAnn = await thread(db, ann, bob);
  assert.deepEqual([asAnn!.messages.length, asAnn!.canReply, asAnn!.blocked], [1, false, "byThem"]);
  assert.equal((await thread(db, bob, ann))!.blocked, "byMe");
  const blocked = await one<{ id: string; name: string }[]>(db, "select dm_blocked_list($1) as r", [bob]);
  assert.deepEqual(blocked.map((b) => b.name).sort(), ["ann", "cal"]);
});

test("unblock restores sending", async () => {
  const { db, ann, bob } = await setup();
  await befriend(db, ann, bob);
  await block(db, bob, ann);
  await unblock(db, bob, ann);
  assert.ok(await send(db, ann, bob, "back"));
  assert.equal((await thread(db, bob, ann))!.blocked, "none");
  await rejects(block(db, bob, bob), "That's you.");
});

test("report only messages in my chats and not my own; the report keeps the text", async () => {
  const { db, ann, bob, cal } = await setup();
  const sent = await send(db, ann, bob, "buy cheap clubs here");
  await rejects(report(db, ann, sent.id), "You can't report this message.");
  await rejects(report(db, cal, sent.id), "You can't report this message.");
  await report(db, bob, sent.id, "spam");
  await db.query("update profiles set deleted_at = now() where id = $1", [ann]);
  const kept = (await db.query<{ message_text: string; reason: string; sender: string }>("select message_text, reason, sender from dm_reports")).rows[0];
  assert.deepEqual([kept.message_text, kept.reason, kept.sender], ["buy cheap clubs here", "spam", ann]);
});

test("only admins list and resolve reports", async () => {
  const { db, ann, bob } = await setup();
  const admin = await profile(db, "boss", { admin: true });
  const sent = await send(db, ann, bob, "rude");
  await report(db, bob, sent.id, null);
  await rejects(one(db, "select dm_reports_list($1) as r", [bob]), "Only admins can see reports.");
  const reports = await one<{ id: string; text: string; senderName: string; reporterName: string; resolvedAt: string | null }[]>(db, "select dm_reports_list($1) as r", [admin]);
  assert.deepEqual(reports.map((r) => [r.text, r.senderName, r.reporterName, r.resolvedAt]), [["rude", "ann", "bob", null]]);
  await rejects(db.query("select dm_report_resolve($1, $2)", [bob, reports[0].id]), "Only admins can see reports.");
  await db.query("select dm_report_resolve($1, $2)", [admin, reports[0].id]);
  assert.ok((await one<{ resolvedAt: string | null }[]>(db, "select dm_reports_list($1) as r", [admin]))[0].resolvedAt);
});


// --- Invites as chat cards -------------------------------------------------------------------------------------

type Card = { kind: string; inviteId: string; eventId: string | null; name: string; status: string; needsHandicap: boolean; scoring: string | null };
const TRIP_DRAFT = {
  requestId: "", tripName: "Pinehurst", destination: "Pinehurst, NC", startDate: "2027-04-22", endDate: "2027-04-26",
  playerCount: "8", yourName: "Ann", yourEmail: "ann@example.com", golfDays: "1", day1Date: "2027-04-23", day1Rounds: "1", round1Course: "",
  includesTournament: "no", knowsLodging: "no", knowsFlights: "yes", knowsTransportation: "no",
};
async function makeTrip(db: PGlite, who: string) {
  const p = golfTripPayloadFromBody({ ...TRIP_DRAFT, requestId: randomUUID() }) as { ok: true; payload: CreateGolfTripPayload };
  return (await db.query<{ r: { tripId: string } }>("select create_golf_trip($1, $2) as r", [who, JSON.stringify(p.payload)])).rows[0].r.tripId;
}
const inviteToTrip = (db: PGlite, who: string, trip: string, friend: string) =>
  one<{ inviteId: string }>(db, "select invite_friend($1, 'trip', $2, $3, $4) as r", [who, trip, friend, `friend-invite-${randomUUID()}`]);
const cards = async (db: PGlite, me: string, other: string) =>
  (await thread(db, me, other))!.messages.map((m) => (m as unknown as { invite: Card | null }).invite).filter((c): c is Card => !!c);

test("an invite posts a card in our chat; the friend sees waiting; after accepting both see accepted", async () => {
  const { db, ann, bob } = await setup();
  await befriend(db, ann, bob);
  const trip = await makeTrip(db, ann);
  const made = await inviteToTrip(db, ann, trip, bob);
  const [card] = await cards(db, bob, ann);
  assert.deepEqual([card.kind, card.inviteId, card.eventId, card.name, card.status], ["trip", made.inviteId, trip, "Pinehurst", "waiting"]);
  assert.equal((await list(db, bob, "inbox"))[0].lastText, "Sent you an invite");
  assert.equal((await list(db, ann, "inbox"))[0].lastText, "You sent an invite");
  assert.equal((await counts(db, bob)).unread, 1);
  await db.query("select answer_event_invite($1, 'trip', $2, true, null)", [bob, made.inviteId]);
  assert.equal((await cards(db, bob, ann))[0].status, "accepted");
  assert.equal((await cards(db, ann, bob))[0].status, "accepted");
});

test("a cancelled trip invite shows closed", async () => {
  const { db, ann, bob } = await setup();
  await befriend(db, ann, bob);
  const trip = await makeTrip(db, ann);
  const made = await inviteToTrip(db, ann, trip, bob);
  await db.query("select remove_golf_trip_member($1, $2, $3)", [ann, trip, made.inviteId]);
  assert.equal((await cards(db, bob, ann))[0].status, "closed");
});

test("a declined invite shows declined; a tourney card carries Net and the handicap ask", async () => {
  const { db, ann, bob } = await setup();
  await befriend(db, ann, bob);
  const trip = await makeTrip(db, ann);
  const made = await inviteToTrip(db, ann, trip, bob);
  await db.query("select answer_event_invite($1, 'trip', $2, false, null)", [bob, made.inviteId]);
  assert.equal((await cards(db, ann, bob))[0].status, "declined");
  const rounds = JSON.stringify([{ setup: { course: { ref: "c1", name: "Pine Valley", place: "Dallas, TX", par: Array(18).fill(4) }, tee: null }, date: "2027-05-01" }]);
  const t = (await db.query<{ r: { id: string } }>("select create_code_tournament($1, $2, $3, $4, $5, $6) as r", [ann, "Member-Guest", "Net", true, 8.4, rounds])).rows[0].r;
  await db.query("select invite_friend($1, 'tourney', $2, $3, null)", [ann, t.id, bob]);
  const tourney = (await cards(db, bob, ann)).find((c) => c.kind === "tourney")!;
  assert.deepEqual([tourney.name, tourney.status, tourney.scoring, tourney.needsHandicap], ["Member-Guest", "waiting", "Net", true]);
});

test("a blocked golfer can't be invited", async () => {
  const { db, ann, bob } = await setup();
  await befriend(db, ann, bob);
  const trip = await makeTrip(db, ann);
  await db.query("select dm_block($1, $2)", [bob, ann]);
  await rejects(inviteToTrip(db, ann, trip, bob), "You can't invite this golfer.");
});

// --- Final review fixes ----------------------------------------------------------------------------------------

test("read only up to the newest message I was shown; a later one stays unread and isn't Seen", async () => {
  const { db, ann, bob } = await setup();
  await befriend(db, ann, bob);
  await send(db, ann, bob, "first");
  const shown = (await thread(db, bob, ann))!.messages.at(-1)!;
  await tick();
  await send(db, ann, bob, "arrived while leaving");
  await db.query("select dm_mark_read($1, $2, $3)", [bob, ann, (shown as unknown as { createdAt: string }).createdAt]);
  assert.equal((await list(db, bob, "inbox"))[0].unread, true);
  assert.equal((await thread(db, ann, bob))!.seen, false);
  // Reading never moves backwards.
  await read(db, bob, ann);
  await db.query("select dm_mark_read($1, $2, $3)", [bob, ann, (shown as unknown as { createdAt: string }).createdAt]);
  assert.equal((await list(db, bob, "inbox"))[0].unread, false);
});

test("reports: one per message per person, and at most 20 a day", async () => {
  const { db, ann, bob } = await setup();
  await befriend(db, ann, bob);
  const ids: string[] = [];
  for (let i = 0; i < 21; i++) ids.push((await send(db, ann, bob, `m${i}`)).id);
  await report(db, bob, ids[0]);
  await report(db, bob, ids[0]);
  assert.equal((await db.query<{ n: number }>("select count(*)::int n from dm_reports")).rows[0].n, 1);
  for (let i = 1; i < 20; i++) await report(db, bob, ids[i]);
  await rejects(report(db, bob, ids[20]), "You've sent a lot of reports today. Try again tomorrow.");
});

test("friend invites sent before Messages get a card when the file runs", async () => {
  const db = await database();
  for (const file of ["golf_trips.sql", "golf_trip_invitations.sql", "profile_friends.sql", "profile_suggestions.sql",
    "tournament_codes.sql", "tournament_invites.sql", "leagues.sql", "event_friend_invites.sql"]) await db.exec(sqlFile(file));
  const [ann, bob, cal] = [await profile(db, "ann"), await profile(db, "bob"), await profile(db, "cal")];
  await befriend(db, ann, bob);
  await befriend(db, ann, cal);
  const trip = await makeTrip(db, ann);
  const open = await one<{ inviteId: string }>(db, "select invite_friend($1, 'trip', $2, $3, $4) as r", [ann, trip, bob, `friend-invite-${randomUUID()}`]);
  const answered = await one<{ inviteId: string }>(db, "select invite_friend($1, 'trip', $2, $3, $4) as r", [ann, trip, cal, `friend-invite-${randomUUID()}`]);
  await db.query("select answer_event_invite($1, 'trip', $2, false, null)", [cal, answered.inviteId]);
  await db.exec(sqlFile("direct_messages.sql"));
  await db.exec(sqlFile("direct_messages.sql")); // running it again adds no second card
  const bobCards = await cards(db, bob, ann);
  assert.deepEqual(bobCards.map((c) => [c.inviteId, c.status]), [[open.inviteId, "waiting"]]);
  assert.deepEqual(await cards(db, cal, ann), [], "answered invites don't get a card");
});
