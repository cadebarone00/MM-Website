# Tournament Builder Implementation Plan

> **For agentic workers:** executed inline (superpowers:executing-plans) because the renderer, scene and panel tasks share one interface and cannot be reviewed apart. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Place, move, turn, raise/lower and reshape tournament pieces on the real 3D course in the HQ 3D tab, save one layout per course, and switch it on or off.

**Architecture:** The saved layout is a pure data object (`TournamentSetup`) validated in `lib/courseKit/tournamentSetup.ts`, stored as one row per course, served through the existing HQ course API. The 3D renderer gets a small edit API (pick, ground point, live preview, rebuild one piece) so edits never rebuild the whole scene. One React component (`TournamentStudio`) owns the draft and is used by the HQ 3D tab (saves to the API) and by a dev page (saves to the browser) for testing.

**Tech Stack:** Next.js App Router, three.js 0.187, Supabase (service-role RPC), `node:test` via `npx tsx --test`, PGlite for SQL tests, Playwright for the browser check.

**Spec:** `docs/superpowers/specs/2026-12-19-tournament-builder-design.md`

## Global Constraints

- `**Side:** Website`. HQ admin only; no browser access to the table (RLS on, no policies, service-role functions only).
- Pieces: `grandstand`, `hospitality_tent`, `leaderboard`, `tv_tower`, `flags`, `tee_backdrop`. No rope lines.
- `lift` is meters, -4 to 4. At most 200 pieces per course. Name 1 to 60 characters. Theme `maroonMasters` or `balata`.
- Only pieces within 300 m of the selected hole's line are drawn.
- Hand-placed pieces (`placed: true`) skip `isTournamentStructureClear`.
- A stand's skirt always reaches below the lowest ground under it, whatever the lift.
- UI copy: no "·" separators in new UI, Spectral via existing HQ styles, maroon and cream, never "crew".
- Owner's PC is slow: no whole-scene rebuild on a slider move; rebuild only the changed piece, debounced.
- Stale save is refused with "This layout changed. Reload." (409). Missing SQL: "Run supabase/course_tournament_setups.sql to save tournament layouts." (503).

## Review Focus

- Saving from a page that loaded before someone else saved: refused, nothing overwritten.
- A piece payload with junk (NaN position, unknown kind, 500 pieces, huge name): rejected with a 400, never stored.
- SQL file not run: 3D tab and Build still open, Save explains which file to run.
- Changing holes with unsaved edits: edits survive, only what is drawn changes.
- Lift at -4 on a tall slope: no negative-height boxes, no crash.

---

### Task 1: Layout rules

**Files:** Create `lib/courseKit/tournamentSetup.ts`, `lib/courseKit/tournamentSetup.test.ts`. Modify `lib/courseKit/tournament.ts` (Structure gains `id?`, `lift?`, `stand?: Partial<GrandstandSpec>`, `placed?`), `lib/courseKit/grandstands.ts` (`groundFit(heights, lift = 0)`), `lib/courseKit/grandstands.test.ts`.

**Produces:**
- `type PieceKind`, `PIECE_KINDS`, `interface SetupPiece { id: string; kind: PieceKind; position: Position; rotationDeg: number; lift: number; stand?: GrandstandSpec; size?: "small"|"medium"|"large"; lengthM?: number }`
- `interface TournamentSetup { name: string; theme: "maroonMasters"|"balata"; official: boolean; show: boolean; pieces: SetupPiece[]; version: number }`
- `SETUP_LIMITS = { lift: [-4, 4], pieces: 200, name: 60, reachM: 300 }`, `EMPTY_SETUP`
- `class SetupInputError extends Error`
- `parseSetupInput(raw: unknown): Omit<TournamentSetup, "version"> & { expectedVersion: number }` (throws `SetupInputError`)
- `piecesNear(view: CourseView, pieces: SetupPiece[], hole: number): SetupPiece[]`
- `pieceStructure(piece: SetupPiece): Structure`
- `PIECE_CHOICES: { key: string; label: string; make(): Omit<SetupPiece, "id"|"position"|"rotationDeg"|"lift"> }[]` (8 stands from `GRANDSTAND_PRESETS` + 5 others)
- `groundFit(heights, lift)`: `floor = max(0, ...h) + .1 + lift`, `bottom = min(0, ...h) - .5`

- [ ] Tests: parse accepts a good layout and clamps lift/rotation/stand numbers; rejects unknown kind, non-finite position, 201 pieces, empty or 61-character name, duplicate ids; `piecesNear` keeps a piece 100 m from the hole line and drops one 500 m away; `pieceStructure` sets `placed: true`; `groundFit([0, 2, -1], -1)` gives floor 1.1, bottom -1.5.
- [ ] Implement, run `npx tsx --test lib/courseKit/*.test.ts`, commit.

### Task 2: Storage and API

**Files:** Create `supabase/course_tournament_setups.sql`. Modify `lib/platform/golfGps/courseMap/courseMapStore.ts` (+test), `adminApi.ts` (+test).

**Produces:**
- Table `course_tournament_setups (course_id uuid pk → golf_courses, name text, theme text, official boolean, show boolean, pieces jsonb, version integer, updated_by uuid, updated_at timestamptz)`.
- `get_course_tournament_setup(p_course uuid) returns jsonb` (null when none); `save_course_tournament_setup(p_course uuid, p_setup jsonb, p_user uuid) returns jsonb`: raises `course_tournament_stale` unless `p_setup->>'expectedVersion'` equals the stored version (0 when no row).
- Store: `loadTournament(courseId): Promise<TournamentSetup | null>`, `saveTournament(courseId, input, userId): Promise<TournamentSetup>`; error code `stale_setup` (409); `not_set_up` from these two carries the new file's message.
- API: `GET /<id>` → `{ course, tournament, tournamentSetUp }` (`tournament` null and `tournamentSetUp` false when the functions are missing); `PUT /<id>/tournament` → `{ tournament }`.

- [ ] Tests (PGlite): none → null; save then load round-trips; second save with old `expectedVersion` refused; version goes 1, 2. Tests (fakes): GET includes tournament; PUT validates with `parseSetupInput` (junk → 400); non-admin 403.
- [ ] Implement, run both test files, commit.

### Task 3: Renderer edit API

**Files:** Modify `components/courseKit/grandstands.ts` (`placeGrandstand(..., lift = 0)`), `tournamentRenderer.ts`, `renderer.ts`, `CourseScene.tsx`. Add `unproject` to the kit model if missing.

**Produces** on `CourseRenderer`:
```ts
tournamentEdit: {
  /** While on: a click on a piece picks it, a click on bare ground reports the spot, dragging a picked piece moves it. */
  enable(handlers: TournamentEditHandlers | null): void;
  select(id: string | null): void;
  /** Cheap: moves/turns/lifts the existing model without re-levelling. */
  preview(structure: Structure): void;
  /** Adds the piece or rebuilds it properly on the ground. */
  commit(structure: Structure): Promise<void>;
  remove(id: string): void;
}
type TournamentEditHandlers = { onPick(id: string | null): void; onGround(position: Position, facingDeg: number): void; onMove(id: string, position: Position, done: boolean): void };
```
`CourseScene` gains `onRenderer?: (r: CourseRenderer | null) => void`. `createTournament` keeps parts by `structure.id`, applies `lift`, skips the clear check when `placed`. `facingDeg` points the piece at the selected hole's green.

- [ ] Implement; `npx tsc --noEmit -p .` shows only the 5 known errors; commit.

### Task 4: The Build panel

**Files:** Create `components/courseKit/TournamentStudio.tsx`. Modify `components/courseKit/courseKit.module.css` or HQ `coursePage.module.css`, `components/admin/hq/courses/Kit3dTab.tsx`, `CourseWorkspace.tsx` (pass the loaded layout), `app/dev/course-kit/page.tsx` + `CourseKitDemo.tsx` (`?build=1` mounts the studio with browser-only saving).

**Produces:** `TournamentStudio({ view, hole, terrain, initial, canSave, save, sceneProps })` with: Tournament on/off switch, Build toggle, piece list, picked-piece controls (Turn, Up/down, nudge, Copy, Remove, stand sliders), Name, Look, Official course, Show by default, Save, Throw away changes, unsaved-changes note and `beforeunload` warning.

- [ ] Implement; lint and type check clean; commit.

### Task 5: Prove it

- [ ] `npm test` (expect only the known pre-existing failures), `npx tsc --noEmit -p .`, `npx eslint` on touched files.
- [ ] Playwright on `/dev/course-kit?build=1`: place a large bleacher on hole 18, turn, lower, save, reload, piece count and position unchanged; Tournament off → `data-tournament="0"`; no console errors; screenshots.
- [ ] Update `project_specs.md` status, memory, and hand over with the SQL walkthrough.
