# Mock Selection + Round Robin Removal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove Round Robin as a Match Selection method, then let every trip player run a private, on-phone Mock Selection in the real Selection Room with Manual / Response / Ranks / Random pills.

**Architecture:** Part 1 strips Round Robin from shared rules (`lib/platform`), the Expo app and the website, while still *reading* old saved data without breaking. Part 2 adds a pure shared module (`lib/platform/mockSelection.ts`) that turns one read-only GET of the real box into a local `BoxSession` and runs the existing `applyBox` / `catchUpBox` / `boxResponse` on the phone; a hook (`useMockMatchSelection`) exposes the same shape as `useAppMatchSelection`, and `TripSelectionRoom` gets a `mock` prop.

**Tech Stack:** TypeScript, Expo / React Native (`mobile/`), Next.js website, `tsx --test` (node:test).

**Spec:** `docs/superpowers/specs/2026-12-06-mock-selection-design.md`

## Global Constraints

- The **Round Robin / Sixes scoring game** stays: do not touch `lib/platform/game-engine/**`, `golfTripGames.ts`, `tripGames.ts`, `GolfGameScoringPreview.tsx`, or the `"round-robin"` game id.
- Old saved trips must keep loading: `savedTripSetup.ts` keeps accepting `roundRobinResults` and legacy `method: "Round Robin"`; no SQL, nothing deleted from the database.
- Mock never POSTs. Only GET `/api/golf-trips/<trip>/match-selection/box?box=<id>` (or `/match-selection?round=<key>` for a round with no box).
- Pill labels exactly: `Manual`, `Response`, `Ranks`, `Random` (Random = type `Randomized`).
- Mock Draft (Team Draft) button stays disabled.
- Spacing uses `gutter` / theme tokens (16px rule); fonts from `~/lib/theme.ts`.
- Never `git stash` / `checkout` / `reset` (another agent shares this tree). Stage only the files you touched.
- "Commit" steps run only if the owner has said to commit; otherwise they are checkpoints (leave changes uncommitted and note them).

## Review Focus

- A trip whose saved `matchSelectionBoxes` contains a Round Robin box plus normal boxes → normal boxes still work; Round Robin rounds show as Not assigned yet (not the whole list falling back to legacy). Test in Task 1.
- Switching mock pill mid-selection → board clears and Start shows again; no stale timers fire against the old type. Test in Task 3 (`mockSession` + state reset) and manual check in Task 4.
- Mock timer expiring while app is backgrounded → on return `catchUpBox` auto-finishes turns exactly like the server. Test in Task 3 (`mockTick`).
- Organizer chose Manual / Randomized (no timer minutes saved) and player picks Response or Ranks → timers default to 10 min, not 0. Test in Task 3.
- Too few players for the chosen type → Start disabled with the shared `startError` text, not a crash. Test in Task 3.

---

## Part 1: Remove Round Robin

### Task 1: Shared rules stop offering Round Robin, still read old data

**Files:**
- Modify: `lib/platform/matchSelectionBoxes.ts`
- Test: `lib/platform/matchSelectionBoxes.test.ts`

**Interfaces:**
- Produces: `BoxMethod = "Manual" | "Match Draft"` (Round Robin removed from the exported type). `savedBoxes(setup)` returns boxes with Round Robin ones filtered out. `roundMatchChoice` returns `method: null` for a legacy `"Round Robin"` choice. `boxesFromLegacy` skips legacy Round Robin choices.

- [ ] **Step 1: Write failing tests** in `matchSelectionBoxes.test.ts`:
  - `savedBoxes drops Round Robin boxes but keeps the rest`: setup `{ matchSelectionBoxes: [{ id:"b1", method:"Round Robin", draftType:null, rounds:["1-0"], date:"", time:"" }, { id:"b2", method:"Manual", draftType:null, rounds:["1-1"], date:"", time:"" }] }` → `savedBoxes(setup)?.map(b=>b.id)` deep-equals `["b2"]`; `roundMatchChoice(setup,"1-0").method === null`; `roundMatchChoice(setup,"1-1").box === "b2"`.
  - `legacy Round Robin choice reads as no method`: `{ matchPerRound:false, allRoundsMatch:{ method:"Round Robin" } }` → `roundMatchChoice(setup,"1-0").method === null`, `anyMatchChoice(setup) === false`, `boxesFromLegacy(setup,["1-0"])` deep-equals `[]`.
  - Same for `matchPerRound:true, matchSelections:{ "1-0":{ method:"Round Robin" } }`.
- [ ] **Step 2: Run** `npx tsx --test lib/platform/matchSelectionBoxes.test.ts` → the new tests FAIL.
- [ ] **Step 3: Implement.** Keep a private `STORED_METHODS = ["Manual","Match Draft","Round Robin"]` for `validBox` (so stored arrays still validate); `savedBoxes` filters `method !== "Round Robin"`; legacy reads treat `"Round Robin"` as null (one helper `liveMethod(m) => m === "Round Robin" ? null : m ?? null`, used by `roundMatchChoice`, `anyMatchChoice`, `boxesFromLegacy`). Update the file's header comment.
- [ ] **Step 4: Run** the test file → PASS.
- [ ] **Step 5: Commit** `git commit -m "Match selection: Round Robin no longer a method (old data still reads)"`.

### Task 2: Delete Round Robin screens and rules (app + website)

**Files:**
- Delete: `lib/platform/roundRobin.ts`, `lib/platform/roundRobin.test.ts`, `mobile/src/components/trips/TripRoundRobin.tsx`, `components/platform/TripRoundRobin.tsx`, `scripts/check-round-robin-local.cjs`
- Modify: `lib/platform/savedTripSetup.ts` (inline `validRoundRobinResults` as a private function, same body), `lib/platform/tripHomeDrafts.ts` (remove `robin` from `HomeDrafts.match` and its build; `status` condition becomes `applicable.length`), `lib/platform/tripHomeDrafts.test.ts` (delete the round robin test; add one: legacy Round Robin setup → `drafts.match` has no `robin` key and `status` is not null only if other rounds exist), `lib/platform/homeDraft.ts` + `homeDraft.test.ts` (remove `homeRoundRobinSides`), `lib/platform/tripHome.ts:196` and `components/platform/GolfTripHome.tsx:988` (`recordStandings: false` → then remove the `recordStandings` field and its "Round robin standings" rows in `mobile/src/components/trips/TripHome.tsx:422` and `components/platform/TripHomeCompetition.tsx:18`; adjust `homeCompetition` type/test), `mobile/src/app/trips/[id].tsx` (remove `"robin"` room + import), `mobile/src/components/trips/TripHome.tsx:43` and `TripHomeDrafts.tsx` (`onRoom` union drops `"robin"`; remove Round robin card), `mobile/src/components/trips/TripSetupEditors.tsx` (`METHOD_LABEL` without Round Robin; comments say "Manual has no time"), `components/platform/TripMomentum.tsx` (remove robin block), `components/platform/GolfTripSettingsPreview.tsx` (`MATCH_METHODS` and both option lists without Round Robin; delete the two Round Robin notes), `lib/compliance/featureRegistry.ts` (remove `trip-round-robin` entry; test requires `>= 28` features — if that drops below, lower the floor by one with a comment), `docs/app-workflow.md` Round Robin mentions → note "removed 2026-12-06" then `node scripts/render-workflow.cjs`.
- Leave alone: `docs/round-robin-review.md` (history), everything listed under Global Constraints.

**Interfaces:**
- Produces: `HomeDrafts["match"]` without `robin`; `onRoom: (which: "draft" | "selection" | "mock", roundKey?: string) => void` (add `"mock"` now so Task 4 only wires it).

- [ ] **Step 1:** Make the edits/deletions above. Before each removal confirm the hit is the selection method, not the Sixes game.
- [ ] **Step 2: Verify no stragglers:** Grep `(?i)round ?robin|roundRobin|TripRoundRobin|homeRoundRobinSides` outside Global-Constraints files and `docs/` → only `savedTripSetup.ts` (`roundRobinResults` field + validator) and `matchSelectionBoxes.ts` (`STORED_METHODS` / `liveMethod`).
- [ ] **Step 3: Run** `npm test` → all pass. `npx tsc --noEmit` (root) and `cd mobile && npm run typecheck` → 0 new errors (if errors already exist in files you didn't touch, list them, don't fix).
- [ ] **Step 4: Run** `node scripts/check-app-first.mjs` → no FAIL.
- [ ] **Step 5: Commit** only touched files: `git commit -m "Remove Round Robin match selection (app + website)"`.

---

## Part 2: Mock Selection

### Task 3: Pure mock rules — `lib/platform/mockSelection.ts`

**Files:**
- Create: `lib/platform/mockSelection.ts`
- Test: `lib/platform/mockSelection.test.ts`

**Interfaces:**
- Consumes: `applyBox`, `catchUpBox`, `boxResponse`, `BoxSession`, `BoxState`, `BoxResponse`, `BoxAction` from `./matchSelectionBox`; `selectionMinutes`, `MatchSelectionResponse`, `SelectionViewer`, `Side` from `./matchSelection`.
- Produces:
  - `export type MockType = "Manual" | "Response" | "Ranks" | "Randomized"`
  - `export const MOCK_PILLS: readonly { type: MockType; label: "Manual" | "Response" | "Ranks" | "Random" }[]`
  - `export type MockBase = { session: BoxSession; members: BoxResponse["members"]; rosters: BoxResponse["rosters"]; captains: BoxResponse["captains"]; teamNames: BoxResponse["teamNames"]; organizerType: MockType; profileId: string }`
  - `export function mockBaseFromBox(real: BoxResponse): MockBase` — session id = `real.box.id`, `firstTeam` = `real.box.firstTeam`, rounds = `real.rounds`, minutes from `real.rounds[0]` through `selectionMinutes` (so 0/undefined → 10).
  - `export function mockBaseFromRound(real: MatchSelectionResponse): MockBase` — same, one round, session id = `round.key`, `firstTeam: 0`.
  - `export function mockSession(base: MockBase, type: MockType): BoxSession` — base session with `type` set and each round's `type` set.
  - `export function mockViewer(base: MockBase, team: Side | null): SelectionViewer` — `{ profileId: base.profileId, isOrganizer: true, captainOf: team, team }`.
  - `export function mockAct(base: MockBase, type: MockType, state: BoxState | null, input: BoxAction, now: number, random?: () => number): { state: BoxState | null; error: string | null }` — viewer team = `input.team` for place/remove/lock; for `submit` the current `boxTurn` team; else null. Calls `applyBox` with `base.captains` replaced by `[viewerId, viewerId]` so the mock player is captain of both.
  - `export function mockTick(base: MockBase, type: MockType, state: BoxState | null, now: number, random?: () => number): BoxState | null` — `catchUpBox` when state exists and not complete; returns same object when nothing changed.
  - `export function mockResponse(base: MockBase, type: MockType, state: BoxState | null, now: number): BoxResponse` — `boxResponse(...)` then every spot `hidden: false` with real `profileId` from state.

- [ ] **Step 1: Write failing tests** (build a 2-round, 4-v-4 Singles `BoxResponse` fixture in the test file):
  - `pills are Manual, Response, Ranks, Random`: `MOCK_PILLS.map(p=>p.label)` deep-equals `["Manual","Response","Ranks","Random"]`; Random's type is `"Randomized"`.
  - `missing organizer minutes default to 10`: fixture rounds with `putForwardMinutes: 0` → `mockSession(mockBaseFromBox(f),"Response").putForwardMinutes === 10`.
  - `Response mock: player places and submits for both teams`: start → place first-turn team's slot → submit → turn team flips to the other side → place + submit for that side succeed (`error === null` each time).
  - `Ranks mock: both teams can lock`: fill all slots for team 0 then `lock` team 0, same for team 1 → `state.completedAt` set; `mockAct(..., {action:"confirm"})` → `confirmedAt` set.
  - `Randomized mock fills everything`: `randomize` → `mockResponse(...).completed === true`.
  - `Manual mock places without Start`: `place` with `state=null` succeeds.
  - `all picks visible`: after a Response place (not submitted), `mockResponse(...).spots.every(s => !s.hidden && s.profileId)`.
  - `timer expiry auto-finishes the turn`: start Response, `mockTick` at `now + 11*60_000` → returns a state with the expired turn's spots submitted (changed object).
  - `too few players gives a start error`: rosters `[["a"],["b"]]` with 2 matches → `mockResponse(...).startError` is a non-empty string and `mockAct(...start).error` non-null.
- [ ] **Step 2: Run** `npx tsx --test lib/platform/mockSelection.test.ts` → FAIL (module missing).
- [ ] **Step 3: Implement** per Interfaces. No React, no fetch.
- [ ] **Step 4: Run** → PASS; `npm test` still green.
- [ ] **Step 5: Commit** `git commit -m "Mock Selection: shared on-device rules"`.

### Task 4: Hook, room mock mode, pills, Trip Home button

**Files:**
- Create: `mobile/src/lib/useMockMatchSelection.ts`
- Modify: `mobile/src/components/trips/TripSelectionRoom.tsx`, `mobile/src/components/trips/TripHomeDrafts.tsx:60`, `mobile/src/app/trips/[id].tsx` (~line 85, 260)

**Interfaces:**
- Consumes: Task 3 exports; `apiRaw` from `~/lib/api.ts`.
- Produces: `useMockMatchSelection(tripId: string, round: string | null, box: string | null): { data: MatchSelectionResponse | null; boxData: BoxResponse | null; message: string; busy: boolean; clockOffset: number; act: (payload: Record<string, unknown>) => Promise<boolean>; type: MockType; setType: (t: MockType) => void }` — same fields as `useAppMatchSelection` plus `type`/`setType`.
- `TripSelectionRoom` new prop: `mock?: boolean`.

- [ ] **Step 1: Hook.** One GET on mount (box path when `box`, else round path), build `MockBase` (`mockBaseFromBox` / `mockBaseFromRound`), `profileId` = response `viewer.profileId`. `type` starts at `base.organizerType`. `act` → `mockAct`; on error set `message` and return false. 1s interval → `mockTick`, set state only when the object changed. `setType` → set type + state `null`. `data` = `boxRoundView(mockResponse(...), round)`. `busy` always false after load; `clockOffset` from the GET's `now`. Load failure → `message` "Couldn't load match selection."
- [ ] **Step 2: Room.** `const live = mock ? useMockMatchSelection(...) : useAppMatchSelection(...)` — call both hooks unconditionally with a `null` round for the unused one (rules of hooks) and pick. Add `canActFor(team) = mock || (viewer && mayActFor(viewer, team))` and replace the `mayActFor` call sites (lines ~147, 149, 159, 284, 298). In mock: header title "Mock Selection"; pill row (`MOCK_PILLS`) directly under the big VS box, selected = `live.type`, `onPress` → `live.setType`; hide "Edit Match Selection settings" link (~341); `onGoToMatches` link hidden; Reset uses no Alert in mock (local, harmless) — call `live.act({action:"reset"})` directly. Settings panel keeps showing the organizer's method/date/timers (from `source`, not the pill).
- [ ] **Step 3: Trip Home.** `TripHomeDrafts.tsx:60`: Mock Selection `onPress={() => onRoom("mock", round.key)}`, enabled (no `disabled`). `DraftStrip` Mock Draft stays disabled. `[id].tsx`: room union `"draft" | "selection" | "mock" | null`; `room === "mock"` renders the same `TripSelectionRoom` as selection with `mock`.
- [ ] **Step 4: Verify.** `cd mobile && npm run typecheck` → 0 new errors. `npm test` (root) green. Run `npm run sim` / Expo web at `/dev/match-selection` with Mode = Mock (Task 5) or a real trip: open mock, switch pills, Start, pick both teams through Confirm in all 4 types; check network panel shows no POST to `match-selection`.
- [ ] **Step 5: Commit** `git commit -m "App: Mock Selection room with Manual / Response / Ranks / Random pills"`.

### Task 5: Simulator mode + docs status

**Files:**
- Modify: `mobile/src/app/dev/match-selection.tsx`, `project_specs.md` (status line), `docs/superpowers/specs/2026-12-06-mock-selection-design.md` (Status → built), `docs/app-workflow.md` (+ `node scripts/render-workflow.cjs`)

- [ ] **Step 1:** Add `SimRow label="Mode" items={[[false,"Real"],[true,"Mock"]]}` and pass `mock={mode}` (include in the room `key`). The mock trip server already answers the GETs.
- [ ] **Step 2:** Open `/dev/match-selection`, Mode Mock, run each pill to Confirm → works; Mode Real unchanged.
- [ ] **Step 3:** Update status lines to "BUILT 2026-12-06 (uncommitted… / committed <sha>)" and record the Round Robin removal in app-workflow.
- [ ] **Step 4:** `npm test`, root `npx tsc --noEmit`, `cd mobile && npm run typecheck`, `node scripts/check-app-first.mjs` → all pass.
- [ ] **Step 5: Commit** `git commit -m "Mock Selection in the simulator; spec status"`.
