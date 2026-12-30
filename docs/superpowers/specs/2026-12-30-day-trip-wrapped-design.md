# Day Wrapped and Trip Wrapped: design

**Side:** App + Server
**Status:** TABLED 2026-12-30 by the owner until the "truths" audit is done (one source of truth per number; visuals do no math). The look and the calls below were liked; section 8 must be redone so new numbers (droughts, comebacks, net hole-by-hole) go into the Stats truth, not into Wrapped. Nothing is built.
**Mockup the owner approved for the look ("for a mockup it's pretty good"):** `docs/superpowers/specs/mockups/2026-12-30-day-wrapped.html` (open it in a browser).

## 1. What it is and why

Balata's "Spotify Wrapped" for golf trips, in two sizes:

- **Day Wrapped:** one page per trip day, ready when that day's golf is finished.
- **Trip Wrapped:** one page for the whole trip, ready when the trip's last card is in.

The owner's model is Sleeper's Weekly Report (the fantasy football app): one page you scroll down, with rows that slide sideways, that is fun to flick through. It is about **the golf**: the same kind of numbers the Records page has (streaks, most pars, stat leaders), but for one day, plus the competition story when the trip has one (biggest match win, longest drought without winning a hole).

Why: it gives the group something to open and talk about every night of the trip and again when it ends, using numbers the app already has.

## 2. Goals, non-goals, anti-goals

**Goals**
- Everyone on the trip sees the same page for a day and for the trip.
- Every number comes from the same math the Records page and the Golf tab use, so nothing can disagree.
- It looks like Balata: lifted boxes, thin gold line, corner glow, frosted glass match boxes, drifting light at the top.
- It works on any trip: no competition, no stats kept, one round a day or two.

**Non-goals (not in this build)**
- A personal "your day" page. (The round recap already covers my own round.)
- Predict money or side-game money on the page.
- Imported past trips (History Import). They can come later through the same shape.
- A website version.
- Leagues, Tourneys, Play rounds.

**Anti-goals (would make it a failure even if it works)**
- A number on the Wrapped that differs from the Golf tab or Records.
- A page that looks half empty or shows a blank section on a small or stat-less trip.
- Joke art (trophies, toilets). The owner's taste rule is private-clubhouse luxury; the gold and cool glows carry good versus bad.
- Boxes that move or resize as data loads (fixed layout rule).

## 3. Constraints

- App-first: the screen lives in `mobile/`; the math lives in `lib/` as plain TypeScript; the app gets its data from one `/api/app/*` route.
- Scaling rules (`docs/architecture/scaling.md`): heavy math once per change, not per viewer; no polling faster than 60 s.
- Owner UI rules: Spectral font, 16px side gutter, no "·" separators, never the word "crew", "E" for even par, short course names, fixed layout, the one avatar (gold-ring initials or photo).
- Colors: Balata green + cream + brass gold. On a Maroon Masters trip the page takes the maroon mod like every other trip screen (same-changes rule).
- Records are never stored; they are worked out from the cards each time, so a corrected score can't leave a stale record. Wrapped follows the same rule.
- Push wording needs the owner's approval before it sends (`approved: false` in `lib/notifications/catalog.ts` until then).
- The App Store freeze was 2026-12-27 and launch is 2026-01-03/04. Whether this goes in the launch build or the next one is the owner's call (section 9).

## 4. Approaches considered

**A. Server works it out, app draws it (picked).** A new `lib/platform/tripWrapped/` module takes the trip in the Records shape (`RecTrip`), cuts it down to one day (or keeps the whole trip), runs the existing records math on it, adds the few Wrapped-only numbers, and returns one ready-to-draw "Wrapped view". A new route `GET /api/app/golf-trips/[id]/wrapped?day=N` (no `day` = whole trip) serves it. The app screen only draws.
- For: same math as Records by construction; the push sender and the app read the same answer; the phone does no heavy work; a later website or share picture can reuse the view.
- Against: one new route; the page needs a network call to open.

**B. The phone works it out** from the trip data it already loads for the Golf tab.
- For: no server work, opens instantly.
- Against: the Records math and its loader run on the server today, so this would either copy that path into the app or ship a second way of building cards. That is how numbers end up disagreeing. The push would still need the server to know the day is done.

**C. Save a frozen snapshot** when the day ends (new table).
- For: fastest to open; the page never changes after the fact.
- Against: breaks the "never stored" rule; an organizer's score fix the next morning would leave the Wrapped wrong. Needs SQL.

**Picked: A.** The owner talks about outcomes and left the how to the builder, so this is the builder's call, not something the owner chose. It is the only one that keeps "same numbers everywhere" for free.

## 5. What the player sees

One full-screen page per day, and one for the trip. Scroll down; rows slide sideways. Top bar: X (close) on the left, "Day Wrapped" with "DAY 2, FRIDAY" under it (Trip Wrapped: "Trip Wrapped" with the trip's name under it). A switcher under the title moves between Day 1, Day 2 ... and Trip (only finished ones can be opened).

### Day Wrapped sections, top to bottom

A section is left out completely when it has nothing to show. Nothing ever shows as an empty box.

1. **Headline box.** Trip with 2 teams: the day's team score (points, or strokes on a strokes trip), the leading side in its team color with the corner glow in that color, and "Trip so far: Green 8, Gold 8" under it. No teams: the day's low round (player, score, to par, course).
2. **Rounds Of The Day.** Two boxes side by side: Low Round (gold glow, left) and High Round (cool glow, right). Own-ball 18-hole cards only. On a 2-round day it is the best and worst single round, not the day total.
3. **Leaders Of The Day.** Small tall cards, five across, sliding sideways: avatar, name, big number, label. Birdies, Pars, Fairways, Greens, Fewest Putts, One Putts. On a 2-round day these are **day totals** across both rounds (builder's call). "Fewest" items only rank players who played every own-ball round that day, so someone who played 18 of 36 can't win Fewest Putts. A tie shows the first name and "+2" under it (tap opens the list, see "Taps").
4. **Strugglers Of The Day.** Same cards: Bogeys, Doubles Or Worse, Fewest Fairways, Fewest Greens, 3 Putts.
5. **The Matches** (competition only). One frosted-glass box per finished match, sliding sideways: round label ("AM FOURBALL"), both sides, the result on the winner's line in their team color, loser dimmed, and one story line (see "Story lines").
6. **Match Awards** (competition only). Pairs, good left and bad right: Biggest Win / Longest Drought (most holes in a row without winning a hole, per player, across the day's matches); Most Holes Won / Fewest Holes Won; Best Comeback (biggest deficit a side came back from to win or halve) alone if there is one.
7. **Streaks.** Pairs: Birdie Streak / Bogey Streak; Par Or Better Streak / Double Or Worse Streak. Streaks do not carry across the two rounds of a day.
8. **Pars Or Better.** Gold bars ranking players by holes at par or better out of holes played that day ("26 of 36"). Top 5 shown, "and 3 more" opens the rest.
9. **The Course.** Toughest Hole / Easiest Hole by the field's average to par that day (needs at least 4 cards on the hole).
10. **Standings.** The individual board after the day: place, the move since the day before in small green "+2" or red "-1" under the place (none on Day 1), avatar, name, team, TODAY and TRIP columns. Only when the trip has an individual competition; a team-only trip shows no Standings section because the headline already has the team score.
11. **Share** button (section 7).

Fairways, Greens and Putts items only show when at least half of the day's cards kept that stat; players who did not keep it are not ranked for it.

### Trip Wrapped sections

Same page, whole-trip numbers:

1. **Headline box.** The champion: winning team and final score, and/or the individual winner. Glow in the winner's color.
2. **Day By Day.** One small box per day sliding sideways (day's team score or low round); tap opens that Day Wrapped.
3. **Rounds Of The Trip.** Low Round / High Round.
4. **Leaders Of The Trip** and **Strugglers Of The Trip.** Same items as the day. Counts (birdies, pars, bogeys, doubles, one putts, 3 putts) are trip totals. Fairways, greens and putts are **per-round averages** among players who played at least half of the trip's own-ball rounds, so players with different numbers of rounds compare fairly (builder's call).
5. **The Matches.** Every match, grouped by round.
6. **Match Awards.** Same as the day, plus Best Record / Worst Record (W-L-H) and Most Points Earned / Fewest Points Earned.
7. **Streaks.** Same.
8. **Pars Or Better.** Same, across the trip.
9. **The Course.** Toughest / Easiest hole of the trip.
10. **Final Standings.** Team result and the final individual board.
11. **Share.**

### Story lines on match boxes

One short sentence picked by fixed rules from the hole-by-hole result, first that applies: never trailed; came back from N down; decided on the last hole; lead changed N times; won N holes. Matches with no hole-by-hole result (forfeit, ended early, press formats) show no story line.

**Net matches (builder's call).** Today the Records data only keeps hole-by-hole results for gross matches, so on a handicapped trip the story lines, Longest Drought, Holes Won and Best Comeback would all be missing. Wrapped works out net hole winners itself from the handicap strokes per hole the results engine already receives (`ResultsInput.strokes`, and `sideStrokes` for shared-ball matches). Safety check: if the winner and margin from those holes do not equal the engine's result for that match, the match is treated as "no hole-by-hole result" and those items skip it. A test proves agreement on the simulator trip's net rounds.

### Taps

- Tap any leader card, award or streak: the standard 85% slide-up sheet with the full ranked list for that item (Records leaderboard look: POS / PLAYER / number). No scorecard drop-down in this build.
- Tap a match box: opens that match's sheet (the existing match sheet).
- Tap a player in Standings: opens the existing trip player card.

### States

- **Not ready:** the entry points do not show. Opening an unfinished day by link shows "Day 2 isn't finished yet" with how many cards are still out.
- **Loading:** the page's boxes at their final sizes with dimmed content (no layout shift).
- **Error:** "Couldn't load the Wrapped" with Try Again.
- **Tiny day:** a day gets a Wrapped when it has at least 2 submitted own-ball cards **or** at least 1 finished match. So a Scramble or Alternate Shot day still gets one, showing the headline, The Matches and Match Awards, with the card-based sections left out.
- A simulator sample for each state goes in the app's Building blocks (the owner's rule: every screen state gets a sim control).

## 6. When it is ready and how people get to it

- **A day is finished** when, for every round dated that day, every player in that round's groups has submitted their card: the same rule the existing "Round final" push uses (`pushCardSubmitted` in `lib/notifications/tripPushes.ts`). Not Predict's `daySettled`, which looks at holes filled, not submits. A round the organizer ended early counts as finished (its cards are saved as submitted). Withdrawn players and sit-outs are not waited on. If someone never submits, the day stays not ready until they do or the organizer ends the round. It is facts, never a timer. A day with no rounds has no Wrapped. The route applies the same rule for `ready`.
- **The trip is finished** when the trip's last round is final (the moment the existing "Trip final" push goes out).
- **Push** to everyone on the trip, under the existing "scores posted" switch: "Day 2 Wrapped is ready" and "Your Trip Wrapped is ready" (wording is the owner's to approve). On the last day only the Trip Wrapped push sends, so people don't get two at once; the last day's Day Wrapped is still there in the switcher.
- **Trip Home:** a "Day 2 Wrapped" row appears when the latest one is ready and stays until the next day's first round starts. After the trip it reads "Trip Wrapped" and stays. (Trip Home's layout is otherwise untouched: the owner's keep-as-is rule. Where exactly the row sits is shown to the owner in a mockup before it is built.)
- **Golf tab schedule:** each finished day's header gets a small "Wrapped" link.
- **Archive:** a finished trip's page gets a "Trip Wrapped" row.
- **Corrections:** if the organizer fixes a score later, the Wrapped shows the corrected numbers the next time it is opened. No new push.

## 7. Share

The Share button uses the existing Apple share sheet and story-share code (`mobile/src/components/share/`). It shares **one picture**: a phone-shaped card with the headline box plus the four top awards and "Balata" branding. It does not try to share the whole scrolling page. This is the last build step and can ship after the rest.

## 8. How it is built (builder's calls unless marked)

- `lib/platform/tripWrapped/` (new, plain TypeScript, tests beside it):
  - `slice.ts`: `RecTrip` + a list of round numbers gives a `RecTrip` holding only those rounds' cards, matches and team points. The day's rounds come from the rounds' dates.
  - `wrapped.ts`: runs `tripRecords()` on the slice and picks the items above by record id, and adds the Wrapped-only numbers the records math does not have. Before adding any, the builder checks `records.ts` for an existing record and reuses it. Expected new ones: drought per player per day, best comeback, lead changes, pars-or-better ranking, story lines, the both-ends "strugglers" where no opposite record exists.
  - `view.ts`: the `WrappedView` type the route returns: `kind` (day or trip), title lines, `ready`, the ordered list of sections with their items already ranked and worded, people (name, avatar, team color), and the mod.
- **Day team score:** from the results engine run on the day's rounds, not from the sliced `RecTrip` (its per-round points are empty on strokes trips).
- **Long lists:** the records math cuts lists to 10 rows; the "full list" sheets need a small option to keep every row.
- **Standings movement:** run the existing results engine (`lib/platform/tripResults`) twice, once with rounds through the day before and once through this day, and compare places.
- **Server:** `lib/platform/tripWrappedServer.ts` reads the trip the way `tripRecordsServer.ts` `readLive` does, builds the view, and `app/api/app/golf-trips/[id]/wrapped/route.ts` serves it to trip members only (Bearer token, same check as the records route). No cache at first: it is worked out on each open and sent `private, no-store`, like the records route (builder's call; a trip is a small group, and a missed cache reset would show stale numbers). Add a cache only if the server numbers say so. `readLive` in `tripRecordsServer.ts` gets exported (or moved) so both use one reader.
- **App:** `mobile/src/components/trips/TripWrapped.tsx` (+ small section components) drawn with the existing building blocks: `LiftedBox` (gold outline, corner glow with the good/bad color), `LiftedBox glass` for match boxes, `LivingLight` at the top, the one avatar, `SlideUp` for the lists, `TripModContext` for the maroon mod. Cool glow color for the "bad" side is a new theme token.
- **Push:** two new kinds in `lib/notifications/catalog.ts` (`dayWrapped`, `tripWrapped`, `approved: false`), sent from where `daySettled` and "Trip final" are already detected; tap targets added to `mobile/src/lib/pushRoutes.ts`.
- **No SQL.** Nothing is stored.

### Build order (each step is checked before the next)
1. `lib/platform/tripWrapped/` with tests (day and trip, with and without teams, with and without stats, two-round day).
2. The route + server reader, with tests for "members only" and "not ready".
3. The Day Wrapped screen + Building blocks samples (all states). Owner looks at it on a phone.
4. Entry points (Trip Home row after its mockup is approved, Golf tab link, Archive row) + the two pushes after wording is approved.
5. Trip Wrapped screen.
6. Share picture.

### Done when
- On the owner's test trip (individual stroke play + 2 teams match play, 8 rounds in 4 days) each finished day opens a Day Wrapped whose team score, match results and board match the Golf tab, and whose streaks and single-round items match the Records math run on the same cards; day totals equal the sum of those cards. Net matches show story lines and awards.
- A trip with no competition and no stats shows a page with no empty sections.
- The Maroon Masters trip shows it in maroon.
- The pushes arrive once each and open the right page.
- `npm test` and `npx tsc --noEmit` pass in `mobile/` and the root tests pass.

## 9. Open for the owner

1. **Timing:** launch build (freeze was Dec 27) or the first build after launch?
2. **Push wording** for the two notifications.
3. **Names:** "Strugglers Of The Day" and the cool blue glow for the bad side were the builder's picks in the mockup.
