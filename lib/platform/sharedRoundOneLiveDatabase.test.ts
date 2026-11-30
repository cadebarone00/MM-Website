import { test } from "node:test";
import assert from "node:assert/strict";
import { database, profile, sqlFile } from "./testDatabase.ts";

// --- Database: supabase/shared_round_one_live.sql (Play: one live round per player) --------------------------------

const BUSY = /already in a round/;

async function setup() {
  const db = await database();
  await db.exec(sqlFile("shared_rounds.sql"));
  await db.exec(sqlFile("shared_round_scorekeeper.sql"));
  await db.exec(sqlFile("shared_round_delete.sql"));
  await db.exec(sqlFile("shared_round_one_live.sql"));
  await db.exec(sqlFile("shared_round_one_live.sql")); // safe to run twice
  const [cam, cade, jake] = [await profile(db, "cam"), await profile(db, "cade"), await profile(db, "jake")];
  const start = async (host: string, invites: string[] = []) =>
    (await db.query<{ id: string }>("select create_shared_round($1, $2, $3) as id", [host, JSON.stringify({ holes: "18" }), invites])).rows[0].id;
  return { db, cam, cade, jake, start };
}

test("can't start a second round while one is live; deleting or finishing frees you", async () => {
  const { db, cam, start } = await setup();
  const first = await start(cam);
  await assert.rejects(start(cam), BUSY);
  assert.equal(Number((await db.query<{ n: number }>("select count(*)::int as n from shared_rounds where host = $1", [cam])).rows[0].n), 1, "nothing half-made");
  await db.query("select delete_shared_round($1, $2)", [cam, first]);
  const second = await start(cam);
  await db.query("select update_shared_round($1, $2, null, true)", [cam, second]); // submitted / ended
  await start(cam);
});

test("can't accept an invite while in another live round; leaving frees you", async () => {
  const { db, cam, cade, start } = await setup();
  const mine = await start(cade);
  const camsRound = await start(cam, [cade]);
  await assert.rejects(db.query("select answer_shared_round_invite($1, $2, true)", [cade, camsRound]), BUSY);
  await db.query("select answer_shared_round_invite($1, $2, false)", [cade, camsRound]); // declining is fine
  const other = await start(await profile(db, "sam"), [cade]);
  await db.query("select delete_shared_round($1, $2)", [cade, mine]);
  await db.query("select answer_shared_round_invite($1, $2, true)", [cade, other]);
  // In someone else's round: leave it, then you can start your own.
  await assert.rejects(start(cade), BUSY);
  await db.query("select leave_shared_round($1, $2)", [cade, other]);
  await start(cade);
});

test("can't join by code while in another live round", async () => {
  const { db, cam, cade, start } = await setup();
  await db.exec(sqlFile("golf_trips.sql")); // join_codes.sql also gives trips a code
  await db.exec(sqlFile("join_codes.sql"));
  await start(cade);
  const camsRound = await start(cam);
  const code = (await db.query<{ c: string }>("select invite_code as c from shared_rounds where id = $1", [camsRound])).rows[0].c;
  await assert.rejects(db.query("select join_shared_round_by_code($1, $2)", [cade, code]), BUSY);
});
