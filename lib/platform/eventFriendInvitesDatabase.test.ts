import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { golfTripPayloadFromBody, type CreateGolfTripPayload } from "./golfTripCreate.ts";
import { database, profile, sqlFile } from "./testDatabase.ts";

// --- Database: supabase/event_friend_invites.sql ----------------------------------------------------------------
// Invite friends to a Trip, Tourney or League from the app (project_specs.md, approved 2026-12-01). The organizer can
// always invite; players can when the organizer turns "players can invite friends" on. Only friends; the friend
// accepts or declines on the Invites page.

const TRIP_DRAFT = {
  requestId: "", tripName: "Pinehurst", destination: "Pinehurst, NC", startDate: "2027-04-22", endDate: "2027-04-26",
  playerCount: "8", yourName: "Cade", yourEmail: "cade@example.com", golfDays: "1", day1Date: "2027-04-23", day1Rounds: "1", round1Course: "",
  includesTournament: "no", knowsLodging: "no", knowsFlights: "yes", knowsTransportation: "no",
};
const TOKEN = () => `friend-invite-${randomUUID()}`;

type Invite = { kind: string; inviteId: string; eventId: string; name: string; inviterName: string; scoring: string | null; needsHandicap: boolean };
type List = { canInvite: boolean; playersCanInvite: boolean; isOrganizer: boolean; friends: { id: string; name: string; status: string }[] } | null;

async function setup() {
  const db = await database();
  for (const file of ["golf_trips.sql", "golf_trip_invitations.sql", "profile_friends.sql", "profile_suggestions.sql",
    "tournament_codes.sql", "tournament_invites.sql", "leagues.sql", "event_friend_invites.sql", "event_friend_invites.sql"]) {
    await db.exec(sqlFile(file));
  }
  const [cade, cam, jake, mike] = [await profile(db, "cade"), await profile(db, "cam"), await profile(db, "jake"), await profile(db, "mike")];
  return { db, cade, cam, jake, mike };
}
async function befriend(db: PGlite, a: string, b: string) {
  await db.query("insert into profile_friend_requests (from_profile, to_profile, status) values ($1, $2, 'accepted')", [a, b]);
}
async function makeTrip(db: PGlite, who: string) {
  const p = golfTripPayloadFromBody({ ...TRIP_DRAFT, requestId: randomUUID() }) as { ok: true; payload: CreateGolfTripPayload };
  return (await db.query<{ r: { tripId: string } }>("select create_golf_trip($1, $2) as r", [who, JSON.stringify(p.payload)])).rows[0].r.tripId;
}
const one = async <T>(db: PGlite, sql: string, params: unknown[]) => (await db.query<{ r: T }>(sql, params)).rows[0].r;
const invite = (db: PGlite, who: string, kind: string, id: string, friend: string, token: string | null = TOKEN()) =>
  one<{ inviteId: string }>(db, "select invite_friend($1, $2, $3, $4, $5) as r", [who, kind, id, friend, token]);
const mine = (db: PGlite, who: string) => one<Invite[]>(db, "select my_event_invites($1) as r", [who]);
const answer = (db: PGlite, who: string, kind: string, inviteId: string, accept: boolean, handicap: number | null = null) =>
  one<string | null>(db, "select answer_event_invite($1, $2, $3, $4, $5) as r", [who, kind, inviteId, accept, handicap]);
const list = (db: PGlite, who: string, kind: string, id: string) => one<List>(db, "select friend_invite_list($1, $2, $3) as r", [who, kind, id]);
const setting = (db: PGlite, who: string, kind: string, id: string, on: boolean) =>
  one<boolean>(db, "select set_players_can_invite($1, $2, $3, $4) as r", [who, kind, id, on]);
const tripRow = async (db: PGlite, trip: string, who: string) =>
  (await db.query<{ invitation_status: string }>("select invitation_status from golf_trip_members where golf_trip_id = $1 and profile_id = $2", [trip, who])).rows[0] ?? null;
const statusOf = async (db: PGlite, inviteId: string) =>
  (await db.query<{ invitation_status: string }>("select invitation_status from golf_trip_members where id = $1", [inviteId])).rows[0].invitation_status;
const rejects = (promise: Promise<unknown>, message: string) => assert.rejects(promise, (e: Error) => e.message.includes(message));

/** Trip with Cade organizing and Cam as an accepted player (invited from Cade's friends). */
async function tripWithCam() {
  const s = await setup();
  const trip = await makeTrip(s.db, s.cade);
  await befriend(s.db, s.cade, s.cam);
  const made = await invite(s.db, s.cade, "trip", trip, s.cam);
  await answer(s.db, s.cam, "trip", made.inviteId, true);
  return { ...s, trip };
}

test("organizer invites a friend to a trip; it shows in their invites; accept puts them on the trip", async () => {
  const { db, cade, cam } = await setup();
  const trip = await makeTrip(db, cade);
  await befriend(db, cade, cam);
  const made = await invite(db, cade, "trip", trip, cam);
  assert.ok(made.inviteId);
  const waiting = await mine(db, cam);
  assert.equal(waiting.length, 1);
  assert.deepEqual([waiting[0].kind, waiting[0].name, waiting[0].inviterName, waiting[0].eventId, waiting[0].needsHandicap, waiting[0].scoring], ["trip", "Pinehurst", "cade", trip, false, null]);
  assert.equal(await answer(db, cam, "trip", made.inviteId, true), trip);
  assert.equal((await tripRow(db, trip, cam))?.invitation_status, "accepted");
  assert.deepEqual(await mine(db, cam), []);
});

test("decline drops it from their invites and the organizer sees declined", async () => {
  const { db, cade, cam } = await setup();
  const trip = await makeTrip(db, cade);
  await befriend(db, cade, cam);
  const made = await invite(db, cade, "trip", trip, cam);
  assert.equal(await answer(db, cam, "trip", made.inviteId, false), null);
  assert.deepEqual(await mine(db, cam), []);
  assert.equal(await statusOf(db, made.inviteId), "declined");
  assert.equal(await tripRow(db, trip, cam), null);
});

test("refuses: self, non-friend, already a member, already invited", async () => {
  const { db, cade, cam, jake, mike, trip } = await tripWithCam();
  await rejects(invite(db, cade, "trip", trip, cade), "That's you.");
  await rejects(invite(db, cade, "trip", trip, jake), "You can only invite friends.");
  await rejects(invite(db, cade, "trip", trip, cam), "Already in.");
  await befriend(db, cade, mike);
  await invite(db, cade, "trip", trip, mike);
  await rejects(invite(db, cade, "trip", trip, mike), "Already invited.");
  await rejects(invite(db, cade, "party", trip, mike), "Unknown invite type.");
});

test("a player can't invite until the organizer turns players_can_invite on", async () => {
  const { db, cade, cam, jake, trip } = await tripWithCam();
  await befriend(db, cam, jake);
  await rejects(invite(db, cam, "trip", trip, jake), "You can't invite people to this one.");
  assert.equal(await setting(db, cade, "trip", trip, true), true);
  const made = await invite(db, cam, "trip", trip, jake);
  assert.equal((await mine(db, jake))[0].inviterName, "cam");
  assert.equal(await answer(db, jake, "trip", made.inviteId, true), trip);
});

test("only the organizer can change the setting", async () => {
  const { db, cam, jake, trip } = await tripWithCam();
  await rejects(setting(db, cam, "trip", trip, true), "Only the organizer can change this.");
  await rejects(setting(db, jake, "trip", trip, true), "Only the organizer can change this.");
});

test("turning the setting off keeps invites already sent", async () => {
  const { db, cade, cam, jake, mike, trip } = await tripWithCam();
  await setting(db, cade, "trip", trip, true);
  await befriend(db, cam, jake);
  await befriend(db, cam, mike);
  const made = await invite(db, cam, "trip", trip, jake);
  await setting(db, cade, "trip", trip, false);
  await rejects(invite(db, cam, "trip", trip, mike), "You can't invite people to this one.");
  assert.equal((await mine(db, jake)).length, 1);
  assert.equal(await answer(db, jake, "trip", made.inviteId, true), trip);
});

test("an invite stays valid after the friendship ends", async () => {
  const { db, cade, mike, trip } = await tripWithCam();
  await befriend(db, cade, mike);
  const made = await invite(db, cade, "trip", trip, mike);
  await db.query("delete from profile_friend_requests where from_profile = $1 and to_profile = $2", [cade, mike]);
  assert.equal(await answer(db, mike, "trip", made.inviteId, true), trip);
});

test("someone else can't answer my invite", async () => {
  const { db, cade, jake, mike, trip } = await tripWithCam();
  await befriend(db, cade, mike);
  const made = await invite(db, cade, "trip", trip, mike);
  await rejects(answer(db, jake, "trip", made.inviteId, true), "This invite isn't yours.");
  await rejects(answer(db, jake, "trip", made.inviteId, false), "This invite isn't yours.");
});

test("accepting twice returns the same trip", async () => {
  const { db, cade, mike, trip } = await tripWithCam();
  await befriend(db, cade, mike);
  const made = await invite(db, cade, "trip", trip, mike);
  assert.equal(await answer(db, mike, "trip", made.inviteId, true), trip);
  assert.equal(await answer(db, mike, "trip", made.inviteId, true), trip);
  const n = (await db.query<{ n: number }>("select count(*)::int n from golf_trip_members where golf_trip_id = $1 and profile_id = $2", [trip, mike])).rows[0].n;
  assert.equal(n, 1);
});

test("joined another way: the invite drops off the list and accepting it is still safe", async () => {
  const { db, cade, mike, trip } = await tripWithCam();
  await befriend(db, cade, mike);
  const made = await invite(db, cade, "trip", trip, mike);
  const link = TOKEN();
  await db.query("select invite_golf_trip_member($1, $2, $3, $4)", [cade, trip, JSON.stringify({ displayName: "Mike", email: null }), link]);
  await db.query("select accept_golf_trip_invitation($1, $2)", [mike, link]);
  assert.deepEqual(await mine(db, mike), []);
  assert.equal(await answer(db, mike, "trip", made.inviteId, true), trip);
});

test("friend_invite_list shows none / invited / joined, and null for outsiders", async () => {
  const { db, cade, cam, jake, mike, trip } = await tripWithCam();
  await befriend(db, cade, mike);
  await befriend(db, jake, cade);
  await invite(db, cade, "trip", trip, mike);
  const shown = await list(db, cade, "trip", trip);
  assert.deepEqual([shown!.canInvite, shown!.isOrganizer, shown!.playersCanInvite], [true, true, false]);
  assert.deepEqual(shown!.friends.map((f) => [f.name, f.status]), [["cam", "joined"], ["jake", "none"], ["mike", "invited"]]);
  const asPlayer = await list(db, cam, "trip", trip);
  assert.deepEqual([asPlayer!.canInvite, asPlayer!.isOrganizer], [false, false]);
  assert.equal(await list(db, jake, "trip", trip), null);
});

// --- Tourneys --------------------------------------------------------------------------------------------------

const PAR = Array(18).fill(4);
const ROUNDS = JSON.stringify([{ setup: { course: { ref: "c1", name: "Pine Valley", place: "Dallas, TX", par: PAR }, tee: null }, date: "2027-05-01" }]);
async function makeTourney(db: PGlite, who: string, scoring: "Gross" | "Net" = "Gross") {
  return (await db.query<{ r: { id: string; code: string } }>("select create_code_tournament($1, $2, $3, $4, $5, $6) as r",
    [who, "Member-Guest", scoring, true, scoring === "Net" ? 8.4 : null, ROUNDS])).rows[0].r;
}
const inTourney = async (db: PGlite, id: string, who: string) =>
  (await db.query<{ handicap: string | null }>("select handicap from code_tournament_players where tournament_id = $1 and profile_id = $2", [id, who])).rows[0] ?? null;

test("tourney: organizer invites a friend; accept joins them", async () => {
  const { db, cade, cam } = await setup();
  const t = await makeTourney(db, cade);
  await befriend(db, cade, cam);
  const made = await invite(db, cade, "tourney", t.id, cam, null);
  const waiting = await mine(db, cam);
  assert.deepEqual(waiting.map((w) => [w.kind, w.name, w.inviterName, w.scoring, w.needsHandicap]), [["tourney", "Member-Guest", "cade", "Gross", false]]);
  assert.equal(await answer(db, cam, "tourney", made.inviteId, true), t.id);
  assert.ok(await inTourney(db, t.id, cam));
  assert.deepEqual(await mine(db, cam), []);
});

test("tourney: Net asks for a handicap — empty or out of range is refused, a real one joins", async () => {
  const { db, cade, cam } = await setup();
  const t = await makeTourney(db, cade, "Net");
  await befriend(db, cade, cam);
  const made = await invite(db, cade, "tourney", t.id, cam, null);
  assert.equal((await mine(db, cam))[0].needsHandicap, true);
  await rejects(answer(db, cam, "tourney", made.inviteId, true, null), "Enter a handicap index from -10 to 54.");
  await rejects(answer(db, cam, "tourney", made.inviteId, true, 60), "Enter a handicap index from -10 to 54.");
  assert.equal(await answer(db, cam, "tourney", made.inviteId, true, 12.3), t.id);
  assert.equal(Number((await inTourney(db, t.id, cam))?.handicap), 12.3);
});

test("tourney: decline drops it; refusals; players need the setting", async () => {
  const { db, cade, cam, jake, mike } = await setup();
  const t = await makeTourney(db, cade);
  await befriend(db, cade, cam);
  await befriend(db, cam, jake);
  const first = await invite(db, cade, "tourney", t.id, cam, null);
  await rejects(invite(db, cade, "tourney", t.id, cam, null), "Already invited.");
  assert.equal(await answer(db, cam, "tourney", first.inviteId, false), null);
  assert.deepEqual(await mine(db, cam), []);
  const again = await invite(db, cade, "tourney", t.id, cam, null);
  await rejects(answer(db, jake, "tourney", again.inviteId, true), "This invite isn't yours.");
  await answer(db, cam, "tourney", again.inviteId, true);
  await rejects(invite(db, cade, "tourney", t.id, cam, null), "Already in.");
  await rejects(invite(db, cade, "tourney", t.id, mike, null), "You can only invite friends.");
  await rejects(invite(db, cam, "tourney", t.id, jake, null), "You can't invite people to this one.");
  await rejects(setting(db, cam, "tourney", t.id, true), "Only the organizer can change this.");
  await setting(db, cade, "tourney", t.id, true);
  const byCam = await invite(db, cam, "tourney", t.id, jake, null);
  assert.equal((await mine(db, jake))[0].inviterName, "cam");
  assert.equal(await answer(db, jake, "tourney", byCam.inviteId, true), t.id);
});

test("tourney: accepting twice is safe; joining by code drops the invite off the list", async () => {
  const { db, cade, cam, mike } = await setup();
  const t = await makeTourney(db, cade);
  await befriend(db, cade, cam);
  await befriend(db, cade, mike);
  const made = await invite(db, cade, "tourney", t.id, cam, null);
  assert.equal(await answer(db, cam, "tourney", made.inviteId, true), t.id);
  assert.equal(await answer(db, cam, "tourney", made.inviteId, true), t.id);
  const other = await invite(db, cade, "tourney", t.id, mike, null);
  await db.query("select join_code_tournament($1, $2, $3)", [mike, t.code, null]);
  assert.deepEqual(await mine(db, mike), []);
  assert.equal(await answer(db, mike, "tourney", other.inviteId, true), t.id);
});

test("tourney: ended — no new invites and waiting ones aren't listed", async () => {
  const { db, cade, cam, mike } = await setup();
  const t = await makeTourney(db, cade);
  await befriend(db, cade, cam);
  await befriend(db, cade, mike);
  await invite(db, cade, "tourney", t.id, cam, null);
  await db.query("update code_tournaments set status = 'ended' where id = $1", [t.id]);
  await rejects(invite(db, cade, "tourney", t.id, mike, null), "This one has ended.");
  assert.deepEqual(await mine(db, cam), []);
  assert.equal((await list(db, cade, "tourney", t.id))!.canInvite, false);
});

test("tourney: email-link invites still work", async () => {
  const { db, cade, cam } = await setup();
  const t = await makeTourney(db, cade);
  const link = "email-link-secret-0123456789abcdefghijk";
  const added = await db.query<{ r: unknown }>("select add_code_tournament_invites($1, $2, $3) as r",
    [cade, t.id, JSON.stringify([{ name: "Cam", email: "cam@test.com", handicap: null, token: link }])]);
  assert.ok(added.rows[0].r);
  assert.equal((await db.query<{ r: string }>("select accept_code_tournament_invite($1, $2, $3) as r", [cam, link, null])).rows[0].r, t.id);
});

test("tourney: friend_invite_list shows joined / invited / none", async () => {
  const { db, cade, cam, jake, mike } = await setup();
  const t = await makeTourney(db, cade);
  for (const f of [cam, jake, mike]) await befriend(db, cade, f);
  const made = await invite(db, cade, "tourney", t.id, cam, null);
  await answer(db, cam, "tourney", made.inviteId, true);
  await invite(db, cade, "tourney", t.id, mike, null);
  const shown = await list(db, cade, "tourney", t.id);
  assert.deepEqual(shown!.friends.map((f) => [f.name, f.status]), [["cam", "joined"], ["jake", "none"], ["mike", "invited"]]);
  assert.equal(await list(db, jake, "tourney", t.id), null);
});

// --- Leagues ---------------------------------------------------------------------------------------------------

const COURSE = JSON.stringify({ ref: "c1", name: "Pine Valley", place: "Dallas, TX", par: PAR });
async function makeLeague(db: PGlite, who: string, scoring: "Gross" | "Net" = "Gross") {
  return (await db.query<{ r: { id: string; code: string } }>("select create_league($1, $2, $3, $4, $5, $6, $7) as r",
    [who, "Tuesday League", COURSE, "2027-05-04", scoring, true, scoring === "Net" ? 8.4 : null])).rows[0].r;
}
const inLeague = async (db: PGlite, id: string, who: string) =>
  (await db.query<{ handicap: string | null }>("select handicap from league_players where league_id = $1 and profile_id = $2", [id, who])).rows[0] ?? null;

test("league: organizer invites a friend; accept joins them; decline drops it", async () => {
  const { db, cade, cam, mike } = await setup();
  const l = await makeLeague(db, cade);
  await befriend(db, cade, cam);
  await befriend(db, cade, mike);
  const made = await invite(db, cade, "league", l.id, cam, null);
  assert.deepEqual((await mine(db, cam)).map((w) => [w.kind, w.name, w.inviterName, w.scoring, w.needsHandicap]), [["league", "Tuesday League", "cade", "Gross", false]]);
  assert.equal(await answer(db, cam, "league", made.inviteId, true), l.id);
  assert.ok(await inLeague(db, l.id, cam));
  const other = await invite(db, cade, "league", l.id, mike, null);
  assert.equal(await answer(db, mike, "league", other.inviteId, false), null);
  assert.deepEqual(await mine(db, mike), []);
  assert.equal(await inLeague(db, l.id, mike), null);
});

test("league: Net asks for a handicap", async () => {
  const { db, cade, cam } = await setup();
  const l = await makeLeague(db, cade, "Net");
  await befriend(db, cade, cam);
  const made = await invite(db, cade, "league", l.id, cam, null);
  assert.equal((await mine(db, cam))[0].needsHandicap, true);
  await rejects(answer(db, cam, "league", made.inviteId, true, null), "Enter a handicap index from -10 to 54.");
  await rejects(answer(db, cam, "league", made.inviteId, true, -11), "Enter a handicap index from -10 to 54.");
  assert.equal(await answer(db, cam, "league", made.inviteId, true, 4.5), l.id);
  assert.equal(Number((await inLeague(db, l.id, cam))?.handicap), 4.5);
});

test("league: refusals and the players setting", async () => {
  const { db, cade, cam, jake, mike } = await setup();
  const l = await makeLeague(db, cade);
  await befriend(db, cade, cam);
  await befriend(db, cam, jake);
  const made = await invite(db, cade, "league", l.id, cam, null);
  await rejects(invite(db, cade, "league", l.id, cam, null), "Already invited.");
  await rejects(answer(db, jake, "league", made.inviteId, true), "This invite isn't yours.");
  await answer(db, cam, "league", made.inviteId, true);
  await rejects(invite(db, cade, "league", l.id, cam, null), "Already in.");
  await rejects(invite(db, cade, "league", l.id, mike, null), "You can only invite friends.");
  await rejects(invite(db, cam, "league", l.id, jake, null), "You can't invite people to this one.");
  await rejects(setting(db, cam, "league", l.id, true), "Only the organizer can change this.");
  await setting(db, cade, "league", l.id, true);
  const byCam = await invite(db, cam, "league", l.id, jake, null);
  assert.equal(await answer(db, jake, "league", byCam.inviteId, true), l.id);
});

test("league: accepting twice is safe; joining by code drops it; ended stops invites", async () => {
  const { db, cade, cam, jake, mike } = await setup();
  const l = await makeLeague(db, cade);
  for (const f of [cam, jake, mike]) await befriend(db, cade, f);
  const made = await invite(db, cade, "league", l.id, cam, null);
  assert.equal(await answer(db, cam, "league", made.inviteId, true), l.id);
  assert.equal(await answer(db, cam, "league", made.inviteId, true), l.id);
  const other = await invite(db, cade, "league", l.id, mike, null);
  await db.query("select join_league($1, $2, $3)", [mike, l.code, null]);
  assert.deepEqual(await mine(db, mike), []);
  assert.equal(await answer(db, mike, "league", other.inviteId, true), l.id);
  const shown = await list(db, cade, "league", l.id);
  assert.deepEqual(shown!.friends.map((f) => [f.name, f.status]), [["cam", "joined"], ["jake", "none"], ["mike", "joined"]]);
  await invite(db, cade, "league", l.id, jake, null);
  await db.query("update leagues set status = 'ended' where id = $1", [l.id]);
  assert.deepEqual(await mine(db, jake), []);
  await db.query("delete from league_invites where profile_id = $1", [jake]);
  await rejects(invite(db, cade, "league", l.id, jake, null), "This one has ended.");
});

// --- Final review fixes ----------------------------------------------------------------------------------------

const emailOf = async (db: PGlite, inviteId: string) =>
  (await db.query<{ email: string | null }>("select email from golf_trip_members where id = $1", [inviteId])).rows[0].email;

test("trip: a friend who declined can be invited again", async () => {
  const { db, cade, mike, trip } = await tripWithCam();
  await befriend(db, cade, mike);
  const first = await invite(db, cade, "trip", trip, mike);
  await answer(db, mike, "trip", first.inviteId, false);
  const again = await invite(db, cade, "trip", trip, mike);
  assert.equal((await mine(db, mike)).length, 1);
  assert.equal(await answer(db, mike, "trip", again.inviteId, true), trip);
});

test("trip: an earlier email invite to the friend's address becomes their friend invite", async () => {
  const { db, cade, mike, trip } = await tripWithCam();
  await befriend(db, cade, mike);
  await db.query("update profiles set email = 'Mike@Example.com' where id = $1", [mike]);
  await db.query("select invite_golf_trip_member($1, $2, $3, $4)", [cade, trip, JSON.stringify({ displayName: "Mike", email: "mike@example.com" }), TOKEN()]);
  const made = await invite(db, cade, "trip", trip, mike);
  assert.equal((await mine(db, mike))[0].inviteId, made.inviteId);
  const rows = (await db.query<{ n: number }>("select count(*)::int n from golf_trip_members where golf_trip_id = $1 and profile_id is null", [trip])).rows[0].n;
  assert.equal(rows, 1, "no second invite row");
  assert.equal(await answer(db, mike, "trip", made.inviteId, true), trip);
});

test("trip: a player's invite doesn't put the friend's email where the organizer sees it", async () => {
  const { db, cade, cam, jake, mike, trip } = await tripWithCam();
  await setting(db, cade, "trip", trip, true);
  await befriend(db, cam, jake);
  await befriend(db, cade, mike);
  assert.equal(await emailOf(db, (await invite(db, cam, "trip", trip, jake)).inviteId), null);
  assert.equal(await emailOf(db, (await invite(db, cade, "trip", trip, mike)).inviteId), "mike@test");
});

test("tourney: once scoring has started, no new invites and waiting ones aren't listed", async () => {
  const { db, cade, cam, mike } = await setup();
  await db.exec("alter table code_tournament_rounds add column if not exists scoring_started_at timestamptz");
  const t = await makeTourney(db, cade);
  await befriend(db, cade, cam);
  await befriend(db, cade, mike);
  await invite(db, cade, "tourney", t.id, cam, null);
  await db.query("update code_tournament_rounds set scoring_started_at = now() where tournament_id = $1", [t.id]);
  await rejects(invite(db, cade, "tourney", t.id, mike, null), "Scoring has started, so no new players can join.");
  assert.deepEqual(await mine(db, cam), []);
  assert.equal((await list(db, cade, "tourney", t.id))!.canInvite, false);
});
