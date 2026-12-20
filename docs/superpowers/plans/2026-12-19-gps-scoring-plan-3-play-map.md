# GPS Scoring Plan 3: the shot map in the app, for Play rounds

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Side:** App (Expo, `mobile/`), with Server routes and one SQL file the owner runs.

**Goal:** In a Play round on a GPS-ready course, a player sets their tee and pin, drags each shot onto a drawn overhead map of the hole with a live distance to the pin, and Submit Hole fills the normal scorecard and saves the shots.

**Architecture:** All hole logic (map projection, the drop-a-shot flow) is pure code in `lib/platform/golfGps/shots/`, shared with the website and tested with `node:test`. The app draws the hole with `react-native-svg` and drags with `PanResponder` (no new native library, so no new native build is needed for this plan). The phone downloads a course's shapes once and keeps them; shots are kept on the phone and sent at Submit Hole, with retry. The server gets one new table for shots and one read-only course-shapes route.

**Tech Stack:** TypeScript, Next.js 16 route handlers, Supabase Postgres (`security definer` RPCs, service role), PGlite in tests, Expo SDK 58 / React Native 0.88, `react-native-svg` 15.16, `expo-location` 58, AsyncStorage, `node:test` via `npx tsx --test`.

**Spec:** `docs/superpowers/specs/2026-12-18-gps-scoring-design.md` (sections 5.2 to 5.6, 6, 7, 8, 13). Plans 1 and 2 are on main: `lib/platform/golfGps/shots/{model,lie,card,complete,markers}.ts`, `lib/platform/roundMarkersApi.ts`, `supabase/round_hole_markers.sql`.

**Out of this plan (Plan 4):** trip rounds, pin setters mode in the app, the "Pin not set" waiting state, Require GPS scoring, the "which is right?" mismatch question, the "Oops, pin changed" push, the Golf Settings screen.

## Global Constraints

- One scorecard. GPS scoring fills `ScoringSheet`'s existing strokes and `MyStats`; it never keeps a second score.
- Distances: whole **yards** everywhere, whole **feet** only after "Putting? Yes". Fringe is yards. Use `pinDistance` from `shots/model.ts`.
- Lie comes only from `lieAt(point, features)` in `shots/lie.ts`. "green" is stored only after "Putting? Yes"; after "Putting? No" store "fringe".
- Dots never move by themselves.
- Opening a hole never calls the server. Shapes are downloaded once per course and kept on the phone. No polling.
- A shot save that fails (no signal) never blocks play: keep it on the phone and retry.
- The server takes the profile id from the login, never from the request body. A missing table or function answers 503 `not_set_up`, never a crash.
- SQL is additive only, in a new file the owner runs. No commits to `main`; work on the plan's own branch.
- Copy rules: never join info with "·"; even par is "E"; never "crew"; headings and labels in Spectral (Barlow only for tiny labels); 16px side gutter; Balata colors are green, cream and gold (`mobile/src/theme`), maroon only in the Maroon Masters look.
- Exact button and prompt copy (spec): `Tee Saved`, `Pin Saved`, `Putting?`, `Holed Out?`, `Out of Bounds` (`Stroke and Distance`, `Cancel`), `Penalty Area` (`Drop`, `Stroke and Distance`, `Play Shot`, `Cancel`), `Penalty` (button and question: `Drop`, `Stroke and Distance`, `Cancel`; owner 2026-12-19, Task 10), `Picked up / Conceded`, `Manual Score`, `Keep Editing`, `Submit Hole`. Rundown rows in this order: `Fairway hit`, `Green hit`, `Putts`, `Your score`, then the partner's score when attesting.
- Every new screen state gets a control in the `/dev` simulator (Task 9).
- Phone-only rounds (`/rounds/phone`, used when shared rounds are not installed) do not get GPS scoring: tees and pins need a server round.

## Review Focus

1. **No signal at Submit Hole.** The hole still fills the card and moves on; the shots are sent later, once, in order. (Task 6 tests the queue.)
2. **Location permission denied.** The map works with no "me" dot and never asks twice. (Task 7.)
3. **A stray tap on the pin before reaching the green** must ask `Holed Out?` and change nothing on No. (Task 5 test.)
4. **Shapes that changed in HQ after the phone saved them.** The phone compares the course `version` once per round start and re-downloads; a hole whose saved tee or pin is no longer on the course still opens. (Task 6 test.)
5. **A score typed on the card after a hole was GPS scored** marks that hole `manual: true` and keeps the dots. (Task 8 test in `gpsCard.test.ts`.)

---

### Task 1: Read saved shots safely (`parseHoleShots`)

**Files:**
- Create: `lib/platform/golfGps/shots/parse.ts`
- Test: `lib/platform/golfGps/shots/parse.test.ts`

**Interfaces:**
- Consumes: `HoleShots`, `Shot`, `Lie`, `HoleEnding`, `isWholeScore` from `./model`.
- Produces: `export const MAX_SHOTS_PER_HOLE = 30;` and `export function parseHoleShots(raw: unknown): HoleShots | null` (null = refuse).

- [ ] **Step 1: Write the failing tests.** Cases, each its own `test`:
  - a valid hole (2 shots, one holed, `ending: "holed"`) round-trips unchanged;
  - unknown keys on the hole and on a shot are dropped;
  - refuses: `hole` 0 or 19 or 1.5; `tee` or `pin` missing, non-finite, out of range, or `{lat:0,lng:0}`; `shots` not an array; 31 shots; a shot with a `lie` not in `Lie`; `end: null` with a non-null `lie`; `penalty: 3`; `ending: "done"`; `typedStrokes: 0`;
  - keeps the later-project fields when valid (`club: "PW"`, `flight: "low"`, `shape: "draw"`, `curveYards: 5`, `miss: "high"`) and drops them when the wrong type;
  - `club` longer than 20 characters is dropped.
- [ ] **Step 2: Run** `npx tsx --test lib/platform/golfGps/shots/parse.test.ts`. Expected: FAIL, cannot find `./parse`.
- [ ] **Step 3: Implement `parseHoleShots`** in `parse.ts`. Build a fresh object field by field (never spread `raw`).
- [ ] **Step 4: Run the test.** Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "GPS scoring: read saved shots safely"`.

---

### Task 2: Course shapes for players (one download per course)

**Files:**
- Create: `lib/platform/golfGps/courseMap/gpsScoringCourse.ts`
- Create: `app/api/courses/[ref]/gps-scoring/route.ts`
- Modify: `lib/platform/golfGps/courseMap/courseMapServer.ts` (add `libraryCourseGpsScoringCourse`)
- Test: `lib/platform/golfGps/courseMap/gpsScoringCourse.test.ts`

**Interfaces:**
- Consumes: `CourseView`, `gpsScoringReadiness` from `./courseView`; `CourseMapFeature` from `./features`; `findLibraryCourse(ref)` from `../repository/courseLibrarySearch`; the existing loader behind `libraryCourseGpsInfo(course)` in `courseMapServer.ts`.
- Produces:
  ```ts
  export interface GpsScoringHole { number: number; par: number; features: CourseMapFeature[] }
  export interface GpsScoringCourse { ref: string; name: string; version: string; holes: GpsScoringHole[] }
  export function gpsScoringCourse(ref: string, view: CourseView): GpsScoringCourse | null; // null = not ready
  ```
  Route: `GET /api/courses/<ref>/gps-scoring` → 200 `{ ok: true, course: GpsScoringCourse }`, 401 `{ ok:false, error:"Sign in first." }`, 404 `{ ok:false, error:"We couldn't find that course." }`, 409 `{ ok:false, error:"GPS scoring isn't available on this course yet." }`. Headers `Cache-Control: private, no-store`.

- [ ] **Step 1: Write the failing tests** for `gpsScoringCourse`:
  - not ready (`view.gpsScoringReady` false, or `gpsScoringReadiness(view).canTurnOn` false) → `null`;
  - ready → one `GpsScoringHole` per hole with `par` and that hole's features;
  - feature coordinates are rounded to 6 decimals (assert one coordinate `-116.4567891234` becomes `-116.456789`);
  - only these kinds are kept: `tee, green, hole_line, fairway, bunker, water, penalty_area, trees, bushes, course_boundary, out_of_bounds` (a `cart_path` and a `tree` are dropped);
  - `version` is the same string for the same view and changes when any kept coordinate changes (a short hash of the kept holes; use `node:crypto` sha1, first 12 hex characters).
- [ ] **Step 2: Run** `npx tsx --test lib/platform/golfGps/courseMap/gpsScoringCourse.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `gpsScoringCourse`.**
- [ ] **Step 4: Add `libraryCourseGpsScoringCourse(ref: string): Promise<GpsScoringCourse | null | "no_course">`** to `courseMapServer.ts`, loading the course view the same way `libraryCourseGpsInfo` does (one load), and the route file. The route signs the caller in with `getCurrentProfileForRequest(request)` (cookie or Bearer, as `roundMarkersServer.ts` does). Any thrown error answers JSON 500 `{ ok:false, error:"Couldn't load the course map. Try again." }`.
- [ ] **Step 5: Run the test, then** `npx tsc --noEmit -p .` **filtered to the touched files.** Expected: PASS, no errors in these files.
- [ ] **Step 6: Commit** `git commit -m "GPS scoring: course shapes route for players"`.

---

### Task 3: Shots storage (SQL the owner runs)

**Files:**
- Create: `supabase/round_hole_shots.sql`
- Test: `lib/platform/roundHoleShotsDatabase.test.ts` (PGlite, modeled on `lib/platform/roundHoleMarkersDatabase.test.ts`)

**Interfaces:**
- Consumes: tables and helpers `round_hole_markers.sql` already relies on (shared rounds membership, `golf_trip_members`). Copy its membership checks; do not invent new ones.
- Produces:
  - table `public.round_hole_shots (id uuid pk default gen_random_uuid(), scope text check in ('trip','play'), round_id uuid not null, profile_id uuid not null, hole int check 1..18, shots jsonb not null, updated_at timestamptz not null default now(), unique (scope, round_id, profile_id, hole))`, RLS on with no policies (service role only), index on `(scope, round_id, profile_id)`;
  - `public.save_round_hole_shots(p_profile uuid, p_scope text, p_round uuid, p_hole int, p_shots jsonb) returns jsonb` → `{"status":"saved"}`. Upsert on the unique key. Raises `42501` when the profile may not score that round (Play: a joined player of the shared round; trip: an accepted trip member of the round's trip), `P0002` when the round does not exist, `22023` when `p_hole` is not 1..18, `p_shots` is not a JSON object, or `pg_column_size(p_shots) > 16384`;
  - `public.round_hole_shots_for(p_profile uuid, p_scope text, p_round uuid) returns table (hole int, shots jsonb, updated_at timestamptz)` → only that profile's rows, same permission check.
  - Both functions `security definer`, `set search_path = public, pg_temp`, `revoke all ... from public, anon, authenticated`, `grant execute ... to service_role`.

- [ ] **Step 1: Write the failing tests:** save then read returns the hole; saving the same hole twice keeps one row with the newer shots; another player in the same round reads nothing of mine; a non-member gets 42501; unknown round P0002; hole 0 → 22023; a 20 kB payload → 22023; a trip-scope save by an accepted member works and by a non-member fails.
- [ ] **Step 2: Run** `npx tsx --test lib/platform/roundHoleShotsDatabase.test.ts`. Expected: FAIL (file not found / relation missing).
- [ ] **Step 3: Write the SQL file**, with a header comment in plain English saying what it adds and that it is safe to run twice (`create table if not exists`, `create or replace function`).
- [ ] **Step 4: Run the test.** Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "GPS scoring: shots table and functions"`.

---

### Task 4: Shots API for Play rounds, and carry shots into the saved round

**Files:**
- Create: `lib/platform/roundShotsApi.ts`, `lib/platform/roundShotsServer.ts`
- Create: `app/api/rounds/shared/[id]/shots/route.ts`
- Modify: `lib/platform/playerRounds.ts` (`PlayerRoundHole` gains `shots?: HoleShots`)
- Modify: `app/api/rounds/personal/route.ts`
- Test: `lib/platform/roundShotsApi.test.ts`, `lib/platform/roundShotsAttach.test.ts`

**Interfaces:**
- Consumes: `parseHoleShots` (Task 1); the two SQL functions (Task 3); `markerFailure`, `markerWriteAllowed`, `markerDeps`' identity pattern in `roundMarkersServer.ts`; `loadSharedRound(profileId, roundId)`.
- Produces:
  ```ts
  export interface RoundShotsDeps {
    profileId(): Promise<string | null>;
    roundVisible(): Promise<boolean>;
    list(profileId: string): Promise<HoleShots[] | "not_set_up">;
    save(profileId: string, hole: HoleShots): Promise<"saved" | "forbidden" | "not_found" | "bad_input" | "not_set_up">;
  }
  export function handleShotsGet(deps: RoundShotsDeps): Promise<{ status: number; body: unknown }>;
  export function handleShotsPut(deps: RoundShotsDeps, raw: unknown): Promise<{ status: number; body: unknown }>;
  export function attachShots(holes: PlayerRoundHole[], shots: HoleShots[]): PlayerRoundHole[];
  ```
  Routes: `GET /api/rounds/shared/<id>/shots` → `{ ok:true, holes: HoleShots[] }`; `PUT` with body `{ hole: HoleShots }` → `{ ok:true }`. Replies: 401 "Sign in first.", 404 "We couldn't find that round.", 400 "Those shots don't look right.", 403 "You're not scoring this round.", 503 "GPS scoring isn't switched on yet.", 500 "Couldn't save your shots. Try again." / "Couldn't load your shots. Try again.".
  Rows that fail `parseHoleShots` on read are skipped, not thrown.

- [ ] **Step 1: Write the failing handler tests** with fake deps: each reply above; a PUT whose body fails `parseHoleShots` never calls `save`; a dep that throws answers JSON 500.
- [ ] **Step 2: Write the failing `attachShots` tests:** a hole with saved shots gets `shots`; a hole with none is returned unchanged (no `shots` key); shots marked `manual: true` are still attached; shots for a hole number not on the card are ignored.
- [ ] **Step 3: Run both test files.** Expected: FAIL.
- [ ] **Step 4: Implement** `roundShotsApi.ts` (pure), `roundShotsServer.ts` (RPC calls, `import "server-only"`), the route (origin rule = `markerWriteAllowed`), and in `app/api/rounds/personal/route.ts` after `loadSharedRound`: when a shared round exists, load my shots and set `round.holes = attachShots(round.holes, shots)` before `saveMyPlayerRound`. A shots load that fails or answers `not_set_up` saves the round without shots (never blocks the submit).
- [ ] **Step 5: Confirm the saved round keeps `shots`.** Read how `saveMyPlayerRound` writes `holes`; if a SQL function rebuilds each hole from named keys (dropping unknown ones), add `shots` to that function in `supabase/round_hole_shots.sql` and add a PGlite test for it. Record what you found in the report.
- [ ] **Step 6: Run the tests** plus `npx tsx --test lib/platform/personalRound.test.ts`. Expected: PASS.
- [ ] **Step 7: Commit** `git commit -m "GPS scoring: shots route for Play rounds; shots ride into the saved round"`.

---

### Task 5: The hole flow and the map math (pure, shared)

**Files:**
- Create: `lib/platform/golfGps/shots/flow.ts`, `lib/platform/golfGps/shots/mapFrame.ts`
- Test: `lib/platform/golfGps/shots/flow.test.ts`, `lib/platform/golfGps/shots/mapFrame.test.ts`
- Use: `lib/platform/golfGps/shots/fixtures.ts` (existing sample hole)

**Interfaces:**
- Consumes: `HoleShots`, `Shot`, `shotStart`, `strokesFromShots`, `pinDistance` (`model.ts`); `lieAt`, `insideFeature`, `polygonsOf` (`lie.ts`); `holeCardFromShots` (`card.ts`); `distanceMeters` (`../distance`).
- Produces (`flow.ts`):
  ```ts
  export type HolePrompt = null | { kind: "putting"; point: GolfCoordinate } | { kind: "penalty"; point: GolfCoordinate; lie: "water" | "penalty_area" } | { kind: "out_of_bounds"; point: GolfCoordinate } | { kind: "holed_out" };
  export interface HoleFlow { hole: HoleShots; prompt: HolePrompt; /** After a penalty Yes: the next drop places where the next shot is played from. */ placingDrop: boolean; onGreen: boolean; done: boolean }
  export type HoleAction =
    | { type: "drop"; point: GolfCoordinate } | { type: "answer"; yes: boolean } | { type: "tap_pin" }
    | { type: "lost_ob" } | { type: "pick_up" } | { type: "typed_strokes"; strokes: number }
    | { type: "move"; index: number; point: GolfCoordinate } | { type: "undo" } | { type: "keep_editing" };
  export function startHole(hole: number, tee: GolfCoordinate, pin: GolfCoordinate, saved?: HoleShots | null): HoleFlow;
  export function holeStep(flow: HoleFlow, action: HoleAction, features: CourseMapFeature[]): HoleFlow;
  /** Yards to the pin (feet when the dot is on the green and the player is putting), for the live label while dragging. */
  export function liveDistance(flow: HoleFlow, point: GolfCoordinate, features: CourseMapFeature[]): { value: number; unit: "yd" | "ft" };
  ```
- Produces (`mapFrame.ts`):
  ```ts
  export interface MapFrame { width: number; height: number; toScreen(p: GolfCoordinate): { x: number; y: number }; toPoint(x: number, y: number): GolfCoordinate }
  /** Fits `points` into the box with `padding`, rotated so `from` is at the bottom and `to` straight above it. */
  export function mapFrame(points: GolfCoordinate[], from: GolfCoordinate, to: GolfCoordinate, size: { width: number; height: number }, padding: number): MapFrame;
  export function holeFramePoints(features: CourseMapFeature[], tee: GolfCoordinate, pin: GolfCoordinate): GolfCoordinate[]; // tee, pin, hole line, fairway, green outline points
  export function greenFramePoints(features: CourseMapFeature[], pin: GolfCoordinate): GolfCoordinate[]; // the green holding the pin, plus 5 yards
  ```

- [ ] **Step 1: Write the failing `flow` tests.** One test each, on the fixture hole:
  - drop in the fairway → one shot, lie "fairway", no prompt;
  - drop on the green → `prompt.kind === "putting"`, no shot added yet; `answer yes` adds the shot with lie "green" and `onGreen` true; `answer no` adds it with lie "fringe" and `onGreen` false;
  - drop in water → prompt "penalty"; yes → shot with `penalty: 1`, `placingDrop` true, and the next `drop` sets that shot's `drop` and `dropLie` (no new shot); no → shot added with no penalty;
  - drop in an out_of_bounds shape (or outside a boundary) → prompt "out_of_bounds"; yes → shot with `penalty: 1, replay: true`; no → nothing added;
  - `lost_ob` → adds `{ end: null, lie: null, penalty: 1, replay: true }`, and `shotStart` of the next shot is the previous start;
  - `tap_pin` with `onGreen` true → adds a holed shot with `end` = pin, `ending: "holed"`, `done` true;
  - `tap_pin` with `onGreen` false → prompt "holed_out" and nothing added; yes → holed shot, `done`; no → unchanged;
  - `pick_up` → `ending: "picked_up"`, `done` true, shots kept; `typed_strokes 7` sets `typedStrokes: 7`; `typed_strokes 0` is ignored;
  - `move` changes that shot's `end` and re-reads its lie; moving a "green" shot off the green makes it the mapped lie; moving a non-green shot onto the green stores "fringe" (it was not a putt);
  - `undo` removes the last shot, clears `ending`, `done`, any prompt and `placingDrop`; with no shots it is a no-op;
  - `keep_editing` after done → `done` false, `ending` null, the holed shot removed;
  - any action other than `answer` while a prompt is open is ignored;
  - a 31st drop is ignored (`MAX_SHOTS_PER_HOLE`);
  - `startHole` with saved shots resumes them (`onGreen` true when the last shot's lie is "green"; `done` true when `ending` is set), and with a saved hole whose tee or pin differs from the ones passed keeps the saved hole's own tee and pin;
  - `liveDistance`: 88 yards from the pin in the fairway reads `{ value: 88, unit: "yd" }`; on the green while `onGreen` reads feet; on the green while not putting reads yards.
- [ ] **Step 2: Write the failing `mapFrame` tests:** `from` lands at the bottom center and `to` directly above it (same x within 0.5); every input point is inside the padded box; `toPoint(toScreen(p))` returns `p` within 0.5 m; a hole running east to west is rotated upright; a zero-length `from`/`to` does not throw (no rotation).
- [ ] **Step 3: Run both test files.** Expected: FAIL.
- [ ] **Step 4: Implement `flow.ts` and `mapFrame.ts`.** `mapFrame` works in local meters around the first point (equirectangular), rotates, then scales to fit.
- [ ] **Step 5: Run the tests,** plus `npx tsx --test lib/platform/golfGps/shots/*.test.ts`. Expected: all PASS.
- [ ] **Step 6: Commit** `git commit -m "GPS scoring: hole flow and map frame"`.

---

### Task 6: What the phone keeps (course shapes, markers, shots, retry)

**Files:**
- Create: `mobile/src/lib/gpsScoringStore.ts`, `mobile/src/lib/useGpsRound.ts`
- Test: `mobile/src/lib/gpsScoringStore.test.ts`

**Interfaces:**
- Consumes: `apiJson` (`~/lib/api.ts`); `GpsScoringCourse` (Task 2); `HoleShots`, `parseHoleShots`; `HoleMarker`, `markersForHole`; routes `GET /api/courses/<ref>/gps-scoring`, `GET/POST /api/rounds/shared/<id>/markers`, `PUT .../markers/<markerId>`, `GET/PUT /api/rounds/shared/<id>/shots`.
- Produces:
  ```ts
  // gpsScoringStore.ts (pure helpers + AsyncStorage wrappers)
  export type PendingSave = { hole: number; shots: HoleShots };
  export function queueSave(pending: PendingSave[], next: PendingSave): PendingSave[]; // one entry per hole, newest wins, order by first queued
  export function mergeHoles(server: HoleShots[], phone: HoleShots[], pending: PendingSave[]): HoleShots[]; // a pending hole beats the server; else the server's
  export function courseIsStale(saved: { version: string } | null, fresh: { version: string }): boolean;
  export async function readCourse(ref: string): Promise<GpsScoringCourse | null>;
  export async function saveCourse(course: GpsScoringCourse): Promise<void>;
  export async function readRoundShots(roundKey: string): Promise<{ holes: HoleShots[]; pending: PendingSave[] }>;
  export async function saveRoundShots(roundKey: string, value: { holes: HoleShots[]; pending: PendingSave[] } | null): Promise<void>;
  // useGpsRound.ts
  export type GpsRoundState =
    | { status: "loading" } | { status: "off" } // course not GPS-ready, or shapes unavailable and none saved
    | { status: "ready"; course: GpsScoringCourse; markers: HoleMarker[]; holes: HoleShots[]; unsent: number; problem: string | null };
  export function useGpsRound(roundId: string, courseRef: string | null, localKey?: string): {
    state: GpsRoundState;
    saveMarker(hole: number, kind: "tee" | "pin", point: GolfCoordinate): Promise<{ ok: true; marker: HoleMarker } | { ok: false; message: string }>;
    submitHole(hole: HoleShots): void; // keeps it on the phone, queues the send, retries on the next call and when the app returns to the foreground
    markManual(hole: number): void;
  };
  ```
  AsyncStorage keys: `balata-gps-course:<ref>`, `balata-gps-shots:<roundKey>`.

- [ ] **Step 1: Write the failing tests** for the pure helpers: `queueSave` replaces the same hole and keeps order; `mergeHoles` prefers pending, then server, and keeps a phone-only hole; `courseIsStale(null, x)` true, same version false, different version true; a saved course that fails a shape check (not an object, no `holes` array) reads as null.
- [ ] **Step 2: Run** `cd mobile && npx tsx --test src/lib/gpsScoringStore.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement the store and the hook.** Hook behavior: on mount read the saved course; fetch the course once (409 or 404 → `off`; network failure with a saved course → use the saved one; with none → `off`); fetch markers and shots once; `saveMarker` posts, and on `already_set` returns the server's marker as ok; a marker whose saved revision exists is changed with `PUT` and its `expectedRevision`; `submitHole` writes to the phone first, then sends pending saves one at a time, oldest first, stopping at the first failure; a 400 or 403 drops that entry and sets `problem`; anything else keeps it. No timers.
- [ ] **Step 4: Run the test** and `cd mobile && npx tsc --noEmit`. Expected: PASS, no new errors.
- [ ] **Step 5: Commit** `git commit -m "GPS scoring: what the phone keeps, with retry"`.

---

### Task 7: The hole map component

**Files:**
- Create: `mobile/src/components/gps/HoleMap.tsx`, `mobile/src/components/gps/holeMapPaths.ts`
- Test: `mobile/src/components/gps/holeMapPaths.test.ts`

**Interfaces:**
- Consumes: `MapFrame`, `mapFrame`, `holeFramePoints`, `greenFramePoints` (Task 5); `polygonsOf`; `react-native-svg`; `PanResponder`; `expo-location`.
- Produces:
  ```ts
  // holeMapPaths.ts
  export function featurePath(feature: CourseMapFeature, frame: MapFrame): string; // SVG path "M x y L ... Z" per ring, 1 decimal
  export const DRAW_ORDER: MapFeatureKind[]; // course_boundary, out_of_bounds, trees, bushes, fairway, water, penalty_area, bunker, green, tee
  // HoleMap.tsx
  export function HoleMap(props: {
    features: CourseMapFeature[]; tee: GolfCoordinate; pin: GolfCoordinate; zoom: "hole" | "green";
    dots: { key: string; point: GolfCoordinate; label: string }[];            // dropped shots, numbered
    drag: null | { point: GolfCoordinate; label: string };                     // the dot being placed, with its live label ("88 yd")
    marker?: { kind: "tee" | "pin"; point: GolfCoordinate } | null;            // marker being set (draggable instead of a shot)
    showMe: boolean;
    onDrag(point: GolfCoordinate): void; onDrop(point: GolfCoordinate): void; onTapPin(): void;
  }): JSX.Element;
  ```
- Look: green and cream from `mobile/src/theme` (fairway lighter green, green lightest, sand cream, water blue, trees dark green); dots are gold with the shot number; the pin is a small flag; lines between consecutive dots. A magnifier circle (64pt, 2x) sits 72pt above the finger while dragging. The live label sits next to the magnifier. Tap targets at least 44pt. The map has a fixed size (no layout shift when prompts open).

- [ ] **Step 1: Write the failing tests** for `featurePath` (a square polygon gives one closed path; a polygon with a hole gives two rings; a `hole_line` gives an open path with no `Z`) and `DRAW_ORDER` (green after fairway, bunker after fairway).
- [ ] **Step 2: Run** `cd mobile && npx tsx --test src/components/gps/holeMapPaths.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `holeMapPaths.ts` and `HoleMap.tsx`.** Touch anywhere on the map starts a drag at that point (the dot follows the finger, lifted 0pt: the magnifier solves the hidden-finger problem); release calls `onDrop`. A touch that starts and ends within 22pt of the pin without moving more than 8pt calls `onTapPin` instead. Location: ask once with `Location.requestForegroundPermissionsAsync()` only when `showMe`; denied → no dot, never ask again this session; granted → `watchPositionAsync` at `Accuracy.Balanced`, 5 m distance interval, removed on unmount.
- [ ] **Step 4: Run the test** and `cd mobile && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "GPS scoring: hole map"`.

---

### Task 8: The GPS hole screen and the scorecard hookup

**Files:**
- Create: `mobile/src/components/gps/GpsHoleScreen.tsx`, `mobile/src/components/gps/HoleRundown.tsx`, `mobile/src/lib/gpsCard.ts`
- Modify: `mobile/src/components/round/ScoringSheet.tsx` (one optional prop and one button)
- Modify: `mobile/src/app/rounds/[id].tsx` (`SharedRoundScreen` only)
- Test: `mobile/src/lib/gpsCard.test.ts`

**Interfaces:**
- Consumes: `useGpsRound` (Task 6); `HoleMap` (Task 7); `startHole`, `holeStep`, `liveDistance` (Task 5); `holeCardFromShots` (`card.ts`); `markersForHole`, `defaultMarkerSpots`; `MyStats` (`~/lib/useRoundScoring.ts`); `scoring.setStrokes`, `scoring.sendStats`, `changeStats`, `setCopy` in `[id].tsx`.
- Produces:
  ```ts
  // gpsCard.ts
  /** MyStats with hole `h` (0-based) filled from the card. */
  export function statsWithHole(stats: MyStats, h: number, card: HoleCard): MyStats;
  /** True when a typed score for a hole should flip its saved shots to manual. */
  export function becomesManual(saved: HoleShots | undefined, typed: number | null): boolean; // saved, not already manual, ending set, and typed differs from its GPS strokes
  // ScoringSheet.tsx: new optional prop
  gps?: { available(hole: number): boolean; scored(hole: number): boolean; onOpen(hole: number): void };
  // GpsHoleScreen.tsx
  export function GpsHoleScreen(props: {
    visible: boolean; hole: number; par: number; gps: ReturnType<typeof useGpsRound>;
    partnerName?: string; partnerStrokes?: number | null; onPartnerStrokes?(strokes: number | null): void;
    onSubmitHole(hole: HoleShots, card: HoleCard): void; onManualScore(): void; onClose(): void;
  }): JSX.Element;
  ```
- Screen states, in order: **Set tee** (marker on the default spot, drag, `Save` → `Tee Saved`) → **Set pin** (same → `Pin Saved`) → **Shots** (header "Hole 4, Par 4"; live label; buttons `Lost / OB`, `Picked up / Conceded`, `Undo`, `Manual Score`) → prompts (`Putting?`, `Penalty?`, `Holed Out?`, each Yes / No) → **Green** (zoomed, feet) → **Rundown**. A saved tee and pin skip straight to Shots. Changing a saved marker: a `Move tee` / `Move pin` control behind "Are you sure?" (uses the change route). A marker save error shows its message inline and leaves `Manual Score` usable. `Picked up / Conceded` opens the rundown with a number entry for `Your score`.
- Rundown (`HoleRundown.tsx`): rows `Fairway hit` (par 4 and 5 only), `Green hit`, `Putts`, `Your score`, then `<Partner>'s score` when attesting (number entry). The four values start from `holeCardFromShots` and each can be corrected. Buttons `Keep Editing` and `Submit Hole`. `Submit Hole` is disabled while a picked-up hole has no typed score.
- When `state.unsent > 0` the Shots header shows a small line, e.g. `1 unsent` (`2 unsent`); when `state.problem` is set it shows that message instead. Neither blocks play.
- Opens as a full-screen modal over the scorecard (the scorecard stays mounted under it). Close X bottom-right; closing mid-hole keeps the dots on the phone.

- [ ] **Step 1: Write the failing `gpsCard` tests:** `statsWithHole` sets putts, fairway, green and penalties at index `h` and leaves other holes alone, and does not mutate its input; `becomesManual` true for a completed GPS hole when the typed score differs, false when equal, false when already manual, false when there are no saved shots, false while the hole is in progress.
- [ ] **Step 2: Run** `cd mobile && npx tsx --test src/lib/gpsCard.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `gpsCard.ts`, `HoleRundown.tsx`, `GpsHoleScreen.tsx`.**
- [ ] **Step 4: Hook up the scorecard.** In `ScoringSheet.tsx`, when `gps?.available(hole)` render one button on the hole's score entry, labelled `GPS Scoring` (or `Edit Shots` when `gps.scored(hole)`), calling `gps.onOpen(hole)`; nothing else in the sheet changes. In `SharedRoundScreen`: call `useGpsRound(id, setup.course.ref, local)` only when `canScore`; pass `gps` to `ScoringSheet` when `state.status === "ready"` and the hole is in `range`; render `GpsHoleScreen`. `onSubmitHole(hole, card)`: `scoring.setStrokes(state.me, h, card.strokes)`, `changeStats(statsWithHole(myStats, h, card))`, `scoring.sendStats` for that hole when the round tracks stats, `gps.submitHole(hole)`, then open the next hole in `range` that is not yet scored (or close after the last). `onStrokes` for my own key: when `becomesManual(saved, strokes)` call `gps.markManual(h + 1)`. `onManualScore` closes the GPS screen (the card is underneath).
- [ ] **Step 5: Run** `cd mobile && npm test` and `cd mobile && npx tsc --noEmit`. Expected: PASS, no new errors.
- [ ] **Step 6: Commit** `git commit -m "GPS scoring: hole screen, rundown, scorecard hookup"`.

---

### Task 9: Simulator and end-to-end check

**Files:**
- Create: `mobile/src/app/dev/gps-scoring.tsx`
- Modify: `mobile/src/app/dev/blocks.tsx`, `mobile/src/app/_layout.tsx`, `mobile/src/lib/mockScoringServer.ts`
- Test: `mobile/src/lib/mockScoringServer.test.ts` (add cases)

**Interfaces:**
- Consumes: `SimulatorShell`, `SimButton`, `SimRow` (`~/components/dev/SimulatorShell.tsx`); the Play simulator pattern in `mobile/src/app/dev/play-round.tsx`; `shots/fixtures.ts`.
- Produces: a Building blocks → Simulators entry titled `GPS Scoring simulator` that opens the real Play round screen on a sample GPS-ready course (18 holes built by repeating the fixture hole at offsets), with SIM controls: `No tee or pin yet`, `Tee and pin saved`, `On the green`, `Penalty prompt`, `Rundown`, `Picked up`, `No signal` (saves fail and queue), `Course not ready` (button hidden), `Location denied`.
- The mock server answers `GET /api/courses/<ref>/gps-scoring`, the markers routes and the shots routes with the same JSON shapes as the real ones, including 409 for `Course not ready` and a network failure for `No signal`.

- [ ] **Step 1: Write the failing mock-server tests:** shapes route returns the sample course; a marker POST then GET returns it; a shots PUT then GET returns it; `No signal` mode makes the PUT fail with no HTTP code; `Course not ready` answers 409.
- [ ] **Step 2: Run** `cd mobile && npx tsx --test src/lib/mockScoringServer.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the mock answers, the simulator screen, the `blocks.tsx` section (add the title to `simulatorSections`) and the `Stack.Screen name="dev/gps-scoring"` line.
- [ ] **Step 4: Run** `cd mobile && npm test`, `cd mobile && npx tsc --noEmit`, then from the repo root `npm test -- --test-concurrency=2` and `npx tsc --noEmit -p .`. Expected: mobile all PASS; root has only the 16 known failures (golfTripReadApi 6, tripScoringReadApi 2, tripScoringWriteApi 8) and no type errors in files this plan touched. Root also runs `node scripts/check-app-first.mjs`; Expected: passes.
- [ ] **Step 5: Run the simulator** (`cd mobile && npx expo start`, open Building blocks → Simulators → GPS Scoring simulator) and walk one hole: set tee, set pin, three shots, `Putting?` Yes, one missed putt, tap the pin, check the rundown reads Fairway hit, Green hit, Putts 2, Your score 5 on a par 4, `Submit Hole`, and confirm the card shows 5 and 2 putts. Then `No signal` → Submit Hole still moves on and "1 unsent" shows; signal back → it sends. Record what you saw, including anything you could not run.
- [ ] **Step 6: Commit** `git commit -m "GPS scoring: simulator"`.
