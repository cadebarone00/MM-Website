import assert from "node:assert/strict";
import test from "node:test";
import type { GolfCourse } from "../domain";
import { GolfProviderError } from "../providers/GolfCourseProvider";
import { handleCourseAdminApi, type CourseAdminDeps } from "./adminApi";
import { CourseMapStoreError, SPONSORS_NOT_SET_UP_MESSAGE, type CourseMapState, type CourseMapStore, type StoredSponsor } from "./courseMapStore";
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
const SPONSOR_ID = "5b1d7a52-1c7e-4b0a-9f3e-0a1b2c3d4e5f";
const STORED: StoredSponsor = { id: SPONSOR_ID, name: "Sample Lager", artPath: `${SPONSOR_ID}/old.png`, artWidth: 1200, artHeight: 300, panelColor: "#13233f", updatedAt: "2026-12-20T00:00:00Z", courses: 2 };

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
    listSponsors: log("listSponsors", [STORED]),
    saveSponsor: async (input, userId, create) => {
      calls.push(["saveSponsor", input, userId, create]);
      return { sponsor: { ...STORED, id: input.id, name: input.name, panelColor: input.panelColor, ...(input.artPath && { artPath: input.artPath, artWidth: input.artWidth!, artHeight: input.artHeight! }) },
        oldArtPath: input.artPath && !create ? STORED.artPath : null };
    },
    removeSponsor: log("removeSponsor", STORED.artPath),
    ...overrides.store,
  };
  const deps: CourseAdminDeps = {
    authorize: async () => ({ status: "ok", userId: USER }), store,
    getCourse: async (id) => (id === COURSE_ID || id.startsWith("7c") ? { ...COURSE, id } : null),
    importCourse: async (ref) => (ref === "known" ? { id: COURSE_ID } : null),
    searchPlaces: async (text) => { calls.push(["searchPlaces", text]); return [{ label: "Mission Hills Country Club, Rancho Mirage", lat: 33.8084, lng: -116.4337 }]; },
    sponsorArt: {
      upload: async (path, bytes, contentType) => { calls.push(["upload", path, bytes.length, contentType]); },
      remove: async (path) => { calls.push(["removeFile", path]); },
      url: (path) => `https://files.example.test/sponsor-art/${path}`,
    },
    ...overrides.deps,
  };
  const send = (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const request = new Request(`${BASE}${path}`, { method, ...(body !== undefined && { body: typeof body === "string" ? body : JSON.stringify(body) }),
      headers: { ...(body !== undefined && { "content-type": "application/json" }), ...headers } });
    return handleCourseAdminApi(request, path.split("?")[0].split("/").filter(Boolean), deps);
  };
  /** A sponsor form, as HQ's page sends it. */
  const sendForm = (method: string, path: string, fields: Record<string, string | Blob>, headers: Record<string, string> = {}) => {
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) form.append(key, value);
    return handleCourseAdminApi(new Request(`${BASE}${path}`, { method, body: form, headers }), path.split("/").filter(Boolean), deps);
  };
  return { send, sendForm, calls };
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

// ---- Sponsors.

/** The first bytes of a real PNG of that size: all the server reads to know it is one. */
function pngHeader(width: number, height: number, extra = 64) {
  const bytes = new Uint8Array(33 + extra), view = new DataView(bytes.buffer);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  view.setUint32(16, width); view.setUint32(20, height);
  return bytes;
}
const picture = (bytes: Uint8Array<ArrayBuffer>, name = "logo.png", type = "image/png") => new File([bytes], name, { type });
const WIDE = picture(pngHeader(1200, 300));
const PANEL = { name: "  Sample Lager ", panelColor: "#13233F" };
const NEW_FILE = new RegExp(`^${SPONSOR_ID}/[0-9a-f-]{36}\\.png$`);

test("the sponsor list comes with each artwork's address, and says so before its SQL is run", async () => {
  const body = await json(await setup().send("GET", "/sponsors"));
  assert.deepEqual(body, { setUp: true, sponsors: [{ ...STORED, artUrl: `https://files.example.test/sponsor-art/${STORED.artPath}` }] });
  const notRun = await setup({ store: { listSponsors: failing(new CourseMapStoreError("not_set_up", SPONSORS_NOT_SET_UP_MESSAGE)) } }).send("GET", "/sponsors");
  assert.deepEqual([notRun.status, await json(notRun)], [200, { setUp: false, sponsors: [] }]);
  assert.equal((await setup({ store: { listSponsors: failing(new CourseMapStoreError("failed", "boom")) } }).send("GET", "/sponsors")).status, 500);
});

test("a course page carries the sponsor list for the 3D view, and still opens before the sponsor SQL is run", async () => {
  const body = await json(await setup().send("GET", `/${COURSE_ID}`));
  assert.deepEqual(body.sponsors, [{ id: SPONSOR_ID, name: "Sample Lager", artUrl: `https://files.example.test/sponsor-art/${STORED.artPath}`, artWidth: 1200, artHeight: 300, panelColor: "#13233f" }]);
  const notRun = await setup({ store: { listSponsors: failing(new CourseMapStoreError("not_set_up", SPONSORS_NOT_SET_UP_MESSAGE)) } }).send("GET", `/${COURSE_ID}`);
  assert.equal(notRun.status, 200);
  assert.deepEqual((await json(notRun)).sponsors, []);
});

test("adding a sponsor checks the form, reads the picture's real size, stores the file, then saves the sponsor", async () => {
  const { sendForm, calls } = setup();
  const response = await sendForm("POST", "/sponsors", { ...PANEL, art: WIDE });
  assert.equal(response.status, 200);
  const [upload, save] = calls as [[string, string, number, string], [string, { id: string; name: string; panelColor: string; artPath: string; artWidth: number; artHeight: number }, string, boolean]];
  assert.equal(upload[0], "upload");
  assert.match(upload[1], /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.png$/);
  assert.deepEqual([upload[2], upload[3]], [WIDE.size, "image/png"]);
  assert.deepEqual([save[0], save[1].name, save[1].panelColor, save[1].artPath, save[1].artWidth, save[1].artHeight, save[2], save[3]],
    ["saveSponsor", "Sample Lager", "#13233f", upload[1], 1200, 300, USER, true]);
  assert.ok(upload[1].startsWith(`${save[1].id}/`), "the file lives in the sponsor's own folder");
  assert.equal(calls.length, 2, "nothing to delete on an add");
  const { sponsor } = await json(response) as { sponsor: { artUrl: string; name: string } };
  assert.deepEqual([sponsor.name, sponsor.artUrl], ["Sample Lager", `https://files.example.test/sponsor-art/${upload[1]}`]);
});

test("artwork is judged by its bytes: only PNG, JPG or WebP, never SVG, never over 4 MB", async () => {
  const svg = picture(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>'), "logo.png", "image/png");
  const renamed = picture(new TextEncoder().encode("GIF89a.........."), "logo.png", "image/png");
  const huge = picture(pngHeader(1200, 300, 4 * 1024 * 1024));
  const giant = picture(pngHeader(9000, 300));
  for (const [art, status, words] of [[svg, 400, /PNG, JPG or WebP/], [renamed, 400, /PNG, JPG or WebP/], [huge, 413, /4 MB/], [giant, 400, /4096 pixels/]] as const) {
    const { sendForm, calls } = setup();
    const response = await sendForm("POST", "/sponsors", { ...PANEL, art });
    assert.equal(response.status, status);
    assert.match(String((await json(response)).error), words);
    assert.deepEqual(calls, [], "nothing stored");
  }
  const tooLong = await setup().sendForm("POST", "/sponsors", { ...PANEL, art: WIDE }, { "content-length": String(5 * 1024 * 1024) });
  assert.equal(tooLong.status, 413);
});

test("a sponsor form needs a name, a color and (to add) the artwork, from this site, sent as a form", async () => {
  for (const fields of [{ ...PANEL, name: "", art: WIDE }, { ...PANEL, name: "x".repeat(61), art: WIDE }, { ...PANEL, panelColor: "navy", art: WIDE }, { ...PANEL }]) {
    const { sendForm, calls } = setup();
    assert.equal((await sendForm("POST", "/sponsors", fields)).status, 400, JSON.stringify(Object.keys(fields)));
    assert.deepEqual(calls, []);
  }
  const { send, sendForm, calls } = setup();
  assert.equal((await sendForm("POST", "/sponsors", { ...PANEL, art: WIDE }, { origin: "https://evil.test" })).status, 400);
  assert.equal((await send("POST", "/sponsors", { ...PANEL })).status, 400, "JSON is not a form");
  assert.deepEqual(calls, []);
});

test("changing a sponsor keeps its artwork, or swaps in new artwork and deletes the old file", async () => {
  const keep = setup();
  assert.equal((await keep.sendForm("PUT", `/sponsors/${SPONSOR_ID.toUpperCase()}`, { name: "Sample Lager Light", panelColor: "#000000" })).status, 200);
  assert.deepEqual(keep.calls, [["saveSponsor", { id: SPONSOR_ID, name: "Sample Lager Light", panelColor: "#000000" }, USER, false]]);

  const swap = setup();
  const response = await swap.sendForm("PUT", `/sponsors/${SPONSOR_ID}`, { ...PANEL, art: picture(pngHeader(800, 800)) });
  assert.equal(response.status, 200);
  const [upload, save, removed] = swap.calls as [[string, string], [string, { artPath: string; artWidth: number }], [string, string]];
  assert.match(upload[1], NEW_FILE);
  assert.deepEqual([save[1].artPath, save[1].artWidth], [upload[1], 800]);
  assert.deepEqual(removed, ["removeFile", STORED.artPath]);
});

test("a failed save deletes the file it just stored; a failed upload saves nothing", async () => {
  const gone = setup({ store: { saveSponsor: failing(new CourseMapStoreError("sponsor_not_found")) } });
  const response = await gone.sendForm("PUT", `/sponsors/${SPONSOR_ID}`, { ...PANEL, art: WIDE });
  assert.deepEqual([response.status, (await json(response)).error], [404, "That sponsor doesn't exist any more. Reload."]);
  const uploaded = (gone.calls[0] as string[])[1];
  assert.deepEqual(gone.calls.at(-1), ["removeFile", uploaded]);

  const notRun = setup({ store: { saveSponsor: failing(new CourseMapStoreError("not_set_up", SPONSORS_NOT_SET_UP_MESSAGE)) } });
  const refused = await notRun.sendForm("POST", "/sponsors", { ...PANEL, art: WIDE });
  assert.deepEqual([refused.status, (await json(refused)).error], [503, SPONSORS_NOT_SET_UP_MESSAGE]);

  const down = setup({ deps: { sponsorArt: { upload: failing(new Error("storage down")), remove: async () => {}, url: (p) => p } } });
  const noUpload = await down.sendForm("POST", "/sponsors", { ...PANEL, art: WIDE });
  assert.equal(noUpload.status, 502);
  assert.deepEqual(down.calls, []);
});

test("removing a sponsor deletes its artwork file too", async () => {
  const { send, calls } = setup();
  const response = await send("DELETE", `/sponsors/${SPONSOR_ID}`);
  assert.deepEqual(await json(response), { ok: true, removed: true });
  assert.deepEqual(calls, [["removeSponsor", SPONSOR_ID], ["removeFile", STORED.artPath]]);
  const none = setup({ store: { removeSponsor: async () => null } });
  assert.deepEqual(await json(await none.send("DELETE", `/sponsors/${SPONSOR_ID}`)), { ok: true, removed: false });
  assert.deepEqual(none.calls, []);
});

test("sponsors are for admins only, and unknown sponsor paths are 404", async () => {
  const forbidden = setup({ deps: { authorize: async () => ({ status: "forbidden" }) } });
  assert.equal((await forbidden.send("GET", "/sponsors")).status, 403);
  assert.equal((await forbidden.sendForm("POST", "/sponsors", { ...PANEL, art: WIDE })).status, 403);
  assert.equal((await forbidden.send("DELETE", `/sponsors/${SPONSOR_ID}`)).status, 403);
  const out = setup({ deps: { authorize: async () => ({ status: "signed-out" }) } });
  assert.equal((await out.send("GET", "/sponsors")).status, 401);
  assert.deepEqual([forbidden.calls, out.calls], [[], []]);
  const { send } = setup();
  assert.equal((await send("DELETE", "/sponsors/not-an-id")).status, 404);
  assert.equal((await send("DELETE", "/sponsors")).status, 404);
  assert.equal((await send("GET", `/sponsors/${SPONSOR_ID}/art`)).status, 404);
});
