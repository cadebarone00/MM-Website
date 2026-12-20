import assert from "node:assert/strict";
import test from "node:test";
import type { GolfCourse } from "../domain";
import { GolfProviderError } from "../providers/GolfCourseProvider";
import { handleCourseAdminApi, type CourseAdminDeps } from "./adminApi";
import { CourseMapStoreError, type CourseMapState, type CourseMapStore } from "./courseMapStore";
import type { CourseMapFeature } from "./features";
import type { TournamentSetup } from "../../../courseKit/tournamentSetup";

const COURSE_ID = "8c0a3c1e-1111-4222-8333-444455556666";
const FEATURE_ID = "99999999-9999-4999-8999-999999999999";
const USER = "11111111-1111-4111-8111-111111111111";
const BASE = "https://www.example.test/api/admin/course-library";
const coverage = { level: "scorecard" } as unknown as GolfCourse["coverage"];
const verification = { status: "imported" } as const;
const COURSE: GolfCourse = {
  id: COURSE_ID, externalIds: [], name: "Test Links", address: { city: "Pebble Beach", state: "CA" }, location: { lat: 36.5, lng: -121.9 }, holeCount: 18,
  teeSets: [{ id: "blue", name: "Blue" }], sources: [], coverage, verification,
  holes: Array.from({ length: 18 }, (_, i) => ({ id: `h${i + 1}`, number: i + 1, par: 4, coverage, verification, fairways: [], bunkers: [], penaltyAreas: [],
    tees: [{ id: `t${i}`, teeSetId: "blue", name: "Blue", yardage: 400 }] })),
};
const EMPTY: CourseMapState = { features: [], layers: {}, version: 0, scorecardOverrides: [] };
const SQUARE = [[-121.9, 36.5], [-121.899, 36.5], [-121.899, 36.501], [-121.9, 36.501], [-121.9, 36.5]];
const TREES = { kind: "trees", geometry: { type: "Polygon", coordinates: [SQUARE] }, holes: [18], imagery: { product: "USGSImageryOnly" } };
const SEED_HOLES = Array.from({ length: 18 }, (_, i) => ({ number: i + 1, yards: true, tee: i < 10, green: i < 10 }));
const SAVED: CourseMapFeature = { ...(TREES as unknown as CourseMapFeature), id: FEATURE_ID, source: "balata", revision: 1 };

const PIECE = { id: "piece-0001", kind: "grandstand", position: [-121.9, 36.5], rotationDeg: 90, lift: -1 };
const LAYOUT: TournamentSetup = { name: "Maroon Masters", theme: "maroonMasters", official: true, show: true, pieces: [], version: 1 };

function setup(overrides: { store?: Partial<CourseMapStore>; deps?: Partial<CourseAdminDeps> } = {}) {
  const calls: unknown[][] = [];
  const log = <T>(name: string, result: T) => async (...args: unknown[]) => { calls.push([name, ...args]); return result; };
  const store: CourseMapStore = {
    load: log("load", EMPTY), saveFeature: log("saveFeature", SAVED), deleteFeature: log("deleteFeature", undefined),
    revisions: log("revisions", [{ revision: 1, savedAt: "2026-12-17T00:00:00Z", savedBy: USER, deleted: false }]),
    restoreFeature: log("restoreFeature", SAVED), setLayer: log("setLayer", undefined), setLocation: log("setLocation", undefined), setGpsScoringReady: log("setGpsScoringReady", undefined), saveScorecardOverride: log("saveScorecardOverride", undefined),
    coverageSeeds: log("coverageSeeds", [
      { id: COURSE_ID, name: "Test Links", city: "Pebble Beach", state: "CA", holeCount: 18, playerRounds: 2, holes: SEED_HOLES, layers: {}, balata: [] },
      { id: "7c0a3c1e-1111-4222-8333-444455556666", name: "Busy Muni", city: null, state: null, holeCount: 18, playerRounds: 40, holes: [], layers: {}, balata: [] },
    ]),
    loadTournament: log("loadTournament", null), saveTournament: log("saveTournament", LAYOUT),
    ...overrides.store,
  };
  const deps: CourseAdminDeps = {
    authorize: async () => ({ status: "ok", userId: USER }), store,
    getCourse: async (id) => (id === COURSE_ID || id.startsWith("7c") ? { ...COURSE, id } : null),
    importCourse: async (ref) => (ref === "known" ? { id: COURSE_ID } : null),
    searchPlaces: async (text) => { calls.push(["searchPlaces", text]); return [{ label: "Mission Hills Country Club, Rancho Mirage", lat: 33.8084, lng: -116.4337 }]; },
    ...overrides.deps,
  };
  const send = (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const request = new Request(`${BASE}${path}`, { method, ...(body !== undefined && { body: typeof body === "string" ? body : JSON.stringify(body) }),
      headers: { ...(body !== undefined && { "content-type": "application/json" }), ...headers } });
    return handleCourseAdminApi(request, path.split("?")[0].split("/").filter(Boolean), deps);
  };
  return { send, calls };
}
const failing = (error: unknown) => async () => { throw error; };
const json = async (response: Response) => await response.json() as Record<string, unknown>;

test("signed-out is 401 and a non-admin is 403, before anything is read", async () => {
  const out = setup({ deps: { authorize: async () => ({ status: "signed-out" }) } });
  assert.equal((await out.send("GET", "")).status, 401);
  const forbidden = setup({ deps: { authorize: async () => ({ status: "forbidden" }) } });
  assert.equal((await forbidden.send("PUT", `/${COURSE_ID}/features`, TREES)).status, 403);
  assert.deepEqual([out.calls, forbidden.calls], [[], []]);
});

test("the board lists courses, most played first, with their coverage, in one database call", async () => {
  const { send, calls } = setup();
  const response = await send("GET", "");
  assert.deepEqual(calls, [["coverageSeeds"]]);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  const body = await json(response) as { setUp: boolean; courses: Record<string, unknown>[] };
  assert.equal(body.setUp, true);
  assert.deepEqual(body.courses.map((c) => c.name), ["Busy Muni", "Test Links"]);
  assert.deepEqual(body.courses[1], { id: COURSE_ID, name: "Test Links", city: "Pebble Beach", state: "CA", holeCount: 18, playerRounds: 2, scorecard: true, mappedHoles: 10, wrapped: true });
  assert.deepEqual(body.courses[0], { id: "7c0a3c1e-1111-4222-8333-444455556666", name: "Busy Muni", city: null, state: null, holeCount: 18, playerRounds: 40, scorecard: false, mappedHoles: 0, wrapped: false });
});

test("the board says so when the SQL hasn't been run", async () => {
  const response = await setup({ store: { coverageSeeds: failing(new CourseMapStoreError("not_set_up")) } }).send("GET", "");
  assert.equal(response.status, 200);
  assert.deepEqual(await json(response), { courses: [], setUp: false });
});

test("the board asks for the SQL again when the database still has the older coverage function", async () => {
  const old = [{ id: COURSE_ID, name: "Test Links", city: null, state: null, holeCount: 18, playerRounds: 2 }];
  const response = await setup({ store: { coverageSeeds: async () => old as never } }).send("GET", "");
  assert.deepEqual(await json(response), { courses: [], setUp: false });
});

test("adding a course imports it, and provider trouble is explained", async () => {
  assert.deepEqual(await json(await setup().send("POST", "", { ref: "known" })), { id: COURSE_ID });
  assert.equal((await setup().send("POST", "", { ref: "nope" })).status, 404);
  assert.equal((await setup().send("POST", "", { ref: "" })).status, 400);

  const limited = await setup({ deps: { importCourse: failing(new GolfProviderError("golf_course_api", "rate_limited", "429")) } }).send("POST", "", { ref: "known" });
  assert.equal(limited.status, 429);
  assert.match(String((await json(limited)).error), /daily limit/i);
  const down = await setup({ deps: { importCourse: failing(new GolfProviderError("openstreetmap", "timeout", "busy")) } }).send("POST", "", { ref: "known" });
  assert.equal(down.status, 502);
  assert.match(String((await json(down)).error), /Nothing was saved/);
});

test("a course page loads, with or without the SQL run", async () => {
  const body = await json(await setup().send("GET", `/${COURSE_ID}`)) as { course: { name: string; setUp: boolean; holes: unknown[] } };
  assert.deepEqual([body.course.name, body.course.setUp, body.course.holes.length], ["Test Links", true, 18]);
  const notRun = await setup({ store: { load: failing(new CourseMapStoreError("not_set_up")) } }).send("GET", `/${COURSE_ID}`);
  assert.equal(notRun.status, 200);
  assert.equal(((await json(notRun)) as { course: { setUp: boolean } }).course.setUp, false);
  assert.equal((await setup().send("GET", "/00000000-0000-4000-8000-000000000000")).status, 404);
  assert.equal((await setup().send("GET", "/not-an-id")).status, 404);
});

test("saving a shape checks it first, then stores it for the signed-in admin", async () => {
  const { send, calls } = setup();
  const response = await send("PUT", `/${COURSE_ID}/features`, TREES);
  assert.equal(response.status, 200);
  assert.deepEqual(await json(response), { feature: SAVED });
  assert.deepEqual(calls, [["saveFeature", COURSE_ID, TREES, USER]]);

  const bad = await send("PUT", `/${COURSE_ID}/features`, { ...TREES, geometry: { type: "Polygon", coordinates: [SQUARE.slice(0, 3)] } });
  assert.equal(bad.status, 400);
  assert.match(String((await json(bad)).error), /3 corners/);
  assert.equal(calls.length, 1);
});

test("store refusals map to clear statuses", async () => {
  const put = (error: CourseMapStoreError) => setup({ store: { saveFeature: failing(error) } }).send("PUT", `/${COURSE_ID}/features`, TREES);
  assert.equal((await put(new CourseMapStoreError("layer_is_osm"))).status, 409);
  const stale = await put(new CourseMapStoreError("stale_revision"));
  assert.equal(stale.status, 409);
  assert.equal((await json(stale)).error, "This shape changed. Reload.");
  const notRun = await put(new CourseMapStoreError("not_set_up"));
  assert.equal(notRun.status, 503);
  assert.equal((await json(notRun)).error, "Run supabase/course_map_features.sql to save your own shapes.");
  assert.equal((await put(new CourseMapStoreError("not_found"))).status, 404);
  assert.equal((await put(new CourseMapStoreError("failed", "boom"))).status, 500);
});

test("writes need JSON, the same origin and a small body", async () => {
  const { send, calls } = setup();
  assert.equal((await send("PUT", `/${COURSE_ID}/features`, TREES, { origin: "https://evil.test" })).status, 400);
  assert.equal((await send("PUT", `/${COURSE_ID}/features`, TREES, { origin: "https://www.example.test" })).status, 200);
  assert.equal((await send("PUT", `/${COURSE_ID}/features`, JSON.stringify(TREES), { "content-type": "text/plain" })).status, 400);
  assert.equal((await send("PUT", `/${COURSE_ID}/features`, "{not json")).status, 400);
  assert.equal((await send("PUT", `/${COURSE_ID}/features`, { ...TREES, padding: "x".repeat(300_000) })).status, 400);
  assert.equal(calls.length, 1);
});

test("delete, history, restore and layers reach the store", async () => {
  const { send, calls } = setup();
  assert.equal((await send("DELETE", `/${COURSE_ID}/features/${FEATURE_ID}`)).status, 200);
  assert.equal(((await json(await send("GET", `/${COURSE_ID}/features/${FEATURE_ID}/revisions`))).revisions as unknown[]).length, 1);
  assert.deepEqual(await json(await send("POST", `/${COURSE_ID}/features/${FEATURE_ID}/restore`, { revision: 1 })), { feature: SAVED });
  assert.equal((await send("PUT", `/${COURSE_ID}/layers/trees`, { source: "balata" })).status, 200);
  assert.deepEqual(calls, [["deleteFeature", FEATURE_ID, USER], ["revisions", FEATURE_ID], ["restoreFeature", FEATURE_ID, 1, USER], ["setLayer", COURSE_ID, "trees", "balata", USER]]);

  assert.equal((await send("PUT", `/${COURSE_ID}/layers/lakes`, { source: "balata" })).status, 400);
  assert.equal((await send("PUT", `/${COURSE_ID}/layers/trees`, { source: "google" })).status, 400);
  assert.equal((await send("POST", `/${COURSE_ID}/features/${FEATURE_ID}/restore`, { revision: 0 })).status, 400);
  assert.equal((await send("DELETE", `/${COURSE_ID}/features/not-an-id`)).status, 404);
  assert.equal(calls.length, 4);
});

test("a course's location is range-checked and saved", async () => {
  const { send, calls } = setup();
  assert.equal((await send("PUT", `/${COURSE_ID}/location`, { lat: 33.8084, lng: -116.4337 })).status, 200);
  assert.deepEqual(calls, [["setLocation", COURSE_ID, { lat: 33.8084, lng: -116.4337 }, USER]]);
  for (const bad of [{ lat: 91, lng: 0 }, { lat: 0, lng: 181 }, { lat: "33", lng: -116 }, { lat: 33 }, { lat: 0, lng: 0 }]) {
    assert.equal((await send("PUT", `/${COURSE_ID}/location`, bad)).status, 400, JSON.stringify(bad));
  }
  assert.equal(calls.length, 1);
});

/** Every hole drawn: a tee, a green and a fairway (par 4s), the hole line made automatically. */
const DRAWN: CourseMapState = {
  ...EMPTY, layers: { tee: "balata", green: "balata", fairway: "balata" },
  features: COURSE.holes.flatMap((h) => (["tee", "fairway", "green"] as const).map((kind, k): CourseMapFeature => {
    const lng = -121.9 + h.number * 0.01, lat = 36.5 + k * 0.002;
    return { id: `${kind}${h.number}`, kind, source: "balata", holes: [h.number], geometry: { type: "Polygon", coordinates: [[[lng, lat], [lng + 0.0003, lat], [lng + 0.0003, lat + 0.0003], [lng, lat + 0.0003], [lng, lat]]] } };
  })),
};

test("GPS scoring can't be turned on until the course is fully drawn", async () => {
  const { send, calls } = setup();
  const response = await send("PUT", `/${COURSE_ID}/gps-scoring`, { ready: true });
  assert.equal(response.status, 409);
  const body = await json(response) as { ok: boolean; error: string; problems: { hole: number; missing: string[] }[]; boundaryProblem: string | null };
  assert.equal(body.ok, false);
  assert.equal(body.error, "This course isn't fully drawn yet.");
  assert.equal(body.problems.length, 18);
  assert.deepEqual(body.problems[3], { hole: 4, missing: ["tee", "green", "hole_line", "fairway"] });
  assert.equal(body.boundaryProblem, null);
  assert.deepEqual(calls, [["load", COURSE_ID]]);
});

test("GPS scoring turns on for a fully drawn course, and off always", async () => {
  const drawnCalls: unknown[][] = [];
  const drawn = setup({ store: { load: async () => DRAWN, setGpsScoringReady: async (...args) => { drawnCalls.push(args); } } });
  const on = await drawn.send("PUT", `/${COURSE_ID}/gps-scoring`, { ready: true });
  assert.equal(on.status, 200);
  assert.deepEqual(await json(on), { ok: true });
  assert.deepEqual(drawnCalls, [[COURSE_ID, true]]);

  const { send, calls } = setup();
  const off = await send("PUT", `/${COURSE_ID}/gps-scoring`, { ready: false });
  assert.equal(off.status, 200);
  assert.deepEqual(calls, [["setGpsScoringReady", COURSE_ID, false]]);

  assert.equal((await send("PUT", `/${COURSE_ID}/gps-scoring`, { ready: "yes" })).status, 400);
  assert.equal((await send("PUT", "/00000000-0000-4000-8000-000000000000/gps-scoring", { ready: false })).status, 404);
  const notRun = await setup({ store: { setGpsScoringReady: failing(new CourseMapStoreError("not_set_up")) } }).send("PUT", `/${COURSE_ID}/gps-scoring`, { ready: false });
  assert.equal(notRun.status, 503);
  assert.match(String((await json(notRun)).error), /course_gps_scoring_ready\.sql/);
});

test("GPS scoring names the right SQL file when something isn't set up", async () => {
  // The map tables are missing: course_map_features.sql is the file to run.
  const noMap = await setup({ store: { load: failing(new CourseMapStoreError("not_set_up")) } }).send("PUT", `/${COURSE_ID}/gps-scoring`, { ready: true });
  assert.equal(noMap.status, 503);
  assert.equal((await json(noMap)).error, "Run supabase/course_map_features.sql to save your own shapes.");
  // Only the switch is missing: course_gps_scoring_ready.sql is the file to run.
  const noSwitch = await setup({ store: { load: async () => DRAWN, setGpsScoringReady: failing(new CourseMapStoreError("not_set_up")) } })
    .send("PUT", `/${COURSE_ID}/gps-scoring`, { ready: true });
  assert.equal(noSwitch.status, 503);
  assert.equal((await json(noSwitch)).error, "Run supabase/course_gps_scoring_ready.sql to switch GPS scoring on.");
});

test("the GPS scoring switch is for admins only", async () => {
  const forbidden = setup({ deps: { authorize: async () => ({ status: "forbidden" }) } });
  assert.equal((await forbidden.send("PUT", `/${COURSE_ID}/gps-scoring`, { ready: false })).status, 403);
  const out = setup({ deps: { authorize: async () => ({ status: "signed-out" }) } });
  assert.equal((await out.send("PUT", `/${COURSE_ID}/gps-scoring`, { ready: true })).status, 401);
  assert.deepEqual([forbidden.calls, out.calls], [[], []]);
});

test("a course page shows the saved switch and what the course still needs", async () => {
  const body = await json(await setup({ store: { load: async () => ({ ...DRAWN, gpsScoringReady: true }) } }).send("GET", `/${COURSE_ID}`)) as
    { course: { gpsScoringReady: boolean; gpsScoring: { canTurnOn: boolean } } };
  assert.deepEqual([body.course.gpsScoringReady, body.course.gpsScoring.canTurnOn], [true, true]);
  const empty = await json(await setup().send("GET", `/${COURSE_ID}`)) as { course: { gpsScoringReady: boolean; gpsScoring: { canTurnOn: boolean } } };
  assert.deepEqual([empty.course.gpsScoringReady, empty.course.gpsScoring.canTurnOn], [false, false]);
});

test("looking a course up on the map returns places, and says so when the lookup is down", async () => {
  const { send, calls } = setup();
  const found = await send("GET", `/${COURSE_ID}/places?q=${encodeURIComponent("Mission Hills, Rancho Mirage")}`);
  assert.deepEqual(await json(found), { places: [{ label: "Mission Hills Country Club, Rancho Mirage", lat: 33.8084, lng: -116.4337 }] });
  assert.deepEqual(calls, [["searchPlaces", "Mission Hills, Rancho Mirage"]]);
  assert.equal((await send("GET", `/${COURSE_ID}/places?q=ab`)).status, 400);
  assert.equal((await send("GET", `/${COURSE_ID}/places`)).status, 400);
  const down = await setup({ deps: { searchPlaces: failing(new Error("timeout")) } }).send("GET", `/${COURSE_ID}/places?q=Mission+Hills`);
  assert.equal(down.status, 502);
  assert.match(String((await json(down)).error), /map search/i);
});

test("scorecard fixes are range-checked", async () => {
  const { send, calls } = setup();
  const put = (body: unknown) => send("PUT", `/${COURSE_ID}/scorecard`, body);
  assert.equal((await put({ holeNumber: 18, teeSetKey: "", par: 5, strokeIndex: 8 })).status, 200);
  assert.equal((await put({ holeNumber: 18, teeSetKey: "blue", yardage: 543 })).status, 200);
  assert.equal((await put({ holeNumber: 18, teeSetKey: "blue" })).status, 200); // clears that fix
  assert.deepEqual(calls[0], ["saveScorecardOverride", COURSE_ID, { holeNumber: 18, teeSetKey: "", par: 5, strokeIndex: 8 }, USER]);
  assert.deepEqual(calls[2], ["saveScorecardOverride", COURSE_ID, { holeNumber: 18, teeSetKey: "blue" }, USER]);
  for (const bad of [{ holeNumber: 19, teeSetKey: "", par: 4 }, { holeNumber: 1, teeSetKey: "", par: 7 }, { holeNumber: 1, teeSetKey: "", strokeIndex: 19 },
    { holeNumber: 1, teeSetKey: "blue", yardage: 801 }, { holeNumber: 1, teeSetKey: "blue", par: 4 }, { holeNumber: 1, teeSetKey: "", yardage: 400 },
    { holeNumber: 1, teeSetKey: "gold", yardage: 400 }, { holeNumber: 1.5, teeSetKey: "", par: 4 }]) {
    assert.equal((await put(bad)).status, 400, JSON.stringify(bad));
  }
  assert.equal(calls.length, 3);
});

test("unknown paths and methods are 404", async () => {
  const { send } = setup();
  assert.equal((await send("GET", `/${COURSE_ID}/nope`)).status, 404);
  assert.equal((await send("DELETE", `/${COURSE_ID}`)).status, 404);
  assert.equal((await send("PATCH", "", {})).status, 404);
});

test("a course page carries its saved tournament layout, and still opens before that SQL is run", async () => {
  const none = await json(await setup().send("GET", `/${COURSE_ID}`));
  assert.deepEqual([none.tournament, none.tournamentSetUp], [null, true]);
  const saved = await json(await setup({ store: { loadTournament: async () => LAYOUT } }).send("GET", `/${COURSE_ID}`));
  assert.deepEqual(saved.tournament, LAYOUT);
  const notRun = await setup({ store: { loadTournament: failing(new CourseMapStoreError("not_set_up")) } }).send("GET", `/${COURSE_ID}`);
  assert.equal(notRun.status, 200);
  const body = await json(notRun) as { course: { setUp: boolean }; tournament: unknown; tournamentSetUp: boolean };
  assert.deepEqual([body.course.setUp, body.tournament, body.tournamentSetUp], [true, null, false]);
  assert.equal((await setup({ store: { loadTournament: failing(new CourseMapStoreError("failed", "boom")) } }).send("GET", `/${COURSE_ID}`)).status, 500);
});

test("saving a tournament layout checks it first, then stores it for the signed-in admin", async () => {
  const good = { name: " Maroon Masters ", theme: "maroonMasters", official: true, show: false, pieces: [PIECE], expectedVersion: 0 };
  const { send, calls } = setup();
  const response = await send("PUT", `/${COURSE_ID}/tournament`, good);
  assert.equal(response.status, 200);
  assert.deepEqual((await json(response)).tournament, LAYOUT);
  const [name, courseId, input, userId] = calls[0] as [string, string, { name: string; pieces: { lift: number; stand: { type: string } }[]; expectedVersion: number }, string];
  assert.deepEqual([name, courseId, userId, input.name, input.expectedVersion], ["saveTournament", COURSE_ID, USER, "Maroon Masters", 0]);
  assert.deepEqual([input.pieces[0].lift, input.pieces[0].stand.type], [-1, "bleacher"]);

  for (const bad of [{ ...good, name: "" }, { ...good, theme: "pga" }, { ...good, pieces: [{ ...PIECE, kind: "rope_line" }] }, { ...good, pieces: [{ ...PIECE, position: [null, 36.5] }] }, { ...good, expectedVersion: undefined }]) {
    const refusedSave = setup();
    assert.equal((await refusedSave.send("PUT", `/${COURSE_ID}/tournament`, bad)).status, 400);
    assert.deepEqual(refusedSave.calls, []);
  }
  const beyond = setup();   // the test course has 18 holes
  assert.equal((await beyond.send("PUT", `/${COURSE_ID}/tournament`, { ...good, pieces: [{ ...PIECE, views: [{ hole: 19, lookAt: "tee" }] }] })).status, 400);
  assert.deepEqual(beyond.calls, []);
  assert.equal((await setup().send("PUT", "/00000000-0000-4000-8000-000000000000/tournament", good)).status, 404);
  assert.equal((await setup({ deps: { authorize: async () => ({ status: "forbidden" }) } }).send("PUT", `/${COURSE_ID}/tournament`, good)).status, 403);

  const stale = await setup({ store: { saveTournament: failing(new CourseMapStoreError("stale_setup")) } }).send("PUT", `/${COURSE_ID}/tournament`, good);
  assert.deepEqual([stale.status, (await json(stale)).error], [409, "This layout changed. Reload."]);
  const notRun = await setup({ store: { saveTournament: failing(new CourseMapStoreError("not_set_up", "Run supabase/course_tournament_setups.sql to save tournament layouts.")) } }).send("PUT", `/${COURSE_ID}/tournament`, good);
  assert.deepEqual([notRun.status, (await json(notRun)).error], [503, "Run supabase/course_tournament_setups.sql to save tournament layouts."]);
});
