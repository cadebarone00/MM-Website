import { test } from "node:test";
import assert from "node:assert/strict";
import { database, profile, sqlFile } from "./testDatabase.ts";

// --- Database: supabase/shared_round_own_scores.sql (Scoring: Scorekeeper or Everyone) ------------------------------

async function setup(scoring: "keeper" | "everyone") {
  const db = await database();
  for (const f of ["shared_rounds.sql", "shared_round_scorekeeper.sql", "shared_round_delete.sql", "shared_round_one_live.sql", "shared_round_own_scores.sql", "shared_round_own_scores.sql"])
    await db.exec(sqlFile(f));
  const [cam, cade] = [await profile(db, "cam"), await profile(db, "cade")];
  const id = (await db.query<{ id: string }>("select create_shared_round($1, $2, $3) as id", [cam, JSON.stringify({ holes: "18", scoring }), [cade]])).rows[0].id;
  await db.query("select answer_shared_round_invite($1, $2, true)", [cade, id]);
  const strokes = (who: string, player: string, n: number) => db.query("select set_shared_round_strokes($1, $2, $3, 1, $4)", [who, id, player, n]);
  const submit = async (who: string) => (await db.query<{ e: boolean }>("select submit_shared_round_card($1, $2) as e", [who, id])).rows[0].e;
  const status = async () => (await db.query<{ s: string }>("select status as s from shared_rounds where id = $1", [id])).rows[0].s;
  return { db, cam, cade, id, strokes, submit, status };
}

test("Scorekeeper round: only the host enters scores, nobody submits on their own", async () => {
  const { cam, cade, strokes, submit } = await setup("keeper");
  await strokes(cam, cade, 4);
  await assert.rejects(strokes(cade, cade, 4), /Only the host/);
  await assert.rejects(submit(cade), /scorekeeper submits/);
});

test("Everyone round: each player (host too) enters only their own score; the host still scores guests", async () => {
  const { db, cam, cade, id, strokes } = await setup("everyone");
  await strokes(cade, cade, 5);
  await strokes(cam, cam, 4);
  await assert.rejects(strokes(cade, cam, 5), /their own score/);
  await assert.rejects(strokes(cam, cade, 4), /their own score/, "the host can't touch a player's card");
  await db.query("update shared_rounds set setup = setup || $2::jsonb where id = $1", [id, JSON.stringify({ guests: [{ id: "g0", name: "Rob", handicap: null }] })]);
  await db.query("select set_shared_round_guest_strokes($1, $2, 'g0', 1, 6)", [cam, id]);
});

test("Everyone round: the host's submit doesn't end it; the last card does; a submitted card is locked", async () => {
  const { db, cam, cade, id, strokes, submit, status } = await setup("everyone");
  assert.equal(await submit(cam), false);
  assert.equal(await status(), "live", "still open for Cade");
  await strokes(cade, cade, 6); // late scores still go in
  await assert.rejects(strokes(cam, cam, 4), /already submitted/);
  assert.equal((await db.query<{ r: unknown }>("select my_live_shared_round($1) as r", [cam])).rows[0].r, null, "the host is free to start another");
  const round = (await db.query<{ r: { players: { profileId: string; submittedAt: string | null }[] } }>("select get_shared_round($1, $2) as r", [cade, id])).rows[0].r;
  assert.ok(round.players.find((p) => p.profileId === cam)?.submittedAt);
  assert.equal(round.players.find((p) => p.profileId === cade)?.submittedAt, null);
  assert.equal(await submit(cade), true);
  assert.equal(await status(), "ended");
});
