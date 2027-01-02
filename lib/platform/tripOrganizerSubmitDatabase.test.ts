import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sqlFile } from "./testDatabase.ts";
import { scoringDatabase, tripWithPlayers, startScoring, call, ops } from "./tripScoringDatabase.test.ts";

// REAL database test (PGlite) for supabase/golf_trip_organizer_submit.sql (owner 2027-01-02): the organizer turns in a
// player's card for them once every hole has a score.

const CHAIN = ["golf_trip_momentum.sql", "golf_trip_round_pars.sql", "golf_trip_group_initialization.sql", "golf_trip_start_round.sql",
  "golf_trip_attestation_setting.sql", "golf_trip_optional_attestation_submission.sql", "golf_trip_submit_both_green.sql", "golf_trip_organizer_submit.sql"];
const at = () => new Date().toISOString();
const holes = (count: number) => Array.from({ length: count }, (_, i) => ({ opId: randomUUID(), baseVersion: 0, supersedes: [], clientUpdatedAt: at(), entry: { hole: i + 1, strokes: 4 } }));
const orgSubmit = async (db: Awaited<ReturnType<typeof scoringDatabase>>, who: string, trip: string, group: string, golfer: string) =>
  (await db.query<{ r: { status: string; reason?: string; holes?: number[] } }>("select organizer_submit_trip_scorecard($1,$2,$3,$4) r", [who, trip, group, golfer])).rows[0].r;

test("submit for them: only the organizer, only with every hole scored, once", async () => {
  const db = await scoringDatabase(CHAIN);
  try {
    await db.exec(sqlFile("golf_trip_organizer_submit.sql")); // safe to run twice
    const { trip, cade, jake, mike } = await tripWithPlayers(db);
    const group = (await startScoring(db, cade, trip, [{ players: [
      { profileId: cade, attesterProfileId: jake, side: null }, { profileId: jake, attesterProfileId: mike, side: null }, { profileId: mike, attesterProfileId: cade, side: null },
    ] }])).groups[0].id;
    await call(db, "start_trip_group", jake, trip, group);
    await ops(db, jake, group, jake, holes(17));

    // A player can't use it, even for their own card.
    await assert.rejects(orgSubmit(db, jake, trip, group, jake), /Only the organizer/);
    // Hole 18 is still empty.
    assert.deepEqual(await orgSubmit(db, cade, trip, group, jake), { status: "rejected", reason: "incomplete", holes: [18] });

    await ops(db, jake, group, jake, holes(18).slice(17));
    // No attester has kept Jake's card: the organizer's press is the check.
    assert.equal((await orgSubmit(db, cade, trip, group, jake)).status, "submitted");
    assert.equal((await orgSubmit(db, cade, trip, group, jake)).status, "already-submitted");
    const row = (await db.query<{ submitted_by: string }>("select submitted_by from scorecard_submissions where group_id = $1 and golfer_profile_id = $2", [group, jake])).rows[0];
    assert.equal(row.submitted_by, cade, "logged as the organizer's");
    assert.ok((await db.query("select 1 from scoring_group_players where group_id = $1 and profile_id = $2 and submitted_at is not null", [group, jake])).rows.length);
  } finally { await db.close(); }
});
