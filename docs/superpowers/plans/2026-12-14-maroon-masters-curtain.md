# Maroon Masters Curtain Load-In / Load-Out Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Play a curtain animation when someone enters The Maroon Masters trip (green curtains close, open on "Welcome to / <trip name>" in maroon) and when they leave it (maroon curtain opens on "Welcome back" in green).

**Architecture:** A single full-screen curtain overlay mounted once in the root layout, above the navigation stack, driven by a pure state machine (`tripCurtain.ts`). The trip page tells it "close for entry", "trip ready" / "cancel", and "cover for exit". The overlay owns all animation and timing. Nothing is visible while you're inside the trip.

**Tech Stack:** Expo 58 / React Native `Animated`, `expo-linear-gradient` (fold shading), `expo-haptics`, `@react-native-async-storage/async-storage`, `AccessibilityInfo.isReduceMotionEnabled`, `node:test` via `tsx --test`.

**Spec:** `project_specs.md` → "Feature: Maroon Masters curtain load-in / load-out (owner 2026-12-14)"

## Global Constraints

- **Side:** App only (`mobile/`). No website, no server, no SQL.
- Only the trip whose code maps to `"maroon-masters"` via `tripModForCode` (`lib/platform/tripMods.ts`). Every other trip is unchanged.
- Words: entry = `"Welcome to"` above the trip's name (e.g. "The Maroon Masters 2027"); exit = `"Welcome back"`. Font: Spectral (`fonts.*` from `~/lib/theme.ts`). Trip name in gold (`maroonMastersColors.goldBright`).
- Entry curtains are green (`colors.maroon700` / `colors.darkBackground`, the normal app palette); the entry backdrop is `maroonMastersColors.maroon900`. Exit curtains are maroon (`maroonMastersColors.maroon700` / `maroon900`); the exit backdrop is `colors.darkBackground`.
- Timing constants: `CLOSE_MS = 500`, `OPEN_MS = 500`, `HOLD_MS = 1200`, `FADE_MS = 300`, `SWAP_MS = 400` (exit: wait for the stack pop behind the cover), `MAX_WAIT_MS = 8000` (closed curtains never wait longer than this).
- Plays every time you go in or out. Never visible while inside the trip.
- Reduce Motion on: same words, a fade instead of sliding curtains.
- Light haptic (`Haptics.impactAsync(Light)`, `.catch(() => {})`) when the entry curtains meet.
- No colors hard-coded outside the theme objects. Use `colors` / `maroonMastersColors` from `~/lib/theme.ts`.
- **No commits.** The tree has other sessions' uncommitted work in `trips/[id].tsx` and `project_specs.md`. The owner commits in batches.

## Review Focus

1. **The trip never finishes loading (slow or no signal):** the closed curtains must not trap the user. After `MAX_WAIT_MS` the overlay opens with no words, onto whatever the page shows. (Task 1 test `waits at most MAX_WAIT_MS`.)
2. **The trip reloads or refreshes while open (pull-to-refresh, `reload(true)` after Settings):** the entry curtain must not replay. The trip page starts entry at most once per mount. (Task 3 step + Task 1 test `ready while idle is ignored`.)
3. **Exiting during the entry animation (tapping Back within ~2s):** the exit cover must take over cleanly, not stack two animations. (Task 1 test `coverOut overrides any phase`.)
4. **A remembered trip that is no longer Maroon Masters, or a not-found / signed-out / error state:** curtains already closing must open with no welcome words. (Task 1 test `cancel opens without words`; Task 3 wiring.)
5. **Touches while the curtain is up:** the overlay blocks touches whenever it isn't idle, and passes them through when idle. (Task 2 step.)

---

### Task 1: Curtain state machine (pure logic)

**Files:**
- Create: `mobile/src/lib/tripCurtain.ts`
- Test: `mobile/src/lib/tripCurtain.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export const CLOSE_MS = 500, OPEN_MS = 500, HOLD_MS = 1200, FADE_MS = 300, SWAP_MS = 400, MAX_WAIT_MS = 8000;
  export type CurtainDir = "in" | "out";
  export type CurtainWords = { top: string; title: string | null } | null;
  export type CurtainState =
    | { phase: "idle" }
    | { phase: "closing" | "closed" | "opening" | "holding" | "fading"; dir: CurtainDir; words: CurtainWords; go: boolean };
  export type CurtainEvent =
    | { type: "closeIn" } | { type: "ready"; name: string } | { type: "cancel" } | { type: "coverOut" } | { type: "release" }
    | { type: "closedDone" } | { type: "openedDone" } | { type: "holdDone" } | { type: "fadeDone" };
  export const IDLE: CurtainState;
  export function curtainReducer(state: CurtainState, event: CurtainEvent): CurtainState;
  ```
  Rules: `go` = allowed to open once closed. `closeIn` only from idle → `closing, dir "in", words null, go false`. `ready` (dir in, not idle) → words `{ top: "Welcome to", title: name }`, `go true`, and `closed` → `opening`. `cancel` (dir in, not idle) → words null, `go true`, `closed` → `opening`. `coverOut` from any phase → `closed, dir "out", words { top: "Welcome back", title: null }, go false`. `release` → `go true`, `closed` → `opening`. `closedDone`: `closing` → `go ? opening : closed`. `openedDone`: `opening` → `words ? holding : idle`. `holdDone`: `holding` → `fading`. `fadeDone` → idle. Any event not listed for the current phase returns the same state object.

- [ ] **Step 1: Write the failing tests** in `tripCurtain.test.ts` (`node:test` + `node:assert/strict`, same style as `mobile/src/lib/pushRoutes.test.ts`):
  - `entry happy path`: run `closeIn` → `closedDone` → `ready("The Maroon Masters 2027")`, then assert phase `"opening"` and words `{ top: "Welcome to", title: "The Maroon Masters 2027" }`. Then `openedDone` → `"holding"`, `holdDone` → `"fading"`, `fadeDone` → `IDLE`.
  - `ready before curtains finish closing`: `closeIn`, `ready(n)`, `closedDone`, then assert phase `"opening"` with the words set.
  - `cancel opens without words`: `closeIn`, `closedDone`, `cancel` → `"opening"`, words `null`. Then `openedDone` → `IDLE`.
  - `ready while idle is ignored`: `curtainReducer(IDLE, ready(n)) === IDLE`.
  - `closeIn while running is ignored`: the state is unchanged (same object).
  - `coverOut overrides any phase`: from a `holding` entry state, `coverOut` → `{ phase: "closed", dir: "out", words: { top: "Welcome back", title: null }, go: false }`; `release` → `"opening"`; `openedDone` → `"holding"`.
  - `waits at most MAX_WAIT_MS`: assert `MAX_WAIT_MS === 8000` and that `cancel` from `closed`/`go false` opens. The timer itself lives in Task 2.

- [ ] **Step 2: Run the tests and check they fail**
  Run: `cd mobile; npx tsx --test src/lib/tripCurtain.test.ts`
  Expected: FAIL (cannot find module `./tripCurtain.ts`).

- [ ] **Step 3: Implement `curtainReducer` and the constants** in `mobile/src/lib/tripCurtain.ts` per the rules above. No React imports, so it stays testable in Node.

- [ ] **Step 4: Run the tests and check they pass**
  Run: `cd mobile; npx tsx --test src/lib/tripCurtain.test.ts`
  Expected: all 7 pass.

---

### Task 2: Curtain overlay + provider, mounted in the root layout

**Files:**
- Create: `mobile/src/components/TripCurtain.tsx`
- Modify: `mobile/src/app/_layout.tsx:132-134` (render `<TripCurtainProvider>` around `<Stack>` + `<ToastHost />`; the overlay renders last, above both)

**Interfaces:**
- Consumes: everything exported by `~/lib/tripCurtain.ts` (Task 1).
- Produces:
  ```ts
  export function TripCurtainProvider({ children }: { children: React.ReactNode }): JSX.Element;
  export function useTripCurtain(): {
    closeIn(): void; ready(name: string): void; cancel(): void; coverOut(): void;
    /** Trip ids known to be Maroon Masters (from earlier visits), so entry can start on tap, before loading finishes. */
    isModTrip(id: string): boolean; rememberModTrip(id: string, isMod: boolean): void;
  };
  ```
  `coverOut()` dispatches `coverOut` and then dispatches `release` after `SWAP_MS`.

- [ ] **Step 1: Build the provider.** `useReducer(curtainReducer, IDLE)`. Remembered ids: AsyncStorage key `"balata.modTrips"` (JSON string array), loaded once into a `Set` on mount. Wrap every read and write in try/catch, because a failure just means no remembered ids.

- [ ] **Step 2: Build the overlay** (absolute fill, `zIndex` above the stack; `pointerEvents={state.phase === "idle" ? "none" : "auto"}`). Pieces:
  - Backdrop (only from `closed` onward): entry → `maroonMastersColors.maroon900`, exit → `colors.darkBackground`. The words sit centered on it: `words.top` in Spectral 600 on-color, `words.title` in Spectral 700 `maroonMastersColors.goldBright`, both centered.
  - Two curtain halves, each `width: 50%`, animated `translateX` from off-screen (±screen half) to 0. Each half has a `LinearGradient` with 5–6 vertical fold bands (alternating the curtain's 700 and 900 shades). Entry halves = normal `colors` green, exit halves = `maroonMastersColors` maroon.
  - Animations, keyed off `state.phase` with `Animated.timing(useNativeDriver: true)`: `closing` → close over `CLOSE_MS`, then `closedDone` + haptic if `dir === "in"`. `closed` with `dir "out"` → set halves closed instantly. `opening` → open over `OPEN_MS`, then `openedDone`. `holding` → `setTimeout(HOLD_MS)` → `holdDone`. `fading` → backdrop + words opacity to 0 over `FADE_MS` → `fadeDone`. On `idle` reset all values.
  - `closed` with `go false` and `dir "in"`: start a `MAX_WAIT_MS` timer that dispatches `cancel`. Clear it on any phase change.
  - Reduce Motion (read `AccessibilityInfo.isReduceMotionEnabled()` when a run starts): halves don't slide. A single full-screen panel in the curtain color fades in and out over the same durations. The words are unchanged.
  - Clean up all timers and stop animations on unmount.

- [ ] **Step 3: Mount it** in `_layout.tsx` inside `PlayDataProvider`, wrapping `<Stack>` and `<ToastHost />`.

- [ ] **Step 4: Typecheck**
  Run: `cd mobile; npm run typecheck`
  Expected: no errors in `TripCurtain.tsx` or `_layout.tsx`. Report any errors that already exist in other files without fixing them.

---

### Task 3: Wire the trip page + simulator buttons

**Files:**
- Modify: `mobile/src/app/trips/[id].tsx` (inside `TripPage`, near line 89)
- Modify: `mobile/src/app/dev/trip.tsx` (add a "Curtain" `SimRow` near the "Look" row, line 91)

**Interfaces:**
- Consumes: `useTripCurtain()` from `~/components/TripCurtain.tsx` (Task 2); `maroonMod`, `state`, `live`, `id` already in `TripPage`.

- [ ] **Step 1: Entry, at most once per mount** (use a `useRef<boolean>` flag):
  - On mount: if `curtain.isModTrip(id)`, call `closeIn()` and set the flag.
  - When `live` arrives: if `maroonMod`, call `rememberModTrip(id, true)`. If the flag isn't set, call `closeIn()` and set it. Then call `ready(live.savedTrip.trip.name)` once.
  - If `live` arrives and the trip is not `maroonMod`: call `rememberModTrip(id, false)`, and if the flag is set, call `cancel()`.
  - If `state.kind` is `"not-found"`, `"signed-out"` or `"error"` and the flag is set: call `cancel()`.
  - Later reloads must never call `closeIn` or `ready` again (Review Focus 2).
  - Skip all of this when `TripPage` is rendered by the simulator (`dev/trip.tsx`). Add an optional prop `curtain?: false`, which the simulator passes.

- [ ] **Step 2: Exit.** `const navigation = useNavigation()` (from `expo-router`). In a `useEffect` on `[maroonMod]`, add a `navigation.addListener("beforeRemove", …)` that calls `curtain.coverOut()` when `maroonMod` is true. Don't prevent the default. This covers Exit Trip (both menus), header Back, Trip Settings → leave (`router.replace`), and Android back.

- [ ] **Step 3: Simulator.** In `dev/trip.tsx` add `<SimRow label="Curtain" …>` with two buttons: "Play in" (`closeIn()`, then `ready("The Maroon Masters 2027")` after 600 ms) and "Play out" (`coverOut()`). Pass `curtain={false}` to its `TripPage`.

- [ ] **Step 4: Run the checks**
  Run: `cd mobile; npm test; npm run typecheck`
  Expected: all tests pass, including `tripCurtain.test.ts`, and there are no new type errors.

- [ ] **Step 5: Owner phone check** (dev build / Expo Go). Open the Trip simulator and tap Curtain → Play in and Play out. Then open the real Maroon Masters trip and exit it. Then open any other trip and confirm there are no curtains. Turn on Reduce Motion and confirm you get a fade instead of sliding curtains.
