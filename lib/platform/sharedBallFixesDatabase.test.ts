import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { profile, sqlFile } from "./testDatabase.ts";
import { call, scoringDatabase, tripWithPlayers } from "./tripScoringDatabase.test.ts";

// REAL database tests (PGlite) for supabase/golf_trip_shared_ball_fixes.sql (review 2026-12-31).
// Cade + Jake share a ball against Mike + Drew, in an Attesting round.
const BEFORE = ["golf_trip_momentum.sql", "golf_trip_round_pars.sql", "golf_trip_group_initialization.sql", "golf_trip_start_round.sql", "golf_trip_attestation_setting.sql",
  "golf_trip_optional_attestation_submission.sql", "golf_trip_round_moments.sql", "golf_trip_submit_both_green.sql", "golf_trip_organizer_score_edits.sql", "golf_trip_scorekeeper.sql", "golf_trip_shared_ball.sql"];
const FIXES = "golf_trip_shared_ball_fixes.sql";
const FORMAT = "Alternate Shot";
type Entry = { scoredProfileId: string; enteredByProfileId: string; hole: number; strokes: number | null };
type Saved = { results: { status: string }[]; scoring: { entries: Entry[] } };
type Submit = { status: string; reason?: string; holes?: number[] };
const op = (hole: number, strokes: number) => ({ opId: randomUUID(), baseVersion: 0, supersedes: [], clientUpdatedAt: new Date().toISOString(), entry: { hole, strokes } });
const holes = (from: number, to: number, strokes: number) => Array.from({ length: to - from + 1 }, (_, i) => op(from + i, strokes));
const pg = (ids: string[] | null) => (ids ? `{${ids.join(",")}}` : null);
const save = (db: PGlite, who: string, group: string, side: string[], keeper: string[] | null, list: unknown[]) => call<Saved>(db, "save_trip_ball_ops", who, group, FORMAT, pg(side), pg(keeper), list);
const submit = (db: PGlite, who: string, group: string, side: string[], keeps: string[] | null, keptBy: string[] | null) =>
  call<Submit>(db, "submit_trip_ball_side", who, group, FORMAT, pg(side), pg(keeps), pg(keptBy));
const open = async (db: PGlite, group: string) => (await db.query("select 1 from scoring_group_players where group_id = $1 and submitted_at is null", [group])).rows.length;

async function attestingRound(withFixes: boolean) {
  const db = await scoringDatabase(withFixes ? [...BEFORE, FIXES] : BEFORE);
  const people = await tripWithPlayers(db);
  const { trip, cade, jake, mike } = people;
  const drew = await profile(db, "drew");
  await db.query("insert into golf_trip_members (golf_trip_id, profile_id, display_name, role, invitation_status) values ($1, $2, 'Drew', 'member', 'accepted')", [trip, drew]);
  await call(db, "set_trip_scoring_mode", cade, trip, 1, "attesting");
  const ids = [cade, jake, mike, drew];
  const group = (await call<{ groups: { id: string }[] }>(db, "save_trip_scoring_groups", cade, trip, 1, [{ players: ids.map((id, i) => ({ profileId: id, attesterProfileId: ids[(i + 1) % 4], side: null })) }])).groups[0].id;
  await call(db, "turn_on_trip_round", cade, trip, 1);
  await call(db, "start_trip_group", cade, trip, group);
  await call(db, "start_trip_group", mike, trip, group);
  // The two columns the check reads from supabase/golf_trip_withdrawals.sql (the full file needs more of the chain).
  await db.exec("create table if not exists public.golf_trip_withdrawals (golf_trip_id uuid not null, profile_id uuid not null)");
  return { db, ...people, drew, group, a: [cade, jake], b: [mike, drew] };
}

/** Side A plays 9 holes and Jake withdraws; side B finishes all 18 and kept A's score for those 9. */
async function jakeWithdrawsAtTheTurn(withFixes: boolean) {
  const round = await attestingRound(withFixes);
  const { db, trip, cade, jake, mike, group, a, b } = round;
  await save(db, cade, group, a, null, holes(1, 9, 5));  // A's own score, 9 holes
  await save(db, mike, group, a, b, holes(1, 9, 5));     // B's copy of A, the same 9
  await save(db, mike, group, b, null, holes(1, 18, 4)); // B's own score, all 18
  await save(db, cade, group, b, a, holes(1, 9, 4));     // A's copy of B, 9 holes
  await db.query("insert into golf_trip_withdrawals values ($1, $2)", [trip, jake]);
  return round;
}

test("before the fix: a withdrawal on one side leaves BOTH sides unable to submit", async () => {
  const { db, cade, mike, group, a, b } = await jakeWithdrawsAtTheTurn(false);
  try {
    assert.equal((await submit(db, mike, group, b, a, a)).reason, "mismatch", "the blameless side is stuck: the side that stopped also stopped keeping its card");
    assert.equal((await submit(db, cade, group, a, b, b)).reason, "incomplete");
  } finally { await db.close(); }
});

test("a withdrawal no longer blocks either side: the full card goes in, and the stopped side closes as it stands", async () => {
  const { db, cade, jake, mike, drew, group, a, b } = await jakeWithdrawsAtTheTurn(true);
  try {
    await db.exec(sqlFile(FIXES)); // installs twice
    assert.equal((await submit(db, mike, group, b, a, a)).status, "submitted", "the side that finished submits");
    assert.equal((await submit(db, cade, group, a, b, b)).status, "submitted", "the side that stopped closes as it stands");
    assert.equal(await open(db, group), 0, "every seat is closed, so the round can finish");
    const cards = await db.query<{ golfer_profile_id: string; n: number }>("select golfer_profile_id, (select count(*) from jsonb_array_elements(card) h where h->>'strokes' is not null)::int as n from scorecard_submissions where group_id = $1", [group]);
    const size = Object.fromEntries(cards.rows.map((r) => [r.golfer_profile_id, r.n]));
    assert.deepEqual([size[cade], size[jake], size[mike], size[drew]], [9, 9, 18, 18], "holes with a score on each saved card");
  } finally { await db.close(); }
});

test("with nobody withdrawn the rules are unchanged: every hole, and both copies must match", async () => {
  const { db, cade, mike, group, a, b } = await attestingRound(true);
  try {
    await save(db, cade, group, a, null, holes(1, 17, 5));
    assert.deepEqual((await submit(db, cade, group, a, b, b)).holes, [18], "incomplete");
    await save(db, cade, group, a, null, [op(18, 5)]);
    await save(db, mike, group, a, b, [op(1, 4), ...holes(2, 18, 5)]); // B has A down for a 4 on hole 1
    await save(db, mike, group, b, null, holes(1, 18, 4));
    await save(db, cade, group, b, a, holes(1, 17, 4));               // A never entered B's hole 18
    const mine = await submit(db, cade, group, a, b, b);
    assert.deepEqual([mine.reason, mine.holes], ["mismatch", [1]]);
    const theirs = await submit(db, mike, group, b, a, a);
    assert.deepEqual([theirs.reason, theirs.holes], ["mismatch", [18]], "B's own card against A's copy of it");
  } finally { await db.close(); }
});

test("the organizer's hole edit also writes the copy the other side keeps, even when that side never entered the hole", async () => {
  const { db, trip, cade, jake, mike, group, a, b } = await attestingRound(true);
  try {
    await save(db, cade, group, a, null, holes(1, 18, 5));
    await save(db, mike, group, a, b, holes(2, 18, 5)); // B never entered A's hole 1
    await save(db, mike, group, b, null, holes(1, 18, 4));
    await save(db, cade, group, b, a, holes(1, 18, 4));
    assert.deepEqual((await submit(db, cade, group, a, b, b)).holes, [1], "A is stuck on hole 1");
    await call(db, "organizer_set_trip_ball_hole", cade, trip, group, pg(a), mike, 1, 6); // Cade is the organizer
    const rows = await db.query<{ scored_profile_id: string; entered_by_profile_id: string; strokes: number }>(
      "select scored_profile_id, entered_by_profile_id, strokes from hole_score_entries where group_id = $1 and hole = 1 and scored_profile_id = any ($2::uuid[])", [group, pg(a)]);
    const at = (scored: string, by: string) => rows.rows.find((r) => r.scored_profile_id === scored && r.entered_by_profile_id === by)?.strokes;
    assert.deepEqual([at(cade, cade), at(jake, jake), at(cade, mike), at(jake, mike)], [6, 6, 6, 6]);
    assert.equal((await submit(db, cade, group, a, b, b)).status, "submitted");
  } finally { await db.close(); }
});
