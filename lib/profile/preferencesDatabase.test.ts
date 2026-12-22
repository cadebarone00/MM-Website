import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { database, sqlFile } from "../platform/testDatabase.ts";
import { preferencesFromRow } from "./preferences.ts";

// --- Database: supabase/profile_preferences.sql ------------------------------------------------------------------

async function setup(): Promise<PGlite> {
  const db = await database();
  for (const file of ["golf_trips.sql", "golf_trip_invitations.sql", "profile_v1.sql"]) await db.exec(sqlFile(file));
  for (let run = 0; run < 2; run++) await db.exec(sqlFile("profile_preferences.sql"));
  return db;
}
async function golfer(db: PGlite, username: string) {
  const id = randomUUID();
  await db.query("insert into auth.users values ($1)", [id]);
  await db.query("select create_my_profile($1, $2, $3)", [id, `${username}@example.com`, JSON.stringify({ displayName: username, username })]);
  return id;
}
const change = async (db: PGlite, who: string, body: object) => (await db.query<{ r: unknown }>("select set_my_preference($1, $2) as r", [who, JSON.stringify(body)])).rows[0].r;

test("one change at a time; the rest keep their values; the app reads the result with defaults filled in", async () => {
  const db = await setup();
  const me = await golfer(db, "samuel");
  await change(db, me, { notification: "chat", channel: "push", on: false });
  await change(db, me, { notification: "friendRequests", channel: "email", on: false });
  await change(db, me, { distance: "meters" });
  await change(db, me, { usualTees: "Blue" });
  const saved = await change(db, me, { scoreEntry: "full" });
  const prefs = preferencesFromRow(saved);
  assert.deepEqual(prefs.notifications.chat, { push: false, email: false }, "chat email stays at its default (off)");
  assert.deepEqual(prefs.notifications.friendRequests, { push: true, email: false });
  assert.deepEqual(prefs.notifications.tripInvites, { push: true, email: true }, "untouched types keep the defaults");
  assert.deepEqual([prefs.distance, prefs.usualTees, prefs.scoreEntry], ["meters", "Blue", "full"]);
  assert.equal((await change(db, me, { usualTees: "" }) as { usualTees: string }).usualTees, "", "tees can be cleared");
  assert.equal(prefs.colorScheme, "balata", "colour scheme starts as Balata");
  const recoloured = preferencesFromRow(await change(db, me, { colorScheme: "green" }));
  assert.deepEqual([recoloured.colorScheme, recoloured.distance], ["green", "meters"], "colour scheme saves without touching the rest");
  await assert.rejects(change(db, me, { colorScheme: "pink" }), /colour schemes/);
});

test("a table made before colour schemes gets the column when the file is run again", async () => {
  const db = await database();
  for (const file of ["golf_trips.sql", "golf_trip_invitations.sql", "profile_v1.sql"]) await db.exec(sqlFile(file));
  await db.exec(sqlFile("profile_preferences.sql").replace(/alter table public\.profile_preferences add column if not exists color_scheme[^;]*;/, ""));
  await db.exec(sqlFile("profile_preferences.sql"));
  const me = await golfer(db, "samuel");
  assert.equal(preferencesFromRow(await change(db, me, { colorScheme: "stone" })).colorScheme, "stone");
});

test("anything else is refused and nothing changes; closed accounts lose their preferences", async () => {
  const db = await setup();
  const me = await golfer(db, "samuel");
  await change(db, me, { distance: "meters" });
  for (const body of [{ notification: "spam", channel: "push", on: true }, { notification: "chat", channel: "sms", on: true }, { notification: "chat", channel: "push", on: "yes" },
    { distance: "feet" }, { usualTees: "Purple" }, { scoreEntry: "pro" }, {}]) {
    await assert.rejects(change(db, me, body), /know|Yards|tee|Simple|Nothing/, JSON.stringify(body));
  }
  assert.equal((await db.query<{ d: string }>("select distance_unit d from profile_preferences where profile_id = $1", [me])).rows[0].d, "meters");
  await assert.rejects(change(db, randomUUID(), { distance: "yards" }), /No account/);
  await db.query("update profiles set deleted_at = now() where id = $1", [me]);
  assert.equal((await db.query("select 1 from profile_preferences where profile_id = $1", [me])).rows.length, 0);
});

// --- Database: supabase/golf_presets.sql (Golf Settings, 2026-11-28) ----------------------------------------------

test("golf presets: run twice, save as one object, keep the other settings, and refuse anything that isn't an object", async () => {
  const db = await setup();
  for (let run = 0; run < 2; run++) await db.exec(sqlFile("golf_presets.sql"));
  const me = await golfer(db, "samuel");
  assert.deepEqual(preferencesFromRow(await change(db, me, { distance: "meters" })).golf.holes, "18", "no presets saved yet = the defaults");
  const saved = preferencesFromRow(await change(db, me, { golf: { holes: "back", startHole: 1, gameId: "skins", stats: { putts: true, fairways: false, greens: true, penalties: false } } }));
  assert.deepEqual([saved.golf.holes, saved.golf.gameId, saved.golf.stats.fairways, saved.distance], ["back", "skins", false, "meters"]);
  const after = preferencesFromRow(await change(db, me, { usualTees: "Blue" }));
  assert.equal(after.golf.gameId, "skins", "another change keeps the presets");
  for (const golf of ["18", 5, [1, 2], null]) await assert.rejects(change(db, me, { golf }), /golf settings/, JSON.stringify(golf));
});

// --- Database: supabase/color_scheme_balata_default.sql (Balata green is the default, 2026-12-22) -------------------

test("Balata default: an older database learns 'balata', new rows start on it, saved Maroon rows stay, safe to run twice", async () => {
  // The database as it was before: colour list without 'balata', default 'maroon', and the newest save function.
  const before = (file: string) => sqlFile(file).replaceAll("('balata', 'maroon', 'green'", "('maroon', 'green'").replace("color_scheme text not null default 'balata'", "color_scheme text not null default 'maroon'");
  const db = await database();
  for (const file of ["golf_trips.sql", "golf_trip_invitations.sql", "profile_v1.sql"]) await db.exec(sqlFile(file));
  await db.exec(before("profile_preferences.sql"));
  await db.exec(before("golf_presets.sql"));
  const old = await golfer(db, "olduser");
  await change(db, old, { distance: "meters" });
  const chose = await golfer(db, "chosemaroon");
  await change(db, chose, { colorScheme: "maroon" });
  await assert.rejects(change(db, old, { colorScheme: "balata" }), /colour schemes/, "before: balata is refused");

  for (let run = 0; run < 2; run++) await db.exec(sqlFile("color_scheme_balata_default.sql"));
  const scheme = async (id: string) => (await db.query<{ s: string }>("select color_scheme s from profile_preferences where profile_id = $1", [id])).rows[0].s;
  assert.deepEqual([await scheme(old), await scheme(chose)], ["maroon", "maroon"], "saved rows are not changed");
  const fresh = await golfer(db, "newuser");
  assert.equal(preferencesFromRow(await change(db, fresh, { distance: "yards" })).colorScheme, "balata", "a new row starts on Balata");
  const picked = await change(db, old, { colorScheme: "balata" }) as { colorScheme: string; golf: unknown };
  assert.equal(picked.colorScheme, "balata");
  assert.ok("golf" in picked, "the newest save function (golf presets) is kept, only its colour list changed");
  await assert.rejects(change(db, old, { colorScheme: "pink" }), /colour schemes/);
  await assert.rejects(db.query("update profile_preferences set color_scheme = 'pink' where profile_id = $1", [old]), /check/);
});
