import { test } from "node:test";
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

// The Supabase speed + growth clean-up SQL (project_specs.md, approved 2026-12-24) installed twice in an in-memory
// Postgres (PGlite): no real database. pg_cron isn't in PGlite, so the "pg_cron off" path runs first, then a stand-in
// cron schema checks the timers are set once and switched off.
const TRIP = "11111111-1111-4111-8111-111111111111";
const sql = (name: string) => {
  const text = readFileSync(`supabase/${name}`, "utf8");
  assert.notEqual(text.charCodeAt(0), 0xfeff, `${name} has no byte order mark`);
  return text;
};

async function database() {
  const db = new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role bypassrls;");
  await db.exec("create table public.golf_trips (id uuid primary key); insert into public.golf_trips values ('" + TRIP + "');");
  await db.exec(sql("golf_trip_predict_candles.sql"));
  return db;
}

/** A stand-in for pg_cron: cron.job plus schedule / unschedule. */
async function fakeCron(db: PGlite) {
  await db.exec(`create schema cron;
    create table cron.job (jobid bigserial primary key, jobname text, schedule text, command text);
    create function cron.schedule(n text, s text, c text) returns bigint language sql as $$ insert into cron.job (jobname, schedule, command) values (n, s, c) returning jobid $$;
    create function cron.unschedule(id bigint) returns boolean language sql as $$ delete from cron.job where jobid = id returning true $$;`);
}
const jobs = async (db: PGlite, name: string) => (await db.query<{ n: number }>("select count(*)::int as n from cron.job where jobname = $1", [name])).rows[0].n;

test("predict_last_real_prices: one row per outcome, its newest real price; service role only", async () => {
  const db = await database();
  try {
    const migration = sql("predict_latest_real_prices.sql");
    await db.exec(migration);
    await db.exec(migration);
    const add = (key: string, outcome: number, minutesAgo: number, close: number, volume: number) => db.query(
      "insert into public.golf_trip_predict_candles (golf_trip_id, bet_key, outcome, bucket, open, high, low, close, volume) values ($1, $2, $3, now() - make_interval(mins => $4), $5, $5, $5, $5, $6)",
      [TRIP, key, outcome, minutesAgo, close, volume]);
    await add("teamWinner", 0, 30, 0.55, 0.000001);
    await add("teamWinner", 0, 10, 0.61, 25); // newest real price
    await add("teamWinner", 0, 1, 0.70, 0); // a phone tick: not real
    await add("teamWinner", 1, 20, 0.39, 0.000001);
    await add("drift", 0, 5, 0.5, 0); // never had a real price
    const { rows } = await db.query<{ bet_key: string; outcome: number; close: number }>(
      "select * from public.predict_last_real_prices($1) order by bet_key, outcome", [TRIP]);
    assert.deepEqual(rows.map((r) => [r.bet_key, r.outcome, r.close]), [["teamWinner", 0, 0.61], ["teamWinner", 1, 0.39]]);
    const index = await db.query("select 1 from pg_indexes where indexname = 'golf_trip_predict_candles_real_idx'");
    assert.equal(index.rows.length, 1);
    for (const role of ["anon", "authenticated"]) {
      await db.exec(`set role ${role}`);
      await assert.rejects(db.query("select * from public.predict_last_real_prices($1)", [TRIP]));
      await db.exec("reset role");
    }
  } finally { await db.close(); }
});

test("predict candle retention: only old unseen phone ticks go; the daily timer is set once", async () => {
  const db = await database();
  try {
    // One bet: 10,005 old phone ticks (the 5 oldest are outside the newest 10,000), 3 old real prices, 1 old tick on another bet.
    await db.exec(`insert into public.golf_trip_predict_candles (golf_trip_id, bet_key, outcome, bucket, open, high, low, close, volume)
      select '${TRIP}', 'teamWinner', 0, now() - interval '20 days' - make_interval(mins => g * 10), 0.5, 0.5, 0.5, 0.5, 0 from generate_series(1, 10005) g;
      insert into public.golf_trip_predict_candles (golf_trip_id, bet_key, outcome, bucket, open, high, low, close, volume)
      select '${TRIP}', 'teamWinner', 1, now() - interval '400 days' - make_interval(mins => g), 0.5, 0.5, 0.5, 0.5, 0.000001 from generate_series(1, 3) g;
      insert into public.golf_trip_predict_candles (golf_trip_id, bet_key, outcome, bucket, open, high, low, close, volume)
      values ('${TRIP}', 'lowRound:71.5', 0, now() - interval '400 days', 0.2, 0.2, 0.2, 0.2, 0);`);
    const migration = sql("predict_candle_retention.sql");
    await db.exec(migration); // pg_cron off: trims, no timer
    const count = async () => (await db.query<{ ticks: number; real: number }>(
      "select count(*) filter (where volume = 0)::int as ticks, count(*) filter (where volume > 0)::int as real from public.golf_trip_predict_candles")).rows[0];
    // The 5 oldest teamWinner ticks go; real prices and the other bet's only tick stay.
    assert.deepEqual(await count(), { ticks: 10000 + 1, real: 3 });
    await db.exec(migration);
    assert.deepEqual(await count(), { ticks: 10001, real: 3 }, "running again removes nothing more");
    await fakeCron(db);
    await db.exec(migration);
    await db.exec(migration);
    assert.equal(await jobs(db, "balata-prune-predict-candles"), 1);
    await db.exec("set role authenticated");
    await assert.rejects(db.query("select public.prune_predict_candles()"));
  } finally { await db.close(); }
});

test("course map history: keeps the newest 20 of each shape plus the last 90 days; weekly timer set once", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table public.course_map_feature_revisions (feature_id uuid not null, revision integer not null, saved_at timestamptz not null default now(), primary key (feature_id, revision));
      insert into public.course_map_feature_revisions select 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', g, now() - interval '200 days' + make_interval(mins => g) from generate_series(1, 30) g;
      insert into public.course_map_feature_revisions select 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', g, now() - interval '10 days' from generate_series(1, 30) g;`);
    const migration = sql("course_map_history_retention.sql");
    await db.exec(migration);
    await db.exec(migration);
    const { rows } = await db.query<{ feature_id: string; n: number; oldest: number }>(
      "select feature_id::text, count(*)::int as n, min(revision) as oldest from public.course_map_feature_revisions group by 1 order by 1");
    assert.deepEqual(rows.map((r) => [r.n, r.oldest]), [[20, 11], [30, 1]], "old shape keeps its newest 20; recent shape keeps all");
    await fakeCron(db);
    await db.exec(migration);
    await db.exec(migration);
    assert.equal(await jobs(db, "balata-prune-course-map-revisions"), 1);
  } finally { await db.close(); }
});

test("season calendar retire: switches off season-calendar-handoff, safe with or without pg_cron", async () => {
  const db = new PGlite();
  try {
    const migration = sql("season_calendar_retire.sql");
    await db.exec(migration); // pg_cron off: does nothing
    await fakeCron(db);
    await db.exec("select cron.schedule('season-calendar-handoff', '* * * * *', 'select 1'); select cron.schedule('balata-push-reminders', '*/5 * * * *', 'select 1');");
    await db.exec(migration);
    await db.exec(migration);
    assert.equal(await jobs(db, "season-calendar-handoff"), 0);
    assert.equal(await jobs(db, "balata-push-reminders"), 1, "other timers are left alone");
  } finally { await db.close(); }
});
