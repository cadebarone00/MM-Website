import { test } from "node:test";
import assert from "node:assert/strict";
import type { PGlite } from "@electric-sql/pglite";
import { buildPlayerRound, holesFromCard, personalRoundSourceKey, type PlayerRoundInput } from "./playerRounds.ts";
import { withEditedStrokes } from "./playerRoundOwnerEdits.ts";
import { playerRoundPayload, playerRoundsFromJson } from "./playerRoundsRows.ts";
import { database, profile, sqlFile } from "./testDatabase.ts";

// --- Database: supabase/player_round_owner_edits.sql ------------------------------------------

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const card = { strokes: PAR.map((p) => p + 1), putts: PAR.map(() => 2), fairways: PAR.map(() => null), greens: PAR.map(() => null) };
const KEY = personalRoundSourceKey("11111111-1111-1111-1111-111111111111");
const round = (who: string, extra: Partial<PlayerRoundInput> = {}) => buildPlayerRound({
  id: KEY, profileId: who, source: "personal", datePlayed: "2026-11-30", course: { ref: "c1", name: "Pebble", place: "CA" },
  tee: { name: "Blue", rating: 72, slope: 113 }, holesPlayed: 18, format: "Stroke Play", holes: holesFromCard(card, PAR), enteredBy: "player", ...extra,
});

async function setup(): Promise<PGlite> {
  const db = await database();
  await db.exec(sqlFile("player_rounds.sql"));
  await db.exec(sqlFile("player_round_owner_edits.sql"));
  await db.exec(sqlFile("player_round_owner_edits.sql")); // safe to run twice
  return db;
}
const save = (db: PGlite, who: string, r: ReturnType<typeof round>) => db.query("select save_player_round($1, $2)", [who, JSON.stringify(playerRoundPayload(r, null))]);
const list = async (db: PGlite, who: string) => playerRoundsFromJson((await db.query<{ r: unknown }>("select list_my_player_rounds($1) as r", [who])).rows[0].r);
const del = (db: PGlite, who: string, key: string) => db.query("select delete_my_player_round($1, $2)", [who, key]);
const edit = (db: PGlite, who: string, r: ReturnType<typeof round>) => db.query<{ r: unknown }>("select update_my_player_round_strokes($1, $2, $3) as r", [who, r.id,
  JSON.stringify({ holes: r.holes, total: r.total, countsForHandicap: r.countsForHandicap, notCountedReason: r.notCountedReason, differential: r.differential })]);

test("deleting my group round removes only my copy", async () => {
  const db = await setup();
  const [cade, jake] = [await profile(db, "cade"), await profile(db, "jake")];
  await save(db, cade, round(cade));
  await save(db, jake, round(jake));
  await del(db, cade, KEY);
  assert.equal((await list(db, cade)).length, 0);
  assert.equal((await list(db, jake)).length, 1, "friend keeps theirs");
  await assert.rejects(del(db, cade, KEY), /not found/);
  await assert.rejects(del(db, cade, "personal:nope"), /not found/);
});

test("editing my strokes changes only my copy and re-checks the handicap math", async () => {
  const db = await setup();
  const [cade, jake] = [await profile(db, "cade"), await profile(db, "jake")];
  await save(db, cade, round(cade));
  await save(db, jake, round(jake));
  const [mine] = await list(db, cade);
  const edited = withEditedStrokes(mine, PAR);
  const [saved] = playerRoundsFromJson([(await edit(db, cade, edited)).rows[0].r]);
  assert.equal(saved.total, 72);
  assert.equal(saved.differential, 0);
  assert.equal((await list(db, cade))[0].total, 72);
  assert.equal((await list(db, jake))[0].total, 90, "friend's copy untouched");
  await assert.rejects(edit(db, cade, { ...edited, differential: 5 }), /differential/);           // wrong math
  await assert.rejects(edit(db, cade, { ...edited, total: 99 }), /total/);                         // total ≠ holes
  await assert.rejects(edit(db, cade, { ...edited, holes: edited.holes.map((h) => ({ ...h, par: 3 })) }), /Only hole scores/); // pars changed
  await assert.rejects(edit(db, cade, { ...edited, holes: edited.holes.map((h) => ({ ...h, putts: 1 })) }), /Only hole scores/); // stats changed
  await assert.rejects(edit(db, cade, { ...edited, holes: edited.holes.slice(1) }), /every hole/);
});

test("trip / league / tourney rounds can't be edited or deleted by the player", async () => {
  const db = await setup();
  const cade = await profile(db, "cade");
  const trip = round(cade, { id: "history:h1:r1", source: "history" });
  await save(db, cade, trip);
  await assert.rejects(del(db, cade, trip.id), /Play rounds/);
  await assert.rejects(edit(db, cade, trip), /Play rounds/);
  assert.equal((await list(db, cade)).length, 1);
});

test("only the server can call these", async () => {
  const db = await setup();
  const cade = await profile(db, "cade");
  await save(db, cade, round(cade));
  await db.exec("set role authenticated");
  await assert.rejects(del(db, cade, KEY));
  await db.exec("reset role");
  assert.equal((await list(db, cade)).length, 1);
});
