# Scoring: One System, Parts 1 to 4 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make attesting visible and binding on the round sheet (green / red / grey per hole, both rows green to submit), let a round start on any hole, pick the public watch round without a clock, and get the trip scoring tests green.

**Architecture:** Pure rules live in `lib/platform` with tests; the shared `ScoringSheet` learns one generic `holeStatus` prop and stays free of trip or Play words; `TripScoringSheet` and the Play round screen each feed that prop from data they already hold. The server submit check gains the attest column in a new SQL file.

**Tech Stack:** Expo / React Native (`mobile/`), Next.js + Supabase (repo root), TypeScript, `tsx --test` (node:test).

**Spec:** `docs/superpowers/specs/2026-12-30-scoring-one-system-design.md` (approved by owner 2026-12-30). Read it first.

## Global Constraints

- One scorecard: UI changes only in `ScoringSheet.tsx`, `RoundSummaryPage.tsx` and the shared `Scorecard` (`TripPlayerCard.tsx`). No second scorecard.
- The round sheet flow does not change: holes start at par, Submit Hole, last hole opens Round Summary, Submit Round asks "Are You Sure?".
- Fixed layout: status colours never change the size of any box.
- Owner UI rules: Spectral font (`fonts.*` from `~/lib/theme.ts`), 16px gutter (`gutter`), never the "·" separator in new text, "E" for even par, never the word "crew".
- Every new `Scorecard` / `ScoringSheet` / `RoundSummaryPage` prop is optional; with it missing the screen renders exactly as today.
- No pick up / concede / max score. Tourneys and Leagues are not touched.
- Another session has uncommitted edits in `project_specs.md` and `lib/platform/tripRoundSave.test.ts`. Never stage or edit `tripRoundSave.test.ts`. Only append to `project_specs.md`. Stage files by name, never `git add -A`.
- Repo-wide globs time out: search inside `mobile/src`, `lib`, `app`, `supabase`. Never read all of `project_specs.md`.
- Test commands: root `npx tsx --test <file>`; mobile `cd mobile && npx tsx --test <file>`; types `npx tsc --noEmit` (root) and `cd mobile && npm run typecheck`.
- Commit after each task only if the owner has allowed commits for this work; otherwise leave changes uncommitted and say so.

## Review Focus

1. My attestee has already submitted their card: my attest row must be green (their locked card matched mine), never grey, and I can submit. (Task 4 test.)
2. A 9-hole Play round: only the holes in range are judged; the unplayed nine never blocks Submit Round or shows a colour. (Task 4 test.)
3. A score saved on the phone but not sent (offline): the hole is grey and Submit Round stays locked, even when the last known server numbers match. (Task 4 test.)
4. Start hole 18, and reopening the app mid-round on a shotgun start: the order is 18, 1..17 and the sheet opens on the first unscored hole in that order, not hole 1. (Task 1 test.)
5. The new SQL file has not been run: submitting still works through the old function and nothing errors. (Task 7 check.)
6. A watch code for a trip with no started round and no scores: the page shows round 1's groups, no crash. (Task 8 test.)

---

### Task 1: One play order for any starting hole

**Files:**
- Modify: `lib/platform/personalRound.ts:71,102-106`
- Modify: `lib/platform/tripPress.ts:43` (delete its own `playOrder`, import the shared one)
- Modify (widen 1 | 10 to any hole 1 to 18): `lib/platform/savedTripSetup.ts:80`, `lib/platform/tripRoundSave.ts:25`, `lib/platform/roundSetupForm.ts:99,202`
- Test: `lib/platform/personalRound.test.ts` (create if missing; if a test file for `playOrder` already exists, add there)

**Interfaces:**
- Produces: `playOrder(range: [number, number], startHole: number | undefined): number[]` (0-based hole indexes, unchanged name and file). `export type StartHole = number` documented as 1 to 18; `export const validStartHole = (v: unknown): v is number` (integer 1 to 18). `PersonalRoundSetup.startHole?: number`.

- [ ] **Step 1: Write the failing tests**

```ts
test("playOrder: any start hole on 18", () => {
  assert.deepEqual(playOrder([0, 18], undefined), [...Array(18).keys()]);
  assert.deepEqual(playOrder([0, 18], 1), [...Array(18).keys()]);
  assert.deepEqual(playOrder([0, 18], 10).slice(0, 3), [9, 10, 11]);
  assert.deepEqual(playOrder([0, 18], 10).at(-1), 8);
  assert.deepEqual(playOrder([0, 18], 7), [6,7,8,9,10,11,12,13,14,15,16,17,0,1,2,3,4,5]);
  assert.deepEqual(playOrder([0, 18], 18), [17, ...Array(17).keys()]);
});
test("playOrder: a 9-hole round ignores the start hole", () => {
  assert.deepEqual(playOrder([0, 9], 7), [0,1,2,3,4,5,6,7,8]);
  assert.deepEqual(playOrder([9, 18], 10), [9,10,11,12,13,14,15,16,17]);
});
test("playOrder: a bad start hole plays 1 to 18", () => {
  assert.deepEqual(playOrder([0, 18], 0), [...Array(18).keys()]);
  assert.deepEqual(playOrder([0, 18], 19), [...Array(18).keys()]);
});
test("validStartHole", () => {
  assert.equal(validStartHole(7), true); assert.equal(validStartHole(18), true);
  assert.equal(validStartHole(0), false); assert.equal(validStartHole(1.5), false); assert.equal(validStartHole("7"), false);
});
```

- [ ] **Step 2: Run, expect FAIL** (`npx tsx --test lib/platform/personalRound.test.ts`)
- [ ] **Step 3: Implement.** `playOrder` rotates only when the range is `[0, 18]` and the start hole is valid. `tripPress.ts` keeps its 1-based behaviour by mapping the shared result (`playOrder([0,18], startHole).map(i => i + 1)`); its existing tests must still pass unchanged.
- [ ] **Step 4: Widen the three validators** listed above to accept any integer 1 to 18. Update or add one assertion in each file's existing test that hole 7 is accepted and hole 19 is refused.
- [ ] **Step 5: Run** the tests of every touched file plus `lib/platform/tripPress.test.ts`, `roundBoard`, `liveRoundSources`. Expect PASS. Root `npx tsc --noEmit` clean for touched files.
- [ ] **Step 6: Commit** (if allowed): `feat(scoring): any starting hole in play order`

### Task 2: Round setup copies its start hole to every group not yet started

**Files:**
- Modify: `lib/platform/tripScoringServer.ts:73-97`
- Create: pure helper in `lib/platform/tripScoring.ts`
- Test: `lib/platform/tripScoring.test.ts` (existing file for that module; add there)

**Interfaces:**
- Produces: `groupFollowsRoundStart(input: { groupHole: number; roundHole: number | undefined; started: boolean; scored: boolean }): boolean`

- [ ] **Step 1: Failing tests**

```ts
test("groupFollowsRoundStart", () => {
  const f = groupFollowsRoundStart;
  assert.equal(f({ groupHole: 1, roundHole: 7, started: false, scored: false }), true);
  assert.equal(f({ groupHole: 7, roundHole: 1, started: false, scored: false }), true);   // back to hole 1
  assert.equal(f({ groupHole: 7, roundHole: 7, started: false, scored: false }), false);  // already there
  assert.equal(f({ groupHole: 1, roundHole: 7, started: true, scored: false }), false);
  assert.equal(f({ groupHole: 1, roundHole: 7, started: false, scored: true }), false);
  assert.equal(f({ groupHole: 10, roundHole: undefined, started: false, scored: false }), false);
  assert.equal(f({ groupHole: 1, roundHole: 19, started: false, scored: false }), false);
});
```

- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement** the helper (uses `validStartHole` from Task 1) and use it in `withRoundStartHole` in place of the `hole !== 1 && hole !== 10` and `now !== 1 && now !== 10` conditions. Rewrite the function's comment: the round's choice wins for every group that has not started or scored; a per-group hole set through the `start-hole` route is overwritten until that group starts.
- [ ] **Step 4: Run** `lib/platform/tripScoring.test.ts`. Expect PASS.
- [ ] **Step 5: Commit**: `feat(trips): round start hole reaches every unstarted group`

### Task 3: Starting Hole choice: Hole 1, Hole 10, Shotgun

**Files:**
- Create: `mobile/src/components/setup/StartHoleChoice.tsx`
- Create: `mobile/src/lib/startHoleChoice.ts`, test `mobile/src/lib/startHoleChoice.test.ts`
- Modify: `mobile/src/components/setup/RoundSetupTop.tsx:171-217` (Play)
- Modify: `mobile/src/components/trips/TripRoundScreen.tsx:93,317,425-427` (Trips)
- Modify: `mobile/src/components/round/RoundSettings.tsx:80,96`
- Modify: `mobile/src/components/trips/TripScoringSheet.tsx:215` (pass `startHole`)

**Interfaces:**
- Consumes: `validStartHole`, `playOrder` (Task 1).
- Produces: `startChoiceOf(hole: number | undefined): "1" | "10" | "shotgun"` (1 or undefined → "1", 10 → "10", else "shotgun"); `stepShotgunHole(hole: number, by: 1 | -1): number` (wraps 18 → 1 and 1 → 18); `startHoleTitle(hole: number | undefined): string` → `"18 Holes | Starting Hole 7"`; component `<StartHoleChoice value={number} onChange={(hole: number) => void} disabled?={boolean} />`.

- [ ] **Step 1: Failing tests** for the three pure functions: `startChoiceOf(undefined) === "1"`, `startChoiceOf(10) === "10"`, `startChoiceOf(7) === "shotgun"`; `stepShotgunHole(18, 1) === 1`, `stepShotgunHole(1, -1) === 18`, `stepShotgunHole(7, 1) === 8`; `startHoleTitle(7) === "18 Holes | Starting Hole 7"`, `startHoleTitle(undefined) === "18 Holes | Starting Hole 1"`.
- [ ] **Step 2: Run, expect FAIL** (`cd mobile && npx tsx --test src/lib/startHoleChoice.test.ts`).
- [ ] **Step 3: Implement the pure functions; run, expect PASS.**
- [ ] **Step 4: Build `StartHoleChoice`.** Three options in the existing option-row style of the screen it sits in (radio rows with the gold check, as `TripRoundScreen.tsx:425-427`): "Hole 1", "Hole 10", "Shotgun" (reads "Shotgun, Hole 7" once a hole is set). Tapping Shotgun opens a small pop-up: minus button, the hole number, plus button, Done. The pop-up starts on the current hole when it is a shotgun hole, else on 2. Done calls `onChange(hole)`; closing without Done changes nothing. Use the app's existing small pop-up / sheet component already used on these screens (look at how `setSheet("holes")` content is presented) rather than a new modal style. Accessibility: `accessibilityRole="radio"` with `checked`; plus and minus have labels "Next hole" / "Previous hole".
- [ ] **Step 5: Use it in Play** (`RoundSetupTop`): replace the `WizardChoices` Starting Hole line; `startHole` / `onStartHole` props widen to `number`; keep the existing note for 10 and show for a shotgun hole N: "You'll play N through 18, then 1 through N-1." Only for 18-hole rounds, as now. Fix every caller's types (follow tsc).
- [ ] **Step 6: Use it in Trips** (`TripRoundScreen`): state becomes `number` read from `roundStartHoles[key]` when `validStartHole`, else 1; row title uses `startHoleTitle`; the saved patch already carries `startHole`.
- [ ] **Step 7: `RoundSettings.tsx:80,96`:** replace `setup.startHole === 10` with "start hole is set and is not 1" (`(setup.startHole ?? 1) !== 1`).
- [ ] **Step 8: Trips obey it.** In `TripScoringSheet`, find my group (`score.scoring.groups.find(g => g.players.some(p => p.profileId === profileId))`) and pass `startHole={myGroup?.startHole ?? 1}` to `ScoringSheet`. (`myGroup` is already computed further down at :169; move it above the return.)
- [ ] **Step 9: Verify.** `cd mobile && npm run typecheck` clean; mobile tests pass. Add "Start on hole 7" to the Play scoring simulator and the trip scoring simulator controls (Building blocks; find them via `mobile/src/app/dev/`), so the order 7..18, 1..6 and "Round Summary" on hole 6 can be seen.
- [ ] **Step 10: Commit**: `feat(setup): Shotgun starting hole`

### Task 4: Hole status rules (green / red / grey) and the both-green rule

**Files:**
- Create: `lib/platform/holeStatus.ts`, test `lib/platform/holeStatus.test.ts`
- Modify: `lib/platform/tripScoring.ts:343-368` (`tripCardCheck`), its tests
- Modify: `lib/platform/playAttest.ts` (add statuses), its tests

**Interfaces:**
- Produces:

```ts
export type HoleStatus = "agreed" | "mismatch" | "open";
/** One hole of one row. `sent` = my number for it is saved on the server (nothing queued or failed for that hole). */
export function attestStatus(mine: number | null, theirs: number | null, sent: boolean): HoleStatus;
/** No attesting: agreed = entered and sent. */
export function savedStatus(mine: number | null, sent: boolean): HoleStatus;
export type RowStatus = { holes: HoleStatus[]; /* 18 long; holes out of range are "open" and ignored */ mismatch: number[]; open: number[]; /* 1-based, in range only */ done: boolean };
export function rowStatus(statuses: HoleStatus[], range: [number, number]): RowStatus;
/** "Verified" | "Holes 6 and 14 don't match" | "Not finished: holes 3 and 4" */
export function rowStatusLine(row: RowStatus): { text: string; tone: "good" | "bad" | "quiet" };
```

- In `tripScoring.ts`: `tripCardCheck(seat, card, sync, attestationRequired = true, extra?: { pendingOwn?: number[]; pendingAttest?: number[]; attesteeOut?: boolean })` additionally returns `own: RowStatus` and `attest: RowStatus | null` (null when attesting is off, there is no attestee, or `attesteeOut`), and `ready` now also requires `attest === null || attest.done`.
- In `playAttest.ts`: `attestRows(round: AttestRound, me: string, myStrokes: (number | null)[]): { own: RowStatus; attest: RowStatus } | null`.

Rules:
- `attestStatus`: `mine === null || !sent || theirs === null` → "open"; equal → "agreed"; else "mismatch".
- Trip own row hole h: `attestStatus(card.holes[h], seat.attestedForMe[h], sync.connected && !pendingOwn.includes(h + 1))`. With attesting off: `savedStatus`.
- Trip attest row hole h: `attestStatus(card.opponentHoles[h], seat.attesteeOwn[h], sync.connected && !pendingAttest.includes(h + 1))`.
- A conflict (`sync.conflict`) makes nothing "agreed" on the conflicted holes; simplest correct rule: while `sync.conflict` is true every hole with a pending or conflicted op is "open" and `ready` is false (already the case through `verified`).
- `rowStatusLine`: good "Verified" when done; bad `Holes X and Y don't match` (use the existing `holesWords` wording, capitalised) when any mismatch; else quiet `Not finished: holes X and Y`. No "·" anywhere.

- [ ] **Step 1: Failing tests** in `holeStatus.test.ts`:

```ts
test("attestStatus", () => {
  assert.equal(attestStatus(4, 4, true), "agreed");
  assert.equal(attestStatus(4, 5, true), "mismatch");
  assert.equal(attestStatus(4, null, true), "open");   // other phone not in yet
  assert.equal(attestStatus(null, 4, true), "open");   // I have not entered it
  assert.equal(attestStatus(4, 4, false), "open");     // mine is not sent yet (Review Focus 3)
});
test("rowStatus only judges holes in range", () => {
  const s: HoleStatus[] = Array(18).fill("open"); for (let h = 0; h < 9; h++) s[h] = "agreed";
  assert.equal(rowStatus(s, [0, 9]).done, true);        // Review Focus 2
  assert.equal(rowStatus(s, [0, 18]).done, false);
  assert.deepEqual(rowStatus(s, [0, 18]).open.slice(0, 2), [10, 11]);
});
test("rowStatusLine", () => {
  const all: HoleStatus[] = Array(18).fill("agreed");
  assert.deepEqual(rowStatusLine(rowStatus(all, [0, 18])), { text: "Verified", tone: "good" });
  const bad = [...all]; bad[5] = "mismatch"; bad[13] = "mismatch";
  assert.deepEqual(rowStatusLine(rowStatus(bad, [0, 18])), { text: "Holes 6 and 14 don't match", tone: "bad" });
});
```

- [ ] **Step 2: Failing tests** in the `tripScoring` test file for `tripCardCheck` (build a seat with `myScoringSeat` from a small fixture, as the existing tests there do):
  - both rows equal on 18 holes, connected, nothing pending → `ready === true`, `own.done`, `attest.done`.
  - own row matches but my attest entry on hole 6 differs from my attestee's own → `ready === false`, `attest.mismatch` equals `[6]` (the new rule).
  - my attestee's `submittedAt` is set and entries equal → `attest.done === true`, `ready === true` (Review Focus 1).
  - `extra.attesteeOut === true` with a mismatching attest row → `attest === null`, `ready === true`.
  - `extra.pendingOwn = [3]` with otherwise matching numbers → `own.holes[2] === "open"`, `ready === false`.
  - `attestationRequired === false` → `attest === null`, own row uses saved status, `ready === true` when complete and sent.
- [ ] **Step 3: Failing tests** for `attestRows` in the `playAttest` test file: a matched 18-hole pair → both `done`; my copy of the partner differs on hole 4 → `attest.mismatch` `[4]`, `own.done` true; a front-nine round judged on 9 holes only.
- [ ] **Step 4: Run all three, expect FAIL. Implement. Run, expect PASS.** Existing `tripCardCheck` and `attestCheck` tests must still pass; where an old `tripCardCheck` test asserted `ready` with an unmatched attest column, update it and note the rule change in the test name.
- [ ] **Step 5: Fix the stale comments** at `tripScoring.ts:353-357` (attest column now blocks; holes start at par).
- [ ] **Step 6: Commit**: `feat(scoring): hole status rules and both-green submit`

### Task 5: The shared screens show status (Scorecard, Round Summary, hole chips)

**Files:**
- Modify: `mobile/src/components/trips/TripPlayerCard.tsx:641-690` (`Scorecard`)
- Modify: `mobile/src/components/round/RoundSummaryPage.tsx`
- Modify: `mobile/src/components/round/ScoringSheet.tsx` (props, chips at :281-291, bottom buttons at :367-384, summary at :349-355) and its styles file / `useScoringStyles`
- Test: `mobile/src/lib/holeSubmit.test.ts` (chip state helper)

**Interfaces:**
- Consumes: `HoleStatus`, `RowStatus`, `rowStatusLine` (Task 4).
- Produces:
  - `Scorecard` new optional props: `scoreLabel?: string` (replaces the "Score" row head), `status?: HoleStatus[]` (18 long, colours the score row's boxes), `extraRows?: { label: string; holes: (number | null)[]; status?: HoleStatus[] }[]` (drawn directly under the score row, same cells, with OUT / IN totals).
  - `ScoringSheet` new optional prop: `rows?: Record<string, RowStatus>` keyed by person key (`people[].key`).
  - `RoundSummaryPage` new optional prop: `rows?: Record<string, RowStatus>`.
  - In `holeSubmit.ts`: `chipStatus(rows: RowStatus[] , hole: number): "mismatch" | "agreed" | null` (mismatch if any row is mismatch on that hole; agreed if every row is agreed; else null).

- [ ] **Step 1: Failing test** for `chipStatus` (mismatch beats agreed; one row open → null; no rows → null). Run, FAIL, implement, PASS.
- [ ] **Step 2: `Scorecard`.** Add the three optional props. A status paints the score box: agreed = green, mismatch = red, open = grey, as a background tint or rim that does not change the cell's size (the cell style `scCell` keeps its width and height). Birdie circles / bogey squares (`ScoreMark`) stay on top. Pick colours from the theme (`~/lib/theme.ts`; there are existing good / bad colours used by `TripScoringSheet` styles `good` / `bad`), and check they read on `palette.darkBackground`. Row labels are cut to fit the head column (first name, upper case, `numberOfLines={1}`). With no new props passed, output is identical to today: confirm by reading every other `Scorecard` caller compiles untouched.
- [ ] **Step 3: `RoundSummaryPage`: one card.** Me as the score row (`scoreLabel` = "YOU"), every other person as an `extraRows` entry under it, my stats rows after. Name line above the card: my name and total as today; each extra person's total goes at the end of their row (OUT / IN cells) so no second name line is needed. Under the card, one status line per row when `rows` is given: `"Your card: " + line.text` and `"<First name>'s card: " + line.text`, coloured by `tone` (good green, bad red, quiet cream at 70%). When `rows` is missing, no status lines and no colours (today's behaviour, one card). The `notice` box, Keep Editing and Submit Round stay as they are.
- [ ] **Step 4: `ScoringSheet`.** Accept `rows`, pass to `RoundSummaryPage`. Hole chips: `chipStatus(Object.values(rows ?? {}), h)`: "mismatch" → red rim style (new `chipMismatch`, same size as `chipMissing`), "agreed" → green style (new `chipAgreed`); the existing `chipMissing`, `chipAlert`, `chipActive` keep working and `chipMissing` wins over `chipAgreed`. Add the state to the chip's `accessibilityLabel` (", scores match" / ", scores don't match").
- [ ] **Step 5: Round Summary button on every hole.** At :382 the secondary `button("Round Summary", …)` now shows whenever `!statsEdit && holeLabel !== "Round Summary"` (not only when locked or submitted). It only opens the summary (`setView("card")`); it never calls `submitHole`. Update the comment at :357. Check the two buttons fit on the smallest phone in the simulator's device views without pushing the hole content (fixed layout).
- [ ] **Step 6: Typecheck and mobile tests.** `cd mobile && npm run typecheck && npm test`. Expect clean / PASS.
- [ ] **Step 7: Commit**: `feat(round-sheet): status colours on the card, summary and hole chips`

### Task 6: Trips and Play feed the status

**Files:**
- Modify: `mobile/src/components/trips/TripScoringSheet.tsx:34-45,100-101,128-151,215-229`
- Modify: `mobile/src/app/rounds/[id].tsx:174-200` and where it renders `ScoringSheet`
- Modify: the Play and trip scoring simulators under `mobile/src/app/dev/` and `mobile/src/lib/mockScoringServer.ts` if it drives them

**Interfaces:**
- Consumes: `tripCardCheck(...).own / .attest` (Task 4), `attestRows` (Task 4), `ScoringSheet rows` (Task 5).

- [ ] **Step 1: Trips.** Build `extra` for `tripCardCheck`: `pendingOwn` / `pendingAttest` = hole numbers of ops in `score.ops` with `status` "pending" or "conflict" by `op.kind`; `attesteeOut` = my attestee is withdrawn. Find how a withdrawal reaches the app (`app/api/golf-trips/[tripId]/withdrawals/route.ts`, and what `TripRoundScoring` / the trip page already hold about withdrawn players); if the sheet has no access to it without a new request, pass it in as a prop from the trip page, which already loads withdrawals. Pass `rows={{ [profileId]: check.own, ...(check.attest && attesteeId ? { [attesteeId]: check.attest } : {}) }}`.
- [ ] **Step 2: Trips notice.** Remove the three attest sentences at :134-136 (the summary's status lines replace them). Keep delay, organizer changes, the status line, rejected, conflicts, corrections, message. Fix the header comment at :34-45 (holes start at par; both rows must match to submit).
- [ ] **Step 3: Play.** Where `attest` is computed (:182), also compute `attestRows(...)` with the same merged data and pass `rows={{ [state.me]: r.own, [attestKey]: r.attest }}` when I have a partner. Play has no queue yet: a score counts as sent once it is in `state.round.holes` / `attestHoles` (not only in local edits); use that for `sent`. Rounds with no partner pass no `rows` (unchanged look).
- [ ] **Step 4: Simulators.** Add a control to each scoring simulator: Attest state = All match / Hole 6 mismatch / Partner not in yet / Not sent. Every screen state gets a sim control (owner rule).
- [ ] **Step 5: Run the app's checks.** `cd mobile && npm run typecheck && npm test`. Open the simulators in the Expo web / dev build if one is running and look at all four states plus the hole-7 start; if no device or dev server is available, say so in the hand-over: nothing here has been seen on a phone.
- [ ] **Step 6: Commit**: `feat(scoring): trips and Play show attest status`

### Task 7: Server enforces both-green (new SQL file)

**Files:**
- Create: `supabase/golf_trip_submit_both_green.sql`
- Read first: every file that defines `submit_trip_scorecard` (`supabase/golf_trip_scoring_submission.sql`, `golf_trip_optional_attestation_submission.sql`, `golf_trip_par3_fairway.sql`, `golf_trip_score_consistency.sql`, `golf_trip_scoring_corrections.sql`)
- Modify: `lib/platform/tripScoringServer.ts` / `lib/platform/tripSubmission*.ts` only if a new rejection reason needs mapping; test in the matching `tripSubmission` test file

- [ ] **Step 1: Find the newest definition.** The function was redefined several times. Work out which file is the latest one applied (git log dates, file header comments, and which features it contains: optional attestation, par-3 fairway, consistency, corrections). The new file must `create or replace` starting from THAT body, with the same signature, so no earlier feature is lost. Write at the top of the new file which file it is based on.
- [ ] **Step 2: Add the check**, after the existing "my attester's strokes must match mine" block and only when attestation is required for the round: find my attestee (`scoring_group_players` row in `p_group` whose `attester_profile_id = p_golfer`); skip when there is none or the attestee is withdrawn (use the same withdrawal source the existing SQL uses, if any; if SQL has no notion of withdrawal, skip only on "no attestee" and say so in the hand-over); collect holes where my entry for the attestee `is distinct from` the attestee's own entry; if any, return `status: 'rejected', reason: 'attest-mismatch', holes: [...]` with the same shape as the existing rejections. Do not change `p_card_version` semantics.
- [ ] **Step 3: Phone and website messages.** Find where `reason: 'mismatch'` is turned into words (`lib/platform/tripSubmission*.ts` and the app's `score.submit`), add `'attest-mismatch'` → "Your scores for <player> don't match their card on holes X and Y." with a unit test beside the existing reason tests. An unknown reason must already fall back to a generic message; confirm it, so an old app build is safe.
- [ ] **Step 4: Safe when not run (Review Focus 5).** Nothing in TypeScript may require the new reason to exist; with the old function in the database, submit behaves exactly as today. State this in the file header along with: what it does in one plain sentence, that it is safe to run more than once, and that it must be run after the file it is based on.
- [ ] **Step 5: Run** the `tripSubmission` tests; expect PASS. The SQL itself cannot be run here: say so in the hand-over and list it as an owner step.
- [ ] **Step 6: Commit**: `feat(trips): server checks the attest column on submit (SQL not run)`

### Task 8: Watch page picks the round without a clock

**Files:**
- Modify: `lib/platform/watchServer.ts:20,37,51,71-73`
- Create: pure helper in `lib/platform/watchView.ts`, test in `lib/platform/watchView.test.ts`

**Interfaces:**
- Produces: `watchRoundNumber(rounds: { roundNumber: number }[], active: number[]): number | null` where `active` = round numbers that are started or have at least one score. Returns the highest active round that exists in `rounds`; else the lowest round number; null when there are no rounds.

- [ ] **Step 1: Failing tests**

```ts
test("watchRoundNumber", () => {
  const rounds = [1, 2, 3].map((roundNumber) => ({ roundNumber }));
  assert.equal(watchRoundNumber(rounds, [1, 2]), 2);
  assert.equal(watchRoundNumber(rounds, []), 1);          // Review Focus 6
  assert.equal(watchRoundNumber(rounds, [9]), 1);         // a stray number is ignored
  assert.equal(watchRoundNumber([], [1]), null);
});
```

- [ ] **Step 2: Run, FAIL, implement, PASS.**
- [ ] **Step 3: Use it.** Remove the `today` parameter from `loadWatch`, `loadEventView`, `viewFor` (no caller passes it). Get `active` with one cheap service-role read: the trip's round ids that have a scoring group marked started (the field `groupStarted` reads; see `tripScoring.ts`) or a row in `hole_score_entries`. One query per source at most, selecting ids only, limited to this trip; do not load each round's scoring to find out. Then load scoring for the picked round only, as today. Check `docs/architecture/scaling.md` rule on per-viewer work before choosing the query.
- [ ] **Step 4: Run** `lib/platform/watchView.test.ts` and root `npx tsc --noEmit`. With the dev server available, open `/balata-live/<a real code>` for a trip with scores and confirm the round shown; if not available, say so.
- [ ] **Step 5: Commit**: `fix(watch): pick the round by scores, not the clock`

### Task 9: The failing trip scoring tests

**Files:** `lib/platform/tripScoringReadApi.test.mts`, `tripScoringWriteApi.test.mts`, `tripScoringDatabase.test.ts`, `tripWithdrawalsDatabase.test.ts`, and whatever the cause turns out to be.

- [ ] **Step 1: Use superpowers:systematic-debugging.** Run each file alone and read the first real error (the 500's cause), before changing anything: `npx tsx --test lib/platform/tripScoringWriteApi.test.mts`.
- [ ] **Step 2: Classify.** Test set-up out of date (the route now calls something the test doubles do not provide, for example the post-save signal, pushes and odds at `app/api/golf-trips/[tripId]/scoring/route.ts:55-73`) → fix the test set-up. A real route bug → fix the route with a test that fails first, and report it plainly. The two Database files need a real Postgres (`npm run test:db` family): if none is reachable here, do not skip or delete them; report "cannot run on this machine" with the exact error.
- [ ] **Step 3: While in the route:** `if (saved.scoring) notifyRoundChanged(...)` guards only the signal while pushes run regardless (`scoring/route.ts:55,73`). Decide from the debugging whether that is part of the failure; fix only if it is, otherwise note it.
- [ ] **Step 4: Run** the four files, then the whole scoring set: `npx tsx --test lib/platform/tripScoring*.test.* lib/platform/scoringQueue.test.ts lib/platform/tripSubmission*.test.* lib/platform/tripCorrections*.test.*`. Record pass / fail counts for the hand-over.
- [ ] **Step 5: Commit**: `test(trips): scoring API tests green again`

### Task 10: Whole-change check and paperwork

- [ ] **Step 1:** Root `npm test` and `npx tsc --noEmit`; `cd mobile && npm test && npm run typecheck`. Compare failures with the baseline taken before Task 1 (run both suites once before starting and save the counts): no new failures.
- [ ] **Step 2:** `node scripts/check-app-first.mjs` passes.
- [ ] **Step 3:** Append to the end of `project_specs.md` (append only): the section's status line changes from DRAFT to BUILT, not phone-checked, with the owner steps: run `supabase/golf_trip_submit_both_green.sql`; push; TestFlight / dev build; what to tap to test each part.
- [ ] **Step 4:** Use superpowers:requesting-code-review on the whole change, with the Review Focus list above.
- [ ] **Step 5:** Hand-over to the owner in plain words: what was built, what was not seen on a phone, the SQL to run and what it does, how to test.
