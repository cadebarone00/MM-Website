import { test } from "node:test";
import assert from "node:assert/strict";
import type { PGlite } from "@electric-sql/pglite";
import { database, profile, sqlFile } from "./testDatabase.ts";

// REAL database tests (PGlite) for supabase/tournament_scorekeeper.sql (owner 2026-12-30, Part 5c build 2): a Tourney
// round in Scorekeeper mode. One player of each group enters everyone's scores and submits for the whole group.

const CHAIN = ["tournament_codes.sql", "tournament_tee_sheets.sql", "tournament_cuts.sql", "tournament_public.sql", "tournament_documents.sql", "tournament_attests.sql", "tournament_score_locks.sql",
  "tournament_atomic_submission.sql", "tournament_atomic_attestation.sql", "tournament_field_lock.sql", "tournament_attestation_setting.sql", "tournament_scorekeeper.sql"];
const one = async <T,>(db: PGlite, sql: string, args: unknown[]) => (await db.query<{ r: T }>(sql, args)).rows[0].r;

async function setup() {
  const db = await database();
  await db.exec("alter table storage.buckets add column file_size_limit bigint, add column allowed_mime_types text[]");
  for (const file of CHAIN) await db.exec(sqlFile(file));
  await db.exec(sqlFile("tournament_scorekeeper.sql")); // safe to run twice
  const [host, cade, jake] = [await profile(db, "host"), await profile(db, "cade"), await profile(db, "jake")];
  const course = { setup: { course: { ref: "c", name: "Course", place: "City", par: Array(18).fill(4) }, tee: null }, date: "2026-12-30" };
  const made = await one<{ id: string; code: string }>(db, "select create_code_tournament($1,$2,$3,$4,$5,$6) r", [host, "Event", "Gross", true, 0, JSON.stringify([course, course])]);
  for (const who of [cade, jake]) await db.query("select join_code_tournament($1,$2,$3)", [who, made.code, 0]);
  const mode = (who: string, round: number, value: string) => one<string>(db, "select set_code_tournament_scoring_mode($1,$2,$3,$4) r", [who, made.id, round, value]);
  const keep = (keeper: string, round: number, player: string, hole: number, strokes: number | null) => db.query("select set_code_tournament_strokes_for($1,$2,$3,$4,$5,$6)", [keeper, made.id, round, player, hole, strokes]);
  const submit = (keeper: string, round: number, players: string[]) => one<{ status: string; reason?: string; players?: number; missing?: { profileId: string; holes: number[] }[] }>(db,
    "select submit_code_tournament_group($1,$2,$3,$4::uuid[]) r", [keeper, made.id, round, `{${players.join(",")}}`]);
  return { db, host, cade, jake, id: made.id, mode, keep, submit };
}

test("Tourney scoring mode: read from the old switch until set; only the organizer sets it; it locks once scoring starts", async () => {
  const { db, host, cade, id, mode, keep } = await setup();
  try {
    const modes = async () => Object.fromEntries(Object.entries(await one<Record<string, { mode: string }>>(db, "select get_code_tournament_scoring_modes($1,$2) r", [cade, id])).map(([n, r]) => [n, r.mode]));
    assert.deepEqual(await modes(), { "1": "attesting", "2": "attesting" });
    await db.query("select set_code_tournament_attestation_setting($1,$2,2,false)", [host, id]); // the old switch
    assert.deepEqual(await modes(), { "1": "attesting", "2": "individual" });
    // The old switch flipped on its own forgets a saved Scorekeeper pick: On then Off is Individual, never a surprise Scorekeeper.
    await mode(host, 2, "scorekeeper");
    await db.query("select set_code_tournament_attestation_setting($1,$2,2,true)", [host, id]);
    await db.query("select set_code_tournament_attestation_setting($1,$2,2,false)", [host, id]);
    assert.deepEqual(await modes(), { "1": "attesting", "2": "individual" });
    // The organizer hands a group's card to another player; only players of this tournament can be picked.
    await assert.rejects(db.query("select set_code_tournament_scorekeepers($1,$2,1,$3)", [cade, id, JSON.stringify([cade])]), /Only the organizer/);
    await assert.rejects(db.query("select set_code_tournament_scorekeepers($1,$2,1,$3)", [host, id, JSON.stringify(["00000000-0000-4000-8000-000000000000"])]), /has to be a player/);
    await db.query("select set_code_tournament_scorekeepers($1,$2,1,$3)", [host, id, JSON.stringify([cade])]);
    assert.deepEqual((await one<Record<string, { scorekeepers: string[] }>>(db, "select get_code_tournament_scoring_modes($1,$2) r", [cade, id]))["1"].scorekeepers, [cade]);
    await assert.rejects(mode(cade, 1, "scorekeeper"), /Only the organizer/);
    await assert.rejects(mode(host, 1, "whatever"), /Choose Scorekeeper, Individual or Attesting/);
    await assert.rejects(mode(host, 9, "scorekeeper"), /Round not found/);
    assert.equal(await mode(host, 1, "scorekeeper"), "scorekeeper");
    const row = await db.query<{ scoring_mode: string; attestation_required: boolean }>("select scoring_mode, attestation_required from code_tournament_rounds where tournament_id=$1 and number=1", [id]);
    assert.deepEqual(row.rows[0], { scoring_mode: "scorekeeper", attestation_required: false });
    assert.equal(await mode(host, 1, "attesting"), "attesting");
    assert.equal(await mode(host, 1, "scorekeeper"), "scorekeeper");
    // Someone who isn't in the tournament learns nothing.
    assert.equal(await one(db, "select get_code_tournament_scoring_modes($1,$2) r", [await profile(db, "nobody"), id]), null);
    await keep(host, 1, cade, 1, 4);
    await assert.rejects(mode(host, 1, "individual"), /cannot change after scoring starts/);
  } finally { await db.close(); }
});

test("Tourney Scorekeeper: the scorekeeper writes everyone's scores; nothing else can write in that round", async () => {
  const { db, host, cade, jake, id, mode, keep } = await setup();
  try {
    // A round that isn't in Scorekeeper mode refuses the scorekeeper function.
    await assert.rejects(keep(host, 1, cade, 1, 4), /isn't a Scorekeeper round/);
    await mode(host, 1, "scorekeeper");
    await keep(host, 1, cade, 1, 5);
    await keep(host, 1, host, 1, 4); // their own card too
    await keep(host, 1, cade, 1, 6); // a change
    const holes = await db.query<{ profile_id: string; strokes: number }>("select profile_id, strokes from code_tournament_holes where tournament_id=$1 and round=1 order by strokes", [id]);
    assert.deepEqual(holes.rows.map((r) => [r.profile_id === cade, r.strokes]), [[false, 4], [true, 6]]);
    await keep(host, 1, cade, 1, null);
    assert.equal((await db.query("select 1 from code_tournament_holes where tournament_id=$1 and round=1 and profile_id=$2", [id, cade])).rows.length, 0);
    await assert.rejects(keep(host, 1, cade, 19, 4), /isn't on this round's card/);
    await assert.rejects(keep(host, 1, cade, 1, 21), /1 to 20/);
    await assert.rejects(keep(host, 1, await profile(db, "nobody"), 1, 4), /not playing/);
    // The old ways in are shut for this round: a player's own save, and a player's own submit.
    await assert.rejects(db.query("select set_code_tournament_strokes($1,$2,1,1,4)", [jake, id]), /scorekeeper keeps this card/);
    await assert.rejects(db.query("select submit_code_tournament_card($1,$2,1)", [host, id]), /Enter a score on every hole|scorekeeper keeps this card/);
    // Round 2 is still an ordinary round: players score themselves as before.
    await db.query("select set_code_tournament_attestation_setting($1,$2,2,false)", [host, id]);
    await db.query("select set_code_tournament_strokes($1,$2,2,1,4)", [jake, id]);
  } finally { await db.close(); }
});

test("Tourney Scorekeeper: one submit closes every card in the group and each reaches its player's profile", async () => {
  const { db, host, cade, jake, id, mode, keep, submit } = await setup();
  try {
    await mode(host, 1, "scorekeeper");
    for (let hole = 1; hole <= 18; hole++) { await keep(host, 1, host, hole, 4); await keep(host, 1, cade, hole, 5); if (hole <= 16) await keep(host, 1, jake, hole, 4); }
    await assert.rejects(submit(host, 1, [cade, jake]), /Check the group/); // the scorekeeper has to be in it
    const short = await submit(host, 1, [host, cade, jake]);
    assert.deepEqual([short.status, short.reason, short.missing], ["rejected", "incomplete", [{ profileId: jake, holes: [17, 18] }]]);
    assert.equal((await db.query("select 1 from code_tournament_cards where tournament_id=$1", [id])).rows.length, 0);
    await keep(host, 1, jake, 17, 4); await keep(host, 1, jake, 18, 4);
    assert.deepEqual(await submit(host, 1, [host, cade, jake]), { status: "submitted", players: 3 });
    assert.equal((await db.query("select 1 from code_tournament_cards where tournament_id=$1 and round=1", [id])).rows.length, 3);
    // Submitted is final, and a second submit changes nothing.
    await assert.rejects(keep(host, 1, cade, 1, 3), /already been submitted/);
    assert.deepEqual(await submit(host, 1, [host, cade, jake]), { status: "submitted", players: 3 });
    assert.equal((await db.query("select 1 from code_tournament_cards where tournament_id=$1 and round=1", [id])).rows.length, 3);
  } finally { await db.close(); }
});
