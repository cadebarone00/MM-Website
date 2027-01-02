import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sqlFile } from "./testDatabase.ts";
import { scoringDatabase, tripWithPlayers, startScoring, call, ops } from "./tripScoringDatabase.test.ts";

// REAL database test (PGlite) for supabase/golf_trip_momentum_all_rounds.sql (owner 2027-01-02): the feed's hole-in-one
// line comes from rounds without attesting too, as soon as the score goes in.

const CHAIN = ["golf_trip_momentum.sql", "golf_trip_round_pars.sql", "golf_trip_group_initialization.sql", "golf_trip_start_round.sql", "golf_trip_attestation_setting.sql"];
const ace = (hole: number) => [{ opId: randomUUID(), baseVersion: 0, supersedes: [], clientUpdatedAt: new Date().toISOString(), entry: { hole, strokes: 1 } }];
const aces = async (db: Awaited<ReturnType<typeof scoringDatabase>>) => (await db.query("select subject_name from trip_momentum_events where cause = 'hole_in_one' and withdrawn_at is null")).rows.length;

test("a round without attesting: the ace is in the feed at once; an attesting round still waits for the attester", async () => {
  const db = await scoringDatabase(CHAIN);
  try {
    await db.exec(sqlFile("golf_trip_momentum_all_rounds.sql"));
    await db.exec(sqlFile("golf_trip_momentum_all_rounds.sql")); // safe to run twice
    const { trip, cade, jake, mike } = await tripWithPlayers(db);
    const group = (await startScoring(db, cade, trip, [{ players: [
      { profileId: cade, attesterProfileId: jake, side: null }, { profileId: jake, attesterProfileId: mike, side: null }, { profileId: mike, attesterProfileId: cade, side: null },
    ] }])).groups[0].id;
    await call(db, "start_trip_group", jake, trip, group);

    await ops(db, jake, group, jake, ace(3));
    assert.equal(await aces(db), 0, "attesting: nobody has confirmed it yet");
    await ops(db, mike, group, jake, ace(3));
    assert.equal(await aces(db), 1, "the attester agrees");

    await db.query("update golf_trip_rounds set attestation_required = false");
    await ops(db, jake, group, jake, ace(5));
    assert.equal(await aces(db), 2, "not attesting: counts as soon as it goes in");
  } finally { await db.close(); }
});
