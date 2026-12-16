# Balata Live Follow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Anyone watching an event on Balata Live can Follow it; Trip Home's Balata Live box shows account followers' avatars + the total count; signed-in followers get push updates (after the owner approves the wording).

**Architecture:** One service-role-only table `live_follows` (event kind + id, either a profile or a browser id). Pure rules in `lib/platform/liveFollows.ts`; DB access in `lib/platform/liveFollowsServer.ts`; a public route keyed by watch code (website + app) and an app route for a trip's followers. Pushes hook into the existing round-start and card-submitted paths, gated on catalog `approved`.

**Tech Stack:** Next.js route handlers, Supabase (service role), Expo / React Native, node:test via `tsx --test`.

**Spec:** `project_specs.md` → "## Feature: Balata Live — Follow (owner request 2026-12-16)".

## Global Constraints

- **Side:** Server + Website + App. SQL is written, never run by Claude (owner runs it). Website deploy before the app build.
- Never "·" between pieces of info in UI text. Spectral for text (Barlow only for tiny caps if needed). Short course names in pushes (sendPush already does it).
- Not signed in: no email or name collected. Counted once per browser; "Create an account to get updates".
- Avatars only for account followers; the count = all follows (account + browser).
- Trip members never see Follow on their own trip (server refuses with code "member").
- Anonymous follows limited: at most 20 new browser follows per network (hashed IP) per hour, and the browser id must be our own random cookie value.
- Pushes to followers only for catalog entries with `approved: true` (the three new kinds start `approved: false`).
- No commits: the owner commits in batches.

## Review Focus

- A signed-in viewer who first followed signed out on the same browser → following signed in adds the account follow; the old browser follow is removed so they count once.
- Event made Private after people followed → the follow route answers "missing"; Home still shows the count (members only); no pushes leak event names to followers while private.
- Follow spam: missing/garbage browser id cookie, or > 20 browser follows per hour from one network → 429, nothing written.
- Followers sheet / avatars when a follower deleted their account → row is gone (on delete cascade), count drops, nothing breaks.
- Table not installed yet (SQL not run) → routes answer `not_installed` (503); Home shows the Balata Live box with nothing extra; the website hides Follow.

---

### Task 1: SQL + pure rules

**Files:**
- Create: `supabase/live_follows.sql`
- Create: `lib/platform/liveFollows.ts`
- Test: `lib/platform/liveFollows.test.ts`

**Interfaces:**
- Produces:

```ts
export type FollowEventKind = "trip" | "tournament" | "league";
export type FollowPerson = { profileId: string; name: string; username: string | null; photoUrl: string | null };
export type FollowerSummary = { count: number; people: FollowPerson[] }; // people = up to 3, newest first
export const ANON_FOLLOWS_PER_HOUR = 20;
export function isBrowserId(value: string | null | undefined): value is string; // /^[A-Za-z0-9_-]{22,64}$/
export function newBrowserId(): string; // 32 url-safe random chars (crypto.getRandomValues)
export function followerSummary(rows: { profileId: string | null; createdAt: string }[], people: Map<string, FollowPerson>, total?: number): FollowerSummary;
export function followCountLabel(count: number): string; // "" for 0, "12", "1.2K" (reuse matchComments shortCount if exported)
```

SQL (pattern of `supabase/live_round_settings.sql`: header comment with purpose, access "service role only", prerequisites, "Safe to run more than once", `begin; … commit;`, Undo):
`live_follows(id uuid pk default gen_random_uuid(), event_kind text not null check (event_kind in ('trip','tournament','league')), event_id uuid not null, profile_id uuid references profiles(id) on delete cascade, browser_id text check (char_length(browser_id) between 22 and 64), ip_hash text, created_at timestamptz not null default now(), check ((profile_id is null) <> (browser_id is null)))`; unique index on (event_kind, event_id, profile_id) where profile_id is not null; unique on (event_kind, event_id, browser_id) where browser_id is not null; index on (ip_hash, created_at); RLS on; revoke all from anon, authenticated.

- [ ] **Step 1: Failing tests** in liveFollows.test.ts: `isBrowserId` accepts `newBrowserId()` and rejects `""`, `"abc"`, `"x".repeat(65)`, `"has space…"`; `followerSummary` counts every row (browser rows too), `people` = only profile rows that have a person, newest first, max 3; `followCountLabel(0) === ""`, `(12) === "12"`, `(1200) === "1.2K"`; output never contains "·".
- [ ] **Step 2: Run** `npx tsx --test lib/platform/liveFollows.test.ts` → FAIL (module not found).
- [ ] **Step 3: Implement** liveFollows.ts; write the SQL file.
- [ ] **Step 4: Run** the test → PASS.

### Task 2: Server + routes

**Files:**
- Create: `lib/platform/liveFollowsServer.ts`
- Create: `app/api/watch/[code]/follow/route.ts`
- Create: `app/api/app/golf-trips/[tripId]/followers/route.ts`
- Test: `lib/platform/liveFollows.test.ts` (pure request parsing added there)

**Interfaces:**
- Consumes: Task 1; `find_watch_code` RPC (returns `{ kind, id, organizer }` or null); `getCurrentProfileForRequest(request)`; `createSupabaseServiceRoleClient()`.
- Produces:

```ts
// liveFollowsServer.ts ("server-only")
export type FollowState = { following: boolean; count: number; signedIn: boolean; member: boolean };
export async function eventForCode(code: string): Promise<{ kind: FollowEventKind; id: string } | null | "not_installed">;
export async function followState(event, who: { profileId: string | null; browserId: string | null }): Promise<FollowState | "not_installed">;
export async function follow(event, who, ipHash: string): Promise<FollowState | "member" | "rate_limited" | "not_installed">;
export async function unfollow(event, who): Promise<FollowState | "not_installed">;
export async function tripFollowers(tripId: string, all: boolean): Promise<(FollowerSummary & { list?: FollowPerson[] }) | "not_installed">;
export async function followerProfileIds(event): Promise<string[]>;
export function hashIp(ip: string): string; // sha256 with process.env.SUPABASE_SERVICE_ROLE_KEY as salt
```

Routes: `GET/POST/DELETE /api/watch/[code]/follow` → `{ ok, following, count, signedIn, member }`; browser cookie `balata_follow` (httpOnly, SameSite=Lax, Secure in prod, 2 years) set on first anonymous POST when missing/invalid; signed-in POST also deletes that browser's follow of the same event. Errors: 404 missing, 403 `member`, 429 `rate_limited`, 503 `not_installed`. `GET /api/app/golf-trips/[tripId]/followers[?all=1]` → members only (401 signed out, 403 not a member) → `{ ok, count, people, list? }`. Code check same regex as `/api/watch/[code]`. `Cache-Control: no-store`.

- [ ] **Step 1: Failing test** `"follow request parsing"` for a pure `parseFollowCode(code)` in liveFollows.ts (accepts "W2ABCD"/"w2-abcd", rejects others) → run → FAIL.
- [ ] **Step 2: Implement** parseFollowCode, the server file and both routes.
- [ ] **Step 3: Run** `npx tsx --test lib/platform/liveFollows.test.ts` → PASS; `npx tsc --noEmit -p .` filtered to the new files → no errors; `npx eslint` on the new files → clean.
- [ ] **Step 4: Dev check:** with the dev server, `curl -i -X POST http://localhost:3000/api/watch/WXXXXX/follow` → 404 `missing` (unknown code) or 503 `not_installed` before the SQL is run. Record which.

### Task 3: Website Follow button

**Files:**
- Create: `components/tap-in/FollowButton.tsx` (+ `FollowButton.module.css`)
- Modify: `components/tap-in/LiveHeader.tsx` (place it at the header's right)

Behavior: loads `GET /api/watch/<code>/follow`; hidden on `not_installed`, `member`, missing. "Follow" → POST → "Following" (tap again = DELETE). Signed out after following: a line under it "Create an account to get updates" linking to the website's existing sign-up page (find the path the site already links to for sign-up; do not invent one). 429 → "Too many follows from here. Try again later." Spectral text, Balata look of the header.

- [ ] **Step 1: Build** the button and place it.
- [ ] **Step 2: Run** `npx tsc --noEmit -p .` filtered to touched files → clean; `npx eslint` touched files → clean.
- [ ] **Step 3: Browser check** `/dev` Balata Live sample page (or a real watch code) in Chrome at phone width: Follow toggles; signed-out nudge shows. If the table isn't installed the button is hidden: record that.

### Task 4: App — Home avatars + followers sheet, Follow in the Balata Live list

**Files:**
- Create: `mobile/src/lib/useTripFollowers.ts` (GET followers, refresh every 60s; null while loading; `"off"` on not_installed)
- Create: `mobile/src/components/trips/TripFollowersSheet.tsx` (85% slide-up, sheet-close standard: X bottom-right, grab line; list of account followers with Avatar + name + username)
- Modify: `mobile/src/components/trips/TripHome.tsx` (Balata Live row: up to 3 overlapping `Avatar` 24pt with gold ring + count label, between the text and the divider; tap → sheet; nothing when count 0 / loading / off; row height unchanged 56)
- Modify: `mobile/src/app/live.tsx` (each trip row a Follow / Following pill when signed in via `/api/watch/<code>/follow`; rows without a code: no pill)
- Modify: `mobile/src/app/dev/trip.tsx` + `mobile/src/lib/mockTripServer.ts` (simulator: "Followers" conditional None / Few / Many, sample people)

- [ ] **Step 1: Build** the hook, sheet, Home row and list pill.
- [ ] **Step 2: Run** `cd mobile && npx tsc --noEmit` → no errors in touched files.
- [ ] **Step 3: Bundle** `curl … TripHome.bundle?platform=ios…` → 200 and contains "followers".

### Task 5: Follower pushes (gated)

**Files:**
- Modify: `lib/notifications/catalog.ts` (3 kinds, `approved: false`, 3 wording versions each, switch "scoresPosted", audience "Followers", link the watch page): `followRoundStarted` ("{Trip} Round {Round} is underway at {Course}"), `followRoundFinal` ("{Trip} Round {Round} is final"), `followTripFinal` ("{Trip} is final. See the results").
- Create: `lib/notifications/followPushes.ts`: `pushFollowers(tripId, kind, values)` → reads `followerProfileIds`, drops trip members, sends only when `catalogEntry(kind).approved`.
- Modify: `lib/notifications/tripPushes.ts` `pushCardSubmitted` (round final → followRoundFinal; last round → also followTripFinal); `app/api/golf-trips/[tripId]/scoring/start/route.ts` (first group of a round started → followRoundStarted).
- Test: `lib/notifications/catalog.test.ts` already checks every entry; add `lib/notifications/followPushes.test.ts` for a pure `followPushPlan(kind, approved, followers, members)` → recipients (none when not approved; members removed).

- [ ] **Step 1: Failing test** for `followPushPlan` → run → FAIL.
- [ ] **Step 2: Implement**; add catalog entries.
- [ ] **Step 3: Run** `npx tsx --test lib/notifications/followPushes.test.ts lib/notifications/catalog.test.ts` → PASS.
- [ ] **Step 4: Update** project_specs.md heading → "BUILT 2026-12-16 uncommitted; live_follows.sql NOT run; push wording awaiting approval", and list the wording for the owner in the final message.
