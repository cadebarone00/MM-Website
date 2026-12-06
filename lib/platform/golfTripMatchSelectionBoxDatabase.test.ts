import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { golfTripPayloadFromBody, type CreateGolfTripPayload } from "./golfTripCreate.ts";
import { database, profile, sqlFile } from "./testDatabase.ts";

// --- Database: supabase/golf_trip_match_selection_boxes.sql ---------------------------------------
// One saved selection per box: version checks, organizer starts/resets/confirms, once per ROUND, results for every round.

const TRIP = {
  requestId: "", tripName: "Pinehurst", destination: "Pinehurst, NC", startDate: "2027-04-22", endDate: "2027-04-26",
  playerCount: "4", yourName: "Org", yourEmail: "org@example.com", golfDays: "1", day1Date: "2027-04-23", day1Rounds: "1", round1Course: "",
  includesTournament: "yes", knowsLodging: "no", knowsFlights: "yes", knowsTransportation: "no",
};
async function setup() {
  const db = await database();
  for (const file of ["golf_trips.sql", "golf_trip_setup.sql", "golf_trip_match_selection.sql", "golf_trip_match_selection_boxes.sql", "golf_trip_match_selection_boxes.sql"]) await db.exec(sqlFile(file));
  const org = await profile(db, "org");
  const p = golfTripPayloadFromBody({ ...TRIP, requestId: randomUUID() }) as { ok: true; payload: CreateGolfTripPayload };
  const trip = (await db.query<{ r: { tripId: string } }>("select create_golf_trip($1, $2) as r", [org, JSON.stringify(p.payload)])).rows[0].r.tripId;
  const add = async (name: string) => { const id = await profile(db, name); await db.query("insert into golf_trip_members(golf_trip_id, profile_id, display_name, role, invitation_status) values ($1, $2, $3, 'member', 'accepted')", [trip, id, name]); return id; };
  const [a1, b1] = [await add("a1"), await add("b1")];
  const outsider = await profile(db, "outsider");
  await db.query("insert into golf_trip_setup(golf_trip_id, settings, basis, revision, last_write_id) values ($1, '{}', '{}', 1, $2)", [trip, randomUUID()]);
  return { db, trip, org, a1, b1, outsider };
}
const call = async <T>(db: PGlite, sql: string, params: unknown[]) => (await db.query<{ r: T }>(sql, params)).rows[0].r;
const read = (db: PGlite, who: string, trip: string) => call<{ version: number; state: unknown; roundKeys: string[] | null; completedAt: string | null } | null>(db, "select get_golf_trip_match_selection_box($1, $2, 'b1') as r", [who, trip]);
type Spot = { round: string; profileId: string };
const save = (db: PGlite, who: string, trip: string, version: number, spots: Spot[] | null, results: unknown = null, rounds = ["0-0", "1-0"]) =>
  call<{ version: number }>(db, "select save_golf_trip_match_selection_box($1, $2, 'b1', $3, 'Response', $4, $5, $6) as r",
    [who, trip, version, rounds, spots === null ? "{}" : JSON.stringify({ startedAt: "t", spots, completedAt: results ? "t" : null, confirmedAt: results ? "t" : null }), results === null ? null : JSON.stringify(results)]);
const settings = async (db: PGlite, trip: string) => (await db.query<{ settings: Record<string, unknown> }>("select settings from golf_trip_setup where golf_trip_id = $1", [trip])).rows[0].settings;

test("boxes: members read; outsiders get nothing; only the organizer starts; starting records the box in the setup", async () => {
  const { db, trip, org, a1, outsider } = await setup();
  assert.deepEqual(await read(db, a1, trip), { version: 0, state: null, roundKeys: null, completedAt: null });
  assert.equal(await read(db, outsider, trip), null);
  await assert.rejects(save(db, a1, trip, 0, []), /Only the organizer/);
  assert.equal((await save(db, org, trip, 0, [])).version, 1);
  assert.deepEqual((await read(db, a1, trip))!.roundKeys, ["0-0", "1-0"]);
  assert.deepEqual((await settings(db, trip)).startedMatchBoxes, { b1: { rounds: ["0-0", "1-0"], type: "Response" } });
  await assert.rejects(save(db, a1, trip, 0, []), /Someone else just changed/);
});

test("boxes: once per round — the same player in two rounds is fine, twice in one round is refused", async () => {
  const { db, trip, org, a1, b1, outsider } = await setup();
  await save(db, org, trip, 0, []);
  assert.equal((await save(db, a1, trip, 1, [{ round: "0-0", profileId: a1 }, { round: "1-0", profileId: a1 }])).version, 2);
  await assert.rejects(save(db, a1, trip, 2, [{ round: "0-0", profileId: a1 }, { round: "0-0", profileId: a1 }]), /once per round/);
  await assert.rejects(save(db, a1, trip, 2, [{ round: "2-0", profileId: b1 }]), /once per round/);
  await assert.rejects(save(db, a1, trip, 2, [{ round: "0-0", profileId: outsider }]), /once per round/);
});

test("boxes: reset unlocks the box in the setup; a round with its own old selection can't join a box", async () => {
  const { db, trip, org, a1 } = await setup();
  await save(db, org, trip, 0, []);
  await assert.rejects(save(db, a1, trip, 1, null), /Only the organizer/);
  await save(db, org, trip, 1, null);
  assert.deepEqual((await settings(db, trip)).startedMatchBoxes, {});
  await db.query("select save_golf_trip_match_selection($1, $2, '2-0', 0, 'Response', $3, null)", [org, trip, JSON.stringify({ startedAt: "t", spots: [] })]);
  await assert.rejects(save(db, org, trip, 2, [], null, ["0-0", "2-0"]), /already has its own selection/);
});

test("boxes: confirming writes every round's matches and is final", async () => {
  const { db, trip, org, a1, b1 } = await setup();
  await save(db, org, trip, 0, []);
  const spots = [{ round: "0-0", profileId: a1 }, { round: "0-0", profileId: b1 }, { round: "1-0", profileId: a1 }, { round: "1-0", profileId: b1 }];
  await assert.rejects(save(db, a1, trip, 1, spots, { "0-0": [{ a: [1], b: [2] }], "1-0": [{ a: [1], b: [2] }] }), /Only the organizer/);
  await save(db, org, trip, 1, spots, { "0-0": [{ a: [1], b: [2] }], "1-0": [{ a: [2], b: [1] }] });
  const after = await settings(db, trip);
  assert.deepEqual(after.matchSelectionResults, { "0-0": [{ a: [1], b: [2] }], "1-0": [{ a: [2], b: [1] }] });
  assert.deepEqual([...(after.completedMatchDrafts as string[])].sort(), ["0-0", "1-0"]);
  assert.deepEqual(after.teeMatches, { "0-0": { "0": { a: [1], b: [2] } }, "1-0": { "0": { a: [2], b: [1] } } });
  assert.ok((await read(db, a1, trip))!.completedAt);
  await assert.rejects(save(db, org, trip, 2, spots), /already set/);
});
