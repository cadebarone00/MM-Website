import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import type { PGlite } from "@electric-sql/pglite";
import { importInput, pastTripTemplate, readPastTripWorkbook } from "./pastTripImport.ts";
import { database, profile, sqlFile } from "./testDatabase.ts";

// --- Database: supabase/imported_trip_claims.sql (owner 2026-12-14: Lobby + claim) -------------------------------
const CHAIN = ["golf_trips.sql", "golf_trip_invitations.sql", "golf_trip_flights.sql", "golf_trip_scoring.sql", "golf_trip_scoring_fix_groups.sql",
  "golf_trip_scoring_realtime.sql", "golf_trip_scoring_offline.sql", "golf_trip_scoring_submission.sql", "player_rounds.sql", "golf_trip_scoring_corrections.sql",
  "golf_trip_momentum.sql", "golf_trip_round_pars.sql", "tournament_codes.sql", "leagues.sql", "rounds_everywhere.sql", "player_rounds_totals_count.sql",
  "profile_friends.sql", "profile_suggestions.sql", "tournament_invites.sql", "event_friend_invites.sql", "golf_trip_import.sql", "imported_trip_claims.sql", "imported_trip_claims.sql"];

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
  // Round 4 hole by hole for Alex (with stats), round 4 a total for Riley.
  t.rounds = t.rounds.map((r) => r.number === 4 ? { ...r, holePars: PARS } : r);
  t.scores = t.scores.map((s) => s.round === 4 && s.player === "Alex Brooks"
    ? { ...s, holes: PARS.map((p) => p + 1), total: null as unknown as number, putts: PARS.map(() => 2), fairway: PARS.map((p) => p === 3 ? null : "center"), green: PARS.map((_, h) => h % 2 ? "center" : "right") }
    : s);
  return t;
};
type Lobby = { name: string; year: number; players: { id: string; name: string; status: string; account: string | null; profileId: string | null }[] };
const rounds = (db: PGlite, who: string) => db.query<{ source: string; total: number; holes_played: number; holes: { fairway: string | null; green: string | null; putts: number | null }[]; counts_for_handicap: boolean; course_name: string }>(
  "select source, total, holes_played, holes, counts_for_handicap, course_name from player_rounds where profile_id = $1 order by date_played", [who]).then((r) => r.rows);

test("the importer's own rounds are saved to their profile; claiming a spot with the code saves that player's", async () => {
  const db = await setup();
  const cam = await profile(db, "Cam"), riley = await profile(db, "Riley"), other = await profile(db, "Other");
  const t = trip();
  const me = t.players.find((p) => p.name === "Alex Brooks")!.id;
  const input = importInput(t, me, "Cam", randomUUID(), randomUUID);
  const saved = await one<{ tripId: string }>(db, "select import_golf_trip($1, $2) as r", [cam, JSON.stringify(input)]);

  const mine = await rounds(db, cam);
  assert.equal(mine.length, t.scores.filter((x) => x.player === "Alex Brooks").length, "one per round Alex has a score in");
  assert.ok(mine.every((r) => r.source === "trip" && !r.counts_for_handicap));
  const r4 = mine[mine.length - 1];
  assert.equal(r4.total, PARS.reduce((a, b) => a + b, 0) + 18, "hole by hole adds up");
  assert.equal(r4.holes.length, 18);
  assert.equal(r4.holes[0].green, "miss");
  assert.equal(r4.holes[1].green, "center");
  assert.equal(r4.holes[0].fairway, "center");
  assert.equal(r4.holes[2].fairway, null, "par 3");

  // Saving again never doubles.
  await db.query("update golf_trip_imported_results set results = results where golf_trip_id = $1", [saved.tripId]);
  assert.equal((await rounds(db, cam)).length, mine.length);

  const lobby = await one<Lobby>(db, "select imported_trip_lobby($1, $2) as r", [cam, saved.tripId]);
  assert.equal(lobby.players.length, 8);
  assert.equal(lobby.players[0].status, "me");
  assert.ok(lobby.players.slice(1).every((p) => p.status === "open"));
  await assert.rejects(db.query("select imported_trip_lobby($1, $2)", [riley, saved.tripId]), /Only the person who imported/);

  const code = await one<string>(db, "select imported_trip_claim_code($1, $2) as r", [cam, saved.tripId]);
  assert.match(code, /^[A-Z2-9]{6}$/);
  assert.equal(await one<string>(db, "select imported_trip_claim_code($1, $2) as r", [cam, saved.tripId]), code, "same code every time");
  await assert.rejects(db.query("select imported_trip_claim_code($1, $2)", [riley, saved.tripId]), /Only the person who imported/);

  const found = await one<{ status: string; name: string; year: number; spots: { id: string; name: string }[] }>(db, "select find_imported_trip_by_code($1, $2) as r", [riley, code.toLowerCase()]);
  assert.equal(found.status, "ok");
  assert.equal(found.year, 2025);
  assert.equal(found.spots.length, 7);
  const spot = found.spots.find((s) => s.name === "Riley Foster")!;
  assert.equal((await one<{ status: string }>(db, "select claim_imported_trip_spot($1, $2, $3) as r", [riley, code, spot.id])).status, "claimed");
  assert.equal((await rounds(db, riley)).length, t.scores.filter((x) => x.player === "Riley Foster").length, "Riley's rounds are now Riley's");
  assert.equal((await one<{ status: string }>(db, "select claim_imported_trip_spot($1, $2, $3) as r", [other, code, spot.id])).status, "taken");
  assert.equal((await one<{ status: string }>(db, "select find_imported_trip_by_code($1, $2) as r", [riley, code])).status, "already_member");
  assert.equal((await one<{ status: string }>(db, "select find_imported_trip_by_code($1, $2) as r", [other, "ZZZZZZ"])).status, "not_found");
  const after = await one<Lobby>(db, "select imported_trip_lobby($1, $2) as r", [cam, saved.tripId]);
  assert.equal(after.players.find((p) => p.name === "Riley Foster")!.status, "joined");
});
