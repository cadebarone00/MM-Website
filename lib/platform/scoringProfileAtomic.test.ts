import { test } from "node:test";
import assert from "node:assert/strict";
import { database, profile, sqlFile } from "./testDatabase.ts";

test("profile publication failure rolls back event submission; retry saves exactly once", async () => {
  const db = await database();
  try {
    for (const file of ["golf_trips.sql", "golf_trip_invitations.sql", "golf_trip_flights.sql", "golf_trip_scoring.sql", "golf_trip_scoring_fix_groups.sql", "golf_trip_scoring_realtime.sql", "golf_trip_scoring_offline.sql", "golf_trip_scoring_submission.sql", "player_rounds.sql", "golf_trip_scoring_corrections.sql", "golf_trip_momentum.sql", "golf_trip_round_pars.sql", "tournament_codes.sql", "leagues.sql", "rounds_everywhere.sql", "scoring_profile_atomic.sql", "scoring_profile_atomic.sql"]) await db.exec(sqlFile(file));
    const user = await profile(db, "scoretest");
    const setup = { course: { name: "Test", place: "", par: Array(18).fill(4), strokeIndex: Array.from({ length: 18 }, (_, i) => i + 1) }, tee: { name: "Blue", rating: 72, slope: 113 } };
    const result = await db.query<{ r: { id: string } }>("select create_code_tournament($1, 'Test event', 'Gross', true, null, $2::jsonb) r", [user, JSON.stringify([{ setup, date: "2026-11-01" }])]);
    const id = result.rows[0].r.id;
    for (let hole = 1; hole <= 18; hole++) await db.query("select set_code_tournament_strokes($1, $2, 1, $3, 4)", [user, id, hole]);
    await db.exec("create function fail_round_insert() returns trigger language plpgsql as $$ begin raise exception 'profile unavailable'; end $$; create trigger simulate_profile_failure before insert on player_rounds for each row execute function fail_round_insert()");
    await assert.rejects(db.query("select submit_code_tournament_card($1, $2, 1)", [user, id]), /profile unavailable/);
    const before = await db.query<{ cards: number; rounds: number }>("select (select count(*)::int from code_tournament_cards) cards, (select count(*)::int from player_rounds) rounds");
    assert.deepEqual(before.rows[0], { cards: 0, rounds: 0 });
    await db.exec("drop trigger simulate_profile_failure on player_rounds");
    await db.query("select submit_code_tournament_card($1, $2, 1)", [user, id]);
    const after = await db.query<{ cards: number; rounds: number }>("select (select count(*)::int from code_tournament_cards) cards, (select count(*)::int from player_rounds) rounds");
    assert.deepEqual(after.rows[0], { cards: 1, rounds: 1 });
    const other = await profile(db, "scoreother");
    const league = (await db.query<{ r: { id: string; code: string } }>("select create_league($1, 'League', $2::jsonb, '2026-11-01', 'Gross', true, 5) r", [user, JSON.stringify({ ...setup.course, tee: setup.tee })])).rows[0].r;
    await db.query("select join_league($1, $2, 10)", [other, league.code]);
    await db.query("select set_league_groups($1, $2, $3::jsonb)", [user, league.id, JSON.stringify([{ time: "08:00", hole: 1, scorer: user, players: [user, other] }])]);
    for (const player of [user, other]) for (let hole = 1; hole <= 18; hole++) await db.query("select set_league_strokes($1, $2, $3, $4, 4)", [user, league.id, player, hole]);
    await db.query("create or replace function fail_round_insert() returns trigger language plpgsql as $$ begin if new.profile_id = '" + other + "'::uuid then raise exception 'profile unavailable'; end if; return new; end $$");
    await db.exec("create trigger simulate_profile_failure before insert on player_rounds for each row execute function fail_round_insert()");
    await assert.rejects(db.query("select submit_league_group($1, $2, 1)", [user, league.id]), /profile unavailable/);
    const failed = (await db.query<{ submitted: boolean; rounds: number }>("select (select submitted_at is not null from league_groups where league_id = $1) submitted, (select count(*)::int from player_rounds where source = 'league') rounds", [league.id])).rows[0];
    assert.deepEqual(failed, { submitted: false, rounds: 0 });
    await db.exec("drop trigger simulate_profile_failure on player_rounds");
    await db.query("select submit_league_group($1, $2, 1)", [user, league.id]);
    const saved = (await db.query<{ submitted: boolean; rounds: number }>("select (select submitted_at is not null from league_groups where league_id = $1) submitted, (select count(*)::int from player_rounds where source = 'league') rounds", [league.id])).rows[0];
    assert.deepEqual(saved, { submitted: true, rounds: 2 });
  } finally { await db.close(); }
});
