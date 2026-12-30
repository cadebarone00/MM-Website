import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { sqlFile } from "./testDatabase.ts";
import { call, ops, refused, scoringDatabase, tripWithPlayers } from "./tripScoringDatabase.test.ts";

// REAL database tests (PGlite) for supabase/golf_trip_scorekeeper.sql (owner 2026-12-30, Part 5c build 1): a trip round
// in Scorekeeper mode. One player of each group enters everyone's scores and submits the round for the whole group.
// Terms: docs/architecture/scoring-modes.md.

const CHAIN = ["golf_trip_momentum.sql", "golf_trip_round_pars.sql", "golf_trip_group_initialization.sql", "golf_trip_start_round.sql", "golf_trip_attestation_setting.sql",
  "golf_trip_optional_attestation_submission.sql", "golf_trip_round_moments.sql", "golf_trip_submit_both_green.sql", "golf_trip_scorekeeper.sql"];
const ring = (ids: string[]) => ({ players: ids.map((id, i) => ({ profileId: id, attesterProfileId: ids[(i + 1) % ids.length], side: null })) });
const at = () => new Date().toISOString();
const ownOp = (hole: number, strokes = 4) => ({ opId: randomUUID(), baseVersion: 0, supersedes: [], clientUpdatedAt: at(), entry: { hole, strokes, putts: 2, fairway: "center", green: "center" } });
const keptOp = (hole: number, strokes = 4, baseVersion = 0) => ({ opId: randomUUID(), baseVersion, supersedes: [], clientUpdatedAt: at(), entry: { hole, strokes } });
const all18 = <T,>(make: (hole: number) => T) => Array.from({ length: 18 }, (_, i) => make(i + 1));
type Kept = { results: { opId: string; status: string; version: number }[]; scoring: { entries: { scoredProfileId: string; enteredByProfileId: string; hole: number; strokes: number | null }[] } };
const keep = (db: PGlite, who: string, group: string, scored: string, list: unknown[]) => call<Kept>(db, "save_scorekeeper_hole_ops", who, group, scored, list);
type Keeping = { mode: string; groups: { groupId: string; scorekeeperId: string | null }[] };

/** A trip (Cade organizes; Jake and Mike play) whose round 1 is set to Scorekeeper, turned on, one group of three. */
async function scorekeeperRound() {
  const db = await scoringDatabase(CHAIN);
  const people = await tripWithPlayers(db);
  const { trip, cade, jake, mike } = people;
  assert.equal(await call(db, "set_trip_scoring_mode", cade, trip, 1, "scorekeeper"), "scorekeeper");
  const group = (await call<{ groups: { id: string }[] }>(db, "save_trip_scoring_groups", cade, trip, 1, [ring([cade, jake, mike])])).groups[0].id;
  await call(db, "turn_on_trip_round", cade, trip, 1);
  return { db, ...people, group };
}

test("scorekeeper file installs twice; a round's mode reads from the old attesting switch until it is set", async () => {
  const db = await scoringDatabase(CHAIN);
  try {
    await db.exec(sqlFile("golf_trip_scorekeeper.sql"));
    const { trip, cade, jake } = await tripWithPlayers(db);
    assert.equal((await call<Keeping>(db, "get_trip_scorekeeping", cade, trip, 1)).mode, "attesting");
    await call(db, "set_trip_attestation_required", cade, trip, 1, false); // the old switch, as an older app build sets it
    assert.equal((await call<Keeping>(db, "get_trip_scorekeeping", cade, trip, 1)).mode, "individual");
    await refused(call(db, "set_trip_scoring_mode", jake, trip, 1, "scorekeeper"), /Only the organizer/);
    await refused(call(db, "set_trip_scoring_mode", cade, trip, 1, "whatever"), /Choose Scorekeeper, Individual or Attesting/);
    assert.equal(await call(db, "set_trip_scoring_mode", cade, trip, 1, "attesting"), "attesting");
    const round = await db.query<{ scoring_mode: string; attestation_required: boolean }>("select scoring_mode, attestation_required from golf_trip_rounds where golf_trip_id = $1 and round_number = 1", [trip]);
    assert.deepEqual(round.rows[0], { scoring_mode: "attesting", attestation_required: true });
    assert.equal(await call(db, "set_trip_scoring_mode", cade, trip, 1, "scorekeeper"), "scorekeeper");
    assert.equal((await db.query<{ attestation_required: boolean }>("select attestation_required from golf_trip_rounds where golf_trip_id = $1 and round_number = 1", [trip])).rows[0].attestation_required, false);
    // Someone who isn't on the trip learns nothing.
    assert.equal(await call(db, "get_trip_scorekeeping", randomUUID(), trip, 1), null);
  } finally { await db.close(); }
});

test("the scorekeeper is the group's first player until the organizer picks another; the mode locks once play starts", async () => {
  const { db, trip, cade, jake, mike, stranger, group } = await scorekeeperRound();
  try {
    assert.deepEqual(await call<Keeping>(db, "get_trip_scorekeeping", jake, trip, 1), { mode: "scorekeeper", groups: [{ groupId: group, scorekeeperId: cade }] });
    await refused(call(db, "set_trip_group_scorekeeper", mike, trip, group, mike), /Only the organizer/);
    await refused(call(db, "set_trip_group_scorekeeper", cade, trip, group, stranger), /in that group/);
    assert.equal(await call(db, "set_trip_group_scorekeeper", cade, trip, group, jake), jake);
    assert.equal((await call<Keeping>(db, "get_trip_scorekeeping", mike, trip, 1)).groups[0].scorekeeperId, jake);
    await call(db, "start_trip_group", jake, trip, group);
    await refused(call(db, "set_trip_scoring_mode", cade, trip, 1, "attesting"), /cannot change after the round starts/);
  } finally { await db.close(); }
});

test("the scorekeeper enters everyone's scores; nobody else can; each score is that player's own entry", async () => {
  const { db, trip, cade, jake, mike, group } = await scorekeeperRound();
  try {
    await call(db, "set_trip_group_scorekeeper", cade, trip, group, jake);
    // Before the scorekeeper presses Start, nothing goes in.
    await refused(keep(db, jake, group, cade, [keptOp(1)]), /Start the round first/);
    await call(db, "start_trip_group", jake, trip, group);

    // My own card (with my stats) goes in the ordinary way.
    assert.equal((await ops(db, jake, group, jake, [ownOp(1, 5)])).results[0].status, "applied");
    // Everyone else: strokes only, written as THEIR own entry, so every board reads it like any other score.
    const first = keptOp(1, 6);
    const saved = await keep(db, jake, group, cade, [first]);
    assert.equal(saved.results[0].status, "applied");
    assert.deepEqual(saved.scoring.entries.filter((e) => e.scoredProfileId === cade).map((e) => [e.enteredByProfileId === cade, e.hole, e.strokes]), [[true, 1, 6]]);
    assert.equal((await keep(db, jake, group, cade, [first])).results[0].status, "duplicate", "a retry of the same change is harmless");
    // A change based on an old version is a conflict; on the current version it applies.
    assert.equal((await keep(db, jake, group, cade, [keptOp(1, 7, 0)])).results[0].status, "conflict");
    assert.equal((await keep(db, jake, group, cade, [keptOp(1, 7, saved.results[0].version)])).results[0].status, "applied");
    // The audit trail says who really typed it.
    const audit = await db.query<{ entered_by: string; strokes: number }>("select entered_by, strokes from trip_scorekeeper_entries where group_id = $1 and scored_profile_id = $2 order by created_at", [group, cade]);
    assert.deepEqual(audit.rows.map((r) => [r.entered_by === jake, r.strokes]), [[true, 6], [true, 7]]);

    await refused(keep(db, mike, group, cade, [keptOp(2)]), /Only your group's scorekeeper/);
    await refused(keep(db, jake, group, jake, [keptOp(2)]), /your own card/);
    await refused(keep(db, jake, group, cade, [{ ...keptOp(2), entry: { hole: 2, strokes: 4, putts: 2 } }]), /strokes only/);
    await refused(keep(db, jake, group, randomUUID(), [keptOp(2)]), /isn't in your group/);
  } finally { await db.close(); }
});

test("a round that isn't in Scorekeeper mode refuses the scorekeeper functions", async () => {
  const db = await scoringDatabase(CHAIN);
  try {
    const { trip, cade, jake, mike } = await tripWithPlayers(db);
    const group = (await call<{ groups: { id: string }[] }>(db, "save_trip_scoring_groups", cade, trip, 1, [ring([cade, jake, mike])])).groups[0].id;
    await call(db, "turn_on_trip_round", cade, trip, 1);
    await call(db, "start_trip_group", cade, trip, group);
    await refused(keep(db, cade, group, jake, [keptOp(1)]), /isn't a Scorekeeper round/);
    await refused(call(db, "submit_scorekeeper_group", cade, group), /isn't a Scorekeeper round/);
  } finally { await db.close(); }
});

test("the scorekeeper submits the round for the whole group; every card closes and reaches each profile", async () => {
  const { db, trip, cade, jake, mike, group } = await scorekeeperRound();
  try {
    await call(db, "set_trip_group_scorekeeper", cade, trip, group, jake);
    await call(db, "start_trip_group", jake, trip, group);
    await ops(db, jake, group, jake, all18((h) => ownOp(h)));
    await keep(db, jake, group, cade, all18((h) => keptOp(h, 5)));
    await keep(db, jake, group, mike, all18((h) => keptOp(h)).slice(0, 16));

    await refused(call(db, "submit_scorekeeper_group", mike, group), /Only your group's scorekeeper/);
    // Mike is missing 17 and 18: nothing is submitted for anyone.
    const short = await call<{ status: string; reason: string; missing: { profileId: string; holes: number[] }[] }>(db, "submit_scorekeeper_group", jake, group);
    assert.deepEqual([short.status, short.reason, short.missing], ["rejected", "incomplete", [{ profileId: mike, holes: [17, 18] }]]);
    assert.equal((await db.query<{ n: number }>("select count(*)::int n from scorecard_submissions where group_id = $1", [group])).rows[0].n, 0);

    await keep(db, jake, group, mike, [keptOp(17), keptOp(18)]);
    const done = await call<{ status: string; players: number }>(db, "submit_scorekeeper_group", jake, group);
    assert.deepEqual([done.status, done.players], ["submitted", 3]);
    const cards = await db.query<{ golfer_profile_id: string; submitted_by: string; total: number }>(
      "select golfer_profile_id, submitted_by, (select sum((h->>'strokes')::int) from jsonb_array_elements(card) h)::int total from scorecard_submissions where group_id = $1", [group]);
    assert.deepEqual(new Map(cards.rows.map((r) => [r.golfer_profile_id, [r.submitted_by === jake, r.total]])), new Map([[jake, [true, 72]], [cade, [true, 90]], [mike, [true, 72]]]));
    assert.equal((await db.query<{ n: number }>("select count(*)::int n from scoring_group_players where group_id = $1 and submitted_at is not null", [group])).rows[0].n, 3);
    // Straight into each player's profile (owner 2026-12-30).
    const rounds = await db.query<{ profile_id: string; total: number }>("select profile_id, total from player_rounds where golf_trip_id = $1", [trip]);
    assert.deepEqual(new Map(rounds.rows.map((r) => [r.profile_id, r.total])), new Map([[jake, 72], [cade, 90], [mike, 72]]));

    // Submitted is final: a second submit changes nothing, and no more scores go in.
    assert.equal((await call<{ status: string }>(db, "submit_scorekeeper_group", jake, group)).status, "already-submitted");
    await refused(keep(db, jake, group, cade, [keptOp(1, 3, 1)]), /already submitted/);
  } finally { await db.close(); }
});

test("the scorekeeper's own card still needs their stats, and putts lower than the score", async () => {
  const { db, trip, cade, jake, mike, group } = await scorekeeperRound();
  try {
    await call(db, "start_trip_group", cade, trip, group); // Cade is the default scorekeeper
    await keep(db, cade, group, jake, all18((h) => keptOp(h)));
    await keep(db, cade, group, mike, all18((h) => keptOp(h)));
    await ops(db, cade, group, cade, all18((h) => (h === 3 ? { ...ownOp(h), entry: { hole: h, strokes: 2, putts: 2, fairway: "center", green: "center" } } : ownOp(h))));
    const bad = await call<{ status: string; reason: string; holes: number[] }>(db, "submit_scorekeeper_group", cade, group);
    assert.deepEqual([bad.status, bad.reason, bad.holes], ["rejected", "inconsistent", [3]]);
  } finally { await db.close(); }
});

test("review fixes: the old switch wins, the scorekeeper's Start is the group's, a withdrawn player never blocks, a correction is resubmitted", async () => {
  const { db, trip, cade, jake, mike, group } = await scorekeeperRound();
  try {
    // An older app build flips only the old switch: the round is exactly what that switch says, and a saved Scorekeeper
    // pick is forgotten (On then Off is Individual, never a surprise Scorekeeper). The organizer picks Scorekeeper again.
    await call(db, "set_trip_attestation_required", cade, trip, 1, true);
    assert.equal((await call<Keeping>(db, "get_trip_scorekeeping", cade, trip, 1)).mode, "attesting");
    await call(db, "set_trip_attestation_required", cade, trip, 1, false);
    assert.equal((await call<Keeping>(db, "get_trip_scorekeeping", cade, trip, 1)).mode, "individual");
    assert.equal(await call(db, "set_trip_scoring_mode", cade, trip, 1, "scorekeeper"), "scorekeeper");
    assert.equal((await call<Keeping>(db, "get_trip_scorekeeping", cade, trip, 1)).mode, "scorekeeper");
    assert.deepEqual(await call(db, "trip_group_scorekeeping", group), { mode: "scorekeeper", scorekeeperId: cade });

    // Only the scorekeeper presses Start; their first score for someone else starts the whole group.
    await call(db, "start_trip_group", cade, trip, group);
    await keep(db, cade, group, jake, [keptOp(1)]);
    assert.ok((await db.query<{ started_at: string | null }>("select started_at from scoring_groups where id = $1", [group])).rows[0].started_at);

    // Mike withdrew after two holes: the round can still be submitted, and his card closes as it stands.
    await keep(db, cade, group, jake, all18((h) => keptOp(h, 4, h === 1 ? 1 : 0)));
    await keep(db, cade, group, mike, [keptOp(1), keptOp(2)]);
    await ops(db, cade, group, cade, all18((h) => ownOp(h)));
    assert.equal((await call<{ reason: string }>(db, "submit_scorekeeper_group", cade, group)).reason, "incomplete");
    await db.exec("create table if not exists public.golf_trip_withdrawals (golf_trip_id uuid not null, profile_id uuid not null)");
    await db.query("insert into golf_trip_withdrawals values ($1, $2)", [trip, mike]);
    assert.deepEqual((await call<{ status: string; players: number }>(db, "submit_scorekeeper_group", cade, group)).status, "submitted");
    assert.equal((await db.query<{ n: number }>("select count(*)::int n from scoring_group_players where group_id = $1 and submitted_at is not null", [group])).rows[0].n, 3);

    // Jake asks for a correction on hole 5; the organizer approves; his card reopens for the scorekeeper.
    await db.query("update golf_trip_rounds set play_date = current_date - 1 where golf_trip_id = $1", [trip]);
    const asked = await call<{ request: { id: string } }>(db, "request_scorecard_correction", jake, group, jake, [5], "It was a 5");
    await call(db, "decide_scorecard_correction", cade, asked.request.id, true, null);
    assert.equal((await db.query<{ submitted_at: string | null }>("select submitted_at from scoring_group_players where group_id = $1 and profile_id = $2", [group, jake])).rows[0].submitted_at, null);
    // Only the approved hole can change.
    assert.equal((await keep(db, cade, group, jake, [keptOp(6, 9, 1)])).results[0].status, "locked");
    const five = (await db.query<{ version: number }>("select version from hole_score_entries where group_id = $1 and scored_profile_id = $2 and entered_by_profile_id = $2 and hole = 5", [group, jake])).rows[0].version;
    assert.equal((await keep(db, cade, group, jake, [keptOp(5, 5, five)])).results[0].status, "applied");
    assert.equal((await call<{ status: string }>(db, "submit_scorekeeper_group", cade, group)).status, "submitted");
    const card = await db.query<{ revision: number; reopened_at: string | null; submitted_by: string }>("select revision, reopened_at, submitted_by from scorecard_submissions where group_id = $1 and golfer_profile_id = $2", [group, jake]);
    assert.deepEqual([card.rows[0].revision, card.rows[0].reopened_at, card.rows[0].submitted_by === cade], [2, null, true]);
    assert.equal((await db.query<{ status: string }>("select status from scorecard_correction_requests where id = $1", [asked.request.id])).rows[0].status, "resubmitted");
    assert.equal((await db.query<{ total: number }>("select total from player_rounds where profile_id = $1 and golf_trip_id = $2", [jake, trip])).rows[0].total, 73);
  } finally { await db.close(); }
});
