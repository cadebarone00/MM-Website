import { test } from "node:test";
import assert from "node:assert/strict";
import { database, profile, sqlFile } from "./testDatabase.ts";

test("lobby invitations transfer accepted players to one live round and leave pending invitations open", async () => {
  const db = await database();
  for (const f of ["shared_rounds.sql", "shared_round_scorekeeper.sql", "shared_round_one_live.sql", "shared_round_own_scores.sql", "play_round_lobbies.sql", "play_round_lobbies.sql"]) await db.exec(sqlFile(f));
  const host = await profile(db, "host"), accepted = await profile(db, "accepted"), pending = await profile(db, "pending"), outsider = await profile(db, "outsider");
  const lobby = (await db.query<{ id: string }>("select play_lobby_save($1,$2) id", [host, JSON.stringify({ course: null })])).rows[0].id;
  assert.equal((await db.query<{ id: string }>("select play_lobby_save($1,$2) id", [host, JSON.stringify({ course: "changed" })])).rows[0].id, lobby);
  await assert.rejects(db.query("select play_lobby_invite($1,$2,$3)", [outsider, lobby, pending]));
  await db.query("select play_lobby_invite($1,$2,$3)", [host, lobby, accepted]);
  await db.query("select play_lobby_invite($1,$2,$3)", [host, lobby, pending]);
  await db.query("select play_lobby_answer($1,$2,true)", [accepted, lobby]);
  await db.query("select play_lobby_invite($1,$2,$3)", [host, lobby, outsider]);
  await db.query("select play_lobby_answer($1,$2,true)", [outsider, lobby]);
  await db.query("select play_lobby_leave($1,$2)", [outsider, lobby]);
  await assert.rejects(db.query("select play_lobby_leave($1,$2)", [outsider, lobby]));
  assert.equal((await db.query<{ id: string | null }>("select my_live_shared_round($1) id", [accepted])).rows[0].id, null);
  const round = (await db.query<{ id: string }>("select play_lobby_start($1,$2,$3) id", [host, lobby, JSON.stringify({ holes: "18" })])).rows[0].id;
  const rows = await db.query<{ profile_id: string; status: string }>("select profile_id,status from shared_round_players where round_id=$1", [round]);
  assert.equal(rows.rows.find(p => p.profile_id === accepted)?.status, "joined");
  assert.equal(rows.rows.find(p => p.profile_id === pending)?.status, "invited");
  assert.equal(rows.rows.some(p => p.profile_id === outsider), false);
  await assert.rejects(db.query("select play_lobby_start($1,$2,$3)", [host, lobby, JSON.stringify({ holes: "18" })]));
  awa