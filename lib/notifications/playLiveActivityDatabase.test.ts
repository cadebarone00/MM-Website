import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

test("Play activity tokens are service-only and scrubbed on account closure", async () => {
 const db = new PGlite();
 try {
  await db.exec("create role anon; create role authenticated; create role service_role; create table public.profiles(id uuid primary key, deleted_at timestamptz)");
  const sql = readFileSync("supabase/play_live_activity_tokens.sql", "utf8");
  await db.exec(sql); await db.exec(sql);
  const id = "00000000-0000-4000-8000-000000000001";
  await db.query("insert into profiles(id) values ($1)", [id]);
  await db.query("insert into play_live_activity_tokens(token,profile_id,round_id,bundle_id,last_state) values ($1,$2,$3,$4,$5)", ["0123456789abcdef", id, "00000000-0000-4000-8000-000000000002", "site.themaroon.app", "{}"]);
  const grants = await db.query<{ name: string; allowed: boolean }>("select name, has_table_privilege(name, 'public.play_live_activity_tokens', 'select') allowed from unnest(array['anon','authenticated','service_role']) name order by name");
  assert.deepEqual(grants.rows.map(r => [r.name, r.allowed]), [["anon", false], ["authenticated", false], ["service_role", true]]);
  await db.query("update profiles set deleted_at = now() where id = $1", [id]);
  const rows = await db.query<{ count: number }>("select count(*)::int count from play_live_activity_tokens");
  assert.equal(rows.rows[0].count, 0);
 } finally { await db.close(); }
});
