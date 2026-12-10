import { test } from "node:test";
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

test("published lineups are service-only and a daily replacement is atomic", async () => {
  const db = new PGlite();
  try {
    await db.exec("create role anon; create role authenticated; create role service_role bypassrls;");
    const migration = readFileSync("supabase/board_ad_schedule.sql", "utf8");
    await db.exec(migration);
    await db.exec(migration);
    await db.exec("set role service_role");
    await db.query("insert into public.board_ad_schedule(day, lineup) values ($1, $2::jsonb)", ["2026-12-09", JSON.stringify({ left: [], right: [] })]);
    await db.query("insert into public.board_ad_schedule(day, lineup) values ($1, $2::jsonb) on conflict(day) do update set lineup = excluded.lineup", ["2026-12-09", JSON.stringify({ left: [{ text: "Sponsor" }], right: [] })]);
    const rows = await db.query<{ lineup: { left: { text: string }[] } }>("select lineup from public.board_ad_schedule");
    assert.equal(rows.rows.length, 1);
    assert.equal(rows.rows[0].lineup.left[0].text, "Sponsor");
    await db.exec("reset role; set role authenticated");
    await assert.rejects(db.query("select * from public.board_ad_schedule"));
    await assert.rejects(db.query("delete from public.board_ad_schedule"));
    await db.exec("reset role; set role anon");
    await assert.rejects(db.query("select * from public.board_ad_schedule"));
  } finally { await db.close(); }
});
