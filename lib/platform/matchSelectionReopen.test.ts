import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { golfTripPayloadFromBody, type CreateGolfTripPayload } from "./golfTripCreate.ts";
import { database, profile, sqlFile } from "./testDatabase.ts";
import { reopenProblem, type BoxState } from "./matchSelectionBox.ts";
import { boxSessionFrom, runBoxRequest, type BoxRunInput } from "./matchSelectionBoxRun.ts";
import type { MatchDraftRound } from "./matchDraft.ts";

/**
 * Reopen Matches (project_specs.md "Reopen Matches, and a settings button on the team leaderboard", owner 2026-12-31):
 * the organizer or a co-organizer opens a CONFIRMED match selection back up. Everyone stays placed, it is edited by
 * hand from there, and it must be confirmed again. Part 1: the rules. Part 2: the database (PGlite).
 */

// ---- Part 1: the rules ----------------------------------------------------------------------------------------------
const draft = (key: string, number: number): MatchDraftRound => ({ key, number, course: "Course", format: "Singles", matches: 2, perSide: 1, type: "Response", when: "", box: "b1", firstTeam: 0, putForwardMinutes: 4 });
const memberIds = ["a1", "a2", "b1", "b2"];
const organizer = { profileId: "org", isOrganizer: true, captainOf: null, team: null } as const;
const coOrganizer = { profileId: "co", isOrganizer: false, manager: true, captainOf: null, team: null } as const;
const player = { profileId: "a1", isOrganizer: false, captainOf: 0, team: 0 } as const;
const spot = (match: number, team: 0 | 1, profileId: string) => ({ round: "0-0", match, team, slot: 0, profileId, placedBy: "a1", placedAt: "t", submitted: true });
const confirmed: BoxState = { startedAt: "t", layouts: {}, deadline: null, locked: ["t", "t"], completedAt: "t", confirmedAt: "t",
  spots: [spot(0, 0, "a1"), spot(0, 1, "b1"), spot(1, 0, "a2"), spot(1, 1, "b2")] };
// What the database leaves after a reopen: not confirmed, everyone still placed.
const reopened: BoxState = { ...confirmed, confirmedAt: null, reopenedAt: "2027-04-21T18:00:00.000Z" };
const run = (extra: Partial<BoxRunInput>) => runBoxRequest({
  session: boxSessionFrom([draft("0-0", 1)], "b1")!, savedRounds: ["0-0"], savedType: "Response",
  rosters: [["a1", "a2"], ["b1", "b2"]], captains: ["a1", "b1"], teamNames: ["A", "B"], members: [], memberIds,
  viewer: organizer, state: reopened, teeMatches: {}, action: null, now: Date.parse("2027-04-21T18:00:00Z"), ...extra });

test("who may reopen, and when", () => {
  assert.equal(reopenProblem(confirmed, organizer, false), null);
  assert.equal(reopenProblem(confirmed, coOrganizer, false), null);
  assert.match(reopenProblem(confirmed, player, false)!, /Only the organizer or a co-organizer/);
  assert.match(reopenProblem(reopened, organizer, false)!, /not confirmed/, "already open: nothing to reopen");
  assert.match(reopenProblem(null, organizer, false)!, /not confirmed/);
  assert.match(reopenProblem(confirmed, organizer, true)!, /already started/, "play sets a round's matches in stone");
});

test("a reopened selection shows as set by hand, with everyone still placed and nothing confirmed", () => {
  const look = run({});
  assert.ok(look.status === 200 && !look.changed);
  if (look.status !== 200) return;
  assert.equal(look.body.box.type, "Manual", "picked with Response, now set by hand");
  assert.deepEqual([look.body.confirmed, look.body.completed, look.body.reopened], [false, true, true]);
  assert.equal(look.body.spots.length, 4);
});

test("the organizer or a co-organizer moves players in it; nobody else can; then it is confirmed again", () => {
  // A captain (who could act in the original Response draft) cannot touch reopened matches.
  const captain = run({ viewer: player, action: { action: "place", round: "0-0", match: 0, team: 0, slot: 0, player: "a2" } });
  assert.ok(captain.status === 403 && /organizer or a co-organizer/.test(captain.error));
  // The co-organizer swaps a1 and a2: placing a2 in match 1 frees a2's old spot, so a1 goes there next.
  const moved = run({ viewer: coOrganizer, action: { action: "place", round: "0-0", match: 0, team: 0, slot: 0, player: "a2" } });
  assert.ok(moved.status === 200 && moved.state);
  if (moved.status !== 200 || !moved.state) return;
  assert.equal(moved.state.completedAt, null, "a spot is empty: not complete until it is filled");
  const early = run({ state: moved.state, viewer: coOrganizer, action: { action: "confirm" } });
  assert.ok(early.status !== 200 && /Complete every selection first/.test(early.error));
  const filled = run({ state: moved.state, viewer: coOrganizer, action: { action: "place", round: "0-0", match: 1, team: 0, slot: 0, player: "a1" } });
  assert.ok(filled.status === 200 && filled.state?.completedAt);
  if (filled.status !== 200 || !filled.state) return;
  // A plain player cannot confirm; the co-organizer can (owner 2026-12-31).
  const nope = run({ state: filled.state, viewer: player, action: { action: "confirm" } });
  assert.ok(nope.status === 403);
  const done = run({ state: filled.state, viewer: coOrganizer, action: { action: "confirm" } });
  assert.ok(done.status === 200 && done.state?.confirmedAt && !done.state.reopenedAt, "confirmed, and no longer marked reopened");
  if (done.status !== 200) return;
  // The new matches: a2 v b1 and a1 v b2, as member positions (a1 = 0, a2 = 1, b1 = 2, b2 = 3).
  assert.deepEqual(done.results, { "0-0": [{ a: [1], b: [2] }, { a: [0], b: [3] }] });
  assert.equal(done.body.box.type, "Response", "confirmed again: back to the type it was picked with");
});

// ---- Part 2: the database ------------------------------------------------------------------------------------------
const TRIP = { requestId: "", tripName: "Pinehurst", destination: "Pinehurst, NC", startDate: "2027-04-22", endDate: "2027-04-26",
  playerCount: "4", yourName: "Org", yourEmail: "org@example.com", golfDays: "1", day1Date: "2027-04-23", day1Rounds: "1", round1Course: "",
  includesTournament: "yes", knowsLodging: "no", knowsFlights: "yes", knowsTransportation: "no" };
const FILES = ["golf_trips.sql", "golf_trip_setup.sql", "golf_trip_match_selection.sql", "golf_trip_match_selection_boxes.sql", "match_selection_captain_start.sql", "golf_trip_co_organizers.sql"];
async function setup(withReopen = true) {
  const db = await database();
  for (const file of [...FILES, ...(withReopen ? ["golf_trip_match_selection_reopen.sql", "golf_trip_match_selection_reopen.sql"] : [])]) await db.exec(sqlFile(file));
  const org = await profile(db, "org");
  const p = golfTripPayloadFromBody({ ...TRIP, requestId: randomUUID() }) as { ok: true; payload: CreateGolfTripPayload };
  const trip = (await db.query<{ r: { tripId: string } }>("select create_golf_trip($1, $2) as r", [org, JSON.stringify(p.payload)])).rows[0].r.tripId;
  const add = async (name: string) => {
    const id = await profile(db, name);
    const member = (await db.query<{ id: string }>("insert into golf_trip_members(golf_trip_id, profile_id, display_name, role, invitation_status) values ($1, $2, $3, 'member', 'accepted') returning id", [trip, id, name])).rows[0].id;
    return { id, member };
  };
  const [a1, b1, co] = [await add("a1"), await add("b1"), await add("co")];
  await db.query("insert into golf_trip_co_organizers values ($1, $2)", [trip, co.member]);
  await db.query("insert into golf_trip_setup(golf_trip_id, settings, basis, revision, last_write_id) values ($1, $2, '{}', 1, $3)", [trip, JSON.stringify({ completedMatchDrafts: ["9-0"] }), randomUUID()]);
  return { db, trip, org, a1: a1.id, b1: b1.id, co: co.id };
}
const call = async <T>(db: PGlite, sql: string, params: unknown[]) => (await db.query<{ r: T }>(sql, params)).rows[0].r;
const state = (spots: { round: string; profileId: string }[], done: boolean) => JSON.stringify({ startedAt: "t", spots, completedAt: done ? "t" : null, confirmedAt: done ? "t" : null });
const save = (db: PGlite, who: string, trip: string, version: number, spots: { round: string; profileId: string }[], results: unknown = null) =>
  call<{ version: number }>(db, "select save_golf_trip_match_selection_box($1, $2, 'b1', $3, 'Response', $4, $5, $6) as r", [who, trip, version, ["0-0"], state(spots, !!results), results === null ? null : JSON.stringify(results)]);
const reopen = (db: PGlite, who: string, trip: string, version: number, rounds = [1]) =>
  call<{ version: number; rounds: string[] }>(db, "select reopen_golf_trip_match_selection_box($1, $2, 'b1', $3, $4) as r", [who, trip, version, `{${rounds.join(",")}}`]);
const row = async (db: PGlite, trip: string) => (await db.query<{ version: number; completed_at: string | null; state: Record<string, unknown> }>("select version, completed_at, state from golf_trip_match_selection_box where golf_trip_id = $1", [trip])).rows[0];
const settings = async (db: PGlite, trip: string) => (await db.query<{ settings: Record<string, unknown> }>("select settings from golf_trip_setup where golf_trip_id = $1", [trip])).rows[0].settings;
async function confirmedTrip(withReopen = true) {
  const t = await setup(withReopen);
  const spots = [{ round: "0-0", profileId: t.a1 }, { round: "0-0", profileId: t.b1 }];
  await save(t.db, t.org, t.trip, 0, []);
  await save(t.db, t.org, t.trip, 1, spots, { "0-0": [{ a: [1], b: [2] }] });
  return { ...t, spots };
}

test("database: the organizer or a co-organizer reopens; a player cannot; everyone stays placed", async () => {
  const { db, trip, org, a1, co } = await confirmedTrip();
  try {
    assert.deepEqual((await settings(db, trip)).completedMatchDrafts, ["0-0", "9-0"]);
    await assert.rejects(reopen(db, a1, trip, 2), /Only the organizer or a co-organizer/);
    await assert.rejects(reopen(db, co, trip, 1), /Someone else just changed/, "an old copy of the selection is refused");
    const out = await reopen(db, co, trip, 2);
    assert.deepEqual(out, { version: 3, rounds: ["0-0"] });
    const now = await row(db, trip);
    assert.equal(now.completed_at, null);
    assert.equal(now.state.confirmedAt, null);
    assert.equal(typeof now.state.reopenedAt, "string");
    assert.equal((now.state.spots as unknown[]).length, 2, "nobody was taken out of their spot");
    // The round is no longer "matches set"; other rounds' marks and the pairings themselves are left alone.
    const after = await settings(db, trip);
    assert.deepEqual(after.completedMatchDrafts, ["9-0"]);
    assert.deepEqual(after.teeMatches, { "0-0": { "0": { a: [1], b: [2] } } });
    await assert.rejects(reopen(db, org, trip, 3), /not confirmed/, "already open");
  } finally { await db.close(); }
});

test("database: a reopened selection can be saved and confirmed again, by a co-organizer too", async () => {
  const { db, trip, co, spots } = await confirmedTrip();
  try {
    await reopen(db, co, trip, 2);
    // Confirm again with the sides swapped.
    const again = await save(db, co, trip, 3, spots, { "0-0": [{ a: [2], b: [1] }] });
    assert.equal(again.version, 4);
    const after = await settings(db, trip);
    assert.deepEqual([...(after.completedMatchDrafts as string[])].sort(), ["0-0", "9-0"]);
    assert.deepEqual(after.teeMatches, { "0-0": { "0": { a: [2], b: [1] } } });
    assert.notEqual((await row(db, trip)).completed_at, null);
  } finally { await db.close(); }
});

test("database: a round that has started cannot be reopened", async () => {
  const { db, trip, org } = await confirmedTrip();
  try {
    // A playing group of Round 1 that has pressed Start (the two columns the check reads).
    await db.exec(`create table if not exists public.scoring_groups (id uuid primary key default gen_random_uuid(), golf_trip_round_id uuid, started_at timestamptz);
      create table if not exists public.hole_score_entries (group_id uuid);`);
    const round = (await db.query<{ id: string }>("select id from golf_trip_rounds where golf_trip_id = $1 and round_number = 1", [trip])).rows[0].id;
    await db.query("insert into scoring_groups(golf_trip_round_id, started_at) values ($1, null)", [round]);
    assert.equal((await reopen(db, org, trip, 2)).version, 3, "a group that exists but has not started does not lock it");
  } finally { await db.close(); }
  const second = await confirmedTrip();
  try {
    await second.db.exec(`create table if not exists public.scoring_groups (id uuid primary key default gen_random_uuid(), golf_trip_round_id uuid, started_at timestamptz);
      create table if not exists public.hole_score_entries (group_id uuid);`);
    const round = (await second.db.query<{ id: string }>("select id from golf_trip_rounds where golf_trip_id = $1 and round_number = 1", [second.trip])).rows[0].id;
    await second.db.query("insert into scoring_groups(golf_trip_round_id, started_at) values ($1, now())", [round]);
    await assert.rejects(reopen(second.db, second.org, second.trip, 2), /already started/);
    assert.notEqual((await row(second.db, second.trip)).completed_at, null, "still confirmed");
  } finally { await second.db.close(); }
});

test("database: before the file is run, confirmed matches stay final and a co-organizer cannot confirm", async () => {
  const t = await setup(false);
  try {
    const spots = [{ round: "0-0", profileId: t.a1 }, { round: "0-0", profileId: t.b1 }];
    await save(t.db, t.org, t.trip, 0, []);
    await assert.rejects(save(t.db, t.co, t.trip, 1, spots, { "0-0": [{ a: [1], b: [2] }] }), /Only the organizer/);
    await save(t.db, t.org, t.trip, 1, spots, { "0-0": [{ a: [1], b: [2] }] });
    await assert.rejects(save(t.db, t.org, t.trip, 2, spots), /already set/);
    await assert.rejects(reopen(t.db, t.org, t.trip, 2), /does not exist/);
  } finally { await t.db.close(); }
});
