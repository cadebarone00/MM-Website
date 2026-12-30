import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { profile, sqlFile } from "./testDatabase.ts";
import { call, ops, refused, scoringDatabase, tripWithPlayers } from "./tripScoringDatabase.test.ts";

// REAL database tests (PGlite) for supabase/golf_trip_shared_ball.sql: Cade + Jake share a ball against Mike + Drew.
const CHAIN = ["golf_trip_momentum.sql", "golf_trip_round_pars.sql", "golf_trip_group_initialization.sql", "golf_trip_start_round.sql", "golf_trip_attestation_setting.sql",
  "golf_trip_optional_attestation_submission.sql", "golf_trip_round_moments.sql", "golf_trip_submit_both_green.sql", "golf_trip_organizer_score_edits.sql", "golf_trip_scorekeeper.sql", "golf_trip_shared_ball.sql"];
type Entry = { scoredProfileId: string; enteredByProfileId: string; hole: number; strokes: number | null; putts: number | null };
type Saved = { results: { status: string; version: number }[]; scoring: { entries: Entry[]; groups: { players: { profileId: string; submittedAt: string | null }[] }[] } };
const FORMAT = "Alternate Shot";
const op = (hole: number, strokes: number | null, baseVersion = 0) => ({ opId: randomUUID(), baseVersion, supersedes: [], clientUpdatedAt: new Date().toISOString(), entry: { hole, strokes } });
const card = (strokes: number) => Array.from({ length: 18 }, (_, i) => op(i + 1, strokes));
const pg = (ids: string[] | null) => (ids ? `{${ids.join(",")}}` : null);
const save = (db: PGlite, who: string, group: string, side: string[], keeper: string[] | null, list: unknown[]) => call<Saved>(db, "save_trip_ball_ops", who, group, FORMAT, pg(side), pg(keeper), list);
const submit = (db: PGlite, who: string, group: string, side: string[], keeps: string[] | null = null, keptBy: string[] | null = null) =>
  call<{ status: string; reason?: string; holes?: number[] }>(db, "submit_trip_ball_side", who, group, FORMAT, pg(side), pg(keeps), pg(keptBy));

async function ballRound(mode: string) {
  const db = await scoringDatabase(CHAIN);
  const people = await tripWithPlayers(db);
  const { trip, cade, jake, mike } = people;
  const drew = await profile(db, "drew");
  await db.query("insert into golf_trip_members (golf_trip_id, profile_id, display_name, role, invitation_status) values ($1, $2, 'Drew', 'member', 'accepted')", [trip, drew]);
  await call(db, "set_trip_scoring_mode", cade, trip, 1, mode);
  const ids = [cade, jake, mike, drew];
  const group = (await call<{ groups: { id: string }[] }>(db, "save_trip_scoring_groups", cade, trip, 1, [{ players: ids.map((id, i) => ({ profileId: id, attesterProfileId: ids[(i + 1) % 4], side: null })) }])).groups[0].id;
  await call(db, "turn_on_trip_round", cade, trip, 1);
  return { db, ...people, drew, group, a: [cade, jake], b: [mike, drew] };
}
const own = (saved: Saved, who: string, hole = 1) => saved.scoring.entries.find((e) => e.scoredProfileId === who && e.enteredByProfileId === who && e.hole === hole)?.strokes;

test("one player enters the side's score, both partners get it, and the partner can only look until Hand Over", async () => {
  const { db, trip, cade, jake, mike, stranger, group, a, b } = await ballRound("individual");
  try {
    await db.exec(sqlFile("golf_trip_shared_ball.sql")); // installs twice
    await refused(save(db, cade, group, a, null, [op(1, 5)]), /Start the round first/);
    await call(db, "start_trip_group", cade, trip, group);
    const first = op(1, 5);
    const saved = await save(db, cade, group, a, null, [first]);
    assert.equal(own(saved, cade), 5);
    assert.equal(own(saved, jake), 5, "the partner has the same score");
    assert.equal((await save(db, cade, group, a, null, [first])).results[0].status, "duplicate");
    assert.equal((await save(db, cade, group, a, null, [op(1, 6)])).results[0].status, "conflict");
    // Read only: the partner, the other side and a stranger.
    await refused(save(db, jake, group, a, null, [op(2, 4)]), /Someone else is keeping/);
    await refused(save(db, mike, group, a, null, [op(2, 4)]), /Someone else is keeping/);
    await refused(save(db, stranger, group, a, null, [op(2, 4)]), /Group not found/);
    // An older app typing into one partner's own card is stopped, so partners can't end up with different numbers.
    await refused(ops(db, jake, group, jake, [op(3, 4)]), /shares one score/);
    // Hand Over: the partner takes over (a dead phone), the scores stay, and now Cade only looks.
    await refused(call(db, "set_trip_ball_editor", mike, trip, group, pg(a), mike), /Only your side/);
    await refused(call(db, "set_trip_ball_editor", cade, trip, group, pg(a), mike), /on that side/);
    assert.equal(await call(db, "set_trip_ball_editor", jake, trip, group, pg(a), jake), jake);
    await refused(save(db, cade, group, a, null, [op(2, 4)]), /Someone else is keeping/);
    const after = await save(db, jake, group, a, null, [op(2, 4)]);
    assert.deepEqual([own(after, cade, 1), own(after, cade, 2), own(after, jake, 1), own(after, jake, 2)], [5, 4, 5, 4]);
    // The organizer (Cade) can switch the other side's too.
    assert.equal(await call(db, "set_trip_ball_editor", cade, trip, group, pg(b), b[1]), b[1]);
  } finally { await db.close(); }
});

test("Individual: one submit closes both partners' cards, saved under the real format and never counting for a handicap", async () => {
  const { db, trip, cade, jake, group, a, b } = await ballRound("individual");
  try {
    await db.query("update golf_trip_rounds set momentum_pars = $1::integer[] where golf_trip_id = $2", [`{${Array(18).fill(4).join(",")}}`, trip]);
    await call(db, "start_trip_group", cade, trip, group);
    await save(db, cade, group, a, null, card(5).slice(0, 17));
    const early = await submit(db, cade, group, a);
    assert.deepEqual([early.status, early.reason, early.holes], ["rejected", "incomplete", [18]]);
    await save(db, cade, group, a, null, [op(18, 5)]);
    await refused(submit(db, jake, group, a), /Only the player keeping/);
    assert.equal((await submit(db, cade, group, a)).status, "submitted");
    assert.equal((await submit(db, cade, group, a)).status, "already-submitted");
    const open = await db.query<{ profile_id: string }>("select profile_id from scoring_group_players where group_id = $1 and submitted_at is null", [group]);
    assert.deepEqual(open.rows.map((r) => r.profile_id).sort(), [...b].sort(), "only the other side is still open");
    const rounds = await db.query<{ profile_id: string; format: string; counts_for_handicap: boolean; differential: number | null; total: number }>("select profile_id, format, counts_for_handicap, differential, total from player_rounds");
    assert.deepEqual(rounds.rows.map((r) => r.profile_id).sort(), [cade, jake].sort());
    for (const r of rounds.rows) assert.deepEqual([r.format, r.counts_for_handicap, r.differential, r.total], [FORMAT, false, null, 90]);
    await refused(save(db, cade, group, a, null, [op(1, 4, 1)]), /already submitted/);
    // The organizer's change lands on both partners, before or after submitting.
    await call(db, "organizer_set_trip_ball_hole", cade, trip, group, pg(a), null, 1, 3);
    assert.deepEqual((await db.query<{ total: number; format: string }>("select total, format from player_rounds")).rows, [{ total: 88, format: FORMAT }, { total: 88, format: FORMAT }]);
    await refused(call(db, "organizer_set_trip_ball_hole", jake, trip, group, pg(a), null, 1, 2), /Only the organizer/);
  } finally { await db.close(); }
});

test("Attesting: each side also keeps the other's score, and both must match both ways to submit", async () => {
  const { db, trip, cade, mike, drew, group, a, b } = await ballRound("attesting");
  try {
    await call(db, "start_trip_group", cade, trip, group);
    await call(db, "start_trip_group", mike, trip, group);
    await save(db, cade, group, a, null, card(5));
    const waiting = await submit(db, cade, group, a, b, b);
    assert.equal(waiting.reason, "mismatch");
    await refused(save(db, drew, group, a, b, [op(1, 5)]), /Someone else is keeping/);
    await save(db, mike, group, b, null, card(6));
    await save(db, mike, group, a, b, [op(1, 4), ...card(5).slice(1)]); // Mike has them down for a 4 on hole 1
    const wrong = await save(db, cade, group, b, a, card(6));
    assert.equal(own(wrong, cade), 5, "the other side's copy never replaces the side's own score");
    assert.equal(own(wrong, drew), 6);
    assert.deepEqual((await submit(db, cade, group, a, b, b)).holes, [1]);
    const copy = wrong.scoring.entries.find((e) => e.scoredProfileId === cade && e.enteredByProfileId === mike && e.hole === 1) as Entry & { version: number };
    await save(db, mike, group, a, b, [op(1, 5, copy.version)]);
    assert.equal((await submit(db, cade, group, a, b, b)).status, "submitted");
    assert.equal((await submit(db, mike, group, b, a, a)).status, "submitted");
    assert.equal((await db.query("select 1 from scoring_group_players where group_id = $1 and submitted_at is null", [group])).rows.length, 0);
  } finally { await db.close(); }
});

test("Scorekeeper: one player enters every side and submits for the whole group; nobody else can", async () => {
  const { db, trip, cade, jake, mike, group, a, b } = await ballRound("scorekeeper");
  try {
    await call(db, "set_trip_group_scorekeeper", cade, trip, group, jake);
    await call(db, "start_trip_group", jake, trip, group);
    await refused(save(db, cade, group, a, null, card(5)), /Someone else is keeping/);
    await save(db, jake, group, a, null, card(5));
    await save(db, jake, group, b, null, card(6));
    await refused(call(db, "set_trip_ball_editor", mike, trip, group, pg(b), mike), /scorekeeper enters every score/);
    assert.equal((await submit(db, jake, group, [...a, ...b])).status, "submitted");
    assert.equal((await db.query("select 1 from scoring_group_players where group_id = $1 and submitted_at is null", [group])).rows.length, 0);
  } finally { await db.close(); }
});

test("a 4-Ball team (one side, nobody to attest) scores and submits on its own; an own ball round is untouched", async () => {
  const { db, trip, cade, drew, group, a, b } = await ballRound("attesting");
  try {
    await call(db, "start_trip_group", cade, trip, group);
    const saved = await save(db, cade, group, [...a, ...b], null, card(4));
    assert.equal(own(saved, drew, 18), 4);
    assert.equal((await submit(db, cade, group, [...a, ...b])).status, "submitted");
  } finally { await db.close(); }
  const plain = await ballRound("individual");
  try {
    await call(plain.db, "start_trip_group", plain.cade, plain.trip, plain.group);
    const mine = { ...op(1, 5), entry: { hole: 1, strokes: 5, putts: 2, fairway: "center", green: "center" } };
    assert.equal((await ops(plain.db, plain.cade, plain.group, plain.cade, [mine])).results[0].status, "applied");
  } finally { await plain.db.close(); }
});
