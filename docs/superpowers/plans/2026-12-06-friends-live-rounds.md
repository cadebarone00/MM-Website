# Friends' Live Rounds + Friends Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let golfers see which friends are playing right now, watch one player's round live (Play, Trip, Tourney, League), get pushes for start / eagle-or-ace / finish, and move Friends into its own page (Friends · Playing · Suggested).

**Architecture:** Pure TypeScript in `lib/` turns each round source (shared Play rounds, trip scoring, code tournaments, leagues) into one `LiveRound` shape and decides who may watch. A server loader reads the existing tables (no score copies) and serves two `/api/app/live-rounds/*` routes plus a `liveNow` flag on someone's profile. Pushes hook into the routes that already save starts, scores and submits. The Expo app gets a Friends page, a live round page and a Live now badge.

**Tech Stack:** Next.js API routes, Supabase (service-role reads + one SQL file), Expo Router (React Native), `node:test` via `tsx --test`.

**Spec:** `docs/superpowers/specs/2026-12-06-friends-live-rounds-design.md`

## Global Constraints

- **Side:** App + Server. No website pages (app-first, `docs/architecture/app-first.md`).
- Watch rule: viewer = player → yes; either blocked the other (`profile_blocks`) → no; `profiles.rounds_visibility = 'public'` → yes; `'private'` → only accepted friends (`profile_friend_requests.status = 'accepted'`, either direction). Per-round `player_rounds.visibility` is ignored.
- Event extras (match/team, tourney place, league place) only when the event's `live_visibility` is `'public'` or the viewer is a member/organizer. `'link'` (Link only) counts as not public.
- Tourney = code tournaments only (`code_tournaments*`). League = one round; extra = place on that round's leaderboard.
- Final shows for `FINAL_MINUTES = 60` after submit, then the player is not live.
- Pushes go only to the player's **friends** who may watch and have the new `friendRounds` switch on. Eagle-or-better / ace once per player per hole per round.
- Polling: live round page 4000 ms (`POLL_MS` in `mobile/src/lib/useLiveRound.ts`); Playing tab 15000 ms; both only while focused and app in front.
- Missing SQL file must not crash anything: treat as "nobody live" / "no push dedupe → don't send moment pushes".
- App look: 16px gutter token, Spectral, gold-ring avatars, standard search/tab look, `colors`/`fonts` from `~/lib/theme.ts`.
- Several agents share this working tree: commit only your own files (`git commit -- <paths>`), never stash/reset/checkout.
- Copy (exact):
  - Empty Playing tab: `None of your friends are playing right now.`
  - Push started: title `{Player} started a round`, body `{Course} · tap to follow along`
  - Push eagle: title `{Player} made eagle on {Hole}!`, body `{Course}` (albatross or better uses the same eagle wording)
  - Push ace: title `Hole-in-one! {Player} aced {Hole}`, body `{Course}`
  - Push finished: title `{Player} shot {Score} ({ToPar})`, body `{Course}`
  - Settings switch label: `Friends' rounds`

## Review Focus

1. **A friend in a Private profile is watched by a non-friend** (stale friendship removed mid-round, or a block added): `/api/app/live-rounds/<id>` must answer `not-live` (same as truly not playing). Test in Task 2 + Task 5.
2. **Player in a shared round who was invited but never joined, or removed:** never shows as live. Test in Task 3 (`fromSharedRound` returns null for non-`joined`).
3. **Re-saving or editing a score on a hole** (eagle → par → eagle): moment push sent once only. Test in Task 6 (dedupe key).
4. **Round with no yardages (custom course) or 9 holes / start on 10:** card and page show without yards, `thru` counts holes played, "Now on" follows play order. Test in Task 1.
5. **Player finished more than 60 minutes ago, or round ended by host without submitting:** drops off Playing and badge. Test in Task 1 (`isLive`) + Task 3.

---

### Task 1: The live round shape and its pure builder

**Files:**
- Create: `lib/platform/liveRounds.ts`
- Test: `lib/platform/liveRounds.test.ts`

**Interfaces:**
- Produces:
```ts
export type LiveRoundKind = "play" | "trip" | "tourney" | "league";
export const FINAL_MINUTES = 60;
export interface LiveRoundPlayer { profileId: string; name: string; username: string | null; photoUrl: string | null }
export interface LiveRoundHole { hole: number; par: number; yards: number | null; strokes: number | null; putts: number | null; fairway: ShotResult | null; green: ShotResult | null }
export interface LiveRoundEvent { name: string; extra: LiveRoundExtra | null }
export type LiveRoundExtra =
  | { kind: "trip"; match: string | null; team: string | null }
  | { kind: "tourney"; place: string | null }
  | { kind: "league"; place: string | null };
export interface LiveRoundInput {
  kind: LiveRoundKind; sourceId: string; player: LiveRoundPlayer;
  course: string; tee: string | null; order: number[]; // play order of hole numbers
  par: number[]; yards: (number | null)[] | null;      // index 0 = hole 1
  scores: { hole: number; strokes: number | null; putts?: number | null; fairway?: ShotResult | null; green?: ShotResult | null }[];
  tracked: { putts: boolean; fairways: boolean; greens: boolean };
  startedAt: string; finishedAt: string | null; event: LiveRoundEvent | null;
}
export interface LiveRound {
  kind: LiveRoundKind; sourceId: string; player: LiveRoundPlayer; course: string; tee: string | null;
  totalYards: number | null; holes: LiveRoundHole[];   // in play order
  toPar: number; thru: number; pace: number | null;    // pace = projected total strokes
  currentHole: { hole: number; yards: number | null } | null; // first unscored hole in play order; null when all scored
  stats: { fairways: string | null; greens: string | null; putts: number | null }; // null when not tracked, e.g. "6/9"
  status: "live" | "final"; startedAt: string; finishedAt: string | null; event: LiveRoundEvent | null;
}
export interface LiveRoundCard { kind: LiveRoundKind; player: LiveRoundPlayer; course: string; tee: string | null; toPar: number; thru: number; currentHole: LiveRound["currentHole"]; status: LiveRound["status"]; eventName: string | null }
export function buildLiveRound(input: LiveRoundInput): LiveRound;
export function isLive(input: Pick<LiveRoundInput, "finishedAt">, now: Date): boolean; // false when finishedAt older than FINAL_MINUTES
export function liveCard(round: LiveRound): LiveRoundCard;
export function sortCards(cards: LiveRoundCard[]): LiveRoundCard[]; // live before final, then thru desc, then name
export function toParLabel(toPar: number): string; // 0 → "E", 3 → "+3", -2 → "-2"
```
- `ShotResult` from `lib/platform/playerRounds.ts`. Fairways count only par 4/5 holes with a fairway result; "hit" = `center`. Greens "hit" = `center`. Pace = `round(strokesSoFar / parSoFar * totalPar)` when thru ≥ 1, else null.

- [ ] **Step 1: Write the failing tests** in `lib/platform/liveRounds.test.ts`:
  - `buildLiveRound counts thru, toPar and pace`: 18-hole par 72, holes 1–3 strokes 5,4,3 on pars 4,4,4 → `thru 3`, `toPar 0`, `pace 72`, `currentHole {hole: 4, yards: <yards[3]>}`.
  - `start on 10 follows play order`: order 10..18,1..9, scores on 10,11 → `currentHole.hole === 12`, `holes[0].hole === 10`.
  - `no yardages`: `yards: null` → `totalYards null`, every `holes[i].yards null`, `currentHole.yards null`.
  - `untracked stats are null`: `tracked` all false → `stats` all null; tracked fairways with 2 of 3 fairway holes `center` → `fairways "2/3"`.
  - `final when finishedAt set`: `status "final"`, `currentHole null` when all scored.
  - `isLive drops after 60 minutes`: finishedAt = now − 61 min → false; now − 59 min → true; null → true.
  - `sortCards`: live thru 11 before live thru 4 before final thru 18.
  - `toParLabel`: `0→"E"`, `3→"+3"`, `-2→"-2"`.
- [ ] **Step 2:** Run `npx tsx --test lib/platform/liveRounds.test.ts` → FAIL (module not found).
- [ ] **Step 3:** Implement the interfaces above in `lib/platform/liveRounds.ts` (pure, no web or server imports).
- [ ] **Step 4:** Run `npx tsx --test lib/platform/liveRounds.test.ts` → PASS.
- [ ] **Step 5:** `git add lib/platform/liveRounds.ts lib/platform/liveRounds.test.ts && git commit -m "Live rounds: shared shape + builder" -- lib/platform/liveRounds.ts lib/platform/liveRounds.test.ts`

### Task 2: Who may watch

**Files:**
- Create: `lib/platform/liveRoundWatch.ts`
- Test: `lib/platform/liveRoundWatch.test.ts`

**Interfaces:**
- Produces:
```ts
export interface WatchFacts { viewerId: string; playerId: string; visibility: "public" | "private"; friends: boolean; blocked: boolean }
export function canWatch(f: WatchFacts): boolean;
export function eventExtraAllowed(f: { liveVisibility: "public" | "link" | "private" | null; member: boolean }): boolean;
export function stripEventExtra(round: LiveRound, allowed: boolean): LiveRound; // allowed=false → event.extra = null, event.name kept
export type WatchReply = { status: "live"; round: LiveRound } | { status: "not-live" };
```
- [ ] **Step 1: Failing tests:** self → true even if private; blocked → false even if public + friends; public stranger → true; private stranger → false; private friend → true. `eventExtraAllowed`: public → true; link non-member → false; private member → true; null non-member → false. `stripEventExtra(round, false).event` → `{ name, extra: null }`.
- [ ] **Step 2:** `npx tsx --test lib/platform/liveRoundWatch.test.ts` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run again → PASS.
- [ ] **Step 5:** Commit both files (path-limited commit).

### Task 3: Source mappers (each round type → `LiveRoundInput`)

**Files:**
- Create: `lib/platform/liveRoundSources.ts`
- Test: `lib/platform/liveRoundSources.test.ts`

**Interfaces:**
- Consumes: `LiveRoundInput`, `LiveRoundPlayer`, `LiveRoundEvent` (Task 1); `SharedRound` (`lib/platform/sharedRoundTypes.ts`); `playOrder`, `holeRange`, `holeYardsFor`, `roundStats` (`lib/platform/personalRound.ts`); `TripRoundScoring` (`lib/platform/tripScoring.ts`); `CodeTournament` (`lib/platform/codeTournaments.ts`); `League` (`lib/platform/leagues.ts`).
- Produces:
```ts
export function fromSharedRound(round: SharedRound, player: LiveRoundPlayer): LiveRoundInput | null;
// null unless round.status==="live" or the player submitted; player must be status "joined".
// finishedAt = player's submittedAt ?? null (ended without submit → null and caller treats status "ended" as not live).
export function fromTripScoring(input: { tripId: string; tripName: string; scoring: TripRoundScoring; player: LiveRoundPlayer; started: boolean; submittedAt: string | null; course: string; tee: string | null; par: number[]; yards: (number|null)[] | null; match: string | null; team: string | null }): LiveRoundInput | null; // null when !started
export function fromCodeTournament(t: CodeTournament, roundNo: number, player: LiveRoundPlayer, place: string | null, submittedAt: string | null): LiveRoundInput | null; // null when the player has no score in that round
export function fromLeague(l: League, player: LiveRoundPlayer, place: string | null, submittedAt: string | null): LiveRoundInput | null; // null when no score yet
```
- The builder reads each type's real fields; where a field the shape needs isn't on the type, pass it in (as with trips). Trip/Tourney/League stats: `tracked` all false unless the source stores them.
- [ ] **Step 1: Failing tests** (small hand-made fixtures per type):
  - `fromSharedRound` → joined player with 2 holes scored gives `kind "play"`, `scores.length 2`, `course = setup.course.name`, `tee = setup.tee?.name ?? null`.
  - `fromSharedRound` → player status `invited` or `removed` → null (Review Focus 2); round `status "ended"` and no `submittedAt` → null.
  - `fromSharedRound` → `setup.holes "front"` → `order` 1..9; `startHole 10` → 10..18,1..9.
  - `fromTripScoring` → `started false` → null; started → `event.extra {kind:"trip", match, team}`.
  - `fromCodeTournament` → no scores in round → null; scores → `event {name: t.name, extra {kind:"tourney", place}}`.
  - `fromLeague` → scores → `event.extra.kind === "league"`.
- [ ] **Step 2:** Run `npx tsx --test lib/platform/liveRoundSources.test.ts` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit both files.

### Task 4: Database file + Settings switch

**Files:**
- Create: `supabase/friend_live_rounds.sql`
- Modify: `lib/notifications/catalog.ts` (`NOTIFICATION_SWITCHES` + three kinds), `lib/profile/preferences.ts` only if defaults need the new id
- Test: `lib/notifications/catalog.test.ts` (extend)

**Interfaces:**
- Produces: table `public.friend_round_pushes_sent (source text, source_id text, profile_id uuid, event text, sent_at timestamptz default now(), primary key (source, source_id, profile_id, event))` — `source` ∈ `play|trip|tourney|league`; `event` = `start`, `finish`, or `moment:<hole>`. RLS on, no grants to anon/authenticated (service role only). Index for "friends live" reads only if a later task's query needs it.
- The same file re-creates `set_my_preference` from `supabase/profile_preferences.sql` with `'friendRounds'` added to the allowed list at line 48 (copy the current function exactly, change only that list).
- Catalog: switch `{ id: "friendRounds", label: "Friends' rounds", email: false }`; kinds `friendRoundStarted`, `friendRoundMoment`, `friendRoundFinished`, all `switch: "friendRounds"`, `link: "/live-round/{Profile ID}"`, surfaces `["phone", "banner"]`, `approved: true`, wording = the exact copy in Global Constraints (moment kind uses `words` override for eagle vs ace, so its catalog wording is the eagle line).
- [ ] **Step 1: Failing test:** in `catalog.test.ts`, assert `NOTIFICATION_SWITCHES` has `friendRounds` and the three kinds exist with that switch.
- [ ] **Step 2:** `npx tsx --test lib/notifications/catalog.test.ts` → FAIL.
- [ ] **Step 3:** Add catalog entries; write the SQL file with a header comment (what it does, undo line), matching the style of `supabase/direct_messages.sql`.
- [ ] **Step 4:** Run `npm test` → PASS (whole root suite; preferences tests must still pass).
- [ ] **Step 5:** Commit the three files.

### Task 5: Server loader + routes + profile flag

**Files:**
- Create: `lib/platform/liveRoundsServer.ts`, `app/api/app/live-rounds/friends/route.ts`, `app/api/app/live-rounds/[profileId]/route.ts`
- Modify: `lib/profile/profileScreensData.ts` (`loadPublicProfile` adds `liveNow: boolean`), its reply type, and `mobile/src/lib` type that mirrors it
- Test: `lib/platform/liveRoundsServer.test.ts` (pure parts only: the "pick one live round" rule)

**Interfaces:**
- Consumes: Tasks 1–3; `getSharedRound`-style reads via service role (`createSupabaseServiceRoleClient`); `getTripRoundScoring` (`lib/platform/tripScoringServer.ts`); code tournament / league loaders.
- Produces:
```ts
export function pickCurrent(candidates: LiveRoundInput[], now: Date): LiveRoundInput | null; // drop !isLive; most recent startedAt wins
export async function loadPlayerLiveRound(playerId: string, now?: Date): Promise<LiveRound | null>; // all four sources, no permission check
export async function watchPlayer(viewerId: string, playerId: string, now?: Date): Promise<WatchReply>; // canWatch + event extra
export async function friendsLive(viewerId: string, now?: Date): Promise<LiveRoundCard[]>; // accepted friends, not blocked, sorted
export async function canWatchFacts(viewerId: string, playerId: string): Promise<WatchFacts | null>;
```
- Routes (Bearer auth like the other `app/api/app/*` routes, `getCurrentProfileForRequest`):
  - `GET /api/app/live-rounds/friends` → `{ status: "ok", cards: LiveRoundCard[] }`
  - `GET /api/app/live-rounds/<profileId>` → `WatchReply` (`not-live` for both "not playing" and "not allowed")
  - Signed-out → 401 `{ ok:false, code:"signed_out" }`.
- Any table missing (`42P01` / `PGRST202`) → empty list / `not-live`, never 500.
- [ ] **Step 1: Failing tests** for `pickCurrent`: two inputs, newer startedAt wins; one finished 61 min ago dropped; empty → null.
- [ ] **Step 2:** `npx tsx --test lib/platform/liveRoundsServer.test.ts` → FAIL.
- [ ] **Step 3:** Implement loader + routes + `liveNow` (= `watchPlayer(viewer, subject).status === "live"`, false for self-view not needed).
- [ ] **Step 4:** `npm test` and `npx tsc --noEmit` (root) → PASS / no errors.
- [ ] **Step 5:** Manual: `npm run dev`, start a Play round as account A (dev), call `curl -H "Authorization: Bearer <B token>" localhost:3000/api/app/live-rounds/friends` with B a friend → card present; with B a non-friend and A private → `cards: []` and `/live-rounds/<A>` → `not-live`.
- [ ] **Step 6:** Commit the files.

### Task 6: Pushes (start / eagle-or-ace / finish)

**Files:**
- Create: `lib/notifications/friendRoundPushes.ts`, `lib/notifications/friendRoundMoments.ts`
- Test: `lib/notifications/friendRoundMoments.test.ts`
- Modify (hook calls, fire-and-forget like `pushRoundInvites`): `app/api/rounds/shared/route.ts` (create = host start), `app/api/rounds/shared/[id]/route.ts` (`join` = joiner start; `strokes` + `guestStrokes` skip guests; submit/finish), `app/api/golf-trips/[tripId]/scoring/start/route.ts`, `app/api/golf-trips/[tripId]/scoring/route.ts`, `app/api/golf-trips/[tripId]/scoring/submit/route.ts`, `app/api/code-tournaments/[id]/route.ts`, `app/api/leagues/[id]/route.ts`

**Interfaces:**
- Produces:
```ts
// friendRoundMoments.ts (pure)
export type Moment = "ace" | "eagle";
export function momentFor(par: number, strokes: number | null): Moment | null; // 1 → ace; strokes <= par-2 → eagle; else null
export function pushEventKey(kind: "start" | "finish" | { hole: number }): string; // "start" | "finish" | "moment:7"
// friendRoundPushes.ts (server-only)
export function pushFriendRoundStarted(source: LiveRoundKind, sourceId: string, playerId: string): void;
export function pushFriendRoundScore(source: LiveRoundKind, sourceId: string, playerId: string, hole: number, par: number, strokes: number | null): void;
export function pushFriendRoundFinished(source: LiveRoundKind, sourceId: string, playerId: string): void;
```
- Each one: insert into `friend_round_pushes_sent` with `on conflict do nothing`; send only if a row was inserted (table missing → skip moment + start/finish pushes silently). Recipients = accepted friends of the player, minus blocks either way (strangers never). `sendPush` already checks the switch. Finish body needs total + to par from `loadPlayerLiveRound`. Tourney/League "start" = the player's first saved score of that round (dedupe makes this simple: call `pushFriendRoundStarted` on every score save).
- [ ] **Step 1: Failing tests:** `momentFor(3,1)="ace"`, `momentFor(5,3)="eagle"`, `momentFor(5,2)="eagle"`, `momentFor(4,3)=null`, `momentFor(4,null)=null`; `pushEventKey({hole:7})="moment:7"`.
- [ ] **Step 2:** `npx tsx --test lib/notifications/friendRoundMoments.test.ts` → FAIL.
- [ ] **Step 3:** Implement both files and add the hook calls after each successful save.
- [ ] **Step 4:** `npm test` + `npx tsc --noEmit` → PASS.
- [ ] **Step 5:** Manual (Review Focus 3): with the SQL run on dev, save an eagle on hole 7, change to par, back to eagle → one row in `friend_round_pushes_sent` for `moment:7`, one push in Expo receipts/log.
- [ ] **Step 6:** Commit.

### Task 7: Friends page in the app (and search becomes search-only)

**Files:**
- Create: `mobile/src/app/profile/friends.tsx`
- Modify: `mobile/src/app/profile/search.tsx` (remove Friends + Suggested tabs; `?tab=friends|suggested` → `router.replace("/profile/friends", {tab})`), `mobile/src/app/profile/index.tsx:65` (onFriends → `/profile/friends`), `mobile/src/app/profile/[username]/friends.tsx` (self redirect → `/profile/friends`)
- Move, don't copy, the Friends + Suggested list logic out of `search.tsx` (requests, friends, suggested, add/answer handlers).

**Interfaces:**
- Consumes: `mobile/src/lib/friends.ts` helpers; `GET /api/app/live-rounds/friends` (Task 5) for Playing; `LiveRoundCard`, `toParLabel` from `@/lib/platform/liveRounds`.
- Produces: route `/profile/friends?tab=friends|playing|suggested` (default `friends`); component `mobile/src/components/friends/PlayingCard.tsx` `PlayingCard({ card, onPress }: { card: LiveRoundCard; onPress: () => void })` — layout per spec sketch (avatar + name + `● LIVE`/`Final`; course · tee; toPar + `thru N`; `Now on: H · Yy`, yards omitted when null; event name line for trip/tourney/league).
- Playing tab polls every 15000 ms while focused; pull-to-refresh; empty text exact copy. Tap → `/live-round/<profileId>`.
- [ ] **Step 1:** Implement page, card, and the three redirects.
- [ ] **Step 2:** `cd mobile && npm run typecheck && npm test` → no errors / PASS.
- [ ] **Step 3:** In Expo Go: profile → Friends opens Friends tab with requests on top; Search screen shows only search; old link `/profile/search?tab=suggested` lands on the new page's Suggested.
- [ ] **Step 4:** Commit the files.

### Task 8: Live round page + Live now badge + push links

**Files:**
- Create: `mobile/src/app/live-round/[profileId].tsx`, `mobile/src/lib/useWatchRound.ts`
- Modify: `mobile/src/components/profile/ProfileHero.tsx` (optional `liveNow?: boolean` + `onLive?: () => void` → small maroon `● Live now` pill near the name), `mobile/src/app/profile/[username]/index.tsx` (pass `liveNow`, onLive → live page), push-tap routing if links need mapping (check `mobile/src/app/+native-intent.tsx`)

**Interfaces:**
- Consumes: `GET /api/app/live-rounds/<profileId>` → `WatchReply`; `LiveRound`, `toParLabel`.
- Produces: `useWatchRound(profileId: string): { status: "loading" } | { status: "live"; round: LiveRound; problem: string | null } | { status: "not-live" } | { status: "error"; message: string }` — polls `POLL_MS` while focused + app active (same pattern as `useLiveRound.ts`); a failed refresh keeps the last round with a note.
- Page layout per spec sketch: header (name, `● LIVE` or `Final`); course — tee · total yds; big toPar + `(N pace)` + `Thru N`; event block for trip (match, team) / tourney (place) / league (place) when `event.extra` present, else just event name; scorecard rows hole · par · yds · score; stats row only for non-null stats. `not-live` → "This round isn't live anymore." with Back.
- [ ] **Step 1:** Implement hook, page, badge, link routing.
- [ ] **Step 2:** `cd mobile && npm run typecheck && npm test` → PASS.
- [ ] **Step 3:** Expo Go with two accounts: A plays, B (friend) sees Playing card → page updates within ~4 s of A scoring; A submits → Final; after a public-profile check, C (stranger) sees Live now on A's profile only when A is public.
- [ ] **Step 4:** Commit.

### Task 9: Simulator states + spec status

**Files:**
- Modify: the Expo Building blocks / Simulators area (`mobile/src/app/dev/`) — add Friends page Conditionals (Playing empty / 2 friends live / requests on Friends) and live round page states per kind (play, trip, tourney, league, final, not-live) using fixture `LiveRound`s; `project_specs.md` feature line → "BUILT <date>, uncommitted/committed, `friend_live_rounds.sql` NOT run".
- [ ] **Step 1:** Add the fixtures + Conditionals following the existing `/dev` simulator pattern (memory: simulator-conditionals-for-states).
- [ ] **Step 2:** `cd mobile && npm run typecheck && npm test`; root `npm test` → PASS.
- [ ] **Step 3:** Commit.
