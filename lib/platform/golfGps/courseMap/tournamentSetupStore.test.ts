import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { parseSetupInput, type SetupInput } from "../../../courseKit/tournamentSetup";
import type { DatabaseCall } from "../repository/courseStore";
import { createCourseMapStore, CourseMapStoreError, TOURNAMENT_NOT_SET_UP_MESSAGE } from "./courseMapStore";

// Runs supabase/golf_course_data.sql + supabase/course_tournament_setups.sql in an in-memory Postgres (PGlite): no real database.
const USER = "11111111-1111-4111-8111-111111111111";
const SQL = () => readFileSync("supabase/course_tournament_setups.sql", "utf8");

async function database() {
  const db = new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role;");
  await db.exec(readFileSync("supabase/golf_course_data.sql", "utf8"));
  await db.exec(SQL());
  const call: DatabaseCall = async (fn, args) => {
    const names = Object.keys(args);
    const { rows } = await db.query<{ result: unknown }>(`select public.${fn}(${names.map((n, i) => `${n} => $${i + 1}`).join(", ")}) as result`,
      names.map((n) => (typeof args[n] === "object" && args[n] !== null ? JSON.stringify(args[n]) : args[n])));
    return rows[0].result;
  };
  const { rows } = await db.query<{ id: string }>(
    `insert into golf_courses (name, address, hole_count, coverage, coverage_level, verification)
     values ('Test Links', '{"city":"Pebble Beach","state":"CA"}', 18, '{}', 'mapped', '{"status":"imported"}') returning id`);
  return { db, store: createCourseMapStore(call), courseId: rows[0].id };
}

const layout = (expectedVersion: number, extra: Record<string, unknown> = {}): SetupInput => parseSetupInput({
  name: "Maroon Masters", theme: "maroonMasters", official: true, show: true, expectedVersion,
  pieces: [{ id: "piece-0001", kind: "grandstand", position: [-121.9, 36.5], rotationDeg: 90, lift: -1.25, stand: { type: "pavilion", widthM: 34 } },
    { id: "piece-0002", kind: "flags", position: [-121.901, 36.5], rotationDeg: 0, lift: 0, lengthM: 10 }],
  ...extra,
});
const refused = (code: CourseMapStoreError["code"]) => (e: unknown) => e instanceof CourseMapStoreError && e.code === code;

test("a course with nothing saved has no layout", async () => {
  const { store, courseId } = await database();
  assert.equal(await store.loadTournament(courseId), null);
});

test("a saved layout comes back exactly as saved, and its version goes up on each save", async () => {
  const { store, courseId } = await database();
  const sent: Partial<SetupInput> = layout(0); delete sent.expectedVersion;
  const saved = await store.saveTournament(courseId, layout(0), USER);
  assert.deepEqual(saved, { ...sent, version: 1 });
  assert.deepEqual(await store.loadTournament(courseId), saved);
  const again = await store.saveTournament(courseId, layout(1, { name: "Balata Open", theme: "balata", official: false, show: false, pieces: [] }), USER);
  assert.deepEqual(again, { name: "Balata Open", theme: "balata", official: false, show: false, pieces: [], version: 2 });
  assert.deepEqual(await store.loadTournament(courseId), again);
});

test("a save from a page that is out of date is refused and nothing is overwritten", async () => {
  const { store, courseId } = await database();
  await assert.rejects(store.saveTournament(courseId, layout(3), USER), refused("stale_setup"));
  assert.equal(await store.loadTournament(courseId), null);
  const saved = await store.saveTournament(courseId, layout(0), USER);
  await assert.rejects(store.saveTournament(courseId, layout(0, { name: "Someone else" }), USER), refused("stale_setup"));
  await assert.rejects(store.saveTournament(courseId, layout(2, { name: "From the future" }), USER), refused("stale_setup"));
  assert.deepEqual(await store.loadTournament(courseId), saved);
});

test("the SQL file is safe to run twice, keeps what was saved, and the table is closed to the browser", async () => {
  const { db, store, courseId } = await database();
  const saved = await store.saveTournament(courseId, layout(0), USER);
  await db.exec(SQL());
  assert.deepEqual(await store.loadTournament(courseId), saved);
  const table = await db.query<{ open: boolean }>("select has_table_privilege('anon', 'public.course_tournament_setups', 'select') or has_table_privilege('authenticated', 'public.course_tournament_setups', 'select') as open");
  assert.equal(table.rows[0].open, false);
  for (const fn of ["get_course_tournament_setup(uuid)", "save_course_tournament_setup(uuid, jsonb, uuid)"]) {
    const { rows } = await db.query<{ open: boolean }>(`select has_function_privilege('anon', 'public.${fn}', 'execute') or has_function_privilege('authenticated', 'public.${fn}', 'execute') as open`);
    assert.equal(rows[0].open, false, fn);
  }
});

test("a database that hasn't had the SQL run says which file to run", async () => {
  const store = createCourseMapStore(async () => { throw new Error("Could not find the function public.get_course_tournament_setup(p_course) in the schema cache"); });
  const named = (e: unknown) => e instanceof CourseMapStoreError && e.code === "not_set_up" && e.message === TOURNAMENT_NOT_SET_UP_MESSAGE;
  await assert.rejects(store.loadTournament("8c0a3c1e-1111-4222-8333-444455556666"), named);
  await assert.rejects(store.saveTournament("8c0a3c1e-1111-4222-8333-444455556666", layout(0), USER), named);
});
