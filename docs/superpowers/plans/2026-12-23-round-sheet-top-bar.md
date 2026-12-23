# Round Sheet Top Bar (Part 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every round sheet (live and saved) gets a top bar: Like (♥ + count + who liked) on the left; Follow Round / Followers / Followed (+ count + list) and Share on the right, with the golfer's gear rightmost.

**Architecture:** One SQL file adds `round_follows` + `round_likes`. Pure rules live in `lib/platform/roundSocial.ts`; DB work in `lib/platform/roundSocialServer.ts`; one API route `app/api/app/live-rounds/[profileId]/social`. The app reads it with `useRoundSocial`, draws `RoundTopBar` + `RoundPeopleSheet`, and `LiveRoundSheetView` shows the bar where the gear sits today. The simulator's pretend server answers the new route.

**Tech Stack:** Next.js API routes + Supabase (service role), Expo / React Native (`mobile/`), `tsx --test` (node:test).

**Spec:** `docs/superpowers/specs/2026-12-23-round-sheet-share-follow-like-design.md` (Part 1 only; Parts 2 and 3 get their own plans).

## Global Constraints

- Side: App (`mobile/`) + Server. No website UI (app-first; `scripts/check-app-first.mjs` must pass).
- Font Spectral (via `~/components/Text.tsx` + `fonts`), 16px gutter (`gutter`), no "·" separators, fixed layout: buttons never shift when state changes.
- Share = existing `shareLink` + `SHARE_ICON` only, never a Copy button.
- Account required to like or follow. Signed out → toast "Create an account to follow." / "Create an account to like." Nothing saved.
- A Follow and a Like are for ONE golfer's round: every key is (round key, golfer profile id).
- Private round or a viewer who may not watch (`canWatch` false, blocked) → refused, and the bar is hidden for them. The golfer always sees their own bar.
- Likes / follows do NOT depend on the Comments & reactions switch (they're separate from emoji reactions).
- Follow allowed only while the round is live; after submit, no new follows, the list stays, and a follower can remove themselves.
- The golfer can't like or follow their own round; they see the counts and lists.
- Other sheets open INSIDE the round sheet (iOS shows one pop-up at a time) via `innerSheet`.
- Owner runs the SQL; until then the route answers 503 `not_installed` and the bar shows only Share (+ gear).

## Review Focus

1. **Live round finishes while the sheet is open:** next load shows "Followed N", no Follow button, list kept. Test in Task 2 (`phaseFor` final) and Task 3 (follow after final refused).
2. **Saved round opened from the profile uses `saved:<id>` while likes were made on the live key:** counts must match. Test in Task 3 (`canonicalKey` maps both keys to one).
3. **Double tap on Like / Follow:** one row, not two; count changes by 1. Unique index + upsert in Task 1/3; optimistic toggle test in Task 4.
4. **Blocked person:** not in lists, can't like / follow. Test in Task 3.
5. **SQL not run yet:** sheet still opens, Share still works, no error banner. Test in Task 4 (503 → `social: "off"`).

---

### Task 1: SQL file

**Files:**
- Create: `supabase/round_follows_likes.sql`

- [ ] **Step 1: Write the file** modeled on `supabase/live_follows.sql` (header comment saying NOT run, service-role only, safe to run twice, undo block):
  - `round_follows (id uuid pk default gen_random_uuid(), round_key text not null check (char_length(round_key) between 3 and 200), player uuid not null references profiles(id) on delete cascade, follower uuid not null references profiles(id) on delete cascade, created_at timestamptz not null default now())`, unique `(round_key, player, follower)`, index `(round_key, player, created_at desc)`, index `(follower, created_at desc)` (Part 2 reads "rounds I follow").
  - `round_likes` same shape with `liker` instead of `follower`.
  - RLS on, `revoke all ... from anon, authenticated`. No policies.
  - No `ended_at`: "after submit" is worked out from the live round's status (cheaper, no hook in every submit route). Note this in the header.
- [ ] **Step 2: Commit** `git add supabase/round_follows_likes.sql && git commit -m "Round sheet: SQL for round follows and likes (not run)"`

### Task 2: Pure rules

**Files:**
- Create: `lib/platform/roundSocial.ts`
- Test: `lib/platform/roundSocial.test.ts`

**Interfaces:**
- Produces:
  - `type SocialPhase = "live" | "after"`
  - `type SocialPerson = { profileId: string; name: string; username: string | null; photoUrl: string | null }`
  - `type RoundSocial = { phase: SocialPhase; mine: boolean; signedIn: boolean; likes: number; liked: boolean; follows: number; following: boolean }`
  - `type SocialAction = "like" | "unlike" | "follow" | "unfollow"`
  - `parseSocialAction(value: unknown): SocialAction | null`
  - `phaseFor(round: { status: "live" | "final" } | null, isCurrent: boolean): SocialPhase` → "live" only when `isCurrent && round.status === "live"`.
  - `actionAllowed(a: SocialAction, s: { phase: SocialPhase; mine: boolean }): boolean` → false when `mine`; "follow" false when phase "after"; "unfollow" always true for a non-owner (remove yourself after).
  - `followLabel(s: { phase: SocialPhase; mine: boolean; following: boolean }): string` → mine+live "Followers"; phase after "Followed"; else following ? "Following" : "Follow Round".

- [ ] **Step 1: Write failing tests**

```ts
test("phase: live only for the current round still live", () => {
  assert.equal(phaseFor({ status: "live" }, true), "live");
  assert.equal(phaseFor({ status: "final" }, true), "after");
  assert.equal(phaseFor({ status: "live" }, false), "after");
  assert.equal(phaseFor(null, false), "after");
});
test("actions: no follows after submit, owner can't like or follow, anyone can remove themselves", () => {
  assert.equal(actionAllowed("follow", { phase: "after", mine: false }), false);
  assert.equal(actionAllowed("unfollow", { phase: "after", mine: false }), true);
  assert.equal(actionAllowed("like", { phase: "after", mine: false }), true);
  assert.equal(actionAllowed("like", { phase: "live", mine: true }), false);
  assert.equal(actionAllowed("follow", { phase: "live", mine: true }), false);
});
test("labels match the owner's layout", () => {
  assert.equal(followLabel({ phase: "live", mine: true, following: false }), "Followers");
  assert.equal(followLabel({ phase: "after", mine: true, following: false }), "Followed");
  assert.equal(followLabel({ phase: "after", mine: false, following: true }), "Followed");
  assert.equal(followLabel({ phase: "live", mine: false, following: false }), "Follow Round");
  assert.equal(followLabel({ phase: "live", mine: false, following: true }), "Following");
});
test("parseSocialAction", () => {
  assert.equal(parseSocialAction("like"), "like");
  assert.equal(parseSocialAction("delete"), null);
});
```

- [ ] **Step 2:** `npx tsx --test lib/platform/roundSocial.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Implement the exports above.
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5: Commit** `"Round sheet: like/follow rules"`

### Task 3: Server + API route

**Files:**
- Modify: `lib/platform/liveRoundEngagementServer.ts` — export two helpers that already exist inside it: `export async function canonicalRoundKey(playerId: string, key: string): Promise<string>` (= `discussionKeys(...).canonical`) and `export async function roundIsPrivate(playerId: string, key: string): Promise<boolean>` (= `roundSwitchOn(...).private`, catching to false like `engagementAccess` does). Do not change their behavior.
- Create: `lib/platform/roundSocialServer.ts`
- Create: `app/api/app/live-rounds/[profileId]/social/route.ts`
- Test: `lib/platform/roundSocialServer.test.ts` (inject the DB + lookups; see below)

**Interfaces:**
- Consumes: Task 2 exports; `canWatchFacts` (`lib/platform/liveRoundsServer.ts`), `canWatch` (`lib/platform/liveRoundWatch.ts`), `loadPlayerLiveRound`, `roundKey`, the two new exports above, `profilePhotoUrl` (same profile columns as `authors()` in the engagement server).
- Produces:
  - `type SocialResult<T> = { ok: true; value: T } | { ok: false; code: "not_installed" | "refused" | "signed_out" | "failed"; message?: string }`
  - `loadRoundSocial(viewerId: string | null, playerId: string, key: string): Promise<SocialResult<RoundSocial>>`
  - `changeRoundSocial(viewerId: string | null, playerId: string, key: string, action: SocialAction): Promise<SocialResult<RoundSocial>>` (returns the fresh state)
  - `roundSocialPeople(viewerId: string | null, playerId: string, key: string, list: "likes" | "follows"): Promise<SocialResult<SocialPerson[]>>` (newest first, max 500, blocked people removed)
  - Route: `GET ?key=` → `{ ok, data: RoundSocial }`; `GET ?key=&list=likes|follows` → `{ ok, data: SocialPerson[] }`; `POST { key, action }` → `{ ok, data: RoundSocial }`. Status codes like `settings/route.ts`: 400 bad, 401 `signed_out` ("Create an account to follow." for follow, "Create an account to like." for like), 403 refused, 503 not_installed, 500 failed. Same `UUID` and `KEY` regexes as `settings/route.ts`. `Cache-Control: no-store`.

Rules inside `roundSocialServer.ts`:
- Key = `canonicalRoundKey(playerId, key)` for every read and write (so `saved:<id>` and the live key share one set).
- Access: viewer === player → allowed. Else needs `canWatch(await canWatchFacts(viewer, player))` and `!roundIsPrivate(player, key)`; otherwise `refused`.
- Phase: `live = await loadPlayerLiveRound(playerId)`; `phaseFor(live, !!live && roundKey(live) === canonical)`. A key that is neither the current round nor a saved round (`savedRoundForKey`) → `refused` ("This round isn't available.").
- Writes: `actionAllowed` false → `refused`. like/follow = upsert ignoring the unique conflict; unlike/unfollow = delete the viewer's row. Signed out (null viewer) on GET or POST → `signed_out` (401). The app hook turns a 401 GET into `{ phase: "live", mine: false, signedIn: false, likes: 0, liked: false, follows: 0, following: false }` so the buttons still show and a tap gives the toast.
- Missing table (`42P01` / `PGRST205`, same `MISSING` set the engagement server uses) → `not_installed`.
- Testing seam: export `createRoundSocial(deps)` where `deps` = `{ db, canWatchFacts, loadPlayerLiveRound, canonicalRoundKey, roundIsPrivate, savedRoundExists, blockedWith }`, and have the three exported functions use a default instance. Tests pass in-memory fakes.

- [ ] **Step 1: Write failing tests** (`roundSocialServer.test.ts`, fakes for deps):
  - `"like twice = one like"`: like, like → `likes === 1, liked === true`.
  - `"follow after final is refused, unfollow after final works"`: live status final → follow `refused`; seeded follow row → unfollow ok, `follows` drops by 1.
  - `"saved key and live key share counts"`: `canonicalRoundKey` maps `saved:r1` → `play:abc`; like on `play:abc`, load on `saved:r1` → `likes === 1`.
  - `"private round refused for others, fine for the golfer"`.
  - `"blocked viewer refused; blocked people hidden from lists"`.
  - `"owner can't like own round"` → `refused`.
  - `"signed out POST → signed_out"`.
  - `"missing table → not_installed"`.
- [ ] **Step 2:** `npx tsx --test lib/platform/roundSocialServer.test.ts` → FAIL.
- [ ] **Step 3:** Implement `roundSocialServer.ts`, the two exports in the engagement server, and the route.
- [ ] **Step 4:** Tests → PASS; then `npm test` (root) → all PASS; `npx tsc --noEmit` (root) → no errors.
- [ ] **Step 5: Commit** `"Round sheet: like/follow server + API"`

### Task 4: App data hook + simulator server

**Files:**
- Create: `mobile/src/lib/useRoundSocial.ts`
- Modify: `mobile/src/lib/mockLiveRoundServer.ts` (answer `/api/app/live-rounds/<id>/social` GET + POST for sim ids; in-memory like/follow state per key; add `social?: { likes: number; follows: number; liked: boolean; following: boolean; phase: SocialPhase; signedIn: boolean }` to `LiveSim`)
- Test: `mobile/src/lib/mockLiveRoundServer.test.ts` (extend)

**Interfaces:**
- Consumes: Task 2 types (import from `@/lib/platform/roundSocial`), Task 3 route.
- Produces: `useRoundSocial(profileId: string, key: string | null): { social: RoundSocial | "off" | null; toggleLike(): void; toggleFollow(): void; people(list: "likes" | "follows"): Promise<SocialPerson[] | null>; removeMe(): void }`
  - `null` = loading or no key; `"off"` = 503 not_installed or 403 refused (bar shows Share only).
  - Toggles are optimistic (flip + count ±1 at once), put back on failure with a toast: 401 → the server's message; else "Couldn't save that. Try again."
  - Reload on the same signal + slow check `useEngagement` uses (`useLiveSignal` on `liveTalkChannel(profileId)` + `useCheckWhileOpen`), so counts move while open. Reset when `profileId:key` changes.
  - `removeMe` = POST unfollow (used from the Followed list).

- [ ] **Step 1: Write failing tests** in `mockLiveRoundServer.test.ts`: `"sim social: like toggles count"` (GET → likes 3, POST like → likes 4 liked true, POST unlike → 3) and `"sim social: follow refused when phase after"` (POST follow → 403).
- [ ] **Step 2:** `cd mobile && npx tsx --test src/lib/mockLiveRoundServer.test.ts` → FAIL.
- [ ] **Step 3:** Implement the mock branch and `useRoundSocial`.
- [ ] **Step 4:** Test → PASS; `cd mobile && npm run typecheck` → no errors.
- [ ] **Step 5: Commit** `"Round sheet: app like/follow hook + sim server"`

### Task 5: Top bar + people sheet on the round sheets

**Files:**
- Create: `mobile/src/components/friends/RoundTopBar.tsx`
- Create: `mobile/src/components/friends/RoundPeopleSheet.tsx`
- Modify: `mobile/src/components/friends/LiveRoundSheet.tsx` (`LiveRoundSheetView`: new prop `topBar?: ReactNode` rendered in the spot of `styles.settingsButton` but full width, `left: gutter, right: 12`; hidden when `compact`, same as the gear today. `LiveRoundSheet` builds it from `profileId` + `liveKey`.)
- Modify: `mobile/src/components/friends/SavedRoundSheet.tsx` (build the bar from `post.ownerId` + `post.key`; keep Appeal + gear on the right)

**Interfaces:**
- Consumes: Task 4 hook; `shareLink`, `SHARE_ICON`, `shareUrl`; `Avatar`; `SlideUp`; `followCountLabel` from `@/lib/platform/liveFollows` for counts.
- Produces:
  - `useRoundTopBar({ profileId, roundKey, username, name, gear }: { profileId: string; roundKey: string | null; username: string | null; name: string; gear?: ReactNode }): { topBar: ReactNode; innerSheet: ReactNode | null }` — callers pass `innerSheet` on to `LiveRoundSheetView` (combine with the settings / appeal sheet: whichever is open).
  - `RoundPeopleSheet({ title, people, canRemoveMe, onRemoveMe, onClose })` — title "Liked by" / "Followers" / "Followed"; rows like `TripFollowersSheet` (40px `Avatar`, name, @username, tap → profile). When `canRemoveMe`, a "Remove me" text button on my own row (after-phase Followed list only). Empty state "No one yet".

Layout (fixed widths so nothing shifts):

```
[♥ 12]                    [Follow Round 8] [Share] [⚙]
```
- Like: heart SF Symbol `heart` / `heart.fill` (outline `colors.white`, filled `colors.goldBright`), count text beside it; heart tap = `toggleLike` (the golfer's own heart isn't pressable, it just shows the count); count tap = "Liked by" sheet. Count hidden at 0 but its space kept.
- Follow pill: label from `followLabel`; pill style = `FollowPill` (gold outline, filled when following). For the golfer and for "Followed" it's not a toggle: the whole pill opens the list. For a watcher live, the label part toggles and the count part opens the list.
- Share: 44×44 `SHARE_ICON` like `WatchScreen`'s `ShareButton`. Live → `shareUrl(`/profile/${username}/live`)`, saved → `shareUrl(`/profile/${username}`)`, text `"${name}'s round on Balata"`. No username → hide Share. Failure toast "Couldn't share. Try again."
- `social === "off"` → only Share (+ gear). `null` → reserve the space, draw nothing.

- [ ] **Step 1:** Build the two components and wire both sheets.
- [ ] **Step 2:** `cd mobile && npm run typecheck && npm test` → no errors, all PASS.
- [ ] **Step 3:** `node scripts/check-app-first.mjs` (repo root) → passes.
- [ ] **Step 4: Commit** `"Round sheet: top bar with Like, Follow Round, Share"`

### Task 6: Simulator controls + check on the real screens

**Files:**
- Modify: `mobile/src/components/dev/LiveRoundSimulator.tsx` (controls feeding `LiveSim.social`)

- [ ] **Step 1:** Add controls (owner rule: every state gets a sim control): Phase (Live / After submit), Viewer (Golfer / Watcher / Signed out — reuse the existing viewer control if it covers this), Liked (on/off), Following (on/off), Counts (0 / 12 / 1.2K), Social not installed. These feed the mock so the REAL sheet shows each layout.
- [ ] **Step 2:** Run the Expo app (`cd mobile && npx expo start`), open Building blocks → Simulators → Live round, and check all four layouts from the spec, the three lists, Remove me, signed-out toast, and that nothing shifts when toggling. Screenshot each for the owner.
- [ ] **Step 3:** `cd mobile && npm run typecheck && npm test` → PASS.
- [ ] **Step 4: Commit** `"Round sheet sim: like/follow states"`

### Owner steps after this plan (not code)

1. Run `supabase/round_follows_likes.sql` in Supabase → SQL Editor.
2. Deploy the website (the new API route) before the next TestFlight build.
3. Check it on the phone in the simulator, then on a real round.
