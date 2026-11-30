import { test } from "node:test";
import assert from "node:assert/strict";
import { scoringDatabase, tripWithPlayers, startScoring, call, refused } from "./tripScoringDatabase.test.ts";
import { sqlFile } from "./testDatabase.ts";

test("Trip attestation setting is organizer-only and freezes before the first score", async () => {
  const db = await scoringDatabase(["golf_trip_group_initialization.sql", "golf_trip_start_round.sql", "golf_trip_attestation_setting.sql"]);
  try {
    await db.exec(sqlFile("golf_trip_attestation_setting.sql"));
    const { trip, cade, jake, mike, stranger } = await tripWithPlayers(db);
    const initial = await db.query<{ attestation_required: boolean }>("select attestation_required from golf_trip_rounds where golf_trip_id=$1", [trip]);
    assert.equal(initial.rows[0].attestation_required, true);
    const set = (actor: string, value: boolean | null) => call<boolean>(db, "set_trip_attestation_required", actor, trip, 1, value);
    await refused(set(jake, false), /Only the organizer/);
    await refused(set(stranger, false), /Only the organizer/);
    await refused(set(cade, null), /Choose whether/);
    assert.equal(await set(cade, false), false);
    assert.equal(await set(cade, true), true);
    const group = (await startScoring(db, cade, trip, [{ players: [
      { profileId: cade, attesterProfileId: jake, side: null }, { profileId: jake, attesterProfileId: mike, side: null }, { profileId: mike, attesterProfileId: cade, side: null },
    ] }])).groups[0].id;
    await call(db, "start_trip_group", jake, trip, group);
    await refused(set(cade, false), /after the round starts/);
    const after = await db.query<{ attestation_required: boolean }>("select attestation_required from golf_trip_rounds where golf_trip_id=$1", [trip]);
    assert.equal(after.rows[0].attestation_required, true);
  } finally { await db.close(); }
});
