import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import type { PGlite } from "@electric-sql/pglite";
import { importInput, pastTripTemplate, readPastTripWorkbook } from "./pastTripImport.ts";
import { database, profile, sqlFile } from "./testDatabase.ts";

// --- Database: supabase/imported_round_appeals.sql (owner 2026-12-14: imported rounds count + Appeal) ----------------
const CHAIN = ["golf_trips.sql", "golf_trip_invitations.sql", "golf_trip_flights.sql", "golf_trip_scoring.sql", "golf_trip_scoring_fix_groups.sql",
  "golf_trip_scoring_realtime.sql", "golf_trip_scoring_offline.sql", "golf_trip_scoring_submission.sql", "player_rounds.sql", "golf_trip_scoring_corrections.sql",
  "golf_trip_momentum.sql", "golf_trip_round_pars.sql", "tournament_codes.sql", "leagues.sql", "rounds_everywhere.sql", "player_rounds_totals_count.sql",
  "profile_friends.sql", "profile_suggestions.sql", "tournament_invites.sql", "event_friend_invites.sql", "direct_messages.sql", "golf_course_data.sql",
  "golf_trip_import.sql", "imported_trip_claims.sql", "imported_round_appeals.sql", "imported_round_appeals.sql"];

async function setup(): Promise<PGlite> {
  const db = await database();
  for (const file of CHAIN) await db.exec(sqlFile(file));
  return db;
}
const one = async <T>(db: PGlite, sql: string, params: unknown[]) => (await db.query<{ r: T }>(sql, params)).rows[0].r;
const PARS = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const trip = () => {
  const read = readPastTripWorkbook(new Uint8Array(readFileSync(`public${pastTripTemplate("both")}`)), "both.xlsx", "2026-11-06");
  assert.ok(read.ok && read.trip);
  const t = read.trip;
  t.rounds = t.rounds.map((r) => r.number === 4 ? { ...r, holePars: PARS } : r);
  t.scores = t.scores.map((s) => s.round === 4 && s.player === "Alex Brooks" ? { ...s, holes: PARS.map((p) => p + 1), total: null as unknown as number } : s);
  return t;
};
type Row = { id: string; total: number; holes: { strokes: number }[]; counts_for_handicap: boolean; differential: string | null; not_counted_reason: string | null;
  tee_name: string | null; tee_rating: string | null; tee_slope: number | null; format: string; course_name: string };
const rounds = (db: PGlite, who: string) => db.query<Row>(
  "select r.id, r.total, r.holes, r.counts_for_handicap, r.differential, r.not_counted_reason, r.tee_name, r.tee_rating, r.tee_slope, r.format, r.course_name, tr.round_number " +
  "from player_rounds r join golf_trip_rounds tr on tr.id = r.golf_trip_round_id where r.profile_id = $1 order by tr.round_number", [who]).then((r) => r.rows);

async function imported(db: PGlite) {
  const cam = await profile(db, "Cam"), riley = await profile(db, "Riley");
  const t = trip();
  const input = importInput(t, t.players.find((p) => p.name === "Alex Brooks")!.id, "Cam", randomUUID(), randomUUID);
  const { tripId } = await one<{ tripId: string }>(db, "select import_golf_trip($1, $2) as r", [cam, JSON.stringify(input)]);
  const code = await one<string>(db, "select imported_trip_claim_code($1, $2) as r", [cam, tripId]);
  const found = await one<{ spots: { id: string; name: string }[] }>(db, "select find_imported_trip_by_code($1, $2) as r", [riley, code]);
  await one(db, "select claim_imported_trip_spot($1, $2, $3) as r", [riley, code, found.spots.find((s) => s.name === "Riley Foster")!.id]);
  return { cam, riley, tripId };
}

test("imported own-ball 18s count toward handicap: Estimated (par / 113) off the library, the middle rated tee on it", async () => {
  const db = await setup();
  const { cam, tripId } = await imported(db);
  const mine = await rounds(db, cam);
  const r1 = mine[0], r4 = mine[mine.length - 1];
  assert.equal(r1.format, "Fourball");
  assert.equal(r1.counts_for_handicap, true, "Fourball is own ball");
  assert.equal(r1.tee_name, "Estimated");
  assert.equal(Number(r1.tee_rating), 72);
  assert.equal(r1.tee_slope, 113);
  assert.equal(Number(r1.differential), r1.total - 72, "score minus par");
  assert.equal(r4.counts_for_handicap, true, "hole by hole counts too");
  assert.equal(r4.total, 90);

  // The course goes in the library with three rated tees → the middle one is used on the next save.
  const course = (await db.query<{ id: string }>("insert into golf_courses (name, hole_count, coverage, coverage_level, verification) values ('oak hollow gc', 18, '{}', 'scorecard', '{\"status\":\"imported\"}') returning id")).rows[0].id;
  for (const [i, name, rating, slope] of [[0, "Black", 74.1, 138], [1, "Blue", 71.9, 131], [2, "White", 69.8, 124]] as const) {
    await db.query("insert into golf_tee_sets (course_id, key, position, name, ratings, license) values ($1, $2, $3, $4, $5, 'test')",
      [course, name.toLowerCase(), i, name, JSON.stringify([{ gender: "men", courseRating: rating, slopeRating: slope }])]);
  }
  await db.query("update golf_trip_imported_results set results = results where golf_trip_id = $1", [tripId]);
  const r4again = (await rounds(db, cam)).at(-1)!;
  assert.equal(r4again.tee_name, "Blue");
  assert.equal(r4again.tee_slope, 131);
  assert.equal(Number(r4again.differential), Math.round(((90 - 71.9) * 113 / 131) * 10) / 10);
  assert.equal(r4again.holes.length, 18, "re-saving keeps the holes");
});

test("Appeal: under appeal it doesn't count; Decline keeps the score, Accept replaces it (profile + trip); the importer's own is applied at once", async () => {
  const db = await setup();
  const { cam, riley, tripId } = await imported(db);
  const r1 = (await rounds(db, riley))[0];
  assert.equal(r1.total, 88);

  const info = await one<{ roundNumber: number; total: number; holes: number[] | null; isImporter: boolean; appeal: null }>(db, "select imported_round_appeal_info($1, $2) as r", [riley, r1.id]);
  assert.equal(info.roundNumber, 1);
  assert.equal(info.total, 88);
  assert.equal(info.holes, null, "total only");
  assert.equal(info.isImporter, false);
  assert.equal(await one(db, "select imported_round_appeal_info($1, $2) as r", [cam, r1.id]), null, "only my own round");

  await assert.rejects(db.query("select submit_imported_round_appeal($1, $2, $3, null)", [riley, r1.id, 88]), /same score/);
  const sent = await one<{ appealId: string; applied: boolean }>(db, "select submit_imported_round_appeal($1, $2, $3, null) as r", [riley, r1.id, 86]);
  assert.equal(sent.applied, false);
  let now = (await rounds(db, riley))[0];
  assert.equal(now.counts_for_handicap, false);
  assert.equal(now.not_counted_reason, "Under appeal");
  await assert.rejects(db.query("select submit_imported_round_appeal($1, $2, $3, null)", [riley, r1.id, 85]), /already has an appeal/);

  // The importer gets a chat card.
  const card = await one<{ kind: string; status: string; appeal: { round: number; imported: number; requested: number } }>(db,
    "select dm_invite_card(invite_kind, invite_id) as r from dm_messages where invite_kind = 'appeal' and invite_id = $1", [sent.appealId]);
  assert.equal(card.kind, "appeal");
  assert.equal(card.status, "waiting");
  assert.deepEqual([card.appeal.round, card.appeal.imported, card.appeal.requested], [1, 88, 86]);

  // Saving the trip again leaves a round under appeal alone.
  await db.query("update golf_trip_imported_results set results = results where golf_trip_id = $1", [tripId]);
  assert.equal((await rounds(db, riley))[0].not_counted_reason, "Under appeal");

  await assert.rejects(db.query("select decide_imported_round_appeal($1, $2, false)", [riley, sent.appealId]), /Only the person who imported/);
  const declined = await one<{ playerId: string; accepted: boolean }>(db, "select decide_imported_round_appeal($1, $2, false) as r", [cam, sent.appealId]);
  assert.equal(declined.playerId, riley);
  now = (await rounds(db, riley))[0];
  assert.equal(now.total, 88, "declined: the old score stays");
  assert.equal(now.counts_for_handicap, true, "and counts again");
  assert.equal((await one<{ status: string }>(db, "select dm_invite_card('appeal', $1) as r", [sent.appealId])).status, "declined");
  await assert.rejects(db.query("select decide_imported_round_appeal($1, $2, true)", [cam, sent.appealId]), /already answered/);

  const again = await one<{ appealId: string }>(db, "select submit_imported_round_appeal($1, $2, $3, null) as r", [riley, r1.id, 86]);
  await one(db, "select decide_imported_round_appeal($1, $2, true) as r", [cam, again.appealId]);
  now = (await rounds(db, riley))[0];
  assert.equal(now.total, 86, "accepted: the corrected score");
  assert.equal(now.counts_for_handicap, true);
  assert.equal(Number(now.differential), 86 - 72);
  const member = (await db.query<{ id: string }>("select id from golf_trip_members where golf_trip_id = $1 and profile_id = $2", [tripId, riley])).rows[0].id;
  const score = await one<{ total: number }>(db, "select (select value from jsonb_array_elements(results->'scores') where value->>'player' = $2 and (value->>'round')::int = 1) as r from golf_trip_imported_results where golf_trip_id = $1", [tripId, member]);
  assert.equal(score.total, 86, "the trip's saved scores change too");

  // The importer's own hole-by-hole round: applied straight away, hole by hole.
  const r4 = (await rounds(db, cam)).at(-1)!;
  await assert.rejects(db.query("select submit_imported_round_appeal($1, $2, null, $3)", [cam, r4.id, JSON.stringify(PARS.slice(0, 17))]), /every hole/);
  const fixed = PARS.map((p, i) => i === 0 ? p : p + 1);
  const own = await one<{ applied: boolean }>(db, "select submit_imported_round_appeal($1, $2, null, $3) as r", [cam, r4.id, JSON.stringify(fixed)]);
  assert.equal(own.applied, true);
  const r4now = (await rounds(db, cam)).at(-1)!;
  assert.equal(r4now.total, 89);
  assert.equal(r4now.holes[0].strokes, 4);
  assert.equal(r4now.counts_for_handicap, true);
});
