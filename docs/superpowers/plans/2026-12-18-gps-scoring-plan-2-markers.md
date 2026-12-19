# GPS Scoring, Plan 2 of 4: Tee and Pin Markers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tee and pin markers can be saved per hole for a trip round or a Play round (first save wins, changes are deliberate), trips can choose pin setters, phones are told quietly when a shared marker changes, other pin setters get a push, and HQ has a per-course "GPS scoring ready" switch.

**Architecture:** One new table written only through `security definer` RPCs (the repo's rule), a small server store, and one API handler with injected dependencies (the `handleCourseAdminApi` pattern) so the logic is unit-tested without faking Supabase. Thin route files call the handler. Trip settings ride in the existing `golf_trip_setup.settings` JSON. No screens for players in this plan; the app map that uses these routes is Plan 3.

**Tech Stack:** TypeScript, Next.js App Router route handlers, Supabase Postgres (PGlite in tests), `node:test` through `tsx`. No new packages.

**Spec:** `docs/superpowers/specs/2026-12-18-gps-scoring-design.md` (sections 4, 5.2, 5.3, 8, 9). Read it before starting. Plan 1 (`lib/platform/golfGps/shots/`) is on main.

**Side:** Server (routes, SQL) + Website (one HQ admin switch). Nothing under `mobile/`.

**Not in this plan (by decision):**
- The "Oops, Hole 2 pin was not right. Tap to fix your shots." push. It goes to players who GPS scored the hole, and trip shot storage does not exist until Plan 4. Plan 4 wires it.
- Enforcing Require GPS scoring at Submit Round (Plan 4). This plan only stores the setting.
- Any app screen (Plan 3).

## Global Constraints

- Follow `docs/architecture/scaling.md` section 3: signals carry no data, are sent by the server after the save succeeds, and a failed signal never fails the save; "already done" lives in the database; every searched table has an index.
- SQL conventions (copy `supabase/golf_trip_round_delays.sql` and `supabase/course_map_features.sql`): header comment with purpose, prerequisites and "Safe to run more than once"; `begin; ... commit;`; `create table if not exists`; `create index if not exists`; `enable row level security` with no policies; `revoke all ... from public, anon, authenticated`; grant to `service_role` only; every write is a `security definer set search_path = public` function taking `p_profile`, raising `42501` (not allowed), `22023` (bad input), `P0002` (not found), ending with revoke + grant execute; finish with `notify pgrst, 'reload schema';` and an Undo block in comments. Additive only. The owner runs the file; code must treat a missing table or function as "not set up", never crash.
- First save wins is enforced by a unique index in the database, not in server memory.
- Coordinates are WGS84 `{ lat, lng }`. Hole numbers are 1 to 18.
- Trip roles: organizer or co-organizer = `golf_trip_runs_rounds(p_profile, p_trip)` in SQL and `viewer.isOrganizer` in TS.
- Trip settings keys go through the whitelists in `validSetup` (`lib/platform/savedTripSetup.ts`); ids inside settings are checked with the same UUID check `draftCaptains` uses.
- Push wording must be in `NOTIFICATION_CATALOG` with `approved` set. Owner-approved wording for this plan: `{Name} set Hole {Hole} pin` and `{Name} set Hole {Hole} tee box`. Never join words with "·".
- Routes authenticate with `getCurrentProfileForRequest(request)` (cookie for the website, bearer for the app). Replies are `NextResponse.json({ ok: true, ... })` or `{ ok: false, error }` with a status.
- Run one test file with `npx tsx --test <path>`. `npm test` has 16 known failures on main in `golfTripReadApi`, `tripScoringReadApi` and `tripScoringWriteApi` tests; do not fix them, and do not add to them.
- Work on a branch in a worktree created from LOCAL `main` HEAD (the shot engine is not on origin yet). Run git as plain, separate commands. Never push.

## Review Focus

1. Two pin setters save the same hole's pin at the same instant: exactly one row exists afterwards, the loser gets "already set" with the winner's name, and no error is thrown.
2. A trip member who is not a pin setter (and not organizer or co-organizer) tries to save a shared marker: refused with 403, nothing saved, no signal, no push.
3. The SQL file has not been run yet: every route answers with a clear "not set up" result (503 with a readable message), never a 500 stack.
4. A marker far from the course (wrong continent, 0/0, NaN, swapped lat/lng): refused with 400.
5. A pin setter is removed from the trip's list mid-round: their next save is refused; markers they already saved stay.

Each has a test in the task that owns the code (Tasks 3, 3, 4, 1 and 4, 3).

---

### Task 1: Marker model and pure helpers

**Files:**
- Create: `lib/platform/golfGps/shots/markers.ts`
- Test: `lib/platform/golfGps/shots/markers.test.ts`

**Interfaces:**
- Consumes: `GolfCoordinate` from `../domain`; `distanceMeters` from `../distance`; `CourseMapFeature` from `../courseMap/features`; `polygonsOf`, `insideFeature` from `./lie`.
- Produces:

```ts
export type MarkerKind = "tee" | "pin";
export type MarkerScope = "trip" | "play";
export const MAX_MARKER_METERS_FROM_COURSE = 5000;
export interface HoleMarker {
  id: string;
  hole: number;
  kind: MarkerKind;
  point: GolfCoordinate;
  /** true = set for everyone in the round (pin setters mode); false = this player's own. */
  shared: boolean;
  setBy: { profileId: string; name: string };
  setAt: string;
  /** Starts at 1; each deliberate change adds 1. */
  revision: number;
}
export interface MarkerInput { hole: number; kind: MarkerKind; point: GolfCoordinate }
/** A marker from untrusted input. null = refuse it. */
export function parseMarkerInput(raw: unknown): MarkerInput | null;
/** Too far from the course to be real. `courseLocation` null = cannot tell, allow it. */
export function markerTooFar(point: GolfCoordinate, courseLocation: GolfCoordinate | null): boolean;
/** The markers a player scores hole `hole` against: their own when they have one, else the shared one. */
export function markersForHole(markers: HoleMarker[], hole: number): { tee: HoleMarker | null; pin: HoleMarker | null };
/** Where the draggable markers start: the middle of the hole's tee box and of its green (null when the shape is missing). */
export function defaultMarkerSpots(features: CourseMapFeature[]): { tee: GolfCoordinate | null; pin: GolfCoordinate | null };
```

`parseMarkerInput` accepts `{ hole, kind, lat, lng }` only when: `hole` is a whole number 1 to 18; `kind` is `"tee"` or `"pin"`; `lat` is a finite number in -90..90 and `lng` in -180..180; and the point is not exactly `0, 0`.

- [ ] **Step 1: Write the failing tests:**

```ts
test("accepts a real marker", () => assert.deepEqual(parseMarkerInput({ hole: 2, kind: "pin", lat: 33.8, lng: -116.4 }), { hole: 2, kind: "pin", point: { lat: 33.8, lng: -116.4 } }));
test("refuses bad markers", () => {
  for (const raw of [null, {}, { hole: 0, kind: "pin", lat: 1, lng: 1 }, { hole: 19, kind: "pin", lat: 1, lng: 1 }, { hole: 2.5, kind: "pin", lat: 1, lng: 1 },
    { hole: 2, kind: "flag", lat: 1, lng: 1 }, { hole: 2, kind: "pin", lat: NaN, lng: 1 }, { hole: 2, kind: "pin", lat: 91, lng: 1 },
    { hole: 2, kind: "pin", lat: 1, lng: 181 }, { hole: 2, kind: "pin", lat: 0, lng: 0 }, { hole: 2, kind: "pin", lat: "33.8", lng: -116.4 }])
    assert.equal(parseMarkerInput(raw), null);
});
test("too far from the course", () => {
  const course = { lat: 33.8, lng: -116.4 };
  assert.equal(markerTooFar({ lat: 33.81, lng: -116.41 }, course), false);
  assert.equal(markerTooFar({ lat: -116.4, lng: 33.8 }, course), true); // lat and lng swapped
  assert.equal(markerTooFar({ lat: 40, lng: -74 }, course), true);
  assert.equal(markerTooFar({ lat: 40, lng: -74 }, null), false);
});
test("a player's own marker beats the shared one, per kind", () => {
  const m = (id: string, hole: number, kind: MarkerKind, shared: boolean): HoleMarker => ({ id, hole, kind, shared, point: { lat: 1, lng: 1 }, setBy: { profileId: "p", name: "Cam" }, setAt: "2027-01-06T16:00:00Z", revision: 1 });
  const got = markersForHole([m("a", 2, "pin", true), m("b", 2, "pin", false), m("c", 2, "tee", true), m("d", 3, "tee", true)], 2);
  assert.equal(got.pin?.id, "b"); assert.equal(got.tee?.id, "c");
  assert.deepEqual(markersForHole([], 2), { tee: null, pin: null });
});
test("default spots are the middle of the tee box and the green", () => {
  // reuse HOLE from ./fixtures: tee square around the origin, green 340..360 north / -10..10 east
  const spots = defaultMarkerSpots(HOLE);
  assert.ok(spots.pin && distanceMeters(spots.pin, at(350, 0)) < 1);
  assert.ok(spots.tee && distanceMeters(spots.tee, at(5, 5)) < 15);
  assert.deepEqual(defaultMarkerSpots([]), { tee: null, pin: null });
});
```

- [ ] **Step 2: Run** `npx tsx --test lib/platform/golfGps/shots/markers.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `markers.ts`.** The middle of a shape is the bounding-box middle of its first outline ring (the same choice `card.ts` made for greens; reuse that helper by exporting it from `card.ts` or moving it to `lie.ts`, do not copy it).
- [ ] **Step 4: Run the test file.** Expected: PASS, 5 tests. Also run the other four files in the folder; expected 49 pass.
- [ ] **Step 5: Commit** `GPS scoring: marker model and helpers`.

---

### Task 2: Trip settings (tees and pins mode, pin setters, require GPS)

**Files:**
- Create: `lib/platform/tripGpsScoring.ts`
- Modify: `lib/platform/savedTripSetup.ts` (the `validSetup` whitelists around lines 27-33 and the id checks near lines 116-118)
- Test: `lib/platform/tripGpsScoring.test.ts`; add cases to the existing `savedTripSetup` test file if one exists (find it with a glob for `savedTripSetup*.test.*`)

**Interfaces:**
- Consumes: `SetupValues` from `./savedTripSetup`.
- Produces:

```ts
export type TeesAndPinsMode = "setters" | "own";
export const MAX_PIN_SETTERS = 8;
export interface TripGpsSettings { teesAndPins: TeesAndPinsMode; pinSetters: string[]; requireGpsScoring: boolean }
/** Reads the three settings out of a trip's saved setup. Missing or bad values fall back to { teesAndPins: "own", pinSetters: [], requireGpsScoring: false }. */
export function tripGpsSettings(values: SetupValues | null | undefined): TripGpsSettings;
/** May this profile save a shared marker? Pin setters mode only: a listed setter, or the organizer / co-organizer. */
export function maySetSharedMarkers(settings: TripGpsSettings, profileId: string, isOrganizer: boolean): boolean;
```

Setting keys in `golf_trip_setup.settings`: `teesAndPins` (`"setters"` or `"own"`), `pinSetters` (array of profile UUIDs, no duplicates, at most `MAX_PIN_SETTERS`), `requireGpsScoring` (boolean). The default mode is `"own"` so a trip is never stuck waiting on a setter nobody picked.

- [ ] **Step 1: Write the failing tests:**

```ts
const A = "11111111-1111-4111-8111-111111111111", B = "22222222-2222-4222-8222-222222222222";
test("defaults", () => assert.deepEqual(tripGpsSettings(null), { teesAndPins: "own", pinSetters: [], requireGpsScoring: false }));
test("reads saved values and drops junk", () => {
  assert.deepEqual(tripGpsSettings({ teesAndPins: "setters", pinSetters: [A, B, A, "not-an-id", 7], requireGpsScoring: true }), { teesAndPins: "setters", pinSetters: [A, B], requireGpsScoring: true });
  assert.equal(tripGpsSettings({ teesAndPins: "everyone" }).teesAndPins, "own");
});
test("who may set shared markers", () => {
  const setters = tripGpsSettings({ teesAndPins: "setters", pinSetters: [A] });
  assert.equal(maySetSharedMarkers(setters, A, false), true);
  assert.equal(maySetSharedMarkers(setters, B, false), false);
  assert.equal(maySetSharedMarkers(setters, B, true), true);   // organizer or co-organizer
  assert.equal(maySetSharedMarkers(tripGpsSettings({ teesAndPins: "own", pinSetters: [A] }), A, true), false); // no shared markers in "own" mode
});
test("validSetup keeps the three keys and refuses bad ones", () => {
  // use validSetup the way its existing tests do; assert: a good value round-trips; pinSetters with a non-UUID, a duplicate, or 9 ids is refused; teesAndPins "everyone" is refused; requireGpsScoring "yes" is refused
});
```

Write the last test's assertions out in full against `validSetup`'s real return shape after reading it; it must assert each of the five named cases.

- [ ] **Step 2: Run** the test file. Expected: FAIL.
- [ ] **Step 3: Implement** `tripGpsScoring.ts` and add the three keys to `validSetup` (enum, id-array check, boolean) following how `draftCaptains` and an existing enum key are handled. Update the `validSetup` doc comment's list of id exceptions.
- [ ] **Step 4: Run** the new tests and the existing `savedTripSetup` tests. Expected: PASS.
- [ ] **Step 5: Commit** `GPS scoring: trip settings for pin setters and required GPS scoring`.

---

### Task 3: Database (markers table and functions)

**Files:**
- Create: `supabase/round_hole_markers.sql`
- Test: `lib/platform/roundHoleMarkersDatabase.test.ts` (PGlite; copy the setup of `lib/platform/golfTripCoOrganizersDatabase.test.ts`: `database()`, `profile()`, `sqlFile()` from `lib/platform/testDatabase.ts`, loading the prerequisite files that test loads plus `golf_trip_setup.sql`, `golf_trip_round_moments.sql` and `shared_rounds.sql`)

**Interfaces:**
- Produces (SQL):

```sql
-- One row per saved marker. owner_profile_id null = shared with the whole round.
round_hole_markers(
  id uuid primary key default gen_random_uuid(),
  golf_trip_round_id uuid null references golf_trip_rounds(id) on delete cascade,
  shared_round_id uuid null references shared_rounds(id) on delete cascade,
  owner_profile_id uuid null,
  hole int not null check (hole between 1 and 18),
  kind text not null check (kind in ('tee','pin')),
  lat double precision not null, lng double precision not null,
  set_by uuid not null, set_at timestamptz not null default now(),
  revision int not null default 1,
  previous jsonb not null default '[]',   -- [{lat,lng,set_by,set_at}], oldest first
  check ((golf_trip_round_id is null) <> (shared_round_id is null))
)
-- unique: (golf_trip_round_id, hole, kind) where owner_profile_id is null
-- unique: (golf_trip_round_id, owner_profile_id, hole, kind) where owner_profile_id is not null
-- unique: (shared_round_id, owner_profile_id, hole, kind)   (Play rounds are always personal: owner required)

set_round_hole_marker(p_profile uuid, p_scope text, p_round uuid, p_hole int, p_kind text, p_lat double precision, p_lng double precision, p_shared boolean) returns jsonb
  -- { "status": "saved" | "already_set", "marker": {...row, "set_by_name": text} }
change_round_hole_marker(p_profile uuid, p_marker uuid, p_expected_revision int, p_lat double precision, p_lng double precision) returns jsonb
  -- { "status": "changed" | "stale", "marker": {...} }
round_hole_markers_for(p_profile uuid, p_scope text, p_round uuid) returns jsonb
  -- array of the round's shared markers plus p_profile's own
```

Rules inside the functions:
- Trip, `p_shared = true`: the trip's `settings->>'teesAndPins'` must be `'setters'`, and `p_profile` must be in `settings->'pinSetters'` or pass `golf_trip_runs_rounds(p_profile, trip)`; else `42501`.
- Trip, `p_shared = false`: `p_profile` must be an accepted member of the trip and the mode must not be `'setters'`; else `42501`.
- Play: `p_shared` must be false and `p_profile` must be the round's host or one of its players (read how `supabase/shared_rounds.sql` models players); else `42501`.
- First save wins: insert with `on conflict do nothing`; when nothing was inserted, return `already_set` with the existing row. No error.
- `change_round_hole_marker`: same permission as setting that marker (a shared marker by any current setter or organizer / co-organizer; a personal one only by its owner). When `revision <> p_expected_revision` return `stale` with the current row. Otherwise append the old spot to `previous`, update lat/lng/set_by/set_at, add 1 to `revision`.
- Unknown round or marker: `P0002`. Bad hole, kind or scope: `22023`.

- [ ] **Step 1: Write the failing tests** (each builds a trip with an organizer O, members A, B, C, one round R, settings `{teesAndPins:'setters', pinSetters:[A,B]}`):

```ts
test("a pin setter saves a shared pin; a second save of the same pin does not replace it", ...)
  // A sets hole 2 pin at (33.80,-116.40) -> status "saved", revision 1
  // B sets hole 2 pin at (33.81,-116.41) -> status "already_set", marker lat 33.80, set_by_name = A's name
  // exactly one row for (R, 2, 'pin')
test("two saves at the same time leave one row", ...)
  // Promise.all of A's and B's set calls -> one "saved", one "already_set", one row
test("a member who is not a setter is refused; the organizer is allowed", ...)
  // C -> rejects with code 42501, zero rows; O sets hole 3 tee -> "saved"
test("a setter removed from the list is refused, their earlier markers stay", ...)
  // A sets hole 4 pin; settings.pinSetters := [B]; A sets hole 5 pin -> 42501; hole 4 pin still there
test("changing a marker needs the current revision", ...)
  // B changes A's hole 2 pin with expected 1 -> "changed", revision 2, previous has the old spot
  // A changes it with expected 1 -> "stale", marker shows revision 2 and B's spot
test("everyone-sets-their-own mode: personal markers only", ...)
  // settings.teesAndPins := 'own'; A (shared=true) -> 42501; A (shared=false) -> "saved"; C (shared=false) -> "saved" as a second row;
  // round_hole_markers_for(A) returns A's, not C's
test("pin setters mode refuses personal markers", ...)   // shared=false in 'setters' mode -> 42501
test("Play rounds: a player's own markers, never shared", ...)
  // host H and player P on a shared round; P sets hole 1 tee -> "saved"; a stranger -> 42501; shared=true -> 42501
test("bad input", ...)   // hole 0 -> 22023; kind 'flag' -> 22023; unknown round -> P0002
test("safe to run twice", ...) // load the file a second time: no error, data kept
```

Write every test body in full, in the style of the file you copied.

- [ ] **Step 2: Run** `npx tsx --test lib/platform/roundHoleMarkersDatabase.test.ts`. Expected: FAIL (file not found).
- [ ] **Step 3: Write `supabase/round_hole_markers.sql`** to the conventions in Global Constraints, with indexes on `(golf_trip_round_id)` and `(shared_round_id)` besides the unique ones.
- [ ] **Step 4: Run the test file.** Expected: PASS, 10 tests.
- [ ] **Step 5: Commit** `GPS scoring: tee and pin markers table and functions`.

---

### Task 4: Server store, API handler, routes and the quiet signal

**Files:**
- Create: `lib/platform/roundMarkersServer.ts` (calls the three RPCs with `createSupabaseServiceRoleClient()`, maps rows to `HoleMarker`, maps errors the way `scoringFailure` in `lib/platform/tripScoringServer.ts` does, and reports a missing table/function as `not_set_up`)
- Create: `lib/platform/roundMarkersApi.ts` (the handler, pure with injected deps)
- Create: `app/api/golf-trips/[tripId]/rounds/[roundId]/markers/route.ts` (GET, POST), `app/api/golf-trips/[tripId]/rounds/[roundId]/markers/[markerId]/route.ts` (PUT)
- Create: `app/api/rounds/shared/[id]/markers/route.ts` (GET, POST), `app/api/rounds/shared/[id]/markers/[markerId]/route.ts` (PUT)
- Modify: `lib/platform/tripLive.ts` (add `"markers"` to `TRIP_SIGNALS` and to `TripChangeSignal`)
- Test: `lib/platform/roundMarkersApi.test.ts`

**Interfaces:**
- Consumes: `HoleMarker`, `MarkerScope`, `parseMarkerInput`, `markerTooFar` (Task 1); the RPCs (Task 3); `notifyTripChanged(tripId, event)` from `lib/platform/tripLiveSignal.ts`; `getCurrentProfileForRequest` from `lib/profile/currentProfile.ts`; `roundCoursePick` (`lib/platform/tripRoundPars.ts`) and `findLibraryCourse` (`lib/platform/golfGps/repository/courseLibrarySearch.ts`) to find the round's course, as `loadRoundCoursePars` in `lib/platform/tripRoundParsServer.ts` does; `PersonalRoundSetup.course.ref` for Play rounds.
- Produces:

```ts
export type MarkerSaveResult =
  | { status: "saved" | "already_set" | "changed" | "stale"; marker: HoleMarker }
  | { status: "forbidden" | "not_found" | "bad_input" | "not_set_up" };
export interface RoundMarkersDeps {
  /** null = signed out. */
  profileId(): Promise<string | null>;
  /** The round's course: whether GPS scoring is on for it, and where it is. null = the round does not exist or the viewer may not see it. */
  course(): Promise<{ gpsScoringReady: boolean; location: GolfCoordinate | null } | null>;
  list(profileId: string): Promise<HoleMarker[] | "not_set_up">;
  set(profileId: string, input: MarkerInput, shared: boolean): Promise<MarkerSaveResult>;
  change(profileId: string, markerId: string, expectedRevision: number, point: GolfCoordinate): Promise<MarkerSaveResult>;
  /** Called after a shared marker is saved or changed. Must never throw. */
  signal(): void;
  /** Called after a shared marker is first saved (Task 5 fills it in; a no-op until then). Must never throw. */
  pushSet(marker: HoleMarker): void;
}
export function handleMarkersGet(deps: RoundMarkersDeps): Promise<{ status: number; body: unknown }>;
export function handleMarkerSet(deps: RoundMarkersDeps, raw: unknown): Promise<{ status: number; body: unknown }>;
export function handleMarkerChange(deps: RoundMarkersDeps, markerId: string, raw: unknown): Promise<{ status: number; body: unknown }>;
```

Request bodies: POST `{ hole, kind, lat, lng, shared }`; PUT `{ lat, lng, expectedRevision }`.

Replies:
| Case | Status | Body |
|---|---|---|
| signed out | 401 | `{ ok: false, error: "Sign in first." }` |
| round not found / not visible | 404 | `{ ok: false, error: "We couldn't find that round." }` |
| course not GPS scoring ready | 409 | `{ ok: false, error: "GPS scoring isn't available on this course yet." }` |
| bad body, or `markerTooFar` | 400 | `{ ok: false, error: "That spot isn't on this course." }` |
| forbidden | 403 | `{ ok: false, error: "Only a pin setter can set this." }` |
| not set up | 503 | `{ ok: false, error: "Tees and pins aren't switched on yet." }` |
| saved / changed | 200 | `{ ok: true, status, marker }` |
| already_set / stale | 200 | `{ ok: true, status, marker }` (the marker is the one that stands; `marker.setBy.name` lets the app say "Cam already set this pin") |
| GET | 200 | `{ ok: true, markers }` |

`signal()` runs only when the result is `saved` or `changed` and `marker.shared` is true. `pushSet` runs only on `saved` with `marker.shared` true. Personal markers send nothing.

- [ ] **Step 1: Write the failing tests** with hand-made `deps` objects that record calls:

```ts
test("signed out is 401 and nothing else is called", ...)
test("a round on a course that is not ready is 409", ...)
test("a bad body is 400 and set() is never called", ...)          // body { hole: 0, ... }
test("a marker on the wrong continent is 400", ...)               // course location 33.8,-116.4; body lat 40, lng -74
test("a shared save signals once and pushes once", ...)           // set -> { status: "saved", marker shared } => signal calls 1, pushSet calls 1, status 200
test("a save that lost the race does not signal or push", ...)    // "already_set" => 0 and 0, body.status "already_set", body.marker.setBy.name "Cam"
test("a personal save does not signal or push", ...)              // saved, shared false => 0 and 0
test("a change signals but does not push 'set'", ...)             // "changed" shared => signal 1, pushSet 0
test("a stale change does not signal", ...)
test("forbidden is 403 with no signal", ...)
test("not set up is 503 on GET, POST and PUT", ...)
test("a throwing signal or push never fails the save", ...)       // deps.signal throws => still 200 "saved"
```

Write each in full.

- [ ] **Step 2: Run** `npx tsx --test lib/platform/roundMarkersApi.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `roundMarkersApi.ts`, then `roundMarkersServer.ts`, then the four route files. Each route builds `deps` and returns `NextResponse.json(body, { status })`. Trip routes: validate `tripId` with `isGolfTripId`, load the trip with `getGolfTripForProfile`, find the round, resolve its course; `signal` = `() => notifyTripChanged(tripId, "markers")` wrapped so it cannot throw. Play routes: load the shared round, resolve `setup.course.ref`; `signal` is a no-op (personal markers only). `course().gpsScoringReady` reads the flag Task 6 adds; until Task 6 lands, read it through a single function `courseGpsScoringReady(courseId): Promise<boolean>` in `roundMarkersServer.ts` that returns `false` when the column is missing.
- [ ] **Step 4: Run** the test file (expected: PASS, 12 tests) and `npx tsx --test lib/platform/tripLive*.test.*` if such tests exist (expected: PASS).
- [ ] **Step 5: Commit** `GPS scoring: markers API, routes and the quiet "markers" signal`.

---

### Task 5: Push to the other pin setters

**Files:**
- Modify: `lib/notifications/catalog.ts` (add kind `markerSet`; copy the shape of `roundDelay` near line 101)
- Modify: `lib/notifications/tripPushes.ts` (add `pushMarkerSet`; copy `pushDraftLive` near line 68)
- Modify: the two trip marker route files from Task 4 (fill in `deps.pushSet`)
- Test: add to the existing tests for `tripPushes` / the catalog (find them with a glob for `tripPushes*.test.*` and `catalog*.test.*`); if `tripPushes` has no test file, create `lib/notifications/tripPushesMarkers.test.ts`

**Interfaces:**
- Consumes: `sendPush({ to, kind, values, link? })` from `lib/notifications/pushServer.ts`; `tripGpsSettings` (Task 2); `HoleMarker` (Task 1).
- Produces:

```ts
/** "{Name} set Hole {Hole} pin" / "... tee box" to the trip's OTHER pin setters. Only when there are 2 or more setters. Never throws. */
export function pushMarkerSet(tripId: string, marker: HoleMarker, pinSetters: string[]): void;
/** Pure, for tests: who gets it. */
export function markerSetRecipients(pinSetters: string[], actorProfileId: string): string[];
```

Catalog entry `markerSet`: words `{Name} set Hole {Hole} {What}` where `{What}` is `pin` or `tee box`; link to the trip (the catalog's `{Trip ID}` link form); `approved` set (owner approved this wording 2026-12-18). Players who are not setters get nothing.

- [ ] **Step 1: Write the failing tests:**

```ts
test("the other setters get it, the one who set it does not", () => assert.deepEqual(markerSetRecipients(["a", "b", "c"], "a"), ["b", "c"]));
test("one setter means no push", () => assert.deepEqual(markerSetRecipients(["a"], "a"), []));
test("an organizer who is not a listed setter sets it: every listed setter gets it", () => assert.deepEqual(markerSetRecipients(["a", "b"], "o"), ["a", "b"]));
test("no setters, no push", () => assert.deepEqual(markerSetRecipients([], "o"), []));
test("the catalog words", () => { /* render markerSet with { Name: "Cam", Hole: 2, What: "pin" } through the catalog's own render helper -> "Cam set Hole 2 pin"; with What "tee box" -> "Cam set Hole 2 tee box"; assert the text contains no "·" */ });
```

Note the third case: with exactly one listed setter and an organizer saving, that one setter is told (the "2 or more" rule is about there being someone else to tell).

- [ ] **Step 2: Run** the tests. Expected: FAIL.
- [ ] **Step 3: Implement.** `pushMarkerSet` wraps `sendPush` in the same background/quiet helper `pushDraftLive` uses.
- [ ] **Step 4: Run** the tests and the catalog's existing tests (some check every kind has required fields). Expected: PASS.
- [ ] **Step 5: Commit** `GPS scoring: tell the other pin setters when a tee or pin is set`.

---

### Task 6: The "GPS scoring ready" switch per course

**Files:**
- Create: `supabase/course_gps_scoring_ready.sql` (adds `gps_scoring_ready boolean not null default false` to `course_map_state`, and `set_course_gps_scoring_ready(p_course_id, p_ready boolean)` modelled on `set_course_map_location`)
- Modify: `lib/platform/golfGps/courseMap/courseView.ts` (readiness check + `gpsScoringReady` on `CourseView`)
- Modify: `lib/platform/golfGps/courseMap/courseMapStore.ts` (state field + `setGpsScoringReady`)
- Modify: `lib/platform/golfGps/courseMap/adminApi.ts` (`PUT /<id>/gps-scoring`, next to `PUT /<id>/location` near line 156)
- Modify: `components/admin/hq/courses/CourseWorkspace.tsx` (a switch in the course header, lines 63-65) and its CSS module if needed
- Modify: `lib/platform/golfGps/coursePreview.ts` (expose `gpsScoringReady` beside `gpsAvailable` in the `/api/courses/<ref>` response)
- Modify: `lib/platform/roundMarkersServer.ts` (`courseGpsScoringReady` reads the real flag)
- Test: `lib/platform/golfGps/courseMap/gpsScoringReady.test.ts`; add cases to `courseMapStore.test.ts` and the admin API's existing test file

**Interfaces:**
- Produces:

```ts
export interface GpsScoringProblem { hole: number; missing: ("tee" | "green" | "hole_line" | "fairway")[] }
export interface GpsScoringReadiness { canTurnOn: boolean; problems: GpsScoringProblem[]; boundaryProblem: string | null }
/** What a course needs before GPS scoring can be switched on. */
export function gpsScoringReadiness(view: Pick<CourseView, "holes">): GpsScoringReadiness;
// CourseView gains: gpsScoringReady: boolean (the saved switch) and gpsScoring: GpsScoringReadiness
```

Rules: every hole needs a tee, a green and a hole line (the automatic hole line counts); every par 4 and par 5 also needs a fairway. Boundary: if the course has any `course_boundary` polygon, every hole's tee and green middle must be inside one of them; otherwise `boundaryProblem` = `"The course boundary doesn't cover every hole. Finish it or remove it."` (a half-drawn boundary would read the rest of the course as out of bounds). `canTurnOn` is true only with no problems and no boundary problem.

Admin API: `PUT /<id>/gps-scoring` with `{ ready: boolean }`. Turning it on when `canTurnOn` is false → 409 `{ ok: false, error: "This course isn't fully drawn yet.", problems, boundaryProblem }`. Turning it off always works. If a later edit makes a ready course incomplete, the saved switch stays on but `CourseView.gpsScoring.canTurnOn` is false and HQ shows a warning; `/api/courses/<ref>` and `courseGpsScoringReady` report ready only when the switch is on AND `canTurnOn` is true.

HQ switch: label `GPS scoring ready`; when it cannot be turned on, it is disabled with the list "Hole 4: fairway" style under it (one line per hole, kinds joined with commas).

- [ ] **Step 1: Write the failing tests** in `gpsScoringReady.test.ts` using small hand-built `HoleView` objects:

```ts
test("a fully drawn course can be turned on", ...)                       // 18 holes, par 3s without fairways allowed
test("a par 4 with no fairway is a problem; a par 3 with no fairway is not", ...) // problems = [{ hole: 4, missing: ["fairway"] }]
test("missing tee and green are listed together", ...)                   // [{ hole: 7, missing: ["tee", "green"] }]
test("no boundary at all is fine", ...)
test("a boundary that covers every hole is fine", ...)
test("a boundary that leaves a hole outside blocks it", ...)             // boundaryProblem is the exact sentence above, canTurnOn false
```
Plus: store test `setGpsScoringReady` round-trips and reports "not set up" when the column is missing; admin API tests for 409 on an incomplete course, 200 on a complete one, 200 turning off, and the admin auth check refusing a non-admin.

- [ ] **Step 2: Run** the new test file. Expected: FAIL.
- [ ] **Step 3: Implement** in this order: SQL file, `gpsScoringReadiness`, store, admin API, `coursePreview`, `courseGpsScoringReady`, then the HQ switch.
- [ ] **Step 4: Run** the new tests plus `courseMapStore.test.ts`, the admin API tests, `coursePreview.test.ts` and `lib/platform/roundMarkersApi.test.ts`. Expected: PASS. Then `npm test`: expected the same 16 known failures and no new ones. Then `npx tsc --noEmit -p .` in the background (it takes about 4 minutes): expected no new errors in files this plan touched.
- [ ] **Step 5: Check the HQ switch in a browser:** `npm run dev`, open `/admin/hq/courses`, open a course, confirm the switch shows, is disabled with the problem list on an incomplete course, and saves on a complete one. If the dev server or admin login is not available to you, say so in the report instead of claiming it works.
- [ ] **Step 6: Commit** `GPS scoring: per-course "GPS scoring ready" switch in HQ`.

---

## After this plan (owner steps)

1. Run `supabase/round_hole_markers.sql` and `supabase/course_gps_scoring_ready.sql` in Supabase (SQL Editor). Until then the routes answer "Tees and pins aren't switched on yet." and nothing breaks.
2. Deploy the website before any app build that uses these routes.
3. In HQ → Courses, turn on "GPS scoring ready" for each Maroon Masters course once it is fully drawn.
