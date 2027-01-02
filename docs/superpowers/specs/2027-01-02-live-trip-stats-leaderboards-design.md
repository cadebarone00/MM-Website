**Side:** App (shared math in `lib/platform/stats/` + `lib/platform/tripInsights.ts`; website Stats keeps working off the same math, no new website screens)

# Live Trip Stats + Stat Leaderboards — design

Status: APPROVED by owner 2027-01-02 ("everything else is good to go").

## Why

Owner 2027-01-02: "our app is a math app at its core. Stats are basically just a bunch of buckets that visually show
things that are happening. Then Predict is where you can see the odds of things happening and take fun bets on them."
Stats on a trip should be a **running deal from hole 1 of round 1**, checkable any time, not only after rounds are
submitted. And every stat should open a **leaderboard**: tap Hardest hole → every hole in order with its average;
tap Pars → everyone from most pars to fewest.

The Records page (trip folder, all years) already has the richness and the leaderboard page the owner likes; Stats is
the **this-trip-only, live** version of that feel.

## Goals

1. Golf → Stats counts scores **as they are entered** (cards not yet submitted included), on both views.
2. Many more trip stats, picked from the Records list, scoped to this trip.
3. Every stat (Course tiles and Individual rows) opens a full leaderboard: **everyone** (or every hole / stretch /
   round / course), ranked, ties shown as T2, with the Records page look (POS · PLAYER · STAT). Tap a row → that
   player's card(s) / that hole's plays, like today's detail.
4. **Zero new server calls.** Stats is worked out on the phone from the scores the trip page already has.

## Non-goals

- No change to Records, Predict, results, the Individual / Team leaderboards, or anything that settles money or picks.
  Those keep counting **submitted cards only** (owner rule 2026-12-30 stands for them).
- No new website screens (website Stats just keeps using the shared math).
- No career / multi-year numbers in Stats (that is Records).
- No stored stats, no new tables, no SQL.

## Anti-goals (a failure even if it "works")

- Stats asking the server for anything on a timer, or more often than the trip page already does.
- A number shown in Stats that is worked out in the screen instead of in the stats truth (`lib/platform/stats/`,
  owner rule "truths and visuals" 2026-12-30). Screens pick, order and word; they never count.
- A live, unsubmitted score leaking into Predict, results, Records, Trip Average / Trip Low on the player card, or pushes.
- The Stats tab getting slow or janky while a round is being scored.

## Constraints

- **Efficiency.** The trip page already stays live: the server sends a small "round changed" signal and the phone
  reloads that one round (`mobile/src/lib/tripLive.ts`, `tripPage.ts`, with a slow fallback timer). Stats uses the
  rounds already in `live.played` + `live.scoring` in `mobile/src/app/trips/[id].tsx`. The math is memoised on that
  data, so it only reruns when a score actually changes. Size is tiny (about 12 players × 8 rounds × 18 holes).
- **Stats truth rules stay** (spec 2026-12-30-stats-truth-design.md, `lib/platform/stats/definitions.ts`): Birdies is
  exactly birdies, "Birdies or Better" is the combined one, eagle keeps a birdie streak, PPG = putts per green, per-round
  averages use real 18s only. So mid-round, **hole counts and hole averages move live**; **per-round averages**
  (scoring average, putts per round, 3-putts per round, birdies per round) only move when an 18 is complete. The live
  "Today" stand-in (`roundInProgress`) is for a single round only and is NOT used for trip numbers.
- Shared-ball rounds (alt shot, scramble, Chapman) have no player cards and stay out, as today.
- Maroon Masters mod colors (maroon look) must keep working on everything new (`useTripColors`).
- Timing (owner 2027-01-02): build ALL of it now, in one pass. Code through Jan 4; Jan 5 is travel, no code. It
  touches Stats only (not outcomes) and must be phone-checked by Jan 4.
- Early numbers (owner 2027-01-02: "A"): no minimum plays. After hole 1 of round 1 that hole can be the Hardest hole;
  every hole / stretch row shows its number of plays so it reads as early.
- Another session may be editing `mobile/src/app/trips/[id].tsx` and scoring files (uncommitted changes exist). Touch
  `[id].tsx` only in the `tripStats` memo area; stay out of scoring-engine files.

## Approaches considered

1. **Run the Records engine (`lib/platform/tripRecords/records.ts`) on this trip only.** ~100 records for free and
   its page. Rejected: it keeps top 10 only, skips unfinished cards (the opposite of live), and bending it risks the
   real Records page and its `scripts/records/audit.py` check.
2. **Add the new counts to the stats truth and rank everyone — CHOSEN by owner 2027-01-02.** New numbers go into
   `lib/platform/stats/` (per player, over the trip's cards, including in-progress cards when asked), hole / stretch /
   course / round tables move from `tripInsights.courseInsights` into the truth (this was already a listed left-over of
   the stats-truth work), and the Stats tab ranks everyone for each.
3. (Dropped early) A server-side stats endpoint: extra calls and load, against the efficiency goal.

## What gets built

### A. Live data into Stats (App)

- Stats gets its own live rounds list: every own-ball card **with at least one scored hole**, submitted or not, each
  marked `submitted: true/false`. Built the same way as `liveTripStats` but with an "include in progress" switch.
- The existing `tripStats` numbers (submitted only) stay exactly as is for the player card's Trip Average / Trip Low and
  anything else that reads it. *(My call: only the Stats tab goes live, so nothing else changes meaning.)*
- In a leaderboard, a player whose number includes an unsubmitted card shows a small red **LIVE** tag (same red LIVE
  as elsewhere in the app). When everything is submitted, no tags.

### B. New stats in the truth (shared math)

Added to `statsFor` (or a sibling in `lib/platform/stats/`), per player over this trip's cards. Existing ones stay.
My picks from the Records list, this trip only:

**Totals (move live, hole by hole)** — Birdies or Better, Birdies, Eagles, Pars, Bogeys, Doubles or worse, One-putts,
Three-putts, Fairways hit, Greens hit, Scrambles made, Holes played, Strokes to par so far.

**Streaks (inside one card, trip best)** — Birdie or better streak (exists), Par or better streak, One-putt streak.
(Bogey-free streak dropped while planning: it is the same run as Par or better.)

**One-round bests (real 18s; 9s for the nines)** — Low round, High round, Best front 9, Best back 9, Most birdies in
a round, Fewest putts in a round, Most fairways in a round, Most greens in a round.

**Rates (already exist, now ranked in full)** — scoring average, Par 3s / 4s / 5s, bounce back, fall off, fairways %,
GIR %, putts per round, PPG, 3-putts per round, scrambling %, par or better %.

**Course side (move into the truth)** — every hole's average to par, birdies and bogeys; every 3-hole stretch;
every course; every round (best to worst); by par.

Each new number gets its label and meaning in `definitions.ts` and tests in `stats.test.ts` (happy path, empty trip,
in-progress card, a card with a hole missing par = left out and reported, ties).

### C. Stats tab screens (App, `mobile/src/components/trips/`)

- **Individual view:** stats in boxes of similar stats (Totals, Streaks, One Round, Rates), each row = stat name +
  leader (green edge) and last (red edge) like today. Tap → the full leaderboard.
- **Course view:** today's tiles stay (Hardest / Easiest hole, Most birdies / bogeys, Hardest / Easiest stretch, Best /
  Toughest round) plus the courses list, by par, and the every-hole colour bar. Tap a tile → its full leaderboard:
  - Hardest / Easiest hole → **every hole** played on the trip, hardest → easiest (or reverse), with average to par
    and plays. Tap a hole → today's "what everyone made there".
  - Most birdies / bogeys → every hole by birdie (bogey) rate.
  - Stretches → every 3-hole stretch.
  - Best / Toughest round → every round, best → worst. Tap → that scorecard.
- **The leaderboard page** reuses the Records page look (POS · PLAYER · STAT, T2 ties via `placeLabels` in
  `lib/platform/tripRecords/groups.ts`), in a slide-up like today's TripStatDetail (Sheet close standard: X).
- Empty before any score: every stat listed with "—" (today's rule), fixed layout, nothing shifts when numbers arrive.
- Font Spectral, 16px gutter, "E" for even, no dot separators, short course names (owner UI rules).

### D. Settled after the builder check (my calls unless marked)

- **Whose scores count mid-round:** the player's own card. Checked while planning: in a Scorekeeper trip round the
  scorekeeper's entries are saved AS each player's own (`lib/platform/tripScorekeeping.ts` reads them that way), so
  today's reader already covers all three scoring modes. No reader change.
- **Cards never submitted** (stopped mid-round, nobody pressed submit): they keep counting, tagged LIVE, until
  submitted. Withdrawn players drop out the same way they do today. No reading of round or day status.
- **Privacy:** Stats shows only scores trip members can already see on the live leaderboard, so nothing new is
  revealed. No per-viewer filter.
- **"Every round" board** = each player's card (e.g. "Cade R3 74 (+2)"), best to worst; tap → that scorecard.
- **Where it goes live (owner 2027-01-02):** everywhere Stats shows: the trip page Stats tab, spectator Watch
  (`tapInStats`, app), the website trip dashboard (`GolfTripStats`) and TV (`TvStatsLeaders`). Each stays on the
  refresh it already has (Watch: server signal + 15 s fallback; website: its REFRESH_MS refresh while visible; TV: its
  POLL_MS while visible). No new timers or requests. Watch and TV only carry the round being played, so their Stats
  are live for that round; the trip page covers the whole trip. Imported (past) trips have nothing live and stay as is.
  The new tap-to-leaderboard pages are in the app's TripStats (so Watch gets them too); website and TV get the live
  numbers in their current layouts.

## Done looks like

- In a simulator / two-phone test: enter hole 1 on phone A, phone B's Stats shows it within the trip page's normal
  refresh, with LIVE tags; submit → tags go.
- Tap Hardest hole → every hole ranked with averages; tap Pars → everyone ranked most to fewest, ties T2.
- Network log shows no extra requests from opening or using Stats.
- Predict, results, Records, player card Trip Average unchanged (their tests still pass).
- `npm test` for stats + tripInsights pass; mobile type-check passes; maroon mod looks right.

## Left to the builder

- Exact file split inside `lib/platform/stats/` and whether the leaderboard page is a shared component with Records
  or a copy of its look.
- Which existing Records UI bits (placeLabels, Scorecard drop-down) to import vs. mirror.
- Box titles and stat order within a box.
