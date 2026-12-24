# Trip Archive Page Redo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show the edition under the trip name and in the Edit pop-up, and rebuild Trip Settings → Archive as a list of year boxes with fixed Create Future Trip / Import Old Trip buttons, where Import with scores lands the new trip in this folder.

**Architecture:** One pure helper (`archiveBoxes`) in `lib/platform/tripFolders.ts` decides box order and text; the mobile Archive page renders it. The import request learns an optional `folderId`; the import route calls the existing `move_trip_into_folder` RPC after `import_golf_trip`. Edition name joins Trip Settings' existing manual Save.

**Tech Stack:** Expo / React Native (mobile/), Next.js route handlers, Supabase RPC, `tsx --test`.

**Spec:** docs/superpowers/specs/2026-12-23-trip-archive-page-design.md

## Global Constraints

- No SQL changes. Use `move_trip_into_folder(p_profile, p_trip, p_folder)` as it is.
- Copy, exactly: "Create Future Trip", "Import Old Trip", "Import with scores", "Already in the app", "Current", "Deleted", "Saved, but not added to this trip. Add it with Already in the app."
- Owner UI rules: Spectral font (use the existing `Text`), 16px gutter (`gutter`), never "·" separators, short course names, fixed layout (bottom buttons don't move as the list scrolls).
- Bottom buttons and long-press Remove: folder organizer only (`folder.organizer`). Edition field editable only by the folder organizer.
- Edition saves only when the organizer taps the top-right Save (same as name/location).

## Review Focus

- Folder organizer is not the trip's organizer (or the reverse): the Edition field must be read-only for a trip organizer who doesn't own the folder, and Save must not fail because of it. Test: Task 3 Step 3 manual check with a non-folder-organizer.
- Edition cleared to empty: the server refuses length 0, so Save must skip the edition PATCH when unchanged and show the server's error when emptied. Test: Task 3 manual check.
- Import with scores where the move fails (e.g. folder not theirs): trip still saves, reply carries `addedToFolder: false`, app shows the half-failure text. Test: Task 1 route-reply check via `readImportRequest` + Task 4 manual.
- A `folderId` that isn't a UUID is ignored (treated as no folder), never a 400. Test: Task 1.
- Folder with only one edition (a brand-new trip): Archive shows one box and still shows both buttons. Test: Task 2 `archiveBoxes` single-edition case.

---

### Task 1: Import request + route accept a folder

**Files:**
- Modify: `lib/platform/pastTripImportRequest.ts`
- Modify: `app/api/golf-trips/import/route.ts`
- Test: `lib/platform/pastTripImportRequest.test.ts`

**Interfaces:**
- Produces: `ImportRequest` ok branch gains `folderId: string | null`. Route reply on create gains `addedToFolder?: boolean` (present only when a folderId was sent).

- [ ] **Step 1: Write the failing test** `"a folder id comes through on create; anything else is no folder"`: JSON create with `folderId: ID` → `r.folderId === ID`; with `folderId: "nope"` → `r.ok` and `r.folderId === null`; with no folderId → `null`; spreadsheet form with field `folderId` = ID → `ID`.
- [ ] **Step 2: Run** `npx tsx --test lib/platform/pastTripImportRequest.test.ts` — expect FAIL (`folderId` undefined).
- [ ] **Step 3: Implement** in `readImportRequest`: read `folderId` from the JSON body or form; keep it only when it matches `UUID`, else `null`.
- [ ] **Step 4: Route:** after a successful `import_golf_trip`, when `read.folderId`, call `db.rpc("move_trip_into_folder", { p_profile: current.profile.profileId, p_trip: tripId, p_folder: read.folderId })`; `addedToFolder = !error && data === true`; log the error message if any. Add `addedToFolder` to the 201 reply. Never turn a move failure into a non-201.
- [ ] **Step 5: Run** the test file again — PASS. Run `npx tsc --noEmit -p .` — no new errors in these files.
- [ ] **Step 6: Commit** `feat(import): Import past trip can land in a trip folder`

### Task 2: `archiveBoxes` helper

**Files:**
- Modify: `lib/platform/tripFolders.ts`
- Test: `lib/platform/tripFolders.test.ts`

**Interfaces:**
- Produces: `export type ArchiveBox = { id: string; name: string; title: string; detail: string; current: boolean; deleted: boolean }` and `export function archiveBoxes(editions: GolfTripSummary[], today: string): ArchiveBox[]`. `title` = `editionName` trimmed, else the start year. `detail` = destination and the date range, joined with ", " (no "·"), destination left out when blank; dates formatted like "Jan 6 – Jan 9, 2027" (same year) — reuse whatever date formatter tripFolders/golfTrip code already has, else `toLocaleDateString("en-US", { month: "short", day: "numeric" })` + year. `current` = id equals `frontEdition(editions, today)?.id`. `deleted` = `!!retiredAt`. Ordered newest start first.

- [ ] **Step 1: Write the failing tests:** `[y24, y27, y26]` → ids `["2027","2026","2024"]`, `current` only on 2027 at `today`; a retired 2026 → `deleted: true`, `current: false`; `editionName: null` → title `"2026"`; destination `"Palm Springs, CA"` → `detail` starts with `"Palm Springs, CA, "`; a single edition → one box with `current: true`.
- [ ] **Step 2: Run** `npx tsx --test lib/platform/tripFolders.test.ts` — FAIL.
- [ ] **Step 3: Implement** `archiveBoxes`.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(trips): archiveBoxes for the Archive page`

### Task 3: Edition under the name + in the Edit pop-up

**Files:**
- Modify: `mobile/src/components/trips/TripSettings.tsx` (home top block ~lines 209–228, saveAll ~143–171, dirty ~109–111)
- Modify: `mobile/src/components/trips/TripSetupEditors.tsx` (`TripDetailsEditor` ~876–916)

**Interfaces:**
- Consumes: `GET /api/golf-trips/<id>/folder` → `FolderReply` (already typed in TripSettings.tsx); `PATCH` same path `{ editionName }`.
- Produces: `TripDetailsEditor` props gain `edition?: { value: string; editable: boolean; onChange: (v: string) => void }`.

- [ ] **Step 1:** In `TripSettings`, load the folder once (same call `TripHistoryFolder` uses) into `edition` / `editionBase` state plus `canEditEdition = folder.organizer`. Include `edition !== editionBase` in `dirty`. In `saveAll`, when changed, PATCH it; on failure set `detailsError` to the server error (or "Couldn't save the edition name. Try again."); on success set the base.
- [ ] **Step 2:** Top block: render the edition `Text` between the name and the location only when non-empty (style: like `tripLocation` but `colors.goldBright`, semibold). Discard (Exit Without Saving) resets it.
- [ ] **Step 3:** `TripDetailsEditor`: when `edition` is passed, an "Edition" field between Name and Location with the same pencil/checkmark pattern as Name, `maxLength={40}`, placeholder "2027"; no pencil when `!edition.editable`. Pass it from the pop-up.
- [ ] **Step 4: Verify:** `cd mobile && npm run typecheck` passes. Manual on the dev build: organizer edits edition → Save → reopen shows it; a non-folder-organizer sees it read-only.
- [ ] **Step 5: Commit** `feat(trips): edition under the trip name and in Edit trip`

### Task 4: Archive page redo

**Files:**
- Modify: `mobile/src/components/trips/TripSettings.tsx` (`TripHistoryFolder` ~650–701, Archive page line ~285, delete unused `History` + `PastTrip` ~623–642, styles)
- Modify: `mobile/src/app/trips/import.tsx` (read `folder` param; send `folderId` on create ~line 206; show the half-failure toast when `addedToFolder === false`)

**Interfaces:**
- Consumes: `archiveBoxes` (Task 2), route `addedToFolder` (Task 1).

- [ ] **Step 1:** Archive page = `TripHistoryFolder` only. Folder name centered at the top in the trip-name style. Boxes from `archiveBoxes(folder.editions, today)`: title big, detail small, "Current" / "Deleted" tag right. Tap → open trip (today's code). Long-press (organizer, not current) → today's Remove confirm.
- [ ] **Step 2:** Fixed bottom (outside the ScrollView, like `bottomButtons`), organizer only: **Create Future Trip** (today's Create next edition push) on top, **Import Old Trip** below. Import Old Trip → `Alert.alert("Import Old Trip", undefined, [Import with scores, Already in the app, Cancel])`. Import with scores → `onLeave(); router.push({ pathname: "/trips/import", params: { folder: folder.id } })`. Already in the app → shows today's canAdd list (in a section under the boxes, or a sheet using the existing Sheet close standard).
- [ ] **Step 3:** Hide Trip Settings' own bottom Archive/Records bar while on the Archive page (it already only shows on home — confirm) so the two layers don't stack.
- [ ] **Step 4:** `import.tsx`: `useLocalSearchParams<{ folder?: string }>()`; add `folderId` to the create body; if reply `addedToFolder === false`, `showToast("Saved, but not added to this trip. Add it with Already in the app.")` before navigating.
- [ ] **Step 5: Verify:** `cd mobile && npm run typecheck` and `npm test` (root) pass. Manual: Maroon Masters 2027 Archive shows 2027 / 2026 / 2024 newest first; Already in the app adds a trip; Import with scores lands in the folder.
- [ ] **Step 6: Commit** `feat(trips): Archive page = year boxes + Create Future Trip / Import Old Trip`
