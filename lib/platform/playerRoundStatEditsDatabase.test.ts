import { test } from "node:test";
import assert from "node:assert/strict";
import type { PGlite } from "@electric-sql/pglite";
import { buildPlayerRound, holesFromCard, tripRoundSourceKey, type PlayerRoundHole, type PlayerRoundInput } from "./playerRounds.ts";
import { withEditedStats } from "./playerRoundStatEdits.ts";
import { playerRoundPayload, playerRoundsFromJson } from "./playerRoundsRows.ts";
import { database, profile, sqlFile } from "./testDatabase.ts";

// --- Database: supabase/player_round_stat_edits.sql ------------------------------------------

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
// Submitted with no stats at all.
const card = { strokes: PAR.map((p) => p + 1), putts: PAR.map(() => null), fairways: PAR.map(() => null), greens: PAR.map(() => null) };
const KEY = tripRoundSourceKey("t1", "r1");
const round = (who: string, extra: Partial<PlayerRoundInput> = {}) => buildPlayerRound({
  id: KEY, profileId: who, source: "trip", tripId: "t1", tripRoundId: "r1", datePlayed: "2026-12-01", course: { ref: "c1", name: "Pebble", place: "CA" },
  tee: { name: "Blue", rating: 72, slope: 113 }, holesPlayed: 18, format: "Stroke Play", holes: holesFromCard(card, PAR), enteredBy: "player", ...extra,
});

async function setup(): Promise<PGlite> {
  const db = await database();
  await db.exec(sqlFile("player_rounds.sql"));
  await db.exec(sqlFile("player_round_stat_edits.sql"));
  await db.exec(sqlFile("player_round_stat_edits.sql")); // safe to run twice
  return db;
}
const save = (db: PGlite, who: string, r: ReturnType<typeof round>) => db.query("select save_player_round($1, $2)", [who, JSON.stringify(playerRoundPayload(r, null))]);
const list = async (db: PGlite, who: string) => playerRoundsFromJson((await db.query<{ r: unknown }>("select list_my_player_rounds($1) as r", [who])).rows[0].r);
const edit = (db: PGlite, who: string, holes: PlayerRoundHole[]) => db.query<{ r: unknown }>("select update_my_player_round_stats($1, $2, $3) as r", [who, KEY, JSON.stringify(holes)]);
const stats = (n: number) => Array.from({ length: n }, (_, i) => ({ putts: 2, fairway: i % 2 ? "left" as const : "center" as const, green: "left" as const /* a bogey with two putts is a missed green */, penalties: i === 0 ? { fairway: true, green: false } : null }));

test("adding stats later changes only my stats: scores, total and handicap stay", async () => {
  const db = await setup();
  const [cade, jake] = [await profile(db, "cade"), await profile(db, "jake")];
  await save(db, cade, round(cade));
  await save(db, jake, round(jake));
  const [before] = await list(db, cade);
  const [saved] = playerRoundsFromJson([(await edit(db, cade, withEditedStats(before, stats(18)))).rows[0].r]);
  assert.equal(saved.holes[0].putts, 2);
  assert.deepEqual(saved.holes[0].penalties, { fairway: true, green: false });
  assert.equal(saved.holes[2].fairway, null, "no fairway on a par 3");
  assert.equal(saved.total, before.total);
  assert.equal(saved.differential, before.differential);
  assert.deepEqual(saved.holes.map((h) => h.strokes), before.holes.map((h) => h.strokes));
  assert.equal((await list(db, jake))[0].holes[0].putts, null, "friend's copy untouched");
});

test("scores stay locked and bad stats are refused", async () => {
  const db = await setup();
  const cade = await profile(db, "cade");
  await save(db, cade, round(cade));
  const [mine] = await list(db, cade);
  const good = withEditedStats(mine, stats(18));
  await assert.rejects(edit(db, cade, good.map((h) => ({ ...h, strokes: h.strokes - 1 }))), /Only stats/);
  await assert.rejects(edit(db, cade, good.map((h) => ({ ...h, par: 3 }))), /Only stats/);
  await assert.rejects(edit(db, cade, good.slice(1)), /every hole/);
  await assert.rejects(edit(db, cade, good.map((h) => ({ ...h, putts: 9 }))), /aren't allowed/);  // more than the score
  await assert.rejects(edit(db, cade, good.map((h) => ({ ...h, green: "hit" as never }))), /aren't allowed/);
  await assert.rejects(edit(db, await profile(db, "jake"), good), /not found/);                    // not my round
  assert.equal((await list(db, cade))[0].holes[0].putts, null, "nothing saved by a refused edit");
});
