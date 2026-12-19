# Website Trip Dashboard Part 1 (HQ look + Golf Schedule and round setup) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `/dashboard/trips/<id>` in the HQ look and let organizers and co-organizers add, edit and remove a trip's rounds (course, tee box, day, tee times, starting hole) on the desktop, through the same save the app uses.

**Architecture:** The app's "build the settings patch for one round" logic moves out of the app's round screen into one pure function in `lib/platform/`, used by both the app and the website. The website page reads the trip's settings snapshot on the server, edits a draft in a side panel, and saves the whole settings object with the existing `PUT /api/golf-trips/<id>/setup` (revision-checked), then confirms pars with the existing `round-pars` route. HQ's CSS variables and resets get a second, shell-free entry class so a page outside HQ can use HQ's pieces.

**Tech Stack:** Next.js (App Router), React, TypeScript, CSS modules, Supabase (existing RPCs only), `tsx --test` (node:test + node:assert/strict), Playwright for the browser check.

**Spec:** `docs/superpowers/specs/2026-12-19-trip-dashboard-golf-schedule-design.md`. Read it first; this plan argues from it.

## Global Constraints

- **Side:** Website + Server. The only app change is Task 1 (a refactor with no behavior change). No new routes, no new tables, no new SQL.
- Shared rules live in `lib/` as plain TypeScript (no `window`, `document`, CSS, Next.js or React Native imports). Website and app must give the same result from the same inputs.
- Colors: HQ exactly (`--hq-green:#102a20`, `--hq-ivory:#fbf8f1`, `--hq-gold:#c4a465`). The Maroon Masters mod swaps only `--hq-green` to `#500001`. No other maroon.
- Fonts: Barlow body, Spectral for the page title only (HQ's rule).
- Copy rules: plain words; never join info with `·`; never "crew"; even par is `E`; course names shown through `courseDisplayName` (`lib/platform/courseDisplayName.ts`).
- The page re-reads the server at most every 60 seconds.
- At most 2 rounds per day (`MAX_ROUNDS_PER_DAY`), at most 16 tee times per round, 18 holes only.
- The server decides who can edit. The page hides controls; it never grants.
- Tests: `npm test` (root) and, for Task 1, `npm test` and `npm run typecheck` inside `mobile/`. Type check: `npx tsc --noEmit -p .`. Lint: `npx eslint <changed files>`.
- Other sessions edit this repo at the same time. Touch only the files a task names. Never stash, reset or check out over someone else's uncommitted files. Commit only your own files, by explicit path.
- `?sample=1` (local dev only) must keep working, with edits kept in memory and nothing sent to the server.

## Review Focus

Conditions the spec implies but does not spell out, most likely first. Each has a test in the task named.

1. **A trip with no golf days or no dates:** the schedule shows "No rounds yet." and Add round is hidden; nothing throws. (Task 4)
2. **A course whose lookup returns no tee sets:** the panel says the course has no tee boxes listed, and the round still saves with no tee. (Task 1, Task 4)
3. **Removing the first round of a day while the second is open in the panel:** the second round's key changes from `d-1` to `d-0`; the panel follows it instead of showing a stale or missing round. (Task 4)
4. **Login expires while editing:** Save round answers 401; the panel says "Sign in again to save." and keeps the draft. (Task 6)
5. **Save round pressed twice quickly:** one save is sent, not two. (Task 6)

---

### Task 1: One shared "save a round" patch, used by the app

**Files:**
- Create: `lib/platform/tripRoundSave.ts`
- Test: `lib/platform/tripRoundSave.test.ts`
- Modify: `mobile/src/components/trips/TripRoundScreen.tsx` (the `build` closure inside `save()`, about lines 202-245)

**Interfaces:**
- Consumes: `addRoundSlot`, `moveRoundSlot` (`lib/platform/tripRoundSlots.ts`), `tripSchedule` (`lib/platform/tripScheduleView.ts`), `defaultRoundComp`, `RoundCompSettings` (`lib/platform/roundCompetition.ts`), `roundCountsForHandicap` (`lib/platform/predictBets.ts`), `teamWinOf` (`lib/platform/teamWin.ts`), `sideGameOnRound` (`lib/platform/tripSideGames.ts`), `SetupBasis` (`lib/platform/savedTripSetup.ts`).
- Produces:

```ts
export type RoundCourse = { ref: string | null; name: string; place: string; par: number | null };
export type RoundSaveInput = {
  /** The round being edited; null = a new round. */
  key: string | null;
  /** Golf day index the round should be on. */
  day: number;
  course: RoundCourse;
  tee: string | null;
  /** Rating and slope looked up for `tee` this time, if any. */
  teeFacts?: { rating?: number | null; slope?: number | null };
  teeTimes: string[];
  startHole: 1 | 10;
  /** The trip has an individual or team competition. */
  competitive: boolean;
  /** Accepted players, for a new round's default format. */
  players: number;
  comp: RoundCompSettings;
  inComp: boolean;
  skins: boolean;
  drive: boolean;
  pin: boolean;
};
/** The settings patch that saves this round on top of `latest`, and the key it ends up under. Null = that day is full. */
export function roundSavePatch(latest: Record<string, unknown>, basis: SetupBasis, input: RoundSaveInput): { patch: Record<string, unknown>; key: string } | null;
/** What a round shows when its panel opens: the saved settings for `key`, or the app's starting settings for a new round. */
export function roundSaveDefaults(values: Record<string, unknown>, key: string | null, players: number): Pick<RoundSaveInput, "comp" | "inComp" | "skins" | "drive" | "pin">;
```

- [ ] **Step 1: Write the failing tests** in `lib/platform/tripRoundSave.test.ts`. Use a basis of a 3-day trip (`startDate: "2027-02-04"`, `endDate: "2027-02-06"`, `rounds: []`) and `values = { roundsPerDay: { 0: 1, 1: 0, 2: 0 }, localCompetitionType: { team: "Ryder Cup", individual: null } }`.

```ts
test("a new round lands in the day's next slot with the app's starting settings", () => {
  const d = roundSaveDefaults(values, null, 12);
  assert.deepEqual(d, { comp: defaultRoundComp(12), inComp: true, skins: false, drive: sideGameOnRound(values, "drive", null), pin: sideGameOnRound(values, "pin", null) });
  const out = roundSavePatch(values, basis, { key: null, day: 1, course: { ref: "123", name: " Indian Wells ", place: "Indian Wells, CA", par: 72 }, tee: "Blue", teeFacts: { rating: 71, slope: 128 }, teeTimes: ["13:00"], startHole: 10, competitive: true, players: 12, ...d })!;
  assert.equal(out.key, "1-0");
  assert.deepEqual(out.patch.roundsPerDay, { 0: 1, 1: 1, 2: 0 });
  assert.deepEqual((out.patch.pickedCourses as any)["1-0"], { ref: "123", name: "Indian Wells", place: "Indian Wells, CA", par: 72, settings: { tees: "Blue" } });
  assert.deepEqual((out.patch.roundTees as any)["1-0"], { tee: "Blue", perHole: false, holeTees: {}, rating: 71, slope: 128 });
  assert.deepEqual((out.patch.teeTimes as any)["1-0"], ["13:00"]);
  assert.equal((out.patch.roundStartHoles as any)["1-0"], 10);
  assert.deepEqual((out.patch.compFormats as any)["1-0"], defaultRoundComp(12));
  assert.equal((out.patch.compRounds as any)["1-0"], true);
  assert.equal((out.patch.skinsRounds as any)["1-0"], false);
});
test("a full day returns null", () => { /* roundsPerDay {0:2}, day 0, key null → null */ });
test("changing the day moves the round and carries its settings", () => { /* key "0-0" → day 2: out.key "2-0", roundsPerDay {0:0,1:0,2:1}, teeTimes moved */ });
test("a course with no tee saves tee null and no settings.tees, and keeps no rating", () => { /* tee: null → pickedCourses has no settings; roundTees { tee: null, perHole: false, holeTees: {} } */ });
test("same tee, nothing looked up: rating and slope are kept from before", () => { /* latest.roundTees["0-0"] = { tee: "White", rating: 68.9, slope: 121 }, input tee "White", no teeFacts → kept */ });
test("a hand-typed course (ref null) saves only its name", () => { /* pickedCourses[key] deepEqual { name } */ });
test("turning skins on for the first time switches every other round off", () => { /* skinsOn absent, skins true → patch.skinsOn true, other slots false */ });
test("won on strokes: a team-ball format becomes Singles stroke play", () => { /* teamWinOf(values).by !== "points", comp.format "Scramble" → saved format "Singles", matchType "Stroke Play" */ });
test("no team competition but competitive: only the format is written over the saved or default comp", () => { /* localCompetitionType { individual: "Stroke Play" } */ });
```

- [ ] **Step 2: Run** `npx tsx --test lib/platform/tripRoundSave.test.ts`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement both functions** by moving the body of `build` from `TripRoundScreen.tsx` (lines 202-245) into `roundSavePatch`, unchanged in behavior. `teamCompEdits = competitive && !!localCompetitionType.team`; `strokesComp = teamCompEdits && teamWinOf(latest).by !== "points"`. `roundSaveDefaults` mirrors the screen's `useState` initializers (lines 90-104): `comp = compFormats[key] ?? defaultRoundComp(players)`, `inComp = !key || compRounds[key] !== false`, `skins = !!key && skinsOn === true && skinsRounds[key] !== false`, `drive`/`pin` from `sideGameOnRound`.

- [ ] **Step 4: Run** the test file. Expected: PASS.

- [ ] **Step 5: Make the app use it.** In `TripRoundScreen.tsx`, `build(latest)` becomes a call to `roundSavePatch(latest, basis, {...})` that sets `target`, `savedValues` and `noRoom` from the result exactly as before; the five `useState` initializers call `roundSaveDefaults`. No other change to the screen.

- [ ] **Step 6: Verify the app.** Run `npm test` and `npm run typecheck` in `mobile/`. Expected: both pass, same test count as before.

- [ ] **Step 7: Commit** `lib/platform/tripRoundSave.ts`, its test and `TripRoundScreen.tsx`: "Trip rounds: one shared save patch for app and website".

---

### Task 2: The setup save says why it refused

**Files:**
- Create: `lib/platform/setupSaveReply.ts`
- Test: `lib/platform/setupSaveReply.test.ts`
- Modify: `app/api/golf-trips/[tripId]/setup/route.ts` (the three refusal returns at lines 39, 45 and 55)

**Interfaces:**
- Produces:

```ts
export type SetupRefusalCode = "conflict" | "locked" | "forbidden";
/** The reply for a database error from save_golf_trip_setup. */
export function setupDatabaseRefusal(pgCode: string | undefined, message: string): { status: number; body: { error: string; code?: SetupRefusalCode } };
/** How a caller should treat any reply from PUT /setup. */
export type SetupSaveOutcome = { kind: "saved"; revision: number } | { kind: "conflict" | "locked" | "refused" | "signed-out" | "failed"; message: string };
export function readSetupSaveReply(status: number, body: { ok?: boolean; revision?: number; error?: string; code?: string } | null): SetupSaveOutcome;
```

- [ ] **Step 1: Write the failing tests.**

```ts
test("an out-of-date revision is a conflict", () => assert.deepEqual(setupDatabaseRefusal("40001", "Trip setup changed."), { status: 409, body: { error: "Trip setup changed.", code: "conflict" } }));
test("not allowed is forbidden", () => assert.deepEqual(setupDatabaseRefusal("42501", "No."), { status: 403, body: { error: "No.", code: "forbidden" } }));
test("a bad value keeps its message, no code", () => assert.deepEqual(setupDatabaseRefusal("22023", "Bad."), { status: 400, body: { error: "Bad." } }));
test("anything else hides the database message", () => assert.deepEqual(setupDatabaseRefusal("XX000", "secret"), { status: 400, body: { error: "Couldn't save trip settings." } }));
test("reading replies", () => {
  assert.deepEqual(readSetupSaveReply(200, { ok: true, revision: 8 }), { kind: "saved", revision: 8 });
  assert.equal(readSetupSaveReply(409, { error: "x", code: "conflict" }).kind, "conflict");
  assert.equal(readSetupSaveReply(409, { error: "Teams are locked.", code: "locked" }).kind, "locked");
  assert.equal(readSetupSaveReply(409, { error: "old server" }).kind, "refused");          // a 409 with no code is shown as a refusal, never as a conflict
  assert.deepEqual(readSetupSaveReply(401, { error: "Trip not found." }), { kind: "signed-out", message: "Sign in again to save." });
  assert.equal(readSetupSaveReply(403, { error: "Only the organizer or a co-organizer can change trip setup." }).kind, "refused");
  assert.equal(readSetupSaveReply(0, null).kind, "failed");
  assert.equal(readSetupSaveReply(200, { ok: true }).kind, "failed");                      // saved without a revision can't be trusted
});
```

- [ ] **Step 2: Run** `npx tsx --test lib/platform/setupSaveReply.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement both functions.** `failed` message: "Couldn't save. Check your connection and try again."
- [ ] **Step 4: Use it in the route.** Lines 39 and 45 add `code: "locked"` to their JSON. Line 55 returns `setupDatabaseRefusal(error.code, error.message)`. Statuses and `error` strings stay exactly as they are today.
- [ ] **Step 5: Run** the test file and `npx tsc --noEmit -p .`. Expected: PASS, no new errors.
- [ ] **Step 6: Commit:** "Trip setup save: refusal codes (conflict, locked, forbidden)".

---

### Task 3: HQ's look usable outside HQ, with the Maroon Masters mod

**Files:**
- Modify: `components/admin/hq/hq.module.css` (line 1 and line 2 only: the `.shell` variable block and the `.shell *` resets)

**Interfaces:**
- Produces: class `look` in `hq.module.css`. Any element with `className={hq.look}` gets HQ's variables, background `#f7f8f4`, ink color, Barlow 14px and HQ's resets, without HQ's `display:flex; min-height:100dvh`. `data-mod="maroon-masters"` on that element sets `--hq-green:#500001`.

- [ ] **Step 1:** Split line 1 so the variables, background, color, font and `isolation` apply to `.shell,.look`, and only `display:flex;min-height:100dvh` stays on `.shell` alone. Change each `.shell <selector>` reset on line 2 to `:is(.shell,.look) <selector>`. Add `.look[data-mod="maroon-masters"]{--hq-green:#500001}`. Change nothing else in the file.
- [ ] **Step 2: Verify HQ is untouched.** `git diff --stat components/admin/hq/hq.module.css` shows only lines 1-2 changed; `npx tsc --noEmit -p .` passes; open `http://localhost:3001/admin/hq` if signed in as an admin and confirm it looks the same (otherwise note "HQ not visually checked: needs an admin login" in the task report).
- [ ] **Step 3: Commit:** "HQ look: shell-free entry class + Maroon Masters mod color".

---

### Task 4: The schedule as rows (pure)

**Files:**
- Create: `lib/website/tripSchedule.ts`
- Test: `lib/website/tripSchedule.test.ts`

**Interfaces:**
- Consumes: `tripSchedule`, `ScheduleSlot`; `roundLocks`, `RoundLocks`; `roundFormatLine` (`lib/platform/tripTeeSheet.ts`); `courseDisplayName` (`lib/platform/courseDisplayName.ts`); `daysWithRoom`; `TripRoundScoring` (`lib/platform/tripScoring.ts`); `groupStarted` (same file).
- Produces:

```ts
export type RoundTag = "Needs a course" | "Needs a tee box" | "Ready" | "Live" | "Played";
export type ScheduleRow = {
  key: string; number: number; day: number; date: string;
  /** Shown name; null when no course is picked ("Course not picked yet"). */
  course: string | null; courseRef: string | null; place: string | null; par: number | null;
  tee: string | null; yards: number | null; rating: number | null; slope: number | null;
  teeTimes: string[]; startHole: 1 | 10; format: string | null;
  tag: RoundTag; locks: RoundLocks;
};
export type ScheduleDayRows = { index: number; date: string; rows: ScheduleRow[] };
/** `scoring`: today's rounds by round number. `yards`: total yards of each round's picked tee, by slot key. */
export function scheduleRows(values: Record<string, unknown>, basis: SetupBasis, today: string, scoring: Record<number, TripRoundScoring | null>, yards: Record<string, number | null>): { days: ScheduleDayRows[]; canAdd: boolean; count: number };
/** Where round `open` is after `removed` was deleted: its new key, or null if it was the one removed. */
export function followRound(open: string | null, removed: string): string | null;
/** Picking a course in the panel: keeps the tee if the new course has one with the same name, else the first tee, else null. */
export function teeAfterCourseChange(tee: string | null, teeNames: string[]): string | null;
/** A tee time as the panel shows it, from the stored "HH:MM" (24h): "1:00 PM". Unparseable text is returned as is. */
export function showTeeTime(stored: string): string;
```

Tag priority: no picked course → "Needs a course"; no tee → "Needs a tee box"; `date < today` → "Played"; `date === today` and any group started → "Live"; else "Ready". A hand-typed course (no ref) with no tee is "Needs a tee box".

- [ ] **Step 1: Write the failing tests.**

```ts
test("no golf days: nothing to show, nothing to add", () => { /* basis startDate===endDate, values { golfOnArrival:false } → { days: [], canAdd: false, count: 0 } */ });
test("rows carry course, tee, yards, par, times, start hole and format", () => { /* one fully set round; course name goes through courseDisplayName */ });
test("tags", () => { /* five rounds, one per tag, asserting the priority above */ });
test("a played round is locked with the app's reason; an unlocked one is not", () => { /* locks.round true, reason "This round has been played, so it's locked."; with unlockedRounds[key] → locks.round false, locks.unlocked true */ });
test("canAdd is false when every day has two rounds", () => {});
test("followRound", () => { assert.equal(followRound("1-1", "1-0"), "1-0"); assert.equal(followRound("1-0", "1-0"), null); assert.equal(followRound("2-0", "1-0"), "2-0"); assert.equal(followRound(null, "1-0"), null); });
test("teeAfterCourseChange", () => { assert.equal(teeAfterCourseChange("White", ["Blue", "White"]), "White"); assert.equal(teeAfterCourseChange("White", ["Blue"]), "Blue"); assert.equal(teeAfterCourseChange("White", []), null); });
test("showTeeTime", () => { assert.equal(showTeeTime("13:00"), "1:00 PM"); assert.equal(showTeeTime("08:10"), "8:10 AM"); assert.equal(showTeeTime("noon-ish"), "noon-ish"); });
```

Before writing `showTeeTime`, check how `teeTimes` strings are actually stored (read `AddDateTime` use in `mobile/src/components/trips/TripRoundScreen.tsx` and one real value in `lib/dev/sampleLive.ts`); if they are stored already formatted, `showTeeTime` returns them unchanged and the test values change to match. Record what you found in the function's comment.

- [ ] **Step 2: Run** `npx tsx --test lib/website/tripSchedule.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit:** "Website trip schedule: rows, tags and panel helpers".

---

### Task 5: Load what the page needs

**Files:**
- Modify: `lib/website/tripDashboard.ts`
- Test: `lib/website/tripDashboard.test.ts` (create, for the pure helper only)

**Interfaces:**
- Consumes: `loadSavedTripSetup` (already imported), `setupForViewer`, `canEditTripSetup` (`lib/platform/golfTripCoOrganizersServer.ts`), `getTripRoundScoring`, `tripModForCode` (`lib/platform/tripMods.ts`), `tripSchedule`.
- Produces, added to `WebsiteTrip`:

```ts
role: "organizer" | "co-organizer" | "player";
/** The viewer may save the schedule (organizer or co-organizer). */
canEdit: boolean;
setup: TripSetupSnapshot;                       // values, revision, basis, available
/** Today's rounds' scoring, by round number, for locks and the Live tag. */
scoring: Record<number, TripRoundScoring | null>;
/** Total yards of each round's picked tee, by slot key; null when unknown. */
teeYards: Record<string, number | null>;
mod: "maroon-masters" | null;
players: number;                                // accepted members
```

and one pure export: `export function todaysRounds(values: Record<string, unknown>, basis: SetupBasis, today: string): number[]` (the round numbers dated `today`).

- [ ] **Step 1: Write the failing test** for `todaysRounds`: a trip with two rounds today and one tomorrow returns the two round numbers; a trip with none returns `[]`.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement.** `role` from `viewer.isOrganizer`, else `canEdit` → "co-organizer", else "player". `scoring` loads only `todaysRounds` (at most 2 calls). `teeYards`: for each slot with a picked course `ref` and a tee, look up the tee's total yards with the same server function `GET /api/courses/[ref]` uses (read `app/api/courses/[ref]/route.ts` to find it; call the lib function directly, never fetch your own API from the server); each distinct course is looked up once, and a failed lookup gives `null`, never a failed page. `mod` from `tripModForCode(trip.trip.trip_code)`. The sample trip gets `canEdit: true`, `role: "organizer"`, the sample's own setup snapshot (`initialSetup` from `lib/platform/savedTripSetup.ts` if the sample has none), `scoring: {}`, `teeYards: {}`.
- [ ] **Step 4: Run** the test and `npx tsc --noEmit -p .`. Expected: PASS; the only new type errors are in `WebsiteTripDashboard.tsx` if it constructs `WebsiteTrip` (it does not).
- [ ] **Step 5: Commit:** "Website trip loader: setup snapshot, role, locks input, tee yards, mod".

---

### Task 6: The page's save hook

**Files:**
- Create: `lib/website/useTripSetupSave.ts`
- Test: `lib/website/tripSetupSaver.test.ts`
- Create: `lib/website/tripSetupSaver.ts` (the testable core, no React)

**Interfaces:**
- Consumes: `readSetupSaveReply`, `SetupSaveOutcome` (Task 2); `setupEncode`, `setupDecode`, `TripSetupSnapshot`.
- Produces:

```ts
// tripSetupSaver.ts
export type Saver = {
  values(): Record<string, unknown>; revision(): number; busy(): boolean; stopped(): boolean;
  /** Builds a patch from the latest values and saves latest + patch. A second call while one is running returns { kind: "busy" }. */
  save(build: (latest: Record<string, unknown>) => Record<string, unknown> | null): Promise<SetupSaveOutcome | { kind: "busy" } | { kind: "nothing" }>;
  /** Re-reads the server. Skipped while saving. Returns true when the values changed. */
  refresh(): Promise<boolean>;
};
export function createSaver(opts: { tripId: string; snapshot: TripSetupSnapshot; send: (url: string, init?: RequestInit) => Promise<{ status: number; body: any }>; local?: boolean; onChange: () => void }): Saver;
// useTripSetupSave.ts
export function useTripSetupSave(tripId: string, snapshot: TripSetupSnapshot, local: boolean): { values: Record<string, unknown>; busy: boolean; stopped: boolean; save: Saver["save"]; refresh: Saver["refresh"] };
```

Rules: body is `JSON.stringify({ values, revision, writeId: crypto.randomUUID() }, setupEncode)`. On `saved`, keep the new values and revision. On `conflict`, set `stopped` (no further saves until the page reloads). On anything else, keep the old values and revision and stay usable. `local: true` (the sample trip) applies the patch in memory, bumps the revision, and sends nothing. The hook calls `refresh` every 60 000 ms while `document.visibilityState === "visible"` and on window `focus`, never while `busy` or `stopped`.

- [ ] **Step 1: Write the failing tests** against `createSaver` with a fake `send`.

```ts
test("a save sends latest + patch with the current revision, then keeps the new revision", async () => {});
test("two saves at once: the second is refused as busy and send is called once", async () => {});   // Review Focus 5
test("a conflict stops the saver: later saves send nothing", async () => {});
test("a locked or refused reply keeps the old values and revision and can save again", async () => {});
test("a 401 reports signed-out with 'Sign in again to save.' and keeps the old values", async () => {});  // Review Focus 4
test("a thrown send reports failed", async () => {});
test("build returning null sends nothing and reports nothing", async () => {});
test("local mode never calls send and applies the patch", async () => {});
test("refresh replaces values and revision, and is skipped while a save is running", async () => {});
test("a Set in the values survives the round trip (setupEncode / setupDecode)", async () => {});
```

- [ ] **Step 2: Run** `npx tsx --test lib/website/tripSetupSaver.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `createSaver`, then the hook** as a thin wrapper (`useRef` for the saver, `useSyncExternalStore` or a counter state bumped by `onChange`, the interval and focus listener in one effect).
- [ ] **Step 4: Run.** Expected: PASS. `npx tsc --noEmit -p .` clean.
- [ ] **Step 5: Commit:** "Website trip: revision-checked setup save hook".

---

### Task 7: The trip page in the HQ look

**Files:**
- Modify: `components/website/WebsiteTripDashboard.tsx`, `components/website/TripDashboard.module.css`, `app/dashboard/trips/[tripId]/page.tsx`

**Interfaces:**
- Consumes: `hq.look` (Task 3); `Panel`, `Badge`, `EmptyState` (`components/admin/hq/HqUi.tsx`); HQ classes `crumbs`, `tabs`, `tab` (`components/admin/hq/courses/coursePage.module.css`), `pageTitle`, `button`, `notice` (`hq.module.css`); the new `WebsiteTrip` fields (Task 5).
- Produces: `WebsiteTripDashboard({ data, sampleQuery, tab, round }: { data: WebsiteTrip; sampleQuery: string; tab: TripTab; round: string | null })`, `export type TripTab = "schedule" | "competition" | "players" | "organizer"`, and a slot where Task 8 mounts `<TripScheduleTab>`.

- [ ] **Step 1: Page reads the address.** `page.tsx` reads `searchParams.tab` (one of the four, default `"schedule"`; `"organizer"` falls back to `"schedule"` when `!data.isOrganizer`) and `searchParams.round` (kept only if it matches `/^\d+-\d+$/`), and passes both down.
- [ ] **Step 2: Rebuild the frame.** Inside `DashboardShell` (unchanged), one wrapper `<div className={hq.look} data-mod={data.mod ?? undefined}>` holding: crumbs ("Golf trips" linking to `/dashboard/trips` then the trip name); the title in `hq.pageTitle`; one facts line (destination, dates, "12 players", each its own `<span>`, no `·`); a `Badge` reading Organizer (gold), Co-organizer (gold) or Player (neutral); an "Open in the app" `hq.button` linking to `/#download`.
- [ ] **Step 3: Tabs.** HQ `tabs`/`tab` with a `<small>` status line: Golf Schedule ("4 rounds" / "No rounds yet"), Competition ("Live board"), Players ("12 joined"), Organizer (organizers only, "3 invites waiting" or blank). Tabs are `<Link>`s that set `?tab=` and keep `?sample=1`; `role="tablist"`, `aria-selected` on the open one.
- [ ] **Step 4: Move the three existing tabs into `Panel`s** with the same content they have today (Competition keeps `LiveTvBoard` in its frame and `GolfTripStats` beside it; Players keeps the avatar list; Organizer keeps its note). `WebsiteTripMessage` uses `hq.look` and `EmptyState`.
- [ ] **Step 5: Strip `TripDashboard.module.css`** to what is still used (the Competition grid and frame, the member list). Delete the maroon hero, the old tabs and the rounded card rules.
- [ ] **Step 6: Verify in the browser.** With `npm run dev` running, open `http://localhost:3001/dashboard/trips/<any id>?sample=1`. Expected: light HQ page, green accents, four tabs with status lines, each tab opens and survives a reload, no console errors. Screenshot each tab to `out/trip-dashboard/`.
- [ ] **Step 7: Commit:** "Website trip page: HQ layout, tabs in the address, Maroon Masters mod".

---

### Task 8: The Golf Schedule table and the read-only round panel

**Files:**
- Create: `components/website/trip/TripScheduleTab.tsx`, `components/website/trip/TripRoundPanel.tsx`, `components/website/trip/tripSchedule.module.css`
- Modify: `components/website/WebsiteTripDashboard.tsx` (mount the tab)

**Interfaces:**
- Consumes: `scheduleRows`, `ScheduleRow`, `showTeeTime` (Task 4); `useTripSetupSave` (Task 6); HQ classes `table`, `numeric`, `empty` (`hq.module.css`), `workspace`, `sidePanel`, `teeDot` (`coursePage.module.css`); `teeColor` (`components/admin/hq/courses/ScorecardTab.tsx`).
- Produces: `TripScheduleTab({ data, round, sampleQuery }: { data: WebsiteTrip; round: string | null; sampleQuery: string })` and `TripRoundPanel({ row, editable, ...})` whose editing props Task 9 fills in.

- [ ] **Step 1: The table.** A `Panel` titled "Golf Schedule" (action: "+ Add round", shown only when `data.canEdit && setup.available && canAdd`). One HQ `table`; each day is a header row with the date written "Thu Feb 4"; each round row shows number, course (or "Course not picked yet"), tee with `teeDot` colored by `teeColor`, yards with thousands separator, par, tee times through `showTeeTime` joined by spaces, format, and a `Badge` for the tag (Ready green, Live red, Played neutral, Needs a course / Needs a tee box gold) plus a neutral "Locked" badge with `title={locks.reason}` when `locks.round`. A row is a link that sets `?round=<key>`; the open row has `aria-current="true"`.
- [ ] **Step 2: Empty and unavailable states.** No rounds: `EmptyState` "No rounds yet." with "Add the first round to start the schedule." for editors and "The organizer hasn't added rounds yet." for players. `!setup.available`: an HQ `notice` "This trip's settings can't be saved on this database yet, so the schedule is view-only."
- [ ] **Step 3: The panel, read-only.** HQ `sidePanel` titled "Round N": course name and place, tee box with dot, yards, par, rating and slope when known, day, tee times, "Starts on hole 1" or 10, format, and the lock reason when locked. When no round is open, the panel reads "Pick a round to see its details."
- [ ] **Step 4: Narrow screens.** Below 1150px the panel drops under the table (HQ's `workspace` breakpoint).
- [ ] **Step 5: Verify in the browser** on the sample trip: rows match the sample's rounds, clicking a row opens it and the address carries `round=`, reload keeps it, no console errors. Screenshot to `out/trip-dashboard/schedule.png`.
- [ ] **Step 6: Commit:** "Website trip: Golf Schedule table and round panel (view)".

---

### Task 9: Editing a round

**Files:**
- Modify: `components/website/trip/TripRoundPanel.tsx`, `components/website/trip/TripScheduleTab.tsx`, `components/website/trip/tripSchedule.module.css`
- Create: `components/website/trip/CoursePicker.tsx`

**Interfaces:**
- Consumes: `roundSavePatch`, `roundSaveDefaults`, `RoundSaveInput` (Task 1); `removeRoundSlot`, `daysWithRoom`; `followRound`, `teeAfterCourseChange` (Task 4); `save`, `refresh`, `busy`, `stopped` (Task 6); routes `GET /api/courses/search?q=`, `GET /api/courses/<ref>`, `GET /api/rounds/course/<ref>`, `POST /api/golf-trips/<id>/round-pars`; HQ classes `filters`, `filterInput`, `hits` (`courses/courses.module.css`), `savedLine`, `confirm`, `notice`, `segmented`, `button`, `primary`.
- Produces: nothing later tasks use.

- [ ] **Step 1: The draft.** Opening a round (or Add round, which opens `?round=new`) seeds a draft `{ day, course, tee, teeTimes, startHole }` from the row, or for a new round `{ day: daysWithRoom(...)[0].index, course: null, tee: null, teeTimes: [], startHole: 1 }`. `dirty` = draft differs from how it opened (a new round is dirty once it has a course). The panel header shows `savedLine`: "Unsaved changes" (waiting), "Saving…" (saving) or "All changes saved" (saved).
- [ ] **Step 2: Course.** `CoursePicker`: a text field and a Search button (search runs on the button or Enter, at least 2 letters), results as `hits` buttons with name and place, "No courses found." when empty, "Couldn't search. Try again." on failure. Picking one loads `/api/courses/<ref>` and `/api/rounds/course/<ref>` together (as `TripRoundScreen.loadCourse` does), sets the draft course, and sets the tee with `teeAfterCourseChange`. An existing round shows its course with a "Change course" button that reopens the picker.
- [ ] **Step 3: Tee box.** A table of the course's tee sets: dot, name, total yards, rating, slope; a radio per row. No tee sets: "This course has no tee boxes listed." A course with no `ref` (typed by hand in the app): "Set this round's pars in the app." and no tee table.
- [ ] **Step 4: Day, tee times, start hole.** Day: a `<select>` of this round's own day plus `daysWithRoom`. Tee times: a list with a native `<input type="time">` and Add (stored in the same form the app stores, as found in Task 4), Remove on each, Add hidden at 16. Starts on: HQ `segmented` 1 / 10. A tee time whose group has started (`locks.tee(i)`) is shown but not editable.
- [ ] **Step 5: Save round.** Enabled when dirty, a course is picked, not locked, not busy, not stopped. It calls `save((latest) => roundSavePatch(latest, basis, { ...draft, key, competitive, players: data.players, ...roundSaveDefaults(latest, key, data.players) })?.patch ?? null)` where `competitive` is `!!(localCompetitionType?.individual || localCompetitionType?.team)`. A null patch shows "That day already has 2 rounds. Pick another day." Then, if the course or tee changed (always for a new round) and the course has a scorecard of 18 pars: `POST round-pars` with `{ action: "confirm", round: <number from tripSchedule after the save>, source: "course", pars }`; on 409 retry once with `source: "manual"` (the app's rule). If pars still fail: notice "The round saved, but its pars didn't: <server sentence>." After a successful save the address moves to the round's real key, the draft resets, and `router.refresh()` re-runs the server loader so the table's yards and lock inputs are fresh. The save hook keeps its own values across that refresh: it adopts a new `snapshot` prop only when its `revision` is higher than the one it holds. Until the refresh lands, the row shows the yards the panel already loaded for the picked tee.
- [ ] **Step 6: Outcomes.** `conflict`: a `notice` "This trip was changed on another device." with a **Reload** button (`location.reload()`); all fields disabled. `locked` / `refused`: the server's sentence in a `notice`; draft kept. `signed-out` and `failed`: their message in a `notice`; draft kept.
- [ ] **Step 7: Throw away, Remove, Unlock.** "Throw away changes" resets the draft. "Remove round" (hidden when `locks.round || locks.lockable`, the app's rule) opens HQ `confirm` "Remove Round N? Later rounds that day move up." and saves `removeRoundSlot(latest, basis, key)`; on success the open round becomes `followRound(open, key)`; on refusal show the server's sentence. When `locks.lockable`: a button "Unlock to edit" saving `{ unlockedRounds: { ...latest.unlockedRounds, [key]: true } }`, or "Lock again" saving `false`.
- [ ] **Step 8: Don't lose a draft.** Clicking another round, another tab or Add round while dirty opens `confirm` "Leave this round without saving?" (Keep editing / Leave). A `beforeunload` listener is active while dirty or busy.
- [ ] **Step 9: Players.** With `!data.canEdit`, none of the controls above render (the Task 8 read-only panel).
- [ ] **Step 10: Verify in the browser** on the sample trip (`?sample=1`, in-memory saves): add a round on a day with room, pick a course from a real search, pick a tee, add two tee times, start on 10, Save round; the row appears with those values. Change its tee; save. Remove it. Open a round and change a field, then click another row: the leave question appears. No console errors. Screenshot the panel to `out/trip-dashboard/round-panel.png`.
- [ ] **Step 11: Commit:** "Website trip: add, edit and remove rounds on the desktop".

---

### Task 10: Whole-page check and notes

**Files:**
- Create: `components/website/trip/tripDashboard.browser.mjs` (Playwright, same style as `components/courseKit/tournament.browser.mjs`)
- Modify: `project_specs.md` (the "Website trip dashboard, part 1" entry near the end), `docs/architecture/app-first.md` (nothing to change unless a rule was bent; say so in the report)

- [ ] **Step 1: Browser run.** The script opens the sample trip, checks the four tabs, adds, edits and removes a round as in Task 9 Step 10, asserts the table text after each step, and fails on any console error or page error. Run: `node components/website/trip/tripDashboard.browser.mjs`. Expected: exits 0.
- [ ] **Step 2: Everything else.** `npm test` (root), `npm test` and `npm run typecheck` in `mobile/`, `npx tsc --noEmit -p .`, `npx eslint` on every file this plan created or changed. Expected: all pass with no new warnings.
- [ ] **Step 3: Real-trip check list for the owner** (cannot be automated; write it into the report in plain words): the six "Done looks like" checks from the spec that need a real trip and a phone, and whether `golf_trip_setup_round_edits.sql` and `golf_trip_co_organizer_schedule.sql` have been run.
- [ ] **Step 4: Update `project_specs.md`:** mark the entry BUILT with the date, "not checked on a real trip", "needs a website deploy; no new SQL", and list what was left out (the spec's "Not in this work").
- [ ] **Step 5: Commit:** "Website trip dashboard part 1: browser check and notes".
