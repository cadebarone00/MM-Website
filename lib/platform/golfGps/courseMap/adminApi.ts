import type { GolfCourse } from "../domain";
import { GolfProviderError } from "../providers/GolfCourseProvider";
import { CourseMapStoreError, type CourseMapState, type CourseMapStore, type ScorecardOverride } from "./courseMapStore";
import { buildCourseView, coverageFromSeed, type CoverageRow } from "./courseView";
import { MAP_FEATURE_KINDS, MapInputError, parseFeatureInput, type MapFeatureKind } from "./features";
import { parseSetupInput, SetupInputError, type TournamentSetup } from "../../../courseKit/tournamentSetup";
import { readImageSize } from "../../../courseKit/imageSize";
import { isSponsorId, parseSponsorFields, SPONSOR_LIMITS, sponsorArt, SponsorInputError, validArtSize, type SponsorArt, type SponsorRecord } from "../../../courseKit/sponsors";
import type { SponsorSave, StoredSponsor } from "./courseMapStore";

/**
 * The HQ Courses API (/api/admin/course-library/*). Platform admins only. Everything it needs is passed in, so the
 * tests run it with fakes; app/api/admin/course-library/[[...segments]]/route.ts wires the real things.
 *
 *   GET    /                               coverage board
 *   POST   /                { ref }        add a course to the library
 *   GET    /<id>                           one course, ready to draw, with its saved tournament layout
 *   PUT    /<id>/features                  save a shape (new, or a new version)
 *   DELETE /<id>/features/<fid>            remove a shape (history kept)
 *   GET    /<id>/features/<fid>/revisions  a shape's history
 *   POST   /<id>/features/<fid>/restore    { revision }
 *   PUT    /<id>/layers/<kind>             { source: "osm" | "balata" }
 *   PUT    /<id>/scorecard                 a scorecard fix
 *   PUT    /<id>/location   { lat, lng }   where the course is on the map
 *   PUT    /<id>/tournament                save the course's whole tournament layout
 *   PUT    /<id>/gps-scoring { ready }     the "GPS scoring ready" switch (on only when the course is fully drawn)
 *   GET    /<id>/places?q=                 look a place up by name, to find where a course is
 *
 *   GET    /sponsors                       the sponsor list, A to Z, with how many courses use each
 *   POST   /sponsors        form: name, panelColor, art          add a sponsor (artwork required)
 *   PUT    /sponsors/<sid>  form: name, panelColor, art (maybe)  change a sponsor; new artwork replaces the old file
 *   DELETE /sponsors/<sid>                 remove a sponsor and its artwork file
 *
 * Sponsor artwork is PNG, JPEG or WebP only, up to 4 MB, its kind and size read from the file's own bytes.
 */

export interface CourseAdminDeps {
  authorize(): Promise<{ status: "signed-out" } | { status: "forbidden" } | { status: "ok"; userId: string }>;
  store: CourseMapStore;
  /** A library course by its id, or null. */
  getCourse(id: string): Promise<GolfCourse | null>;
  /** Adds a course from a search result's ref (library first, else imported). Null = no such course. */
  importCourse(ref: string): Promise<{ id: string } | null>;
  /** Looks a place up by name (OpenStreetMap's search). Throws when the lookup is down. */
  searchPlaces(text: string): Promise<MapPlace[]>;
  /** The sponsor-art storage bucket (supabase/course_sponsors.sql). */
  sponsorArt: SponsorArtFiles;
}
export interface MapPlace { label: string; lat: number; lng: number }
export interface SponsorArtFiles {
  /** Stores a new file. Throws when it can't. */
  upload(path: string, bytes: Uint8Array, contentType: string): Promise<void>;
  /** Deletes a file. Never throws: a file left behind is only wasted space. */
  remove(path: string): Promise<void>;
  /** The file's public address, for the 3D view and HQ's previews. */
  url(path: string): string;
}

const MAX_BODY_BYTES = 256 * 1024;
/** The artwork plus a few short form fields. */
const MAX_FORM_BYTES = SPONSOR_LIMITS.artBytes + 64 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const GPS_SCORING_NOT_SET_UP = "Run supabase/course_gps_scoring_ready.sql to switch GPS scoring on.";
const STORE_STATUS: Record<CourseMapStoreError["code"], number> = { not_set_up: 503, layer_is_osm: 409, stale_revision: 409, stale_setup: 409, not_found: 404, sponsor_not_found: 404, failed: 500 };

class HttpError extends Error { constructor(readonly status: number, message: string) { super(message); } }
const bad = (message: string) => new HttpError(400, message);
const notFound = () => new HttpError(404, "Not found.");

const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });

async function readBody(request: Request): Promise<Record<string, unknown>> {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? "")) throw bad("Content-Type must be application/json.");
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) throw bad("Invalid request origin.");
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) throw bad("Request too large.");
  let value: unknown;
  try { value = JSON.parse(text); } catch { throw bad("Invalid JSON."); }
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw bad("Invalid JSON.");
  return value as Record<string, unknown>;
}

const wholeNumber = (value: unknown, min: number, max: number) => Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

function scorecardOverride(raw: Record<string, unknown>, course: GolfCourse): ScorecardOverride {
  if (!wholeNumber(raw.holeNumber, 1, course.holeCount)) throw bad("Unknown hole number.");
  const teeSetKey = raw.teeSetKey ?? "";
  if (typeof teeSetKey !== "string" || (teeSetKey !== "" && !course.teeSets.some((set) => set.id === teeSetKey))) throw bad("Unknown tee set.");
  const given = (key: string) => raw[key] !== undefined && raw[key] !== null;
  const override: ScorecardOverride = { holeNumber: raw.holeNumber as number, teeSetKey };
  if (teeSetKey === "") {
    if (given("yardage")) throw bad("Yardage belongs to a tee.");
    if (given("par")) { if (!wholeNumber(raw.par, 3, 6)) throw bad("Par must be 3 to 6."); override.par = raw.par as number; }
    if (given("strokeIndex")) { if (!wholeNumber(raw.strokeIndex, 1, 18)) throw bad("Stroke index must be 1 to 18."); override.strokeIndex = raw.strokeIndex as number; }
  } else {
    if (given("par") || given("strokeIndex")) throw bad("Par and stroke index belong to the hole, not a tee.");
    if (given("yardage")) { if (!wholeNumber(raw.yardage, 1, 800)) throw bad("Yardage must be 1 to 800."); override.yardage = raw.yardage as number; }
  }
  return override;
}

async function board(deps: CourseAdminDeps) {
  let seeds;
  try { seeds = await deps.store.coverageSeeds(); } catch (error) {
    if (error instanceof CourseMapStoreError && error.code === "not_set_up") return reply({ courses: [], setUp: false });
    throw error;
  }
  // An older copy of the SQL file returns courses without their per-hole summary: same fix, run the file again.
  if (seeds.some((seed) => !Array.isArray(seed.holes))) return reply({ courses: [], setUp: false });
  const courses = seeds.map((seed): CoverageRow => ({
    id: seed.id, name: seed.name, city: seed.city, state: seed.state, holeCount: seed.holeCount, playerRounds: seed.playerRounds, ...coverageFromSeed(seed),
  }));
  courses.sort((a, b) => b.playerRounds - a.playerRounds || a.name.localeCompare(b.name));
  return reply({ courses, setUp: true });
}

async function addCourse(request: Request, deps: CourseAdminDeps) {
  const { ref } = await readBody(request);
  if (typeof ref !== "string" || ref.trim().length < 1 || ref.length > 300) throw bad("Pick a course to add.");
  try {
    const added = await deps.importCourse(ref.trim());
    if (!added) throw new HttpError(404, "Couldn't find that course.");
    return reply({ id: added.id });
  } catch (error) {
    if (!(error instanceof GolfProviderError)) throw error;
    if (error.kind === "rate_limited" && error.provider === "golf_course_api") throw new HttpError(429, "GolfCourseAPI's daily limit is used up. Try tomorrow.");
    throw new HttpError(502, "Couldn't reach the course data right now. Nothing was saved.");
  }
}

// ---- Sponsors.

const sponsorRecord = (stored: StoredSponsor, deps: CourseAdminDeps): SponsorRecord => ({ ...stored, artUrl: deps.sponsorArt.url(stored.artPath) });

/** The sponsor list as the 3D view needs it. Before course_sponsors.sql is run there are none, and nothing fails. */
async function sponsorsFor3d(deps: CourseAdminDeps): Promise<SponsorArt[]> {
  try {
    return (await deps.store.listSponsors()).flatMap((s) => { const art = sponsorArt(sponsorRecord(s, deps)); return art ? [art] : []; });
  } catch (error) {
    // The course page must still open when the sponsor list can't be read: its pieces then show plain.
    if (!(error instanceof CourseMapStoreError && error.code === "not_set_up")) console.error("Sponsor list couldn't be read for the 3D view", error);
    return [];
  }
}

/** A sponsor's form: name, panel color and (maybe) an artwork file, from this site only and no bigger than the artwork limit allows. */
async function readSponsorForm(request: Request) {
  if (!/^multipart\/form-data\s*;/i.test(request.headers.get("content-type") ?? "")) throw bad("Send the sponsor as a form.");
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) throw bad("Invalid request origin.");
  if (Number(request.headers.get("content-length") ?? 0) > MAX_FORM_BYTES) throw new HttpError(413, "That picture is bigger than 4 MB. Try a smaller one.");
  let form: FormData;
  try { form = await request.formData(); } catch { throw bad("That form couldn't be read. Try again."); }
  const fields = parseSponsorFields({ name: form.get("name"), panelColor: form.get("panelColor") });
  const file = form.get("art");
  return { fields, file: file instanceof Blob && file.size > 0 ? file : null };
}

/** Checks an uploaded artwork file by its own bytes: PNG, JPEG or WebP only, at most 4 MB and 4096 pixels a side. */
async function readArtwork(file: Blob) {
  if (file.size > SPONSOR_LIMITS.artBytes) throw new HttpError(413, "That picture is bigger than 4 MB. Try a smaller one.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const size = readImageSize(bytes);
  if (!size) throw bad("The artwork must be a PNG, JPG or WebP picture.");
  if (!validArtSize(size.width, size.height)) throw bad(`That picture is too big: at most ${SPONSOR_LIMITS.artSide} pixels on a side.`);
  return { bytes, ...size };
}

/** Stores a new artwork file under the sponsor's folder, then saves the sponsor. A failed save deletes the new file again. */
async function saveSponsor(request: Request, deps: CourseAdminDeps, userId: string, id: string, create: boolean) {
  const { fields, file } = await readSponsorForm(request);
  if (create && !file) throw bad("Pick the sponsor's artwork.");
  const art = file ? await readArtwork(file) : null;
  const input: SponsorSave = { id, ...fields };
  if (art) {
    const path = `${id}/${globalThis.crypto.randomUUID()}.${art.kind === "jpeg" ? "jpg" : art.kind}`;
    try { await deps.sponsorArt.upload(path, art.bytes, art.contentType); } catch { throw new HttpError(502, "Couldn't upload the artwork. Nothing was saved. Try again."); }
    Object.assign(input, { artPath: path, artWidth: art.width, artHeight: art.height });
  }
  let saved;
  try { saved = await deps.store.saveSponsor(input, userId, create); } catch (error) {
    if (input.artPath) await deps.sponsorArt.remove(input.artPath);
    throw error;
  }
  if (saved.oldArtPath) await deps.sponsorArt.remove(saved.oldArtPath);
  return reply({ sponsor: sponsorRecord(saved.sponsor, deps) });
}

async function sponsors(request: Request, segments: string[], deps: CourseAdminDeps, userId: string): Promise<Response> {
  const method = request.method, [, id] = segments;
  if (segments.length === 1) {
    if (method === "GET") {
      try { return reply({ setUp: true, sponsors: (await deps.store.listSponsors()).map((s) => sponsorRecord(s, deps)) }); } catch (error) {
        if (error instanceof CourseMapStoreError && error.code === "not_set_up") return reply({ setUp: false, sponsors: [] });
        throw error;
      }
    }
    if (method === "POST") return saveSponsor(request, deps, userId, globalThis.crypto.randomUUID(), true);
    throw notFound();
  }
  if (segments.length !== 2 || !isSponsorId(id)) throw notFound();
  if (method === "PUT") return saveSponsor(request, deps, userId, id.toLowerCase(), false);
  if (method === "DELETE") {
    const path = await deps.store.removeSponsor(id.toLowerCase());
    if (path) await deps.sponsorArt.remove(path);
    return reply({ ok: true, removed: path !== null });
  }
  throw notFound();
}

async function route(request: Request, segments: string[], deps: CourseAdminDeps, userId: string): Promise<Response> {
  const method = request.method;
  const [id, area, third, fourth] = segments;
  if (segments.length === 0) {
    if (method === "GET") return board(deps);
    if (method === "POST") return addCourse(request, deps);
    throw notFound();
  }
  if (id === "sponsors") return sponsors(request, segments, deps, userId);
  if (!UUID.test(id)) throw notFound();
  const course = async () => { const found = await deps.getCourse(id); if (!found) throw notFound(); return found; };

  if (segments.length === 1 && method === "GET") {
    const found = await course();
    let state: CourseMapState | null;
    try { state = await deps.store.load(id); } catch (error) {
      if (!(error instanceof CourseMapStoreError) || error.code !== "not_set_up") throw error;
      state = null;
    }
    // The tournament layout has its own SQL file: until that is run the course still opens, it just can't save one.
    let tournament: TournamentSetup | null = null, tournamentSetUp = true;
    try { tournament = await deps.store.loadTournament(id); } catch (error) {
      if (!(error instanceof CourseMapStoreError) || error.code !== "not_set_up") throw error;
      tournamentSetUp = false;
    }
    return reply({ course: buildCourseView(found, state), tournament, tournamentSetUp, sponsors: await sponsorsFor3d(deps) });
  }
  if (area === "tournament" && segments.length === 2 && method === "PUT") {
    const found = await course();
    const input = parseSetupInput(await readBody(request), found.holeCount);
    return reply({ tournament: await deps.store.saveTournament(id, input, userId) });
  }
  if (area === "features" && segments.length === 2 && method === "PUT") {
    const found = await course();
    const input = parseFeatureInput(await readBody(request), found.location ?? null, found.holeCount);
    return reply({ feature: await deps.store.saveFeature(id, input, userId) });
  }
  if (area === "features" && segments.length >= 3) {
    if (!UUID.test(third)) throw notFound();
    if (segments.length === 3 && method === "DELETE") { await deps.store.deleteFeature(third, userId); return reply({ ok: true }); }
    if (segments.length === 4 && fourth === "revisions" && method === "GET") return reply({ revisions: await deps.store.revisions(third) });
    if (segments.length === 4 && fourth === "restore" && method === "POST") {
      const { revision } = await readBody(request);
      if (!wholeNumber(revision, 1, 1_000_000)) throw bad("That revision number isn't valid.");
      return reply({ feature: await deps.store.restoreFeature(third, revision as number, userId) });
    }
  }
  if (area === "layers" && segments.length === 3 && method === "PUT") {
    if (!MAP_FEATURE_KINDS.includes(third as MapFeatureKind)) throw bad("Unknown kind of shape.");
    const { source } = await readBody(request);
    if (source !== "osm" && source !== "balata") throw bad("A layer is OpenStreetMap's or Balata's.");
    await deps.store.setLayer(id, third as MapFeatureKind, source, userId);
    return reply({ ok: true });
  }
  if (area === "places" && segments.length === 2 && method === "GET") {
    const text = (new URL(request.url).searchParams.get("q") ?? "").trim();
    if (text.length < 3 || text.length > 200) throw bad("Type at least 3 letters.");
    let places: MapPlace[];
    try { places = await deps.searchPlaces(text); } catch { throw new HttpError(502, "The map search isn't answering right now. Try again in a bit."); }
    return reply({ places });
  }
  if (area === "location" && segments.length === 2 && method === "PUT") {
    await course();
    const { lat, lng } = await readBody(request);
    const inRange = typeof lat === "number" && typeof lng === "number" && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
    // 0, 0 is the sea off Africa: what a map hands back when nothing was actually picked.
    if (!inRange || (lat === 0 && lng === 0)) throw bad("That isn't a place on the map.");
    await deps.store.setLocation(id, { lat, lng }, userId);
    return reply({ ok: true });
  }
  if (area === "gps-scoring" && segments.length === 2 && method === "PUT") {
    const found = await course();
    const { ready } = await readBody(request);
    if (typeof ready !== "boolean") throw bad("Say whether GPS scoring is ready (true or false).");
    if (ready) {
      // Turning it on needs a fully drawn course. Turning it off always works. A load that isn't set up means the map
      // tables are missing, so it answers with the store's own message (course_map_features.sql).
      const { gpsScoring } = buildCourseView(found, await deps.store.load(id));
      if (!gpsScoring.canTurnOn) {
        return reply({ ok: false, error: "This course isn't fully drawn yet.", problems: gpsScoring.problems, boundaryProblem: gpsScoring.boundaryProblem }, 409);
      }
    }
    try { await deps.store.setGpsScoringReady(id, ready); } catch (error) {
      if (error instanceof CourseMapStoreError && error.code === "not_set_up") throw new HttpError(503, GPS_SCORING_NOT_SET_UP);
      throw error;
    }
    return reply({ ok: true });
  }
  if (area === "scorecard" && segments.length === 2 && method === "PUT") {
    const found = await course();
    await deps.store.saveScorecardOverride(id, scorecardOverride(await readBody(request), found), userId);
    return reply({ ok: true });
  }
  throw notFound();
}

export async function handleCourseAdminApi(request: Request, segments: string[], deps: CourseAdminDeps): Promise<Response> {
  try {
    const check = await deps.authorize();
    if (check.status === "signed-out") return reply({ error: "Sign in first." }, 401);
    if (check.status !== "ok") return reply({ error: "Admins only." }, 403);
    return await route(request, segments, deps, check.userId);
  } catch (error) {
    if (error instanceof HttpError) return reply({ error: error.message }, error.status);
    if (error instanceof MapInputError || error instanceof SetupInputError || error instanceof SponsorInputError) return reply({ error: error.message }, 400);
    if (error instanceof CourseMapStoreError) return reply({ error: error.message }, STORE_STATUS[error.code]);
    console.error("course admin api failed:", error instanceof Error ? error.message : error);
    return reply({ error: "Something went wrong. Nothing was saved." }, 500);
  }
}
