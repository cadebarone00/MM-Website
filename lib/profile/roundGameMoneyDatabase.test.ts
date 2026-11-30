import { test } from "node:test";
import assert from "node:assert/strict";
import { database, profile, sqlFile } from "../platform/testDatabase.ts";
test("round_game_money.sql runs twice and upserts", async () => {
  const db = await database();
  await db.exec(sqlFile("round_game_money.sql"));
  await db.exec(sqlFile("round_game_money.sql"));
  const cam = await profile(db, "cam");
  await db.query("insert into round_game_money (profile_id, round_key, date_played, game, money) values ($1, 'r1', '2026-11-30', 'Skins', 10)", [cam]);
  await db.query("insert into round_game_money (profile_id, round_key, date_played, game, money) values ($1, 'r1', '2026-11-30', 'Skins', 15) on conflict (profile_id, round_key) do update set money = excluded.money", [cam]);
  const rows = (await db.query<{ money: string }>("select money from round_game_money where profile_id = $1", [cam])).rows;
  assert.equal(Number(rows[0].money), 15);
});
