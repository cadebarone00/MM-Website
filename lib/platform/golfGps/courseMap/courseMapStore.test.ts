import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import type { DatabaseCall } from "../repository/courseStore";
import { createCourseMapStore, CourseMapStoreError } from "./courseMapStore";
import type { FeatureInput, Position } from "./features";

// Runs supabase/golf_course_data.sql + supabase/course_map_features.sql in an in-memory Postgres (PGlite): no real database.
const USER = "11111111-1111-4111-8111-111111111111";
const SQL = () => readFileSync("supabase/course_map_features.sql", "utf8");

async function database() {
  const db = new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role;");
  await db.exec(readFileSync("supabase/golf_course_data.sql", "utf8"));
  await db.exec("create table public.player_rounds (course_ref text);");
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
  const courseId = rows[0].id;
  await db.query(`insert into golf_course_external_ids (course_id, position, provider, external_id) values ($1, 0, 'golf_course_api', '7k2m9qb4')`, [courseId]);
  return { db, store: createCourseMapStore(call), courseId };
}

const square = (shift = 0): Position[] => [[-121.9 + shift, 36.5], [-121.899 + shift, 36.5], [-121.899 + shift, 36.501], [-121.9 + shift, 36.501], [-121.9 + shift, 36.5]];
const trees = (extra: Partial<FeatureInput> = {}): FeatureInput =>
  ({ kind: "trees", geometry: { type: "Polygon", coordinates: [square()] }, holes: [18], imagery: { product: "USGSImageryOnly" }, ...extra });
const refused = (code: CourseMapStoreError["code"]) => (e: unknown) => e instanceof CourseMapStoreError && e.code === code;

test("a new course has no shapes, no layer choices and version 0", async () => {
  const { store, courseId } = await database();
  assert.deepEqual(await store.load(courseId), { features: [], layers: {}, version: 0, scorecardOverrides: [], gpsScoringReady: false });
});

test("the GPS scoring switch round-trips, and survives course_map_features.sql being run again", async () => {
  const { store, courseId, db } = await database();
  await db.exec(readFileSync("supabase/course_gps_scoring_ready.sql", "utf8"));
  assert.equal((await store.load(courseId)).gpsScoringReady, false);
  await store.setGpsScoringReady(courseId, true);
  const on = await store.load(courseId);
  assert.equal(on.gpsScoringReady, true);
  assert.equal(on.version, 1);
  await db.exec(SQL());
  assert.equal((await store.load(courseId)).gpsScoringReady, true);
  await db.exec(readFileSync("supabase/course_gps_scoring_ready.sql", "utf8")); // safe to run twice
  assert.equal((await store.load(courseId)).gpsScoringReady, true);
  await store.setGpsScoringReady(courseId, false);
  assert.equal((await store.load(courseId)).gpsScoringReady, false);
  await assert.rejects(store.setGpsScoringReady("99999999-9999-4999-8999-999999999999", true), refused("not_found"));
  const { rows } = await db.query<{ open: boolean }>("select has_function_privilege('anon', 'public.set_course_gps_scoring_ready(uuid, boolean)', 'execute') as open");
  assert.equal(rows[0].open, false);
});

test("both SQL files define get_course_map exactly the same way", () => {
  const definition = (file: string) => {
    const match = readFileSync(file, "utf8").match(/create or replace function public\.get_course_map\(p_course uuid\)[\s\S]*?\$\$;/);
    assert.ok(match, file);
    return match[0].replace(/\s+/g, " ").trim();
  };
  assert.equal(definition("supabase/course_gps_scoring_ready.sql"), definition("supabase/course_map_features.sql"));
});

test("the GPS scoring switch reports not set up until its SQL file is run", async () => {
  const { store, courseId } = await database();
  await assert.rejects(store.setGpsScoringReady(courseId, true), refused("not_set_up"));
  assert.equal((await store.load(courseId)).gpsScoringReady, false);
});

test("saving into a layer that is still OpenStreetMap's is refused", async () => {
  const { store, courseId } = await database();
  await assert.rejects(store.saveFeature(courseId, trees(), USER), refused("layer_is_osm"));
  assert.equal((await store.load(courseId)).features.length, 0);
});

test("a shape saves, gets revisions, and refuses a stale save", async () => {
  const { store, courseId } = await database();
  await store.setLayer(courseId, "trees", "balata", USER);
  const before = (await store.load(courseId)).version;

  const saved = await store.saveFeature(courseId, trees(), USER);
  assert.equal(saved.revision, 1);
  assert.equal(saved.source, "balata");
  assert.equal(saved.kind, "trees");
  assert.deepEqual(saved.holes, [18]);
  assert.deepEqual(saved.imagery, { product: "USGSImageryOnly" });
  assert.equal(saved.drawnBy, USER);
  const loaded = await store.load(courseId);
  assert.ok(loaded.version > before);
  assert.deepEqual(loaded.layers, { trees: "balata" });
  assert.deepEqual(loaded.features.map((f) => f.id), [saved.id]);

  const moved = trees({ id: saved.id, expectedRevision: 1, geometry: { type: "Polygon", coordinates: [square(0.001)] } });
  assert.equal((await store.saveFeature(courseId, moved, USER)).revision, 2);

  const stale = trees({ id: saved.id, expectedRevision: 1, geometry: { type: "Polygon", coordinates: [square(0.005)] } });
  await assert.rejects(store.saveFeature(courseId, stale, USER), refused("stale_revision"));
  assert.deepEqual((await store.load(courseId)).features[0].geometry, moved.geometry);
});

test("delete hides a shape, history keeps it, restore brings an old version back", async () => {
  const { store, courseId } = await database();
  await store.setLayer(courseId, "trees", "balata", USER);
  const first = await store.saveFeature(courseId, trees(), USER);
  await store.saveFeature(courseId, trees({ id: first.id, expectedRevision: 1, geometry: { type: "Polygon", coordinates: [square(0.001)] } }), USER);
  await store.deleteFeature(first.id, USER);
  assert.equal((await store.load(courseId)).features.length, 0);

  const history = await store.revisions(first.id);
  assert.deepEqual(history.map((r) => [r.revision, r.deleted]), [[1, false], [2, false], [3, true]]);
  assert.equal(history[0].savedBy, USER);

  const restored = await store.restoreFeature(first.id, 1, USER);
  assert.equal(restored.revision, 4);
  assert.deepEqual(restored.geometry, first.geometry);
  assert.deepEqual((await store.load(courseId)).features.map((f) => f.id), [first.id]);
});

test("unknown shapes are reported as not found", async () => {
  const { store, courseId } = await database();
  await store.setLayer(courseId, "trees", "balata", USER);
  const missing = "99999999-9999-4999-8999-999999999999";
  await assert.rejects(store.saveFeature(courseId, trees({ id: missing, expectedRevision: 1 }), USER), refused("not_found"));
  await assert.rejects(store.deleteFeature(missing, USER), refused("not_found"));
  await assert.rejects(store.restoreFeature(missing, 1, USER), refused("not_found"));
});

test("tee sets and penalty color are stored with the shape", async () => {
  const { store, courseId } = await database();
  await store.setLayer(courseId, "tee", "balata", USER);
  await store.setLayer(courseId, "penalty_area", "balata", USER);
  const tee = await store.saveFeature(courseId, trees({ kind: "tee", teeSetKeys: ["black", "blue"], holes: [1] }), USER);
  const area = await store.saveFeature(courseId, trees({ kind: "penalty_area", penaltyColor: "red", holes: [1, 2] }), USER);
  assert.deepEqual(tee.teeSetKeys, ["black", "blue"]);
  assert.equal(area.penaltyColor, "red");
  assert.deepEqual(area.holes, [1, 2]);
  assert.equal(tee.penaltyColor, undefined);
});

test("switching a layer back to OpenStreetMap keeps the Balata shapes stored", async () => {
  const { store, courseId, db } = await database();
  await store.setLayer(courseId, "trees", "balata", USER);
  await store.saveFeature(courseId, trees(), USER);
  await store.setLayer(courseId, "trees", "osm", USER);
  assert.deepEqual((await store.load(courseId)).layers, { trees: "osm" });
  assert.equal((await db.query<{ n: number }>("select count(*)::int as n from course_map_features")).rows[0].n, 1);
});

test("a course's location can be set and changed, beside the imported course", async () => {
  const { store, courseId, db } = await database();
  await store.setLocation(courseId, { lat: 33.8084, lng: -116.4337 }, USER);
  await store.setLocation(courseId, { lat: 33.81, lng: -116.43 }, USER);
  const state = await store.load(courseId);
  assert.deepEqual(state.location, { lat: 33.81, lng: -116.43 });
  assert.equal(state.version, 2);
  const { rows } = await db.query<{ latitude: number | null }>("select latitude from golf_courses where id = $1", [courseId]);
  assert.equal(rows[0].latitude, null); // the imported row is untouched
});

test("a bush area can be saved, also on a database made before bush areas existed", async () => {
  const { store, courseId, db } = await database();
  await db.exec("alter table course_map_features drop constraint course_map_features_kind_check; alter table course_map_features add constraint course_map_features_kind_check check (kind in ('tee', 'green'));");
  await db.exec(SQL());
  await store.setLayer(courseId, "bushes", "balata", USER);
  assert.equal((await store.saveFeature(courseId, trees({ kind: "bushes" }), USER)).kind, "bushes");
});

test("scorecard fixes round-trip", async () => {
  const { store, courseId } = await database();
  await store.saveScorecardOverride(courseId, { holeNumber: 18, teeSetKey: "", par: 5, strokeIndex: 8 }, USER);
  await store.saveScorecardOverride(courseId, { holeNumber: 18, teeSetKey: "blue", yardage: 543 }, USER);
  await store.saveScorecardOverride(courseId, { holeNumber: 18, teeSetKey: "blue", yardage: 541 }, USER);
  const { scorecardOverrides, version } = await store.load(courseId);
  assert.deepEqual(scorecardOverrides, [{ holeNumber: 18, teeSetKey: "", par: 5, strokeIndex: 8 }, { holeNumber: 18, teeSetKey: "blue", yardage: 541 }]);
  assert.equal(version, 3);
});

test("coverage seeds list every library course with its player rounds and what each hole has", async () => {
  const { store, courseId, db } = await database();
  await db.query("insert into player_rounds (course_ref) values ($1), ('7k2m9qb4'), ('someone-else')", [`maroon:${courseId}`]);
  const hole = async (number: number) => (await db.query<{ id: string }>(
    `insert into golf_holes (course_id, number, par, coverage, coverage_level, verification) values ($1, $2, 4, '{}', 'mapped', '{"status":"imported"}') returning id`, [courseId, number])).rows[0].id;
  const first = await hole(1);
  await hole(2);
  await db.query(`insert into golf_hole_tees (hole_id, position, key, name, yardage, license) values ($1, 0, 'blue', 'Blue', 400, 'GolfCourseAPI-terms')`, [first]);
  await db.query(`insert into golf_hole_tees (hole_id, position, key, name, location, license) values ($1, 1, 'osm', 'Tee', '{"kind":"point"}', 'ODbL-1.0')`, [first]);
  await db.query(`insert into golf_hole_features (hole_id, position, kind, key, data, license) values ($1, 0, 'green', 'g', '{}', 'ODbL-1.0')`, [first]);
  await store.setLayer(courseId, "trees", "balata", USER);
  await store.saveFeature(courseId, trees({ holes: [1, 2] }), USER);
  const gone = await store.saveFeature(courseId, trees(), USER);
  await store.deleteFeature(gone.id, USER);

  assert.deepEqual(await store.coverageSeeds(), [{
    id: courseId, name: "Test Links", city: "Pebble Beach", state: "CA", holeCount: 18, playerRounds: 2,
    holes: [{ number: 1, yards: true, tee: true, green: true }, { number: 2, yards: false, tee: false, green: false }],
    layers: { trees: "balata" }, balata: [{ kind: "trees", holes: [1, 2] }],
  }]);
});

test("the SQL file is safe to run twice and the tables are closed to the browser", async () => {
  const { db } = await database();
  await db.exec(SQL());
  for (const table of ["course_map_features", "course_map_feature_revisions", "course_map_layers", "course_map_state", "course_scorecard_overrides"]) {
    const { rows } = await db.query<{ open: boolean }>(`select has_table_privilege('anon', 'public.${table}', 'select') or has_table_privilege('authenticated', 'public.${table}', 'select') as open`);
    assert.equal(rows[0].open, false, table);
  }
  const { rows } = await db.query<{ open: boolean }>("select has_function_privilege('anon', 'public.get_course_map(uuid)', 'execute') as open");
  assert.equal(rows[0].open, false);
});

test("a database that hasn't had the SQL run reports not_set_up", async () => {
  const store = createCourseMapStore(async () => { throw new Error('relation "course_map_features" does not exist'); });
  await assert.rejects(store.load("8c0a3c1e-1111-4222-8333-444455556666"), refused("not_set_up"));
  const missingFunction = createCourseMapStore(async () => { throw new Error("Could not find the function public.get_course_map(p_course) in the schema cache"); });
  await assert.rejects(missingFunction.coverageSeeds(), refused("not_set_up"));
});
