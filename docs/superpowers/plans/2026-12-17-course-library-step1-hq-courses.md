# Course Library Step 1: HQ Courses dashboard + Pebble Beach #18 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An admin-only "Courses" section in Balata HQ where one hole (Pebble Beach #18) works end to end: scorecard, mapped shapes with drawing tools, a GPS preview, and a Wrapped preview.

**Architecture:** Pure course-map logic in `lib/platform/golfGps/courseMap/` (shape model, merge, measurements, checklist) sits on top of the existing course library (`getCourseLibrary()`, domain `GolfCourse`). Balata-drawn shapes, layer choices and scorecard fixes live in new Supabase tables reached only through service-role functions. One admin API (`/api/admin/course-library/*`) serves the HQ pages; the pages draw on MapLibre + USGS photos with Terra Draw.

**Tech Stack:** Next.js 16, React 19, TypeScript, Supabase (SQL functions, service role), `maplibre-gl` 6.16.0 (already installed), `terra-draw` + `terra-draw-maplibre-gl-adapter` (new), `node:test` via `tsx`, PGlite for SQL tests.

**Spec:** `docs/superpowers/specs/2026-12-17-golf-gps-design.md` (this plan covers section 8, Step 1 only; Steps 2–4 get their own plans).

## Global Constraints

- **Never trace, copy or derive shapes from Google imagery.** The website uses USGS photos only (`usgsSatelliteStyle()`), credit "Imagery: USGS The National Map" always visible.
- **No mixing within a layer:** per course and shape kind, shown shapes come from ONE source (`osm` or `balata`). No row for a kind means `osm`.
- Balata shapes are never written into the existing `golf_*` tables, and OSM/GolfCourseAPI rows are never edited. Fixes are stored beside them.
- "© OpenStreetMap contributors" is shown wherever an OSM shape is shown.
- Admin only: every page and API call passes `requirePlatformAdmin()`; tables have RLS on, no policies, `revoke all ... from anon, authenticated`.
- **The owner runs SQL.** Never run `supabase/course_map_features.sql` against the real database. Until it's run, pages must still load (see Review Focus 1).
- **No commits unless the owner asks.** Each task ends with a checkpoint (tests green), not a commit.
- **Another agent (Codex) edits this folder at the same time.** Don't touch files that show as modified in `git status` and aren't listed in a task (`app/admin/hq/page.tsx`, `components/admin/hq/HqOverviewDashboard.tsx`, `lib/hq/api*.ts`, `app/api/admin/hq/**`). Re-read `package.json`, `lib/hq/navigation.ts` and `components/admin/hq/HqShell.tsx` right before editing them.
- App-first: this is a desktop admin tool (website job 3). Nothing here goes in `mobile/`. Run `node scripts/check-app-first.mjs` before finishing.
- UI copy: plain English, golf terms `E` / `−3` / `+2`, never "crew", no `·` separators in new UI.
- Units and conventions (write them at the top of `features.ts`): WGS84; GeoJSON order `[lng, lat]`; yards for display; meters internally.
- Tests: `npx tsx --test <file>`; whole suite `npm test`; types `npx tsc --noEmit`; lint `npx eslint <changed files>`.

## Review Focus

1. **SQL not run yet** → every page still loads and shows OSM shapes with a note "Run supabase/course_map_features.sql to save your own shapes"; a save attempt shows the same note, never a crash. (Tasks 3, 4, 6)
2. **A hole with no tee or no green** (Pebble #7, most of Pete Dye) → Map tab opens centered on the course, north up; GPS preview and Wrapped tabs show "Map the tee and green first". (Tasks 2, 7, 8)
3. **Provider trouble while adding a course** (Overpass busy, GolfCourseAPI's 35-a-day limit, course not found) → a clear message, nothing half-saved. (Tasks 4, 5)
4. **Bad drawings** (fewer than 3 corners, a line that crosses itself, coordinates out of range, a shape more than 5 km from the course) → refused with a reason. (Tasks 1, 4)
5. **Two tabs editing the same shape** → the older save is refused (409 "This shape changed. Reload."), nothing overwritten. (Tasks 3, 4)

---

## File Structure

| File | Responsibility |
|---|---|
| `lib/platform/golfGps/courseMap/features.ts` | Shape model, OSM → features, layer merge, input validation |
| `lib/platform/golfGps/courseMap/measurements.ts` | Front/center/back from a point, default target, auto hole line |
| `lib/platform/golfGps/courseMap/courseView.ts` | `buildCourseView` (course + saved state → what the pages show), checklist, coverage, scorecard fixes |
| `lib/platform/golfGps/courseMap/courseMapStore.ts` | Database calls (same `DatabaseCall` pattern as `repository/courseStore.ts`) |
| `lib/platform/golfGps/courseMap/courseMapServer.ts` | `server-only` wiring: Supabase store + course library |
| `lib/platform/golfGps/courseMap/adminApi.ts` | `handleCourseAdminApi(request, segments, deps)` |
| `supabase/course_map_features.sql` | Tables + functions |
| `app/api/admin/course-library/[[...segments]]/route.ts` | Thin route → `handleCourseAdminApi` |
| `app/admin/hq/courses/page.tsx`, `app/admin/hq/courses/[id]/page.tsx` | Board page, course page |
| `components/admin/hq/courses/*.tsx` + `courses.module.css` | `CoursesBoard`, `CourseWorkspace`, `ScorecardTab`, `HoleMap` (shared map), `CourseMapEditor`, `HoleGpsPreview`, `HoleSketch`, `ComingSoonTab` |

Each test file sits next to its source as `<name>.test.ts`.

---

### Task 1: Shape model, OSM flattening, layer merge, validation

**Files:** Create `lib/platform/golfGps/courseMap/features.ts`, `features.test.ts`

**Interfaces — Produces:**
```ts
export const MAP_FEATURE_KINDS = ["tee","green","hole_line","fairway","bunker","water","penalty_area","trees","tree","cart_path","course_boundary","out_of_bounds"] as const;
export type MapFeatureKind = (typeof MAP_FEATURE_KINDS)[number];
export type Position = [lng: number, lat: number];
export type MapGeometry =
  | { type: "Point"; coordinates: Position }
  | { type: "LineString"; coordinates: Position[] }
  | { type: "Polygon"; coordinates: Position[][] }          // closed rings, first ring outer, rest are holes
  | { type: "MultiPolygon"; coordinates: Position[][][] };
export const GEOMETRY_FOR_KIND: Record<MapFeatureKind, MapGeometry["type"][]>;
// tee, green, fairway, bunker, water, penalty_area, trees, course_boundary: Polygon | MultiPolygon
// hole_line, cart_path: LineString;  tree: Point;  out_of_bounds: LineString | Polygon
export type FeatureSource = "balata" | "osm" | "auto";      // auto = worked out, never stored
export type LayerSource = "osm" | "balata";
export type LayerChoices = Partial<Record<MapFeatureKind, LayerSource>>;
export interface CourseMapFeature {
  id: string;                    // balata: uuid.  osm: `osm:<kind>:<hole number or 0>:<index>`
  kind: MapFeatureKind; source: FeatureSource; geometry: MapGeometry;
  holes: number[];               // hole numbers; [] = whole course
  teeSetKeys?: string[];         // tee only
  penaltyColor?: "red" | "yellow";
  osmId?: string; revision?: number; drawnBy?: string; drawnAt?: string;
  imagery?: { product: string };
}
export interface FeatureInput { id?: string; expectedRevision?: number; kind: MapFeatureKind; geometry: MapGeometry; holes: number[]; teeSetKeys?: string[]; penaltyColor?: "red" | "yellow"; imagery: { product: string } }
export class MapInputError extends Error {}
export function osmFeaturesOf(course: GolfCourse): CourseMapFeature[];
export function effectiveLayers(choices: LayerChoices): Record<MapFeatureKind, LayerSource>;   // missing → "osm"
export function mergeCourseFeatures(osm: CourseMapFeature[], balata: CourseMapFeature[], choices: LayerChoices): CourseMapFeature[];
export function featuresForHole(features: CourseMapFeature[], hole: number): CourseMapFeature[]; // includes holes: [] shapes
export function parseFeatureInput(raw: unknown, near: { lat: number; lng: number } | null, holeCount: number): FeatureInput;
```
- **Consumes:** `GolfCourse`, `GolfPolygon`, `GolfCoordinate` from `../domain`; `distanceMeters` from `../distance`.

- [ ] **Step 1: Write failing tests** (build a small `GolfCourse` fixture with one hole: an OSM tee polygon, a scorecard-only tee with no location, a green polygon with one `innerRings` entry, one fairway, two bunkers (one polygon, one point-only), one `penaltyAreas` of kind `water`, one of kind `penalty_area`, a centerline):
  - `osmFeaturesOf` returns kinds `tee, green, hole_line, fairway, bunker, water, penalty_area` — exactly 7 features: the scorecard-only tee and the point-only bunker are skipped; the green's geometry has 2 rings and each ring's first position equals its last; every feature has `source: "osm"`, `holes: [1]`.
  - `mergeCourseFeatures(osm, balata, {})` returns only OSM features, even when `balata` has a green.
  - `mergeCourseFeatures(osm, [balataBunker], { bunker: "balata" })` → exactly one bunker (the Balata one), all other kinds still OSM.
  - `parseFeatureInput` throws `MapInputError` for: unknown kind; `tree` with a Polygon; a ring with 3 positions (needs ≥4 incl. the closing one); an unclosed ring; a bow-tie polygon `[[0,0],[1,1],[1,0],[0,1],[0,0]]` scaled near the course ("crosses itself"); lat 91; a shape whose first point is 6 km from `near`; `holes: [19]` with `holeCount` 18; `penaltyColor` on a bunker; `teeSetKeys` on a green. It accepts a valid tee polygon 100 m from `near` and returns it unchanged.
- [ ] **Step 2:** Run `npx tsx --test lib/platform/golfGps/courseMap/features.test.ts` — expect FAIL (module missing).
- [ ] **Step 3:** Implement. Self-crossing check = any two non-adjacent ring edges intersect. Limits: ≤ 2,000 positions per shape, ≤ 5,000 m from `near` (skipped when `near` is null).
- [ ] **Step 4:** Run the test file — expect PASS. Checkpoint.

### Task 2: Measurements

**Files:** Create `courseMap/measurements.ts`, `measurements.test.ts`

**Interfaces — Produces:**
```ts
export const DEFAULT_TARGET_YARDS = 250;
export const SHORT_HOLE_YARDS = 290;            // shorter than this → target is the green center
export function featureCenter(f: CourseMapFeature): GolfCoordinate;                     // polygon: greenCenter(); line: midpoint; point: itself
export function greenFromPoint(green: CourseMapFeature, from: GolfCoordinate): { front: GolfCoordinate; center: GolfCoordinate; back: GolfCoordinate } | null;
export function autoHoleLine(hole: number, features: CourseMapFeature[], teeSetKey?: string): CourseMapFeature | null; // source "auto", id `auto:hole_line:<n>`
export function lineLengthYards(line: Position[]): number;
export function defaultTarget(par: number, line: Position[]): GolfCoordinate;
```
- **Consumes:** `greenCenter`, `greenFrontBack`, `bearingBetween` from `../targets/greenTargets`; `distanceYards`, `moveAlong`, `bearingDegrees` from `../distance`; Task 1 types.

- [ ] **Step 1: Failing tests:**
  - `greenFromPoint` on a 30 m × 20 m rectangle green, from a point 150 yds due south: `front` is south of `center`, `back` north; `distanceYards(front, back)` is 30 m ±1 yd. From due west: front→back is 20 m ±1 yd (proves it follows the player, not a fixed axis). From a point inside the green → `null`.
  - `autoHoleLine`: tee + green → 2-position line tee center → green center; uses the tee whose `teeSetKeys` includes `teeSetKey` when given, else the tee farthest from the green; no tee or no green → `null`; a stored `hole_line` exists → returns `null` (the stored one wins).
  - `defaultTarget(4, line)` on a 400-yd straight line → 250 yds ±1 from the start; on a dogleg line (200 yds north then 200 east) → 50 yds along the second leg; `defaultTarget(3, …)` and a 280-yd par 4 → the line's last point.
- [ ] **Step 2:** Run — FAIL. **Step 3:** Implement. **Step 4:** Run — PASS. Checkpoint.

### Task 3: Database tables, functions and store

**Files:** Create `supabase/course_map_features.sql`, `courseMap/courseMapStore.ts`, `courseMapStore.test.ts`

Follow `supabase/golf_course_data.sql` for style (header comment in plain English, `begin; … commit;`, safe to run twice, undo notes, `notify pgrst, 'reload schema'`) and `repository/courseRepository.test.ts` for the PGlite harness (load `golf_course_data.sql` first, then this file; create a stub `public.player_rounds(course_ref text)` if the function below needs it).

**Tables** (all `course_id uuid references golf_courses(id) on delete cascade`):
- `course_map_features`: `id uuid pk default gen_random_uuid()`, `course_id`, `kind text check (kind in <the 12 kinds>)`, `geometry jsonb`, `holes integer[] not null default '{}'`, `tee_set_keys text[]`, `penalty_color text check (in ('red','yellow'))`, `imagery jsonb not null`, `revision integer not null default 1`, `drawn_by uuid not null`, `drawn_at timestamptz`, `updated_by uuid`, `updated_at timestamptz`, `deleted_at timestamptz`, `license text not null default 'balata'`.
- `course_map_feature_revisions`: `(feature_id, revision)` pk, `snapshot jsonb not null`, `saved_by uuid`, `saved_at timestamptz`. Every save, delete and restore writes one row.
- `course_map_layers`: `(course_id, kind)` pk, `source text check (in ('osm','balata'))`, `set_by`, `set_at`.
- `course_map_state`: `course_id` pk, `version integer not null default 0` — bumped by every write below.
- `course_scorecard_overrides`: `(course_id, hole_number, tee_set_key text default '')` pk, `par int`, `stroke_index int`, `yardage int`, `updated_by`, `updated_at`. Row with `tee_set_key = ''` carries par / stroke index; rows with a tee key carry yardage.

**Functions** (`security definer`, `set search_path = public, pg_temp`, execute granted to `service_role` only):
`get_course_map(p_course uuid) returns jsonb` → `{features:[…not deleted], layers:{kind:source}, version, scorecardOverrides:[…]}`; `save_course_map_feature(p_course uuid, p_feature jsonb, p_user uuid) returns jsonb` (raises `course_map_layer_is_osm` unless the layer row for that kind is `balata`; raises `course_map_stale_revision` when `p_feature->>'expectedRevision'` is present and differs; raises `course_map_not_found` for an unknown id); `delete_course_map_feature(p_feature uuid, p_user uuid)`; `get_course_map_feature_revisions(p_feature uuid) returns jsonb`; `restore_course_map_feature(p_feature uuid, p_revision int, p_user uuid) returns jsonb`; `set_course_map_layer(p_course uuid, p_kind text, p_source text, p_user uuid)`; `save_course_scorecard_override(p_course uuid, p_override jsonb, p_user uuid)`; `list_course_library_coverage() returns jsonb` → per course `{id, name, city, state, holeCount, playerRounds}` where `playerRounds` = `player_rounds` rows whose `course_ref` is `'maroon:' || id` or one of the course's `golf_course_api` external ids.

**Interfaces — Produces:**
```ts
export interface ScorecardOverride { holeNumber: number; teeSetKey: string; par?: number; strokeIndex?: number; yardage?: number }
export interface CourseMapState { features: CourseMapFeature[]; layers: LayerChoices; version: number; scorecardOverrides: ScorecardOverride[] }
export interface FeatureRevision { revision: number; savedAt: string; savedBy: string; deleted: boolean }
export interface CoverageSeed { id: string; name: string; city: string | null; state: string | null; holeCount: number; playerRounds: number }
export class CourseMapStoreError extends Error { readonly code: "not_set_up" | "layer_is_osm" | "stale_revision" | "not_found" | "failed" }
export interface CourseMapStore {
  load(courseId: string): Promise<CourseMapState>;
  saveFeature(courseId: string, input: FeatureInput, userId: string): Promise<CourseMapFeature>;
  deleteFeature(featureId: string, userId: string): Promise<void>;
  revisions(featureId: string): Promise<FeatureRevision[]>;
  restoreFeature(featureId: string, revision: number, userId: string): Promise<CourseMapFeature>;
  setLayer(courseId: string, kind: MapFeatureKind, source: LayerSource, userId: string): Promise<void>;
  saveScorecardOverride(courseId: string, override: ScorecardOverride, userId: string): Promise<void>;
  coverageSeeds(): Promise<CoverageSeed[]>;
}
export function createCourseMapStore(call: DatabaseCall): CourseMapStore;
```
`not_set_up` is raised for the same "function/relation does not exist" texts `courseStore.ts` matches.

- [ ] **Step 1: Failing PGlite tests:** save into an `osm` layer → `layer_is_osm`; after `setLayer(…,"trees","balata")` a trees polygon saves with `revision 1`, `source "balata"`, and `load().version` went up; saving it again with `expectedRevision: 1` → revision 2; again with `expectedRevision: 1` → `stale_revision` and the geometry is unchanged; `deleteFeature` hides it from `load()` and `revisions()` lists 3 rows, the last `deleted: true`; `restoreFeature(id, 1)` brings back the revision-1 geometry as revision 4; a scorecard override round-trips through `load()`; `coverageSeeds()` counts 2 stub `player_rounds` rows (one `maroon:<id>`, one by GolfCourseAPI id); running the SQL file twice doesn't error; a store whose `call` throws `relation "course_map_features" does not exist` → `not_set_up`; `anon` has no table privileges (`has_table_privilege`).
- [ ] **Step 2:** Run — FAIL. **Step 3:** Write the SQL and the store. **Step 4:** Run — PASS. Checkpoint.

### Task 4: Course view, server wiring and admin API

**Files:** Create `courseMap/courseView.ts`, `courseView.test.ts`, `courseMap/courseMapServer.ts`, `courseMap/adminApi.ts`, `adminApi.test.ts`, `app/api/admin/course-library/[[...segments]]/route.ts`

**Interfaces — Produces:**
```ts
// courseView.ts
export const MIN_WRAPPED_HOLES = 9;
export const REQUIRED_KINDS: MapFeatureKind[] = ["tee", "green", "hole_line"];
export interface ChecklistItem { kind: MapFeatureKind; count: number; source: FeatureSource | null; required: boolean }
export interface HoleView { number: number; par: number; strokeIndex?: number; tees: { teeSetKey: string; name: string; color?: string; yardage?: number }[]; features: CourseMapFeature[]; checklist: ChecklistItem[]; gpsReady: boolean }
export interface CourseView { id: string; name: string; city?: string; state?: string; location: GolfCoordinate | null; holeCount: number; holes: HoleView[]; layers: Record<MapFeatureKind, LayerSource>; osmKinds: MapFeatureKind[]; version: number; setUp: boolean; showsOsm: boolean }
export interface CoverageRow extends CoverageSeed { scorecard: boolean; mappedHoles: number; wrapped: boolean }
export function buildCourseView(course: GolfCourse, state: CourseMapState | null): CourseView;  // state null = SQL not run → setUp false, OSM only
export function coverageOf(view: CourseView): { scorecard: boolean; mappedHoles: number; wrapped: boolean };
// adminApi.ts
export interface CourseAdminDeps {
  authorize(): Promise<{ status: "signed-out" } | { status: "forbidden" } | { status: "ok"; userId: string }>;
  store: CourseMapStore;
  getCourse(id: string): Promise<GolfCourse | null>;
  importCourse(ref: string): Promise<{ id: string } | null>;      // getCourseLibrary().getOrImportCourse
}
export function handleCourseAdminApi(request: Request, segments: string[], deps: CourseAdminDeps): Promise<Response>;
```
`buildCourseView`: features = `mergeCourseFeatures(osmFeaturesOf(course), state.features, state.layers)`, plus `autoHoleLine` per hole when it has none; scorecard overrides applied on top of the course's par / stroke index / tee yardage; `gpsReady` = at least one tee and one green; `mappedHoles` = holes with `gpsReady`; `wrapped` = `mappedHoles >= 9`; `scorecard` = every hole has a par and at least one tee yardage; `osmKinds` = kinds OSM has any shape of (the editor needs it to ask before replacing).

**Routes** (all JSON, `Cache-Control: private, no-store`; writes require `Content-Type: application/json`, same-origin `Origin`, body ≤ 256 KB):
| Method + path | Does | Notes |
|---|---|---|
| `GET /` | `{ courses: CoverageRow[] }` sorted by `playerRounds` desc, then name | SQL not run → `{ courses: [], setUp: false }` |
| `POST /` `{ ref }` | import a course, `{ id }` | not found → 404; `GolfProviderError` kind `rate_limited` → 429 "GolfCourseAPI's daily limit is used up. Try tomorrow."; other provider errors → 502 "Couldn't reach the course data right now. Nothing was saved." |
| `GET /<id>` | `{ course: CourseView }` | store `not_set_up` → view with `setUp: false` |
| `PUT /<id>/features` | save (`parseFeatureInput` with the course's location + hole count) | `MapInputError` → 400; `layer_is_osm` → 409; `stale_revision` → 409 "This shape changed. Reload."; `not_set_up` → 503 "Run supabase/course_map_features.sql to save your own shapes." |
| `DELETE /<id>/features/<fid>` | delete | |
| `GET /<id>/features/<fid>/revisions`, `POST …/restore` `{ revision }` | history | |
| `PUT /<id>/layers/<kind>` `{ source }` | set layer | |
| `PUT /<id>/scorecard` `ScorecardOverride` | save fix | par 3–6, stroke index 1–18, yardage 1–800 else 400 |

Signed-out → 401, forbidden → 403, unknown path → 404. The route file mirrors `app/api/admin/hq/[...segments]/route.ts` (authorize with `requirePlatformAdmin`).

- [ ] **Step 1: Failing tests.** `courseView.test.ts`: OSM-only course → `setUp false` with `state null`, `showsOsm true`; switching `green` to `balata` with no Balata greens → `gpsReady false` on every hole (no mixing); a par override shows in `HoleView.par`; 9 gps-ready holes → `wrapped true`, 8 → false; a hole with tee + green but no stored line gets one `auto` hole line. `adminApi.test.ts` with fake deps: each status code in the table above, including a cross-origin `PUT` → 400 and a 300 KB body → 400.
- [ ] **Step 2:** Run — FAIL. **Step 3:** Implement. **Step 4:** Run both files — PASS; `npx tsc --noEmit` clean. Checkpoint.

### Task 5: HQ navigation + coverage board

**Files:** Modify `lib/hq/navigation.ts`, `components/admin/hq/HqShell.tsx`; Create `app/admin/hq/courses/page.tsx`, `components/admin/hq/courses/CoursesBoard.tsx`, `courses.module.css`

- [ ] **Step 1:** In `HQ_MODULES`, insert after `automations`: `{ slug: "courses", label: "Courses", href: "/admin/hq/courses", icon: MapPinned, planned: "Course library: scorecards, mapped shapes and Wrapped pictures." }`. In `HqShell.tsx` change the groups to `slice(6, 10)` (Operations) and `slice(10)` (Workspace), and treat `courses` like `objectives` wherever the planned dot / "Planned module" text is decided.
- [ ] **Step 2:** `page.tsx`: same guard as `app/admin/hq/[module]/page.tsx`, renders `<CoursesBoard />` (client; fetches `GET /api/admin/course-library`). Uses `PageHeader` (eyebrow "Course library", title "Courses"), `Panel`, `Badge`, `EmptyState` from `HqUi.tsx` and the existing table styles.
  - Columns: Course (name, city/state under it, links to `/admin/hq/courses/<id>`), Player rounds, Scorecard (✓ / ✗), Map (`17/18`), Wrapped (On / Off), 3D ("Soon").
  - "Add course": a search box calling the existing `GET /api/courses/search?q=` (read that route first for its exact query and response shape), pick a result → `POST /api/admin/course-library` → go to the new course's page. Show the API's message on failure.
  - `setUp: false` → gold note with the "Run supabase/course_map_features.sql…" sentence; adding a course still works.
- [ ] **Step 3:** Verify in the browser: `npm run dev`, open `http://localhost:3001/admin/hq/courses` in the owner's signed-in Chrome (Chrome tools). Expect "Courses" under Operations in the sidebar with no planned dot, the board listing the saved library courses, and no console errors. If the browser isn't signed in as an admin, stop and ask the owner. Checkpoint.

### Task 6: Course page — hole picker, tabs, Scorecard, checklist, coming-soon

**Files:** Create `app/admin/hq/courses/[id]/page.tsx`, `components/admin/hq/courses/CourseWorkspace.tsx`, `ScorecardTab.tsx`, `ComingSoonTab.tsx`

- [ ] **Step 1:** `CourseWorkspace` (client) loads `GET /api/admin/course-library/<id>`; state in the URL: `?hole=<n>&tab=<scorecard|map|gps|wrapped|style|3d|shots>` (default hole 1, tab `map`). Layout per the spec's sketch: breadcrumb "Courses › <course> › Hole <n>", a 1–18 hole strip (each number marked ready / not ready from `gpsReady`), the tab row with "Live" / "Coming soon" under each tab, the tab's content on the left, the checklist on the right (one row per `ChecklistItem`: ✓ or ✗, kind name, count, and "(OSM)" / "(Balata)" / "(auto)"; required rows first). Exposes `reload()` to its tabs so a save refreshes the view.
- [ ] **Step 2:** `ScorecardTab`: the hole's par and stroke index, and one row per tee (color dot, name, yardage). Each number is editable inline and saves through `PUT …/scorecard`; `setUp false` → read-only with the note. Under the table: "Scorecard source: GolfCourseAPI. Your fixes are saved separately."
- [ ] **Step 3:** `ComingSoonTab` with this exact copy — Balata style: "The course drawn in Balata's own look instead of photos." 3D: "Spin around the hole with real hills and trees." Shots: "Every shot traced on the hole, from tee to cup."
- [ ] **Step 4:** Verify in the browser on a saved course (Tobacco Road): hole strip, tabs and checklist render; changing hole and tab updates the URL and survives a refresh; a par edit saves and shows after reload once the SQL is run locally (otherwise the read-only note shows). Checkpoint.

### Task 7: Map tab — drawing tools

**Files:** Modify `package.json` (re-read first); Create `components/admin/hq/courses/HoleMap.tsx`, `CourseMapEditor.tsx`

**Interfaces — Produces:** `HoleMap` props `{ view: CourseView; hole: HoleView; onReady?: (map: MapLibreMap) => void; children?: ReactNode }` — a MapLibre map (`loadMapLibre()`, `usgsSatelliteStyle()`), turned so the tee is at the bottom (`bearingDegrees(tee center, green center)`), fitted to the hole's shapes with 60 px padding; with no tee or green it centers on `view.location` at zoom 16, north up. Draws every feature of the hole: fill + outline per kind (green `#3fae6a`, fairway `#7fc98f`, tee `#dcc495`, bunker `#f1e3b8`, water `#4a90d9`, penalty red `#d9534a` / yellow `#e8c840`, trees `#1f6b3a`, tree = dot, cart path `#c9c9c9`, hole line cream `#fbf8f1`, boundary / OB white dashed); OSM shapes get a dashed outline, Balata solid. Shows the USGS credit always and "© OpenStreetMap contributors" when `hole.features` has any `osm` shape. Tasks 8 uses it too.

- [ ] **Step 1: Proof first (spec: prove the library before building on it).** `npm view terra-draw version` and `npm view terra-draw-maplibre-gl-adapter version`; install both pinned to those exact versions. In a scratch client component on the course page, prove on the turned map: draw a polygon, drag a corner, draw a line, select and delete, and read the result as GeoJSON. If the adapter doesn't work with `maplibre-gl` 6.16.0, stop and report to the owner with the error (the fallback to evaluate is `maplibre-gl-draw`); don't work around it silently.
- [ ] **Step 2:** `CourseMapEditor`: a toolbar with one button per kind in checklist order. Polygon kinds use Terra Draw's polygon mode, `hole_line` / `cart_path` / OB line use linestring, `tree` uses point. **Tee:** one click places a 12 yd × 8 yd box centered on the click, long side along the hole bearing, then it's selected so it can be dragged, turned and resized (select mode with drag, rotate, scale and corner editing on); after placing, ask which tee sets it belongs to (checkboxes from `hole.tees`). **Penalty area:** ask red or yellow.
- [ ] **Step 3:** Layer rule in the UI. Before the first drawing of a kind on this course: if `view.layers[kind]` is `osm` and `view.osmKinds` doesn't include the kind, set the layer to `balata` without asking; if OSM has shapes of that kind, confirm in an in-page dialog (never `window.confirm`): "Replace OpenStreetMap's <kind> for the whole course with your own? Theirs will be hidden on every hole." While a kind's layer is `balata`, OSM shapes of that kind are never drawn (they're already absent from `hole.features`). A "Use OpenStreetMap's again" link switches the layer back; Balata shapes are kept, just hidden.
- [ ] **Step 4:** Saving: finishing or editing a shape → `PUT …/features` with `holes: [current hole]`, `expectedRevision`, `imagery: { product: "USGSImageryOnly" }` → `reload()`. Clicking a Balata shape shows a side card: holes it belongs to (editable, for shared shapes), Delete, and History (revisions with Restore). OSM shapes aren't editable; their card says "From OpenStreetMap" and offers the replace-layer action. Every API error message is shown inline.
- [ ] **Step 5:** Verify in the browser (SQL run in the local/dev database by the owner, or note it's blocked): on Tobacco Road hole 1 draw a tree area → it appears in the checklist as "Trees 1 (Balata)", survives a refresh, History shows revision 1; edit a corner → revision 2; restore 1. Open a hole with no shapes → map centers on the course. Draw a 2-corner polygon → refused. Checkpoint.

### Task 8: GPS preview tab

**Files:** Create `components/admin/hq/courses/HoleGpsPreview.tsx`

- [ ] **Step 1:** On `HoleMap`: a header (‹ 18th ›, "Par 5", yards for the chosen tee, stroke index) with a tee picker; "player's spot" = the chosen tee's center, with a visible "From tee" label; one draggable target marker starting at `defaultTarget(par, hole line)`; a line player → target → green center with a yardage bubble on each leg (`distanceYards`, whole yards); bottom-left box with front / center / back from `greenFromPoint(green, player's spot)`, recomputed when the tee changes. A "Re-center" button restores the tee-up view.
- [ ] **Step 2:** No tee or no green → "Map the tee and green first" and no map overlays.
- [ ] **Step 3:** Verify in the browser on Tobacco Road hole 1: the two bubbles add up to within 1 yard of a straight tee → green measure when the target sits on the line; dragging the target updates both; switching tees changes all numbers. Checkpoint.

### Task 9: Wrapped preview tab

**Files:** Create `components/admin/hq/courses/HoleSketch.tsx`

- [ ] **Step 1:** An SVG top-down drawing of the hole from `hole.features` (no photo): project with `projector()` from `providers/openStreetMap/geometry.ts`, turn so the tee is at the bottom, fit to a 360 × 640 frame with 24 px padding. Cream paper background `#fbf8f1`, shapes in the Task 7 colors with a 1.5 px maroon `#5a1a24` outline, hole line dashed. Caption under it: "Preview only. The real Wrapped card shows once 9 holes are mapped (this course: <mappedHoles>/<holeCount>)." plus the OSM credit when OSM shapes are used.
- [ ] **Step 2:** No tee or green → "Map the tee and green first".
- [ ] **Step 3:** Verify in the browser. Checkpoint.

### Task 10: Pebble Beach #18 end to end + hand-off

- [ ] **Step 1:** Full checks: `npm test` (whole suite, not just the new files), `npx tsc --noEmit`, `npx eslint` on every new/changed file, `node scripts/check-app-first.mjs`. All clean.
- [ ] **Step 2:** Give the owner the SQL in plain words (what each table is for, that it's safe to run twice) and ask them to run `supabase/course_map_features.sql`. Wait for confirmation.
- [ ] **Step 3:** In the browser: Add course → Pebble Beach Golf Links → open hole 18. Confirm all four live tabs show real data; draw one tree area on #18 → it shows in Map, GPS preview and Wrapped, and has history. **Real-world check:** the GPS preview's tee → green-center yardage from the back tee is within about 5 yards of that tee's scorecard yardage for a straight hole; #18 doglegs along the coast, so also compare along the hole line (`lineLengthYards`) and report both numbers to the owner. Open hole 7 (no OSM green) and confirm the "Map the tee and green first" states.
- [ ] **Step 4:** Read GolfCourseAPI's terms page on storing and reusing their data and report to the owner in two or three plain sentences (spec section 13, item 4). Don't change code based on it.
- [ ] **Step 5:** Update `project_specs.md` (Course Library entry: what's built, uncommitted, SQL status) and the memory file `course-library-gps-wrapped.md`. Tell the owner Step 1 is ready for Astra's milestone review (spec section 12), listing the new files.

---

## Not in this plan (later plans)
Adding every played course to the library automatically (comes with the app's course route in Step 2; until then courses are added from the board), app GPS screen and `/api/app/courses/<ref>/gps` (spec Step 2), hand-mapping Pete Dye (Step 3), Cam's Wrapped hand-off (Step 4), elevation, Balata-style map, shots, 3D.
