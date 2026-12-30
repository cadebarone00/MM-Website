import { test } from "node:test";
import assert from "node:assert/strict";
import type { PGlite } from "@electric-sql/pglite";
import { database, profile, sqlFile } from "./testDatabase.ts";

// REAL database tests (PGlite) for supabase/scored_round_appeals.sql (owner 2026-12-30, Part 5c build 3): a round a
// scorekeeper submitted for me goes straight to my profile, and I can appeal it the way an imported round is appealed.
// The scorekeeper Accepts or Declines; the round doesn't count while the appeal is open.

const CHAIN = ["golf_trips.sql", "golf_trip_invitations.sql", "golf_trip_flights.sql", "golf_trip_scoring.sql", "golf_trip_scoring_fix_groups.sql",
  "golf_trip_scoring_realtime.sql", "golf_trip_scoring_offline.sql", "golf_trip_scoring_submission.sql", "player_rounds.sql", "golf_trip_scoring_corrections.sql",
  "golf_trip_momentum.sql", "golf_trip_round_pars.sql", "tournament_codes.sql", "leagues.sql", "rounds_everywhere.sql", "player_rounds_totals_count.sql",
  "profile_friends.sql", "profile_suggestions.sql", "tournament_invites.sql", "event_friend_invites.sql", "direct_messages.sql", "golf_course_data.sql",
  "golf_trip_import.sql", "imported_trip_claims.sql", "imported_round_appeals.sql", "scored_round_appeals.sql", "scored_round_appeals.sql"];
const one = async <T,>(db: PGlite, sql: string, params: unknown[]) => (await db.query<{ r: T }>(sql, params)).rows[0].r;
const call = <T,>(db: PGlite, fn: string, ...args: unknown[]) =>
  one<T>(db, `select ${fn}(${args.map((_, i) => `$${i + 1}`).join(", ")}) as r`, args.map((a) => (typeof a === "object" && a !== null ? JSON.stringify(a) : a)));
const COURSE = { ref: "c1", name: "Pine Valley", place: "Dallas, TX", par: Array(18).fill(4), tee: { name: "Blue", rating: 72, slope: 113 } };
type Round = { id: string; total: number; counts_for_handicap: boolean; differential: string | null; not_counted_reason: string | null; holes: { strokes: number }[] };
const roundOf = async (db: PGlite, who: string) => (await db.query<Round>("select id, total, counts_for_handicap, differential, not_counted_reason, holes from player_rounds where profile_id = $1", [who])).rows[0];
type Info = { kind: string; tripId: string | null; tripName: string; total: number; holes: number[] | null; isImporter: boolean; answererName: string; appeal: { status: string } | null } | null;

/** A league round: Cam keeps the card for himself and Cade (all 5s for Cade), and submits it. */
async function leagueRound() {
  const db = await database();
  for (const file of CHAIN) await db.exec(sqlFile(file));
  const [cam, cade, jake] = [await profile(db, "cam"), await profile(db, "cade"), await profile(db, "jake")];
  const made = await call<{ id: string; code: string }>(db, "create_league", cam, "Thursday Night", COURSE, "2026-12-30", "Gross", true, 5);
  for (const p of [cade, jake]) await call(db, "join_league", p, made.code, 12);
  await call(db, "set_league_groups", cam, made.id, [{ time: "08:00", hole: 1, scorer: cam, players: [cam, cade] }, { time: "08:10", hole: 1, scorer: jake, players: [jake] }]);
  for (const [p, s] of [[cam, 4], [cade, 5]] as const) for (let hole = 1; hole <= 18; hole++) await call(db, "set_league_strokes", cam, made.id, p, hole, s);
  await call(db, "submit_league_group", cam, made.id, 1);
  return { db, cam, cade, jake, league: made.id };
}

test("a round a scorekeeper submitted goes straight to my profile, and only that round can be appealed", async () => {
  const { db, cam, cade } = await leagueRound();
  try {
    const mine = await roundOf(db, cade);
    assert.deepEqual([mine.total, mine.counts_for_handicap, Number(mine.differential)], [90, true, 18]);
    const info = await call<Info>(db, "scored_round_appeal_info", cade, mine.id);
    assert.deepEqual([info!.kind, info!.tripId, info!.tripName, info!.total, info!.holes?.length, info!.isImporter, info!.answererName, info!.appeal], ["scored", null, "Thursday Night", 90, 18, false, "cam", null]);
    // The scorekeeper's own round, and someone else's round, have nothing to appeal.
    assert.equal(await call(db, "scored_round_appeal_info", cam, (await roundOf(db, cam)).id), null);
    assert.equal(await call(db, "scored_round_appeal_info", cam, mine.id), null);
    await assert.rejects(call(db, "submit_scored_round_appeal", cam, (await roundOf(db, cam)).id, null, Array(18).fill(4)), /can't be appealed/);
  } finally { await db.close(); }
});

test("appeal a scorekeeper's round: it doesn't count while open; Accept puts the corrected score in; Decline keeps the original", async () => {
  const { db, cam, cade, jake } = await leagueRound();
  try {
    const mine = await roundOf(db, cade);
    const fixed = [4, ...Array(17).fill(5)]; // hole 1 was a 4: 89, not 90
    await assert.rejects(call(db, "submit_scored_round_appeal", cade, mine.id, null, Array(18).fill(5)), /same score/);
    const sent = await call<{ appealId: string; importerId: string; applied: boolean }>(db, "submit_scored_round_appeal", cade, mine.id, null, fixed);
    assert.deepEqual([sent.importerId, sent.applied], [cam, false]);
    let now = await roundOf(db, cade);
    assert.deepEqual([now.total, now.counts_for_handicap, now.not_counted_reason], [90, false, "Under appeal"]);
    assert.equal((await call<Info>(db, "scored_round_appeal_info", cade, mine.id))!.appeal!.status, "pending");
    await assert.rejects(call(db, "submit_scored_round_appeal", cade, mine.id, null, fixed), /already has an appeal/);
    // The chat card the scorekeeper gets.
    const card = await call<{ name: string; status: string; appeal: { imported: number; requested: number; scored: boolean } }>(db, "dm_invite_card", "appeal", sent.appealId);
    assert.deepEqual([card.name, card.status, card.appeal.imported, card.appeal.requested, card.appeal.scored], ["Thursday Night", "waiting", 90, 89, true]);

    // Only the scorekeeper answers.
    await assert.rejects(call(db, "decide_imported_round_appeal", jake, sent.appealId, true), /Only the person this appeal was sent to/);
    const answer = await call<{ playerId: string; accepted: boolean; tripName: string; requestedTotal: number }>(db, "decide_imported_round_appeal", cam, sent.appealId, true);
    assert.deepEqual([answer.playerId, answer.accepted, answer.tripName, answer.requestedTotal], [cade, true, "Thursday Night", 89]);
    now = await roundOf(db, cade);
    assert.deepEqual([now.total, now.holes[0].strokes, now.counts_for_handicap, Number(now.differential), now.not_counted_reason], [89, 4, true, 17, null]);
    await assert.rejects(call(db, "decide_imported_round_appeal", cam, sent.appealId, false), /already answered/);

    // I send another and take it back myself: the round counts again exactly as it did, and nothing is left waiting.
    const mineAgain = await call<{ appealId: string }>(db, "submit_scored_round_appeal", cade, mine.id, null, Array(18).fill(6));
    assert.equal((await roundOf(db, cade)).not_counted_reason, "Under appeal");
    assert.equal(await call(db, "withdraw_scored_round_appeal", jake, mine.id), false, "only my own appeal");
    assert.equal(await call(db, "withdraw_scored_round_appeal", cade, mine.id), true);
    now = await roundOf(db, cade);
    assert.deepEqual([now.total, now.counts_for_handicap, Number(now.differential), now.not_counted_reason], [89, true, 17, null]);
    assert.equal(await call(db, "withdraw_scored_round_appeal", cade, mine.id), false, "nothing waiting any more");
    await assert.rejects(call(db, "decide_imported_round_appeal", cam, mineAgain.appealId, true), /already answered/);

    // A second appeal, declined: the round is exactly as it was before it.
    const again = await call<{ appealId: string }>(db, "submit_scored_round_appeal", cade, mine.id, null, Array(18).fill(4));
    assert.equal((await roundOf(db, cade)).counts_for_handicap, false);
    await call(db, "decide_imported_round_appeal", cam, again.appealId, false);
    now = await roundOf(db, cade);
    assert.deepEqual([now.total, now.counts_for_handicap, Number(now.differential), now.not_counted_reason], [89, true, 17, null]);
  } finally { await db.close(); }
});

test("a round that didn't count before an appeal still doesn't count after it; marking who scored a round is by key or by id", async () => {
  const { db, cam, cade, jake } = await leagueRound();
  try {
    const mine = await roundOf(db, cade);
    await db.query("update player_rounds set counts_for_handicap = false, differential = null, not_counted_reason = 'Practice round' where id = $1", [mine.id]);
    const sent = await call<{ appealId: string }>(db, "submit_scored_round_appeal", cade, mine.id, null, [4, ...Array(17).fill(5)]);
    await call(db, "decide_imported_round_appeal", cam, sent.appealId, true);
    const now = await roundOf(db, cade);
    assert.deepEqual([now.total, now.counts_for_handicap, now.differential, now.not_counted_reason], [89, false, null, "Practice round"]);
    // Jake scored himself: nothing to appeal, until a route marks that someone else scored it (Play, Tourneys).
    const jakes = await roundOf(db, jake);
    assert.equal(jakes, undefined, "Jake's group hasn't submitted");
    assert.equal(await call(db, "mark_player_round_scorer", mine.id, cade), false, "a round its own player scored has nothing to mark");
    assert.equal(await call(db, "mark_player_round_scorer_by_key", cade, "league", (await db.query<{ source_key: string }>("select source_key from player_rounds where id = $1", [mine.id])).rows[0].source_key, jake), true);
    assert.equal((await call<Info>(db, "scored_round_appeal_info", cade, mine.id))!.answererName, "jake");
    // A Play round or a trip round is never appealed this way, even if marked: Play rounds are edited by their player,
    // trip rounds go through Corrections.
    await db.query("update player_rounds set source = 'personal' where id = $1", [mine.id]);
    assert.equal(await call(db, "scored_round_appeal_info", cade, mine.id), null);
    await assert.rejects(call(db, "submit_scored_round_appeal", cade, mine.id, null, Array(18).fill(4)), /can't be appealed/);
  } finally { await db.close(); }
});
