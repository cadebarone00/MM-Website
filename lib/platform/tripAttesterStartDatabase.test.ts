import { test } from "node:test";
import assert from "node:assert/strict";
import { scoringDatabase, tripWithPlayers, startScoring, call, refused } from "./tripScoringDatabase.test.ts";

test("attester assignment locks when a group starts even before a score is entered", async () => {
  const db = await scoringDatabase(["golf_trip_group_initialization.sql", "golf_trip_start_round.sql", "golf_trip_attester_assignments.sql"]);
  try {
    const { trip, cade, jake, mike } = await tripWithPlayers(db);
    const group = (await startScoring(db, cade, trip, [{ players: [
      { profileId: cade, attesterProfileId: jake, side: null }, { profileId: jake, attesterProfileId: mike, side: null }, { profileId: mike, attesterProfileId: cade, side: null },
    ] }])).groups[0].id;
    const assignments = [{ playerId: cade, attesterId: mike }, { playerId: jake, attesterId: cade }, { playerId: mike, attesterId: jake }];
    await call(db, "set_trip_group_attesters", cade, trip, 1, group, assignments);
    await call(db, "start_trip_group", cade, trip, group);
    await refused(call(db, "set_trip_group_attesters", cade, trip, 1, group, assignments), /after scoring starts/);
    const saved = await call<{ groups: { players: { attesterProfileId: string }[] }[]; entries: unknown[] }>(db, "get_trip_round_scoring", cade, trip, 1);
    assert.deepEqual(saved.groups[0].players.map(p => p.attesterProfileId), [mike, cade, jake]);
    assert.equal(saved.entries.length, 0);
  } finally { await db.close(); }
});
