# Penalty Area + Trip Hand-Off Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The true organizer gets a Penalty Area in Trip Settings. From there they can hand the trip to a joined player right away, or hand it off and leave. A trip other players have joined can no longer be deleted.

**Architecture:**
- One new SQL file (`supabase/trip_handoff.sql`) adds a live hand-off table and three functions: ask, answer and withdraw. It also replaces `delete_golf_trip` so it refuses joined trips.
- A thin server module and route (`/api/golf-trips/[tripId]/handoff`) call those functions and send pushes.
- The trip page data tells the asked player about the request.
- The app adds the Penalty Area page and an Accept / Decline box on Trip Home.

**Tech Stack:** Supabase Postgres (plpgsql, service-role RPC), Next.js route handlers, Expo React Native, `npx tsx --test`.

**Spec:** `docs/superpowers/specs/2026-12-24-penalty-area-handoff-design.md` (approved 2026-12-24).

## Global Constraints
- Only the true organizer: `golf_trip_members.role = 'organizer'` in SQL and `viewer.isOwner === true` in the app. Co-organizers never see the Penalty Area and are never allowed to act on it.
- A joined player = a `golf_trip_members` row with `profile_id is not null`, `invitation_status = 'accepted'`, and not the organizer.
- The database checks every rule. The app only hides what the server would refuse.
- Wording is fixed:
  - The tab is "Penalty Area", with "Can't be undone." under it.
  - Rows: "Hand Off Trip", "Hand Off and Leave", "Delete Trip".
  - Blocked delete: "Players are on this trip. Hand it off to keep it going."
  - Home box: "{Name} asked you to take over this trip." with Accept / Decline.
- No "·", no "crew", Spectral font, 16px gutter. It must look the same in the Maroon Masters mod (`useTripColors`).
- The account-deletion successor pick (`golf_trip_organizer_handoffs`) is unchanged. Once a live hand-off completes, the old organizer's successor row for that trip is removed, because they no longer run it.
- Don't run SQL against prod (the owner runs it). Don't `git stash`. Commit only when the owner asks.

## Review Focus
1. **The asked player leaves the trip, or the organizer deletes their account, while a request is waiting.** Accepting must fail with "This request is no longer open", not hand a trip to someone who isn't on it. Pinned in Task 1 (SQL checks) and Task 2 (error mapping test).
2. **Co-organizer becomes organizer.** Their co-organizer row must go, so they aren't listed twice. The old organizer must not stay organizer. Task 1 SQL. Checked by reading against the Done list.
3. **Hand Off and Leave.** After accepting, the old organizer's member row is gone. Their app must land back on Golf Trips, not on a trip they can't open. Task 4: after a POST the app reloads, and the "not found" state already sends them back.
4. **Delete on a trip whose only other people are name-only players or unanswered invites.** Delete is allowed. Pending invites with accounts are set to declined. Pinned in Task 2 (`penaltyState` test) and the Task 1 SQL.
5. **Two quick taps on Accept.** The second one gets "no longer open", and nothing breaks. Task 1 (the row is deleted inside the same transaction) and Task 5 (the button is disabled while busy).

---

### Task 1: `supabase/trip_handoff.sql`

**Files:** Create `supabase/trip_handoff.sql`.

**Interfaces (produces, used by Task 2):**
- Table `public.golf_trip_handoffs`:
  - `golf_trip_id uuid primary key references golf_trips on delete cascade`
  - `from_profile uuid not null`
  - `to_profile uuid not null`
  - `leave boolean not null default false`
  - `asked_at timestamptz not null default now()`
  - `check (from_profile <> to_profile)`
  - RLS on, with all access revoked.
- `ask_trip_handoff(p_profile uuid, p_trip uuid, p_member uuid, p_leave boolean) returns jsonb`. Returns `{ toProfile, toName }`.
  - It raises `42501` "Only the trip's organizer can hand it off." when `p_profile` isn't the organizer.
  - It raises `22023` "Pick a player who has joined the trip." when `p_member` isn't a joined player.
  - Otherwise it upserts the row, so asking again replaces it.
- `withdraw_trip_handoff(p_profile uuid, p_trip uuid) returns boolean`. Deletes the row where `from_profile = p_profile`.
- `answer_trip_handoff(p_profile uuid, p_trip uuid, p_accept boolean) returns jsonb`. Returns `{ fromProfile, leave, accepted }`.
  - The row must have `to_profile = p_profile`, read `for update`.
  - It raises `55000` "This request is no longer open." if the row is missing, if `p_profile` is no longer a joined player, or if `from_profile` is no longer the organizer.
  - On accept, in this order:
    1. The old organizer's role becomes `'member'`, and the new one's becomes `'organizer'`.
    2. Delete the new organizer's `golf_trip_co_organizers` row.
    3. Delete the old organizer's `golf_trip_organizer_handoffs` row for this trip.
    4. If `leave`, delete the old organizer's member row, the same way `leave_golf_trip` does.
  - The hand-off row is deleted either way, accept or decline.
- `delete_golf_trip(p_profile uuid, p_trip uuid) returns boolean` keeps today's body from `supabase/trip_folders.sql` (set `retired_at`, organizer only) and adds two things first:
  - It raises `55000` "Players are on this trip. Hand it off to keep it going." when another joined player exists.
  - It sets pending invites that have accounts (`invitation_status = 'pending' and profile_id is not null`) to `'declined'`.
- Every function is `security definer set search_path = public`. Each is revoked from `public, anon, authenticated` and granted to `service_role`. The file header says how to undo it, like the other SQL files.

- [ ] **Step 1: Write the SQL file** to the interfaces above, in the house style of `supabase/trip_folders.sql`: the header comment says what it is, what it changes and how to undo it.
- [ ] **Step 2: Read it back against Review Focus 1, 2, 4 and 5**, and check that `delete_golf_trip`'s grant lines match trip_folders.sql. There is no local database, so the owner runs it in Task 6.

### Task 2: Shared rules + server module + route

**Files:**
- Create `lib/platform/tripHandoff.ts`: pure rules, used by both the app and the server.
- Create `lib/platform/tripHandoff.test.ts`.
- Create `lib/platform/tripHandoffServer.ts`: RPCs and pushes.
- Create `app/api/golf-trips/[tripId]/handoff/route.ts`.
- Modify `lib/notifications/catalog.ts`: add 3 kinds.
- Modify `app/api/golf-trips/[tripId]/route.ts`: the DELETE maps the new error.

**Interfaces (produces):**
- `penaltyState(members: SavedGolfTrip["members"], meProfileId: string): { canDelete: boolean; eligible: { memberId: string; name: string }[] }`. `eligible` = joined players other than me, in list order. `canDelete` = no eligible players.
- `handoffFailure(error: { code?: string; message: string }): { status: number; error: string }` maps:
  - `42501` to 403
  - `22023` to 400
  - `55000` to 409 (the message passed through)
  - `PGRST202` and `42883` to 503 "Handing off trips isn't switched on yet."
  - anything else to 500 "That didn't save. Try again."
- `TripHandoff = { fromProfile: string; fromName: string; toProfile: string; toName: string; leave: boolean }`.
- `readTripHandoff(tripId: string): Promise<TripHandoff | null>` reads the table with the service role and returns null when there's no row or no table yet.
- Route, with the signed-in profile from `getCurrentProfile`:
  - `GET` returns `{ ok, handoff: TripHandoff | null }`, only to the organizer or the asked player, else 404.
  - `POST { memberId, leave }` asks.
  - `DELETE` withdraws.
  - `PATCH { accept }` answers.
  - Every write is wrapped in `signalsTrip("trip", …)`.
- Pushes:
  - On ask: `tripHandoffAsked` to the asked player, values `{ Player, Trip, "Trip ID" }`.
  - On answer: `tripHandoffAccepted` or `tripHandoffDeclined` to the old organizer, values `{ Player, Trip, "Trip ID" }`.
  - Sent with `inBackground` and `sendPush`, the same way `pushEventInvite` does.
- Catalog entries (link `TRIP`, `switch: "tripInvites"`, `icon: "users"`, `surfaces: ALL`, `approved: true`, 3 wordings each, added to IMPORTANT):
  - **tripHandoffAsked:**
    - "{Player} wants you to run {Trip}" / "Open the trip to accept or decline."
    - "Take over {Trip}?" / "{Player} asked you to be the organizer."
    - "You've been asked to run {Trip}" / "{Player} is handing it to you."
  - **tripHandoffAccepted:**
    - "{Player} is now running {Trip}" / "They accepted your hand-off."
    - "{Trip} has a new organizer" / "{Player} took over."
    - "Hand-off done" / "{Player} is running {Trip} now."
  - **tripHandoffDeclined:**
    - "{Player} said no to {Trip}" / "Ask someone else in the Penalty Area."
    - "Hand-off declined" / "{Player} won't take over {Trip}."
    - "{Trip} is still yours" / "{Player} declined the hand-off."

- [ ] **Step 1: Write the failing tests** in `lib/platform/tripHandoff.test.ts`:
  - **`penaltyState`:**
    - a trip with me plus one accepted member with an account gives `canDelete false` and `eligible` = that member.
    - me plus a name-only player (`profileId null`) plus a pending invite gives `canDelete true` and `eligible []`.
    - a declined member doesn't count.
  - **`handoffFailure`:** each code maps to the status and words above, and `55000` passes "This request is no longer open." through.
- [ ] **Step 2: Run** `npx tsx --test lib/platform/tripHandoff.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement `tripHandoff.ts`**, then the server module, the route, the catalog entries, and the DELETE mapping. A `55000` from `delete_golf_trip` gives 409 with its message.
- [ ] **Step 4: Run** `npx tsx --test lib/platform/tripHandoff.test.ts lib/notifications/catalog.test.ts`. Expected: all pass. The catalog test checks the new wording fits.

### Task 3: The asked player learns about it from the trip page

**Files:**
- Modify `lib/platform/tripPageData.ts`: the live result gains `handoff`.
- Modify `lib/platform/tripHome.ts`: `TripHomeData` gains `handoff?: { fromName: string; leave: boolean } | null`.

- [ ] **Step 1:** In the live branch, `readTripHandoff(tripId)`. Add `handoff: { fromName, leave }` only when `toProfile === viewer.profileId`, else `null`. Run it in the same `Promise.all` as the other reads so the page doesn't get slower.
- [ ] **Step 2: Typecheck:** `npx tsc --noEmit -p .` (website) and `cd mobile && npx tsc --noEmit -p .`. Expected: no errors in the touched files.

### Task 4: Penalty Area page in Trip Settings

**Files:** Modify `mobile/src/components/trips/TripSettings.tsx`.

- [ ] **Step 1:** In the General list, replace the `"Delete Trip"` row with `"Penalty Area"`, shown only when `viewer.isOwner === true`. Add `"Penalty Area"` to `Page` and to the page names. Remove the `"Delete Trip"` page.
- [ ] **Step 2: Add `PenaltyArea({ trip, viewer, onLeft })`.**
  - It loads `GET /api/golf-trips/{id}/handoff` and works out `penaltyState(trip.members, viewer.profileId)`.
  - It shows the red "Can't be undone." line, then three Sections: Hand Off Trip, Hand Off and Leave, Delete Trip.
  - **Waiting:** the hand-off sections show "Waiting for {toName}" with a Withdraw button, which calls DELETE and reloads.
  - **Not waiting:** each hand-off section lists the `eligible` players as rows. Tapping one opens `Alert` "Ask {name} to take over {trip}?". Confirming POSTs `{ memberId, leave }` and reloads.
  - **No eligible players:** the hand-off sections say "Nobody else has joined yet."
  - **Delete Trip:** reuses today's `DeleteTrip` (its pop-up and call). When `!canDelete` it is disabled and shows the blocked line.
  - Errors show under the section, the same way `DeleteTrip` does.
- [ ] **Step 3: Typecheck the app.** Expected: clean.

### Task 5: Accept / Decline box on Trip Home

**Files:** Modify `mobile/src/components/trips/TripHome.tsx`. It reads `view`, and the trip page passes `handoff` through. Find where `TripHomeData` becomes the view, and add `handoff` there.

- [ ] **Step 1:** When `handoff` is set, show a gold-outlined box at the top of Trip Home with "{fromName} asked you to take over this trip." and the buttons Accept (primary) and Decline (glass).
  - Each button PATCHes `{ accept }`. While busy both are disabled. On success the trip reloads (the existing `onChanged` / reload).
  - On failure the server's words show in the box.
- [ ] **Step 2: Typecheck the app, then run `npm test` in `mobile/`.** Expected: clean, and all pass.

### Task 6: Docs and handing over the SQL

- [ ] **Step 1: Update the docs.**
  - Add the project_specs.md entry, with a **Side:** line.
  - Mark the spec BUILT.
  - Add a memory file for the Penalty Area and hand-off, plus its MEMORY.md line.
  - Add the SQL to the launch checklist's owner SQL list, if that list exists (`docs/launch-checklist-2026-12.md`).
- [ ] **Step 2: Final checks:**
  - `node scripts/check-app-first.mjs`
  - both typechecks
  - the new and touched tests

  Then a fresh reviewer reads the whole change.
