import { test } from "node:test";
import assert from "node:assert/strict";
import { profile, sqlFile } from "./testDatabase.ts";
import { scoringDatabase, tripWithPlayers, startScoring, call, refused } from "./tripScoringDatabase.test.ts";

test("reviewed regroup preserves unchanged groups and rejects stale or started rounds", async () => {
  const db = await scoringDatabase(["golf_trip_group_initialization.sql", "golf_trip_start_round.sql"]);
  try {
    await db.exec("alter table scoring_groups add column start_hole integer not null default 1");
    await db.exec(sqlFile("golf_trip_regroup.sql"));
    await db.exec(sqlFile("golf_trip_regroup.sql"));
    const { trip, cade, jake, mike } = await tripWithPlayers(db);
    const fourth = await profile(db, "fourth");
    await db.query("insert into golf_trip_members (golf_trip_id,profile_id,display_name,role,invitation_status) values ($1,$2,'Fourth','member','accepted')", [trip, fourth]);
    const pair = (a: string, b: string) => ({ players: [{ profileId: a, attesterProfileId: b, side: null }, { profileId: b, attesterProfileId: a, side: null }] });
    const initial = await startScoring(db, cade, trip, [pair(cade, jake), pair(mike, fourth)]);
    await db.query("update scoring_groups set start_hole=7 where id=$1", [initial.groups[0].id]);
    const snapshot = async () => (await db.query<{ value: unknown }>(`select coalesce(jsonb_agg(jsonb_build_object('id',g.id,'number',g.group_number,'startHole',g.start_hole,
      'players',(select jsonb_agg(jsonb_build_object('profileId',p.profile_id,'attesterProfileId',p.attester_profile_id,'side',p.side) order by p.play_order) from scoring_group_players p where p.group_id=g.id)) order by g.group_number),'[]'::jsonb) value from scoring_groups g where g.golf_trip_id=$1`, [trip])).rows[0].value;
    const expected = await snapshot();
    const plan = [{ existingGroupId: initial.groups[0].id, ...pair(cade, jake) }, { existingGroupId: initial.groups[1].id, ...pair(mike, fourth) }];
    await refused(call(db, "apply_trip_regroup", jake, trip, 1, expected, plan), /Only the organizer/);
    await refused(call(db, "apply_trip_regroup", cade, trip, 1, [], plan), /changed since the review/);
    await call(db, "apply_trip_regroup", cade, trip, 1, expected, plan);
    const preserved = await db.query<{ id: string; start_hole: number }>("select id,start_hole from scoring_groups where id=$1", [initial.groups[0].id]);
    assert.equal(preserved.rows[0].start_hole, 7);
    const fifth = await profile(db, "fifth");
    await db.query("insert into golf_trip_members (golf_trip_id,profile_id,display_name,role,invitation_status) values ($1,$2,'Fifth','member','accepted')", [trip, fifth]);
    await refused(call(db, "apply_trip_regroup", cade, trip, 1, await snapshot(), plan), /roster changed/);
    const refreshed = [{ existingGroupId: initial.groups[0].id, ...pair(cade, jake) }, { existingGroupId: null, players: [
      { profileId: mike, attesterProfileId: fourth, side: null }, { profileId: fourth, attesterProfileId: fifth, side: null }, { profileId: fifth, attesterProfileId: mike, side: null },
    ] }];
    await call(db, "apply_trip_regroup", cade, trip, 1, await snapshot(), refreshed);
    const groups = await db.query<{ id: string; start_hole: number }>("select id,start_hole from scoring_groups where golf_trip_id=$1 order by group_number", [trip]);
    assert.equal(groups.rows[0].id, initial.groups[0].id);
    assert.equal(groups.rows[0].start_hole, 7);
    assert.notEqual(groups.rows[1].id, initial.groups[1].id);
    await call(db, "start_trip_group", cade, trip, initial.groups[0].id);
    await refused(call(db, "apply_trip_regroup", cade, trip, 1, expected, plan), /after the round starts/);
  } finally { await db.close(); }
});
