# Friends' live rounds + Friends page move — design

**Side:** App + Server
**Status:** APPROVED by owner 2026-12-06, not built

## 1. Intent

Golfers want to keep up with their friends' rounds while they're being played: see who's on the course right now, open
a live page for that player's round (course, yards, score, stats), and get a push when a friend starts, makes an eagle
or ace, or finishes. It's "Balata Live, but for one person's round." It should feel low-key, not a public showcase.

At the same time the Friends list moves out of the search screen into its own page, opened from Friends on your profile.

## 2. Decisions the owner made

- **If you're playing, you're live.** No per-round setting, no Golf Settings default, no round-setup option.
- **Who can watch follows the profile setting:** Public profile → anyone (friends and strangers). Private profile →
  friends only.
- **Every round type counts:** Play, Trip, Tourney, League. The type only changes how the card and live page look.
- **Strangers find a Public player's live round only through a "Live now" badge on that player's profile.** There is
  no browse/discovery section anywhere (not in Balata Live). The point is that it is *not* very visible.
- **Friends page** = its own screen, opened by tapping Friends on my profile, with three tabs:
  - **Friends** — incoming friend requests at the top, then my friends.
  - **Playing** — a small card for each friend currently in a round; tap → their live round page.
  - **Suggested** — the existing suggestions, unchanged.
- **The search screen** (`/profile/search`) becomes search only (Search tab content). Friends and Suggested leave it.
- **Pushes** (only to people allowed to watch): round started; eagle or better / hole-in-one; round finished with the
  final score. Each person can turn friend-round pushes off in Settings.
- **Playing card** (approved sketch):
  ```
  (CB) Cade Barone            ● LIVE
  Pebble Beach · Blue tees
  +3  thru 11        Now on: 12 · 390y
  ```
  Furthest-along first. Empty: "None of your friends are playing right now."
- **Live round page** (approved sketch): name + LIVE; course, tees, total yards; score to par, pace, thru; scorecard
  (hole · par · yds · score); stats (fairways, greens, putts — only the ones they track). Refreshes every few seconds
  while open. Becomes "Final" after they submit.

## 3. Goals / non-goals / anti-goals

- **Goals:** see friends playing now; watch one player's round live; three push moments; Friends page with tabs.
- **Non-goals:** a discovery feed of strangers' rounds; comments/reactions on a live round; Apple Watch / Live Activity
  for someone else's round; website pages for this (app only, per app-first).
- **Anti-goals (failure even if it works):** a stranger can watch a Private profile's round; a viewer sees inside a
  Private event (other players, leaderboard, matches) they weren't let into; push spam; the page leaks a player's
  round to someone they blocked.

## 4. Constraints found in the code

- **Every Play round already starts in the database** (`shared_rounds`, `mobile/src/app/rounds/new.tsx` → `POST
  /api/rounds/shared`), including rounds alone. The phone-only round (`id: "phone"`) is only a fallback when the
  database lacks shared rounds; it can't be watched, which is fine.
- Play rounds are polled every 4s by players (`mobile/src/lib/useLiveRound.ts`, `POLL_MS`). Watchers use the same idea.
- Trip rounds: "live" already has a rule — the group pressed Start round (`supabase/golf_trip_start_round.sql`,
  `lib/notifications/myLiveRound.ts`); "over" = everyone in the group submitted.
- Tourney and League rounds have their own score tables (`tournament_*`, `league_score_operations.sql`).
- Push already exists: `lib/notifications/pushServer.ts`, `expoPush.ts`, the catalog `lib/notifications/catalog.ts`,
  `roundPushes.ts` (Play round invites), Settings → notification switches.
- Friends: `supabase/profile_friends.sql`; the app's friend helpers are `mobile/src/lib/friends.ts`; blocks exist
  (`mobile/src/app/settings/blocked.tsx`, `direct_messages.sql`).
- Profile Public/Private already exists: the "Private profile" toggle (`mobile/src/app/profile/edit.tsx`) sets
  `profiles.rounds_visibility` (`'public' | 'private'`, default private, `supabase/player_rounds.sql`). The watch rule
  reads **only this column**. The per-round `player_rounds.visibility` override is for finished-round history and is
  **ignored** for live watching (owner: no per-round setting for live).
- The app's Tourneys are **code tournaments** (`code_tournaments` / `code_tournament_holes` / `code_tournament_cards`,
  `supabase/tournament_codes.sql`, `/api/app/code-tournaments`). Only these count as "Tourney"; the older `/play`
  platform tournaments (`tournament_*`) are out of scope.
- A League is a single round on one `round_date` (`supabase/leagues.sql`); there are no weeks or season standings.
- Today `/profile/search` has Search · Friends · Suggested tabs; the profile's Friends count already opens it on
  Friends (`mobile/src/app/profile/index.tsx`); someone else's own Friends list redirects "self" to it
  (`mobile/src/app/profile/[username]/friends.tsx`).

## 5. Approaches considered

1. **Read live rounds from the existing round data (picked).** One server "watch" layer reads each round type where
   it already lives, checks who may watch, and returns one common "live round" shape. No copy of scores.
2. **A separate "live snapshot" table** that every scoring screen also writes to. Rejected: the server already has the
   live scores; a second copy can drift and every scoring path would need changing.
3. **Reuse Balata Live event pages.** Rejected: they're built for whole events, not one player, and would make the
   feature far more visible than the owner wants.

## 6. Design

### 6a. One "live round" shape (shared `lib/`)

A pure TypeScript type + builders in `lib/platform/liveRounds.ts` (no web code), used by the server and the app:

- `kind`: `play | trip | tourney | league`
- player: profile id, name, username, photo
- course name, tees, total yards; holes played order; per hole: par, yards, my score; current hole + its yards
- score to par, thru, pace (projected total)
- stats: only the ones the player tracks (fairways, greens, putts)
- status: `live | final`; started at; finished at
- event part (trip/tourney/league only): event name, and — **only when the viewer may see the event** — the
  type-specific extra: Trip = their match + team; Tourney = their leaderboard place; League = their place on that
  league round's leaderboard.

Pure builders turn each source's data into this shape, with unit tests per kind.

### 6b. Who may watch (one rule, server side)

`canWatch(viewer, player)`: viewer is the player → yes; either has blocked the other → no; player's profile is Public →
yes (signed-in viewers; signed-out has no app access anyway); player's profile is Private → only if they're friends.
Event extra (6a) additionally needs the viewer to be allowed into that event (event is Public on Balata Live, or the
viewer is a member/organizer of it). **Link only counts as not public** here: a non-member never sees the extras of
a Link-only event. Otherwise the page shows only the player's own score and the event name.

### 6c. What counts as "live"

- **Play:** a `shared_rounds` row with status `live` where the player is `joined`; final when they submit / the round
  ends. A player in a round on several sources at once is unlikely; if so, show the most recently started one.
- **Trip:** their group pressed Start round today and they haven't submitted (same rule as Live Activity).
- **Tourney / League:** the player has saved at least one score for today's round and hasn't submitted. (Builder:
  use a start/submit signal if those tables have one.)
- **Final** shows for 60 minutes after submitting (matches Live Activity's `OVER_MINUTES`), then the player drops off
  the Playing tab and the Live now badge.

### 6d. Server routes (`app/api/app/*`)

- `GET /api/app/live-rounds/friends` → my friends who are live now, as card summaries, furthest-along first.
- `GET /api/app/live-rounds/<profileId>` → that player's current live round (full shape) if I may watch, else
  `not-live` / `not-allowed` (same reply for both to a non-friend of a Private profile, so it leaks nothing).
- The profile reply (`/api/app/profile` for someone else) gains `liveNow: boolean`, only true when I may watch.

### 6e. Pushes

Fired by the server where scores/starts are already saved (Play: shared round start, hole score save, submit; Trip:
Start round + score + submit; Tourney/League: first score of the day + score + submit):

- **Started:** "Cade just teed off" with "Follow along" underneath (+ 2 variations in the catalog) → opens the live page.
- ~~Eagle or better / Ace~~ — removed by owner 2026-12-06 (no per-hole pushes).
- **Finished:** "Cade just carded a 76 (+4)" with "Check out their round" underneath (+ 2 variations in the catalog). Wording updated by owner 2026-12-06.

Sent to every person who may watch **and** is friends with the player (strangers never get pushes) and hasn't turned
off "Friends' rounds" in Settings. Add the three to the notification catalog. One switch in Settings covers all three.

### 6f. App screens (`mobile/`)

- **New Friends page** (e.g. `mobile/src/app/profile/friends.tsx`): tabs Friends · Playing · Suggested, standard
  search look and tab style. Friends tab = today's Friends tab content with incoming requests on top (moved from the
  search screen). Suggested = today's Suggested content. Playing = cards from 6d, refreshed while open (e.g. every
  15s) and on pull-down.
- **Profile → Friends** opens the new page (Friends tab). The `self` redirect in `[username]/friends.tsx` goes there too.
- **`/profile/search`** keeps only search (requests + Recent + results). Old `?tab=friends|suggested` links send to the
  new page.
- **Live round page** (e.g. `mobile/src/app/live-round/[profileId].tsx`): the approved layout; extra block per kind;
  polls every 4s while open and in front; "Final" state; "No longer live" state; "Can't view this round" state.
- **Live now badge** on someone's profile (ProfileHero) when `liveNow`; tap → live round page.
- Push taps deep-link to the live round page.
- `/dev` simulator: Conditionals for the Friends page tabs (empty/loaded/requests) and live round page states per kind.

### 6g. Database

- A small table to remember which eagle/ace pushes were sent (round + player + hole), so they're sent once.
- The friend-round push switch stored with the other notification preferences.
- Anything else only if a read needs an index. All in one new SQL file for Cade to run; the feature must not crash
  when the file isn't run yet (treat as "nobody live").

## 7. Calls Claude made (owner can change)

- Watchers poll (4s on the live page, ~15s on the Playing tab) — same as players do today; no realtime sockets.
- Pushes only go to **friends**, even for Public players.
- "Final" lingers 60 minutes, then disappears.
- Blocked people can never watch.
- Website: nothing in this feature (app only).
- Tourney = code tournaments only (the app's Tourneys); old `/play` tournaments left out.
- League extra = place on that league round's leaderboard (leagues have no season standings).
- Link-only events are treated like Private for the event extras.
- A finished round marked Private in history doesn't change live watching; only the profile setting does.

## 8. Left to the builder

File names, exact component split, polling numbers within reason, index choices, and how each source's tables map
into the shared shape.

## 9. Done =

Friends page with three tabs reachable from my profile; search is search-only; friends playing show in Playing with
correct cards for all four kinds; live page updates while they play and goes Final; Live now badge obeys the
Public/Private rule; the three pushes arrive once each, only for allowed friends, and the Settings switch stops them;
tests for the shape builders and the watch rule; app type check + tests pass; checked on a real phone.
