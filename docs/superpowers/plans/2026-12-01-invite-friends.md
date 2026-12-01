# Invite Friends to a Trip, Tourney or League — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Organizers (and players, when the organizer allows it) invite friends from inside the app to a Golf Trip, Tourney or League. The friend gets a notification and an Accept / Decline invite on the Invites page.

**Architecture:** One new SQL file adds a "players can invite" column to each event, a "which account" slot on Trip and Tourney invites, a small `league_invites` table, and five shared database functions keyed by `kind` (`trip` | `tourney` | `league`). Thin `/api/app/invites/*` routes call them through one server module. In the app, one shared friend-picker sheet goes in all three Settings screens, and the Invites page lists every waiting invite.

**Tech Stack:** Supabase Postgres (plpgsql, security definer, service-role only), Next.js route handlers, Expo / React Native, `node:test` + PGlite for database tests.

**Spec:** `project_specs.md` → "Feature: Invite friends to a Trip, Tourney or League from the app (owner request 2026-12-01) — APPROVED 2026-12-01". Read it before starting.

## Global Constraints

- New player screens go in `mobile/` only (docs/architecture/app-first.md). The app calls the server only through `/api/app/*` with the Bearer token.
- Every database function: `security definer set search_path = public`, `revoke all … from public, anon, authenticated`, `grant execute … to service_role`. The SQL file is safe to run twice (`if not exists`, `create or replace`) and lists Undo steps at the bottom, like `supabase/tournament_invites.sql`.
- Profile ids come from the signed-in session (`getCurrentProfile()` → `profile.profileId`), never from the request body.
- Error messages raised in SQL are written for players: errcode `42501` = not allowed, `22023` = bad request (same convention as `lib/platform/leaguesServer.ts` `rpc`).
- App look: the standard 85% slide-up with `SheetClose`, the shared search look (`mobile/src/components/search/`), gold-ring avatars, Spectral font, `gutter` (16px) from `mobile/src/lib/theme.ts`.
- Nothing about email-link invites, CSV invites or code joining changes.
- One commit per task. Only stage your own files (other agents work in this tree — never stash, reset or checkout).
- Setting default: `players_can_invite = false`.
- Notification wording (owner approved with the spec): title `You're invited to {Tourney}` / body `{Player} invited you. Tap to accept or decline.`; League the same with `{League}`.

## Review Focus

1. **Friendship ends after an invite was sent:** the invite stays valid (the invite is the consent; we don't re-check friendship on accept). Test in Task 1.
2. **Invitee joins another way (code / email link) while the friend invite is open:** `my_event_invites` must not list it any more, and accepting it must not error. Test in Tasks 1, 4 and 6.
3. **A player invites, then the organizer turns the setting off:** the sent invite still works, and that player can't send new ones. Test in Task 1.
4. **Net event, invitee leaves the handicap empty or types 60:** the server refuses with "Enter a handicap index from -10 to 54." (the existing `join_*` rule). The app shows the message and keeps the invite. Test in Tasks 4 and 6.
5. **Accepting twice (double tap / two phones):** the second accept returns the same event id and doesn't error or duplicate rows. Test in Tasks 1, 4 and 6.

---

## File map

| File | Job |
|---|---|
| `supabase/event_friend_invites.sql` (new) | Columns, `league_invites`, the 5 shared functions. Built up across Tasks 1, 4, 6. |
| `lib/platform/eventFriendInvitesDatabase.test.ts` (new) | PGlite tests for the SQL. |
| `lib/platform/eventInvites.ts` (new) | Pure types + request parsing shared by routes and app. |
| `lib/platform/eventInvites.test.ts` (new) | Unit tests for the parsing. |
| `lib/platform/eventInvitesServer.ts` (new) | `rpc` wrappers + sending the push. |
| `app/api/app/invites/route.ts` (new) | `GET` my waiting invites. |
| `app/api/app/invites/[kind]/[id]/route.ts` (new) | `POST { accept, handicap? }`. |
| `app/api/app/invites/friends/route.ts` (new) | `GET ?kind&id` picker list · `POST { kind, id, friend }` invite. |
| `app/api/app/invites/setting/route.ts` (new) | `POST { kind, id, on }` organizer toggle. |
| `lib/notifications/catalog.ts` | Rename the switch label, add 2 kinds. |
| `lib/notifications/eventInvitePushes.ts` (new) | `pushEventInvite(kind, eventId, inviterId, inviteeId)`. |
| `mobile/src/lib/pushRoutes.ts` | `/invites` link → Invites page. |
| `mobile/src/components/InviteFriendsSheet.tsx` (new) | The shared picker + the setting row. |
| `mobile/src/components/play/EventInvites.tsx` (new) | Trip / Tourney / League invites on the Invites page. |
| `mobile/src/app/invites.tsx`, `mobile/src/components/play/RoundInvites.tsx` | Show the new list. The badge counts all invites. |
| `mobile/src/components/trips/TripSettings.tsx`, `mobile/src/components/tourneys/TournamentSettings.tsx`, `mobile/src/components/leagues/LeagueSettings.tsx` | Add the Invite friends button + setting row. |

---

### Task 1: Database — shared pieces + Trips

**Files:**
- Create: `supabase/event_friend_invites.sql`
- Test: `lib/platform/eventFriendInvitesDatabase.test.ts`

**Interfaces (Produces — every later task uses these exact names):**
- Columns: `golf_trips.players_can_invite`, `code_tournaments.players_can_invite`, `leagues.players_can_invite` (`boolean not null default false`). Add all three in this task, so Tasks 4 and 6 only add functions.
- `golf_trip_members.invited_profile uuid references profiles(id) on delete cascade` + a unique index on `(golf_trip_id, invited_profile) where invitation_status = 'pending' and invited_profile is not null`.
- `event_can_invite(p_profile uuid, p_kind text, p_id uuid) returns boolean`: organizer, OR (`players_can_invite` AND accepted member AND, for tourney/league, `status <> 'ended'`). The organizer of an ended tourney/league also gets `false`.
- `set_players_can_invite(p_profile uuid, p_kind text, p_id uuid, p_on boolean) returns boolean`: organizer only, else raise `42501` "Only the organizer can change this.".
- `friend_invite_list(p_profile uuid, p_kind text, p_id uuid) returns jsonb`: `null` when p_profile isn't the organizer or a member. Otherwise `{ canInvite, playersCanInvite, isOrganizer, friends: [{ id, name, username, avatarPath, status }] }`, where `status` ∈ `none | invited | joined`. Friends come from `profile_friend_ids(p_profile)` (supabase/profile_suggestions.sql), skip closed accounts (`deleted_at`), and are ordered by name.
- `invite_friend(p_profile uuid, p_kind text, p_id uuid, p_friend uuid, p_token text) returns jsonb` → `{ inviteId }`. Checks, in this order, raising with these exact messages:
  1. `p_kind` not in the 3 kinds → `22023` "Unknown invite type."
  2. `p_friend = p_profile` → `22023` "That's you."
  3. not `event_can_invite` → `42501` "You can't invite people to this one."
  4. `p_friend` not in `profile_friend_ids(p_profile)` → `22023` "You can only invite friends."
  5. already a member → `22023` "Already in."
  6. open invite exists → `22023` "Already invited."
  Trip insert: a `golf_trip_members` row the way `invite_golf_trip_member` inserts one (`display_name` / `email` from `profiles`, `invite_token_hash = golf_trip_invite_hash(p_token)`, `invited_by = p_profile`), plus `invited_profile = p_friend`. `p_token` is required for trips only (length ≥ 32, else `22023` "Invite secret is too short."). The existing email-unique index can raise `23505`: catch it and raise "Already invited.".
- `my_event_invites(p_profile uuid) returns jsonb` → array of `{ kind, inviteId, eventId, name, inviterName, scoring, needsHandicap, createdAt }`, newest first. Trip: `scoring = null`, `needsHandicap = false`, rows where `invited_profile = p_profile and invitation_status = 'pending'`. Skip anything p_profile is already a member of.
- `answer_event_invite(p_profile uuid, p_kind text, p_invite uuid, p_accept boolean, p_handicap numeric) returns uuid`: the event id on accept, `null` on decline. The invite must be p_profile's, else `42501` "This invite isn't yours.". Trip accept sets `profile_id = p_profile, invitation_status = 'accepted', claimed_at = now()` (exactly what `accept_golf_trip_invitation` sets). Trip decline sets what `decline_golf_trip_invitation` sets. An already-accepted invite returns the event id again.
- Tasks 4 and 6 fill in the `tourney` and `league` branches. In this task those branches raise `22023` "Unknown invite type.".

- [ ] **Step 1: Write the failing tests** in `lib/platform/eventFriendInvitesDatabase.test.ts`. Use the `setup()` / `makeTrip()` pattern from `golfTripInvitationsDatabase.test.ts`. Load `schema` via `database()`, then `golf_trips.sql`, `golf_trip_invitations.sql`, `profile_friends.sql`, `profile_suggestions.sql`, `tournament_codes.sql`, `tournament_invites.sql`, `leagues.sql`, and `event_friend_invites.sql` **twice**. Make friends by inserting accepted `profile_friend_requests` rows. Tests (one `test()` each):
  - `organizer invites a friend to a trip; it shows in their invites; accept puts them on the trip` — `my_event_invites(friend)` has one `{ kind: "trip", name: "Pinehurst", inviterName }`. After accept, the `golf_trip_members` row has `profile_id = friend` and `invitation_status = 'accepted'`, and `my_event_invites(friend)` is `[]`.
  - `decline drops it from their invites and the organizer sees declined`
  - `refuses: self, non-friend, already a member, already invited` — assert each exact message above.
  - `a player can't invite until the organizer turns players_can_invite on` — rejects "You can't invite people to this one.". After `set_players_can_invite(organizer, 'trip', id, true)`, it works.
  - `only the organizer can change the setting`
  - `turning the setting off keeps invites already sent` (Review Focus 3)
  - `an invite stays valid after the friendship ends` (Review Focus 1)
  - `someone else can't answer my invite` → "This invite isn't yours."
  - `accepting twice returns the same trip` (Review Focus 5)
  - `joined another way: invite drops off the list` (Review Focus 2) — accept a separate email invite for the same person, then `my_event_invites` is `[]`.
  - `friend_invite_list shows none / invited / joined, and null for outsiders`
- [ ] **Step 2: Run** `npx tsx --test lib/platform/eventFriendInvitesDatabase.test.ts`. Expected: FAIL (file `event_friend_invites.sql` not found).
- [ ] **Step 3: Write `supabase/event_friend_invites.sql`** with the interfaces above. Header comment like `tournament_invites.sql` (what it does, prerequisites: the 7 files loaded in Step 1, access, safe to re-run). Undo block at the end.
- [ ] **Step 4: Run** the same command. Expected: all PASS. Also run `npx tsx --test lib/platform/golfTripInvitationsDatabase.test.ts` to confirm nothing broke.
- [ ] **Step 5: Commit** — `git add supabase/event_friend_invites.sql lib/platform/eventFriendInvitesDatabase.test.ts` then `git commit -m "Invite friends: database for trips + shared invite functions"`.

### Task 2: Server — types, routes, notification

**Files:**
- Create: `lib/platform/eventInvites.ts`, `lib/platform/eventInvites.test.ts`, `lib/platform/eventInvitesServer.ts`, `lib/notifications/eventInvitePushes.ts`, `app/api/app/invites/route.ts`, `app/api/app/invites/[kind]/[id]/route.ts`, `app/api/app/invites/friends/route.ts`, `app/api/app/invites/setting/route.ts`
- Modify: `lib/notifications/catalog.ts` (lines 15, 96–101)

**Interfaces:**
- Consumes: the Task 1 SQL functions.
- Produces (`lib/platform/eventInvites.ts`, pure, imported by the app too):
  - `type EventKind = "trip" | "tourney" | "league"`; `isEventKind(v: unknown): v is EventKind`
  - `type FriendInviteStatus = "none" | "invited" | "joined"`
  - `type InviteFriend = { id: string; name: string; username: string | null; avatarPath: string | null; status: FriendInviteStatus }`
  - `type FriendInviteList = { canInvite: boolean; playersCanInvite: boolean; isOrganizer: boolean; friends: InviteFriend[] }`
  - `type EventInvite = { kind: EventKind; inviteId: string; eventId: string; name: string; inviterName: string; scoring: "Gross" | "Net" | null; needsHandicap: boolean; createdAt: string }`
  - `answerFromBody(body: unknown): { accept: boolean; handicap: number | null } | null`: `accept` must be a boolean. `handicap` is a finite number from −10 to 54, or null/missing. Anything else → `null`.
  - `inviteFromBody(body: unknown): { kind: EventKind; id: string; friend: string } | null` (uuid check like `app/api/profile/friends/route.ts`)
  - `settingFromBody(body: unknown): { kind: EventKind; id: string; on: boolean } | null`
- Produces (`lib/platform/eventInvitesServer.ts`, server-only): `friendInviteList(me, kind, id)`, `inviteFriend(me, kind, id, friend)` (makes the 24-byte base64url token for trips, like `inviteProfileToGolfTrip`, and calls `pushEventInvite` on success), `setPlayersCanInvite(me, kind, id, on)`, `myEventInvites(me)`, `answerEventInvite(me, kind, inviteId, accept, handicap)`. All return the same `Result<T>` shape as `leaguesServer.ts`.
- Routes: Bearer/session login through `getCurrentProfile()`. Signed out → 401 `{ ok: false, error: "Log in first." }`. `refused` → 400 with the SQL message. `not_installed` → 503 "Invites aren't switched on yet.". Responses: `GET /api/app/invites` → `{ ok, invites: EventInvite[] }`; `POST …/[kind]/[id]` → `{ ok, eventId: string | null }`; `GET …/friends` → `{ ok, list: FriendInviteList | null }` (404 when null); `POST …/friends` → `{ ok: true }` 201; `POST …/setting` → `{ ok: true }`. Every response sets `Cache-Control: private, no-store`.
- Catalog: the switch `tripInvites` keeps its **id** (it's saved in `profile_preferences`) and its label becomes `"Invites & requests"`. New kinds `tourneyInvited` ("Tourney invite") and `leagueInvited` ("League invite"): `switch: "tripInvites"`, `icon: "mail"`, `link: "/invites"`, `surfaces: ALL`, `approved: true`, wording = the Global Constraints copy, plus V2/V3 written in the same style as the trip invite's V2/V3.
- Push: `pushEventInvite(kind, eventId, inviterId, inviteeId)`. For a trip it calls the existing `sendTripInvite` path (`pushTripInviteTo`, link to the invite token page). For tourney/league it calls `sendPush({ to: [invitee], kind: "tourneyInvited" | "leagueInvited", values: { Player, Tourney | League }, groupId: eventId })`. Fire-and-forget like `tripPushes.ts` `quietly`.

- [ ] **Step 1: Write failing tests** in `lib/platform/eventInvites.test.ts`: `answerFromBody` accepts `{accept:true}` → `{accept:true, handicap:null}` and `{accept:true, handicap:12.3}`; returns `null` for `{accept:"yes"}`, `{accept:true, handicap:60}` and `{accept:true, handicap:"x"}`. `inviteFromBody` rejects `kind:"party"` and non-uuid ids. `settingFromBody` requires a boolean `on`. Add to the existing catalog test, if there is one (`lib/notifications/*.test.ts`), that both new kinds exist with 3 wordings each.
- [ ] **Step 2: Run** `npx tsx --test lib/platform/eventInvites.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the files above.
- [ ] **Step 4: Run** `npm test` (root). Expected: PASS, including the existing catalog / preferences tests (`preferencesDatabase.test.ts` checks the `tripInvites` id, which is unchanged). Then `npx tsc --noEmit` (root): no new errors.
- [ ] **Step 5: Commit** — `git commit -m "Invite friends: server routes + invite notifications"`.

### Task 3: App — friend picker in Trip Settings + Invites page list

**Files:**
- Create: `mobile/src/components/InviteFriendsSheet.tsx`, `mobile/src/components/play/EventInvites.tsx`
- Modify: `mobile/src/components/trips/TripSettings.tsx` (Players section, near the email invite at ~line 232), `mobile/src/app/invites.tsx`, `mobile/src/components/play/RoundInvites.tsx` (`useRoundInviteCount`), `mobile/src/lib/pushRoutes.ts` + `pushRoutes.test.ts`

**Interfaces:**
- Consumes: the Task 2 routes and types (import types from `@/lib/platform/eventInvites`).
- Produces:
  - `<InviteFriendsButton kind={EventKind} id={string} />`: loads `GET /api/app/invites/friends?kind&id`. It renders nothing unless `list.canInvite || list.isOrganizer`. It shows an **Invite friends** button (only when `canInvite`) that opens the sheet, plus, for the organizer only, a Yes / No row **"Players can invite friends"** that POSTs `/api/app/invites/setting` straight away and rolls back with the error message on failure.
  - Sheet: `AppModal` pageSheet + `SheetClose`, the shared search box filtering `friends` by name / username (case-insensitive, contains), and rows with a gold-ring avatar, the name and a button: **Invite** / greyed **Invited** / greyed **Joined**. On tap the row shows **Invited** straight away, and on an error it rolls back and shows the server message under that row. Empty list text: "No friends yet. Find golfers in Profile → Search.". Empty search: "No friends match.".
  - `<EventInvites onCount={(n: number) => void} />` on the Invites page, above `RoundInvites`: one row per `EventInvite`, "{inviterName} invited you to {name}" + a small kind label (Trip / Tourney / League) + **Accept** / **Decline**. Accept with `needsHandicap` first shows a handicap input (−10 to 54, `keyboardType="numbers-and-punctuation"`) and sends it. On success: trip → `router.push({ pathname: "/trips/[id]", params: { id } })`, league → `/leagues/[id]`, tourney → `/tourneys` with the id the way `TournamentInvite`'s `onOpen` does (check how `mobile/src/app/(tabs)/tourneys.tsx` opens one). Decline asks first ("Decline this invite?"), then removes the row. Errors show under the row.
  - Badge: the Play tab badge = round invites + event invites. `useRoundInviteCount` also fetches `/api/app/invites` and adds the count.
  - `pushRoutes`: the link `/invites` → `{ pathname: "/invites" }` (add `"/invites"` to the union).

- [ ] **Step 1: Write the failing test** in `mobile/src/lib/pushRoutes.test.ts`: `routeForLink("/invites")` (use the file's actual exported name) → `{ pathname: "/invites" }`.
- [ ] **Step 2: Run** `cd mobile && npx tsx --test src/lib/pushRoutes.test.ts` (or the `npm test` script in `mobile/package.json`). Expected: FAIL.
- [ ] **Step 3: Implement** the components and the edits. In TripSettings, put `<InviteFriendsButton kind="trip" id={trip.trip.id} />` at the top of the Players section, above the name + email invite.
- [ ] **Step 4: Run** `cd mobile && npm test && npx tsc --noEmit`. Expected: PASS, no type errors.
- [ ] **Step 5: Check end to end** against a local server with `event_friend_invites.sql` loaded (dev database, never prod). Organizer invites a friend → the friend's Invites page shows it → Accept opens the trip. Turn the setting on → a player sees **Invite friends**. Write down anything that couldn't be checked on a real phone.
- [ ] **Step 6: Commit** — `git commit -m "Invite friends: picker in Trip Settings + trip invites on the Invites page"`.

### Task 4: Database — Tourneys

**Files:**
- Modify: `supabase/event_friend_invites.sql`, `lib/platform/eventFriendInvitesDatabase.test.ts`

**Interfaces:**
- `code_tournament_invites` gets `profile_id uuid references profiles(id) on delete cascade`, `invited_by uuid references profiles(id) on delete set null` and `declined_at timestamptz`. `email` and `token_hash` drop `not null`, with `check (email is not null or profile_id is not null)` and `check (token_hash is not null or profile_id is not null)`, plus a unique index `(tournament_id, profile_id) where profile_id is not null and accepted_at is null and declined_at is null`. `name` = the friend's `display_name`. `handicap` stays null.
- The `tourney` branches of `event_can_invite` (organizer = `code_tournaments.organizer`, member = `code_tournament_is_member`), `friend_invite_list`, `invite_friend`, `my_event_invites` (`scoring` = tournament scoring, `needsHandicap = scoring = 'Net' and handicap is null`, skip `status = 'ended'`), and `answer_event_invite`. Accept calls `join_code_tournament(p_profile, code, coalesce(invite.handicap, p_handicap))` and marks `accepted_by` / `accepted_at` the way `accept_code_tournament_invite` does. Decline sets `declined_at`.
- Ended tourney: `invite_friend` raises `22023` "This one has ended." (check it before rule 3 for tourney/league).

- [ ] **Step 1: Write failing tests** mirroring Task 1's list for `tourney`, plus:
  - `Net tourney: accept without a handicap is refused, with one it joins` — assert the exact `join_code_tournament` message (Review Focus 4).
  - `email-link invites still work` — `add_code_tournament_invites` + `accept_code_tournament_invite` unchanged.
  - `ended tourney: invite refused and not listed`.
- [ ] **Step 2: Run** the test file. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** in the SQL file (`alter table … add column if not exists`, `alter column … drop not null`, `create or replace` the 5 functions).
- [ ] **Step 4: Run** the test file + `npx tsx --test lib/platform/codeTournamentsDatabase.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "Invite friends: database for tourneys"`.

### Task 5: App — Tourney Settings

**Files:**
- Modify: `mobile/src/components/tourneys/TournamentSettings.tsx` (at the top of the Invites part, above `<TournamentInvites>`), `mobile/src/components/play/EventInvites.tsx` (tourney open path, if Task 3 left it stubbed)

- [ ] **Step 1:** Add `<InviteFriendsButton kind="tourney" id={tournament.id} />`.
- [ ] **Step 2: Run** `cd mobile && npm test && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 3: Check end to end** as in Task 3 Step 5, with a Net tourney (handicap prompt) and an ended one (no button, because `canInvite` is false).
- [ ] **Step 4: Commit** — `git commit -m "Invite friends: picker in Tourney Settings"`.

### Task 6: Database — Leagues

**Files:**
- Modify: `supabase/event_friend_invites.sql`, `lib/platform/eventFriendInvitesDatabase.test.ts`

**Interfaces:**
- `create table if not exists league_invites (id uuid pk default gen_random_uuid(), league_id uuid not null references leagues(id) on delete cascade, profile_id uuid not null references profiles(id) on delete cascade, invited_by uuid references profiles(id) on delete set null, created_at timestamptz not null default now(), accepted_at timestamptz, declined_at timestamptz)` + a unique index `(league_id, profile_id) where accepted_at is null and declined_at is null`. RLS on, no policies, revoke from public / anon / authenticated.
- The `league` branches of the 5 functions (organizer = `leagues.organizer`, member = `league_is_member`). Accept calls `join_league(p_profile, code, p_handicap)` and sets `accepted_at`.

- [ ] **Step 1: Write failing tests** mirroring Task 4 for `league` (including Net handicap, ended, and code join still working).
- [ ] **Step 2: Run** the test file. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the test file + `npx tsx --test lib/platform/leagues.test.ts` + `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "Invite friends: database for leagues"`.

### Task 7: App — League Settings + spec status

**Files:**
- Modify: `mobile/src/components/leagues/LeagueSettings.tsx` (under `<CodeCard>` at ~line 53), `project_specs.md` (feature header → "BUILT <date>, not phone-checked; supabase/event_friend_invites.sql NOT yet run")

- [ ] **Step 1:** Add `<InviteFriendsButton kind="league" id={league.id} />`.
- [ ] **Step 2: Run** `cd mobile && npm test && npx tsc --noEmit`, then root `npm test`. Expected: PASS.
- [ ] **Step 3: Check end to end** as in Task 5, for a league.
- [ ] **Step 4:** Update the spec header line.
- [ ] **Step 5: Commit** — `git commit -m "Invite friends: picker in League Settings"`.

---

## Calls made while planning (not in the spec — owner can change)

- The Trip "Players can invite friends" row saves **straight away**, like the other Players-section actions (invite / remove). It is not behind Trip Settings' Save button, because it's its own database column, not part of the saved trip setup.
- The picker reads friends from a new `friend_invite_list` function instead of the profile friends list, so each row can show Invited / Joined.
- The notification switch keeps its saved id `tripInvites` and only its label changes, so nobody's existing setting resets.
