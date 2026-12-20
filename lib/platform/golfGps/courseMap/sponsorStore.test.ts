import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { parseSetupInput } from "../../../courseKit/tournamentSetup";
import type { DatabaseCall } from "../repository/courseStore";
import { createCourseMapStore, CourseMapStoreError, SPONSORS_NOT_SET_UP_MESSAGE } from "./courseMapStore";

// Runs supabase/golf_course_data.sql + course_tournament_setups.sql + course_sponsors.sql in an in-memory Postgres
// (PGlite): no real database. PGlite has no Supabase storage, so a stand-in storage.buckets table is made first.
const USER = "11111111-1111-4111-8111-111111111111";
const LAGER = "5b1d7a52-1c7e-4b0a-9f3e-0a1b2c3d4e5f", MARK = "6b1d7a52-1c7e-4b0a-9f3e-0a1b2c3d4e5f";
const SQL = () => readFileSync("supabase/course_sponsors.sql", "utf8");

async function database() {
  const db = new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role;");
  await db.exec("create schema storage; create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);");
  await db.exec(readFileSync("supabase/golf_course_data.sql", "utf8"));
  await db.exec(readFileSync("supabase/course_tournament_setups.sql", "utf8"));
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

const lager = { id: LAGER, name: "Sample Lager", panelColor: "#13233f", artPath: `${LAGER}/a.png`, artWidth: 1200, artHeight: 300 };
const mark = { id: MARK, name: "another mark", panelColor: "#ffffff", artPath: `${MARK}/b.webp`, artWidth: 512, artHeight: 512 };

test("an empty list, then sponsors A to Z with their artwork and color", async () => {
  const { store } = await database();
  assert.deepEqual(await store.listSponsors(), []);
  const added = await store.saveSponsor(lager, USER, true);
  assert.equal(added.oldArtPath, null);
  const { updatedAt, ...rest } = added.sponsor;
  assert.deepEqual(rest, { id: LAGER, name: "Sample Lager", artPath: `${LAGER}/a.png`, artWidth: 1200, artHeight: 300, panelColor: "#13233f", courses: 0 });
  assert.ok(!Number.isNaN(Date.parse(updatedAt)));
  await store.saveSponsor(mark, USER, true);
  assert.deepEqual((await store.listSponsors()).map((s) => s.name), ["another mark", "Sample Lager"]);
});

test("a change keeps the artwork unless new artwork is sent, and then hands back the old file to delete", async () => {
  const { store } = await database();
  await store.saveSponsor(lager, USER, true);
  const renamed = await store.saveSponsor({ id: LAGER, name: "Sample Lager Light", panelColor: "#000000" }, USER, false);
  assert.deepEqual([renamed.sponsor.name, renamed.sponsor.panelColor, renamed.sponsor.artPath, renamed.sponsor.artWidth, renamed.oldArtPath], ["Sample Lager Light", "#000000", `${LAGER}/a.png`, 1200, null]);
  const newArt = await store.saveSponsor({ id: LAGER, name: "Sample Lager Light", panelColor: "#000000", artPath: `${LAGER}/c.png`, artWidth: 800, artHeight: 800 }, USER, false);
  assert.deepEqual([newArt.sponsor.artPath, newArt.sponsor.artWidth, newArt.sponsor.artHeight, newArt.oldArtPath], [`${LAGER}/c.png`, 800, 800, `${LAGER}/a.png`]);
  await assert.rejects(store.saveSponsor({ ...mark }, USER, false), (e: unknown) => e instanceof CourseMapStoreError && e.code === "sponsor_not_found");
});

test("the table refuses fields the server would never send", async () => {
  const { store } = await database();
  for (const bad of [{ ...lager, name: "" }, { ...lager, name: "x".repeat(61) }, { ...lager, panelColor: "red" }, { ...lager, panelColor: "#FFFFFF" }, { ...lager, artWidth: 0 }, { ...lager, artHeight: 9000 }]) {
    await assert.rejects(store.saveSponsor(bad, USER, true), CourseMapStoreError, JSON.stringify(bad));
  }
  assert.deepEqual(await store.listSponsors(), []);
});

test("each sponsor says how many saved course layouts use it", async () => {
  const { store, courseId } = await database();
  await store.saveSponsor(lager, USER, true); await store.saveSponsor(mark, USER, true);
  await store.saveTournament(courseId, parseSetupInput({ name: "Maroon Masters", theme: "maroonMasters", official: true, show: true, expectedVersion: 0, pieces: [
    { id: "piece-0001", kind: "grandstand", position: [-121.9, 36.5], rotationDeg: 0, lift: 0, sponsor: LAGER },
    { id: "piece-0002", kind: "leaderboard", position: [-121.9, 36.5], rotationDeg: 0, lift: 0, sponsor: LAGER },
  ] }), USER);
  const list = await store.listSponsors();
  assert.deepEqual(list.map((s) => [s.name, s.courses]), [["another mark", 0], ["Sample Lager", 1]]);
});

test("removing a sponsor hands back its artwork file; removing it again finds nothing", async () => {
  const { store } = await database();
  await store.saveSponsor(lager, USER, true);
  assert.equal(await store.removeSponsor(LAGER), `${LAGER}/a.png`);
  assert.equal(await store.removeSponsor(LAGER), null);
  assert.deepEqual(await store.listSponsors(), []);
});

test("the SQL file is safe to run twice, keeps the sponsors, closes the table to the browser and makes a public picture bucket", async () => {
  const { db, store } = await database();
  await store.saveSponsor(lager, USER, true);
  await db.exec(SQL());
  assert.equal((await store.listSponsors()).length, 1);
  const table = await db.query<{ open: boolean }>("select has_table_privilege('anon', 'public.course_sponsors', 'select') or has_table_privilege('authenticated', 'public.course_sponsors', 'select') or has_table_privilege('authenticated', 'public.course_sponsors', 'insert') as open");
  assert.equal(table.rows[0].open, false);
  for (const fn of ["list_course_sponsors()", "save_course_sponsor(jsonb, uuid, boolean)", "remove_course_sponsor(uuid)"]) {
    const { rows } = await db.query<{ open: boolean }>(`select has_function_privilege('anon', 'public.${fn}', 'execute') or has_function_privilege('authenticated', 'public.${fn}', 'execute') as open`);
    assert.equal(rows[0].open, false, fn);
  }
  const bucket = await db.query<{ public: boolean; file_size_limit: number; allowed_mime_types: string[] }>("select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'sponsor-art'");
  assert.deepEqual(bucket.rows.map((b) => [b.public, Number(b.file_size_limit), b.allowed_mime_types]), [[true, 4194304, ["image/png", "image/jpeg", "image/webp"]]]);
});

test("a database that hasn't had the SQL run says which file to run", async () => {
  const store = createCourseMapStore(async () => { throw new Error("Could not find the function public.list_course_sponsors in the schema cache"); });
  const named = (e: unknown) => e instanceof CourseMapStoreError && e.code === "not_set_up" && e.message === SPONSORS_NOT_SET_UP_MESSAGE;
  await assert.rejects(store.listSponsors(), named);
  await assert.rejects(store.saveSponsor(lager, USER, true), named);
  await assert.rejects(store.removeSponsor(LAGER), named);
});
