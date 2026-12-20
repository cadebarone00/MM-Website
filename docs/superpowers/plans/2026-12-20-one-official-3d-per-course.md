# One Official 3D Model Per Course Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The HQ 3D tab shows Cam's whole-course 3D for a course that has it (Pete Dye Challenge) and the course kit otherwise, with the Tournament Builder (now with per-hole grandstand views), the putt test and a "Show drawn shapes" check working on it.

**Architecture:** A shared helper reads `public/course-3d/courses.json` to pick a course's one official model. Cam's `startScenery` gains one additive `stage` option (saved photo, queued pictures, draw-on-demand, no GPS extras, a tools handle). The course kit's piece-editing and putt interaction is lifted out of `renderer.ts` into `stageTools.ts` and driven through a small `StageWorld`, so the same code runs on the kit and on Cam's scene. `TournamentStudio` renders whichever stage the course's model calls for.

**Tech Stack:** Next.js (website, port 3001), TypeScript, three.js 0.187, `tsx --test` (node:test), sharp (build script), playwright (browser checks).

**Spec:** `docs/superpowers/specs/2026-12-20-one-official-3d-per-course-design.md` (read it first; this plan argues from it).

## Global Constraints

- **Side:** Website (HQ admin) + Server. No change under `mobile/`.
- Never two 3D models reachable for one course in HQ. A top-tier course never falls back to the course kit, not even when files fail to load.
- Recognition code (`lib/platform/golfGps/shots/`, lie reading) is not touched.
- Everything added to `components/dev/scenery/scene.ts` is additive and off unless the new `stage` argument is passed. Calls without it must behave exactly as before.
- Do **not** rebuild, edit or commit `public/course-3d/viewer.js`, `score.js`, `viewer.html`, `score.html`, or any `public/course-3d/pete-dye/<n>.json|jpg`. `git status public/course-3d` must show only new files from Task 3.
- Do not move or rename anything under `components/dev/scenery/`, `lib/dev/sceneryDye*.json` or `public/dev/gemini/`.
- No course name or folder in HQ code: the folder always comes from `courses.json`.
- Owner copy rules: never the "·" separator, never the word "crew", Spectral where HQ already uses it; reuse the existing HQ toolbar classes (`c.toolbar`, `c.toolButton`, `c.hint`, `c.note`).
- Exact strings from the spec: "The enhanced 3D for this course could not be loaded", "This course uses the enhanced 3D, the same one players see in the app. It is rebuilt by hand, not by this page.", "This piece is outside the course boundary".
- The scene's axes: three.js `x` = east, `z` = minus north, `y` = up. Cam's own helpers take `(x, north)`; the course kit takes `(x, z)`. Both kits use z = minus north, so a saved `rotationDeg` means the same on either.
- Enhanced pictures lie 0.2 m above Cam's ground mesh. On Cam's scene, pieces, cups and the ball stand on `groundAt + 0.2`.
- Work on a branch from current `main` in a worktree (`superpowers:using-git-worktrees`). Other sessions have uncommitted files in the main checkout: commit only this plan's files. Merge `origin/main` before the last task (Cam is changing `scene.ts`).
- Checks before any task is called done: `npx tsx --test <the task's test files>` and `npx tsc --noEmit` (whole project, clean).
- The owner's desktop is Intel UHD. No per-frame work when nothing moves.

## Review Focus

1. **The list cannot be read** (offline, 404, malformed JSON, a folder with odd characters): HQ must show the "could not be loaded" message with Try Again, never the course kit for a course that might be top-tier. Pinned in Task 2 (`officialModel` on bad lists) and Task 10 (tab state).
2. **Old or bad saved layouts:** a layout saved before views existed, views on a tent, hole 0 or 99, the same hole twice, `lookAt: "pond"`. Old ones load; bad ones are refused with a message that can be shown. Pinned in Task 3.
3. **Pointer off the edge of the 3D ground** while placing or dragging (ray misses the ground): nothing is placed, the dragged piece stays at its last good spot, no crash. Pinned in Task 6 (`groundSpot` returning null) and checked by hand in Task 9.
4. **A hole with no hole line or green drawn in HQ:** no suggested view, no facing change, putt test ignores the click, Show drawn shapes skips it. Pinned in Task 3 (`viewTargets`, `suggestView`), Task 7 (`sceneryFacing`) and Task 8.
5. **Slow or missing pictures, and leaving mid-load:** the course is usable before any enhanced picture arrives; a 404 picture is skipped; after `dispose()` no late texture is attached. Pinned in Task 4 (`pictureQueue`), Task 5 (the rule) and Task 9 (leaving mid-load in the browser).

---

## File map

| File | Responsibility |
|---|---|
| `lib/courseKit/officialModel.ts` (new) | Which 3D a course has; reads the list. |
| `lib/courseKit/tournamentSetup.ts` (modify) | Views on grandstands: type, checks, suggestions, boundary test. |
| `lib/platform/golfGps/courseMap/adminApi.ts` (modify, 1 line) | Pass the course's hole count to the layout check. |
| `components/dev/scenery/wholeCourse.ts` (new) | Whole-course file shape + picture ordering math. Pure. |
| `scripts/scenery/courseWhole.ts` (new) | Writes `public/course-3d/pete-dye/course.json`, `base.jpg`, `small/*.jpg`. |
| `components/dev/scenery/scene.ts` (modify, additive) | The `stage` option and tools handle. |
| `components/courseKit/stageTools.ts` (new) | Piece picking/dragging/ring + putt test, on any `StageWorld`. |
| `components/courseKit/renderer.ts` (modify) | Uses `stageTools`; behavior unchanged. |
| `components/courseKit/sceneryStage.ts` (new) | A `CourseStage` built on Cam's scene. |
| `components/courseKit/SceneryStage.tsx` (new) | React wrapper: loading, error, Try Again. |
| `components/courseKit/drawnShapes.ts` (new) | HQ shape outlines draped on the ground + legend data. |
| `components/courseKit/TournamentStudio.tsx` (modify) | Takes a model; Watches section; boundary warning. |
| `components/admin/hq/courses/Kit3dTab.tsx` (modify) | Picks the stage; toolbar for a top-tier course. |
| `components/courseKit/CourseKitDemo.tsx`, `app/dev/course-kit/page.tsx` (modify) | Dev page follows the list; `?model=kit` override. |
| `scripts/scenery/measure.browser.mjs` (new) | Loading numbers for section 7. |

---

### Task 1: Baseline loading numbers

**Files:**
- Create: `scripts/scenery/measure.browser.mjs`
- Create: `docs/superpowers/plans/2026-12-20-one-official-3d-numbers.md`

**Interfaces:**
- Produces: `node scripts/scenery/measure.browser.mjs <url> [--headed]` prints one JSON line `{ url, downloadMB, readySeconds, fpsTurning, heapMB, drawsIdle3s }`. Later tasks rerun it on the new stage.

- [ ] **Step 1: Write the script.** Playwright chromium, viewport 1280x900, like `components/courseKit/tournament.browser.mjs`. `--headed` launches with `headless:false` (real graphics chip; headless uses software drawing and is not comparable). "Ready" = the first moment a `canvas` exists and no network request has been in flight for 1.5 s, or `[data-ready="true"]` on the canvas's parent if present. `downloadMB` = sum of `transferSize` over `performance.getEntriesByType("resource")` plus the navigation entry. `fpsTurning` = frames counted with `requestAnimationFrame` during a 4 s mouse drag across the canvas. `heapMB` = `performance.memory.usedJSHeapSize` (null if absent). `drawsIdle3s` = change in `Number(host.dataset.draws)` over 3 s with no input, or null when the page has no such counter.
- [ ] **Step 2: Run the baseline.** With `npm run dev` running: `node scripts/scenery/measure.browser.mjs "http://localhost:3001/dev/scenery?course=dye&hole=18" --headed`. Expected: one JSON line, `drawsIdle3s: null`.
- [ ] **Step 3: Record it.** Write the JSON, the date and the machine's graphics chip (from `chrome://gpu` or the WebGL renderer string) under a "Before" heading in the numbers file. Ask the owner to run the same command on their desktop and paste the line; record it as "Before, owner's desktop". Do not block on the owner's reply.
- [ ] **Step 4: Commit** `scripts/scenery/measure.browser.mjs` and the numbers file: `git commit -m "3D loading: measuring script and baseline numbers"`.

---

### Task 2: Which model is official

**Files:**
- Create: `lib/courseKit/officialModel.ts`
- Test: `lib/courseKit/officialModel.test.ts`

**Interfaces:**
- Produces:
  - `type OfficialModel = { kind: "scenery"; folder: string } | { kind: "kit" }`
  - `officialModel(list: unknown, courseId: string): OfficialModel | null` — `null` means the list is not usable (not an object), which callers treat as "could not be loaded".
  - `COURSE_3D_LIST = "/course-3d/courses.json"`
  - `loadOfficialModel(courseId: string, fetcher?: typeof fetch): Promise<OfficialModel | null>` — fetches the list with `cache: "no-store"`; any network error, non-200 or bad JSON gives `null`.

- [ ] **Step 1: Write the failing tests**

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadOfficialModel, officialModel } from "./officialModel";

const DYE = "8d216375-78d5-4c7a-aaa2-a70a947c7834";
test("the real list makes Pete Dye a scenery course and anything else a kit course", () => {
  const list = JSON.parse(readFileSync("public/course-3d/courses.json", "utf8"));
  assert.deepEqual(officialModel(list, DYE), { kind: "scenery", folder: "pete-dye" });
  assert.deepEqual(officialModel(list, "00000000-0000-0000-0000-000000000000"), { kind: "kit" });
  assert.deepEqual(officialModel(list, `maroon:${DYE}`), { kind: "scenery", folder: "pete-dye" });
});
test("an unusable list is null, never kit", () => {
  for (const bad of [null, undefined, "x", 3, []]) assert.equal(officialModel(bad, DYE), null);
});
test("a folder with odd characters is not trusted: the list is unusable for that course", () => {
  assert.equal(officialModel({ [DYE]: "../secret" }, DYE), null);
  assert.equal(officialModel({ [DYE]: 7 }, DYE), null);
  assert.deepEqual(officialModel({ toString: "x" }, "toString"), { kind: "scenery", folder: "x" }); // own keys only
  assert.deepEqual(officialModel({}, "toString"), { kind: "kit" });
});
test("loading: a failed fetch, a 404 and bad JSON are all null", async () => {
  const reply = (ok: boolean, body: string) => (async () => ({ ok, json: async () => JSON.parse(body) })) as unknown as typeof fetch;
  assert.equal(await loadOfficialModel(DYE, (async () => { throw new Error("offline"); }) as unknown as typeof fetch), null);
  assert.equal(await loadOfficialModel(DYE, reply(false, "{}")), null);
  assert.equal(await loadOfficialModel(DYE, reply(true, "not json")), null);
  assert.deepEqual(await loadOfficialModel(DYE, reply(true, `{"${DYE}":"pete-dye"}`)), { kind: "scenery", folder: "pete-dye" });
});
```

- [ ] **Step 2: Run** `npx tsx --test lib/courseKit/officialModel.test.ts`. Expected: FAIL, cannot find module.
- [ ] **Step 3: Implement** the four exports. Folder rule: `/^[a-z0-9-]+$/` (same as `mobile/src/lib/course3d.ts`); strip a leading `maroon:` from the id; use `Object.hasOwn`. No `window` or Next imports (the app may share it later).
- [ ] **Step 4: Run** the test. Expected: PASS (4 tests). Run `npx tsc --noEmit`. Expected: clean.
- [ ] **Step 5: Commit** `git commit -m "Official 3D: one helper says which model a course has"`.

---

### Task 3: Grandstand views in the saved layout

**Files:**
- Modify: `lib/courseKit/tournamentSetup.ts`
- Modify: `lib/platform/golfGps/courseMap/adminApi.ts:139`
- Test: `lib/courseKit/tournamentSetup.test.ts` (add to it)

**Interfaces:**
- Produces:
  - `const LOOK_ATS = ["tee", "fairway", "green"] as const; type LookAt = typeof LOOK_ATS[number]`
  - `interface StandView { hole: number; lookAt: LookAt }`
  - `SetupPiece.views?: StandView[]` (grandstands only; kept sorted by hole; absent when empty)
  - `parseSetupInput(raw: unknown, holeCount?: number): SetupInput` — `holeCount` undefined = holes 1 to 36 allowed.
  - `interface HoleEnds { hole: number; tee: Position; green: Position }`
  - `viewTargets(view: CourseView): HoleEnds[]` — per hole with a `hole_line` LineString of 2+ points: its first and last point.
  - `suggestView(ends: HoleEnds[], position: Position): { view: StandView; target: Position } | null` — the nearest tee or green of any hole; `lookAt` is `"tee"` or `"green"`, never `"fairway"`.
  - `outsideBoundary(view: CourseView, position: Position): boolean` — true only when the course has at least one `course_boundary` polygon and the position is inside none of them (use `polygonsOf` / `insideFeature` from `lib/platform/golfGps/shots/lie`, as `courseView.ts` does).
  - `pieceStructure` is unchanged (views are not drawn).

- [ ] **Step 1: Write the failing tests** (append; `piece`, `layout`, `refused` already exist in the file)

```ts
test("views: a grandstand keeps tidy views, sorted by hole", () => {
  const parsed = parseSetupInput(layout({ pieces: [piece({ views: [{ hole: 3, lookAt: "tee" }, { hole: 2, lookAt: "green" }] })] }), 18);
  assert.deepEqual(parsed.pieces[0].views, [{ hole: 2, lookAt: "green" }, { hole: 3, lookAt: "tee" }]);
});
test("views: a layout saved before views existed still loads, and an empty list is dropped", () => {
  assert.equal(parseSetupInput(layout()).pieces[0].views, undefined);
  assert.equal(parseSetupInput(layout({ pieces: [piece({ views: [] })] })).pieces[0].views, undefined);
});
test("views: bad ones are refused", () => {
  const withViews = (views: unknown) => layout({ pieces: [piece({ views })] });
  refused(withViews("x"));
  refused(withViews([{ hole: 0, lookAt: "tee" }]));
  refused(withViews([{ hole: 2.5, lookAt: "tee" }]));
  refused(withViews([{ hole: 2, lookAt: "pond" }]));
  refused(withViews([{ hole: 2, lookAt: "tee" }, { hole: 2, lookAt: "green" }]));
  assert.throws(() => parseSetupInput(withViews([{ hole: 19, lookAt: "tee" }]), 18), SetupInputError);
  assert.doesNotThrow(() => parseSetupInput(withViews([{ hole: 19, lookAt: "tee" }])));   // no count given: up to 36
  refused(withViews([{ hole: 37, lookAt: "tee" }]));
});
test("views: only grandstands carry them", () => {
  const tent = { id: "piece-0002", kind: "hospitality_tent", position: [-116.4, 33.8], rotationDeg: 0, lift: 0, views: [{ hole: 2, lookAt: "green" }] };
  assert.equal(parseSetupInput(layout({ pieces: [tent] })).pieces[0].views, undefined);
});
test("suggestView picks the nearest tee or green, and nothing when no hole has a line", () => {
  const ends = [{ hole: 2, tee: [-116.40, 33.80] as [number, number], green: [-116.40, 33.803] as [number, number] },
                { hole: 3, tee: [-116.4003, 33.8032] as [number, number], green: [-116.40, 33.806] as [number, number] }];
  assert.deepEqual(suggestView(ends, [-116.4001, 33.8030])?.view, { hole: 2, lookAt: "green" });
  assert.deepEqual(suggestView(ends, [-116.4003, 33.8033])?.view, { hole: 3, lookAt: "tee" });
  assert.equal(suggestView([], [-116.4, 33.8]), null);
});
```

Also add one test each for `viewTargets` (a hole with no `hole_line`, or a one-point line, is left out) and `outsideBoundary` (no boundary = false; inside = false; outside = true), built from the file's existing `CourseView` fixture helpers.

- [ ] **Step 2: Run** `npx tsx --test lib/courseKit/tournamentSetup.test.ts`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** Messages (shown as is): "A grandstand's views aren't valid.", "A grandstand watches hole N twice.", "Hole N isn't on this course." In `adminApi.ts` change the call to `parseSetupInput(await readBody(request), found.holeCount)` (use the `course()` result as the `features` branch below it does).
- [ ] **Step 4: Run** the test file and `npx tsx --test lib/platform/golfGps/courseMap/adminApi.test.ts`. Expected: PASS. `npx tsc --noEmit` clean.
- [ ] **Step 5: Commit** `git commit -m "Tournament layout: grandstands can watch holes (tee, fairway or green)"`.

---

### Task 4: Whole-course files with small pictures and a saved base photo

**Files:**
- Create: `components/dev/scenery/wholeCourse.ts`
- Test: `components/dev/scenery/wholeCourse.test.ts`
- Create: `scripts/scenery/courseWhole.ts`
- Create (by running it): `public/course-3d/pete-dye/course.json`, `public/course-3d/pete-dye/base.jpg`, `public/course-3d/pete-dye/small/*.jpg`

**Interfaces:**
- Produces:
  - `type PictureFiles = { small: string; full: string }` (site paths, e.g. `"/course-3d/pete-dye/small/square-1.jpg"` and `"/dev/gemini/pete-dye-square-1.jpg"`)
  - `type WholeCourseFile = { scenery: SceneryData; shapes: TracedShapes; photo: string; pictures: Record<string, PictureFiles> }` — picture keys are `"hole-<n>"` and `"square-<n>"`.
  - `wholeCoursePath(folder: string): string` = `/course-3d/<folder>/course.json`
  - `type Box = { cx: number; cy: number; side: number }`
  - `pictureQueue<T extends { key: string; box: Box }>(pictures: T[], at: [number, number]): T[]` — nearest box middle first; ties by key.
  - `boxesTouch(a: Box, b: Box): boolean`

- [ ] **Step 1: Write the failing tests**

```ts
test("pictures load nearest-first from where the camera looks", () => {
  const p = (key: string, cx: number, cy: number) => ({ key, box: { cx, cy, side: 400 } });
  const order = pictureQueue([p("square-3", 800, 0), p("square-1", 0, 0), p("square-2", 400, 0)], [390, 10]).map((x) => x.key);
  assert.deepEqual(order, ["square-2", "square-1", "square-3"]);
  assert.deepEqual(pictureQueue([], [0, 0]), []);
});
test("boxesTouch: overlapping and edge-sharing squares touch, far ones do not", () => {
  assert.equal(boxesTouch({ cx: 0, cy: 0, side: 400 }, { cx: 390, cy: 0, side: 400 }), true);
  assert.equal(boxesTouch({ cx: 0, cy: 0, side: 400 }, { cx: 401, cy: 0, side: 400 }), false);
});
test("the built Pete Dye file names only pictures that exist on disk", () => {
  const file = JSON.parse(readFileSync("public/course-3d/pete-dye/course.json", "utf8")) as WholeCourseFile;
  assert.equal(Object.keys(file.pictures).length, 17);
  for (const p of [file.photo, ...Object.values(file.pictures).flatMap((x) => [x.small, x.full])]) assert.ok(existsSync(`public${p}`), p);
  assert.equal(file.scenery.terrain.heights.length, file.scenery.terrain.columns * file.scenery.terrain.rows);
});
```

- [ ] **Step 2: Run** `npx tsx --test components/dev/scenery/wholeCourse.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `wholeCourse.ts`** (pure; types imported from `./scene` with `import type`).
- [ ] **Step 4: Write `scripts/scenery/courseWhole.ts`.** `npx tsx scripts/scenery/courseWhole.ts` reads `lib/dev/sceneryDye.json` and `lib/dev/sceneryDyeShapes.json`; for every `public/dev/gemini/pete-dye-(hole|square)-<n>.jpg` writes a 512 px wide copy (sharp, JPEG quality 78) to `public/course-3d/pete-dye/small/<hole|square>-<n>.jpg`; fetches the base aerial photo once from USGS for `scenery.mercatorBox` at 4096 px wide (reuse the retrying `usgs()` approach in `scripts/scenery/courseHoles.ts`; apply the same touch-up the scene applies in the browser: blur 0.7 px, saturation 1.12, contrast 1.06 via sharp `blur(0.7).modulate({ saturation: 1.12 }).linear(1.06, -(128 * 0.06))`), saves it as `base.jpg` quality 82; writes `course.json`. Header comment in the style of `courseHoles.ts`, saying it never touches the one-hole files.
- [ ] **Step 5: Run the script, then the tests.** Expected: PASS. `git status --short public/course-3d` shows only `?? public/course-3d/pete-dye/course.json`, `base.jpg`, `small/`.
- [ ] **Step 6: Commit** `git commit -m "3D course: whole-course file, saved base photo and small pictures for desktop"`.

---

### Task 5: The `stage` option on Cam's scene

**Files:**
- Modify: `components/dev/scenery/scene.ts` (additive)

**Interfaces:**
- Consumes: `PictureFiles`, `pictureQueue`, `boxesTouch` from `./wholeCourse` (Task 4).
- Produces: a fifth argument and a new field on the returned object.

```ts
export type StageOptions = {
  /** Saved base photo (site path). The USGS fetch is skipped. */
  photo: string;
  /** Enhanced pictures by key ("hole-4", "square-1"). Only these are requested. */
  pictures: Record<string, PictureFiles>;
  /** The base photo is on the ground: the course can be looked at. */
  ready: () => void;
  /** The base photo failed or the graphics context was lost. */
  failed: () => void;
};
export type StageTools = {
  scene: T.Scene; camera: T.PerspectiveCamera; controls: OrbitControls; canvas: HTMLCanvasElement; ground: T.Mesh;
  /** lng-lat to scene meters (x east, north) and back. */
  local(lngLat: number[]): [number, number];
  lngLat(at: [number, number]): [number, number];
  /** Height of the bare ground mesh at (x, north). */
  groundAt(x: number, north: number): number;
  /** Draw again on the next frame. */
  redraw(): void;
  /** Shadows changed (a piece was added, moved or removed). Also redraws. */
  shadows(): void;
  /** Called every frame before drawing; return true to ask for a draw. Returns a function that removes it. */
  onFrame(run: (now: number) => boolean): () => void;
  /** Fly back up to the whole course. */
  overview(): void;
  /** How many frames have been drawn (for "idle draws nothing"). */
  draws(): number;
};
export function startScenery(host, data, shapes?, phone?, stage?: StageOptions): { ...as today; tools: StageTools | null }
```

Behavior with `stage` (and only then; `phone` must be undefined with it):
- Renderer is created with `stencil: true` (the cup in Task 7 needs it).
- Base photo: `TextureLoader().load(stage.photo, ready, undefined, failed)`; no USGS requests. `webglcontextlost` on the canvas calls `stage.failed`.
- Enhanced pictures: only keys in `stage.pictures`. All small versions load first, in `pictureQueue` order from `controls.target`, three at a time. `selectHole(n)` then swaps in the full versions for pictures whose box touches `holeBox(n)` and swaps the previously picked hole's back to small, disposing the full textures. A picture that fails to load is skipped. Nothing is attached after `dispose()`.
- Draw on demand: the frame loop draws only when dirty (`controls` change, a fly, a texture arriving, `redraw()`, `shadows()`, an `onFrame` callback returning true). Shadows: `renderer.shadowMap.autoUpdate = false`, updated on `shadows()` and on first ready.
- No GPS extras: the blue dot, gold target, white flag ball and shot line are never shown; `onUp` drops no target and calls no tap listener. `selectHole` still flies and turns the haze on.
- `overview()` flies to the scene's starting camera position and target and clears the haze.
- `host.dataset.draws` is kept equal to `draws()`, and `host.dataset.ready = "true"` is set when ready fires.

- [ ] **Step 1: Make the change.** Keep every edit behind `if (stage)`; mark each with the comment `// Stage (HQ whole course, owner 2026-12-20)`, as the top-down option's edits are marked.
- [ ] **Step 2: Prove the old callers are untouched.** `git diff --stat public/course-3d` is empty. `npx tsx --test components/dev/scenery/*.test.ts` PASS. `npx tsc --noEmit` clean. In a browser, `/dev/scenery?course=dye&hole=7` looks and behaves as before (blue dot, white line, gold target on a click).
- [ ] **Step 3: Commit** `git commit -m "3D course: stage option on the scene (saved photo, queued pictures, draws on demand, tools)"`. (Its browser check with real pictures comes in Task 9, where a page uses it.)

---

### Task 6: Lift piece editing and the putt test out of the kit renderer

**Files:**
- Create: `components/courseKit/stageTools.ts`
- Modify: `components/courseKit/renderer.ts:52-69,141-261`

**Interfaces:**
- Produces:

```ts
export type XZ = { x: number; z: number };
export type StageWorld = {
  host: HTMLElement; canvas: HTMLCanvasElement; scene: T.Scene; camera: T.PerspectiveCamera; controls: OrbitControls;
  view: CourseView;
  project(p: Position): XZ; unproject(p: XZ): Position;
  /** Where pieces stand. Read each time: the kit swaps its ground per hole. */
  heightAt(x: number, z: number): number;
  /** Top of the putting surface. */
  greenSurface(x: number, z: number): number;
  /** Exact spot the ray meets the ground, or null when it misses it. */
  groundSpot(ray: T.Raycaster): XZ | null;
  /** Which way a piece dropped at `at` turns (degrees, 0 = north, clockwise). */
  facingDeg(at: XZ): number;
  pinSpots: XZ[];
  pins: { pull(index: number): void };
  /** Move the view (the world animates it its own way). */
  flyTo(position: T.Vector3, target: T.Vector3): void;
  /** True while the world's own camera move is running. */
  flying(): boolean;
  /** Something in the scene changed: update shadows and draw. */
  changed(): void;
  reducedMotion: boolean;
};
export type CourseStage = Pick<CourseRenderer, "setHole" | "setTournament" | "tournamentEdit" | "setPuttTest" | "replayPutt" | "dispose">;
export function createStageTools(world: StageWorld): {
  tournamentEdit: TournamentEdit;
  setTournament(options?: TournamentOptions): Promise<void>;
  setPuttTest(on: boolean): void;
  replayPutt(): void;
  /** Per frame. True when something is moving and a draw is needed. */
  tick(now: number): boolean;
  /** The ground under the pieces changed (kit: another hole). Re-places the ring and ends a putt. */
  reground(): void;
  /** The user grabbed the view: stop following the ball. */
  released(): void;
  dispose(): void;
};
```

`TournamentEdit`, `TournamentEditHandlers` and `CourseRenderer` stay exported from `renderer.ts` with the same shapes. The moved code is the tournament load/commit/preview/remove, the gold ring, `aim`, `groundUnder`, `pieceUnder`, drag, click-to-pick, click-to-place, the putt click, `startPutt`, `settleBehind`, `endPutt`, `puttCamera`, the four pointer listeners and the `host.dataset.tournament` / `.picked` bookkeeping. `groundUnder` (the level-plane loop) stays as the drag's cheap path; a click on bare ground uses `world.groundSpot(ray) ?? groundUnder(0)` exactly as line 214 does today.

Review Focus 3: when `groundSpot` and the level-plane loop both give null, a click places nothing and a drag leaves the piece where it last was.

- [ ] **Step 1: Capture the "before".** With `npm run dev` running: `node components/courseKit/tournament.browser.mjs`. Keep its `out/` report and screenshots as the reference. (The dev page still shows the course kit at this point; Task 9 is what makes it follow the list.)
- [ ] **Step 2: Move the code** into `createStageTools`, and have `createCourseRenderer` build a `StageWorld` from its `model`, `ground.group`, `heightAt`, `greenSurface`, `pinSpots`, `pins`, `holeFrame` and `transition`, then call the tools from its `tick`, `groundTo`, `controls` "start" listener and `dispose`. No behavior change.
- [ ] **Step 3: Verify nothing changed.** `node components/courseKit/tournament.browser.mjs` passes with the same piece counts as Step 1. By hand on `http://localhost:3001/dev/course-kit?build=1`: add a bleacher, drag it, turn it, raise it, copy, remove, Save, reload (still there); Putt test on, click a green, the ball drops, Again replays. `npx tsx --test lib/courseKit/*.test.ts` PASS, `npx tsc --noEmit` clean.
- [ ] **Step 4: Commit** `git commit -m "Course kit: piece editing and putt test moved to stageTools (same behavior)"`.

---

### Task 7: A stage on Cam's scene

**Files:**
- Create: `components/courseKit/sceneryStage.ts`
- Create: `components/courseKit/SceneryStage.tsx`
- Test: `components/courseKit/sceneryStage.test.ts` (the pure helpers only)

**Interfaces:**
- Consumes: `startScenery(..., stage)` and `StageTools` (Task 5); `createStageTools`, `StageWorld`, `CourseStage` (Task 6); `WholeCourseFile`, `wholeCoursePath` (Task 4); `viewTargets`, `suggestView` (Task 3); `createPins` (`components/courseKit/pins.ts`), `pinSpot` (`lib/courseKit/pins.ts`), `courseLook` (as `renderer.ts` uses it).
- Produces:
  - `const SURFACE_LIFT = 0.2` (pictures above the ground mesh) and `const GREEN_LIFT = 0.23`
  - `sceneryPinSpots(view: CourseView, project: (p: Position) => XZ): XZ[]` — one per `green` polygon, each feature id once.
  - `sceneryFacing(ends: HoleEnds[], lngLat: Position): number | null` — degrees toward `suggestView`'s target; null when there is none.
  - `createSceneryStage(host: HTMLElement, file: WholeCourseFile, view: CourseView, onReady: () => void, onFailed: () => void): CourseStage & { overview(): void; tools: StageTools }`
  - `<SceneryStage folder view hole tournament puttTest puttReplay onStage onTools />` — same role as `CourseScene`: fetches `wholeCoursePath(folder)`, builds the stage, hands it up through `onStage(stage | null)`, and `onTools(tools | null)` for Task 8.

Behavior:
- `project(p)` = `{ x, z: -north }` from `tools.local`; `unproject` the reverse; `heightAt(x, z) = tools.groundAt(x, -z) + SURFACE_LIFT`; `greenSurface = tools.groundAt(x, -z) + GREEN_LIFT`.
- `groundSpot(ray)` = the first hit of `ray.intersectObject(tools.ground)`, as XZ, else null.
- `facingDeg(at)` = `sceneryFacing(...) ?? 0`.
- Pins: `createPins(sceneryPinSpots(...), greenSurface, courseLook(view.id).flag)`; the group is added to the scene but **visible only while Putt test is on**.
- `flyTo` animates the camera over 1.1 s through `tools.onFrame` (instant when reduced motion); `changed()` = `tools.shadows()`.
- `tools.onFrame((now) => stageTools.tick(now))`; `controls` "start" calls `stageTools.released()`.
- `setHole(n)`: the first call after loading does nothing (the tab opens on the whole course); later calls `scene.selectHole(n)`. `overview()` passes through.
- `<SceneryStage>` states: "Loading the course…" (role status); on a failed fetch, bad file or `failed`: role alert with the spec's exact string **"The enhanced 3D for this course could not be loaded"** and a **Try Again** button that starts over. It sets `data-testid="course-canvas"` on the host so the existing browser helpers find it. Leaving disposes the scene.

- [ ] **Step 1: Write the failing tests**

```ts
test("one cup per drawn green, even when a green is listed under two holes", () => { /* view fixture with one green feature present in holes 9 and 18 → length 1 */ });
test("a dropped piece faces the nearest tee or green; no hole lines = no facing", () => {
  const ends = [{ hole: 2, tee: [-116.40, 33.80], green: [-116.40, 33.803] }];
  assert.equal(Math.round(sceneryFacing(ends, [-116.40, 33.8025])!), 0);     // green is due north
  assert.equal(Math.round(sceneryFacing(ends, [-116.401, 33.803])!), 90);    // green is due east
  assert.equal(sceneryFacing([], [-116.4, 33.8]), null);
});
```

- [ ] **Step 2: Run** `npx tsx --test components/courseKit/sceneryStage.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** both files.
- [ ] **Step 4: Run** the tests (PASS) and `npx tsc --noEmit` (clean).
- [ ] **Step 5: Commit** `git commit -m "Course kit: a stage on the enhanced 3D (pieces, cup and putt on Cam's ground)"`. (Seen in a browser in Task 9, when a page mounts it.)

---

### Task 8: Show drawn shapes

**Files:**
- Create: `components/courseKit/drawnShapes.ts`
- Test: `components/courseKit/drawnShapes.test.ts`

**Interfaces:**
- Consumes: `StageTools` (Task 5), `CourseView`.
- Produces:
  - `const SHAPE_COLORS: Record<ShapeKind, string>` for `ShapeKind = "fairway" | "green" | "tee" | "bunker" | "water" | "penalty_area" | "hole_line" | "course_boundary" | "out_of_bounds"`: fairway `#7ed957`, green `#1fd17a`, tee `#ffffff`, bunker `#f2d08a`, water `#3aa0ff`, penalty_area `#ff4d4d`, hole_line `#ffd400`, course_boundary `#ff8a00`, out_of_bounds `#ff00c8`.
  - `const SHAPE_LEGEND: { kind: ShapeKind; label: string; color: string }[]` with labels "Fairway", "Green", "Tee", "Bunker", "Water", "Penalty Area", "Hole Line", "Course Boundary", "Out of Bounds".
  - `shapeLines(view: CourseView): { kind: ShapeKind; id: string; path: Position[]; closed: boolean }[]` — every Polygon ring and LineString of those kinds across all holes, each feature id once; other kinds and Points are skipped.
  - `createDrawnShapes(view: CourseView, tools: StageTools): { group: T.Group; dispose(): void }` — each path as a line 0.5 m above the surface (`groundAt + 0.7`), re-sampled so no segment is longer than 4 m (it follows the hills), `depthTest: false`, `renderOrder` 15.

- [ ] **Step 1: Write the failing tests:** `shapeLines` on a fixture view returns one entry per ring, dedupes a whole-course boundary that appears under every hole, skips `tree` points and `cart_path`, and a hole with no shapes adds nothing (Review Focus 4).
- [ ] **Step 2: Run** `npx tsx --test components/courseKit/drawnShapes.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** tests (PASS), `npx tsc --noEmit` (clean).
- [ ] **Step 5: Commit** `git commit -m "HQ 3D: drawn-shape outlines for the enhanced 3D"`.

---

### Task 9: The Build panel on either model, with Watches

**Files:**
- Modify: `components/courseKit/TournamentStudio.tsx`
- Modify: `components/courseKit/tournamentStudio.module.css`
- Modify: `components/courseKit/CourseKitDemo.tsx`, `app/dev/course-kit/page.tsx`

**Interfaces:**
- Consumes: `OfficialModel` (Task 2); `StandView`, `LOOK_ATS`, `viewTargets`, `suggestView`, `outsideBoundary` (Task 3); `CourseStage` (Task 6); `SceneryStage` (Task 7); `createDrawnShapes`, `SHAPE_LEGEND` (Task 8).
- Produces: `TournamentStudioProps` gains `model: OfficialModel` and `showShapes?: boolean`, and `onOverview?: (go: (() => void) | null) => void` (hands the tab a "fly to the whole course" function on a scenery course).

Behavior:
- `model.kind === "kit"`: renders `CourseScene` as today. Nothing else changes.
- `model.kind === "scenery"`: renders `SceneryStage`. Every piece of the layout is drawn (no `piecesNear`); the count line reads "N pieces on this course." A hole change does not rebuild the pieces.
- Dropping a piece (`place`): on a scenery course a grandstand gets `views: [suggested.view]` when `suggestView` finds one. On either model, when `outsideBoundary(view, position)` is true the note shows **"This piece is outside the course boundary"** (not marked bad; the piece is placed). The same check runs after a drag.
- **Watches** section, shown for a picked grandstand on either model, under the stand's sliders: one row per view reading "Hole 2, Green" with a Remove button; then **Add a hole**: a hole select listing the course's holes not already watched, a Tee / Fairway / Green select, and an Add button. No rows: the line "Not watched from any hole yet." Changing views marks the layout unsaved like any other edit and never rebuilds the 3D piece.
- `showShapes` on a scenery course adds `createDrawnShapes(...)` to the scene and shows the legend (color swatch + label per `SHAPE_LEGEND` row) over the bottom-left of the stage; off removes and disposes it.
- Dev page: `TournamentBuilderDemo` loads the model with `loadOfficialModel(view.id)`; `/dev/course-kit?build=1&model=kit` forces `{ kind: "kit" }`; a null model shows the "could not be loaded" alert with Try Again. The dev bar gets "Putt test", "Again", "Show drawn shapes" and "Whole course" buttons so everything can be tried without HQ.

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Check in the browser, top tier.** `http://localhost:3001/dev/course-kit?build=1`: the whole Pete Dye course appears from above before the enhanced pictures finish; pick hole 18, it flies down. Build: add a suite between 2 green and 3 tee; it faces the nearer one and Watches shows one row; add the other hole; Save; reload; both rows are there. Add, drag, turn, raise, sink, copy and remove one each of bleacher, tent, leaderboard, TV tower, flag row, tee backdrop. Drag a piece toward the edge of the ground and off it: it stops at the last good spot. Putt test: click hole 18's green, the cup and flag are there, the ball drops, Again replays; turn Putt test off, the flags go. Show drawn shapes: outlines and legend appear, and vanish when off. Reload and leave the page within a second, while pictures are still arriving: no errors. No console errors anywhere.
- [ ] **Step 3: Check the kit path is unchanged.** `?build=1&model=kit`: same checks as Task 6 Step 3, plus a Watches row can be added and survives Save and reload. `node components/courseKit/tournament.browser.mjs` passes.
- [ ] **Step 4: Idle draws nothing.** On the top-tier page, read `document.querySelector('[data-testid="course-canvas"]').dataset.draws` twice 3 s apart with hands off: equal.
- [ ] **Step 5:** `npx tsc --noEmit` clean; `npm test` shows no new failures against `main` (16 known failures in the trip API tests predate this).
- [ ] **Step 6: Commit** `git commit -m "Tournament Builder: works on the enhanced 3D; grandstands watch holes"`.

---

### Task 10: The HQ 3D tab

**Files:**
- Modify: `components/admin/hq/courses/Kit3dTab.tsx`

**Interfaces:**
- Consumes: `loadOfficialModel` (Task 2), `TournamentStudio` props (Task 9).

Behavior:
- On mount and when `view.id` changes, load the model. While loading: the tab's existing "Loading the ground…" box with the text "Loading the course…".
- `null` (list unreadable): role alert **"The enhanced 3D for this course could not be loaded"** and a **Try Again** button. Nothing else is rendered (no kit).
- `kit`: exactly today's tab.
- `scenery`: toolbar, in order: **Putt test on/off** (+ **Again** while on), **Show drawn shapes on/off**, **Whole course**, **Back to the map**. No "Real ground", "Old view" or "New 3D". No terrain tile is fetched. Hint line: **"This course uses the enhanced 3D, the same one players see in the app. It is rebuilt by hand, not by this page."** followed by the existing putt / drag / Build sentences and the existing "Run supabase/course_tournament_setups.sql before a layout can be saved." when `!tournament.setUp`.
- "Whole course" is the one toolbar button the spec does not list. It is what makes the owner's fly-over reachable after a hole has been picked (plan's call).

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Check in HQ** (needs an admin login; if none is available in this session, say so in the hand-back and leave it for the owner): Admin → Courses → Pete Dye Challenge → 3D shows the whole course and the toolbar above; another course shows today's tab. With the SQL not yet run, Save shows the existing "run the SQL" line and no crash.
- [ ] **Step 3:** `npx tsc --noEmit` clean. Commit `git commit -m "HQ 3D tab: the enhanced 3D is the course's model when it has one"`.

---

### Task 11: Final numbers, merge check, hand-back

**Files:**
- Modify: `docs/superpowers/plans/2026-12-20-one-official-3d-numbers.md`
- Modify: `project_specs.md` (the "One official 3D model per course" entry: status line only, appended with `>>`, never rewritten)
- Modify: `docs/superpowers/specs/2026-12-20-one-official-3d-per-course-design.md` (Status line)

- [ ] **Step 1: Merge `origin/main`** into the branch. If `scene.ts` conflicts, keep Cam's lines and re-apply the stage edits around them; rerun Task 5 Step 2.
- [ ] **Step 2: Measure after.** `node scripts/scenery/measure.browser.mjs "http://localhost:3001/dev/course-kit?build=1" --headed`. Record under "After". Expected against the spec's targets: `readySeconds` about 5 or less, `drawsIdle3s` 0, `downloadMB` well under the "Before" figure. If `readySeconds` is over 5 on this machine, say so plainly in the hand-back with both numbers; do not tune further in this plan (the spec makes that its own project).
- [ ] **Step 3: Phone untouched.** `git diff main --stat -- public/course-3d/viewer.js public/course-3d/score.js public/course-3d/viewer.html public/course-3d/score.html mobile/` is empty.
- [ ] **Step 4: Whole checks.** `npm test` (no new failures against `main`), `npx tsc --noEmit` clean, `cd mobile && npm test && npx tsc --noEmit` unchanged.
- [ ] **Step 5: Walk the spec's "Done means" list** line by line and note each as checked, or not checked and why.
- [ ] **Step 6: Commit** the numbers and status lines. Hand back to the owner in plain words: what was built, the before and after numbers, what they need to do (run `supabase/course_tournament_setups.sql`; what the SQL does in one sentence), and anything not checked.
