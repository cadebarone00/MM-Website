# Trip Folders and Editions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Yearly trips become one folder of editions (The Maroon Masters 2024, 2026, 2027). The Trips page shows each folder with its front edition, and Delete retires a trip instead of erasing it.

**Architecture:** One new owner-run SQL file adds `trip_folders`, three `golf_trips` columns (`folder_id`, `edition_name`, `retired_at`), a write freeze for retired trips, and the folder functions. A pure `lib/platform/tripFolders.ts` picks each person's front edition and groups their trips into folders. The app's Trips page, Trip Archive, Records, and Trip Settings read those folders instead of the old name matching in `lib/platform/tripSeries.ts`.

**Tech Stack:** Supabase Postgres (SQL functions, `security definer`, service-role RPC), Next.js API routes (`app/api/golf-trips/*`), Expo React Native (`mobile/`), `node:test` via `tsx --test`, PGlite practice database (`lib/platform/testDatabase.ts`).

**Spec:** `docs/superpowers/specs/2026-12-23-trip-folders-editions-design.md` (approved 2026-12-23). Read it before any task.

## Global Constraints

- **Side:** App + Server. No website changes in this project.
- Never run SQL against any real database. The owner runs `supabase/trip_folders.sql`. It must be safe to run more than once (`if not exists`, `create or replace`, and a backfill that only touches rows with `folder_id is null`).
- "In an edition" means `golf_trip_members.invitation_status = 'accepted'` with this `profile_id`. Pending or declined invites never count.
- A person only ever sees editions they are in. Folder reads never return another edition's name, people, or scores.
- Nothing is ever erased. No code path in this project hard-deletes a `golf_trips` row.
- The Trips page card keeps today's look exactly: no new box, no new layout, no layout shift.
- Copy rules: never use "·" as a separator, never say "crew", use the Spectral font, keep the 16px gutter.
- Edition name defaults to the edition's start year (`to_char(start_date,'YYYY')`).
- Predict odds stay per edition. Do not change Predict.
- Keep old app builds working. API replies keep every field they have today; new fields are only added.

## Review Focus

1. **New trip tables added later miss the freeze trigger.** The freeze is attached by looping over tables when the SQL runs. Task 1 adds a test that lists every table with a `golf_trip_id` column and asserts each has the trigger.
2. **Scores written through a scoring group, not the trip id.** Hole scores reach a retired trip through `scoring_group_id`. Task 1's test saves a hole score on a retired trip through `save_hole_scores` and expects it to be refused.
3. **Moving a trip into a folder it's already in, or moving the only edition out.** Both must be harmless no-ops that return true, not errors and not empty folders. Tests in Task 2.
4. **A folder whose only edition you're in is retired.** That folder leaves your Trips page but stays in your Archive. Tests in Task 3.
5. **Two editions live at once, or two upcoming.** The front edition is the live one with the latest start date; among upcoming, the soonest start date. Tests in Task 3.

---

### Task 1: Retire instead of delete, and freeze retired trips (server)

**Files:**
- Create: `supabase/trip_folders.sql` (this task writes the retire part; Task 2 adds to the same file)
- Modify: `app/api/golf-trips/[tripId]/route.ts` (DELETE comment and copy only; it still calls `delete_golf_trip`)
- Modify: `supabase/golf_trips.sql` (`get_golf_trip` and `list_my_golf_trips` add `retiredAt`), mirrored in `trip_folders.sql` with `create or replace`
- Test: `lib/platform/tripFoldersDatabase.test.ts`

**Interfaces:**
- Produces:
  - Column `golf_trips.retired_at timestamptz null`.
  - `delete_golf_trip(p_profile uuid, p_trip uuid) returns boolean`, same signature. It now sets `retired_at = now()` and deletes nothing. It returns true only for the trip's organizer when the trip isn't already retired.
  - Trigger function `refuse_retired_trip_write()` raises `'trip_retired'` (SQLSTATE `P0001`, message exactly `trip_retired`).
  - `retiredAt` (string | null) in `get_golf_trip` and in every `list_my_golf_trips` item.

- [ ] **Step 1: Write the failing test** `retire: organizer delete keeps the trip, rounds and scores, and freezes it`. It loads the same SQL chain as `tripMomentumDatabase.test.ts` plus `trip_folders.sql`, creates a trip with organizer `a` and accepted member `b`, saves one hole score, then asserts:
  - `delete_golf_trip(b, trip)` is `false`.
  - `delete_golf_trip(a, trip)` is `true`, and a second call is `false`.
  - `select count(*) from golf_trips where id=trip` is `1`, and the hole score row still exists.
  - `list_my_golf_trips(b)` still contains the trip with `retiredAt` not null.
  - Each of these rejects with `/trip_retired/`: `update golf_trips set name='x'`, a `golf_trip_members` insert, `save_hole_scores(...)` on the existing group, `leave_golf_trip(b, trip)`, and `delete from golf_trips where id=trip`.
- [ ] **Step 2: Write the failing test** `retire: every table with a golf_trip_id or golf_trip_round_id or scoring_group_id column has the freeze trigger`. It queries `information_schema.columns` joined to `pg_trigger` and asserts no table is missing a trigger named `refuse_retired_trip_write`.
- [ ] **Step 3: Run** `npx tsx --test lib/platform/tripFoldersDatabase.test.ts`. Expected: FAIL (`trip_folders.sql` missing).
- [ ] **Step 4: Implement in `supabase/trip_folders.sql`.**
  - Add the column and redefine `delete_golf_trip`.
  - Add `refuse_retired_trip_write()`, which reads the trip through `TG_ARGV[0]` (`'trip'`, `'round'` or `'group'`).
  - Attach it in a `do $$ ... $$` loop: `BEFORE INSERT OR UPDATE OR DELETE ... FOR EACH ROW` on every public table with a `golf_trip_id`, `golf_trip_round_id` or `scoring_group_id` column, dropping and recreating it so reruns are safe.
  - On `golf_trips` itself, use a separate trigger that refuses DELETE of a retired row, and refuses UPDATE when `old.retired_at is not null` unless the only changed columns are `folder_id` and `edition_name`.
  - Redefine `get_golf_trip` and `list_my_golf_trips` with `retiredAt` added, keeping every existing field.
- [ ] **Step 5: Run** the same command. Expected: PASS. Then run `npx tsx --test lib/platform/*Database.test.ts` and confirm the existing trip tests still pass. They hard-delete trips that aren't retired, and that must still work.
- [ ] **Step 6: Update the DELETE route.** Update the doc comment in `app/api/golf-trips/[tripId]/route.ts` to say it retires. Map a `trip_retired` error from any trip route's RPC to HTTP 409 `{ ok:false, code:"trip_retired", error:"This trip was deleted by its organizer. It's saved read-only." }` by adding `tripRetiredFailure(error): Response | null` to `lib/platform/golfTripReadApi.ts`. Use it in the DELETE route and in `app/api/golf-trips/[tripId]/scoring/route.ts`. Other routes fall through to their existing 500 and are covered by the database freeze.
- [ ] **Step 7: Commit** `feat(trips): Delete retires a trip and freezes it, nothing erased`.

### Task 2: Folders in the database

**Files:**
- Modify: `supabase/trip_folders.sql`
- Modify: `supabase/golf_trip_details.sql` → `update_golf_trip_details` (mirrored in `trip_folders.sql`)
- Modify: `supabase/golf_trips.sql` → `create_golf_trip` (mirrored in `trip_folders.sql`)
- Test: `lib/platform/tripFoldersDatabase.test.ts`

**Interfaces:**
- Consumes: Task 1's `retired_at`.
- Produces:
  - Table `trip_folders(id uuid pk default gen_random_uuid(), name text not null, created_by uuid not null references profiles(id), created_at, updated_at)`, with RLS on and no policies (service role only, like other trip tables).
  - `golf_trips.folder_id uuid references trip_folders(id)` and `golf_trips.edition_name text`.
  - Backfill: each trip with `folder_id is null` gets its own folder (name = `golf_trips.name`, created_by = `golf_trips.created_by`) and `edition_name = to_char(start_date,'YYYY')`.
  - `create_golf_trip(p_profile, p_input)`, same signature. If `p_input->>'folderId'` is set, the caller must be that folder's `created_by` (otherwise raise `folder_not_yours`), and the trip joins that folder. Otherwise it gets a new folder named after the trip. `edition_name` is set to the start year either way.
  - `move_trip_into_folder(p_profile uuid, p_trip uuid, p_folder uuid) returns boolean`. True when the caller is the folder's `created_by`, is an accepted member of `p_trip`, and `p_trip` has `end_date < current_date` or `retired_at is not null`. Already in the folder returns true with no change. The old folder is deleted if it's left empty.
  - `move_trip_out_of_folder(p_profile uuid, p_trip uuid) returns boolean`. The caller must be the trip's folder `created_by`. The trip gets a new folder named `golf_trips.name` with `created_by = p_profile`. If it's already the folder's only edition, return true with no change.
  - `set_trip_edition_name(p_profile uuid, p_trip uuid, p_edition text) returns boolean`. Trip organizer only. The name is trimmed to 1 to 40 characters.
  - `update_golf_trip_details`: `p_name` now renames the **folder**, and only when the caller is the folder's `created_by`. Otherwise the name is ignored and the other details still save. `golf_trips.name` is no longer changed by Settings.
  - `list_my_golf_trips` items add `folderId`, `folderName`, `editionName`, `folderOrganizer` (boolean: the viewer is the folder's `created_by`).
- [ ] **Step 1: Write failing tests** in `tripFoldersDatabase.test.ts`:
  - **Backfill.** Two trips made before running the file each get their own folder, and `editionName` equals the start year.
  - **Next edition.** `create_golf_trip` with `folderId` by the folder organizer joins it; by anyone else it raises `folder_not_yours`.
  - **Moving in.** Organizer `a` moves past trip T24, which `a` is in, into folder F. Then `list_my_golf_trips(a)` shows T24 with `folderId = F`, and T24's old folder row is gone. Moving an upcoming trip in returns false. Moving in a trip `a` isn't in returns false. Moving it in again returns true with no change.
  - **Moving out.** Moving T24 out gives it a new folder named T24's `name`. Moving out the only edition returns true and keeps the same `folderId`.
  - **Privacy.** Jake is in T24 only. `list_my_golf_trips(jake)` returns exactly one item, and its `folderName` is the folder name. No other edition appears.
  - **Renaming.** `update_golf_trip_details` by the folder organizer changes `folderName` for every edition. By another trip organizer it leaves `folderName` unchanged and still saves the destination.
  - **Edition name.** `set_trip_edition_name(a, T27, '  2027  ')` stores `'2027'`. It returns false for a member who isn't an organizer.
  - **Retired trips.** A retired trip can still be moved into a folder (Task 1's `golf_trips` trigger allows `folder_id` and `edition_name`).
- [ ] **Step 2: Run** `npx tsx --test lib/platform/tripFoldersDatabase.test.ts`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** everything in the Interfaces block in `supabase/trip_folders.sql`. Also update the source files (`golf_trips.sql`, `golf_trip_details.sql`) so a fresh database matches. Grant execute to `service_role` only, matching the existing `revoke`/`grant` lines.
- [ ] **Step 4: Run** the test file and `npx tsx --test lib/platform/*Database.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(trips): trip folders, editions, move in/out, folder name`.

### Task 3: Front edition and folder grouping (shared logic)

**Files:**
- Create: `lib/platform/tripFolders.ts`
- Test: `lib/platform/tripFolders.test.ts`
- Modify: `lib/platform/golfTripCreate.ts`: `GolfTripSummary` adds optional `folderId?: string; folderName?: string; editionName?: string | null; folderOrganizer?: boolean; retiredAt?: string | null`
- Modify: `lib/platform/golfTripReadApi.ts` `summary()` so the new fields pass through

**Interfaces:**
- Produces:
  - `type TripFolder = { folderId: string; folderName: string; folderOrganizer: boolean; front: GolfTripSummary | null; editions: GolfTripSummary[] }`. `editions` holds every edition the viewer is in, newest `startDate` first.
  - `frontEdition(editions: GolfTripSummary[], today: string): GolfTripSummary | null`. It ignores retired editions. Priority: live (`startDate <= today <= endDate`, latest start wins), then upcoming (`startDate > today`, soonest wins), then finished (latest `endDate`). Null when every edition is retired.
  - `groupFolders(trips: GolfTripSummary[], today: string): TripFolder[]`. Trips without `folderId` (old server) each become their own folder with `folderId = trip.id` and `folderName = trip.name`. Sorted by front: live first, then upcoming by start date, then finished, newest first.
  - `tripsPageFolders(folders: TripFolder[]): TripFolder[]`: folders with a non-null `front`.
  - `archiveEditions(trips: GolfTripSummary[], today: string): GolfTripSummary[]`: every edition with `endDate < today` or `retiredAt` set, newest first.
- [ ] **Step 1: Write failing tests** in `tripFolders.test.ts`, with `today = "2027-01-07"`:
  - Editions 2024 (finished), 2026 (finished) and 2027 (Jan 6 to 9): the front is 2027.
  - Add 2028 (upcoming): the front is still 2027, because live beats upcoming.
  - With `today = "2027-02-01"`, the front is 2028.
  - Only 2024 and 2026 finished: the front is 2026.
  - 2027 retired and 2026 finished: the front is 2026.
  - All editions retired: `frontEdition` is null, and `tripsPageFolders` drops the folder.
  - Two live editions: the latest start wins. Two upcoming: the soonest wins.
  - A trip with no `folderId` becomes its own folder.
  - `archiveEditions` includes a retired upcoming trip and excludes a live one.
- [ ] **Step 2: Run** `npx tsx --test lib/platform/tripFolders.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `lib/platform/tripFolders.ts`, which is plain TypeScript with no `window` or React.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(trips): front edition and folder grouping`.

### Task 4: Trips page shows folders

**Files:**
- Modify: `mobile/src/app/(tabs)/golf-trips.tsx`
- Modify: `mobile/src/components/trips/TripCard.tsx`

**Interfaces:**
- Consumes: `groupFolders`, `tripsPageFolders` and `archiveEditions` (Task 3).
- Produces: `TripCard` gets an optional `title?: string` (the folder name, shown in place of `trip.name`) and `edition?: string | null`.
- [ ] **Step 1: Swap the lists.** In `golf-trips.tsx`, replace `splitGolfTrips` with `tripsPageFolders(groupFolders(trips, today))` for the list, and `archiveEditions(trips, today)` for the Archive count and the `TripArchive` `trips` prop. Each folder renders one `TripCard`:
  - `trip = folder.front`, `title = folder.folderName`, `edition = front.editionName`.
  - `phase` comes from the front's dates (live / upcoming / past).
  - `final` is `load.final[front.id]` when the front is finished.
  - Tapping opens the front edition (`/trips/[id]`).
- [ ] **Step 2: Show the edition.** In `TripCard.tsx`, the name line shows `title ?? trip.name`. When `edition` is set and differs from `title`, show the edition in the existing name `Text` as a trailing word in the same style, with a non-breaking space between, and nothing else. Keep the same `numberOfLines`, so there's no new element and no layout shift. Add the edition to `accessibilityLabel`.
- [ ] **Step 3: Verify.** Run `npm run typecheck` in `mobile/`, or the repo's mobile type check script (see `mobile/package.json`). Expected: no errors. Then use the Expo simulator Trips sample (`tripCardSamples.ts`) to confirm a finished one-edition trip now stays on the Trips page showing Final (spec goal 14).
- [ ] **Step 4: Commit** `feat(app): Trips page shows one card per trip folder`.

### Task 5: Trip Archive and Records group by folder

**Files:**
- Modify: `mobile/src/components/trips/TripArchive.tsx`
- Modify: `lib/platform/tripRecordsServer.ts`
- Modify: `mobile/src/components/trips/TripRecords.tsx` (only if a prop name changes; keep `seriesKey` and pass `folderId` in it)
- Test: the existing records server test, if there is one (`lib/platform/tripRecords*.test.ts`). Otherwise add `lib/platform/tripRecordsServer.test.ts` for the grouping function only.

**Interfaces:**
- Consumes: `groupFolders` and `archiveEditions` (Task 3).
- Produces: the records API `series[].key` is now the `folderId`. `series[].name` is the `folderName`, and `years` comes from that folder's editions you're in that have started.
- [ ] **Step 1: Write the failing test.** Two trips named "Bama Boys" and "Myrtle Run" in the same folder come back as one series keyed by `folderId`. Two same-named trips in different folders come back as two series.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Swap `groupTripSeries` for grouping by `folderId` in `readTripRecords`. In `TripArchive`, `groupTripSeries(trips)` becomes `groupFolders(trips, today)`. A folder with more than one archived edition uses `SeriesCard`, and the stacked view title is the `folderName`.
- [ ] **Step 4: Run** the test and `npx tsx --test lib/platform/tripSeries*.test.ts`. The old tests still pass, because `tripSeries.ts` stays for old app builds and isn't deleted.
- [ ] **Step 5: Commit** `feat(trips): Archive and Records group by trip folder`.

### Task 6: Trip History, editions and folder name in Trip Settings

**Files:**
- Create: `app/api/golf-trips/[tripId]/folder/route.ts`
- Create: `lib/platform/tripFoldersServer.ts`
- Modify: `app/api/golf-trips/[tripId]/details/route.ts` (accept `editionName`)
- Modify: `lib/platform/golfTripCreate.ts` `golfTripPayloadFromBody` (pass through an optional `folderId` uuid)
- Modify: `mobile/src/components/trips/TripSettings.tsx` (the existing `"History"` page becomes Trip History)
- Modify: the create-trip screen under `mobile/src/app/trips/new*` (read a `folder` query param and send `folderId`)

**Interfaces:**
- Consumes: Task 2's RPCs, and Task 3's `groupFolders` and `frontEdition`.
- Produces:
  - `GET /api/golf-trips/[tripId]/folder` → `{ ok, folder: { id, name, organizer: boolean, editions: GolfTripSummary[] (only mine, newest first), canAdd: GolfTripSummary[] (organizer only: my archiveEditions not already in this folder) } }`.
  - `POST` with `{ tripId }` calls `move_trip_into_folder`. `DELETE` with `{ tripId }` calls `move_trip_out_of_folder`. Both reply `{ ok:true }` or 404 with "You can't change this trip's history." Both are wrapped in `signalsTrip("trip", ...)`.
  - `lib/platform/tripFoldersServer.ts`: `readTripFolder(current, tripId)`, `moveTripIntoFolder(current, folderId, tripId)`, `moveTripOutOfFolder(current, tripId)`.
- [ ] **Step 1: Write failing tests** in `lib/platform/tripFoldersServer.test.ts` for the pure part, `canAddList(myTrips, folderId, today)`:
  - It excludes upcoming trips.
  - It excludes trips already in the folder.
  - It includes retired trips.
- [ ] **Step 2: Run, implement, run.** Expected: PASS.
- [ ] **Step 3: Build the Trip History page.** In `TripSettings.tsx`, the `"History"` page shows:
  - A **Records** button that opens `TripRecords` with `seriesKey = folder.id`.
  - The folder's editions as year rows. Reuse `TripArchive`'s year header (`yearHead` with the year and dates) and `TripCard`.
  - For the organizer: a "Remove from history" action on each non-front edition, and an "Add a past trip" list built from `canAdd`.
  - For the organizer: a "Create next edition" button that pushes `/trips/new?folder=<folderId>`.
  - Members see the same rows with no actions.
- [ ] **Step 4: Settings fields.** In General, the Trip name field edits the folder name. Its helper text says "Shared by every year of this trip." Add an "Edition name" field below it, saved through `details` PATCH `editionName` → `set_trip_edition_name`.
- [ ] **Step 5: Create flow.** The create flow reads `folder` and sends `folderId` in the POST body. On `folder_not_yours`, show "Only this trip's organizer can add a new year."
- [ ] **Step 6: Verify.** Run the mobile type check, then `npm test`. Expected: no new failures.
- [ ] **Step 7: Commit** `feat(app): Trip History with editions, move in/out, next edition, edition name`.

### Task 7: Retired trips read-only in the app

**Files:**
- Modify: `mobile/src/components/trips/TripSettings.tsx` (`DeleteTrip` copy)
- Modify: `mobile/src/components/trips/TripHome.tsx` (read-only banner, hide Settings for a retired trip)
- Modify: `lib/platform/golfTripReadApi.ts` (`golfTripDetailResponse` passes `retiredAt`)

**Interfaces:**
- Consumes: `retiredAt` (Task 1) and `tripRetiredFailure` (Task 1).
- [ ] **Step 1: Delete dialog.** The `DeleteTrip` confirm says exactly: title `Delete ${name}?`, message "It leaves everyone's Trips page and is saved read-only in each player's Trip Archive, with every score. Nobody can edit it again." Button: "Delete".
- [ ] **Step 2: Read-only trip.** When the detail reply has `retiredAt`, `TripHome` shows one line under the header in the existing muted style: "Deleted by the organizer. Saved read-only." The Settings gear and every edit entry point are hidden.
- [ ] **Step 3: Verify.** Run the mobile type check. Then, in the Expo simulator, open a sample trip with `retiredAt` set and confirm no Settings gear.
- [ ] **Step 4: Commit** `feat(app): retired trips open read-only`.

### Task 8: Owner hand-off

- [ ] **Step 1: Hand-off note.** Add a short "Owner: run `supabase/trip_folders.sql` once in Supabase SQL editor" note to `docs/launch-checklist-2026-12.md`. Explain in one sentence what it does: it adds trip folders, moves every trip into its own folder, and makes Delete keep history.
- [ ] **Step 2: Maroon Masters steps.** Add the owner's setup steps to the same note:
  1. Open 2027's Settings, rename the trip to "The Maroon Masters", and set Edition name to "2027".
  2. Trip History → Add a past trip → 2024, then 2026.
- [ ] **Step 3: Run the full suite.** Run `npm test` and `npx tsx --test lib/platform/*Database.test.ts`. Expected: all pass.
- [ ] **Step 4: Commit** `docs: trip folders owner steps`.
