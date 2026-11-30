import { test } from "node:test";
import assert from "node:assert/strict";
import { database, profile, sqlFile } from "../platform/testDatabase.ts";

// --- Database: supabase/app_feed_posts.sql (Play home Feed) --------------------------------------------------------

test("app_feed_posts: runs twice, keeps bad rows out, and only the server role can touch it", async () => {
  const db = await database();
  await db.exec(sqlFile("app_feed_posts.sql"));
  await db.exec(sqlFile("app_feed_posts.sql")); // safe to run more than once
  const cade = await profile(db, "cade");
  const add = (cols: string, vals: unknown[]) => db.query(`insert into app_feed_posts (${cols}) values (${vals.map((_, i) => `$${i + 1}`).join(", ")}) returning id`, vals);

  await add("title, body, created_by", ["Golf Trips are here", "Plan your next trip.", cade]);
  await add("title, image_url, button", ["New look", "https://example.com/a.png", JSON.stringify({ label: "See it", action: "screen", target: "/" })]);
  await assert.rejects(add("title", ["   "]), /check/, "a title is required");
  await assert.rejects(add("title, body", ["T", "x".repeat(501)]), /check/, "text up to 500");
  await assert.rejects(add("title, image_url", ["T", "http://example.com/a.png"]), /check/, "pictures are https only");
  await assert.rejects(add("title, button", ["T", JSON.stringify({ label: "Go" })]), /check/, "a button has label, action and target");

  const live = await db.query<{ title: string }>("select title from app_feed_posts where removed_at is null order by published_at desc, title");
  assert.equal(live.rows.length, 2);

  const grants = await db.query<{ grantee: string }>("select distinct grantee from information_schema.role_table_grants where table_name = 'app_feed_posts'");
  const who = grants.rows.map((r) => r.grantee);
  assert.ok(who.includes("service_role"));
  for (const outsider of ["anon", "authenticated"]) assert.equal(who.includes(outsider), false, `${outsider} can't read or write posts`);
});
