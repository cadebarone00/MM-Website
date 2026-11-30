import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { scoringDatabase, tripWithPlayers, startScoring, call, refused, ops, submit } from "./tripScoringDatabase.test.ts";

const scoreOps = () => Array.from({ length: 18 }, (_, i) => ({ opId: randomUUID(), baseVersion: 0, supersedes: [], clientUpdatedAt: new Date().toISOString(),
  entry: { hole: i + 1, strokes: 4, putts: 2, fairway: "center", green: "center" } }));
const attest = (hole: number) => ({ opId: randomUUID(), baseVersion: 0, supersedes: [], clientUpdatedAt: new Date().toISOString(), entry: { hole, strokes: 4 } });

test("optional Trip attestation: independent submission and approved correction save to Profile", async () => {
  const db = await scoringDatabase(["golf_trip_momentum.sql", "golf_trip_round_pars.sql", "golf_trip_group_initialization.sql", "golf_trip_start_round.sql", "golf_trip_attestation_setting.sql", "golf_trip_attestation_reader.sql", "golf_trip_optional_attestation_submission.sql"]);
  try {
    const { trip, cade, jake, mike } = await tripWithPlayers(db);
    await call(db, "set_trip_attestation_required", cade, trip, 1, false);
    const read = await call<{ attestationRequired: boolean }>(db, "get_trip_round_scoring", cade, trip, 1);
    assert.equal(read.attestationRequired, false);
    const group = (await startScoring(db, cade, trip, [{ players: [
      { profileId: cade, attesterProfileId: jake, side: null }, { profileId: jake, attesterProfileId: mike, side: null }, { profileId: mike, attesterProfileId: cade, side: null },
    ] }])).groups[0].id;
    await call(db, "start_trip_group", jake, trip, group);
    await refused(ops(db, mike, group, jake, [attest(1)]), /does not use attestation/);
    const recorded = (await ops(db, jake, group, jake, scoreOps())).scoring;
    const version = recorded.entries.filter(e => e.scoredProfileId === jake && e.enteredByProfileId === jake).reduce((sum, e) => sum + e.version, 0);
    assert.equal((await submit(db, jake, group, jake, version - 1)).reason, "stale");
    assert.equal((await submit(db, jake, group, jake, version)).status, "submitted");
    const published = await db.query<{ count: number }>("select count(*)::int count from player_rounds where profile_id=$1", [jake]);
    assert.equal(published.rows[0].count, 1);
    await db.query("update golf_trip_rounds set play_date = current_date - 1 where golf_trip_id=$1", [trip]);
    const correction = await call<{ request: { id: string } }>(db, "request_scorecard_correction", jake, group, jake, [1], "Correct a score");
    await call(db, "decide_scorecard_correction", cade, correction.request.id, true, null);
    const current = await call<{ entries: { scoredProfileId: string; enteredByProfileId: string; hole: number; version: number }[] }>(db, "get_trip_round_scoring", jake, trip, 1);
    const first = current.entries.find(e => e.scoredProfileId === jake && e.enteredByProfileId === jake && e.hole === 1)!;
    const change = { ...scoreOps()[0], baseVersion: first.version, entry: { hole: 1, strokes: 5, putts: 2, fairway: "center", green: "center" } };
    const updated = (await ops(db, jake, group, jake, [change])).scoring;
    const next = updated.entries.filter(e => e.scoredProfileId === jake && e.enteredByProfileId === jake).reduce((sum, e) => sum + e.version, 0);
    assert.equal((await submit(db, jake, group, jake, next)).status, "submitted");
    const rows = await db.query<{ count: number }>("select count(*)::int count from player_rounds where profile_id=$1", [jake]);
    assert.equal(rows.rows[0].count, 1, "correction updates the same Profile round");
    const card = await db.query<{ total: number; strokes: number; putts: number }>("select total, (holes->0->>'strokes')::int strokes, (holes->0->>'putts')::int putts from player_rounds where profile_id=$1", [jake]);
    assert.deepEqual(card.rows[0], { total: 73, strokes: 5, putts: 2 });
  } finally { await db.close(); }
});


test("optional Trip attestation: required rounds still reject missing or mismatched attestation", async () => {
  const db = await scoringDatabase(["golf_trip_momentum.sql", "golf_trip_round_pars.sql", "golf_trip_group_initialization.sql", "golf_trip_start_round.sql", "golf_trip_attestation_setting.sql", "golf_trip_optional_attestation_submission.sql"]);
  try {
    const { trip, cade, jake, mike } = await tripWithPlayers(db);
    const group = (await startScoring(db, cade, trip, [{ players: [
      { profileId: cade, attesterProfileId: jake, side: null }, { profileId: jake, attesterProfileId: mike, side: null }, { profileId: mike, attesterProfileId: cade, side: null },
    ] }])).groups[0].id;
    await call(db, "start_trip_group", jake, trip, group);
    const own = (await ops(db, jake, group, jake, scoreOps())).scoring;
    const ownVersion = own.entries.filter(e => e.scoredProfileId === jake).reduce((sum, e) => sum + e.version, 0);
    assert.equal((await submit(db, jake, group, jake, ownVersion)).reason, "mismatch");
    const attested = (await ops(db, mike, group, jake, Array.from({ length: 18 }, (_, i) => attest(i + 1)))).scoring;
    const totalVersion = attested.entries.filter(e => e.scoredProfileId === jake).reduce((sum, e) => sum + e.version, 0);
    assert.equal((await submit(db, jake, group, jake, totalVersion)).status, "submitted");
  } finally { await db.close(); }
});
