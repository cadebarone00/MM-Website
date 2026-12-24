# Round Alerts (Part 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** While someone plays, 59 Watch / PR Watch go to followers + friends + trip / tourney / league mates, and big plays, the turn, hot / struggling and a richer finish go to followers.

**Architecture:** A pure engine (`lib/platform/roundAlerts.ts`) looks at a golfer's card after each save and says which alerts are due, using only the card, the newest hole, the golfer's baseline (scoring average to par, best 18, 18-hole count) and which alerts already went out. A sender (`lib/notifications/roundAlertPushes.ts`) runs after each hole save, loads those inputs, picks each alert's audience, claims it once (SQL), and sends through the existing `sendPush`. Same "after the reply" pattern as `lib/notifications/friendRoundPushes.ts`.

**Tech Stack:** Next.js API routes, Supabase (service role), `tsx --test`, Expo (gear switch + simulator).

**Spec:** `docs/superpowers/specs/2026-12-23-round-sheet-share-follow-like-design.md` (Part 2 section; owner rulings in chat 2026-12-23/24 are already written into it).

## Global Constraints

- Pace: `onPaceFor = coursePar + round((toParSoFar / holesPlayed) × 18)`; only from 6 holes played; 18-hole rounds only (also hot / struggling / turn). Course par = sum of the 18 pars; unknown pars → no pace alerts.
- 59 Watch: onPaceFor ≤ 59. PR Watch: onPaceFor < best 18 total (strokes), needs ≥ 5 saved 18-hole rounds. Both true → only 59 sends.
- Timing: holes 6–13 → one start alert, re-entry silent. Holes 14–18 → start alert if not sent yet; every hole still on watch → update; dropping off (was on watch the hole before) → one close call, then that watch is done. Dropping off before 14 → silent.
- Big plays (followers only): birdie streak ≥ 2 ending on the newest hole (one alert per extra birdie), eagle (every time), ace / albatross (every time, any par).
- Turn (followers): newest hole = 9 → `38 (+2)` style. Hot / struggling (followers): to-par vs average-to-par pace `(avgToPar / 18) × holes`, ±3 or more, once each per round, struggling never on 16–18, needs ≥ 5 saved 18-hole rounds; struggling also skipped when the golfer switched it off.
- Finish: followers get the follower finish (with scoring average line; 59 / new PR wording); friends who don't follow keep today's `friendRoundFinished`; never both.
- One copy per person per moment: union of audiences, golfer removed, blocks removed. Audiences: followers = `round_follows` for the canonical key; friends = `friendRoundAudience`; mates = trip `golf_trip_members` (accepted), tourney `code_tournament_players`, league `league_players` for the event id (`sourceId.split(":")[0]`). Golfer's profile Private → only friends + followers (followers already passed the watch check) — mates who aren't friends are dropped.
- Private round → nothing. Edits (`scoring/corrections`) never send. A batch save → one check, newest hole only.
- Wording: `38 (+2)` style, "scoring average" never "usually shoots", no he/she (name or "their"), E for even, no "·". All new catalog entries `approved: false` until the owner approves wording (nothing sends until then).
- Notifications follow the app's one On/Off (sendPush already does this; there are no per-type switches to add — Ruling: spec's "Rounds I follow" switch is unnecessary).

## Review Focus

1. **Owner's example** (par 72: thru 7 at −5 on, par on 8 off, 3 birdies to thru 11 at −8 on): only the first start sends (8 and 11 are holes 6–13 → silent re-entry). Engine test.
2. **Same hole saved twice / app retry:** no second push (claims keyed by event + hole). SQL unique + engine test that events are hole-stamped.
3. **9-hole round or unknown pars:** no pace / turn / hot alerts, but eagle / ace / streak still work when pars are known. Engine test.
4. **Golfer has < 5 rounds:** no PR / hot / struggling; 59 Watch still works. Engine test.
5. **Follower who is also a friend and a trip mate** gets exactly one push per moment. Sender test with injected audiences.

---

### Task 1: SQL

**Files:** Create `supabase/round_alerts.sql` (header: NOT run, safe twice, prerequisites `round_follows_likes.sql`, `live_round_settings.sql`; undo).

- [ ] **Step 1:** Write:
  - `round_alerts_sent (round_key text, player uuid → profiles, event text check (char_length between 1 and 40), sent_at)`, pk `(round_key, player, event)`, RLS on, revoked.
  - `claim_round_alert(p_key text, p_player uuid, p_event text) returns boolean` (insert … on conflict do nothing; true when inserted) — like `claim_friend_round_push`.
  - `round_alert_baseline (round_key, player, average_to_par numeric, scoring_average numeric, best_total int, eighteens int, made_at)`, pk `(round_key, player)` — the golfer's numbers frozen at the first check of a round, so a round doesn't load every saved round on every hole.
  - `alter table live_round_settings add column if not exists struggling_off boolean not null default false;`
  - Grants: functions service_role only.

### Task 2: The engine

**Files:** Create `lib/platform/roundAlerts.ts` + `roundAlerts.test.ts`.

**Interfaces (produces):**
- `type AlertHole = { hole: number; par: number | null; strokes: number | null }`
- `type Baseline = { averageToPar: number | null; scoringAverage: number | null; best: number | null; eighteens: number }`
- `type RoundAlert = { event: string; kind: RoundAlertKind; audience: "everyone" | "followers"; values: Record<string, string> }` — `event` is the claim key (e.g. `w59:start`, `w59:h15`, `w59:close`, `pr:start`, `birdies:7`, `eagle:12`, `ace:8`, `turn`, `hot`, `struggling`).
- `type RoundAlertKind = "watch59Start" | "watch59Update" | "watch59Close" | "watchPrStart" | "watchPrUpdate" | "watchPrClose" | "birdieStreak" | "eagle" | "holeInOne" | "turn" | "hot" | "struggling"`
- `onPaceFor(holes: AlertHole[]): number | null`
- `dueAlerts(input: { name: string; holes: AlertHole[]; newest: number; baseline: Baseline | null; sent: Set<string>; strugglingOff: boolean }): RoundAlert[]` — `holes` = the 18 (or 9) holes in order with strokes so far; `newest` = the newest hole saved (batch → highest); `sent` = events already claimed for this round. Pure; returns at most one alert per family; order: ace/eagle/streak, then watches, then turn, hot, struggling.
- Values (wording blanks): `Player`, `ToPar` ("−8", "E"), `Thru`, `Hole`, `Score` ("38 (+2)"), `Best`, `Average`, `Count` (streak length word: "Back-to-back" for 2, "Three straight", "Four straight" …), `Par` (hole par).

- [ ] **Step 1: Failing tests** (`roundAlerts.test.ts`), each with exact cards:
  - `onPaceFor`: par-72 thru 7 at −5 → 59; thru 8 at −5 → 61; thru 11 at −8 → 59; < 6 holes → null; any unknown par in the 18 → null; 9-hole card → null.
  - Owner's example sequence (sent set carried across calls): hole 7 → `w59:start`; hole 8 → nothing; hole 11 → nothing.
  - Last five: on watch thru 14 with start already sent → `w59:h14` update; first on watch at 15 → `w59:start`; off at 17 after being on at 16 → `w59:close`; after close, on again at 18 → nothing.
  - Off before 14 → no close call.
  - PR: best 71, 6 rounds, pace 70 at hole 10 → `pr:start`; same with eighteens 4 → nothing; both 59 and PR true → only 59.
  - Birdies 6 and 7 → `birdies:7` "Back-to-back"; 8 also birdie → `birdies:8` "Three straight"; eagle on 12 (par 5, 3) → `eagle:12`; ace on par 4 (1) → `ace:…` holeInOne; albatross (2 on a par 5) → holeInOne family.
  - Turn: newest 9 → `turn` with Score "38 (+2)".
  - Hot / struggling: avgToPar +7 (pace +0.39/hole): thru 7 at +6 (≥ +2.7 + 3) → struggling; same at hole 16 → nothing; strugglingOff → nothing; −1 thru 10 with avgToPar +7 → hot; already in sent → nothing; eighteens 4 → nothing.
  - Batch: newest 9 but a birdie streak on 3–4 → no streak alert (only the newest hole counts).
  - Everyone vs followers: watch alerts `audience: "everyone"`, the rest `"followers"`.
- [ ] **Step 2:** `npx tsx --test lib/platform/roundAlerts.test.ts` → FAIL.
- [ ] **Step 3:** Implement. Was-on-watch-the-hole-before = `onPaceFor(holes up to newest−1)` meets the bar.
- [ ] **Step 4:** PASS.

### Task 3: The sender + catalog

**Files:** Create `lib/notifications/roundAlertPushes.ts` + `roundAlertAudience.ts` (pure) + `roundAlertAudience.test.ts`; Modify `lib/notifications/catalog.ts`, `lib/notifications/friendRoundPushes.ts`.

**Interfaces:**
- `roundAlertAudience(groups: { followers: string[]; friends: string[]; mates: string[] }, opts: { golfer: string; blocked: Set<string>; golferPrivate: boolean; friendSet: Set<string> }, audience: "everyone" | "followers"): string[]` — union, de-duplicated, golfer + blocked removed; `golferPrivate` drops mates not in `friendSet`; `"followers"` → followers only.
- `pushRoundAlerts(playerId: string): void` — `later(...)` like the friend pushes: load live round (must be `live`, not Private via `livePrivate`), canonical key `${kind}:${sourceId}`, holes → `AlertHole[]`, newest = highest hole with strokes, baseline (read `round_alert_baseline`; missing → compute from `list_profile_rounds` + `insights(rounds, { range: "all" })` overview `averageToPar` / `scoringAverage` / `best.total` / `eighteens`, then insert), `sent` = this round's `round_alerts_sent` events, `strugglingOff` from `live_round_settings`; `dueAlerts`; for each: `claim_round_alert` → audience → `sendPush({ to, kind, values, link: /profile/<username>/live })`. Skip everything (no reads past the live round) when followers + friends + mates are all empty.
- `pushFollowerFinish(playerId, summary)` inside `pushFriendRoundFinished`: followers get `followedRoundFinished` (values + `Average`; 59 / new PR variants chosen by the engine helper `finishWords`); friends minus followers keep `friendRoundFinished`.
- Catalog: one entry per `RoundAlertKind` + `followedRoundFinished`, `approved: false`, `switch: null`, `icon` flame/trophy, `link: "/profile/{Username}/live"`, `audience` text, wording from the spec (no he/she). Comment points at the spec.

- [ ] **Step 1: Failing test** `roundAlertAudience.test.ts`: follower+friend+mate same person → once; blocked removed; golfer removed; Private golfer drops non-friend mates; followers-only audience.
- [ ] **Step 2:** FAIL → implement → PASS. `npx tsc --noEmit` root clean for touched files; `lib/notifications/catalog.test.ts` (or the catalog's existing test) still passes.

### Task 4: Hook into every per-hole save

**Files:** Modify `app/api/rounds/shared/[id]/route.ts` (`strokes`, for `body.player ?? user.id`), `app/api/golf-trips/[tripId]/scoring/route.ts` (ops path + single path: `ops.scoredProfileId` / the single save's golfer), `app/api/code-tournaments/[id]/route.ts` (`strokes`), `app/api/leagues/[id]/route.ts` (`strokes`, `change.player`). NOT `scoring/corrections`.

- [ ] One line each next to the existing push calls: `if (saved ok) pushRoundAlerts(golferId);`. `npx tsc --noEmit` clean; existing route tests still pass.

### Task 5: Struggling switch in the round gear

**Files:** Modify `lib/platform/liveRoundSettings.ts` (+ test), `lib/platform/liveRoundSettingsServer.ts`, `lib/platform/liveRoundEngagementServer.ts` (`myRoundSettings` / `setMyRoundSettings` carry `strugglingOn`), `mobile/src/components/friends/RoundSettings.tsx` (a third switch "Struggling alerts", on by default, live rounds only; note line "Followers get a heads-up when a round is going badly"), mock + sim.

- [ ] Failing test in `liveRoundSettings.test.ts`: `parseSettingsChange({ struggling: false })` → `{ struggling: false }`; settings row maps `struggling_off` ↔ `strugglingOn`. Implement; missing column (before SQL) → treated as on. Typecheck both; tests pass.

### Task 6: Alerts simulator

**Files:** Create `mobile/src/components/dev/RoundAlertsSimulator.tsx`; register in Building blocks → Simulators (same list as the Live round simulator).

- [ ] Pick a scripted card (Owner's 59 example / PR day / Rough start / Birdie run / Ace) and a baseline (avg to par, best, rounds); step hole by hole; each step lists the alerts `dueAlerts` returns (title + body from the catalog wording with blanks filled) and who gets them (Everyone / Followers). Uses the real engine, no server. Typecheck + mobile tests pass.

### Owner steps after this plan
1. Run `supabase/round_alerts.sql`.
2. Approve the wording (catalog `approved: false` → owner picks), then deploy + TestFlight.
