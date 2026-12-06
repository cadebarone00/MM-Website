## Predict: a Kalshi-style market — the house prices with betting volume, bet page with candlestick chart (owner 2026-12-04) — BUILT 2026-12-04 (approved: no house cut, no coin limit)

- Built: `predictMarket.ts` (LMSR seeded with the model; liquidity 150 × players; buy / sell fills; flow from every wallet), trades carry the pool's model chances (`Trade.chances`) and the server prices them (`tradeWallet` in predictBookServer), wallet replies carry `flow` + `liquidity` (app and website show the house's price; the app reloads it every minute). Bet page `PredictBetSheet` (tap anywhere on a card that isn't a button; owner 2026-12-04): pool chips, outcome chips, price + move, 10-minute candles with volume (1H / 6H / Trip = since the first bet / All Time = every candle; smaller candles, owner 2026-12-04; tap a candle), Buy rows. Candles: `supabase/golf_trip_predict_candles.sql` (table + `record_predict_candles`), route `/api/golf-trips/[id]/predict-candles` (GET a pool's candles, POST phone prices once a minute for headline pools). Tests: predictMarket.test.ts.
- Betting weight (owner 2026-12-04, final: "75/25 with fading"): every price = 75% the odds model + 25% the betting market (`BETTING_WEIGHT`), liquidity 40 × players: 100 coins on a 50% player ≈ +3.5 points, 250 ≈ +8, never more than 25% of the way. Each bet's push halves every 30 minutes (`BET_HALF_LIFE_MS`; positions now store `at`; older ones count as faded). Safety net: every trade sends the price the player saw (`Trade.price`); the server refuses a fill more than 25% (min 5¢) away ("The price changed…"). Coins reset with `supabase/course_library_updates/predict-reset-2026-12-04.sql` (a 100-coin bet had filled at 3¢ while the server and app priced differently).
- Live candle + Sell (owner 2026-12-04: "the contract is worth more but the candle didn't move"): the current candle opens at the first price this phone saw in the 10 minutes (`notePrices`), not at today's price, so a bet or score moves it before saved history catches up. The bet page rows have Sell next to Buy (cash out my bet on that option at today's price; greyed when I hold none).
- Volume (owner 2026-12-04): name pills at the top are drop-downs on the titles (line / player, then outcome); the bet page's option list has Option · Price · Volume (coins bet on each option, everyone's open bets; wallet replies carry `volume`). Not on the cards themselves.
- Owner 2026-12-04: anywhere on a card opens the chart page, except a price (a number), which opens the bet slip; no › on the card; the page is a pull-down sheet (SlideUp: grab bar, drag down, tap outside); the drop-down names are underlined (no ▾).
- Bet slip (owner 2026-12-04): an empty coin box to type any amount (number pad), quick +10 / +25 / +100 / Max, the pick with its price badge, Avg price · Shares · Payout if right, Buy · N coins; tap outside or pull down to close.
- Yes / no bets (any 2-outcome pool, owner 2026-12-04): the chart page shows a line chart instead of candles: the first outcome (Yes / Over) green, the second (No / Under) red, every 10 minutes, a dot on today's price, coins as bars underneath; tap a point for both prices.

**Side:** App + Server (+ SQL to run once). Maroon Coins stay play-only (no money, prizes or cash-out).

**1. The house sets prices (market maker).** Today every bet is bought at the model's chance and nobody else's bets matter. New:
- **Starts at the model:** each bet opens at the odds model's chance (which still moves hole by hole with live scores).
- **Moves with the money:** every coin bet on a side pushes that side's price up and the other sides down (a standard market-maker formula, LMSR: it prices from the shares the house has sold). Heavy action on one player = that player gets more expensive for the next bettor, like Kalshi. Selling pushes it back.
- **Your own bet moves the price as you buy:** a big bet pays a bit more per share than a small one (slippage), so nobody can scoop a mispriced line cheaply.
- **No house cut and no coin limit** (owner 2026-12-04): you buy and sell at the market price itself, and you can bet as many coins as you have. The house still leans against one-sided action through the volume move (the side the money is on gets pricier for the next bettor).
- **How strongly volume moves price:** liquidity scales with the trip (≈150 coins × players per bet). In an 8-player trip, 100 coins on a 50% player moves them to ≈55%. Tunable.
- **Server decides the price:** the phone sends the model's chances (as now); the server adds the volume move from everyone's bets on the trip, and the trade fills at that price. The phone shows the same price (it loads the trip's volume with the wallet).

**2. Tap a Predict card → the bet page** (full screen, slides up):
- **Top:** the bet's title, then the chosen outcome (e.g. "Cam · Individual Winner") with its price big (54¢ / 54%) and the change today (▲ 6).
- **Candlestick chart:** one candle per 10 minutes (open, high, low, close of that price), green up / red down, with volume bars underneath (coins bet in those 10 minutes). Range switch: 1H · 6H · Trip. Tap a candle for its numbers.
- Under it: every outcome of the bet with Buy Yes / Buy No at the house's prices; tapping one opens the usual trade sheet.
- Outcome switch at the top when a bet has several players (chart follows the one picked).

**3. Price history (new table, SQL to run once):** `golf_trip_predict_candles` (trip, bet key, outcome, 10-minute time, open / high / low / close, coins traded). Filled by every trade and by members' phones as Predict refreshes (about once a minute, only the bets on screen), so candles move with live scores even when nobody bets. Members only; kept for the trip.

**4. Website:** keeps working; trades there fill at the house price too (it may show the model's price until it gets the same update).

- **Done:** prices move with betting volume; tapping a card opens the bet page with 10-minute candles and volume; works in Expo; tests for the pricing (starts at the model, moves with volume, slippage, sells).

## Import Round: hole-by-hole on the real scoring card (owner 2026-12-03) — BUILT 2026-12-03 (approved: option B, with stats)

- Built: `ImportScorecard` (mobile/src/components/round) reuses the round card's pieces (`ScoreCard`, `Compass`, `CardRow`, `Stat`, `scoringStyles`, now exported from `ScoringSheet`), on the sheet's cream gradient. Next Hole fills par on an empty hole (like Play). Server: `ImportRoundInput.stats` (putts ≤ strokes, no fairway on a par 3, penalties), test in importRound.test.ts. Stats need a push to save (the server checks them).

**Side:** App (+ Server if stats are included)

- Profile → Import Round → **Hole By Hole**: instead of 18 small boxes, the scores section looks like the live round's scoring card (`ScoringSheet`), shown right on the page (no slide-up sheet):
  - **Thru · Hole N / Par N · To Par** across the top.
  - **Hole chips** (1–18, or the 9 played), filled once scored; tap one to jump to it. Swipe the score sideways for next / previous hole.
  - **One score card** with your name: **− score +**; tap the number to record par.
  - **Next Hole** button; on the last hole it opens the **Card** view.
  - **CARD** pill (top right, like a round): Out / In nines with Par and your scores and totals; tap a hole number on the card to go back and fix it.
- **Stats (choice):** a **Stats** switch (off by default) shows Putts 0–4+, FWY / GIR dials and PEN, exactly like a round, saved with the imported round so they count in the profile Stats tab. *Needs a small server change* (the import accepts putts / fairway / green / penalties per hole). Without it: scores only.
- **Totals** (front / back 9 numbers) stays as it is. Date, course, tee and Save Round don't change.
- **Done:** hole by hole looks and works like the live scoring card; saving gives the same round as today (plus stats if on); works in Expo.

## Fix: signed-out testers stuck on Messages (owner report 2026-12-03) — BUILT 2026-12-03

**Side:** App

- **Problem:** a new TestFlight tester (build 7) opened the app onto "Messages — Log in first" with no way out. The Messages screens (and Blocked, two dev screens) weren't listed in `src/app/_layout.tsx`, so they weren't behind the sign-in gate; signed out, the app opened the first open screen (Messages) instead of the welcome screen.
- **Fix:** listed them under the signed-in guard (dev ones under the developer guard). New test `appRoutes.test.ts` fails if any screen is ever left unlisted. Needs a new TestFlight build.

## Predict: Player Score (Trip) to par + Head To Head drop-downs (owner 2026-12-03) — BUILT 2026-12-03

**Side:** App (+ shared odds)

- Player Score (Trip) shows each line and "so far" to par (+12.5, E), not total strokes; the lines and pools underneath are unchanged. Net version too. The website still shows strokes.
- Head To Head picks players with two drop-down menus (name + ▾; the list opens under it, the pick ticked) instead of pills.

## Predict: make the odds as real as possible (owner 2026-12-03) — BUILT 2026-12-03 (approved: all 9)

- Built (`predictModel.ts`): real-average profiles at 0 / 10 / 20 / 30 (`ANCHORS`); triple-or-worse tail (`TAIL`); swing by handicap (`daySdFor`) + blow-ups sized by handicap; past rounds measured against their own rating / slope (`courseExtra`, sent to phones); a shared day per round (`SHARED_DAY_SD`); today's form carries on (`todayForm`, also used by the My Trips card); hole handicaps from the course library (`predict-profiles` → `strokeIndex`); greens / fairways / putts follow the day + a 30's greens; `UPSET_SHARE` 8%. After: 0 → 74.5 / ±3.6 / 3.1 birdies / 0.8 doubles; 10 → 84.5 / ±4.5 / 1.5 / 2.9; 20 → 94.5 / ±5.4 / 0.6 / 6.0; 30 → 104.5 / ±6.4 / 0.3 / 10.1 (swing ~0.5 wider than real golf, kept for long shots). Net match 2 vs 24 now leans slightly to the 24 (the real full-strokes effect). Speed: 10 players × 3 rounds ≈ 1.4 s (was 1.0 s). Tests: "realism audit" in predictModel.test.ts.

**Side:** App (+ shared odds)

Audit: the model's numbers for a player with only a handicap, on a par 72 rated 72 / 113, against typical real-golf averages (handicap studies / shot-tracking data).

| Handicap | Avg score (model → real) | Round swing ± (model → real) | Birdies (model → real) | Doubles+ (model → real) |
|---|---|---|---|---|
| 0 | 74.7 → ~75 ✓ | 4.2 → ~3 ✗ | 3.4 → ~3 ✓ | 1.2 → ~0.8 |
| 10 | 84.5 → ~85 ✓ | 4.9 → ~4 | 1.8 → ~1.4 | 3.8 → ~2.8 ✗ |
| 20 | 94.3 → ~95 ✓ | 4.5 → ~5 | 0.2 → ~0.6 ✗ | 6.4 → ~6 ✓ |
| 30 | 100.4 → ~105 ✗ | 3.9 → ~6 ✗ | 0.0 → ~0.3 ✗ | 8.4 → ~10 ✗ |

Greens, fairways and putts line up except a 30's greens (0.7 → ~2). Course rating / slope adjustment is right.

**Fixes (in order of impact):**
1. **Typical profile by handicap:** rebuilt from real averages at 0 / 10 / 20 / 30 (not a straight line that runs out past 20): fixes high handicaps scoring too low and never birdieing, and doubles a bit high for 0–10.
2. **Swing by handicap:** good / bad days and blow-ups grow with handicap (scratch ±3, a 30 ±6); today it's the same for everyone, so scratch is too swingy and a 30 too steady.
3. **Quad or worse:** scores past triple count as triple today (a 9 on a par 4 = 7). Add a quad+ bucket.
4. **Past rounds counted against their own course:** a past round on a hard course already includes that difficulty; today the trip course's difficulty is added on top. Measure each past round against its own rating / slope.
5. **Same conditions for the group:** wind, rain and pins hit everyone the same day. Add a shared day effect per round, so "will anyone shoot under …" isn't over-confident.
6. **Today's form carries on:** +10 through 9 now resets for the back 9. Carry part of today's form into the holes left.
7. **Greens / fairways / putts follow the day:** a bad day also means fewer greens and more putts.
8. **Harder holes play harder:** use each hole's handicap (stroke index): more doubles on the hardest holes (net matches, hole-by-hole bets).
9. **Upset slice** 15% → ~8% once 1–2 make the swings real.

- **Done:** the benchmark table matches the real column within about a stroke / half a birdie / half a double; tests for each fix; works in Expo.

## Predict: new bets (owner 2026-12-03) — BUILT 2026-12-03 (approved: Winning Margin, Top 3, Last Place, Head To Head, Low Round Today, Front / Back 9, 3-Putts; not Break 80/90/100, Most Improved or the props)

- Built: **Winners:** Winning Margin (wheel, Over .5 lines), Top 3 Finish (Yes / No per player), Last Place, Head To Head (pick two names, Round / Trip, spread wheel, both prices; every pair priced). **Today:** Low Round Today, Front 9 Score, Back 9 Score (player rows like Player Score). **3-Putts:** a 4th stat on Greens, Fairways & Putts (round and trip). Standings follow the trip (net on a net trip). Top 3 and Head To Head are app-only (the website skips them). Team Winner + spread already existed (unchanged).

**Side:** App (+ shared odds)

- **Team Winner (moneyline + spread):** already in Predict as one card, "Team Winner & spread", on trips with teams; gross-only trips without teams don't show it. Proposed: give the spread the same sideways wheel as the over / unders (it still has the older tap-only strip). *Owner to confirm: or did you mean a team winner for each round?*
- **Individual Winner: Winning Margin (new, Winners):** how many strokes the trip's individual winner wins by (winner vs runner-up, the same gross / net as Individual Winner on that trip). A wheel of .5 lines (Over / Under 2.5 strokes …), so a tie for first can't push. Updates hole by hole from the same odds run.
- **Suggested extras (owner picks which):**
  1. **Head To Head:** pick any two players: who shoots lower (trip or today), with a stroke spread on a wheel.
  2. **Low Round Today:** who shoots the best round today.
  3. **Top 3 Finish:** each player Yes / No for finishing top 3 in the individual standings.
  4. **Last Place:** who finishes last in the individual standings.
  5. **Eagle On The Trip:** does anyone make an eagle (Yes / No).
  6. **Front 9 / Back 9 Score:** each player's 9-hole score today, Over / Under on a wheel.
  7. **3-Putts:** each player's 3-putts (trip / today), Over / Under on a wheel.
  8. **Beats Their Handicap:** who plays furthest below their handicap (best net to their index).
- **Done:** each approved bet shows in its category with live odds, bets can be placed, works in Expo; tests for the new odds.

## Predict: fat tail on over / unders (owner 2026-12-03) — BUILT 2026-12-03

**Side:** App (+ shared odds)

- **Problem:** "there should always be a fat tail … odds for me to make two doubles in a round, but it only has 0.5." A good / bad day only moved the total, never the holes, so doubles never spiked; and lines stopped at 5% likely.
- **Fix:** the day's form now moves every hole (bad day = more doubles, good day = more birdies), and about 1 round in 12 is a blow-up (3–8 strokes worse; `BLOW_UP_CHANCE`), centred so averages don't rise. A player's line arrows now reach ~2% (and always at least 2 lines above the 50 / 50 one).

## Predict: room for upsets (owner 2026-12-03) — BUILT 2026-12-03

**Side:** App (+ shared odds)

- **Problem:** "someone with 7 rounds has 0% to have the fewest and 0% to have the most doubles." The odds run treats every hole as independent, so it's surer than real golf (a mid handicap in a group of 8 came out ~0.5% for both) and the screen rounded that to 0%.
- **Fix:** player lists (Most / Fewest, Individual Winner, Lowest Total, Point Earners) keep 15% of the odds shared evenly (`UPSET_SHARE`), shrinking as holes are played and gone when the trip is finished, so a decided result stays 100%. Any chance under 0.5% shows "<1%", never "0%".

## Predict: slim player bets (owner 2026-12-03) — BUILT 2026-12-03

**Side:** App

- Player over / unders (Player Score, Birdies / Doubles This Round, Greens / Fairways / Putts) are one slim row per player under a single header: **Round N / Trip | Line | Over | Under**. Each row: name (tap for scores + stats; "3 so far" underneath when there is one), the line with small ‹ › to move it (every line ends in .5), then the Over % and Under % to tap and bet. The per-player wheel is gone from these cards; Lowest Round / Highest keep the wheel.

## Predict: Over / Under wheel (owner 2026-12-02) — BUILT 2026-12-02 (approved)

- Built: `LineWheel` in `TripPredict` (snapping sideways scroll; numbers are plain tappable text, no buttons inside buttons); `lineRange` (predictStats) gives each player row its `lines`; ladders now every .5 line from 5–95%; `poolsFor` makes a pool per line (`rowLines`). Test: "over / under wheel" in predictBets.test.ts.
- Fix (owner 2026-12-03, "sliding opens the left menu"): the edge swipe that opens the menu (`menuEdgeSwipe.ts`) read the finger's start before it was known (always 0), so any right swipe opened it; now only a swipe starting at the left edge does.

**Side:** App (+ shared odds)

- Every Over / Under in Predict gets a sideways scroll wheel (like Kalshi) instead of one fixed line or the ‹ › arrows:
  - Player Score (This Round / Trip), Birdies and Doubles This Round, Greens / Fairways / Putts: one wheel on each player's row, with Over / Under buttons under it.
  - Lowest Round, Highest Total, Highest Round: one wheel on the card, Yes / No under it.
- Wheel look: no lines or boxes. The middle number is white and bold; the numbers on either side are faint grey. Swipe it, and it snaps to a number.
- The Over / Under (Yes / No) odds change straight away for the number in the middle, from the same odds run (nothing reloads).
- Every line ends in .5 (71.5, 3.5) so there can't be a tie. Lowest Round / Highest lines change from whole numbers ("Under 72") to .5 ("Under 71.5").
- Range: about 5% to 95% likely, one apart. It opens on the line closest to 50/50 (the same line as now). A line can't sit below what a player has already made.
- Each line keeps its own pool, so picks already made stay as they are. The website is unchanged.
- **Done:** the wheel swipes and snaps on every O/U card, odds update as it moves, all lines end in .5, and it works in Expo with no crash. Tests for the .5 lines and the odds per line.

## Predict: tap a player's name → their scores + stats (owner 2026-12-02) — BUILT 2026-12-02 (approved)

- Built: `PredictPlayerSheet` (page sheet: name, Scores | Stats with dots, swipe between; reuses `RoundsTab` / `StatsTab`); names are underlined in player rows and outcome lists in `TripPredict` (usernames from the trip leaderboard; my own name loads my profile).

**Side:** App

- On every player bet row in Predict (Player Score, Birdies / Doubles This Round, Greens / Fairways / Putts, and the player lists in Individual Winner, Lowest Total, Most / Fewest), the name is tappable.
- It opens a sheet with two pages and dots under them (swipe, like the round recap):
  1. **Scores:** handicap, scoring average, best round, then their past rounds (course, date, score, to par), newest first; tap one for its scorecard (the existing round sheet, read-only).
  2. **Stats:** everything the profile Stats tab works out (fairways, greens, putts, penalties, par 3 / 4 / 5 scoring, birdies / pars / bogeys, trend graph).
- Data: the same profile reply the player's profile page uses (`/api/app/profile?view=user&username=…`), so privacy is exactly the profile's: trip members are auto-friends, so they see each other's rounds; anyone hidden from you shows "Private". No new server code.
- A player without an account (a guest name): the name isn't tappable.
- **Done:** tap a name in any player bet → Scores page; swipe → Stats page; back closes. Works in Expo.

## Predict: Title Case titles + Gross | Net on net trips (owner 2026-12-02) — BUILT 2026-12-02

**Side:** App (+ shared odds, server net flag)

- Every Predict bet title is Title Case ("Lowest Round Of The Trip", "Most Birdies").
- Net trip (any competition round scored Net or Both; `predict-profiles` sends `net`): Individual Winner, Lowest Total To Par, Lowest Round, Highest Total / Round and Player Score (trip / round) each get a **Gross | Net** switch on their card. Net = course handicap strokes off each round (real handicaps only). Gross trip: no net anywhere in Predict; Individual Winner is gross (it was always net) and its blurb no longer says "after handicaps". The other-way version has its own pools (`marketKey`: "bet@net" / "bet@gross"), so picks never mix. Website keeps one card per bet.

## Predict uses real handicaps and rounds (owner report 2026-12-02) — BUILT 2026-12-02 (approved: "use every player in the trips up to date scores")

**Side:** Server + App

- **Problem:** the trip's Predict tab never sees anyone's real golf. Live trips send every player's handicap as 0 (`savedTripPresentation.ts`), which Predict reads as "unknown", so everyone is modelled as the same typical 18 handicap; the phone also passes no past rounds (`TripPredict` → `tripSetupFromPreview` with no history) and no course rating / slope. So a better handicap changes nothing, a player with no scores yet looks like a solid 18, and lines like Low Round sit at 78.
- **Fix:**
  - The trip's games/predict reply adds, per member, their profile handicap index and a small scoring profile (built on the server with `buildPlayerModel` from all their rounds, like the My Trips card odds already do). Only the profile numbers go to phones, never anyone's rounds.
  - `tripSetupFromPreview` uses those profiles + the round's course rating / slope.
  - A player with no rounds and no handicap: a typical profile a little worse than an 18 (real averages run ~3 strokes above the index), so "no data" never looks like the favorite.
- **Built:** `GET /api/golf-trips/[tripId]/predict-profiles` (members only) → `PredictProfiles` (`lib/platform/predictProfiles.ts`); phone Predict loads it every minute (`TripPredict`). Player history cache 10 → 2 minutes. Logic checks: the handicap-only part of a profile plays to index + 2.5 (`AVERAGE_OVER_INDEX`); net strokes only for a real handicap (unknown = none) in Predict and the My Trips card odds. The website's Predict is unchanged (desktop companion).
- **Done:** a lower handicap = better odds; a player with no data is never favored over players with real rounds; Low Round / score lines line up with the group's real scores. Tests for each.

## No Edit / Delete on a saved round (owner 2026-12-02) — BUILT 2026-12-02

**Side:** App

- Profile → Rounds → a round: the Edit and Delete buttons are gone. A submitted round can't be changed.

## Handicap starts after 1 round (owner 2026-12-02) — BUILT 2026-12-02

**Side:** Server (shared handicap math)

- A handicap index shows from the first counting round (was 3, the WHS minimum). 1 or 2 rounds use the 3-round rule (best differential − 2.0), so nothing jumps at round 3; 3+ rounds are unchanged (`lib/handicap/whs.ts`, tests updated).

## Memorial Park renamed + rated (owner 2026-12-02) — BUILT 2026-12-02

**Side:** Server (course library SQL)

- "Memorial Park Golf Course (Houston)" → "Memorial Park Golf Course"; every tee gets the owner's rating / slope (men + women where given). The screenshot's Red (5,399) = our Green and Pink (4,827) = our Red, matched by length. Run `supabase/course_library_updates/memorial-park-2026-12-02.sql`.
- Past rounds (owner 2026-12-02): `memorial-park-past-rounds-2026-12-02.sql` gives already-saved Memorial Park rounds whose only reason for not counting was "No course rating for this tee" their tee's men's rating / slope and differential, so they count. Future rounds get it from the library.

## Fix: Import Round "Couldn't save" (owner report 2026-12-02) — BUILT 2026-12-02

**Side:** Server (+ SQL)

- Cause: a Totals import (front + back, no hole scores) counts for handicap, but `player_rounds`' table check still needed 18 hole scores for a counted round, so the save was refused. `supabase/player_rounds_totals_count.sql` lets a counted round have 18 holes or none.
- Also: a tee whose rating / slope is out of the database's range (e.g. 0 from course data) is saved without them (doesn't count) instead of failing (`importRound.ts` cleanTee, tested).

## Profile pictures instead of initials, everywhere (owner 2026-12-02) — BUILT 2026-12-02

**Side:** App (+ account search returns photos)

- `Avatar` never shows initials: the person's photo, or a default profile picture (gold person) until they add one.
- Photos now passed where they were missing: Play's Add A Player search (`searchAccounts` returns `photoUrl`), the scorecard's game pick buttons (Wolf partner, Greenie / Longest Drive / Closest), trip scorecard picks, the trip "Your Group" row on Start Round (default picture; no photo data there yet).
- Photos also wired (owner 2026-12-02, "every circle"): Play setup's my row + invited players (from the search they were picked in), Trip Chat (inbox + people search), trip Travel → Invite people, trip Start Round → Your Group. Only guests (no account) and people without a photo show the default picture.

## Trip games = Play games, exactly (owner 2026-12-02) — BUILT 2026-12-02

**Side:** App + Server

- **Games screen = P&L + game updates.** My total P&L on top, then a card per game: name, round, my $, standings with money. Edit · Remove. Minimal words.
- **New Game / Edit open right on the Games screen** (no new page): round, players, the game as pills (Play's list; long-press = how it works), then Play's options panel with Team / Bet headings. Edit keeps round and players; Wolf's Order can change until a hole has a pick.
- **One options panel everywhere:** `mobile/src/components/setup/GameOptionsForm.tsx`, used by Play's Change/Edit Game and the trip. Builds the game with `gameConfigFrom` / reads it back with `gameFormOf` (lib/platform/roundSetupForm.ts, + test).
- **Picks on the scorecard:** the trip scorecard shows each of my games' hole taps under the score (Wolf card + partner, Vegas Left Pair, Daytona, BBB, 3-putts, Double Bet), with the red square when a pick is missing once my score is in. Same `HoleGame` as Play.
- **Scoring:** `tripGameResult` (lib/platform/tripGames.ts) = Play's `scoreGame`; Snake From Stats uses trip putts. Older games (no config) still score as before (old Vegas arrows, Snake from putts).
- **Saved:** the whole config on the game. **SQL to run:** supabase/golf_trip_games_config.sql. Until it's run, new games save without their options.
- **Still not on trips** (owner rule 2026-10-22): Stroke Play, Stableford (the trip leaderboard already is that) and the team formats (Scramble, Shamble, Alternate Shot, Chapman; the organizer's format decides how the round is played).

## Your Activity: a personal feed (owner 2026-12-02) — BUILT 2026-12-02

**Side:** App + Server

- Play → menu → **Your Activity** opens `mobile/src/app/activity.tsx` (the profile picture in the menu still opens Profile). Only you see it.
- Rows, newest first, minimal words: badge · name · label · when.
  - **Round:** course · "88 · +16" · circled letter. Tap → round sheet.
  - **Trip:** "Created Trip" / "Joined Trip". Tap → trip.
  - **League:** "Joined League". Tap → league.
  - **Tourney:** "Joined Tourney". Tap → Tourneys.
  - **Friend:** name · "New Friend" (friends made by request). Tap → their profile.
- Play rounds show once, as the finished round (no separate "joined" row). Trip Feed posts aren't saved, so they can't show.
- Last 50; pull to refresh; empty = "Nothing yet."
- `GET /api/app/activity` → lib/profile/myActivityServer.ts (reads player_rounds, golf_trip_members, league_players, code_tournament_players, profile_friend_requests). Merge / wording in lib/profile/myActivity.ts (+ test). No SQL to run.

## Course search: our library's name wins (owner 2026-12-02) — BUILT 2026-12-02

**Side:** Server

- Library search ignores "the / golf / club / course / country / cc / gc / at / links / resort", so "The Bridges Golf Club" finds our card (it needed every typed word before).
- A GolfCourseAPI result that's clearly a library course (same state + city, one name's telling words all in the other's) is hidden, so people see our name. `librarySearchWords`, `sameCourse` in lib/platform/golfGps/courseRefs.ts (+ test).
- Library course renamed "The Bridges Golf Club" (slug unchanged). Database: supabase/course_library_updates/rename-bridges-2026-12-02.sql.
- Trend graph y axis: whole numbers, except Par 3/4/5 (one decimal).

## Profile → Stats trend graph: y axis + Best / Worst (owner 2026-12-02) — BUILT 2026-12-02

**Side:** App

- Y axis on the left of the trend line: top, middle and bottom values (in the stat's own units: +3, 55%, $20…) with faint guide lines.
- The date · course · value line under the graph is gone. In its place: **Best:** and **Worst:** numbers for the range picked (5 / 10 / 20 / All). Number only.
- Lower is better for Score, Putts and Par 3/4/5; higher for Fairways, GIR and Scrambling. P&L best / worst = single rounds' money. `trendBestWorst` / `trendAxis` in lib/profile/roundTrend.ts (+ test).
- Dots aren't tappable any more (nothing to show); the newest round's dot is filled.

## Profile round sheet: Score headline + stats slider; Compare → Head to Head (owner 2026-12-02) — BUILT 2026-12-02

**Side:** App

- **Round sheet** (tap a round on any profile): "Round" and "18 holes" boxes gone. One **Score** headline: Score · To Par · Handicap. Under it the recap-style dot slider (`RoundSheetSlider` in mobile/src/components/RoundRecap.tsx): **STATS** (Fairways, Greens, Putts, Penalties; only if the round took stats) and **TO PAR BY HOLE** graph. No stats = graph only, no dots.
- **Compare** on someone's profile → new **Head to Head** screen (mobile/src/app/profile/[username]/compare.tsx): You left, them right, stat name in the middle. Handicap, Scoring Avg., Low Score, Putts / Round, Fairways, Greens, Birdie or better, Par or better, Scrambling, 1-putts, 3-putts, Double or worse, Par 3/4/5 Avg. Better number green, worse red, equal / missing plain. Rules in lib/profile/headToHead.ts (+ test).

## Profile: no lock icons, friends see Private profiles, trip-only auto friends, handicap signs, plain round rows (owner 2026-12-02) — BUILT 2026-12-02

**Side:** App + Server

- **No lock icon anywhere** for a Private golfer (search rows, profile header, Private Profile box, friends list page). The words "Private Profile" stay for non-friends.
- **Friends see a Private profile like a Public one** (rounds, stats, friends list, Compare). lib/profile/profileReadModel.ts `isFriend` source → reads the owner's rounds/history, drops golf trips. Not friends / signed out: still Private.
- **Auto friends only from golf trips.** Leagues, tourneys and Play never made friends (checked; comment added in friendsServer.ts).
- **Friends list:** no "Golf trip" next to a name (Search → Friends and search results).
- **Handicap sign on Profile:** better than scratch "+", worse "-", scratch "0.0" (`signedHandicap` in mobile/src/lib/profileUi.ts). Header, Stats, and every round's differential (row + round sheet).
- **Rounds tab row:** circled letter, course, date only (no "· Play · Stroke Play"). The round sheet still shows it.
## Profile → Rounds: edit / delete my Play rounds (owner 2026-12-01) — APPROVED + BUILT 2026-12-01 (SQL `supabase/player_round_owner_edits.sql` NOT run in prod; server needs deploy; phone check outstanding)

**Built:** `lib/platform/playerRoundOwnerEdits.ts` (+ tests), SQL + 4 database tests, `POST /api/app/rounds/mine` (body `{ action, id, strokes }`; the id goes in the body because round ids contain colons), Edit / Delete on the round sheet (ProfileTabs.tsx). A totals-only Import round shows Delete only (no holes to edit).

**Side:** App + Server (one SQL file)

**The rule (owner 2026-12-01):** games and game money are settled when the round is submitted. After that, the round on a player's profile is **their business**. Editing or deleting it changes **only their copy**: never anyone else's round, never the game result, never the game money.

- **Which rounds:** my Play rounds, including Import Round (source `personal`). **Not** Golf Trip, Tourney, League or history rounds: those stay organizer-led, fixed through corrections (owner rule 2026-11-22).
- **Profile → Golf Rounds → tap a round** → the round sheet gets two buttons at the bottom: **Edit** and **Delete**. Only on my own profile, never someone else's.
- **Delete:** "Delete Round?" / "Removes it from your profile. Can't be undone." → Delete. Gone from my Rounds list and my handicap. Friends' copies, the game result and Profile → Stats P&L stay.
- **Edit:** the scorecard turns editable (tap a hole → pick the strokes), then **Save**. Only hole strokes; total, +/− and handicap update from them. Stats (putts, fairways…) aren't edited here.
- **Server:** new `supabase/player_round_owner_edits.sql`: `delete_my_player_round` + `update_my_player_round_strokes`, each checks the round is mine and `personal`. Plus `/api/app/rounds/<id>` (POST action `delete` / `edit`). Database tests for: mine only, `personal` only, others' copies untouched.

**Not in this:** editing course, tee, date or stats; undo; anything on the website.

**Done when:** on the phone I can edit a hole score and delete a Play round from Profile → Rounds; a friend in the same group round still has theirs; trip/tourney/league rounds show no Edit/Delete; tests pass.

## Scramble / Shamble: 2 v 2 or one team; match or stroke play; $ per win / $ per stroke (owner 2026-12-01) — BUILT 2026-12-01

**Side:** App (shared rules)

- **4 players:** **Teams: 2 v 2 | One Team** (default 2 v 2). One Team = everyone together: no team picker, no bet. 2 v 2 = **Winner By: Match Play | Stroke Play**, the Team heading with the picker, and a Bet heading with one box: **$ Per Win** (Match Play, no strokes) or **$ Per Stroke** (Stroke Play).
- **Money:** each player on the winning side gets the stake (match play) or the stroke gap × the stake (stroke play), and each on the other side pays it. All square = nothing. Notes: "Cam & Cade 2 UP" / "Cam & Cade by 3".
- **2, 3 or 5 players:** one team, no bet (as before). Alternate Shot / Chapman unchanged. Still never counts toward a handicap.
- `formatCompetes(gameId, size, oneTeam)` in lib/platform/roundSetupForm.ts. Config `formatWinner: "match"`. One team = teams all 0. Same in Change/Edit Game.

## Snake: $ per 3-putt into a pot; Tracking Manual / From Stats (owner 2026-12-01) — BUILT 2026-12-01

**Side:** App (shared rules; server money uses the same inputs)

- **Bet:** only **$ Per 3-Putt** (no birdie / eagle / double options). Every 3-putt adds that to the pot. When the round is done, whoever 3-putted last (holds the snake) pays the whole pot, split evenly between everyone else. The note reads "Cade has the snake · 4 3-putts · $8 pot". Standings show each player's 3-putts.
- **Tracking (game rule):** **Manual** = a **3-Putts** row on each hole. Tap everyone who 3-putted, in order (the last tapped holds the snake). Tap again to take them out. **From Stats** = no tapping: each hole's 3-putts come from the players' putts (3+). With two 3-putts on one hole, the most putts holds the snake (a tie goes to the later player). Guests have no putts, so they don't count. Needs putts tracked. Config `snakeTrack: "stats"`, HoleInput `snakePutts` (older rounds' `snake` still read).
- Same in Change/Edit Game. Recap / Profile P&L / server money use `gameInputs` (lib/platform/roundBoard.ts).

## Best Ball out; Match Play → Bet → Pay: Per Match | Per Stroke (owner 2026-12-01) — BUILT 2026-12-01

**Side:** App (shared rules)

- **Best Ball** is no longer in the game list. Older Best Ball rounds still score.
- **Match Play → Bet:** **Pay: Per Match | Per Stroke**, and the money box label follows it ("$ Per Match" / "$ Per Stroke").
  - **Per Match:** won by holes, one flat amount per player (as before).
  - **Per Stroke:** each side's total (best ball per hole for 2 v 2, plain strokes 1 v 1). Every player on the lower side gets the difference × the stake, and every player on the other side pays it. Shows "Cam & Cade by 2".
- Config `matchPay: "stroke"`. Same in Change/Edit Game.

## Nassau: winner by match or stroke play; $ per 9 and $ per match (owner 2026-12-01) — BUILT 2026-12-01

**Side:** App (shared rules)

- **Winner By (game rule):** **Match Play** (holes up, as before) | **Stroke Play** (fewest strokes, best ball for 2 v 2) for each bet. Stroke play shows "Cam by 3". Config `nassauScoring: "stroke"`.
- **Team:** heading + picker only with 4 players (1 v 1 = head to head).
- **Bet:** **$ Per 9** (front and back each) and **$ Per Match** (the overall 18). A 9-hole round = one bet at $ Per 9. Stored as `nassauStakes` [per 9, per 9, per match]. Automatic Presses only with Match Play.
- **Money:** each player on the winning side gets the bet's $ and each loser pays it (2 v 2 used to double it). All square = nothing. Same in Change/Edit Game.

## Match Play: 1 v 1 or 2 v 2, $ per match only (owner 2026-12-01) — BUILT 2026-12-01

**Side:** App (shared rules)

- **Team:** the team picker (and Team heading) shows only with 4 players. 2 players = head to head, no teams. The same rule covers Nassau and Change/Edit Game.
- **Bet:** only **$ Per Match** (no birdie / eagle / double options). Each player on the winning side gets the stake and each on the losing side pays it (2 v 2 used to pay each winner from each loser = 2× the stake). All square = no money.

## Stableford: no multipliers; Change Points toggle (owner 2026-12-01) — BUILT 2026-12-01

**Side:** App (shared rules)

- **Removed:** Birdies Double, Eagles Triple, Allow Doubles (and the Double Bet button). The points are the bet. Older rounds score without them.
- **Bet → Change Points (toggle, off by default):** off = standard Stableford (eagle 4, albatross 5, birdie 3, par 2, bogey 1, double or worse 0). On opens a clean box with five rows, each with a small number field starting at the standard value: **Eagle Or Better · Birdie · Par · Bogey · Double Or Worse**. A blank or odd box (outside −9 to 20) keeps the standard value. Config `stablefordPoints` (5 numbers). Same in Change/Edit Game. Money is still $ per point, settled pairwise.

## Bingo Bango Bongo: $ for each point, no bonuses or doubles; no teams (BBB / Nines) (owner 2026-12-01) — BUILT 2026-12-01

**Side:** App (shared rules)

- **Bet:** three boxes, **$ First On · $ Closest · $ First In** (Bingo, Bango, Bongo). Each point's winner collects that amount from every other player (settled pair by pair per point). Points still show as "3 pts". Config `bbbStakes`. Older rounds with one $ use it for all three. Same three boxes in Change/Edit Game.
- **Removed:** Birdies Double, Eagles Triple, Allow Doubles, plus the Double Bet button on the sheet. Older rounds score without them.
- **No team selections** for Bingo Bango Bongo or Nines (no Team heading, no team picker, no Order card).

## Nines: no Birdies Double / Eagles Triple; Double Bet stays (owner 2026-12-01, option 1) — BUILT 2026-12-01

**Side:** App (shared rules + website Play)

Nines (5-3-1) no longer offers Birdies Double / Eagles Triple. A hole multiplier would also raise 2nd place's edge over 3rd for someone else's birdie. Allow Doubles (the Double Bet button) stays, and a doubled hole counts ×2 for everyone. Older Nines rounds with birdie bonuses on now score without them. Money is still $ per point settled pairwise (each pair settles their point difference × the stake). `hasBonuses` / `allowsDoubles` in lib/platform/roundGames.ts.

## Sixes: partners per third, $ per hole win, carryovers within a third (owner 2026-12-01) — BUILT 2026-12-01

**Side:** App (shared rules)

- **Team (setup and Change/Edit Game):** "<first player>'s Partner", then **1st 1/3 · 2nd 1/3 · 3rd 1/3**, each picking one of the other three. The default is the old rotation (each player partners the first player once). A third is 6 holes on 18, or 3 holes on 9. Config `sixesPairs` (positions 1–3).
- **Bet:** **$ Per Hole Win**. Each winner gets the stake and each loser pays it (it was $ per point from each loser). Birdies Double / Eagles Triple / Allow Doubles still apply.
- **Carryovers (switch, on by default):** a tied hole carries to the next while the partners are the same. A new third squashes any carryover. Off = every hole counts once.
- Sixes no longer uses the Order card or Round Settings' playing order (`orderMatters` = Wolf only), since partners are picked directly. The website Play page uses the default rotation.

## Round setup: game options under "Team" and "Bet" headings (owner 2026-12-01) — BUILT 2026-12-01

**Side:** App

Make Round → Game: right under the game picker come the game's own rules (Wolf's Last Holes, Use Handicaps (Net) with the allowance and handicaps). Then a **Team** heading (Vegas Teams: Set At Start / Pick Each Hole, the team picker and names), shown only for team games. Then a **Bet** heading (the $ box or Nassau's Front / Back / Overall, Automatic Presses, Birdies Double, Eagles Triple, Carryovers, Allow Doubles), shown for every game with money. Team formats (Scramble etc.) show no Bet heading. Round Settings → Change/Edit Game uses the same layout (rules, then Team, then Bet). Also confirmed (owner 2026-12-01): the Vegas birdie / eagle rule stays as is (flip, then ×2 / ×3 by the winning team's best score).

## Vegas: teams set at start OR picked each hole (owner 2026-12-01) — BUILT 2026-12-01

**Side:** App (shared rules)

- **Setup and Change/Edit Game:** Vegas has **Teams: Set At Start | Pick Each Hole**. Set At Start is today's behavior (team picker plus team names). Pick Each Hole hides the team picker.
- **Scoring sheet (Pick Each Hole):** a **Left Pair** row. Tap two players. A third tap swaps out the earlier pick, and tapping again takes a player out. The other two are the right pair. A hole only scores once two are picked, and a scored hole with no pair turns its square red for the scorekeeper.
- **Standings:** per player points ($ per point), since the sides change. No team leaderboard rows when teams change each hole. Old team-money rounds use the start teams.
- Config `vegasTeams: "hole"`, HoleInput `vegasLeft` (lib/platform/roundGames.ts, roundScoring.ts `withVegasLeft` / `holePickMissing`). The website Play page still uses start teams only.

## Daytona: no Double Bet (owner 2026-12-01) — BUILT 2026-12-01

**Side:** App (shared rules + website Play)

**Red hole square:** like Wolf, a scored Daytona hole with no middle picked (picking the middle fills the left pair) turns its square in the hole strip red for the scorekeeper (`holePickMissing` in lib/platform/roundScoring.ts).

Daytona no longer offers Allow Doubles (setup, Change/Edit Game, the website), and the scoring sheet shows no Double Bet button for it. A hole doubled in an older Daytona round counts once. Birdies Double / Eagles Triple stay. `allowsDoubles` in lib/platform/roundGames.ts.

## Wolf card "Wolf: <name>" + Order drop-down on round setup (owner 2026-12-01) — BUILT 2026-12-01

**Side:** App

- **Wolf card (scoring sheet):** a small "Wolf:" label with the Wolf's name under it. The "is the Wolf" sentence and the hint line are gone. Partner columns and Lone Wolf are unchanged.
- **Order (Make Round, Wolf / Sixes only, under the Team heading, 2+ people; owner 2026-12-01 moved it from under Who's Playing. Picking a game that doesn't use order clears it):** an **Order ▾** drop-down that shows the order in one line. Open it for **Randomize**, and press and hold a name card to drag it to its spot (the page stops scrolling while a card moves). It saves as `setup.playerOrder`, the same order Round Settings uses, so the Wolf rotation, scorecard and leaderboard follow it. Team picks stay with the right people when the order changes. People added later go to the end. mobile/src/components/setup/OrderList.tsx.

## Skins: a pot split across the skins won (owner 2026-12-01) — BUILT 2026-12-01

**Side:** App (shared rules + website Play)

- **Money:** "$ Per Skin" is now **"$ Per Person"**. Everyone puts that amount in, so the pot is the stake × players. The pot is split evenly across every skin won, so a skin is worth pot ÷ skins won (so far, live). Each player's money is their skins × skin value − stake, which balances to $0. With no skins won yet, no money moves. The note reads "$20 pot · $5 a skin · 2 skins carrying over".
- **Removed for Skins:** Birdies Double, Eagles Triple and Allow Doubles (setup, Change/Edit Game, the website). Skins scoring ignores them, even in older rounds that had them on. Carryovers stay.
- **Recap:** holes won in Skins = skins you took. Best hole is still by money.
- lib/platform/roundGames.ts (`hasBonuses`, skins case). Other points games keep their bonus options.

## Light mode: "Vintage" — REMOVED 2026-12-01 (owner: "get rid of this colour scheme, it looks bad")

**Side:** App

Pass 1 (Maroon / Vintage / Match iPhone switch in App Settings, off-white + browns palette) was tried on the phone and dropped by the owner. All its app changes were undone (back to the 2026-11-30 push, b49d2ef9). The app has one look, Maroon. If a light mode comes back, start from a new palette and approval.

## Join while in a round: delete / leave right there (owner 2026-11-30) — BUILT 2026-11-30

**Side:** App

Tapping Join (on an invite, or after entering a round code) when I'm already in a live round now pops up "You're In A Round" with Cancel and **Delete My Round** (I'm the host; a second check follows: "Erases every score. Can't be undone.") or **Leave My Round** (I'm a player). Once my round is gone, the join goes through and opens the new round. I no longer have to go back to Play (mobile/src/lib/clearMyRound.ts).

## Round invite notification + "Balata" wording (owner 2026-11-30) — BUILT 2026-11-30

**Side:** Server (+ App link)

- **Round invite notification:** Play round invites sent no notification. Now each invited account gets "Round invite" (catalog kind `roundInvite`, 3 wordings, switch "Invites & requests", which was "Trip invites & requests"). It goes out when the host starts a round with them in Who's Playing, invites from Round Settings, or uses the Invite pill on a profile. Tapping it opens the Invites page (`/invites`; older app builds open Play home). lib/notifications/roundPushes.ts.
- **Balata wording:** user-facing "The Maroon" text in the app, notifications and invite and friend emails now says Balata (share messages, Balata Coins, Minimum Balata Rating, "Couldn't reach Balata", the test notification, the widget). The Maroon tournament's own name and the "Maroon" team color are unchanged.

## Trip odds use every round, public or private (owner 2026-11-30) — BUILT 2026-11-30

**Side:** Server

The match predictor / card odds read all of a golfer's rounds (list_profile_rounds as the owner), so private and imported rounds count. Rounds the player removed stay out. Only the odds are shown, never the rounds (lib/platform/tripCardOddsServer.ts).

## Sheets follow the thumb when pulled down (owner 2026-11-30) — BUILT 2026-11-30

**Side:** App

Every slide-up sheet (AppModal page sheets, SlideUp, the Trip Predict trade sheet) moves with your finger when you drag it down. Let go far enough (a quarter of the sheet, up to 140 pt) or fast enough and it slides away and closes; otherwise it springs back. The dimmed background fades as it goes. Lists inside a sheet still scroll. The top strip of every sheet (the grab bar plus the title row, 90 pt) always pulls it down, even over buttons. Sheets with no scrolling list (the tee picker, the trade sheet) pull down from anywhere (`dragAnywhere`). Elsewhere, empty space pulls it down (mobile/src/components/dragToClose.ts). Lists in a sheet (the app's `~/components/ScrollView.tsx`, which every screen now imports) don't stretch past their top, and they hold still while the sheet is dragged. A list scrolled down scrolls first. That way the contents move with the sheet, never faster. Outside sheets, lists behave as before. The scoring sheet (TuckSheet) already worked this way.

## Play: tee yardage next to rating / slope (owner 2026-11-30) — BUILT 2026-11-30

**Side:** App (+ website Play)

Every Play tee list shows the tee's total yards beside its rating / slope, separated by space instead of dots: "Blue   6,557 yds   71.2 / 125". This covers the Who's Playing tee picker (already had it), the Import Round tee list and the website Play tee dropdown.

## Profile → Rounds: Play Golf + Import Round (owner 2026-11-30) — APPROVED + BUILT 2026-11-30 (needs deploy for /api/rounds/import)

**Side:** App + Server

My own Profile → Rounds tab, under the GOLF ROUNDS title: two small pills side by side, **Play Golf** | **Import Round**. Not shown on other people's profiles.
- **Play Golf:** opens the same Play setup as the Play tab (`/rounds/new`).
- **Import Round:** one short sheet to quickly post a round I already played:
  - **Date** (today by default, no future dates)
  - **Course** (the same course search as Play)
  - **Tee** (the course's tees with rating / slope)
  - **Holes:** 18 / Front 9 / Back 9
  - **Scores:** Hole By Hole (a box for each hole, par shown) | Totals (Front + Back, or the one nine). The total adds up live.
  - **Save** → saved like a played round (source "personal", "Stroke Play", entered by me) → shows in my Rounds and counts toward my handicap.
- **Server:** `POST /api/rounds/import { course, tee, date, holes, strokes? | nines? }` builds the round with the existing rules (`buildPlayerRound`) and saves it with `saveMyPlayerRound`. No new SQL.
- **Handicap rules:** the same as now. A 9-hole round counts once it's paired with another 9, and a tee needs a rating. **Change:** a Totals round (no hole scores) counts for handicap too. Today's rules say "Not every hole was scored". Hole-by-hole rounds stay exactly as now.
- **Trip match predictor:** hole-by-hole imports feed the predictor like played rounds (the birdie / par / bogey profile by par 3 / 4 / 5, and the good / bad day swing for full 18-hole cards). Totals imports don't feed either, because there are no holes. They still change the handicap index the predictor starts from (tripCardOddsServer → modernStats).
- **Done:** both pills show on my Rounds tab. Import saves, the round shows up right away and the handicap updates. Tests cover Totals counting and a bad total (under 18 / over 200).

## Wolf: Last Holes — Keep Order / Who's Losing (owner 2026-11-30) — APPROVED + BUILT 2026-11-30

**Side:** App (shared rules)

Wolf setup and Change/Edit Game: **Last Holes** = Keep Order (default) | Who's Losing. Who's Losing: on the holes after the last full rotation (5 players / 18: 16–18; 4 players / 18: 17–18; 9 holes: the last 1–4), the Wolf is the player lowest in Wolf points so far (= down the most money); ties go to the first in the playing order; worked out fresh each hole. The scoring sheet names that Wolf. Config `wolfLast: "losing"` (lib/platform/roundGames.ts `wolvesFor`, `wolfLeftoverFrom`). The website's Play page still shows the plain rotation for the Wolf name.

## Team games: back to each game's own money (owner 2026-11-30) — BUILT 2026-11-30

**Side:** App

No more No money / Nassau / Total team money. Team games keep team names + the team picker, and use the game's own money again: Vegas / Sixes $ per point, Best Ball $ per stroke, Match $ per match, Nassau Front / Back / Overall + Automatic Presses. Team formats (Scramble, Shamble, Alternate Shot, Chapman) have no money box, as before. Same in mid-round Change game. Rounds already started with team money still score it.

## Play leaderboard: live recap (owner 2026-11-30) — BUILT 2026-11-30

**Side:** App

Under the Play leaderboard: the after-round recap's swipe pages, live from my holes so far — GAME (holes won, P&L, best hole) · SCORING (eagles…doubles) · STATS (FIR / GIR / putts, when I keep stats) · TO PAR BY HOLE · BY PAR · HIGHLIGHTS. Hidden until my first hole is in. Under the leaderboard the tee and holes line is gone (game name only).

## Profile: Invite pill → Play round / Golf trip (owner 2026-11-30) — BUILT 2026-11-30 (needs deploy; phone check outstanding)

**Side:** App + Server

Someone's profile: Friends | Invite | Compare on one line; the friend pill no longer says "· Trip". Invite → menu:
- **Play round:** my open round → they're invited into it (existing round invite; scorekeeper only). No open round → Play setup with them already in Who's playing (kept when Golf Settings presets load).
- **Golf trip** (only when I organize an upcoming trip): pick the trip (skipped when one) → `POST /api/golf-trips/[tripId]/members/profile { profileId }` → same pending member row as an email invite (their account email stays on the server) + the "You're invited to {Trip}" notification straight to them → Accept / Decline.
- Tourney / League: not now (owner).

## Profile: Log out button (owner 2026-11-30) — BUILT 2026-11-30

**Side:** App

Bottom of my Profile (every tab, and on the error screen): **Log out** → "Log out?" Cancel / Log out → same steps as Settings (push off, Live Activity tokens forgotten, sign out) → back to the login / sign-up screen.

## Fix: profile photo "couldn't reach Balata" (owner report 2026-11-30) — BUILT 2026-11-30

**Side:** App

Big phone photos (over 4.5 MB) were blocked by Vercel before reaching the server, so the app showed "Couldn't reach Balata". The app now shrinks the photo to 800px JPEG before upload (onboarding + Edit profile, `mobile/src/lib/shrinkPhoto.ts`, new `expo-image-manipulator`), and a 413 says "That photo is too big." Needs a new TestFlight build for the phone app; works in Expo Go now.

## Stats trend graph + game P&L (owner 2026-11-30) — APPROVED 2026-11-30 — BUILT 2026-11-30 (SQL `supabase/round_game_money.sql` not yet run; needs deploy; phone check outstanding)

**Side:** App + Server + SQL.

- [x] Profile → Stats → TRENDS card: Last 5 / 10 / 20 / All; one stat at a time as a line (Score to par, Fairways %, GIR %, Putts, Scrambling %, Par 3s / 4s / 5s, P&L); tap a dot for the round (`lib/profile/roundTrend.ts` + tests).
- [x] Game P&L: when a Play round ends (scorekeeper submit, last card, Finish round) the server saves each player's final $ (game + side games + earlier games) in `round_game_money` (`roundMoneyByPlayer` + tests). Only the owner gets theirs (`/api/app/profile` gameMoney); the card shows the range's P&L total and a running-total line.
- Not in this: Golf Trip / League game money; rounds before this.

## Live Activity ends on a deleted trip / round (owner 2026-11-30) — APPROVED 2026-11-30 — BUILT 2026-11-30 (needs deploy; TestFlight check outstanding)

**Side:** Server (no SQL).

- [x] Deleting a trip: its Live Activities are read first and sent "end" right after the delete (the delete removes their addresses).
- [x] The 5-minute timer also checks trips with a Live Activity still up (not only golf today), so a deleted round or a round nobody submitted (once it's past) ends instead of hanging on.
- Submitting still ends it as before (over / final, gone 60 min later).

## Team games: names, team money, team leaderboard (owner 2026-11-30) — APPROVED 2026-11-30 — BUILT 2026-11-30 (phone check outstanding)

**Side:** App + shared logic (no SQL: saved in the round setup). Covers every 2-team game: Match Play, Nassau, Best Ball, Vegas, Scramble, Shamble, Alternate Shot, Chapman.

- [x] Leaderboard: team formats (can't count for handicap) show only teams; the others get an Individual | Team switch (Team first).
- [x] Setup (`TeamSettings`): Team 1 / Team 2 names above the team selector (blank = "Cam & Jake"), the original team selector look, then team money: No money / Nassau (front, back, overall $) / Total (18 or 9 holes $).
- [x] Money (`GameConfig.teamBet`): each 9 / the 18 to the team that won more holes (Match, Nassau), lower team score (Best Ball + team formats) or more Vegas points; ties push; per player, uneven teams split what the losers pay. Replaces the old stake / Nassau boxes in the app (the website's setup keeps its old boxes until it gets team money).
- [x] Mid-round: Change game on a team game opens straight to the teams, names and money; "Start the new game when?" still applies.
- Not in this: more than 2 teams; automatic presses with team money.

## Change game mid-round: stakes + start when (owner 2026-11-30) — APPROVED 2026-11-30 — BUILT 2026-11-30 (phone check outstanding)

**Side:** App + shared logic (no SQL: saved in the round setup). Minimal wording.

- [x] Round settings → Change game → pick a game → money box ($ per skin / point / stroke / match; Nassau front / back / overall), starting with the current game's money → Save game.
- [x] After hole 1, Save game asks "Start the new game when?" → **Hole N** (the old game keeps the holes before, `setup.gameSegments`) or **From the start** (replaces it for the whole round).
- [x] The board adds earlier games' $ into the leaderboard $ and per-hole $. Standings show the current game from its start hole.
- Rounds that started on hole 10: always from the start of the round.

## Tees per player (owner 2026-11-30) — APPROVED 2026-11-30 — BUILT 2026-11-30 (phone check outstanding)

**Side:** App + shared logic (no SQL: tees ride in the round setup). Minimal wording.

- [x] No top Tees picker (a built scorecard still asks for its rating / slope). Every row in Who's playing, the creator's too, has a tee chip ("Blue ▾"); everyone starts on the creator's tee.
- [x] Tap a chip: the course's tees, name, yards, rating / slope spaced apart (no dots). Pick one.
- [x] Each player's saved round uses their own tee (rating / slope for handicap). Net games give strokes from each player's own tee.
- Not in this: changing tees after the round starts; players added mid-round play the creator's tee.

## My stats: each player can turn stats off (owner 2026-11-30) — APPROVED 2026-11-30 — BUILT 2026-11-30 (phone check outstanding)

**Side:** App. Minimal wording.

- [x] Changed (owner 2026-11-30): **no Stats section in Play setup.** Every Play round allows stats; each player decides with My stats (on by default, all stats).
- [ ] Each player's scoring sheet has a small **My stats** switch. Off = their sheet asks for strokes only, and their saved round is strokes only. Only their card changes. Kept on that phone per round.
- [x] Also on a round kept only on this phone.

**Done when:** a player with My stats off can submit strokes only; type check + tests pass.

## Website dashboard Developer section (owner request 2026-11-30) — BUILT 2026-11-30 (uncommitted)

**Side:** Website

Left menu gets a "Developer" item (its own group above Back to website), shown only to logins on the app's developer list (Vercel `APP_DEVELOPER_EMAILS`: Cade + Cam), checked on the server once per page (app/dashboard/layout.tsx). `/dashboard/developer` lists dev tools: Admin dashboard (/admin, admin accounts only), Simulator (localhost:3001/dev, computer only), the app's Building blocks. Anyone else gets a plain 404. Local `?sample=1` previews it.

## Play home: Invites + On The Range side by side, and the Feed (owner request 2026-11-30) — APPROVED 2026-11-30 — BUILT 2026-11-30 (uncommitted; SQL `supabase/app_feed_posts.sql` not yet run; phone check outstanding)

**Built:** `supabase/app_feed_posts.sql` + database test; `lib/feed/feedPosts.ts` (checks, "2 days ago") + tests; `lib/feed/feedPostsServer.ts`; `GET /api/app/feed`; `/api/admin/feed`; website `/admin/feed` (form, list, Edit / Remove, phone preview) + Admin tools link; app `components/play/Feed.tsx`, `app/invites.tsx`, Play home pair of boxes (`useRoundInviteCount` keeps the tab badge); Building blocks "Feed post (Play home)".

**Side:** App + Website (/admin) + Server (one new SQL file). Minimal wording.

**Already done (small UI fix):** the big Play circle sits in the middle of its box (Stats pill floats top-right).

**App: Play home, under the Play box**
- [ ] Two half-width boxes side by side (no outline, like the match boxes): **Invites** (left) and **On The Range** (right). Same height.
- [ ] Invites box: "Invites" + how many are waiting ("2 waiting" / "None yet"). The Play tab's red badge stays. Tap → **Invites page**.
- [ ] Invites page (new): today's invite cards (Join / Decline) + the Join a Round code box (both moved off Play home).
- [ ] On The Range box: "On The Range" + "Explore ›". Tap → the Range page (no change).
- [ ] **Feed** under them: the "Feed" title sits on the page (no box around the section); **each post is its own box** (no outline).
- [ ] A post: optional picture on top, title, text, optional button, and when it was posted ("2 days ago"). Newest first.
- [ ] No posts yet → one quiet line: "Nothing in the feed yet."
- [ ] Building blocks: the feed post box with conditionals (picture on/off, button on/off, long/short text).

**Website: /admin → Feed posts** (platform admins only, next to Announcements)
- [ ] Write a post: title (up to 80), text (up to 500), optional picture (https link, like Announcements), optional button (label + an app page like `/golf-trips` or an https link).
- [ ] Publish right away. List of posts with Edit and Remove (removed posts disappear from the app).

**Server**
- [ ] New `supabase/app_feed_posts.sql`: one table `app_feed_posts` (title, body, image_url, button, published_at, removed_at, created_by). Service role only. Safe to run more than once.
- [ ] `GET /api/app/feed` (signed-in app users: the newest 30 posts) and `/api/admin/feed` (admins: create / edit / remove). Same checks as Announcements (`lib/announcements`).
- [ ] Tests for the checks (bad link, too long, button needs a target) + a database test.

**Not in this:** likes or comments on posts, posts only some users see, push notifications for posts, uploading pictures from the computer (paste a link for now).

**Done when:** a post written on /admin shows on Play home in the app; Invites and On The Range sit side by side; the Invites page joins and declines; type checks + tests pass.

## Website Golf trips / Tournaments / Leagues pages like Stats (owner request 2026-11-30) — BUILT 2026-11-30 (uncommitted)

**Side:** Website

No maroon intro box. Top = page title + rundown tiles (Trips: Upcoming / Played / Organizing; Tournaments: Upcoming / Played / Captain; Leagues: Live / Upcoming / Past), then the Stats-style big tab selector with counts (Trips + Tournaments: Upcoming | Past; Leagues: Live | Upcoming | Past; `?tab=`, opens on the first tab with something in it), then cards. Tournaments show as cards with the team colour dot. Code: components/website/WebsiteEventLists.tsx.

## Scoring: scorekeeper or everyone (owner 2026-11-30) — APPROVED 2026-11-30 (+ Finish round) — BUILT 2026-11-30 (SQL `supabase/shared_round_own_scores.sql` not yet run; server needs deploy; phone check outstanding)

**Built:** SQL (own strokes in Everyone rounds, `submitted_at`, `submit_shared_round_card`, locked submitted cards, submitted players free for a new round) + 3 database tests; `lib/platform/sharedRoundSave.ts` (host save skips submitted players); `/api/rounds/personal` Everyone branch; `finish` action; setup toggle; round screen own sheet / Waiting on / Finish round. Finish round only saves complete cards.

**Side:** App + Server (one SQL file). Minimal wording.

- [ ] Play setup → Who's playing: toggle **Scorekeeper** / **Everyone**. Default Scorekeeper (today's behavior).
- [ ] **Scorekeeper:** the host enters every score (no change).
- [ ] **Everyone:** each player enters only their own score on their phone; the host enters their own and guests' (owner 2026-11-30: never other players' cards).
- [ ] Game picks mid-round (Wolf partner, etc.): **always the host**, in both modes.
- [ ] Submit (Everyone mode): **each player can submit their own card** once their holes are in; it saves to their profile right away (their stats too).
- [ ] **The host's submit** saves the host's card and the game results. It **never saves anyone else's card** (they may still be entering scores).
- [ ] The round stays open until **every player has submitted**. Late scores still count in the game, and the game results are final when the last player submits.
- [ ] Scorekeeper mode: only the host submits (same as now).
- [ ] Row note under the host: "Scorekeeper" or "Host".
- [ ] Server: new `supabase/shared_round_own_scores.sql`: a joined player may enter their own strokes when the round is set to Everyone, and each player's submit is recorded so the host's submit skips them. Database tests.
- [ ] Also done (2026-11-30): Who's playing shows my name instead of "You".

**Not in this:** attesting.

**Done when:** in Everyone mode a friend scores themselves on their phone and the host sees it; Scorekeeper mode unchanged; tests pass.

## Who's playing: one box (owner 2026-11-30) — APPROVED 2026-11-30

**Side:** App. Minimal wording (owner: nothing wordy, no run-ons).

- [ ] Play setup and Round settings → Add players: one box, "Add a player", replaces the invite search and the guest box.
- [ ] Typing shows matching app accounts (Invite), then a last row: Add "Name" as guest.
- [ ] Row notes shortened: "Invited", "Guest".
- Not in this: friends / recent players quick picks.

**Done when:** one box adds both app users and guests; type check + tests pass.

## One open round at a time (owner request 2026-11-29) — APPROVED 2026-11-30 — BUILT 2026-11-30 (SQL `supabase/shared_round_one_live.sql` not yet run; phone check outstanding)

**Built:** one trigger on `shared_round_players` (covers start, invite accept, join by code) + 3 database tests (`lib/platform/sharedRoundOneLiveDatabase.test.ts`); Play setup "Round in progress" screen (`mobile/src/app/rounds/new.tsx`); "My round ›" on invite / code join refusals.

**Side:** App + Server (one new SQL file; the website's Play start uses the same server, so it gets the rule too).

**Why:** testing left several live rounds open at once, and deleting one left the others. A player should only ever have one open Play round.

**The rule:** you can be in **one live Play round at a time**, whether you started it or joined it. To start or join another, you first **finish it** (Submit & Save), **delete it** (the scorekeeper: Cancel round → Delete round), or **leave it** (a friend in someone else's round: Leave round). Golf Trips, Leagues and Tourneys are not part of this.

**App: Play → start a round**
- [ ] If you already have a live round, the setup screen is replaced by a **"Round in progress"** screen: the course and the day it started, plus:
  - **Go to my round** (opens it);
  - **Delete it and start new** (if you're the scorekeeper; same "can't be undone" check as Delete round), or **Leave it and start new** (if it's someone else's round).
- [ ] This replaces today's small "You have a round with friends in progress. Rejoin ›" banner, which still let you start a second round.
- [ ] Rounds kept only on this phone keep their current "Unfinished round" screen (it already makes you pick up or delete first).

**App: joining**
- [ ] Accepting an invite or entering a round code while you're already in a live round shows: "You're already in a round. Finish, delete or leave it first." with a **Go to my round** button.

**Server (safety net, so two phones or the website can't get around it)**
- [ ] New `supabase/shared_round_one_live.sql`: starting a round, accepting an invite and joining by code each refuse with that message when the player is already in a live round. Safe to run more than once.
- [ ] A database test for each of the three.

**Rounds already open (your test rounds):** after this, the "Round in progress" screen shows your newest open round. Delete it and the next one shows, until none are left. No cleanup SQL needed.

**Not in this:** ending old rounds automatically after a few days; Golf Trip / League / Tourney rounds.

**Done when:** with a round open, Play won't start or join a second one (app and server); deleting or leaving lets you start a new one; app type check + tests and the new database tests pass.
## Website Overview + Stats redo (owner request 2026-11-30) — BUILT 2026-11-30 (uncommitted)

**Side:** Website

Overview: centered "Welcome back, <name>" (no other intro text), then a Stats snapshot (the big-picture tiles from Stats + "See all stats"), then the latest 5 rounds (tap for the scorecard, "See all N rounds" → History). The old "Connected" cards are gone. Stats: header with the golfer's photo (gold-ring avatar) and name, then a large tab selector (Overview, Scoring, Off the tee, Approach, Putting, Trends, Courses, Round types, Records), the picked tab underlined (`?tab=`, kept with the range filter); one section shows at a time.

## Website dashboard menu regroup + profile drop-down (owner request 2026-11-30) — BUILT 2026-11-30 (uncommitted)

**Side:** Website

Left menu: Overview | Stats, History | Golf trips, Tournaments, Leagues | Back to website (pinned to the bottom). "Get the app" stays only in the top bar. Tuck control (revised 2026-11-30): an icon only (no words) at the very bottom that keeps the menu open or tucks it; when tucked (icons only), hovering the menu, or tabbing into it with the keyboard, slides it open over the page without moving the page. Top right: no Sign out button; the profile name opens a drop-down with Account settings and Sign out. Signing out goes to the website home (`/`). New read-only pages: `/dashboard/leagues` (the app's own Leagues list, list_my_leagues) and `/dashboard/account` (name, username, email; changes happen in the app). Also fixed: the menu now fills the full height on short pages.

## Website trip dashboard: open your app trips on the website (owner request 2026-11-29) — APPROVED 2026-11-29 — Step 1 BUILT 2026-11-29 (uncommitted); real signed-in trip not yet checked by owner

**Side:** Website (+ Server reads that already exist; no new database tables)

**What it does.** On the website, sign in → Dashboard → **Golf trips** already lists your trips, but the cards can't be clicked. Make each card open that trip at **`/dashboard/trips/<trip id>`**: a big-screen dashboard view of the same trip you have in the app, styled like the **Balata Live desktop event page** (`/tap-in/<code>` on a wide screen: dark maroon top bar with trip name + place + dates, Board area, Stats panel on the right). Later rounds add everything else from the app trip, one piece at a time.

**Owner decision to record.** `docs/architecture/app-first.md` says trips are "app only; the website never rebuilds it". The owner now wants every part of the app trip on the website as a dashboard. Once approved, that doc line gets updated: the website shows trips as a desktop dashboard; logic still comes from the shared `lib/` + server code (same results as the app).

**Step 1 (this round) — read only:**
1. Trip cards on `/dashboard/trips` become links to `/dashboard/trips/<id>` (only trips you are on).
2. New page `/dashboard/trips/[tripId]` inside the dashboard shell (left menu stays, "Golf trips" highlighted, Back to trips link).
3. Top bar like Balata Live: trip name, destination, dates, player count, your role (Organizer / Player).
4. Tabs matching the app's trip tabs: **Home · Golf · Venue · Itinerary**. Step 1 fills **Home** (members list with gold-ring avatars, golf schedule summary) and **Golf** (the trip leaderboard board, same data as Balata Live). Venue + Itinerary show "Coming next — use the app for now".
5. Data comes from the existing server loader `getGolfTripForProfile` (same one the app's trip uses), so it's the same trip, same people, same scores.
6. States: signed out → login then back here; not on this trip / trip deleted → "Trip not found" + back link; account unfinished → existing "finish in the app"; load error → "We couldn't load this trip"; local `?sample=1` shows a made-up trip.

**Tabs changed (owner 2026-11-30):** the website trip uses its own tabs, not the app's: **Golf Schedule · Competition · Players**, plus **Organizer** shown only to the trip's organizers. Golf Schedule = the rounds list; Competition = the leaderboard board + Stats insights (was Golf); Players = who's going + invited count; Organizer = "coming next, use Trip Settings in the app" for now. Opens on Golf Schedule. The app's own tabs don't change.

**Later rounds (each its own spec):** Golf Schedule, Comp Info, Highlights, Draft, Flights, Itinerary, Venue, Feed, Settings — then organizer editing ("easier to manage") using the same server routes the app uses.

**Done looks like:** signed in on desktop, Golf trips → click a trip → its dashboard opens with Home + Golf showing real data; every state above works; `npm run build` / type check pass and `scripts/check-app-first.mjs` passes (`/dashboard` is an allowed folder); checked in the browser at desktop and phone width (16px gutter, no sideways scroll).

## After-round recap: Golf Trip + League standings (owner request 2026-11-29) — APPROVED 2026-11-29 — BUILT 2026-11-29, phone check outstanding

**Built:** `lib/platform/recapStandings.ts` (+ tests); the STANDINGS page in `mobile/src/components/RoundRecap.tsx`; wired into the trip page and league page; Building blocks has a trip and a league sample.

**Added (owner 2026-11-29): GAME page, all modes with a group game** (Play's round game, the league group game, every trip game I'm in that round; Tourney has none). Shows the game's name and where it left you ("4 skins", "+6"), **Holes won** (holes that made you money; without money, holes where you had the outright low score, net when the game is net), **P&L** and **Best hole** (the hole that paid you most), the last two only when the game had money. Shared code: `gameRecap` / `playGameRecap` / `leagueGameRecap` / `tripGameRecaps` in `lib/platform/roundRecap.ts`. Slider order: Chance to win → Game → Scoring → Stats → To par → By par → Highlights.

**Changed (owner 2026-11-29): Standings page removed** (the recap stays about this round / match; `recapStandings.ts` deleted). **Chance to win moved into the slider** as its first page (Golf Trip match play with Predict on), instead of a section under the slider.

**Side:** App (uses the trip / league data the app already loads; no server or SQL changes). Separate from the day recap (an hour after the last group, planned later).

**What it is.** Trip and League recaps stay exactly like the approved Play / Tourney recap (score, to par, match result, scorecard, stats slider, share). They get **one extra slider page, first in the row: STANDINGS**, showing where the round left you. Play and Tourney don't change.

**Golf Trip: Standings page** (each line only when the trip has it)
- [ ] **Your place** on the trip's individual leaderboard: e.g. "T3 of 12 · +4" (same ranking as the Golf tab).
- [ ] **Team score:** e.g. "Maroon 7½ · White 4½ · 10 to win" (same numbers as the Big Board), plus what your match added: "Your match: +1 Maroon" (or +½).
- [ ] **Skins** won today (when the organizer has skins on that round): e.g. "2 skins (4, 12)".

**League: Standings page**
- [ ] **Your place** on the league leaderboard (the league's Gross / Net setting): e.g. "2nd of 16 · −1".
- [ ] **Skins** (when league skins are on): e.g. "1 skin (hole 7)", or "No skins".
- [ ] **Pairs** (when pairs are on): your pair's place, e.g. "You & Sam: 1st of 8".
- [ ] **Group game** result for games that aren't match play (match play already shows next to the score): e.g. "Stableford: 1st (38 pts)".

**"So far"**: other groups may still be playing, so if anyone hasn't finished the page says **"So far · 3 groups still on the course"**, and the places can still change. Final results are for the day recap.

**Not in this:** the day recap; updating the page live while it's open; Predict / wager money.

**Done when:** a trip recap and a league recap each open with a Standings page on a real phone in Expo Go; every line matches what the trip's Golf tab / the league page shows; Play and Tourney recaps are unchanged; Building blocks gets a trip and a league sample with standings; app type check + tests pass.

## After-round recap (owner request 2026-11-29) — APPROVED 2026-11-29 — BUILT 2026-11-29, phone check outstanding

**Side:** App (no new server route after all: the app already gets every saved round's holes from `/api/app/profile`, and the match data from the round / league / trip it already loads; no new tables, no SQL to run).

**Built:** shared rules `lib/platform/roundRecap.ts` (+ tests): summary and stats, match result ("Won 3&2"), Play / League / trip match helpers, trip win curve. App: `mobile/src/components/RoundRecap.tsx` (the screen, `RoundRecapFor`, and the Play tab catch-up), `mobile/src/lib/roundRecap.ts` (seen list, ids). Hooked into the Play round screen, the phone-only round, the league page, the trip page (`TripScoringSheet` → `onSubmitted`) and Tourney scoring. Building blocks has a stroke-play sample and a trip match sample.

**What it is.** A full-screen recap that opens as soon as a round is finished, for all four ways of playing: **Play, Golf Trip, League, Tourney**. It replaces the current "yesterday" recap (In-app round recap, 2026-11-27), which gets removed. The **day recap** (trip + league, an hour after the last group finishes) is a separate piece, planned later once the owner says what it shows.

**When it opens and for whom**
- The person who submits sees it **straight after a successful submit**.
- In Play and Leagues (one scorekeeper submits the whole group's card), everyone else in the group sees it **right away if they're on the round screen**, or else **the next time they open the app**.
- Golf Trip and Tourney: each player submits their own card, so each player sees their own recap after submitting.
- It shows **once per round per account on this phone**. Rounds older than 3 days, and imported or past-history rounds, never pop up.
- Buttons: **View your rounds** (Profile → Rounds) and **Continue** (closes it).

**What's on it (top to bottom)**
- [ ] **Header:** course name, date, and where it was played (e.g. "Golf Trip · Round 2", "League", "Tourney", "Play").
- [ ] **Total score**, big. **To par** smaller, underneath and to the right (e.g. +6, E, −2).
- [ ] **Match result** (only if any kind of match play: a Play Match Play / Nassau game, a trip match, a league group match game), underneath and to the **left**, opposite the to-par: **green** for a win (e.g. "Won 3&2"), **red** for a loss ("Lost 2 down"), plain cream for "Halved".
- [ ] **Scorecard:** front 9 and back 9 (or the nine played), Hole / Par / Score rows, with **circles** for birdie, double circle for eagle or better, **boxes** for bogey, double box for double bogey or worse. Reuses the same marks already used on the Play leaderboard card.
- [ ] **Stats slider** (owner 2026-11-29, replaces the stacked stats): swipe between pages with dots under them: (1) Scoring: eagles / birdies / pars / bogeys / doubles counts; (2) Stats: FIR / GIR / Putts, only for rounds that recorded stats; (3) To par by hole: a line of the running score to par after each hole (over par above the E line), holes 1 and 18 marked; (4) By par: par 3 / 4 / 5 averages; (5) Highlights: up to 3 from a pool of ~25 rules in `lib/platform/roundRecap.ts` `highlightCandidates` (aces, eagles, birdies, under / even par, broke 70–110, birdie runs, bogey-free round or nine, par streaks, bounce-backs, first / last hole, strong finish, comebacks, better nine, pars, par 3s / par 5s, and with stats: no three-putts, one-putts, low putts, holed out, fairways, greens, scrambling, no penalties; and for any match (trip match, league / Play match game, owner 2026-11-29): won the match / won handily (4&3 or bigger) / won a tight one (1 up), halved, took it to the last hole, won N straight holes, never trailed, came back from N down, won N holes, closed it out with a birdie). The most impressive always shows; the other two are a weighted pick seeded by the round id, so the same round always shows the same three and rounds vary (page hidden when there are none). "Vs your average" waits for round history on the recap.
- [ ] *(earlier version)* **Stats under the scorecard:**
  - always: eagles / birdies / pars / bogeys / doubles+ counts, plus front 9 and back 9 totals;
  - if the round recorded stats (Play with stats on, Golf Trips): putts (total and per hole), fairways hit (par 3s not counted), greens in regulation, penalties.
- Achievements: tried as placeholders, then taken out (owner 2026-11-29). They come back when the real achievements and icons exist.
- [ ] **Chance to win graph:** **Golf Trip only**, only when the trip's **Predict** switch is on and the player was in a match. The same hole-by-hole graph as the trip's match screen (same model as Predict), with the final percentages.

**How it gets its data**
- The saved round from Profile → Rounds (scores, pars, stats, already saved for all four kinds), plus the match result and, for trips with Predict on, the win curve, worked out with the shared code (`roundRecap`, `roundGames`, `matchCenter`), never inside the screen.
- "Already seen" is kept on the phone, per account, the same way the old recap did it.

- [ ] **Share round** (owner 2026-11-29): a button that takes a picture of the recap (with the Balata logo) and opens the phone's share menu, so it can go by text or to Instagram / Snapchat etc., with a one-line caption ("Your buddy just shot 78 at Eagle Pointe Golf Club."). Uses `react-native-view-shot` + `expo-sharing` (both work in Expo Go).

**Not in this (my calls):** the day recap; a push notification for it; recaps for rounds finished on another phone syncing as "seen".

**Done when:** each of the four kinds shows the recap after submit on a real phone in Expo Go; group members in Play/League get it too; match result colors and the trip win graph show only when they should; the old "yesterday" recap is gone; the dev Building blocks "Open round recap" button shows a sample of the new screen (stroke-play sample and match-play sample); `npm test` and `npx tsc --noEmit` pass in `mobile/` and the website tests pass.
## Building blocks for developer accounts — 2026-11-29 (approved, built, uncommitted; Vercel setting + deploy + app build pending)

**Side:** App + Server

Who: the owner and Cam (@Cam, camlatto@hotmail.com) need Building blocks (Profile → Building blocks: the gallery, simulators, Box depth and sample slide-up) in TestFlight and store builds, not only in the local dev build.

- Server: a list of developer login emails in one Vercel setting, `APP_DEVELOPER_EMAILS` (comma-separated, so the emails stay out of the code). `/api/app/profile` adds `developer: true` when the signed-in login's email is on that list, and `false` for everyone else. No database change.
- App: the Profile "Building blocks" link and the `dev/*` screens show when `__DEV__` **or** `developer` is true. Everyone else sees nothing new.
- Safe: Building blocks only uses made-up sample data on the phone. It never changes real trips, rounds or accounts.
- Done = a unit test that the list matching works (case and spaces ignored, empty list means no one); the profile reply carries the flag; the app typechecks; with the Vercel setting added and the server deployed, Cam sees Building blocks on his phone after the next app build.

## Lifted boxes + corner glow (Kalshi-style depth) — 2026-11-29

**Side:** App

**What and who:** Make the app's flat boxes look slightly lifted, like Kalshi's cards, for every player. On Golf, the leading side's box gets a glow coming from its top corner, with the top edge lit in the leader's color. Visual only: no data, server or database changes.

**Colors (owner, 2026-11-29):** no white backgrounds. The page is our deep maroon (`maroon-900` family). The boxes ("middle areas") are a **lighter maroon** that sits on top of it, so the depth comes from light vs dark, not white vs grey.

**The look (5 layers, taken from the Kalshi screenshot, adapted for dark maroon):**
1. **Lift (shadow):** shadows still work on a dark page as long as they're darker than the page. Two stacked near-black shadows: one tight under the box (about 2px down, small blur) and one wide and soft (about 10px down, big blur, low opacity). This replaces the single flat `sectionShadow`.
2. **Top light:** a thin warm gold-white line along the top edge of each box, fading down the sides, so it looks lit from above. On dark boxes this is the biggest "3D" cue.
3. **Surface shine:** each box goes lighter maroon at the top and darker maroon at the bottom (gradient), so it looks rounded instead of flat.
4. **Soft outer glow:** a very faint warm glow around the box's top half, which separates it from the dark page.
5. **Lead corner glow (leader only):** a 1.5px edge in the leader's team color, strongest at the top corner and fading to nothing along the top and down the side, plus the existing soft color wash (`glowOf`) inside that corner. Bottom and far edges get no colored line. No leader yet (before tee-off, or tied) = no glow.

**Decisions (defaults the owner can change):** the lead glow uses the team's color from `teamPaint.ts` (fallback gold / rose, same as today); boxes that aren't leading get layers 1–4 only, with no colored edge; start with the Golf tab only.

**Owner revision (2026-11-29, after first phone look):** page maroon a little lighter (`lift.page` #3a0b11, sample only until Step 2/3) and boxes kept close to it. All outlines Kalshi-thin. Plain boxes = thin gold outline all the way round. Leading match box = no gold line; team-color outline on the leader's corner only (1.5pt, solid at the corner then fading out near the bottom of the side and ~85% along the top, like Kalshi; revised same day), with a stronger glow coming out of that top corner (not down the side). No leader = no outline at all, depth from shadow + shine + a faint top hairline.

**Sample uses the real match card (2026-11-29):** `/dev/depth` now shows the Golf tab's real `MatchCard` (exported from `TripGolf.tsx`, new optional `lifted` prop, default off so the Golf tab is unchanged) in every state: pre round (tee time / no tee time), during (left leads, right leads, all square, started with no holes), post round (left won, right won, halved), with Predict / Player Stats / team color switches.

**Two box standards (owner, 2026-11-29):** (1) **Outlined box** = the team standings look: lifted + thin gold outline (+ the leader's corner glow where there's a leader). `GoldBox` is now this box, so the Big Board, draft cards, golf schedule, join code and dark `Card`s all use it. (2) **No-outline box** = the match card look: lifted, no outline (`LiftedBox outline="none"`). Every box in the app should be one of these two. **Big Board lead glow (2026-11-29):** the real trip Home Big Board now lights the leading team's top corner in its team color (trip settings' team colors via `teamPaint`, passed into `TripHome` as `setup`); no glow before scores, when level, or on individual-only trips. **Play + Profile maroon (2026-11-29, owner):** Play home and Profile (mine + someone's) pages are maroon (no light grey-cream); every full-width section there is the NO-outline lifted box (match card look, `GoldBox outline="none"`, owner 2026-11-29); the top board / profile head use `flushTop` (square top corners, no top line, the strip under the clock is the lit top color and Play's header is see-through (`AppHeader onBox`), so the top is one lighter maroon with no darker strip). Then (owner: "glow white from the top of the screen", no line): no separate strip at all; the top board / profile head run up behind the clock (paddingTop = safe-area top) with a soft white glow from the screen's top edge (`lift.screenGlow`). **Play home fix (owner 2026-11-29):** back to a fixed strip under the clock (page doesn't slide under it), the strip = the top board's flat top color and that board has NO white glow (`GoldBox flushTop topGlow={false}`), so no line; the top part sits 10pt higher than the safe area. Profile (mine + someone's) now the same (owner 2026-11-29). Profile's white cards (Tee to green, Most played, Compare) are now lifted maroon boxes with light text; Play's join code sits flat inside the Invites box (`JoinCodeCard flat`).

**App-wide rollout (2026-11-29, owner "input the depth to the boxes app wide"):** every content box on the maroon pages now uses `GoldBox` (outlined lifted box): trip Flights, Games, Itinerary, Home drafts, Round robin, Draft room (team on the clock = gold corner glow instead of a brighter border), Match selection (the match whose turn it is = gold corner glow), Settings and setup sections, Stats, Predict, Feed posts, imported-trip result, trip import, join round, round invites, Play menu profile card, league settings groups, Balata Live list, Live invite card. `GoldBox` now takes normal view props and puts margins/size on the box and padding/layout inside. Not changed: buttons, inputs, pills, round icons, photos, the cream scoring sheet, and white cards on cream pages (owner to decide).

**How:** One shared box in `mobile/src/components/` (e.g. `LiftedBox`) that takes an optional `glow` (color + which corner: left/right). Built with `expo-linear-gradient` (already installed). Tokens (shadow layers, top-light colors) go in `mobile/src/lib/theme.ts`. Box sizes don't change (fixed-layout rule).

**Steps (one at a time, owner checks each on the phone):**
1. (BUILT 2026-11-29) Build `LiftedBox` plus a sample screen in the app `/dev` area showing: plain box, a box with a tall list inside, left-leading match card, right-leading match card, no-leader match card.
2. Owner said go 2026-11-29: Golf tab match cards now lifted (MatchCard `lifted` defaults on). Golf boards done 2026-11-29: Team standings box (leading team's corner outline + glow, level = no outline), Tee Sheet and empty-state boxes (thin gold outline). App-wide page maroon lightened to #3a0b11 (`darkBackground` / `maroon900` / `maroon950`), owner 2026-11-29.
3. Owner 2026-11-29: this is the universal box style for the whole app. Big Board (trip Home, `BigBoard` exported from TripHome.tsx) and Team standings (`TeamSummary` exported from TripGolf.tsx) added to /dev/depth as they are today, to restyle there next; then roll out to Play, Profile and every other box.

**Done looks like (Step 1):** the `/dev` sample shows all 5 boxes on a deep maroon page; the lighter maroon boxes clearly look lifted (shadow + top light + shine); the leading corner's edge glows in the team color and fades along the top and side; mobile type check and tests pass; the app runs on the phone/simulator with no errors.

**Not included:** the website, Android-specific shadow tuning beyond `elevation`, animated glows.

## Profile getting-started checklist — 2026-11-28

**Side:** App

Show a checklist above the signed-in Profile Overview content: add a profile picture, import rounds or link a handicap, play a first round, and add a friend. Derive completion from existing account photo, saved non-history rounds, and accepted mutual friends; unavailable source data never completes a step. Photo, Play and friend search open their existing app paths. Individual round import and external handicap linking are unavailable and cannot be completed yet. No checklist data is stored; the checklist is also shown to existing accounts. Review: docs/profile-checklist-review.md, review_required. Phone verification outstanding.

## Trip Golf personal summary and profile — 2026-11-27

**Side:** App

Golf overview shows TOT for individual or team competition, POS for individual competition, and PTS ERN for team competition; no competition shows no standings. The signed-in player opens a trip profile from the identity row, using the authenticated account profile and saved rounds filtered to this trip. Show available scorecards, account handicap and averages, and trip round stats; missing or unavailable data stays empty. This does not include pending or removed trip cards, live group snapshots or the reference screen's ranking metrics. Review: docs/trip-personal-profile-review.md, review_required; phone verification outstanding.

## Trip menu competition and highlights — 2026-11-27

**Side:** App

Golf Schedule, Comp Info and Highlights are trip areas with Back and right-swipe return. Move the existing Competition summary from Home into Comp Info. Highlights lists the member-authorized existing trip golf momentum feed, up to its latest 50 non-withdrawn events, with loading, empty and error states. It is not a full push notification history. No new persistence or push behavior. Review: docs/trip-menu-areas-review.md, review_required; phone verification outstanding.

## Trip menu golf schedule — 2026-11-27

**Side:** App

The live trip menu opens a read-only Golf Schedule with one box per saved round: date, course, competition format when configured, tee times and saved player groupings. Display unassigned states; show confirmed match-selection results but not drafts. Uses member-authorized trip setup and accepted-member order; no new writes. Live scoring groups and assignments not present in setup are not included. Review: docs/trip-golf-schedule-review.md, review_required. Phone verification outstanding.

## In-app round recap — 2026-11-27 — REPLACED 2026-11-29 by "After-round recap"

**Side:** App

On Play, show a dismissible full-screen recap of the latest non-imported saved round played yesterday in the device local calendar. Display course, score and holes, with a link to Profile Rounds; record dismissal per account on the device. No immediate post-submit screen or push notification. This first version requires an available profile response and opening Play on the next calendar day; it does not queue missed recaps or synchronize dismissal across devices. Phone verification and review in docs/in-app-round-recap-review.md remain outstanding.

## App feedback — 2026-11-26

**Side:** App + Server

The menu Feedback pill opens a form for signed-in users. Feedback is stored privately and visible to platform admins in the app inbox. No attachments; existing accounts authorize the feature. SQL and server deployment, phone verification, and review in docs/app-feedback-review.md remain outstanding.

## Balata Live native directory — 2026-11-26

**Side:** App + Server

Use the existing public directory loader and database through an app API route. Provide search and Live, Upcoming and Past sections in Expo, retaining loading, empty and error states. Both header and Golf Trips entries stay in the app. Event-board navigation remains unfinished; release requires the server route deployed, a real-phone check, and the open compliance review in docs/balata-live-expo-review.md.

# The Maroon Website — Project Spec

## What the app does

A public website for "The Maroon Tournament" — an annual golf trip/tournament between two
friend groups, Team Maroon and Team White. It shows the history of every edition, team
rosters, live and historical leaderboards, hole-by-hole scorecards, and (this round) a
player/course statistics section. Visitors are the players themselves, their families,
and friends who want to follow the trip.

A companion Google Sheet (one per year, e.g. "2026 Maroon Masters") is where scores are
recorded during the trip. A Google Apps Script (`appscript/live-feed.gs`) reads that
sheet and feeds the live leaderboard during the event. Historical years are hand-entered
once into this repo's `lib/data/*.ts` files after the trip ends — there is no live sync
for past years.

## Tech stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4
- **Data:** Static TypeScript data files in `lib/data/` — no database. Each past
  tournament is one file (`2024-pinehurst.ts`, `2025-danzante.ts`, `2026-palm-springs.ts`)
  conforming to the `Tournament` type in `lib/data/types.ts`. The upcoming tournament
  (`2027-upcoming.ts`) is a lighter `UpcomingTournament` type until its roster is final.
- **Live data:** Google Apps Script web app (`appscript/`) reads the live year's Google
  Sheet and feeds `lib/data/live.ts` / the live leaderboard components during the trip.
- **Hosting:** static Next.js build (no server-side secrets beyond what's already in `.env`).

## Pages / flows (existing, unchanged by this task)

- `/` — home
- `/history` — list of every past edition, links to that year's leaderboard
- `/leaderboard`, `/leaderboard/[slug]` — team + individual leaderboard for a given year;
  `/leaderboard/[slug]/players/[player]` — that player's scorecard for that year, with an inline
  hole-by-hole detail panel (stats + shot video) that fills in below the scorecard when a hole is
  clicked — there is no separate hole-detail page/route
- `/teams`, `/teams/[slug]` — roster directory for a given year (Maroon / White / Rankings tabs)
- `/schedule`, `/schedule/[slug]` — match schedule for a given year

All pages are public, no auth.

## Data model (existing)

- `Tournament` (`lib/data/types.ts`): slug, venue, location, dates, roster, team points,
  `matches: RealMatch[]`, `individualLeaderboard: IndividualStanding[]`, optional
  `scorecards: PlayerScorecard[]` (per-player, per-round, per-hole detail).
- `PlayerProfile` (`lib/data/players/*.ts`): id, slug, fullName, avatarSrc, bio, history —
  one file per player, looked up via `getPlayerProfile`/`getPlayerDisplayName`/`getPlayerAvatar`.


## Architecture rules (global)

### Finalized Player History Rule

Golf Trips, Tournaments, Leagues and other events are containers for live and organizational data.

When a player's scored round becomes Final, its permanent historical performance data must eventually be stored independently against the player/user.

Deleting a Golf Trip, Tournament, League or other event must never cascade-delete finalized player round history or finalized player statistics.

Permanent historical records may keep a nullable reference to their source event, but deleting the source event must not delete the historical record.

Important context (event name, course name, date and format) should eventually be snapshotted into permanent player history, so the record stays meaningful even if the original event is later deleted or changed.

Architecture rule only: the player-history tables are not built yet.

## Previously shipped rounds

- Fixed 2026 venue label to "Mission Hills CC".
- Trimmed the Rankings tab on Teams pages (rank + player + team only, no score/Bio).
- Added the career-wide "Stats" tab (Player / Course views) to the Teams page.
- Home page: two-column quick-glance row (Highlights left, Leaderboard/Teams/Schedule
  quick cards right) — `components/home/QuickLeaderboardCard.tsx`,
  `QuickTeamsCard.tsx`, `QuickScheduleCard.tsx`.
- Mobile home & navigation redesign (bottom tab bar, More panel, Account menu shell) —
  see `docs/superpowers/specs/2026-08-04-mobile-home-nav-redesign-design.md`. The
  Sign Up/Login buttons it added were inert placeholders, wired up in the round below.
- Accounts foundation: Supabase-backed Sign Up / Login / password reset, a post-login
  fork screen (`/account/choose`), a minimal player/host `/portal` (retiring the old
  separate scorekeeper app), and a Admin-only `/portal/admin` for assigning player
  usernames — see `docs/superpowers/specs/2026-08-04-accounts-foundation-design.md`.
  Shipped in code and reviewed (`npm test`, `npx tsc --noEmit`, `npm run lint`,
  `npm run build` all clean); live verification against a real Supabase project,
  following `docs/supabase-setup.md`, is the one remaining step before this is fully
  in production use. Known non-blocking follow-up: `middleware.ts` uses the
  Next.js-16-deprecated "middleware" file convention rather than the newer "proxy"
  convention — a deliberate, open item for whoever picks it up next.

## Previously shipped rounds (continued)

- Kalshi-style layout redesign of the Wagers section — nav bar with
  back-button stack, 5 category pages (Team Futures, Player Futures, Matches,
  Fourballs, Props), a My Portfolio page, an entry loading splash, and an
  "MM Coins / Real Wagers" toggle (Real Wagers shows "Coming soon" — the real
  system is being built separately, see
  `docs/superpowers/specs/2026-08-05-wagers-phase3-real-money-design.md`).
  Visual/routing only — no changes to odds math, wallet, or wager placement
  logic. See `docs/superpowers/specs/2026-08-05-wagers-layout-redesign-design.md`.
- Live scoring, Tasks 1-4 of 7 (merged from `worktree-live-scoring-platform`):
  `/portal` now has a real player scoring panel — players enter hole-by-hole
  scores for themselves and their round partner, written through to the same
  Google Sheet that feeds the public `/leaderboard`. The Apps Script backend
  (`appscript/write-scores.gs`) was rewritten to trust one shared server
  secret (`SCOREKEEPER_SERVER_SECRET`) instead of the old player-code/
  host-password system. See
  `docs/superpowers/plans/2026-08-14-live-scoring-platform.md`.
- Two full-bleed loading screens, both using real photo backgrounds
  (`public/loading/desktop.png` / `mobile.png`, swapped at the `lg`
  breakpoint) with "The Maroon Tournament" in the site's serif wordmark style:
  `components/LoadingScreen.tsx` is the shared presentational piece (a
  `raised` prop moves the title up to make room for content below it).
  `components/home/HomeEntrySplash.tsx` wraps the homepage and shows it,
  centered, once per browser session (`sessionStorage`) for ~1.2s before
  revealing the page — for fans and signed-out visitors. `/account/choose`
  (the post-login fork screen) now uses the `raised` variant with "Portal"
  and "Website" as plain-text links stacked underneath instead of the old
  boxed buttons; the existing server-side redirect (fan-only accounts skip
  straight to `/`) is unchanged.
- Course lookup on "Submit a score" (`/portal/handicap/new`): the wizard's first
  step is now a course-lookup screen — a search box that filters the course
  library live as you type, plus a "Recently played" list of this player's own
  most-recently-played courses (deduplicated, newest first, capped at 8; empty if
  they've never submitted a round). Picking a course moves into the existing tee
  set/date/tee-time step (unchanged, just without the course dropdown), then
  holes entry, then review, same as before. New
  `components/portal/handicap/HandicapCourseLookup.tsx`; `HandicapRoundSummary`
  gained a `courseId` field so "recently played" can map back to a course in the
  library reliably. `npm test`, `npx tsc --noEmit`, `npm run lint`, and
  `npm run build` all clean.
- 3-tab course picker on that same course-lookup screen: below the search box,
  **Recently Played** (default tab, same list as above), **Nearby**, and
  **My Courses**. My Courses = courses starred via a toggle on every course row
  (search results, Recently Played, My Courses alike); favorites live in
  `localStorage` (new `components/portal/handicap/useFavoriteCourses.ts`,
  mirrors the existing unused `useFavoritePlayers` hook) — per-device, not
  account-synced. Nearby is a "coming in a later round" placeholder (no course
  location data exists to compare against yet — see Known gaps below). Search
  still overrides all 3 tabs regardless of which is active. `npm test`,
  `npx tsc --noEmit`, `npm run lint`, and `npm run build` all clean.
- GHIN-style hole scoring card on both `components/portal/handicap/HandicapHoleEntry.tsx`
  (Submit a score) and the signed-in player's own fields in
  `components/portal/ScoringPanel.tsx` (live scoring): a total-score/to-par
  strip, a horizontal scrollable score picker, a `0 1 2 3 4+` putts pill row,
  and a 4-arrow-and-checkmark compass for Fairway/GIR (center = Hit, arrows =
  which way it missed) — new shared `components/portal/ShotDirectionPicker.tsx`,
  `ScorePicker.tsx`, `PuttsPicker.tsx`, `ScoreToParHeader.tsx`,
  `HoleActionBar.tsx` (the GPS + Next Hole bar; GPS is decorative — taps show
  "coming in a later round", no location call). Miss direction is now actually
  saved: `handicap_round_holes` and `live_hole_scores` each gained nullable
  `fir_direction`/`gir_direction` columns (migration
  `supabase/hole_shot_directions.sql`, run in Supabase 2026-09-10); the
  existing `fir`/`gir` hit-or-miss values are unchanged and the handicap
  formula doesn't use any of this. `/api/portal/scoring/state` now also
  returns the round's course holes (par/yards), which live scoring didn't have
  before. `npm test`, `npx tsc --noEmit`, `npm run lint`, and `npm run build`
  all clean.
- Reworked that same scoring card per follow-up feedback: `ScorePicker` now
  shows real scorecard bubble notation (circle = birdie, double circle = 2-or-more
  under, box = bogey, double box = 2-or-more over, plain = par), sized larger,
  scored from 1 up to double par, and always keeps the selected score centered
  — tap a bubble or swipe the strip to it. `ShotDirectionPicker` gained a
  GIR-only "Penalty" button (top-right of the compass) for a missed green from
  a penalty stroke/lost ball rather than a directional miss — new
  `ShotDirection` value `"penalty"`, needs another migration (see Known gaps).
  Submit-a-score specifically (not live scoring, which still needs to jump
  between holes to confirm a partner's entries) also: dropped the 18-button
  hole selector and the player-name label — the card's top-left now shows
  "Hole N · Par P · Y yards" instead; score preselects at par per hole, and
  whatever's showing when you tap Next Hole is what's recorded (no separate
  "N of 18 entered" gate); Next Hole becomes "Review Round" on hole 18,
  replacing the old always-visible Review button; on mobile the whole screen
  becomes a fixed, non-scrolling full-screen card (`fixed inset-0`, `h-dvh`) —
  reverts to the normal in-page layout at the `lg` breakpoint. That mobile
  fixed-screen fit is a best-effort first pass and the most likely thing to
  need visual tuning once seen on a real phone. `npm test`, `npx tsc --noEmit`,
  `npm run lint`, and `npm run build` all clean.
- Second follow-up pass on the Submit-a-score card, on top of the round
  above: dropped the bordered card — the fixed full screen itself is now the
  only "box". Hole/Par/Yards and Total/To Par merged into one flush,
  edge-to-edge dark nav bar at the very top (bigger text), with a small "✕
  Edit setup" link in its corner replacing the old separate title/link.
  `ScorePicker` bubbles no longer recolor on selection — they always show
  their own par-relative shape (bigger now too); a translucent maroon box
  stays fixed in the picker's center and the strip slides scores through it.
  `ShotDirectionPicker` is bigger, moved its Penalty toggle next to the "GIR"
  label instead of into the compass grid (which also fixed uneven Left/Right
  spacing — the grid is now a fixed width so all 3 columns stay equal), and
  Fairway/GIR now sit in a 2-column layout split by a center divider, each
  compass centered in its half. `HoleActionBar`'s GPS and Next Hole buttons
  are now equal width. Live scoring is unchanged by this pass. `npm test`,
  `npx tsc --noEmit`, `npm run lint`, and `npm run build` all clean.
- Wired archived Maroon Tournament tournament rounds into the real handicap
  index, closing a gap where the types/math for it already existed
  (`ArchivedHandicapRound.teeSetup`, `archiveIndex.ts`'s
  `combinedHandicapIndexes`) but nothing populated or read the data.
  `getArchivedHandicapRounds` (`lib/data/archivedScorecards.ts`) now reads
  the `handicap_setup`/`played_on` columns `supabase/archived_handicap_tees.sql`
  added (also folded into `schema.sql`); `/portal/handicap`'s page now calls
  `combinedHandicapIndexes` so "Overall Handicap"/"Low Index" include
  archived rounds and "Maroon Tournament" shows a real number instead of a
  hardcoded "—"; `HandicapHome.tsx`'s archive rows show the assigned tee
  name/rating/slope instead of always "— / —". New Admin-only bulk action
  ("Assign tees for handicap tracking" on `/portal/admin/scorecards`,
  `components/portal/admin/ArchiveTeeAssigner.tsx` →
  `POST /api/portal/admin/scorecards/archive-tees`) sets the course/tee
  set/date-played for every player's archived row of one tournament round
  at once — the write path that table never had. `npm test`,
  `npx tsc --noEmit`, `npm run lint`, and `npm run build` all clean.
- **Course location (City, State, Zip).** `live_courses` gained optional
  `city`, `state` (two-letter code), `zip_code` columns — migration
  `supabase/course_library_location.sql`, run in production 2026-09-11.
  Course Library home page and the Review/edit tees page both show "City, ST"
  in small grey text under the course name (blank if not set), with an "Edit
  location" control (new `components/portal/admin/CourseLocationEditor.tsx`)
  that opens a City text box / State dropdown / optional Zip box, next to the
  existing "Edit course name" control (the name column was widened to fit
  both). My Handicap → Submit a score shows the same "City, ST" line
  everywhere a course name appears: the lookup/search list, the confirmed-course
  step, and the final review screen. Zip is never displayed — it's stored only
  for a future "Nearby" lookup (see Known gaps). New shared
  `lib/data/usStates.ts` (dropdown options) and `lib/data/courseLocation.ts`
  (`formatCourseLocation`, pure, tested). `npm test`, `npx tsc --noEmit`,
  `npm run lint`, and `npm run build` all clean.
- **Real handicap calculation, live end-to-end.** Two bugs kept
  `/portal/handicap`'s "Maroon Tournament"/"Overall Handicap" (and the smaller
  copy of the same number on the `/portal` home screen) stuck on "—" for
  every player, even though the WHS math itself was already correct and
  Admin had already assigned tees for several rounds:
  1. `/portal`'s home-screen number only ever looked at self-submitted
     "Submit a score" rounds (none exist yet), ignoring the Maroon Tournament
     archive the dedicated page already combines in — now it calls the same
     `combinedHandicapIndexes` the dedicated page uses, so the two screens
     never disagree.
  2. Every archived tournament round had a blank `format`, so
     `archivedDifferential` (`lib/handicap/archiveIndex.ts`) — which only
     counts rounds where a player posts their own individual score
     (Fourball, Singles; never Alternate Shot/Foursomes, confirmed with
     Cade 2026-09-11 — you don't play your own ball the whole round) — threw
     every single round out.
  Fixing #2 turned into a real data-model correction, not just a backfill:
  the archived `round` numbers for 2026-palm-springs only counted rounds
  with an individual score (1-6), skipping Alternate Shot entirely, so
  "Round 5" in the archive was actually the trip's 7th round. Cade wanted
  `round` to always mean the true round of the trip going forward. Fixed
  for **2026-palm-springs only** (12 players): `scripts/rebuild-2026-round-numbering.ts`
  renumbered every row (old 1→1, 2→3, 3→4, 4→5, 5→7, 6→8 — 2 and 6 are
  Alt Shot, no row exists for them) and, while there, ran the already-coded
  but never-executed Cove/Classic course-name swap from the gap below —
  turned out that swap had already happened some other way (0 rows
  matched), so it was a no-op. Then `scripts/backfill-archived-round-format.ts`
  (rewritten to read format straight from the new
  `lib/data/tournamentRoundSequence.ts`, tested) tagged all 72 rows.
  Verified end-to-end against real production data:
  `combinedHandicapIndexes` now returns a real number for every 2026
  player. `npm test`, `npx tsc --noEmit`, `npm run lint` (pre-existing,
  unrelated failures elsewhere untouched), and `npm run build` all clean.
- **Real handicap calculation, part 2 — 2025-danzante.** Same fix as above,
  applied to the other tournament. Every player had 5 archived rounds
  where only 4 were expected (2 Fourball + 2 Singles); opened the actual
  trip spreadsheet (`Maroon Masters Danzante (1).xlsx`, "Player Input"
  sheet) to find the real cause instead of guessing — its own column
  headers label 5 saved scorecards "Round 1/2/3/5/6" (genuinely skipping
  "Round 4"), and per Cade (2026-09-14) the real story is: the trip played
  7 rounds total (2 Fourball, 2 Alt Shot, 2 Singles, **plus one extra
  individual-champion round unrelated to the Maroon-vs-White match play**),
  and that extra round got saved under "Round 2" in the original
  spreadsheet by mistake — Alt Shot still has no archived row for either
  of its two rounds, same as every other year. Fixed via
  `scripts/rebuild-2025-round-numbering.ts`: old round 1→1, **2→0** (the
  individual-champion round, format set directly to "Individual"), 3→3,
  4→5, 5→6. Round 0 is a new concept — a real archived round that isn't
  part of a tournament's numbered match-play sequence — so it needed an
  actual display convention, not just a backfill: new
  `lib/data/roundLabel.ts` (`formatRoundLabel`, tested) shows it as **"Round
  INDI"** everywhere a round number appears (My Handicap history, the
  admin scorecard editor + rounds list, the "Assign tees" panel, the public
  leaderboard scorecard page). Surfaced and fixed a real bug along the way:
  `validateAssignArchiveTeesInput` (`lib/handicap/validate.ts`) rejected
  round 0 outright, which would have permanently blocked assigning a
  tee/date to Round INDI. Before writing anything, built a full
  player-by-player verification table (round, partner, opponents, real
  score, cross-checked against the database) and had Cade manually confirm
  it — Alt Shot's match-level results (no individual score exists, but the
  team result does, in `lib/data/2025-danzante.ts`'s `matches`, a
  completely separate table from the handicap archive) were checked the
  same way. Verified end-to-end after applying: hole-by-hole totals
  unchanged, formats correctly tagged, `combinedHandicapIndexes` computes
  correctly (still `null` for 2025-only players like Peyton Vos until tees
  are assigned — see Known gaps, not a bug). `npm test`, `npx tsc
  --noEmit`, `npm run lint` (pre-existing, unrelated failures elsewhere
  untouched), and `npm run build` all clean.

- **Real "Send Invite" button on Players & Teams**, replacing "Copy
  Invite Link" (`/portal/admin/master-settings/[year]/players-teams`,
  `components/portal/PlayerSlotsAdmin.tsx`). Copy Invite Link only ever
  copied a `/signup?code=<username>` URL for Admin to send by hand —
  nothing in this repo had ever emailed a player. Clicking "Send Invite"
  now expands an email box (pre-filled from any address already on file,
  same expand-a-row pattern as "Edit directly") and, on submit, calls new
  `POST /api/portal/admin/invite` (host-gated, mirrors
  `/api/auth/signup`'s create-then-rollback shape): Supabase's
  `auth.admin.inviteUserByEmail()` creates the player's login and sends
  Supabase's own built-in invite email (no new third-party service or
  secret), then their `profiles` row is inserted (known `fullName`, the
  slot's already-assigned `username`, `player_slug`) and the slot is
  marked claimed — Status flips straight to "Claimed," same as self-serve
  signup does today. The emailed link lands them on the *existing*
  `/reset-password` screen (unchanged) to set a password — no separate
  sign-up form, since name/username/team are already known. `player_slots`
  gained a nullable `email` column to remember the address for a resend
  (migration `supabase/player_slots_email.sql`, a standalone one-off file
  like `course_library_location.sql`/`hole_shot_directions.sql` —
  `schema.sql` turns out not to actually carry those later columns either,
  despite an earlier round's notes claiming otherwise; not fixed now, just
  not repeated here). The existing "Unlink" button is the undo path for a
  wrong email or an invite the player never completes — no new undo
  mechanism needed. `npm test` (one pre-existing, unrelated failure in
  `lib/wagers/navBarContent.test.ts`, confirmed to fail the same way with
  this round's changes stashed out), `npx tsc --noEmit`, `npm run lint`
  (clean on every file this round touched), and `npm run build` all
  clean. **Not yet verified against a real Supabase project** — running
  `supabase/player_slots_email.sql` once in the SQL Editor and sending a
  real invite end-to-end is the one remaining step (see Known gaps).
  Also: Supabase's built-in invite email is rate-limited on the free plan
  (~a handful/hour) unless custom SMTP is configured later — fine for a
  few invites at a time, not for blasting the whole roster at once.
  **Update 2026-09-18: live-verified by Cade — sending an invite email
  through the app works.**
- **Send Invite now always uses one saved email per player, instead of
  retyping it at send time.** Follow-up to the round above, same files.
  There's no "email" field anywhere in a player's info/bio/portal area —
  that system is entirely public bio content (Instagram, hometown, etc,
  `lib/data/players/overrides.ts`'s `EDITABLE_PLAYER_FIELDS`, rendered on
  the public `PlayerBioSection`) — so a real per-player email needed its
  own place to live rather than piggybacking on that public system.
  Players & Teams now shows each unclaimed player's email (or "No email
  on file") right under their name, with an "Edit email" toggle
  (identical expand-a-row pattern) that saves through a new, tiny `POST
  /api/portal/admin/player-email` straight to `player_slots.email` — no
  more typing an address inside the invite flow itself. "Send Invite" is
  now a plain one-click button (disabled with no email on file); `POST
  /api/portal/admin/invite` dropped `email` from its request body
  entirely and always reads `player_slots.email` server-side, so there is
  exactly one place an address is entered per player and every consumer
  (today, just the invite) reads from it. `npm test` (283/283, including
  the previously-noted unrelated `navBarContent.test.ts` failure, which
  something else fixed in the meantime), `npx tsc --noEmit`, `npm run
  lint` (clean on every file this round touched), and `npm run build`
  all clean.
- **Show every player's email, not just unclaimed ones; stack "Edit
  email" under it; taller rows.** Follow-up to the round above. Claimed
  players who signed up the old way (self-serve via a copied invite
  link, before `player_slots.email` existed) had no email saved there —
  the page now falls back to their real Supabase Auth account email
  (`profiles.email`, looked up via `claimed_by`) whenever
  `player_slots.email` is empty, so a real address (or a clear
  path to add one) shows for every player. `player_slots.email` still
  wins whenever it's set, since that's the one "Edit email" writes to —
  editing a claimed player's email is guaranteed to visibly take effect
  rather than being silently shadowed by the account-email fallback.
  "Edit email" moved from beside the email to its own line below it, and
  row padding went from `py-2` to `py-4` to fit the extra line
  comfortably. `npm test` (283/283), `npx tsc --noEmit`, `npm run lint`,
  and `npm run build` all clean.
- **Global Players page — Add Player, Edit name & email, and a
  name-vs-slug split.** Player management moved out of the per-year
  Players & Teams page into a new Admin Center → Global Tools → **Players**
  page (`/portal/admin/players`, `components/portal/admin/GlobalPlayersAdmin.tsx`).
  It has **+ Add Player** (name and email only), **Edit name & email**
  (replaces the old email-only panel), username, claimed/unclaimed status,
  pending bio approvals, "Edit directly", Unlink, and Send Invite — the
  same tools as before, just in one global place. The per-year Players &
  Teams page shrank to each player's name plus **Unassigned / Maroon /
  White** and the lock toggle (`components/portal/PlayerTeamAssignment.tsx`);
  it reads the same global list, so a player added once shows up in every
  year. `components/portal/PlayerSlotsAdmin.tsx` is deleted. Both pages
  share one helper, `getAllPlayerRows()` (`lib/portal/allPlayers.ts`): the
  13 hand-written players first, then any DB-only `player_slots` rows.
  **Identity:** a player's slug is permanent and never editable (it keys
  all past history, exactly as recorded); the *visible* name is an optional
  override in the new `player_slots.full_name` column, resolved as
  override → hand-written name → slug. A new player's slug comes from
  their name (`lib/portal/computePlayerSlug.ts`, `-2`/`-3` suffix if it
  clashes with a hand-written or existing slug) and gets a username the
  same way the seeded players did. Routes: `POST
  /api/portal/admin/player-add` and `/player-name` (host-only). **A new
  player is a full working player** with no stats for 2024–2026: portal
  home shows their name, Edit My Bio works (a profile is synthesized when
  there's no hand-written file), Send Invite uses their visible name as
  `display_name`, and the public Confirmed Roster shows their name (and
  the exact-slug avatar, so a one-word name like "Cade" doesn't borrow a
  hand-written player's photo). A player left **Unassigned** for a year has
  no rounds or matches that year — just their portal and the site.
  **`requirePlayer()` now accepts a player with no hand-written profile
  file** (it used to reject them, which would have blocked bio saves,
  handicap, and live scoring for anyone added through the page). For the 13
  hand-written players it returns the identical session as before. Safe
  because `profiles.player_slug` is only ever set server-side (sign-up
  claim, Admin invite) and is a foreign key into `player_slots`. The two
  legacy Google-Sheet scoring routes (`score/round`, `score/submit-hole`)
  return 403 for a DB-only player (that sheet only knows the hand-written
  roster), and `/portal/career` now passes the slug instead of the first
  name so a new player can't alias to a hand-written one. **Not reached by
  a rename (and shows the raw slug for a DB-only player):** the historical
  leaderboard, scorecard, wagers, and broadcast pages, the in-progress
  `LivePlayerScorecard.tsx`, live-scoring partner names, and Admin's
  matchups lists — those still read the static hand-written name helpers.
  `/portal/career` also 404s for a new player until they have stats.
  **Before this works in production, run `supabase/player_slots_full_name.sql`
  once in the Supabase SQL Editor** (adds the `full_name` column; sending
  an invite selects it, so invites fail for every player until it's run).
  `npm test` (311/311, including new tests for the slug helper, the
  shared player list, both new routes, and the `requirePlayer` identity
  helper), `npx tsc --noEmit`, and `npm run build` (which lists the new
  Players page and both new routes) all clean; `npm run lint` is clean on
  every file this round touched (the repo's existing lint errors are all in
  broadcast/scorecard files and `scripts/render-workflow.cjs`, untouched
  here). **Not click-tested in a real browser:** the Global Players page
  and the per-year page sit behind Admin login — verified by type-check,
  build, and unit tests of the pure logic, not by using them.
- **Scorecard** (first built as "Round Recap", then reworked into a real
  scorecard grid after feedback) — the hole-by-hole review screen shared
  by both "Submit a score" and live scoring: new
  `components/portal/Scorecard.tsx` is a horizontally-scrolling grid with
  a fixed left column of row labels (Hole, Yardage, Score, Putts,
  Fairway, Green) and one column per hole; each cell shows what was
  actually chosen — a score bubble (reusing the public scorecard's
  `HoleMarkerForDiff`), the putts count, and a green check / colored
  arrow / red X for fairway and green ("–" until entered, "N/A" for a
  par-3 fairway). Only the hole-number cell is tappable, jumping back to
  that hole. The top reuses the dark `ScoreToParHeader` bar (its
  undefined `maroon-950` color, which made it invisible, is now
  `maroon-900`). A "Scorecard" link sits directly under the
  Total/To Par header in both flows, as its own element (not part of
  `ScoringRoundHeader`), reachable from any hole. A hole only counts as
  entered once putts/GIR/fairway are actually set — the score field
  alone defaulting to par doesn't count (pure `buildScorecardRows` in
  `lib/handicap/scorecard.ts` for the handicap draft, and in
  `lib/live/holeSubmission.ts` for live scoring's submissions;
  `isRoundComplete`/`firstIncompleteHole` live in the shared
  `lib/portal/scorecard.ts`, all TDD'd). This replaces
  `HandicapRoundReview.tsx` entirely (deleted) — `HandicapHoleEntry` now
  owns the scorecard overlay and the final submit call itself, and the
  wizard's separate "review" step is gone; hole 18's button still reads
  "Review Round" and opens the same screen, whose Submit button stays
  disabled ("Finish all 18 holes to submit") until every hole is
  entered. Live scoring's scorecard shows the playing competitor's own
  grid underneath yours — read-only navigation only; live scoring still
  submits hole-by-hole exactly as before, since the round-level "can't
  submit until both sides agree" gating is a separate, later piece of
  work. Left out on purpose (not asked for): a totals column, front/
  back-nine paging, par/stroke-index/adjusted-score rows, and per-hole
  confirmed/disputed text (the existing hole-selector strip still shows
  that in the normal entry view). `npm test` (294/294), `npx tsc
  --noEmit`, `npm run lint` (clean on every file this round touched),
  `npm run build`, and `npm run test:browser` (extended with Scorecard
  coverage for both flows) all clean.

- **Handicap "Round in progress" + Exit.** Once you press "Start round"
  on Submit a score, the portal header's top-left arrow reads **Exit**
  (all screen sizes; before that it's the normal Back). Exit just goes to
  My Handicap — the draft is already saved on every tap. The current hole
  is now saved too (new `holeKey`, so coming back lands on the same hole).
  My Handicap shows a new **Round in progress** box between the Maroon
  Masters/Overall tabs and the scores list
  (`components/portal/handicap/RoundInProgressCard.tsx`), laid out like a
  completed round: to-par where the score goes (E / +3 / -1, same math as
  the hole screen's header), blank differential, date/course/tee, and
  rating/slope. Tapping it offers **Continue playing** (reopens the round
  on the saved hole) or **Delete round** (asks "Delete this round? This
  can't be undone." first, then clears the wizard state, hole draft, and
  saved hole). All key names and the read/summarize/delete logic live in
  `lib/handicap/roundInProgress.ts` (TDD'd, with shared `runningTotals`,
  `formatToPar`, `formatRoundDate`); `components/nav/RoundExit.tsx` is the
  small context that lets the wizard tell `PortalHeader` a round is
  underway. **Device-only:** a round in progress lives in that browser's
  localStorage like the drafts always have — starting on a phone and
  finishing on a laptop isn't supported (would need a server-side draft
  table). "Submit a score" still reopens the round in progress rather
  than starting a second one. Handicap only — live scoring is unchanged.
  `npm test` (311/311), `npx tsc --noEmit`, `npm run lint` (clean on
  every file this round touched), `npm run build`, and `npm run
  test:browser` (extended: hole memory, the box, Continue/Delete) all
  clean. **Not click-tested in a real browser:** the Exit label itself
  (it sits behind login) — verified by type-check, lint, and build only.
- **Handicap Scorecard: round totals, Submit Round pill, confirm step.**
  Under the scrolling grid on the handicap Scorecard there is now a
  five-across totals box — Score, To Par, Putts, Fairways (% plus hit/
  total, par-3s excluded), Greens — over the holes entered so far, then a
  full-width **Submit Round** pill (disabled, reading "Finish all 18
  holes to submit", until every hole is entered). The box is the same
  component the player profiles' archived rounds use: the markup moved
  out of `ArchivedScores.tsx` into the new shared
  `components/scorecard/RoundStatsBox.tsx` (profile stats and their order
  unchanged), and the totals math is the new pure, tested
  `scorecardTotals` in `lib/portal/scorecard.ts`. Tapping Submit Round
  opens a **Confirm** dialog — "After you submit scores you will not be
  able to edit them." — with **Submit Scores** and **Keep editing**
  (default focus, and Escape also backs out, so a stray tap can't submit;
  a failed submit shows its error inside the dialog). A successful submit
  now lands on `/portal/handicap?tab=overall` (new `initialTab`), i.e. the
  Overall tab, where the new round's differential shows and the overall
  index is recalculated (unchanged existing calculation; the index still
  needs 3+ rounds). Handicap only — the live Scorecard has no totals box
  or submit yet (see Known gaps). Also fixed the Scorecard's "not every
  hole is entered" banner, whose background used a color (`gold-100`)
  that isn't in the theme; noted but left alone: the profile stats box's
  own dividers use that same missing color, so they render black on the
  live site. `npm test` (318/318), `npx tsc --noEmit`, `npm run lint`
  (clean on every file this round touched), `npm run build`, and `npm run
  test:browser` (extended: totals, dialog, Escape/Keep editing) all clean.
- **Handicap: "Submit a score" respects a round in progress; header total
  only counts holes you've moved past.** With a round in progress, My
  Handicap's **Submit a score** button (new
  `components/portal/handicap/SubmitScoreButton.tsx`) opens an "Already
  have a round in progress" popup showing the course and the to-par, with
  **Continue round** (default focus; reopens the round on its saved hole)
  and **Start a new round** (deletes the round in progress, then lands on
  the course selector, with a line under it saying so). Escape or a tap
  outside closes it and deletes nothing. With no round in progress it's a
  plain link as before. The read/delete logic for the popup and the
  Round in progress box is now one shared hook,
  `lib/handicap/useRoundInProgress.ts`. Separately, the hole screen's
  header **Total / To par** now counts only holes you've moved past —
  Total: 0 on hole 1, Total: 5 on hole 2 after a 5 on hole 1, and hole 2's
  score joins once you go to hole 3 (`runningTotals`, tested; even par
  now reads "E" instead of a dash on hole 1). The Round in progress box's
  to-par uses the same rule. **Live scoring's header total is unchanged**
  (it still totals submitted holes through the one you're viewing) — to be
  revisited with the live scoring work. Both dialogs (this one and the
  Scorecard's Confirm) are now portaled to the page root so a parent's
  stacking context can't put the site header over them. `npm test`
  (318/318), `npx tsc --noEmit`, `npm run lint` (clean on every file this
  round touched), `npm run build`, and `npm run test:browser` (extended:
  header total, the Submit a score popup, default focus, start-new
  deleting) all clean. The browser test caught a real bug on the way:
  `autoFocus` doesn't work on a link, so Continue is focused explicitly.

- **Live scoring Phase 1 — player lifecycle** (spec
  `docs/superpowers/specs/2026-09-20-live-scoring-round-lifecycle-design.md`,
  plan `docs/superpowers/plans/2026-09-20-live-scoring-phase1-player-lifecycle.md`).
  The **Scoring tab** now shows the full matchup (round, format, course, tee
  time, "You & X vs. Y", and "You are scoring: <name>") with **Begin Round**
  (**Continue Round** once a hole is in, **View Scorecard** after you have
  submitted); it moves on to the next round as soon as you **and your scorer**
  have both submitted, without waiting for Admin (`withoutFinishedMatches`,
  `scoringStage`, `loadScoringProgress`). The live **Scorecard** no longer
  shows the competitor's grid — only your own entries, a second score row
  with what *you* entered for your opponent, hole numbers that turn red where
  you and your scorer disagree, and a round status box that is **white**
  (your scorer hasn't finished), **red** (a hole disagrees) or **green**
  (everything matches); the **Submit Round** pill is grey until green, then
  maroon, and asks "After you submit your round you will not be able to edit
  it. Admin can correct it later…" before locking your card (pure logic:
  `lib/live/roundStatus.ts`, tested). New migration
  **`supabase/live_round_submission.sql`** — *must be run once in the
  Supabase SQL Editor* (after `live_hole_submissions.sql` and
  `scoring_reliability.sql`): `submit_live_hole` no longer auto-submits at 18
  matching holes and now rejects entries from a player who has submitted;
  new RPC `submit_live_round` (the validation from the old unused
  `/api/portal/scoring/submit`, now one transaction) records the submission
  and, when the player **and their scorer** (all four in Foursome) have
  submitted, marks their archive rounds with a new `submitted` status; a
  guard trigger stops later score writes moving an official round back to
  `live`. **Handicap now counts a live round only when its archive status is
  `submitted` or `final`** (`mapFutureHandicapRounds`); player statistics and
  the odds model still read matched holes as they arrive, unchanged. Admin's
  Match Closeout card lists who has not submitted, disables Close Out Match
  until everyone has, and offers "Close out anyway". Not built yet (Phases 2
  and 3 of the spec): Admin's Edit Scores for live rounds, wager reversal,
  and the public leaderboard/team points coming from live scoring with the
  Google Sheet as a backup. `npm test` (328/328), `npm run test:db` (all
  scenarios, incl. no auto-submit, lock, scorer-edit-never-unsubmits,
  official-only-when-both-submit, Foursome needs four), `npx tsc --noEmit`,
  `npm run lint` (clean on every file this round touched), `npm run build`,
  and `npm run test:browser` (white/red/green states, other scorer's numbers
  never shown, Submit Round asks first then locks) all clean. **Not
  click-tested against the real app:** the Scoring tab screen, its loader,
  and Admin's card sit behind login and a real database — covered by
  type-check, lint, build and the tested logic they call — so a two-phone
  check after running the migration is the remaining step.

- **Admin Center testing for the live scoring lifecycle** (follow-up to
  Phase 1, since the tournament isn't live). Two tools, both extended.
  **Live Scoring Page Editor** (two phones on one screen, in memory only, no
  SQL needed): the phones now offer **Submit Round**, lock after it, and turn
  the round official when the other phone submits too; a line above each
  phone shows what that player's real **Scoring tab** would say (Begin /
  Continue / View, "Through N holes", "Waiting on …", "moves on to your next
  round"), and a banner says whether the round is official and would count
  toward handicap and the rounds archive. The rules live in the pure, tested
  `lib/live/scoringPreviewRoom.ts` (same rules as the database:
  `applyPreviewHole`, `applyPreviewRoundSubmit`, lock, official-when-both).
  The Scoring-tab wording is now shared (`lib/live/scoringStageCopy.ts`) by
  the real screen and the preview. **2034 Test Season** (the real system with
  disposable test data; needs `supabase/live_round_submission.sql` run once):
  the panel gained a **How to rehearse** guide and a live **Rehearsal
  status** (`TestSeasonStatus`, `GET /api/portal/admin/test-season/status`,
  pure `summarizeTestSeason`) showing per match: holes matched per player,
  who has pressed Submit Round, whether the round is an official record, and
  whether it *would* count toward a handicap. **Safety fix:** the 2034 test
  season is now excluded from real handicap calculations
  (`mapFutureHandicapRounds`, opt-in only for that status view) — before this,
  a finished rehearsal round could have changed players' real handicaps.
  **Bug found and fixed by the new browser test:** after confirming Submit
  Round on the live Scorecard the Confirm dialog stayed open over the
  "Submitted" card; it now closes (and stays open with the error if the
  submit fails). `npm test` (341/341), `npm run test:db` (9 scenarios),
  `npx tsc --noEmit`, `npm run lint` (clean on every file this round touched;
  one older warning in `TestSeasonPanel.tsx`), `npm run build`, and
  `npm run test:browser` (new: the preview path) all clean. **Not
  click-tested in the real app:** the Page Editor, the Test Season panel and
  its status route sit behind Admin login; they are covered by type-check,
  lint, build and the tested logic they call.

- **Live Scorecard: opens itself at 18 holes, and shows whose score
  disagrees** (follow-up to Phase 1). (1) Once you have entered all 18 holes
  the phone goes straight to the Scorecard - after the 18th hole is saved, and
  also when you reopen the page with everything already entered. It only does
  this once per visit, so tapping a hole number to fix something takes you to
  that hole and it stays there; the Scorecard button still works any time
  mid-round. (2) The two totals boxes are now colored separately: **Your
  score** (what you entered for yourself, checked against what your scorer
  entered for you) and **the opponent's score** (what you entered for them,
  checked against what they entered for themselves). White = still waiting on
  data, green = matches, red = disagrees, and the exact hole is tinted red in
  the matching Score row. So "Barone's score is good but Cam's isn't" shows
  Barone's box green and Cam's box red. Your scorer's actual numbers are still
  never shown. Logic lives in `liveRoundStatus` (`yourState`, `opponentState`,
  `yourDisputedHoles`, `opponentDisputedHoles` in `lib/live/roundStatus.ts`,
  unit-tested); the overall card color and Submit Round rule are unchanged.

- **Live Scorecard redesign, and cosmetic pass on the hole-entry screen.**
  Cosmetic tweaks to the live hole-entry screen (ScoringPanel/
  ScoringRoundHeader/ShotDirectionPicker/HoleActionBar, all shared with the
  handicap "Submit a score" screen unless noted): Total/To Par sit closer
  together; the "Scorecard" link lost its underline; the Fairway/GIR compass
  now sizes itself to its buttons so the gap between arrows is even in every
  direction; the Penalty toggle moved into the compass's empty corner
  (between "missed right" and "missed short") and reads "PEN"; the GPS/
  Submit Score/Next Hole buttons are a little taller; and (live scoring
  only) the status line that used to sit above the score rows now sits
  between Putts and those buttons instead, so the score rows sit right under
  the hole-number strip.
  Then a full redesign of the **live** Scorecard (`live` prop on
  `components/portal/Scorecard.tsx`) — the handicap "Submit a score" screen
  is untouched, still the boxed card it always was. Live scoring's Scorecard
  now: has no boxed card (sits directly on the page); an icon-only "←" Back
  button, top-left; the course name and rating/slope above the Total/To Par
  pill (`course`/`rating`/`slope`, newly returned by
  `GET /api/portal/scoring/state`, read from `live_courses` /
  `live_round_state.course_setup`); no "Tap hole number to edit" text; the
  Hole/Yardage/Score/opponent-score rows and the Putts/Fairway/Green rows
  are now two separate boxes with a little gap between them, their
  horizontal scroll linked so the same column is always the same hole; no
  more "Hole 1 is not entered" / "waiting for X" / "your card matches" text
  under the two score boxes — the greyed-out Submit Round button and the
  red hole numbers/cells already say that; and a new **match completeness**
  card above Submit Round — round + format, then the two sides and the
  match-play score (2 Up, AS, 3&2, Thru N / Final), styled like the "My
  Matches" card on the player portal minus its course header (already shown
  above). The match score comes from the same confirmed-hole rule as
  everywhere else in live scoring (both scorers agree): the real screen
  reads the database's own `live_match_official_state` row (trigger-
  maintained, the same one the public match list uses); the Admin Center's
  Live Scoring Page Editor has no database, so it derives the identical
  result from the preview room's submissions with a new pure function,
  `previewOfficialState` (`lib/live/previewMatchState.ts`, unit-tested),
  reusing the real match-play math (`matchBoxResult` in
  `lib/live/orchestration.ts`) so the preview and the real thing never
  disagree. `npm test` (349/349), `npm run test:db` (9 scenarios),
  `npx tsc --noEmit`, `npm run lint`, `npm run build`, and
  `npm run test:browser` (rewritten assertions for the new layout, plus a
  new check that the preview's match-completeness card computes the correct
  match-play result) all clean. **Not click-tested in the real app:** the
  real screen needs a live match box and is gated behind player login; it's
  covered by type-check, lint, build, the tested logic it calls, and the
  browser test's simulated version of the same screen.

- **Security pass on accounts/passwords.** User asked how passwords/data are
  protected; audit found the core setup already solid (Supabase hashes every
  password — this repo never sees or stores one; `.env` secrets are
  gitignored and never committed; RLS policies correctly restrict private
  tables to their owner). Two small gaps fixed: (1) `POST /api/auth/signup`
  now rejects a password under 6 characters (it previously accepted any
  non-empty string; `reset-password` already had this check, signup didn't);
  (2) `next.config.ts` now sets standard security response headers
  (`Strict-Transport-Security`, `X-Frame-Options: DENY`,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy`) on every route.
  **Two settings remain that only exist in the Supabase dashboard, not in
  code — not done here:** turning on Authentication → Policies → "Leaked
  password protection," and confirming the live production domain forces
  HTTPS (Vercel does this automatically once a domain is attached; just
  worth a one-time check). `npm test` (356/356), `npx tsc --noEmit`, lint on
  both changed files, and `npm run build` all clean.

- **Real hype video wired into the home page's Videos slot.** The "Videos"
  box under Socials (`components/home/HomeDashboard.tsx`'s `hypeVideoSlots`)
  had two placeholder "Hype Video" cards that linked nowhere real. The first
  slot now shows the user's "MM Edit - Silver Springs" video: caption
  "Silver Springs," a real thumbnail pulled from the video itself
  (`public/videos/mm-edit-silver-springs-thumb.jpg`), and a click takes you
  to a new dedicated page (`/videos/hype-1`) that plays it full-size. The
  source file was a 228MB 4K HEVC export, which most browsers can't play at
  all — converted to a web-friendly 1080p H.264/AAC .mp4 (`public/videos/
  mm-edit-silver-springs.mp4`, ~76MB) with `ffmpeg`. The card now uses
  `next/link` (no "leaving the site" confirm) since the destination is
  on-site, unlike the still-placeholder second slot and the "Other Videos"
  link, which still point off to `ALL_VIDEOS_HREF` ("#") and keep that
  confirm. Verified end-to-end with a real headless-browser run (Playwright):
  the card renders on the home page, the link navigates to `/videos/hype-1`,
  and the video actually loads and plays there. `npx tsc --noEmit` and
  `npm run lint` clean on both changed/new files; `npm run build` clean.
  **Found and worked around during this round:** two Claude Code terminals
  were apparently both editing this repo at once and their auto-commits
  interleaved (see note to the user in this round's summary) — worth
  checking with Cade before starting further work in case the other session
  is mid-task on something else.

- **Fantasy draft redesign, plus a real pre-tournament roster bug fix.**
  `/fantasy` used to be a single flat picker; it's now a five-state flow
  (`app/fantasy/page.tsx`): a welcome hero (`FantasyWelcome`) with a "Make
  Your Selections" button, a 3-tab draft screen (`FantasyDraftTabs` — Maroon /
  White / Wildcard) where each row (`FantasyPlayerRow`) drills into that
  player's real profile page and a floating action bar
  (`FantasyDraftActionBar`) lets you draft them from there, a Submit Lineup
  step once all three slots are filled, a locked "Your Team" results view
  once the tournament goes live (`FantasyYourTeam`), and an Edit Lineup path
  that reopens the draft pre-seeded with your saved picks. In-progress
  drafts persist to `sessionStorage` per tournament
  (`lib/fantasy/draftState.ts`, unit-tested) so going to a profile and back
  doesn't lose your picks, and the lock is now enforced for real:
  `fantasyPicksLocked` (`lib/fantasy/lock.ts`, unit-tested) checks the
  tournament's actual live/completed status instead of trusting the client.
  Along the way, fixed a real bug: the pre-tournament roster (who Admin has
  locked into Maroon/White in Master Settings → Players & Teams) and the
  live-tournament roster (only populated once the Google Sheet feed is
  running) were two disconnected sources, so `tournament.roster` — and
  Fantasy's entire draft pool — was empty for the whole pre-tournament
  window. `overlayConfirmedRoster` (`lib/data/confirmedRosterOverlay.ts`,
  unit-tested) now fills in the confirmed roster whenever the live one is
  empty, wired into both places a `Tournament` gets built
  (`lib/data/fetchLiveTournament.ts` server-side,
  `lib/hooks/useLiveTournament.ts` client-side via the new
  `GET /api/confirmed-roster` route). Because `LivePlayerScorecard` already
  reads `tournament.roster` through that same client hook, its team badge —
  previously always showing White for every player pre-tournament (the
  roster was always empty, so the maroon-membership check in its team
  ternary was always false) — now shows the right team for free, with
  no changes to that component's own logic. Also deleted
  `components/fantasy/PlayerPickerSlot.tsx`, the old flat picker's row
  component, left behind as dead code by the rewrite (confirmed unused
  repo-wide before deleting). `npm test` (383/383), `npx tsc --noEmit`,
  `npm run lint`, and `npm run build` all clean (`/fantasy`,
  `/api/confirmed-roster`, and `/api/fantasy/team` all present among the
  build's routes). **Not click-tested against a real locked roster yet:** no
  2027 roster has been confirmed in production, so the full welcome → draft
  tabs → profile → Draft → Submit Lineup → Your Team → Edit Lineup path is
  covered by unit tests, type-check, lint, and build plus a manual check
  that the empty-roster message still renders without crashing — not yet a
  real end-to-end click-test, same situation as several earlier rounds
  shipped ahead of the data existing to test against.

- **Add to Home Screen walkthrough.** A blocking modal (new
  `components/InstallPrompt.tsx`, mounted in `SiteChrome` next to `Header`,
  portaled to `document.body` above everything else on the page, `z-[500]`)
  now shows the first time a visitor opens the public website on their
  phone, centered on screen with a dark backdrop, showing the exact steps to
  add the site to their home screen for their detected device — iPhone
  ("•••" bottom-left → Share → "View More" bottom-right → scroll down →
  "Add to Home Screen," matching the real current Safari flow rather than
  the older documented one) or Android Chrome (⋮ menu → Add to Home
  screen/Install app → Add/Install) — detected from the browser's user
  agent. It never appears on desktop, and never appears once the site is
  already installed (checked via `display-mode: standalone` /
  `navigator.standalone`). It's deliberately not dismissible by clicking the
  backdrop or pressing Escape — only the "Got it" button closes it, which is
  also what remembers that choice for good on that device (`localStorage`),
  the same one-time pattern `HomeEntrySplash` already uses for the homepage
  splash. Portal and `/broadcast` are unaffected — it only mounts on the
  public-site branch of `SiteChrome`. `npx tsc --noEmit`, `npm run lint`
  (clean), `npm test` (459/459), and `npm run build` all clean. **Verified
  live in a real headless browser** (Playwright, not just unit tests): shows
  the correct steps for iPhone vs. Android user agents, stays open (and the
  page behind it stays unclickable) through both a backdrop click and
  Escape, closes and stays dismissed after a reload once "Got it" is
  tapped, and stays hidden when `navigator.standalone` is set (simulating an
  already-installed visit). Desktop non-display uses the same detection
  function as before, unchanged by this round, so it wasn't re-verified
  live here.

- **Round → Session rename (live/upcoming tournament only), 3 Pacific-Time
  match tee times, and a per-format Matchups redesign.** Spec
  `docs/superpowers/specs/2026-09-24-sessions-matchups-tee-times-design.md`,
  plan `docs/superpowers/plans/2026-09-24-sessions-matchups-tee-times.md`
  (13 tasks). Every place a person sees "Round" for the *live, upcoming*
  tournament — Courses & Format, Matchups, the public Schedule page's
  upcoming-tournament boxes, the live Scoring tab, the "Ready to start"
  banner (`StartRoundBanner` → `StartSessionBanner`), Match Closeout,
  broadcast controls, and the 2034 test-season rehearsal tools — now reads
  "Session," and the code identifiers match it: `LiveRoundState` →
  `LiveSessionState` (`.round` → `.session`), `LiveMatchBox` → `LiveMatch`
  (`.boxNumber` → `.matchNumber`), `TournamentSettings.roundCount` →
  `.sessionCount`, `/api/portal/admin/rounds*` → `/sessions*`,
  `/matchboxes*` → `/matches*`. **Exact boundary, deliberately not
  touched:** the historical/archived "Round" concept (2024-2026 static
  `lib/data/*.ts`, the Career Stats archive, "Round INDI",
  `ArchiveTeeAssigner`) and the handicap system's own separate "round"
  concept (`RoundInProgressCard`, `/api/portal/handicap/rounds`, etc.) — a
  different, older feature the user does not want touched — plus the
  `live_round_state`/`live_match_boxes` Supabase table and column names,
  which also stay exactly as-is (renaming a live production table buys
  nothing visually; the API layer is the translation point, reading
  `round`/`box_number` columns and mapping them onto `session`/
  `matchNumber` fields in code). Each Session on Courses & Format now shows
  3 tee-time inputs below the date/course/format row (Fourball/Foursome:
  "Match 1/2/3"; Singles: "Match 1 & 2" / "3 & 4" / "5 & 6"), always
  interpreted as Pacific Time (`America/Los_Angeles`) regardless of the
  browser's own timezone, stored in a new `match_tee_times jsonb` column —
  **migration `supabase/session_tee_times.sql`, not yet run in
  production** (see Known gaps). The existing Lock control on Courses &
  Format now locks date/course/format and all 3 tee times together (no
  second lock added). Each Matchups match's own tee time is now *derived*
  from its Session's locked tee times (Fourball/Foursome 1:1 per match;
  Singles's 3 times are each shared by 2 matches) instead of being typed
  independently per match — feeding the same already-existing,
  already-tested `effectiveMatchState()` auto Scheduled→Armed→Live
  transition, unchanged. **Locking still requires a manual Start Session /
  Start Match exactly as before — no new auto-start behavior was added:**
  Admin still has to press "Start Session" (`/portal/admin` shows a "Ready
  to start" `StartSessionBanner` once a session is locked but not yet
  started) and, separately, "Start Match" remains a manual per-match
  override for when a real tee time slips. Matchups' per-match
  player-assignment layout was redesigned by format to show the real
  opponent-scoring relationship `canScoreStrokesFor()` already used
  (already shipped, unit-tested, unchanged by this task): Fourball shows
  two Maroon-vs-White rows, each with its own "Scoring For" label
  (opponent-paired, not partner-paired); Foursome/Alternate Shot shows the
  same 2×2 boxes with one shared "Scoring For" label (team-to-team, one
  shared ball); Singles shows the same left/right shape as one Fourball
  row, with a divider between the two matches sharing a tee time. Tee
  times now display everywhere as read-only text, e.g. "7:30 AM PT"
  (Matchups, the public Schedule page, the live Scoring tab,
  `StartSessionBanner`) instead of the old per-match editable time input.

  Task 13 (this plan's final task) ran the full verification sweep and
  closed out three genuine gaps Tasks 8 and 9's briefs had explicitly
  deferred to it: `lib/broadcast/*` (`leaderboardData.ts`,
  `liveSnapshot.ts`, `matchEvents.ts` + its test, `matchPlayData.ts`) and
  `lib/wagers/holeInOnePricing.ts` / `teamWinnerPricing.ts` still read the
  old `LiveMatchBox`/`.round`/`.boxNumber` names — these read the *live*
  tournament's match state, not historical/archived data, so this was a
  real gap, not a historical carve-out, and one of them was silently
  hiding a real bug: `matchEvents.test.ts`'s fixtures never set `.session`,
  so `matchBoxResult()` read `undefined` and always reported a round
  un-closed, failing `npm test`. Also fixed: `components/portal/
  ScoringPanel.tsx` still imported `LiveMatchBox`; `scripts/
  build-sheet-handoff.mts` (a dev-only documentation/fixture script) still
  imported `roundIsComplete`/`LiveMatchBox` and listed stale
  `admin/matchboxes`/`admin/rounds` source paths; and
  `/api/portal/admin/settings` (`route.ts` + its caller
  `CoursesFormatPanel.tsx` + `route.test.ts`) still spoke `roundCount` in
  its request/response body, per Task 9's explicit deferral note — both
  sides now say `sessionCount`, the `round_count` DB column unchanged.
  `npm test` (465/465, was 464/465 before the `matchEvents.test.ts` fix
  above), `npx tsc --noEmit` (0 errors, was 30), `npm run lint` (clean — 0
  errors — on every file this whole 13-task plan touched; one pre-existing
  warning in `TestSeasonPanel.tsx`, already noted in an earlier round), and
  `npm run build` (clean; route list confirms `/api/portal/admin/
  sessions*` and `/api/portal/admin/matches*`, and no `/rounds*`/
  `/matchboxes*` — the unrelated `/api/portal/handicap/rounds` is the
  untouched handicap feature) all clean. **Not click-tested in a real
  browser:** no host login or real Supabase project is available in this
  environment, so the full Courses & Format → Matchups → Lock → Start
  Session walkthrough the plan describes wasn't run live; verified instead
  by type-check, lint, build, the tested logic (`sessionTeeTimes.ts`,
  `orchestration.ts`), and a smoke test against a running dev server
  confirming every touched route (`/portal/admin/master-settings/[year]/
  courses-format`, `/matchups`, `/portal/admin`, `/api/portal/admin/
  sessions`, `/matches`, `/settings`) redirects or 401s correctly for an
  unauthenticated request rather than 500ing.

- **Configurable per-tournament-year venue timezone, and viewer-local tee
  times everywhere fans and players see them.** Plan
  `docs/superpowers/plans/2026-09-25-tee-time-timezone.md` (14 tasks). Every
  tournament year now has its own `timezone` (an IANA zone id) on
  `live_tournament_settings`, picked from a curated list on Master Settings
  (`lib/data/timezones.ts`: Pacific / Mountain / Mexican Pacific, e.g.
  Danzante Bay / Central / Eastern) — replacing the old hardcoded assumption
  that a match tee time is always Pacific. The new column defaults to
  `'America/Los_Angeles'`, so the already-in-progress 2027 season (a real
  California venue) needed zero manual changes. **Two different displays, on
  purpose:** Admin's own admin screens — Master Settings, Courses & Format's
  tee-time inputs, Matchups' tee-time labels, and the Career Stats archive —
  keep showing the *venue's* configured clock, since that's the time
  Admin and the players actually say out loud at the course. Everywhere a fan
  or player who isn't standing at the venue sees a tee time instead — the
  public match profile page, the live leaderboard, the live Scoring tab, and
  the portal's "My Matches" cards — now converts that same underlying instant
  into *that viewer's own* device clock (new `lib/live/viewerLocalTime.ts`,
  `formatViewerLocalTeeTime`; client-side only, deliberately never called
  during server rendering, which would format in the server's zone instead of
  the visitor's). `lib/live/sessionTeeTimes.ts` (`deriveMatchTeeTime`) is the
  one shared place that turns a Session's date + "HH:MM" wall-clock entry
  into a real absolute instant for a given venue zone, correctly handling the
  two DST-transition days a year. **`supabase/tournament_timezone.sql` has
  not yet been run against this environment's real dev database** —
  confirmed directly by an earlier task in this plan, which queried
  `live_tournament_settings` against the live Supabase project and got back
  "column live_tournament_settings.timezone does not exist" — same pending-
  migration situation as `supabase/session_tee_times.sql` above (see Known
  gaps below); until it runs, every screen reading `.timezone` falls back to
  its code-level Pacific default rather than actually reading a per-year
  setting from the database. Task 9 of this plan (a more polished timezone
  caption on Courses & Format, spelling out "Pacific Time" instead of a raw
  zone id) was skipped: by the time it came up, a concurrent session actively
  redesigning that same `CoursesFormatPanel.tsx` had already added its own
  working caption there (`Tee times use America/Los Angeles.` — the raw IANA
  id with underscores replaced, not a friendly label) — forcing a
  nicer-looking version into a file under active unrelated rewrite wasn't
  worth the conflict risk for a cosmetic difference, so this plan left it
  alone. `npm test` (473/473), `npx tsc --noEmit` (0 errors), `npm run lint`
  (clean on every file this plan touched — one real issue this task found and
  fixed along the way: an unescaped apostrophe in Master Settings' new
  timezone caption), and `npm run build` all clean. **Not click-tested in a
  real browser:** no host login or real Supabase project is available in
  this environment, and this environment's dev server was already running
  for a concurrent session's own work (so it wasn't restarted) — verified
  instead by type-check, lint, build, the tested logic (`sessionTeeTimes.ts`,
  `viewerLocalTime.ts`), and a smoke test against that already-running dev
  server confirming this plan's touched pages (Master Settings, Courses &
  Format, Matchups, Career Stats, the public leaderboard/schedule) load
  without a 500.

### Sign-out confirmation + return home (shipped 2026-09-28)

**What changes:** Signing out is the same for every account type (player,
normal fan account, and Admin/host) and from every place a sign-out button
exists today — the desktop/footer account dropdown (`components/AccountBadge.tsx`,
also used by the Player Portal / Admin Center header) and the mobile account
menu (`components/nav/AccountMenu.tsx`).

1. Clicking Sign Out / Log Out no longer signs out right away. A box pops up in
   the middle of the screen (dimmed background behind it) that says
   **"Are you sure?"** and **"Any unsaved data will not be stored."**
2. Two buttons: **Sign Out** (red) and **Cancel**. Cancel (or clicking the dimmed
   background / pressing Esc) closes the box and nothing happens.
3. Sign Out ends the session (existing `/api/auth/signout`) and then does a full
   page load of the home page `/`, so the person lands on the home screen as a
   signed-out guest — even if they were inside `/portal` (Player Portal or Admin
   Center) or any other page.

**How:** one new shared popup component `components/SignOutConfirmDialog.tsx`
(same look/pattern as the existing "round in progress" popup), used by both
sign-out buttons. `signOutAccount()` in `lib/useAccountSession.ts` gets the
"go to home" step so every caller behaves the same.

**Tech / data:** no new pages, no database or Supabase changes, no new services.

**Done when:** from the dropdown and the mobile menu, Sign Out shows the popup;
Cancel keeps you signed in where you were; Sign Out lands you on `/` signed out
(header shows Login / Sign Up), including when started from the Player Portal or
Admin Center. Type-check, lint, tests and build pass.

### Projected page: match-style team win-probability graph + leaderboard year (spec 2026-09-28, awaiting approval)

**What:** clicking the points ribbon ("Projected") opens `/leaderboard/[slug]/projected`.
Two changes:

1. **Same year as the leaderboard.** The projected page picks its year exactly
   the way `/leaderboard/[slug]` does (the season catalog, so it respects the Website
   Editor's chosen year), not the static `nextTournament`. The "Back to
   Leaderboard" link returns to that same year (it's hard-coded to 2027 today).
   If the live year's leaderboard isn't open yet, redirect the same way the
   leaderboard does.
2. **Graph looks exactly like the match odds graph.** A new
   `TournamentOddsGraph` copies `MatchOddsGraph`'s look: "Win Probability" title,
   Maroon / Tie / White % header, the 100%–50%–0%–50%–100% side labels, maroon fill
   above the middle and white below, the thin dark line and the slider. The only
   difference is the bottom axis: **Start, R1, R2 … one tick per round** instead of
   holes 1–18. Dragging the slider shows the percentages after that round. It
   replaces the current line chart (past years) and the plain bar (live year).
   The team points lists below stay as they are.

**How each point is calculated** (same math the live projected page already uses:
each match is a Maroon win / tie / White win chance, combined into the team's
chance to win the whole tournament):
- Matches already finished by that round count as their real result.
- **Live year:** matches not finished yet use their official pre-round odds for
  past points, and their latest live odds for the "now" point. No odds posted
  yet = even (⅓ each).
- **Past years:** no odds were ever saved, so unplayed matches count as even (⅓ each).
  The last point is always 100% for the real winner.

**Tech / data:** no database or Supabase changes. `/api/live/matches` also returns
each match's pre-round (thru 0) odds snapshot next to the latest one. No new services.

**Done when:** from the leaderboard of any year (including one set in Website
Editor), Projected opens that same year, and Back returns to it. The graph
matches the match page's odds graph, with round ticks along the bottom, on past
and live years, desktop and mobile. Type-check, lint, tests and build pass.

### Round: Sponsors in the header + social links in More

**What:** show a rotating sponsor logo in the header (no "Presented By:" label), recenter
the desktop nav, and move Instagram (plus new Facebook, TikTok, YouTube) into the
More menu.

**Sponsors** — one list in `lib/data/sponsors.ts` (name, logo path, optional link).
First entry: **DCS Logo** (Dynamic Computing Services), image at
`public/sponsors/dcs-logo.png`. Adding a sponsor later = drop a logo in
`public/sponsors/` and add one line to the list.
- **Rotation:** one logo shows at a time; every 15 seconds it fades out and the
  next fades in, looping. With only one sponsor it just stays put (no flicker).
- **Desktop header:** sponsor logo all the way on the left; the Maroon Tournament
  wordmark sits in the centered nav, just left of Home.
  The logo sits on a small white rounded tile so its white background doesn't
  clash with the maroon bar.
- **Mobile header (top-left):** the sponsor logo,
  replacing the Instagram icon. The back arrow still replaces it on sub-pages
  (same as today). The round countdown that sat there moves to the **top-left
  corner of the home page hero** on mobile (desktop keeps it in the header's right side).

**Desktop nav:** wordmark · Home · Leaderboard · Watch Live · Teams · More sit
together in the **center** of the bar. Right side keeps countdown, account and
emblem; the Instagram button is removed from there.

**More menu (mobile + desktop):** under the last link (Fantasy / Admin Center), a
row of four icons in this order: **Instagram, Facebook, TikTok, YouTube**, each
opening the account in a new tab. Instagram = `https://www.instagram.com/themaroonmasters/`;
the other three links are pending from the user (hidden until provided).

**Tech / data:** no database, no new services, no new packages (icons are small
inline SVGs, like the existing Instagram one).

**Done when:** sponsor shows and fades correctly on desktop and mobile, the nav is
centered on desktop, Instagram is gone from both headers and appears with the other
socials in More, and type-check, lint, tests and build pass.

## Known gaps / not yet built

- **Live scoring lifecycle — spec v3 written, not built.** See
  `docs/superpowers/specs/2026-09-20-live-scoring-round-lifecycle-design.md`.
  Model (user, 2026-09-20): everything live — leaderboards, team points,
  match results, **player statistics**, odds, broadcast — updates **per
  matched hole**; **handicap (Maroon Tournament + Overall) and the rounds
  archive** are written when a player **and their scorer have both
  submitted**; wagers settle at Admin's closeout, which is a review stamp
  (Admin can edit any score any time). Matches finish early (3&2) and
  update immediately, but players still play out 18 and the tab moves on
  once both have submitted. The other scorer's numbers are **never shown**:
  the live Scorecard shows only your entries, with the round total white
  (waiting on the other scorer), red (a hole disagrees — that hole number
  turns red) or green (all match → Submit Round turns maroon); the
  competitor grid built earlier is to be removed. After Submit Round only
  Admin can change the card. The public `/leaderboard` + team points should
  come straight from live scoring, with the Google Sheet demoted to a
  one-way backup copy. Audit findings: `submit_live_hole` auto-inserts the
  submission row at 18 confirmed holes (blocks the reusable
  `/api/portal/scoring/submit`); handicap currently counts at 18 confirmed
  holes (before anyone submits); no Admin edit tool for live rounds; the
  Scoring tab only moves on at `Final`. Wager reversal (if a post-closeout edit flips a winner) is
  decided: build it (subtract payouts, reset bets, settle again, logged).
  No open design questions remain.
- **`supabase/session_tee_times.sql` has not been run yet.** The Session
  rename's 3 Pacific-Time match tee-time inputs on Courses & Format
  (see the Session rename round above) read/write
  `live_round_state.match_tee_times`, which doesn't exist until this
  migration runs once in the Supabase SQL Editor — until then, saving a
  session's tee times (and so locking it, and so Matchups deriving each
  match's tee time from it) will fail.
- **`supabase/tournament_timezone.sql` has not been run yet.** The
  configurable venue timezone round above reads/writes
  `live_tournament_settings.timezone`, which doesn't exist until this
  migration runs once in the Supabase SQL Editor — confirmed missing by
  querying the real dev database directly. Until then, every screen that
  should read a tournament year's real configured venue zone (Master
  Settings, Courses & Format, Matchups, Career Stats) silently falls back to
  the code-level Pacific default instead.
- **2025-danzante's 8 players still need tees assigned** via "Assign tees
  for handicap tracking" (`/portal/admin/scorecards`) before any of their
  rounds count — the round numbering/format problem itself is fixed (see
  the "Real handicap calculation, part 2" round below), this is just the
  same manual per-round step 2026 already had done for its first 3 rounds.
  `career_stat_holes`/`career_stat_team_holes` (the separate Career Stats
  tables) were **not** touched by either year's renumbering and still use
  whatever round numbering they had before — a known, accepted difference
  between that system and the handicap archive, not a bug.
- Also found but **out of scope, not touched**:
  `careerArchiveCourseHoles` (same file) has many other 2026 rows whose
  `course` field holds junk like "Cade Round 3 Scorecard" instead of a real
  course name — a separate, pre-existing data-quality gap; and
  `appscript/write-scores.gs`'s `SEASON_REBUILD_ROUNDS` test-season seed data
  reuses the old swapped course/round pairing — low-stakes (test-only) and
  needs a manual paste into the Apps Script editor to fix, so left alone
  pending a decision from the user.
- **Host scoring tools (Tasks 5-7 of the live scoring plan, not started):**
  `/portal/host` — pairings, round start/reset, direct score edits for
  Admin — does not exist yet. `/portal`'s host view still shows "Host tools
  are coming in a later round." Until this ships, pairings/round management
  still needs to happen outside the site.
- **`SCOREKEEPER_SERVER_SECRET` is not yet configured** in `.env` or in the
  Google Sheet's Apps Script properties — player scoring will not work live
  until this is set on both sides (see Rule-2 walkthrough owed to the user).
- **`supabase/hole_shot_directions_penalty.sql` has not been run yet — same
  urgency as the migration before it.** The GIR compass's new "Penalty"
  button sends `gir_direction: "penalty"`, which the database will reject
  (its check constraint still only allows left/right/short/long) until this
  script runs once in the SQL Editor. Until then, tapping Penalty on the GIR
  compass will fail to save — everything else on both scoring screens is
  unaffected. (`hole_shot_directions.sql`, the migration this one follows, was
  run 2026-09-10.)
- **Players cannot edit their own profile info** (bio, contact info, photo,
  or any other `PlayerProfile` field in `lib/data/players/*.ts`). All of
  that data is still hand-edited, static TypeScript files — there is no
  form, no database column, and no code anywhere in this repo for it. The
  old standalone "MM-Scorekeeper" app (a separate codebase/deployment this
  site used to proxy `/portal/*` to, retired 2026-08-04) may have had
  something like this, but its code was never part of this repository — it
  lived in that other app's own repo, whose current status is unknown to
  this project. This needs its own spec before any code is written.
- **Course "Nearby" tab still has no distance data.** `live_courses` now has
  optional `city`/`state`/`zip_code` columns (see the Course location round
  above), entered by hand per course in the Course Library — but there's still
  no lat/long and nothing computes distance from the player, so "Nearby"
  can't actually sort/filter by proximity yet. It remains a visible "coming in
  a later round" placeholder (My Handicap → Submit a score → course lookup)
  until that's built.
- **Most archived rounds still need tees assigned via "Assign tees for
  handicap tracking"** (`/portal/admin/scorecards`) before they count
  toward anyone's index — nothing is backfilled automatically, one
  tournament round at a time. Only 2026-palm-springs rounds 1/3/4 (renamed
  from the old 1/2/3 — see the "Real handicap calculation" round above)
  are done. 2026 rounds 5/7/8 and all of 2025-danzante still need it.

## Out of scope for this round

Any functional Real Wagers mode, real fourball market data, the final
entry-splash image asset (placeholder background until provided), the host
scoring tools listed above, player profile editing, or making "Nearby" actually
work (needs course location data — see Known gaps above).

## Platform productization (2026-09-29)

The Maroon is being turned into a multi-tenant tournament platform. That work
is specified in `THE_MAROON_PRODUCT_SPEC.md` (source of truth), tracked in
`CHANGELOG.md` and `TECHNICAL_DEBT.md`. Phase C1 (additive platform tables,
`supabase/platform_foundation.sql`, and `lib/platform/`) is built and tested
but not yet run in production; nothing in the existing app reads it yet.

### Round: Join Tournament page (spec 2026-09-30, approved 2026-09-30, built — needs `supabase/platform_past_editions.sql` run in production)

**What it is:** A new page people land on when they tap **Join Tournament** on the home screen. It's laid out like the fantasy-app screenshot, with the Maroon look.

**Top to bottom:**
1. **"Tournaments" title**, centered.
2. **Link box.** A text box plus a Go button. Someone pastes a tournament link, for example `https://<our site>/t/the-maroon/2026` or just `/t/the-maroon/2026`, and it takes them to that tournament's public page. The box only accepts links to our own site, in the `/t/<tournament>/<year>` shape. Anything else shows "That doesn't look like a tournament link." Pasting a link does **not** sign the person up as a player. It only opens the page.
3. **Create Tournament bar.** Goes to `/tournaments/new`, the same page the home screen's Create Tournament button opens.
4. **Past Tournaments.** A list of tournament years this person actually **played in**: they're on that year's roster (`edition_roster` → `tournament_players.profile_id` = them) **and** the year's end date has passed. Each row shows the tournament name, the year, the place, and the dates. Tapping a row opens that year's public page. Empty state: "No past tournaments yet."

**Who can see it:**
- The page is at `/tournaments/join`.
- Signed-out visitors still see the title, the link box and Create Tournament. Past Tournaments shows "Log in to see your past tournaments" with a Log In link.
- The home screen's Join Tournament dropdown becomes a plain link to this page.

**Data:** No new tables. There's one new read-only database function, `list_my_past_editions()`, which returns only the signed-in person's own rows. It needs one SQL file run in Supabase before this works in production.

**Not included:** win/loss records, "Champion" badges, finishing places, and any real "join as a player" signup. Those can come later.

**Done means:**
- The page renders with all four sections.
- A good link goes to the tournament and a bad link shows the error.
- Create Tournament opens `/tournaments/new`.
- Past Tournaments shows only finished years the person played in.
- The home button links to the page.
- Typecheck, lint and existing tests pass, and there's a new test for the link check.

### Round: Activity + announcements on Tournament Home (spec 2026-09-30, SUPERSEDED — built as part of the Tournament Home round below)

**What it is:** Show the already-built activity backend (`lib/platform/activity.ts`, `activityServer.ts`, `supabase/platform_activity.sql`, the activity GET and announcements POST routes) on a tournament's home page, `/t/<tournament>/<year>`. The backend, schema and permission rules stay exactly as they are.

**Where it appears (the Home page only, not Leaderboard/Schedule/etc.):**
1. **Announcements** sit right under the hero and status banner, above everything else. These are the commissioner's posts, newest first, each showing:
   - title
   - message
   - poster's name (only when the backend gives one)
   - date and time, in the tournament's timezone
   - a "Players only" tag when that applies

   Empty: "No announcements yet."
2. **Activity feed**, lower on the page: the automatic events ("The tournament site is live.", "2 players added.", "1 round rescheduled.") with their dates. Announcements aren't repeated here. Empty: "No activity yet."
3. **Post Announcement** button, in the Announcements header. It's shown **only** when the backend says `viewer.canPostAnnouncement` is true. It opens a small form with:
   - title (optional, up to 120 characters)
   - message (up to 2,000 characters)
   - who can see it: Everyone / Players only

   Submitting sends to the existing POST route. On success the list updates from the feed the server sends back. On error the server's message is shown.

**Who sees what:** Entirely decided by the backend. The page shows exactly what `loadTournamentActivity` returns for the logged-in viewer and never filters, adds or invents items. If the activity lookup fails or isn't switched on yet, both sections are hidden and the rest of the page works as before.

**How it's built:**
- Display pieces (announcement card, feed list) are added to the shared tournament UI kit (`components/platform/tournament-site`), using the kit's theme colors and styles so they match each tournament's branding.
- The Post Announcement form is a separate small client component outside the kit, because the kit is display-only and never makes network calls.
- The organizer preview uses the same rendering, so preview and public never differ.

**Not included:** C4 / live scoring event types (the parser already skips them), editing or deleting announcements, notifications, and any schema or permission change.

**Done means:**
- A visitor sees only everyone-announcements.
- A player sees players-only ones too.
- A `viewer` member does not see players-only ones.
- Only commissioners and admins see Post Announcement, and posting shows the new item straight away.
- Tests, typecheck, lint and the build pass, including a browser check of each role against the fake database.

### Round: Tournament Home — logged-in app (spec 2026-09-30, approved and built 2026-09-30; not yet in production — needs `platform_activity.sql` for announcements/activity)

**What it is:** The logged-in "fantasy league" screen for a tournament's players and commissioners. It is a **new** screen. `/t/<tournament>/<year>` stays the public website and is not changed. Visual starting point: Figma "The Maroon — Full App Screens" → Tournament / Home (node 23:629), in the Sleeper-inspired Maroon app system:
- deep maroon, layered dark surfaces
- the tournament's colors as accents
- compact sports-app density
- no SaaS cards, pill clutter or neon

**Address:** `/play/<tournament>/<year>`, with tabs at `/play/<tournament>/<year>/matches`, `/leaderboard`, `/players` and `/more`. Logged-out visitors go to `/login`. Who may open it comes from the existing public-site access rule (`loadPublicTournament`: the tournament is published, and private tournaments are members only). The UI adds no role checks of its own. The Maroon (founding tournament) is untouched, since the public-site rule already excludes it.

**Home screen, top to bottom:**
1. **Identity header:**
   - tournament name, year and team colors
   - the team score row appears only when real scores exist
   - before C4 there are no real scores, so it shows the teams with "Scoring opens with live play" and no numbers
2. **Your Match** (the main focus):
   - real: the next round from the saved schedule (round/session name, format, course, date, start time in the tournament's timezone)
   - holding state: "Pairings have not been posted yet." instead of partner, opponents, tee group or live status
   - no fake pairings or scores
3. **Tournament areas:** Matches · Leaderboard · Players · More (quick links).
4. **Commissioner announcements:**
   - real, from `loadTournamentActivity`, newest first
   - "Players only" tag where it applies
   - **Post Announcement** appears only when `viewer.canPostAnnouncement` is true
   - it opens a compact form that posts to the existing POST route, then shows the returned feed
5. **Tournament activity:** real automatic events (published, players/teams/schedule changes), newest first. Visibility is exactly what the backend returns.
6. **Bottom navigation:** Home · Matches · Leaderboard · Players · More.

**Tabs:**
- **Matches:** real round schedule, with pairings in the holding state.
- **Leaderboard:** holding state ("Scores appear once live scoring opens.").
- **Players:** real roster by team.
- **More:** the public website link, schedule and courses.

**Real vs holding:**
- Real: name, year, branding, teams, roster, courses, rounds/schedule, announcements, activity, posting rights.
- Holding until C4: team scores, pairings, partner/opponents, live status, leaderboard.

**Changes outside the new files:** `components/nav/SiteChrome.tsx` gets one line so `/play/...` shows no Maroon website header (the same treatment `/t/` already gets).

**Not included:** C4, live scoring, and any schema, authorization or public-site change.

**Done means:**
- Every screen renders for a logged-in player, and logged-out visitors are redirected to log in.
- Announcements and activity match what the backend allows each role to see, and Post Announcement is only visible when allowed.
- Tests, typecheck, lint and build pass, plus a browser check of each role against the fake database.
- Committed on its own.

## Tournament Theme & Personalization System

### Rule: how visual design is decided (revised 2026-10-01)

- **Who owns what:**
  - The tournament engine and database own the data and the truth.
  - The running local app is the visual review surface:
    - `/dev/play` for the tournament UI
    - `/` and the main app routes for the platform UI
  - Figma is a reference and is no longer the primary authority. (This replaces the 2026-09-30 "Figma is the source of truth" rule.)
- **Existing production styling is legacy.** It doesn't define the design system. Keeping live appearance during a migration is a safety choice, not a design decision.
- **New UI:**
  - Uses semantic theme tokens and shared components.
  - Adds no tournament-specific hardcoded colors without a written reason.

**Theme roles.** Every tournament has **Primary**, **Secondary** and **Accent**. Team events add one color per team. These are meanings, not fixed colors.
- **Primary:** the main identity. Branded surfaces, primary actions, selected states.
- **Secondary:** supporting contrast. Secondary surfaces and alternate treatments.
- **Accent:** emphasis only. Highlights, live states, key stats, leaderboard emphasis. Never the dominant color.
- **Team colors:** competition identity only. Match cards, team indicators, score bars, team labels, broadcast team graphics. They never replace the tournament theme.

**Default theme vs. The Maroon preset.** These are two separate things, and The Maroon is **not** the universal fallback.

| | Primary | Secondary | Accent | Teams |
|---|---|---|---|---|
| **System default** (provisional, until a proper Default/Neutral theme is designed) | `#1f2937` | `#ffffff` | `#9ca3af` | none |
| **The Maroon preset** (from the Figma variables, 2026-09-30) | `#500001` maroon | `#f7f4ee` cream | `#d6a75c` gold | Team Maroon `#500001`, Team White `#f7f4ee` |

- These values exist only in `lib/theme/tournamentTheme.ts`.
- Related Figma primitives, not used yet: `neutral/0` `#FFFFFF`, `neutral/1000` `#090507`.

**Token names (they match the Figma names):**

| Figma | Code (TS) | CSS variable |
|---|---|---|
| theme/primary · secondary · accent | `theme.primary` · `.secondary` · `.accent` | `--theme-primary` · `--theme-secondary` · `--theme-accent` |
| theme/text/on-primary · on-secondary · on-accent | `theme.textOnPrimary` · `.textOnSecondary` · `.textOnAccent` | `--theme-on-primary` · `--theme-on-secondary` · `--theme-on-accent` |
| competition/team-1 · team-2 | `competition.team1` · `.team2` (from `teams[0]`, `teams[1]`) | `--competition-team-1` · `--competition-team-2` (`-3`… for more teams) |
| competition/text/on-team-1 · on-team-2 | `competition.textOnTeam1` · `.textOnTeam2` | `--competition-on-team-1` · `--competition-on-team-2` |

Tailwind utilities on top of the variables: `bg-theme-primary`, `text-theme-on-primary`, `bg-team-1`, `text-team-on-1`, etc.

**Contrast:** `readableTextOn(background)` picks black or white text, whichever has the higher WCAG contrast ratio against the background. Every "text-on" color comes from it.

**Typography debt:**
- Figma uses DM Sans (interface) and Instrument Serif (display).
- Production uses Spectral and Barlow / Barlow Condensed.
- Moving over is a later step (see the migration order).

**What I found (inspection, 2026-09-30):**
- **No schema change is needed.**
  - `tournaments.branding` (JSON: `primary`, `secondary`, `accent`, `logoUrl`) holds the tournament colors.
  - `edition_teams.color` holds one color per team, with no two-team limit.
  - Individual events have 0 teams.
- **The Maroon's database row** is still seeded with the old values: secondary `#fbf8f1`, accent `#b8945a`, and the White team `#fbf8f1`.
- **Competing theme logic:**
  - `components/platform/tournament-site/theme.ts`: its own contrast helper, fallback `#193c52`.
  - `lib/platform/publicSite.ts`: fallback `#1f2937` / `#f7f7f4` / `#9ca3af`.
  - `lib/platform/readiness.ts`: fallback `#1f2937` / `#ffffff` / `#9ca3af`.
  - `components/platform/play/PlayShell.tsx`: falls back to The Maroon (`#500001` / `#d6b85c`).
  - `MatchCard.tsx` and `TournamentHomeScreen.tsx`: team fallback `#3a1620`.
  - `MobileHome.module.css` and `JoinTournament.module.css`: their own color variables.
- **The founding site and Admin Center:**
  - About 1,250 `maroon-*`/`gold-*`/`cream-*` classes, plus about 450 raw hex values.
  - Its team type is `Team = "maroon" | "white"`.
  - All of this stays as it is (see "Not touched").

**Migration order (one step per commit; each step is reviewed in the local app):**
1. **Foundation** (this round, see below).
2. **Shared `Button` / `Badge`** move onto theme tokens. This includes setting the theme variables at the root.
3. **`/play`:**
   - `--play-*` become theme tokens.
   - Remove the Maroon fallback in `PlayShell` and the `#3a1620` team fallback.
4. **Platform pages:** clean up the hex values in `AccessRequests`, `MyTournaments`, `PlatformEntry`, `MobileHome`, `JoinTournament`, `CreateTournament`, the organizer dashboard and the draft workspace.
5. **Typography.**

**Not touched until a separate later phase:**
- The team model (`"maroon" | "white"` → team IDs).
- Legacy leaderboard, broadcast and domain logic.
- Founding Maroon site styling.
- Admin Center styling.

**Database:**
- `supabase/maroon_theme_colors.sql` updates The Maroon's row and its two teams to the preset colors. It's data only; there's no schema change.
- It is **prepared, not run.** Apply it only after the backup/restore and production migration process is approved.
- Once it's run, The Maroon's `/play` screens show the new cream/gold, because they read the row.

### Round: Theme Step 1 — foundation (spec 2026-09-30, approved 2026-10-01)

**What it is:** The shared theme engine. No intended visual change.

**Builds:**
- **`lib/theme/tournamentTheme.ts`** contains:
  - the types: `ThemeTeam`, `TournamentTheme`, `ResolvedTournamentTheme`
  - the presets: `SYSTEM_DEFAULT_THEME` (provisional neutral) and `MAROON_THEME_PRESET`
  - `isHexColor`, `relativeLuminance`, `contrastRatio`, `readableTextOn`
  - `resolveTournamentTheme(branding, teams)`: invalid or missing colors fall back to the system default; invalid team colors fall back to a neutral team grey
  - `themeCssVariables(resolved)`
- **Tests** in `lib/theme/tournamentTheme.test.ts`:
  - contrast for white, cream, maroon, gold, pale yellow and black
  - invalid hex
  - an individual event (no team variables)
  - 3 teams giving 3 team tokens
  - an unbranded tournament gets the system default, never The Maroon
  - the SQL file matches the Maroon preset
  - the default and preset hex values appear in no other app file
- **`app/globals.css`:** Tailwind aliases for the theme tokens. Nothing uses them yet.
- **Duplicated fallbacks removed where safe:**
  - `tournament-site/theme.ts`: `safeColor`, `luminance`, `readableText` and `themeVariables` keep their names but use the shared engine. Text colors come out the same as before.
  - `publicSite.ts` and `readiness.ts` use `SYSTEM_DEFAULT_THEME`. The only visible change: an unbranded public site's secondary color goes from `#f7f7f4` to `#ffffff`, as decided.
- **The prepared, unrun SQL file** above.

**Not in this step:**
- The `/play` files (that's Step 3).
- Button / Badge.
- Root-level CSS variables.
- Fonts.
- Any SQL run.

**Done means:**
- New and existing tests, typecheck, lint and build all pass.
- `/` and `/dev/play` render as before.
- Committed on its own.

### Round: Explore = the home page; merge the old Explore page into it (spec 2026-09-30, approved and built 2026-09-30)

**What it is:** The **Explore** button in the bottom menu now opens the main home page (`/`). Everything on the old Explore page (`/the-maroon`) moves onto the home page. Then the old page is deleted.

**Bottom menu (already built, not yet committed):** Explore → Tourneys → Pick'ems → Profile.
- Tourneys uses the new scoreboard icon.
- Pick'ems links to `/pickems`. That page doesn't exist yet, so it shows "page not found" for now.

**What moves onto the home page (`/`)**, added below what's already there:
1. **Explore filter row.** It currently has Discover · Courses · News. It becomes Discover · Courses · Equipment · Teaching · News, so all 4 categories have a button.
2. **My Tournaments button.** It sits next to the existing Create Tournament card area. It stays greyed out with "Coming soon", same as on the old page.
3. **"Beyond the scorecard" header**, followed by the **4 category cards** (Courses, Equipment, Teaching, News). Each card opens its sub-page, for example `/the-maroon/courses`.
4. **The 4 category sections** (the longer Courses / Equipment / Teaching / News blocks with their "Explore" links, the course guide and the archive link).
5. "Create Tournament" from the old page is **not** duplicated, because the home page already has it.

**Deleted:**
- The old Explore page, `app/the-maroon/page.tsx`. Going to `/the-maroon` will show "page not found".
- The sub-pages `/the-maroon/courses`, `/equipment`, `/teaching` and `/news` **stay**, along with their photo header and dropdown menu. Their "Home" menu link already goes to `/`.

**Links that pointed at `/the-maroon` now point at `/`:**
- the bottom-menu Explore button
- the footer's "About The Maroon"
- the platform header's "Explore The Maroon"
- the home page's "Explore The Maroon" button

The Explore button lights up on `/` and on any `/the-maroon/...` sub-page.

**Not included:** building the Pick'ems page or a real My Tournaments button, and any visual redesign. Moved pieces keep their current look.

**Done means:**
- Explore opens `/`.
- Every button and section from the old page appears on `/`.
- `/the-maroon` is gone, and its sub-pages still work.
- No links lead to the deleted page.
- Typecheck, lint and the bottom-menu tests pass, with tests updated for the new Explore link.
- I've checked it in the browser at phone width.

### Round: My Profile page (spec 2026-09-30, approved 2026-09-30, built — needs `supabase/platform_active_editions.sql` run in production)

**What it is:** The signed-in person's own profile page, laid out like the fantasy-app Account screenshot, in Maroon colors (dark maroon gradient instead of teal). It looks a lot like the player profile, but it's about *you*.

**Where it lives:**
- New page at `/profile`. Signed-in only. Signed-out visitors are sent to `/login`.
- The bottom-menu **Profile** button and the platform header's account icon now point to `/profile`. The Profile button lights up on `/profile`.
- `/account/choose` is unchanged. It's still the screen you land on right after logging in.

**Header:**
- Big round avatar: the player's photo if there is one, otherwise their initials.
- A **pencil** on the avatar. For players it opens the existing Edit My Bio page (`/portal/profile`), and admin still approves changes. Fans get no pencil.
- **Name**: the first one that exists out of `player_slots.full_name` (players), `profiles.display_name`, `profiles.username`, and the part of their email before the @.
- **"Member since Mon D, YYYY"**, from when the account was created.
- **Team badges**: Maroon and/or White, one for each team they've played on, from the 2024–26 rosters. Display only. There's no "Edit Flair" picker.
- **Gear** in the corner that opens `/settings`, which is still "Coming soon".

**Three tabs: Tournaments · Stats · About**
1. **Tournaments.**
   - An Active / Completed switch and two big counters: **# Active** and **# Played**.
   - **Active**: platform tournament years they're on the roster for whose last day (end date, else start date) hasn't passed yet. It uses the same filters as Past Tournaments: no test seasons, and customer tournaments only once they're published.
   - **Completed**: finished years. It combines the Maroon 2024–26 years they played (from the existing static rosters) with the platform's existing `list_my_past_editions()`. A year that shows up in both lists is shown only once.
   - Each row shows the tournament name, year, place and dates, and tapping it opens that year's public page.
   - Empty states: "No active tournaments" with a **Join a Tournament** link to `/tournaments/join`, and "No completed tournaments yet".
2. **Stats.** The same career numbers the player profile shows (scoring average, team points, total earned, skins), year by year, from `getPlayerStatsByYear`. Fans, or players with no stats, see "No stats yet."
3. **About.** Their approved bio: the static profile merged with approved edits. Empty: "No bio yet."

**Data:**
- No new tables.
- One new read-only database function, `list_my_active_editions(p_profile)`, in `supabase/platform_active_editions.sql`. It's built like `list_my_past_editions`:
  - It's called only by the server, with the session's own user id.
  - It returns display fields only.
  - It needs `platform_foundation.sql` run first, and it's safe to run more than once.
  - It must be run in Supabase before Active shows platform tournaments.
- If either platform function is missing or fails, its list is simply empty and the page still loads. Maroon years, stats and bio work without any SQL.

**Not included:** photo upload (its own round next), MM Coins balance, Edit Flair, and a real Settings page.

**Done means:**
- `/profile` renders all three tabs for a player and for a fan, checked in the browser at phone width.
- Signed-out visitors are sent to `/login`.
- The Profile button and the header icon go to `/profile`, and the Profile button lights up there.
- New tests cover:
  - the Active/Completed merge, including duplicates and empty lists
  - `list_my_active_editions`, which only returns your own rows, skips finished, test and unpublished years, and is denied to anon and authenticated callers
  - the bottom-menu link
- Typecheck, lint and existing tests pass.

### Round: Tourneys flow — Tourneys page → My Tournaments → Tournament Home (spec 2026-09-30, approved and built 2026-09-30)

**The flow this round builds:**

```
Open The Maroon → Main app (bottom menu: Explore | Tourneys | Pick'ems | Profile)
  → Tap Tourneys → Tourneys page
       [Create a Tournament] [Join a Tournament]
       [My Tournaments]
       Past Tournaments list
  → Tap My Tournaments → list of my tournaments
  → Tap "Maroon Masters 2027" → enter that tournament
  → Tournament Home (Home | Matches | Leaderboard | Players | More)
```

**1. Tourneys page restyle (`/tournaments/join`, opened by the Tourneys button):**
- **Whole page is maroon.** Its text and lines turn white or cream so they stay readable.
- **Two boxes side by side at the top**, under the "Tournaments" title. Both are short rounded maroon boxes with white letters and a white line-drawn golf icon.
  - **Create a Tournament** has a flag-on-a-green icon and opens `/tournaments/new`.
  - **Join a Tournament** has the scoreboard icon and is **not tappable yet**.
- **My Tournaments button** sits below the two boxes and spans their full width. It opens the new My Tournaments list (part 2).
- **The old long "Create Tournament" bar is removed.**
- **The paste-a-link box and the Past Tournaments list stay** and work the same; they're only recolored. Past Tournaments still opens each year's public site for now.

**2. New My Tournaments list (`/tournaments/mine`):**
- **Uses the same maroon look as the Tourneys page.** The Tourneys button stays lit on this page.
- **What it lists:** every tournament year the signed-in person is **playing in** that **hasn't finished yet** (current and upcoming).
  - "Playing in" means they're on that year's roster.
  - Commissioners are also players, so their tournaments show up the same way.
  - Finished years stay in Past Tournaments.
- **Each row** shows the tournament name, year, place and dates, for example "Maroon Masters 2027".
- **Tapping a row opens that year's Tournament Home**, `/play/<tournament>/<year>`. That's the already-built Home | Matches | Leaderboard | Players | More app.
- **Signed out:** "Log in to see your tournaments", with a Log In link.
- **Empty:** "You're not in any upcoming tournaments yet."
- **Error:** "We couldn't load your tournaments right now."
- **Name clash:** the organizer studio's own "My Tournaments" page at `/tournaments` (Continue Setup / Preview) is a different page and isn't changed.

**3. Data:** No new SQL. The list reuses `list_my_active_editions()`, which the My Profile round already added (`supabase/platform_active_editions.sql`, the same "unfinished roster years" rule). It works in production once that file is run.

**Not included (later rounds):**
- the past-tournament stats archive
- making Join a Tournament do anything
- any change to Tournament Home itself
- the organizer studio

**Done means:**
- Tourneys → My Tournaments → tap a tournament → Tournament Home works end to end.
- The Tourneys page is maroon, with the two boxes, the My Tournaments button and no old bar.
- The new list shows only current/upcoming roster years, and handles signed-out, empty and error states.
- Typecheck, lint and tests pass, including a test for the Tourneys-tab highlight on the new page.
- I've checked it in the browser at phone width.

### Round: Profile Stats tab — one table + the career stats page folded in (spec 2026-09-30, approved 2026-09-30, built)

**What it is:** A rework of the **Stats** tab on My Profile (`/profile`). It now holds everything from the website's player stats page (`/teams/stats/players/<player>`), so the profile doesn't link out.

**Top to bottom on the Stats tab:**
1. **The table starts right under the Tournaments | Stats | About tabs.** The extra gap above it goes away.
2. **The table is flipped.**
   - **Columns:** **Year**, **Event**, then one column for every stat we track. That's the full list from the website stats page:
     - Scoring Avg, Team Points, Earned, Skins
     - Putting Avg, Putts/Hole
     - Par 3, Par 4 and Par 5 Avg
     - GIR %, FIR %
     - 1-Putts, 3+ Putts, Up & Down %
     - Birdie-or-Better, Double-or-Worse
     - Bounce Back %, Fall Off %
     - Strokes Gained: Total, Off Tee, Approach, Around Green and Putting
   - **Rows:** one per tournament played, newest at the bottom. A new tournament simply adds a row.
   - **Total row** at the bottom, in gold:
     - **Counts are added up:** points, earnings, skins, 1-putts, 3+ putts, birdies and doubles.
     - **Averages and percentages show "—" in the total row.** Adding them up would give a wrong number, and this matches the website page today.
   - **Scrolling:** on a phone the table scrolls sideways. **Year and Event stay pinned** on the left so you always know which row you're on.
   - **Missing stats** show "—".
   - **Event** says "The Maroon Tournament" for each year, since that's the only tournament with stats so far.
3. **Under the table: "Performance at a glance."** This is the gold 5-point chart (Score, Fairways, Greens, Up & Down, Putting) plus the 4 tiles (Scoring avg, Career points, Fairways, Greens), moved over from the website stats page. They're restyled dark to match the profile.
4. **The "Full career stats" link is removed**, because it's all here now.

**Not changed:** the website's own player stats page keeps working for public visitors. Its numbers come from the same shared code, so both pages always agree.

**Not included:** stats for platform (non-Maroon) tournaments, which don't record stats yet.

**Done means:**
- The table is flipped as above, with a total row and pinned Year/Event.
- The chart and tiles sit under it.
- The link is gone.
- The website stats page is unchanged.
- Typecheck, lint and tests pass, including updated tests for the table data.
- I've checked it in the browser at phone width.

### Round: Bottom-menu page titles (owner request 2026-09-30, built)

- The four bottom-menu pages (Explore `/`, Tourneys `/tournaments/join`, Pick'ems `/pickems`, Profile `/profile`) use the platform top bar with only the ☰ menu and the account icon. There's no "The Maroon" wordmark (`PlatformHeader wordmark={false}`).
- Each page shows its own big title, in the Tourneys title style: **The Maroon** (replaces "The digital home for competitive golf."), **Tourneys** (was "Tournaments"), **Pick'ems** and **Profile**. On Profile, the person's name is now a smaller heading under the title.
- `/pickems` exists as an all-maroon page with only its title, for now.
- Every other page keeps its current header.

### Round: Maroon migration Phase 2 — read-only Maroon adapter (spec 2026-09-30, approved and built 2026-09-30; check: `npx tsx scripts/compare-maroon-adapter.ts`)

**Background:** The Maroon Tournament is moving into the new tournament app (`/play/the-maroon-tournament/<year>`) in layers, without touching the old code. The full inventory, migration matrix and owner decisions are in `docs/maroon-legacy-migration-inventory.md`. C1 (`platform_foundation.sql`) is now run in production.

**What it is:** One new "translator" file. It reads The Maroon's real data through the functions the old site already uses, and reshapes it into the same format the new tournament app reads for every tournament (`TournamentSiteData`). Nothing on screen changes in this round. Showing it in `/play` is Phase 3/4.

**Where the data comes from (read-only, Supabase + the existing history files, never the Google Sheet):**
- **Name, short name, colors, dates, place, timezone:** the tournament and edition rows C1 created (`the-maroon-tournament`).
- **Matches, team points, individual leaderboard, roster:** `getSeasonTournament(year)`, the same function the old site uses. It reads the 2024–2026 history files and Supabase for 2027 on.
- **Courses and rounds:** the same venue/schedule readers the old schedule page uses.
- **Player names:** the old site's name lookup, so every name matches the old pages exactly.

**How it maps:**
- **Teams:** Team Maroon and Team White. Points are shown only once at least one match has a result, so 2027 never shows a fake 0–0.
- **Matches:** Maroon players on one side, White on the other, with format, tee time, status and result. The result is built only from data that exists ("3&2", "1 UP", "Halved"). If an old match has no margin saved, it says only who won and never invents one.
- **Rounds:** same round labels as the old schedule (`formatRoundLabel`), so 2025's Round INDI and 2026's renumbering stay exactly as they are today.
- **Archive-only matches** (like 2024's Round 7 slot) stay hidden, same as the old public pages.
- **Leaderboard:** same order and ties as the old leaderboard; scores shown as "-3", "E", "+2".
- **Missing data** (for example 2027 before pairings) is left empty, so the app shows its normal "not posted yet" messages.

**Not included:**
- any change to `/play`, My Tournaments, the old pages, the old database tables or any SQL
- scorecards, fantasy, wagers, broadcast, handicaps (later phases)
- anything that saves data

**Done means:**
- New `lib/platform/maroonAdapter.ts` (the pure translation) and `maroonAdapterServer.ts` (the data reads), with unit tests for teams, matches, results, ties, round labels, hidden archive matches and empty years.
- A read-only check script compares the translator's output with the old site for 2024, 2025, 2026 and 2027: same team points, same match count and results, same leaderboard order, same roster. It must match 100%.
- No file in the old Maroon code is changed (checked with `git diff`).
- Typecheck, lint and tests pass.

### Round: Create Tournament page with format tiers (spec 2026-09-30, approved 2026-09-30)

**What it is:** A new page at `/tournaments/create` that sits in front of the tournament survey (`/tournaments/new`). The home page's Create Tournament card, the Tourneys "Create a Tournament" box, and the ☰ menu's Create Tournament link all go here now.

**Look:** the same as Tourneys: dark maroon, the icon-only top bar, and the bottom menu (the Tourneys tab stays lit).
- **Top half:** "Your Next Tournament Starts Here" in big white serif, and under it "Pick the format that's right for your group" in Barlow, in gold.
- **Bottom half:** three swipeable frosted-glass price boxes. Each has an icon in a circle, a small label, a big name and a gold price line:

| Icon | Label | Name | Price line |
|---|---|---|---|
| person | Tier 1 | Individual | Free during beta |
| swords | Tier 2 | Match Play | Free during beta |
| trophy | Tier 3 | Individual + Match Play | Free during beta |

**Tapping a box** opens `/tournaments/new?tier=<individual|match-play|individual-match-play>`. The survey then shows a small header with the pick, e.g. "MATCH PLAY · Free during beta". An unknown tier, or none, shows no header and the survey works as before.

**Not included:**
- charging money (the spec's "no hard-coded pricing" rule stands: the "Free during beta" line is a placeholder)
- saving the tier with the tournament
- changing the survey's questions (match play still needs two teams in the survey)

**Done means:**
- The page renders as above at phone width.
- Each box opens the survey with the right small header.
- The three Create links point to the new page.
- There are tests for the tier list and links.
- Typecheck, lint and existing tests pass.
- I've checked it in the browser with screenshots.

### Round: Maroon migration Phase 3 — The Maroon Tournament in My Tournaments and /play (spec 2026-09-30, approved and built 2026-09-30; needs `platform_active_editions.sql` in production)

**What it is:** The Maroon Tournament shows up in Tourneys → My Tournaments, and tapping it opens `/play/the-maroon-tournament/<year>` with its real data, using the Phase 2 translator. The old site stays exactly as it is, and no old routes are redirected.

**1. My Tournaments (`/tournaments/mine`):**
- **Who sees The Maroon Tournament:** a signed-in person whose account owns a player (the player slot they claimed) **and** that player is on that year's roster in Admin Center (`live_roster`). Both are read live, so later roster changes and new sign-ups show up right away. The one-time copy C1 made (`edition_roster`) is not used for The Maroon.
- **Which years:** years that haven't finished yet. The end date is the locked dates in Admin Center if set, otherwise the edition's own. A year with no dates yet counts as upcoming. The test season (2034) never shows.
- **The row:** "The Maroon Tournament 2027", with the locked venue and dates when Admin Center has them.
- **Tapping it opens `/play/the-maroon-tournament/2027`** (it used to go to the old `/website`).
- Other tournaments' rows work exactly as before.

**2. Tournament Home (`/play/the-maroon-tournament/<year>`):**
- **Signed in only**, the same as every tournament's home. Anyone signed in can open it, because the same information is already public on the old site.
- **Home, Matches, Leaderboard and Players** show the translator's real data: teams, roster, rounds, courses, matches, points, leaderboard and the final result for finished years.
- **Not wired yet (Phase 4):** the announcements/activity feed (hidden), "your match", the commissioner link, and links from More to the old scorecards, fantasy, wagers and broadcast. The website link goes to the old site's home (`/website`).
- A year with no edition, or the test season, shows "not found".

**Not included:**
- any change to the old Maroon pages, tables, scoring or Admin Center
- any change to the Tournament Home screens' look (only the data loader changes)
- My Profile's "Active" list (it still links The Maroon to `/website`)

**Production step:** My Tournaments needs `supabase/platform_active_editions.sql` run in Supabase. It's one read-only function; without it, the page shows its error message.

**Done means:**
- Signed in as a player on the 2027 roster: Tourneys → My Tournaments shows The Maroon Tournament 2027, and tapping it opens its Tournament Home with the real roster, rounds and courses.
- `/play/the-maroon-tournament/2026` shows the real 2026 matches, 17–16 points and leaderboard.
- Unit tests for who sees the row, finished/test years and the link. The Phase 2 check script still matches.
- No old Maroon file is changed. Typecheck, lint and tests pass.

### Round: Login lands on Profile (owner request 2026-09-30, built)

- Logging in always goes to `/profile`. That includes a signed-out person tapping Profile, who is sent to Log In and then comes back to their profile.
- Login no longer opens the `/account/choose` screen or The Maroon Tournament's pages. The Maroon Tournament is reached from Tourneys.
- `/account/choose` still works if someone opens it directly.

### Round: Maroon migration Phase 4 — read-only Maroon features in /play (spec 2026-09-30, approved and built 2026-09-30)

**What it is:** More of The Maroon Tournament inside `/play/the-maroon-tournament/<year>`, all read-only from the old system. Every action stays on the old pages. No SQL, no C4, no redirects, no writes. Maroon logic stays in `lib/platform/legacyTournaments.ts` and the adapter files.

- **Your Match (Home):** the signed-in player's own match from Admin Center's posted matchups: partner, opponents, format, round, course, tee time, live or final. Shown only when certain: their one live match, else their one earliest scheduled match. Anything ambiguous shows nothing.
- **Tee times:** live-year tee times are shown in the tournament's timezone (the adapter reads the raw time). Old pages are unchanged.
- **More → Admin Center:** only for Admin Center hosts, using Admin Center's own host check (`requireHost`). Players and platform admins who aren't hosts don't see it.
- **More → Tournament features:** links to the old pages.
  - **Active season:** Live scoring, Round videos and Skins (players the portal accepts, via `requirePlayer`), plus Fantasy, Wagers, Watch Live and Broadcast.
  - **Past years:** only that year's own pages: Results & scorecards, My scorecards, Teams.
  - **Any year:** Career stats, for players.
- **More → History:** the earlier Maroon seasons the viewer may enter.
- **Tourneys → Past Tournaments and Profile (Active/Completed):** Maroon years the viewer played open `/play/the-maroon-tournament/<year>` instead of `/website`, read live (history files for 2024–2026, Admin Center roster after).
- **Activity/announcements:** stay hidden for The Maroon. The platform activity functions refuse legacy tournaments and aren't in production. Enabling them needs a separate approved SQL round.

### Round: Main-app navigation cleanup (owner request 2026-10-01, built)

The Maroon app is the front door. The main navigation is Explore · Tourneys · Pick'ems · Profile. Tournaments are entered from Tourneys → My Tournaments.
- **☰ menu:** the "The Maroon Tournament" link to `/website` is removed (`/website` itself stays), and "My Tournaments" now opens the player list `/tournaments/mine` (the organizer studio `/tournaments` stays).
- **Explore:**
  - The disabled "My Tournaments · Coming soon" button is removed.
  - "Already part of the club? Log In" shows only to signed-out visitors.
- **My Tournaments (`/tournaments/mine`):** uses the icon-only top bar like the four tabs. Its back link says "Tourneys".
- **`/account/choose` is retired:** signed-in visitors are sent to `/profile`, and signed-out visitors to Log In. The Portal, Scoring and Website pages are unchanged.
- **Left as is:** Edit Bio (`/portal/profile`), and Explore's article links to `/schedule` and `/history`.
- **Tests:**
  - `scripts/test-main-nav-browser.mjs` (`npm run test:browser:nav`)
  - `scripts/test-mobile-home-browser.mjs`, updated for this navigation

### Round: Golf Trip Home — layout only (spec 2026-10-01, awaiting approval)

**What it is:** the page a trip organizer lands on right after finishing the Golf Trip questionnaire. This round builds the look and structure only — no saving, no database, no changes to the questionnaire logic.

**Who uses it:** the organizer who just created the trip (later: everyone on the trip).

**Route:** `/golf-trips/trip` (one page for now; there is no saved trip id yet). It reads the questionnaire answers already kept in this browser tab (`readGolfTripDraft`) so the real trip name, destination, dates and rounds show. Empty answers show a friendly placeholder ("Not set yet").

**Look:** all dark maroon (maroon-900, no lighter reds) with cream text. **No top nav bar.**
- **Header:** the trip name, big, at the top. Destination + dates in small text under it.
- **Tab selector** under the name — 5 tabs: **Home · Players · Team · Venue · Info**. Home is selected by default. Switching tabs happens on the page (no page reload).

**Home tab** — a stack of section cards, each with a title, a short summary from the questionnaire where we have it, and an empty state where we don't:
1. Travel — dates + destination
2. Stay — empty state ("Add where you're staying")
3. Golf — the planned rounds (day, date, course)
4. Transportation — empty state
5. Tournament — "Yes / No / Not sure yet" from the Format step
6. Travelers — the organizer's name; empty state for the rest
7. Itinerary — one row per trip day
8. Expenses — empty state
9. Photos — empty state

**Players / Team / Venue / Info tabs:** a simple "Coming soon" card each for now.

**Files:**
- `app/golf-trips/trip/page.tsx` (new page)
- `components/platform/GolfTripHome.tsx` (header, tabs, section cards)
- `components/platform/GolfTripHome.module.css` (styles)
- The questionnaire's Travel step is a placeholder with no Next button, so it is **not** linked to the new page this round (that changes when the Travel step is built).

**Not in this round:** saving the trip, editing sections, real Players/Team/Venue/Info content, photo upload, expense math.

**Done means:** `/golf-trips/trip` loads on phone and desktop with no errors, shows the trip name and the 5 tabs, all 9 Home sections render with real answers or empty states, tabs switch, and type-check + lint pass.

### Round: Golf Trip Home dev preview (owner request 2026-10-01, built)

- `/dev/tournament` shows Golf Trip Home (the page after the questionnaire) filled with made-up answers (`lib/platform/golfTripPreviewFixture.ts`), so it can be reviewed without signing up or filling the questionnaire.
- Development only: 404 unless running `npm run dev`. No login, no database reads or writes, no auth changes.
- It renders the real `GolfTripHome` component (given the fixture through a `preview` prop), so style changes carry over to `/golf-trips/trip`.

### Golf Trip Integration Foundation (owner request 2026-10-01, built)

- **Provider architecture:** one registry (`PROVIDERS` in `lib/platform/tripIntegrations.ts`) — each provider has key, name, category, status (planned/configured/enabled/disabled), capabilities (search/import/sync/externalLink/navigation/oauth). The browser never calls a third party: page → our API route → `runIntegration()` in `lib/platform/tripIntegrationsServer.ts` → provider. Unimplemented providers return `NOT_CONFIGURED` (no fake data). Adding one later = write a handler, register it in `HANDLERS`, set its env keys.
- **External references:** every trip record carries `externalRef` (provider, externalId, externalUrl, sourceType manual/api/email/link, lastSyncedAt), or null when typed by hand.
- **Normalized locations:** one `TripLocation` (name, address, city, region, country, lat/lng, optional externalPlaceId). Map IDs are hints, never the identity.
- **Actions:** `ExternalAction` (type, label, url) drives buttons like Navigate / Call without provider-specific UI logic.
- **Categories:** flight, lodging, transportation, golf, place, maps, weather, email, calendar. **Manual entry** exists for every category users fill in; Google/Apple Maps and Waze work now as plain links.
- **Security:** integration keys are server-only env vars read in one file, never `NEXT_PUBLIC_`. OAuth tokens (Gmail/Calendar) need encrypted server-side storage in a table with no client read policy — not built; no tokens are stored anywhere yet.
- **Not implemented:** any real provider call, OAuth, Golf Trip record types/tables (Flight, Lodging, Transportation, Tee Time, Place) and itinerary mapping — deferred until the Golf Trip persistence schema (other tab) lands, then connected to it with "trip members only" RLS; the itinerary UI; email/calendar import.

### Golf Trip Persistence: Create Golf Trip (owner request 2026-10-01, built; SQL not yet run in production)

**Golf Trips are persisted entities.** The questionnaire draft (sessionStorage) is only the input. After Create Golf Trip, everything comes from Supabase.

**Canonical route:** `/golf-trips/[tripId]` is the one Golf Trip Home for a saved trip. It's the same page whether the trip was just created, refreshed, reopened later, or picked from My Trips. It's rebuilt from Supabase on every request and never reads the questionnaire draft.

**Re-entry point: My Trips.** My Trips on the Golf Trips page (`/golf-trips`) is the standard way back into a saved trip: Golf Trips → My Trips → pick a trip → `/golf-trips/[tripId]`.
- It lists the signed-in person's trips from `getUserGolfTrips()`, fresh on every visit, so a deleted trip simply disappears. Each row shows name, destination, dates, player count and Organizer/Member, and links to the canonical trip page (there's no other trip detail page).
- Trips that haven't ended (Chicago date) are under "Upcoming Trip", soonest first; ended ones are under "Past Trips", most recent first.
- Empty lists show "No upcoming trip yet." / "No past trips yet."; signed-out visitors see "Log in to see your trips."
- Getting there: the **Golf Trips** bottom tab on phones (shown on the trip page too), and **Golf Trips** in the ☰ menu on every page with the platform header (desktop has no bottom tabs).

**Core relationship:** Golf Trip → members → rounds → future trip-owned systems. `golf_trips.id` (the trip ID) is the central identifier: flights, lodging, transportation, activities, restaurants, courses, teams, pairings, tournament links and per-traveler info will each be their own table with a `golf_trip_id` reference. None are built.

- **Flow:** Questionnaire → Review → Create Golf Trip → `POST /api/golf-trips` → `create_golf_trip` → trip ID → `/golf-trips/<id>`.
- **Tables (`supabase/golf_trips.sql`):**
  - `golf_trips`: name, destination, start/end dates, expected traveler count, golf days, planned rounds, the four planning answers (`includes_tournament`, `lodging_plan`, `flight_plan`, `transportation_plan`, each `yes`/`no`/`undecided`), `status` (`planning`), `created_by`, and an empty `tournament_id` for attaching a real tournament later.
  - `golf_trip_members`: the organizer and the members (`role` = `organizer` / `member`). `profile_id` is optional so travelers without accounts fit later. Its `id` is the traveler identity future per-traveler info can point at.
  - `golf_trip_rounds`: one row per round (day, date, typed course name).
  - Members and rounds are removed with their trip (`on delete cascade`).
- **Writes:** only `create_golf_trip(profile, input)`, called by the server after `lib/platform/golfTripCreate.ts` validates the answers. It is all or nothing. The browser sends a request ID kept in the draft, so a double tap, a retry or Back → Create again returns the same trip. Changing any answer (a step's Next) starts a new request ID.
- **Reads (`lib/platform/golfTripsServer.ts`, server only, user ID from the session).** These two functions are the shared server-side access layer for saved Golf Trips. Other tabs and features (My Trips, Trip Settings, Delete Trip, future trip modules) should use them rather than calling the database functions directly:
  - `getGolfTrip(tripId)` returns the trip, its members and rounds, plus `viewer` (`role`, `isOrganizer`, `memberId`) for the signed-in person. It returns `signed-out` or `not-found` otherwise; a stranger gets the same `not-found` as a missing trip.
  - `getUserGolfTrips()` lists every trip the signed-in person is on, soonest first: ID, name, destination, start/end dates, status, expected traveler count, member count, and their role. It's the data for My Trips. The selector UI is built elsewhere.
- **RLS:** members can read their trip's rows. Nobody can insert/update/delete directly. `create_golf_trip`, `get_golf_trip` and `list_my_golf_trips` are callable only by the server.
- **Review page:** "Creating your trip…" while saving, with the button locked. Errors show in plain words and the answers stay in place.
- **Login return:** not supported today. `LoginForm` always goes to `/profile`, and `/login` reads no return parameter. The cleanest later fix is `/login?next=<path>`, with `LoginForm` accepting only same-site paths (starting with `/`, not `//`) and falling back to `/profile`. Review's "Log in" link and `/golf-trips/[tripId]`'s sign-in redirect would pass `next`. Not built.
- **Old `/golf-trips/trip`:**
  - It's the pre-persistence draft view. Nothing in the app links to it except its own `/golf-trips/trip/settings` page, and no test suite uses it (only the temporary screenshot script `_tmp-shot-trip.mjs` points at it).
  - It shares only the `GolfTripHome` component, which `/golf-trips/[tripId]` and `/dev/tournament` also use.
  - It's obsolete for the product and safe to remove once the Golf Trip design/settings work stops using it. Removal means deleting `app/golf-trips/trip/` and its `SiteChrome` entry; `GolfTripHome`'s draft fallback can then go too. Not removed yet.
- **Delete Trip is handled separately (another tab)** and is not part of this work.
- **Tests:**
  - `lib/platform/golfTripCreate.test.ts`: validation, all-or-nothing, double tap, members-only, RLS, trip list, organizer/member.
  - `scripts/test-golf-trip-create-browser.mjs` (`npm run test:browser:golf-trip`, after `next build`): create, double tap, refresh, reopen, members-only, signed-out.
- **Not built:** Edit Trip, invitations, role management, destination map fields, cover photo, course search, and any flight/lodging/transportation/team/tournament records.

### Round: Trip Settings + Delete Trip (owner request 2026-10-01, built)

- The settings wheel on Golf Trip Home opens Trip Settings (`/golf-trips/<id>/settings`; preview `/dev/tournament/settings`, `?as=traveler` for the non-organizer view). Title "Trip Settings" on the left; the organizer gets a General / Organizer selector in the trip selector's style; everyone else sees General only.
- **Organizer → Delete Trip:** simple confirm (Cancel / Delete). Deletes the trip, its members and rounds; players' accounts are never touched. Then goes to `/golf-trips`.
- **Backend:** `delete_golf_trip(p_profile, p_trip)` in `supabase/golf_trips.sql` (organizer only, server-only grant) and `DELETE /api/golf-trips/<id>`. Until the SQL is run, Delete shows "Deleting golf trips isn't switched on yet." The preview never deletes anything.
- **Architecture rule — what deleting a trip may touch:** Deleting a Golf Trip may delete trip-owned organizational data, memberships, scheduled rounds and live event data. It must never delete finalized player historical rounds or finalized player statistics.
  - Today it deletes exactly: the `golf_trips` row, its `golf_trip_members` rows and its `golf_trip_rounds` rows (planned rounds: day, date, typed course name; no scores). Nothing else in the database references golf trips.
  - It never deletes: `profiles` (player accounts), an attached tournament (`golf_trips.tournament_id` points from the trip to the tournament, so the tournament and anything under it stays), or any Maroon/tournament scores, results or history.
  - For future tables: trip-owned planning/live tables may use `golf_trip_id … on delete cascade`. Permanent player-history tables (finalized rounds, stats) must **not** cascade from `golf_trips`, `golf_trip_members` or `golf_trip_rounds`: no foreign key to them, or `on delete set null`, and they keep their own copy of what they need (player profile id, date, course, scores).
  - Separate path, not Delete Trip: `golf_trips.created_by → profiles on delete cascade` means deleting an organizer's **account** deletes the trips they created (and those trips' members and rounds). Still no player history today; revisit before history tables exist.
- **Role rename migration:** the first version of `golf_trips.sql` (commit `a43dc14`) used role `traveler`. The file now renames any `traveler` rows to `member` and swaps the rule/default every time it runs, so the whole file is safe to run on a fresh database, on one that ran an older version, and again later.

### Round: Golf Trip destination (Google Places) + Weather card on Home (spec 2026-10-01; Phase 1 approved, built and verified 2026-10-01; Phase 2 (NWS weather card) approved and built 2026-10-01)

**What it is:** on the questionnaire's first step, the organizer picks the destination from Google Places suggestions, and the trip saves that place's coordinates. Golf Trip Home then uses the saved coordinates to show a live Weather card from the National Weather Service (NWS). This is the only weather plan; it replaces the earlier Open-Meteo plan.

**Who uses it:** the organizer (picking the destination on `/golf-trips/new`); everyone on the trip (seeing the Weather card on `/golf-trips/[tripId]`).

**Source of truth:** `golf_trips` only. `tournaments` and `tournament_editions` are not touched.

**Flow:** Google Places destination → saved `golf_trips` latitude/longitude → NWS weather service → normalized `WeatherData` → Weather card on Golf Trip Home.

**Provider rule:** Google-specific code lives only in `lib/platform/location/providers/googlePlaces.ts`; NWS-specific code lives only in `lib/platform/weather/providers/nws.ts`. Everything else uses our own types (`PlaceSuggestion`, `PlaceLocation`, `WeatherData`), so either provider can be swapped later without touching pages or components. The browser never calls Google or NWS directly.

#### Phase 1 — Location foundation (build and check this first; no weather code until it works)

**Database (in `supabase/golf_trips.sql`, additive, safe to re-run):**
```sql
alter table public.golf_trips
  add column if not exists latitude  double precision check (latitude  between -90  and 90),
  add column if not exists longitude double precision check (longitude between -180 and 180),
  add column if not exists external_place_id text check (external_place_id is null or length(external_place_id) <= 300);
alter table public.golf_trips drop constraint if exists golf_trips_coordinates_pair;
alter table public.golf_trips add constraint golf_trips_coordinates_pair
  check ((latitude is null) = (longitude is null));   -- both coordinates or neither
```
- `destination` stays as it is: still required, and still the text shown everywhere.
- All three new columns are optional. A trip typed by hand (no suggestion picked, or Google unavailable) still saves, just without coordinates.
- `create_golf_trip` (same file, `create or replace`) also writes `latitude`, `longitude`, `external_place_id` from its input when present.
- Reads need no SQL change: `get_golf_trip` already returns every `golf_trips` column.
- No timezone column (NWS gives times with their own offset; nothing in this round needs it).
- Not run in production until the owner runs it (like the rest of `golf_trips.sql`).

**Destination search on `/golf-trips/new`:**
- The Destination field becomes a search box. After 3+ letters (short pause between keystrokes), our server asks Google Places (New) Autocomplete and shows up to 5 suggestions under the field.
- Picking one fills the field with the place's name (for example "Pinehurst, NC, USA"). Our server then asks Google Place Details for that place's coordinates, and three hidden answers are kept in the draft: `destinationPlaceId`, `destinationLatitude`, `destinationLongitude`.
- Typing over a picked destination clears those three hidden answers. The organizer can still type a destination without picking one; it saves with no coordinates.
- If Google isn't configured or fails, the field behaves exactly like today's plain text box (no error shown).
- One Google "session token" is shared by the searches and the final pick, so Google bills them as one lookup.
- Server routes: `GET /api/places/autocomplete?q=…&session=…` (suggestions, `app/api/places/autocomplete/route.ts`) and `GET /api/places/details?placeId=…&session=…` (name + coordinates, `app/api/places/details/route.ts`). Both go through `lib/platform/location/locationService.ts`, which is the only code that reads `GOOGLE_PLACES_API_KEY`. The key never reaches the browser. No key → both routes answer "not configured" and the field stays plain text.
- Create: `golfTripPayloadFromBody` checks the three hidden answers (place ID ≤ 300 characters; latitude/longitude real numbers in range; all three or none) and sends them to `create_golf_trip`. Bad or partial values are dropped, never an error.

**Google Places key:** `GOOGLE_PLACES_API_KEY` (server-only, never `NEXT_PUBLIC_`). It needs Google Cloud → APIs & Services → enable **Places API (New)**, billing on, the key restricted to Places API (New), and a daily request cap set as a cost guard. `google-places` in `lib/platform/tripIntegrations.ts` already lists this key, so it shows as "configured" once the key is set.

#### Phase 2 — Weather card (only after Phase 1 works)

**Weather layer (`lib/platform/weather/`):**
- `types.ts`: our `WeatherData` = `temperature`, `temperatureUnit` ("F"/"C"), `condition`, `high`, `low`, `precipitationChance`, `windSpeed`, `windDirection`, `updatedAt` (each may be `null` except unit and `updatedAt`), plus the result shape `{ status: "ok", weather } | { status: "no-location" } | { status: "unavailable" }`.
- `weatherService.ts`: `getTripWeather(latitude, longitude)`. Returns `no-location` when coordinates are missing; otherwise it asks the provider. Any error, timeout or unexpected reply → `unavailable`. It never throws.
- `providers/nws.ts`: the only file that knows NWS.
  1. `GET https://api.weather.gov/points/{lat},{lng}` (coordinates rounded to 4 decimals, NWS's own limit).
  2. From that reply, use `properties.forecast` and `properties.forecastHourly` as given (never building the grid URL ourselves).
  3. Current temperature, condition, wind and rain chance come from the first hourly period. High and low come from the daily forecast: the next daytime period's temperature is the high, the next night period's is the low.
  4. Every reply is checked before use; missing fields become `null`.
  - Every request sends `User-Agent: The Maroon App (<NWS_CONTACT>)` and `Accept: application/geo+json`, with a 5-second timeout.
  - NWS covers the US only. Outside the US, `/points` answers 404 and the card shows "Weather unavailable".

**Cache (exact strategy):**
- Uses Next.js's built-in server fetch cache, the same way `app/api/instagram-reels/route.ts` already does. Each NWS request is saved once on the server under its exact URL and shared by every visitor and every trip at that location.
- `/points/{lat},{lng}`: kept 24 hours (`next: { revalidate: 86400 }`). The forecast grid for a spot almost never changes.
- `forecast` and `forecastHourly`: kept 30 minutes (`next: { revalidate: 1800 }`).
- Because the URL contains the rounded coordinates, the cache is per location: 50 people opening the same trip in 30 minutes cause at most one NWS forecast request. After 30 minutes, the next visitor gets the saved copy immediately while a fresh one is fetched in the background.
- Failed replies (anything but 200) are not cached (Next.js 16.3.5 only stores status-200 fetch replies), so a short NWS outage doesn't stick for 30 minutes.
- No database table and no weather history are stored.

**Weather card on Golf Trip Home (`/golf-trips/[tripId]` only):**
- The page (server) loads the trip with `getGolfTrip`, calls `getTripWeather(trip.latitude, trip.longitude)`, and passes the result into `GolfTripHome` as an optional `weather` prop. The weather call is wrapped so a failure can never stop the page from loading.
- One **Weather** card, placed right after the Travel card, using the existing `Card` / `Empty` look. It shows:
  ```
  WEATHER
  Pinehurst, NC          ← the trip's destination text
  72°
  Partly Cloudy
  High 78° · Low 61°
  Rain 20%
  Wind SW 8 mph
  ```
  Lines with no data are left out.
- No coordinates → "Weather unavailable". NWS error or timeout → "Forecast temporarily unavailable".
- The `/dev/tournament` preview and the old `/golf-trips/trip` draft page pass no `weather`, so they show no Weather card.

**Env vars (`.env.example`):** `GOOGLE_PLACES_API_KEY` (Phase 1, uncommented with setup notes). `NWS_CONTACT` (Phase 2, a website or email NWS can reach us at, for the User-Agent; if blank, the User-Agent is just "The Maroon App"). The unused `WEATHER_API_KEY` placeholder is removed.

**Files:**
- Phase 1, new: `lib/platform/location/types.ts`, `lib/platform/location/locationService.ts`, `lib/platform/location/providers/googlePlaces.ts`, `lib/platform/location/googlePlaces.test.ts`, `components/platform/DestinationSearch.tsx`, `app/api/places/autocomplete/route.ts`, `app/api/places/details/route.ts`
- Phase 1, changed: `supabase/golf_trips.sql`, `lib/platform/golfTripCreate.ts` (+ `.test.ts`), `app/golf-trips/new/page.tsx`, `components/platform/CreateTournament.module.css` (suggestion list), `lib/platform/tripIntegrations.ts` (weather entry → NWS, no key), `.env.example`; `scripts/test-golf-trip-create-browser.mjs` only if the new field breaks it
- Phase 2, new: `lib/platform/weather/types.ts`, `lib/platform/weather/weatherService.ts`, `lib/platform/weather/providers/nws.ts`, `lib/platform/weather/nws.test.ts`
- Phase 2, changed: `app/golf-trips/[tripId]/page.tsx`, `components/platform/GolfTripHome.tsx`, `components/platform/GolfTripHome.module.css`

**Not in this round:** course-specific weather, weather alerts, notifications, historical weather, Google Weather, a Weather tab, storing weather in the database, a timezone column, editing the destination after creation, adding coordinates to existing trips (they show "Weather unavailable"), any Home redesign.

**Done means:**
- Phase 1: picking a suggestion and creating the trip saves destination, latitude, longitude and place ID. Typing by hand, or no Google key, still creates the trip with them empty. Create tests (valid, partial, out-of-range, missing) pass.
- Phase 2: Golf Trip Home shows the card for a trip with coordinates, "Weather unavailable" without them, and "Forecast temporarily unavailable" when NWS fails, with no page error in any case. NWS parsing tests (good reply, missing fields, 404, timeout) pass.
- Both: `npm test`, type-check and lint pass; checked on phone and desktop width.

### Round: Desktop path back to Golf Trips (owner request 2026-10-01, built)

- **My Trips (`/golf-trips`) is the standard re-entry point** for saved trips: phones reach it from the Golf Trips bottom tab.
- **Desktop saved-trip pages provide a direct path back to Golf Trips:** at 1024px and wider (where the bottom tabs are hidden), `/golf-trips/<id>` shows a small "← Golf Trips" link above the trip name. Below 1024px it is hidden and the bottom tab is the way back. The `/dev/tournament` preview shows it too; the old draft view `/golf-trips/trip` does not.
- No other change to Golf Trip Home's design, trip loading, settings or delete.

### Round: Golf tab — Leaderboard / Match / Overview slides (owner request 2026-10-01, approved and built)

**What it is:** the Golf tab on Golf Trip Home gets a Sleeper-style sub-menu: a row of 3 pills — **Leaderboard · Match · Overview** — under the main Home/Golf/Venue/Info tabs. Tapping a pill (or swiping left/right on a phone) slides to that page.

**Who uses it:** everyone on the trip, on `/golf-trips/[tripId]` and the `/dev/tournament` preview.

**This round is look only:**
- Leaderboard opens first.
- Each slide shows one card with its title and "Coming soon".
- Same dark maroon + cream look as the rest of Golf Trip Home.
- No new data, no Supabase, no scoring.

**Files:** `components/platform/GolfTripHome.tsx`, `components/platform/GolfTripHome.module.css`.

**Not in this round:** real leaderboard, match or overview content; any change to the Home, Venue or Info tabs.

**Done means:** on the Golf tab, the 3 pills show, tapping each one slides to its page, swiping works on phone, Leaderboard is selected first; checked on phone and desktop width; type-check and lint pass.

### Round: Golf tab — Match slide, Sleeper look (owner request 2026-10-01, approved and built)

- The Match slide copies the layout of Sleeper's fantasy Match screen, translated to golf, on the Golf Trip Home maroon.
- **Top card:** two teams (initials circle, win % bar, team points, name, handle, record), maroon logo in the middle; a strip with avg score and fairways hit %; holes left per side and one dot per round (current round highlighted).
- **Lineup:** "‹ Round 2 ›" switcher (look only), then one row per match: golfer vs golfer, score to par each, a colored M1/M2/… badge in the middle, "HCP · Thru" and tee time + course under each name.
- No chat drawer (the trip header already has chat).
- **Made-up data, `/dev/tournament` only** (`lib/platform/golfTripPreviewFixture.ts`, passed as a new `previewMatch` prop). Saved trips (`/golf-trips/[tripId]`) and `/golf-trips/trip` keep "Coming soon" on Match.
- Files: `components/platform/GolfTripMatch.tsx` + `.module.css` (new), `GolfTripHome.tsx`, `golfTripPreviewFixture.ts`, `app/dev/tournament/page.tsx`.

### Round: Golf tab — Leaderboard slide (owner request 2026-10-01, built)

- Same as the Match slide (same top card, holes left + round dots, "Lineup ‹ Round 2 ›"), but each row is **one golfer**: colored position badge (1, 2, T3…), golfer name / HCP · Thru / tee time + course, score on the right. 8 rows (double Match's 4).
- Made-up data, `/dev/tournament` only (`leaderboard` in `GOLF_MATCH_PREVIEW`); saved trips keep "Coming soon".

### Round: Golf tab layout change (owner request 2026-10-01, built)

- Golf tab order is now: holes left + round dots → team matchup card → **Leaderboard · Match · Overview** tabs (same words-and-underline style as Home · Golf · Venue · Info, replacing the pills) → that slide's "Lineup ‹ Round 2 ›" + rows.
- The dots row and team card are shared above the tabs, so they stay put while the slides below change (Overview shows them too).
- Leaderboard position boxes: small (30px) cream boxes with maroon numbers.
- (follow-up) "holes left" text removed everywhere; the round dots show on Match and Overview only, not Leaderboard.
- (follow-up) The round dots are now small cream ovals tucked just under the team card (Match and Overview, not Leaderboard). The current one widens to read "Match 2"; no glow. They take no space, so the card and the Leaderboard · Match · Overview tabs sit in exactly the same spot on every slide.
- (follow-up) Leaderboard has a header row with a line under it: **PLAYER** (over the names), then **TOT** (whole-trip score), **THRU** (holes played this round) and **TDY** (this round's score), each over its own column. "Thru" was taken out of the name line since it has its own column now. Made-up totals added to the preview data; the two golfers who haven't started are now ranked 7 and 8 by total.
- (follow-up) Leaderboard: "‹ Round 2 ›" removed (Match keeps it). Non-handicap events: nothing in that spot. Handicap events: a small **GROSS / NET** switch there. NET shows net TOT and TDY, re-ranks by net total, and adds an **HCP** column left of TOT (so "HCP 6" leaves the line under the name). Preview data is a handicap event (`handicap: true`) with made-up net scores.

### Round: Golf Trip Info — Travel: Flights, manual entry (spec 2026-10-01, approved 2026-10-01)

**What it is:** each traveler types in their own flights for a Golf Trip (getting there, heading home, and any connections). Saved per trip and per traveler. All manual: no flight API, no lookup, no live status, no booking links. The table already has empty columns for a future flight-data provider, so adding one later doesn't change the screens.

**Who uses it:** any signed-in member of the trip, for their own flights only. Nobody else sees them in this round (not even the organizer), because confirmation numbers are personal. Sharing arrival times with the group is a later round.

**Where it shows (keeps the current Golf Trip navigation and look):**
- **Info tab:** the **Flights** card takes the **Savings** card's slot (first card in the swipeable row, same white-card style; owner decision 2026-10-01):
  - title "Flights"
  - the next flight, e.g. "AA 1234 · DFW → RDU", with its departure date/time
  - a small note under it, e.g. "2 getting there · 1 heading home", or "Add your flights" when none are saved
  - tapping it opens the Flights page
- **Flights page** `/golf-trips/<id>/flights` (same pattern as Trip Settings: back arrow, small title, maroon page): this is the travel summary plus the editor.
  - Two groups: **Getting There** and **Heading Home**. Each flight is a card: airline + flight number, DEP → ARR airport codes, departure and arrival date/time, confirmation number and notes if set, and **Edit** / **Delete**.
  - Connections are just more flights in the same group, listed in departure order.
  - **Add flight** opens a short form: Getting There / Heading Home, Airline, Flight number, From (airport code), To (airport code), Departure date + time, Arrival date + time, Confirmation number (optional), Notes (optional). Save / Cancel. Edit uses the same form.
- The `/dev/tournament` preview shows the Flights card with made-up flights (no saving).

**Rules (checked in the browser for the Save button, and again on the server and in the database):**
- Airline: 1–60 characters. Flight number: letters/digits, 1–8 characters, saved in capitals (e.g. "AA1234").
- Airports: 3-letter airport codes (DFW, RDU), saved in capitals, and From ≠ To.
- Times are the **local times printed on the ticket** at each airport. They're saved without a timezone (a westbound flight can "land before it leaves"), so arrival isn't required to be after departure. No timezone automation.
- Confirmation number: up to 12 letters/digits. Notes: up to 500 characters.
- Up to 20 flights per traveler per trip.

**Database (`supabase/golf_trip_flights.sql`, new, additive, safe to re-run; prerequisite `golf_trips.sql`):**
```sql
create table if not exists public.golf_trip_flights (
  id uuid primary key default gen_random_uuid(),
  golf_trip_id uuid not null references public.golf_trips(id) on delete cascade,
  member_id uuid not null references public.golf_trip_members(id) on delete cascade,  -- whose flight
  direction text not null check (direction in ('arrival', 'return')),                   -- Getting There / Heading Home
  airline text not null check (length(trim(airline)) between 1 and 60),
  flight_number text not null check (flight_number ~ '^[A-Z0-9]{1,8}$'),
  departure_airport text not null check (departure_airport ~ '^[A-Z]{3}$'),
  arrival_airport text not null check (arrival_airport ~ '^[A-Z]{3}$'),
  departure_local timestamp not null,   -- local wall-clock time at the departure airport
  arrival_local timestamp not null,     -- local wall-clock time at the arrival airport
  confirmation_number text check (confirmation_number ~ '^[A-Z0-9]{1,12}$'),
  notes text check (length(notes) <= 500),
  -- Reserved for a future flight-data provider. Always empty / 'manual' in this round.
  source text not null default 'manual' check (source in ('manual', 'provider')),
  provider text,
  provider_flight_id text,
  live_status text,
  departure_terminal text, departure_gate text,
  arrival_terminal text, arrival_gate text,
  estimated_departure timestamptz,
  estimated_arrival timestamptz,
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (departure_airport <> arrival_airport)
);
create index if not exists golf_trip_flights_member_idx on public.golf_trip_flights (member_id, departure_local);
```
- Belongs to a trip **member** (`golf_trip_members.id`), not straight to an account, so a traveler who hasn't signed up yet can have flights added later. Removing a member or deleting the trip removes their flights (trip-owned data, per the Golf Trip deletion rule).
- Same safety pattern as `golf_trips.sql`: RLS on, a member can read only their own rows, no direct writes. All writes go through three server-only functions called with the signed-in user's id:
  - `list_my_golf_trip_flights(p_profile, p_trip)`: your flights on this trip (null if you aren't a member).
  - `save_golf_trip_flight(p_profile, p_trip, p_flight jsonb)`: adds a flight, or updates one when `p_flight.id` is one of yours. Re-checks every rule and the 20-flight limit. Never touches the reserved provider columns.
  - `delete_golf_trip_flight(p_profile, p_flight)`: yours only; returns false otherwise.
- Future provider: it fills `provider`, `provider_flight_id`, status, terminals, gates, estimates and `last_synced_at`, and sets `source = 'provider'`. The flight card just shows the extra fields when they exist; the form and the manual fields stay the same.

**Server routes:** `POST /api/golf-trips/<id>/flights` (add or edit) and `DELETE /api/golf-trips/<id>/flights/<flightId>`. Signed-in members only; a stranger gets the same "not found" as a missing trip.

**Files:**
- New:
  - `supabase/golf_trip_flights.sql`
  - `lib/platform/golfTripFlights.ts` (types, checks, row parsing, grouping, "next flight" summary)
  - `lib/platform/golfTripFlights.test.ts` (rules + the SQL in the practice database)
  - `app/api/golf-trips/[tripId]/flights/route.ts`
  - `app/api/golf-trips/[tripId]/flights/[flightId]/route.ts`
  - `app/golf-trips/[tripId]/flights/page.tsx`
  - `components/platform/GolfTripFlights.tsx` + `GolfTripFlights.module.css`
- Changed:
  - `lib/platform/golfTripsServer.ts` (load my flights)
  - `app/golf-trips/[tripId]/page.tsx` (pass the flight summary and the Flights link)
  - `components/platform/GolfTripHome.tsx` + `GolfTripHome.module.css` (Flights card in the Info card row)
  - `lib/platform/golfTripPreviewFixture.ts` (made-up flights for the preview)
  - `scripts/fake-supabase.mjs` (load the new SQL file for browser tests)

**Not in this round:** any flight API or lookup, live status, booking links, airline/airport search lists, seeing other travelers' flights, organizer editing someone else's flights, timezone handling, changes to the Home tab's Travel/Transportation cards, lodging or rental cars.

**Done means:**
- A member can add, edit and delete their own flights (getting there, heading home, connections). They're still there after a refresh, and nobody else can see or change them.
- The Info tab's Flights card shows the next flight and the counts, or "Add your flights".
- Database tests cover: own-only reads, stranger blocked, bad codes/lengths refused, 20-flight limit, provider columns untouched, deleted trip removes flights.
- TypeScript, lint and tests pass; checked on phone and desktop width.

### Round: Settings → Sign Out (owner request 2026-10-02, built)

- The settings gear on Profile (and Settings in the account menu) opens `/settings`, which used to be "Coming soon".
- `/settings` now has an **Account** card: "Signed in as <email>" and a **Sign Out** button. It opens the existing "Are you sure?" popup (`SignOutConfirmDialog`, same as the account menu); Sign Out ends the session and goes to the home page.
- Signed-out visitors see "You're not signed in." and a **Log In** button instead.
- Files: `app/settings/page.tsx`, `components/settings/SignOutButton.tsx` (new). No other settings yet.

### Round: Golf Trips page — money-app dashboard look (owner request 2026-10-02, built)

Replaces the photo drop-down panel from earlier the same day. Modeled on the owner's money-app screenshot, in maroon instead of pink:
- **Whole page is maroon** (maroon-900; 2026-11-19 — the old maroon band and its "Your Next Golf Trip / Just Got Better" title were removed). Group headings are cream, "Import past trip" is gold. No top bar on phones; wide screens (1024px+, no bottom menu) keep the menu and account buttons see-through over the maroon.
- **Create a Golf Trip** is the big white card overlapping the band's bottom edge: small label "Plan something new", big "Create a Golf Trip", the course photo where the reference has its chart, then a "Start planning ›" row. The whole card is the link (sign-in prompt if signed out).
- **Join a Trip** is its own white card under it (stacked, no sliding).
- **Upcoming** and **Past Trips** replace the reference's account lists: small caps heading, then a white card of rows (rounded-square icon, trip name with destination · players · role, short dates on the right, ›). Empty: "No upcoming trip yet — Start +" (opens Create) / "No past trips yet". Signed out: one "Log in to see your trips — Log in ›" row.
- Light page background (#f3f0eb), white cards with soft shadows.
- Files: `app/golf-trips/page.tsx`, `app/golf-trips/page.module.css` (Join a Trip keeps using its classes), `components/nav/SiteChrome.tsx`.

### Round: Golf Trip Info — My Info, group travel, joining, organizer assignments, self-building Itinerary (spec 2026-10-05, approved 2026-10-05; Step 1 built 2026-10-05)

**What it does / who uses it.** Trip members (players) and the trip organizer, on the Golf Trip's **Info** tab.
- **My Info** (Info → My Info): each player enters their own travel — flights, rental car / ride (driving, from where, seats), lodging, other bookings. Everything they add (or join, or get assigned) builds **their Itinerary** automatically, which also feeds the Home "what's next" cards.
- **Group travel** (inside My Info): see what everyone else is doing — who's on which flight (public info only: airline, flight number, route, departure/arrival times, terminal/gate when known; never confirmation numbers), who has a rental car or is driving, from where, and how many seats are open; who's staying where.
- **Joining:** whoever creates a ride (or other shareable plan) either **invites** people or leaves it **open to join**. Others tap **Request to join**; the **creator** accepts or declines. Accepted → it lands on the joiner's itinerary and a seat is used. Flights: **"I'm on this flight too"** links you to that flight (copies it to your info, shows you on it).
- **Organizer assignments:** the organizer creates an item (e.g. a dinner reservation found on Venue, a tee time) and a **Who's going?** pop-up (avatar + name for each player, plus "All players") assigns it. It appears on each chosen player's itinerary. Players can **opt out** of an organizer assignment ("Can't make it") — **except tee times**, which can't be opted out of.
- **Notifications:** join requests, accept / decline, and new assignments go to the bell's notification list.

**Decisions (owner, 2026-10-05):** creator approves joins (invite or open-to-join); others see public flight info only; opt-out allowed except tee times; Who's going shows avatar + name; requests and assignments notify; **build in dev first**.

**Tech / data (this round: dev only, no database).**
- Next.js / React / TypeScript, same as the rest of the Golf Trip. No new third-party services (Venue keeps its existing map).
- Data lives in a dev-only, in-memory **trip travel store** for the mock trip (mock players with avatars, flights, rides, lodging, reservations), shared across Home, Info and Venue while the page is open; resets on reload. Only the **Mock golf trip data** source has it — real trips and the Maroon data are unchanged.
- Models (in `lib/platform/`), shaped so they can become database tables later:
  - `TripMember` — id, name, avatar initials/color, role (organizer | player).
  - `TravelItem` — id, kind (flight | ride | lodging | dining | teeTime | other), title, details (public fields only), startsAt / endsAt (local trip time), place, createdBy, source (mine | organizer), joinPolicy (invite | open | none), seats (rides), optOutAllowed (false for tee times).
  - `TravelParticipant` — itemId, memberId, status (going | requested | invited | declined | optedOut).
  - `TripNotification` — id, to, kind (joinRequest | requestAccepted | requestDeclined | assigned | invited), itemId, from, createdAt, read.
- **Itinerary = derived**, never stored: for a member, every item where they're `going`, sorted by time (existing `golfTripItinerary` helpers).
- Pure logic (who's going, seats left, can join, can opt out, notifications to send) in plain functions with tests, separate from the screens.

**Screens / flows (dev preview, Golf Trip Active pages).**
1. **Info → My Info:** "My travel" (my items, Add button: Flight / Ride / Lodging / Other) and "The group" (everyone's flights, rides with seats open, lodging), each row with Request to join / I'm on this flight too where allowed.
2. **Add / edit item sheets** (reuse the existing action-sheet look): flight, ride (driving or rental, from, seats, invite people or open to join), lodging, other.
3. **Requests:** creator sees pending requests on the item (Accept / Decline); requester sees "Requested".
4. **Organizer:** "Add to itinerary" on Venue places / Info, then **Who's going?** (avatar + name list, All players); assigned players see it with **Can't make it** (hidden for tee times).
5. **Notifications** (bell): request / accept / decline / assigned / invited, tap to open the item.
6. **Itinerary + Home cards** come from the store, so adding, joining or being assigned immediately shows there.
7. A dev simulator condition to **view as** a mock player or the organizer, to test both sides.

**Built in steps (each one shippable and tested):**
- **Step 1:** store + models + My Info "My travel" with add / edit / delete; Itinerary and Home cards build from it.
- **Step 2:** "The group" view (public info only, seats left) + view-as simulator condition.
- **Step 3:** joining — rides (invite / open, request, accept / decline, seats) and "I'm on this flight too".
- **Step 4:** organizer assignments — Who's going? pop-up, opt-out (not for tee times), from Venue and Info.
- **Step 5:** notifications in the bell.
- **Later (separate spec):** real database tables + security rules, real-trip data, production SQL.

**Not in this round:** saving to the database, real trips, live flight status or lookups, booking links, payments / splitting costs, chat about items, email or push notifications.

**Done means (per step):** the flow works end to end in the dev preview as the organizer and as at least two mock players; logic has unit tests (join rules, seats, opt-out incl. tee-time lock, itinerary order, notifications); TypeScript, lint and tests pass; checked at phone width in the /dev simulator.

### Round: Golf Trip — Add sheet buttons + Save & Invite (owner request 2026-10-12, approved + built 2026-10-12 — dev preview, uncommitted)

**What it does / who uses it.** Trip members adding their own flight / ride / lodging / other plans can invite other trip members to it. Invited members see it on their itinerary and choose Decline or Accept, the same way rounds use Sit out / Play.

**Add / edit sheet (stays a pop-up sheet, same fields — used by Itinerary → Add and My Info → My travel):**
- Top row: **X** (top right) closes the sheet without saving. When adding, a **<** sits left of the title ("< Add flight") and goes back to the "Add to my travel" choices. When editing, there is no < (only X).
- Bottom buttons: **Save** (left, where Cancel was) saves it for me only. **Save & Invite** (right, where Save was) saves it, then opens **Invite people**.
- **Invite people:** the trip's other members (avatar + name) with checkboxes → **Send invites**. Skipping (X) still keeps the saved item, just with no invites. People already invited / going show as checked and can't be unticked here.
- Edit has the same two buttons, so I can invite more people later.

**Invited member's itinerary:**
- The item shows with an **"Invited by <name>"** label and **Decline** (red) / **Accept** (green) side by side in the box's top row, like Sit out / Play.
- **Accept** → normal itinerary item (shows "Going").
- **Decline** → stays on the itinerary, shrunk to its top row (like a sat-out round), and they can still tap Accept later. Decline asks "Decline this?" first.
- If the creator deletes the item, it disappears for everyone.

**Data (dev only, page memory, no database — same as the rest of trip travel).** Uses the existing `TravelParticipant` statuses: invites = `invited`, Accept = `going`, Decline = `declined`. New plain functions in `lib/platform/tripTravel.ts` with unit tests: `inviteToItem(travel, itemId, memberIds)`, `respondToInvite(travel, itemId, "accept" | "decline")`. `itineraryFor` also returns my `invited` and `declined` items, marked so the box can show the buttons. Only the creator can invite; you can't invite yourself or someone already on it.

**Not in this round:** bell notifications for invites, inviting from organizer items or tee times, a database / real trips, uninviting.

**Done means:** in the dev simulator, add a flight → Save & Invite → pick two mock players → view as one of them → item shows Invited with Decline / Accept → Decline shrinks it, Accept restores it; < goes back to the choices, X closes; Save alone invites no one; unit tests for invite / respond / itinerary pass; TypeScript, lint and tests pass; checked at phone width.

### Round: Golf course architecture cleanup — OpenGolf API as the one source of course data (spec 2026-10-06, awaiting approval)

**What it does / who uses it.** No new screens. Players and organizers using Explore → Courses, Trip Schedule, Competition, Itinerary and GPS get course info from one place (the OpenGolf API), and a round remembers *which* course by the API's id instead of a typed name.

**What exists today (traced 2026-10-06).**
1. **OpenGolf API** (`lib/platform/golfGps/providers/openGolf/`) — search (`/api/courses/search`) and course detail. Already cached by Next's server fetch cache.
2. **Maroon GPS course store** (`golf_courses` + child tables, `supabase/golf_course_data.sql`, run in the .env Supabase) — a saved copy of OpenGolf scorecard + OpenStreetMap shapes + Maroon-derived green targets. Today it is used for GPS **and** as a *first* source for course info: `/api/courses/<ref>` reads name / place / tees from it before OpenGolf. That is the duplicate source of truth.
3. **Legacy tournament Course Library** (`live_courses`, `course_library_*.sql`, Admin Center → Course Library, CSV import) — 29 files: live scoring, broadcast, handicap tracker, career stats, archived scorecards, wagers. Hand-entered rating / slope / hole pars / stroke index for The Maroon Tournament (production data). **No golf trip feature uses it.**
4. **Platform `edition_courses`** (Create Tournament / dashboard, typed courses) — not a golf trip feature either.
5. **Golf trip rounds** — `golf_trip_rounds.course_name` is free text from the creation questionnaire; the Trip Schedule picker (dev preview) keeps the picked course only in page memory; Competition / Itinerary / Games / Match read plain `course` name strings from preview fixtures.

**Changes (proposed).**
- **A. Course info = API only.** `/api/courses/<ref>` always builds name / place / par / tee sets from OpenGolf detail. The GPS store is asked only "is GPS ready for this ref / can it be prepared?". Remove the "library first" display branch in `coursePreview.ts` (+ its tests).
- **B. GPS store = GPS cache keyed by the OpenGolf ref.** One id everywhere: GPS opens with `GET /api/courses/<ref>/gps` (cache lookup by `open_golf` external id; no provider calls). Remove `/api/courses/library/<id>/gps` and stop sending `maroonCourseId` to the browser. Tables / functions unchanged (no SQL); internal names stay.
- **C. Rounds carry the API reference.** One shared round-course model in `lib/platform/`: `course: { ref, name, place, par } | null` (name/place = display label saved at pick time so the schedule still shows if the API is down — the ref is the truth) + Maroon-only settings `{ tees, teeTime, handicap }`. Trip Schedule's picker (UI unchanged) saves into it; Competition, Itinerary, Games and Match read the course name from the round instead of their own strings.
- **D. Database (owner runs, not run by Claude):** new `supabase/golf_trip_round_course.sql` adding `course_ref`, `tee_name`, `tee_time`, `handicap` to `golf_trip_rounds` (keeps `course_name` as the label).
- **Kept as-is:** OpenGolf + OpenStreetMap clients and their caches; GPS store + Prepare GPS (7-day retry, dedupe); the course picker UI; Explore UI; legacy tournament Course Library (3) and `edition_courses` (4) unless the owner says otherwise.

**Done means:** no screen reads course name / tees from the GPS store; GPS opens by ref; every golf trip round view reads its course from the round model; obsolete route / branch / tests removed; `tsc`, lint and unit tests pass; Explore → Courses, Trip Schedule picker and GPS checked in the dev simulator.

### Round: Organizer settings → History, first version (owner request 2026-10-06, built in dev preview)

**What it does / who uses it.** Any trip organizer can enter past trips (not only The Maroon): Organizer settings → **History** → Past Champions + Past Trips → a trip's **Leaderboard / Rounds / Players**.
- Add past trip: year, name, where, players (this trip's players, or add them by hand).
- Rounds: course from the course search (the API's `ref` is saved) or typed by name + par when the search can't find it; date played; each player's round total (18–200).
- Leaderboard is built from the totals (lowest total wins, T for ties; players missing a round listed after with "—"). Champion = outright leader, or the organizer's pick (ties, other formats).
- Data: dev only, page memory (`lib/platform/golfTripHistory.ts`, tested), one sample trip; resets on reload. No database yet.
- Not yet: hole-by-hole scorecards, spreadsheet import, team / match formats, saving to the database, showing History to players, moving The Maroon's existing archive into it.

### Round: Player rounds — one saved round per account, shown on the trip and the profile (spec 2026-10-06, approved 2026-10-06; Step 1 built 2026-10-06 — dev preview)

**What it does / who uses it.** Every player (account) gets one golf record, like a handicap app. A round played on a trip (later: a tournament, or logged in the handicap tracker) is saved **once, to the player's account**; the trip, its leaderboard, the player's **Profile → Rounds** and their handicap all read that same saved round.

**Owner decisions (2026-10-06):**
1. **Handicap:** a round counts automatically when it qualifies: 9 or 18 holes, an individual own-ball format, and a tee box with a known rating + slope. Scramble / alternate shot, or no rating, = listed as "not counted".
2. **Accounts required:** everyone needs an account to play, join a trip or play in a tournament. Every saved round belongs to an account (no guest rounds).
3. **History (past trips):** players stay typed names inside the trip. The organizer can later **link a name to an account**.
4. **Linking needs the player's OK:** the player gets a notification request ("Desert Classic wants to add 2 past rounds to your profile") → Accept (rounds appear) / Decline (nothing changes). Linked past rounds show as "Entered by organizer" and **don't count** toward handicap.
5. **Privacy:** Settings (the Profile gear → `/settings`) gets a **Privacy** card with **Public / Private** (new accounts start Private). Public: any signed-in user sees your Rounds + handicap. Private: only you see your Rounds, but people on the same trip / tournament still see your handicap index (games need it for strokes). Trip rounds always stay visible on the trip to its members.

**Data model — `PlayerRound` (one per account per round played):**
- `id`, `profileId` (owner), `source`: `trip` | `tournament` | `personal` | `history`, plus the source link (`tripId` + `tripRoundId`, or `historyTripId`).
- `datePlayed`, `course` { `ref` (course API id, null for a typed course), `name`, `place` } — the ref is the truth, name/place are the label saved at play time.
- `tee` { `name`, `rating`, `slope` } — a snapshot when submitted (null when the API has none), so a later course change never changes a past round.
- `holesPlayed` (9 | 18), `format`, `holes[]` { `number`, `par`, `strokes`, `putts`, `fairway`, `green` } (History rounds may have only a `total`), `total`.
- `countsForHandicap` + `differential` (computed when saved, from the rules in decision 1), `enteredBy`: `player` | `organizer`, `status`: `submitted` (locked).
- **Link requests** — `HistoryLinkRequest` { `historyTripId`, `playerName`, `profileId`, `status`: pending | accepted | declined }.
- **Privacy** — `roundsVisibility`: `public` | `private` per account.
- Handicap index = the existing WHS engine (`lib/handicap/whs.ts`) over the account's counting rounds.
- The existing handicap-tracker rounds (`handicap_rounds`, keyed by Maroon player slug) and Maroon archived scorecards keep showing in Profile → Rounds as they do now; moving them into `PlayerRound` is a later, separate step.

**Flows.**
- Trip → Scoring → **Submit & Save** → saves my `PlayerRound` (source trip) → trip leaderboard + Profile → Rounds + handicap update if it counts.
- Organizer settings → History → a past trip → Players → **Link to account** (pick an account) → pending request → the player's notifications → Accept / Decline.
- Settings → Privacy → Public / Private → changes what other people see on my profile.

**Built in steps.**
- **Step 1 (dev preview, no database):** an in-memory player-rounds store with mock accounts, shared across the dev trip and a dev profile; Trip Submit & Save writes to it; a dev Profile → Rounds + handicap read from it; Settings Privacy switch; History Link to account + Accept / Decline in notifications; a simulator "view as" mock account to test both sides. Pure logic (qualifies-for-handicap, differential, visibility, link requests) in plain tested functions.
- Step 1 notes: 9-hole rounds are saved but not counted until Step 2; link requests show in a Requests card on `/dev/profile` (no notification inbox yet). Try it: simulator → Golf Trip Active / Profile groups, "Signed in as …" conditions.
- **Step 2 (real database, separate approval):** a SQL file the owner runs (tables + security rules: owner-only writes, visibility rules above) and the server code to save / load.

**Not in this round:** moving old handicap / Maroon rounds into the new model, tournament (Maroon) live scoring writing player rounds, players editing their own submitted round (they never can; mistakes and discrepancies are fixed by the organizer override in the add-on below), guest players, posting to an official handicap service (GHIN).

**Done means (Step 1):** submitting a dev trip round shows it on the trip and in that mock account's Rounds; the handicap counts only qualifying rounds; Private hides Rounds from another mock account but not the handicap index for a trip-mate; a History link shows as a request and only Accept adds the rounds (marked "Entered by organizer", not counted); logic has unit tests; TypeScript, lint and tests pass; checked at localhost:3001/dev.

#### Add-on: Player & Attest, groups, round privacy, organizer overrides, live rounds, trip stats, submit animation (spec 2026-10-06, approved 2026-10-06; Step 1 built 2026-10-06 — dev preview, not committed)

Builds **on top of** the Player rounds plan above. Nothing above changes: `PlayerRound` stays the one locked, saved round per account, and everything still reads from it. This add-on covers how a round gets checked before it becomes a `PlayerRound`, and what happens after.

**Owner decisions (2026-10-06):**
1. **Player & Attest rule.** Every player keeps their own score and stats. One other player in the group is assigned to keep that same player's strokes (the attester). The player's strokes and the attester's strokes must match on every hole.
2. **Attesters are picked automatically** when a group's round is created: 2 players = 1 ↔ 2; 3 players = circle (1 attests 2, 2 attests 3, 3 attests 1); 4 players = two pairs (1 ↔ 2, 3 ↔ 4); 5 players = circle. In a competitive group (two sides, e.g. a fourball), each player is paired with someone on the other side, never a teammate. The organizer (or, for a personal round, whoever started it) can swap attesters until cards are submitted.
3. **Solo personal rounds** save normally, with no attester and no label.
4. **Only the player enters their stats** (putts, fairway, green, penalties). The attester enters strokes only.
5. **Matching unlocks Submit.** When the player's own strokes and what their attester entered for them match on all 18 holes: the player's name and total on the Card turn green, and **Submit & Save** lights up. Only the player presses it; the attester doesn't have to. The column a player keeps for someone else shows green / red but never blocks their own Submit (owner decision 2026-10-06).
6. **Submit & Save does two things:** (a) plays the full-screen submit animation; (b) saves the round as the player's `PlayerRound` (source trip / tournament / personal), which the trip or tournament leaderboard, stats and the player's profile all read.
7. **Submitted = locked.** Only the organizer can change it afterwards (decision 9).
8. **Players who can't agree:** the card simply can't be submitted.
9. **Organizer override (trips and tournaments, same rules).** The trip organizer (who is playing) or tournament organizer (who isn't) can change any hole on a submitted round in their event. A reason is required; every change goes in a permanent change log (old value, new value, who, when, reason). The player sees an "Edited by organizer" mark on that hole and can tap it to read the reason. The trip organizer may also change their **own** round, but those changes show in a log everyone on the trip can see. No override on personal rounds (no organizer).
10. **Push-through setting.** A new organizer setting, **Allow push-through**, off by default (trip Organizer settings; same setting for tournaments). When on, the organizer sees **Push through** on a card that can't be submitted, picks which score counts on each mismatched hole (player's or attester's) with a reason, and the card submits. Logged and marked like an override. Not available on personal rounds.
11. **Personal-round privacy.** Each personal ("just playing") round is **Public** or **Private**, chosen when the round is started; it starts matching the player's Privacy setting (decision 5 above). Others see a submitted personal round only when the profile is Public **and** that round is Public. You always see all your own rounds. While a personal round is being played, its group can see each other's cards (needed to attest). Trip and tournament rounds ignore this switch.
12. **Live rounds.** A trip round opens automatically on its scheduled date; the organizer can also tap **Start round** early or **End round** when everyone's done. The Scoring sheet only shows while a round is open (already built in the dev preview). Cards still in progress can be finished and submitted after the round ends.
13. **Groups for trips (for now).** Trips don't have groups yet, so each trip round's groups are made automatically from the trip's players, in order, in fours. A proper "set groups and tee times" organizer screen is a later round.
14. **Organizer-fixed rounds still count.** A round changed by an organizer override or push-through counts toward handicap like any other round (when it qualifies under decision 1 above).
15. **Players can remove a round from their own profile.** Removing it permanently takes it off that player's profile, stats and handicap (it no longer counts); it cannot be undone. Before removing, the player must confirm a warning that says exactly that: all of this round's data will be lost from their profile. The round stays on the trip (or tournament) and its leaderboard and stats.
16. **Submit animation (full screen, about 2–3 seconds).** After **Submit Score** in the "Are you sure?" box, a maroon screen fills the phone with the final score big (e.g. "78 · +6"), a checkmark and "Card submitted", then slides away to the locked Card.

**Data added (all new; nothing in `PlayerRound` is renamed or removed):**
- **`RoundGroup`**: the players playing one round together. `id`, `source` + source link (same as `PlayerRound`: trip + trip round, tournament round, or none for personal), `course` + `datePlayed` snapshot, `players[]` { `profileId`, `attesterProfileId` (null when solo) }, `startedBy`, `visibility` (personal only: public | private).
- **`LiveCard`**: one per player per group while the round is being played; becomes that player's `PlayerRound` on submit. `groupId`, `profileId`, `holes[]` { `number`, `strokes`, `putts`, `fairway`, `green`, `penalties` { `fairway`, `green` }, `attestStrokes` (written by the attester's phone) }.
- **`PlayerRound` gains:** `groupId` (null for History rounds), `holes[].penalties`, `visibility` (personal rounds only), `removedFromProfile` (decision 15), and `edits[]`, the change log { `hole`, `field`, `from`, `to`, `byProfileId`, `at`, `reason`, `kind`: override | pushThrough }.
- **Trip round state:** `open` / `closed` + `openedAt` / `closedAt` on the trip round, opened automatically on the play date or by the organizer.
- **Organizer setting:** `allowPushThrough` (trip; same for tournaments later), default off.

**Who can do what (enforced by the database in Step 2, not just the screen):** write your own `LiveCard` holes only while it's in progress and the round is open; write `attestStrokes` only on the card you're assigned to attest; submit only your own card, and the database re-checks 18 holes filled and matching before saving the `PlayerRound`; override / push-through only by that event's organizer; trip leaderboard + trip stats readable by the trip's members; personal rounds per decision 11; nothing for signed-out visitors.

**What shows where:**
- **Trip → Golf tab:** the leaderboard updates live from in-progress cards, shows F when finished and is official once submitted; tapping a player shows their card with any "Edited by organizer" marks; **Trip stats** (new): per-player totals across the trip's rounds (scoring average, putts, fairways %, greens %) plus a trip-wide row.
- **Tournament:** the same, once platform tournaments write `PlayerRound`s. The Maroon keeps its current live scoring (unchanged, as above).
- **Profile:** Rounds and Stats read `PlayerRound`, labeled Golf Trip · name, Tournament · name, or Just Playing; a round the player removed (decision 15) no longer shows there.

**Built in steps (same two-step pattern as above):**
- **Step 1 add-on (dev preview, no database):** groups + automatic attesters (pure, tested function); the second phone built in code (what a player enters for the person they attest is written onto that person's card as `attestStrokes`, and a card reads its attester's real entries, falling back to the simulator's stand-in until there are any; real two-phone testing comes later); green name/total + Submit lighting up on a full match; the submit animation; saving to the existing dev player-rounds store; trip stats from it; Start / End round; organizer override / push-through with the change log and marks.
- **Step 2 (real database, separate approval):** the add-on's tables and rules join the Step 2 SQL file the owner runs, plus the server code. Never run by Claude.
- **Step 2 attestation persistence (owner request 2026-10-08, built; `supabase/golf_trip_scoring.sql` not run yet):** `scoring_groups` / `scoring_group_players` (attester per player, permanent profile ids, playing order) / `hole_score_entries` (one row per golfer scored + golfer typing + hole; attester rows strokes only). Writes only through `save_trip_scoring_groups` and `save_hole_scores` (server, signed-in profile); assignments lock at the first entry. Saved trips (`/golf-trips/<id>`) show Scoring when a trip round is dated today (server date) and save as you type. Applied to Supabase 2026-10-08.
- **Step 3 live sync (owner request 2026-10-08, built; `supabase/golf_trip_scoring_realtime.sql` not run yet):** one Realtime subscription per playing group triggers a reload through the server (plus tab-return, reconnect and a 10 s poll); newest answer wins; matching colors and Submit only count while all my changes are saved and the connection is live; unsaved holes resend on reconnect. Not yet: saving Submit to `player_rounds`, organizer tools on real trips.
- **Step 4 offline scoring (owner request 2026-10-08, built; `supabase/golf_trip_scoring_offline.sql` not run yet):** every change is queued in IndexedDB (scoped to signed-in golfer + trip + round) before sending; ops have stable ids (retries apply once) and the server version they were based on (`save_hole_score_ops` answers conflict instead of overwriting); the route refuses ops queued under another account; my card and my attest column queue separately; Card shows Saved locally · Pending sync / Synced / Conflict (Keep mine / Use saved) / Verified / Submitted; Submit and verification wait for synced + live.
- **Step 5 permanent submission (owner request 2026-10-08, built; `supabase/golf_trip_scoring_submission.sql` not run yet):** `scorecard_submissions` (one per golfer per group) + `submit_trip_scorecard`, under the same group lock as score writes: own card only, all 18 complete (strokes, putts, fairway, green), attester matches every hole, card version unchanged; then `submitted_at` locks the card (save functions already refuse it, incl. late offline writes, which the phone keeps as rejected and stops sending). Idempotent. Card shows Submitted with a lock after refresh / sign-in / live update; Submit waits for the server and only celebrates on success.
- **Fix found by real-database tests (2026-10-09; `supabase/golf_trip_scoring_fix_groups.sql` not run yet):** `save_trip_scoring_groups` rejected every group (a shadowed `id` column in its membership check), so scoring could never start on a real trip. Fixed in `golf_trip_scoring.sql` and shipped as a one-function fix file.
- **Step 6 corrections (owner request 2026-10-09, built; `supabase/golf_trip_scoring_corrections.sql` not run yet):** golfer requests a correction to their own submitted card (holes + reason, one open request at a time); only the trip organizer approves / denies; pending and denied never unlock; approval reopens only that golfer and bumps their rows' versions (scores unchanged) so stale offline changes conflict; resubmission re-runs the full check and adds an immutable revision (history can't be edited or deleted directly). Card: Request Correction form, request status, organizer Approve / Deny list, submission history. Real-database tests: `lib/platform/tripScoringDatabase.test.ts` (PGlite).
- **Step 6 fixes, gaps 1–3 (owner request 2026-10-09, built; same SQL file, still not run):** (1) approval clears the attester's strokes on the approved holes; resubmission needs a fresh attestation on each, stamped by the database for that request (`hole_score_entries.correction_request_id`), so a leftover or stale number never counts. (2) While a correction is approved only its holes can be written, by golfer or attester, on every path: a trigger refuses anything else, `save_hole_score_ops` answers `locked` per hole (the phone keeps it and stops sending), and the older version-less `save_hole_scores` is refused for that card. (3) Nobody decides their own request; the organizer's own card is decided by their designated attester (`can_decide_scorecard_correction`, also behind each request's `canDecide`, so Approve / Deny only shows to who may decide). Not yet: gaps 4–7 (any-day corrections, a non-playing organizer, denial note, revision scores in history).
- **Step 6 finish, gaps 4–7 + review fixes (owner request 2026-10-09, built; same SQL file, still not run):**
  - **Any day (4):** `/golf-trips/<id>?round=<n>` opens a round already played, read-only (`loadPlayedTripRound`: no groups saved, nothing moves to today, the round keeps its date); the database refuses requests for rounds whose date hasn't come. Completed trips work the same.
  - **Organizer management (5):** Trip Settings → **Corrections** tab (everyone on a saved trip; organizers who aren't playing too): my played scorecards (links to their round), requests across the trip with golfer / round / holes / reason / time, Approve / Deny only where `canDecide`. `list_trip_corrections`; requests, reasons and snapshots are visible only to the golfer, their attester and the organizer (functions and RLS).
  - **Denial reasons (6):** Deny opens a reason box; required in the browser, the API, `decide_scorecard_correction` and a table constraint; the golfer sees who denied it and why; denied requests stay in the history.
  - **Snapshots (7):** Card → Submission history: each submission (number, time, who, the correction's reason) expands to its stored hole-by-hole snapshot; Current official vs Superseded; read-only.
  - **Fresh attestation (5A):** the attester's entry on a reopened hole must carry the open correction's id (the phone adds it only to entries made after approval); anything else, including Keep mine on an old entry, is answered `locked` and nothing is written. Normal Keep mine is unchanged.
  - **Locked holes on screen (5B):** with an open correction only its holes can be edited (my card, or my attest column for the golfer I attest, even after I've submitted my own); correctable holes have a gold ring and a status line; a refused change, or a new approval, snaps the card back to the saved values.
  - **Messages (5C):** a new `unattested` refusal ("Your attester hasn't re-attested hole … for this correction yet") is kept separate from the existing mismatch message.

**Not in this add-on:** a no-animation mode (all animations stay for now; that mode is built at the end), the "set groups and tee times" organizer screen, the screens for starting a personal round (the data is ready for it), The Maroon writing `PlayerRound`s, notifications for overrides.

**Done means (Step 1 add-on):** in the dev simulator, a trip group gets the right attesters for 2 / 3 / 4 players and for competitive groups; a full match turns the name and total green and lights Submit; a mismatch never does; Submit plays the animation and the round appears on the trip leaderboard, trip stats and the dev profile; an organizer override and a push-through show in the log with the mark on the hole; the organizer's own edits show in the trip-visible log; logic has unit tests; TypeScript, lint and tests pass; checked at localhost:3001/dev.

### Round: Golf Trip Home — the "Mom" section (spec 2026-10-06, approved; round 1 built locally — flight check-in + countdown)

**What it really is (owner, 2026-10-06).** The Mom section is the app's **notifications, shown live in the app** — a built-in notification "toast" with personality. Tone (owner, updated): **simple and friendly** — short, clear, helpful; not jokey.
- **One message at a time**, in our white/cream text, **up to two lines** (owner, updated). A notification may add a **small button** under it (e.g. **Check in**).
- **The Mom box** is a fixed space on Home: everything between the heading/weather and the top of the white box below, edge to edge. Its content (message or countdown) is always **centered horizontally and vertically**.
- **Buckets:** each kind of notification (e.g. flight check-in) has a bucket of approved lines; the app **randomly picks one line** from the bucket each time it shows it. Not every line has to get used.
- **No Mom advice active → a countdown** in the same spot, styled like the owner's flip-clock reference: four tiles in a row — **Days · Hours · Minutes · Seconds** — each a big two-digit number in its own tile (split down the middle like a flip clock) with the label under it, ticking every second. Our colors: dark maroon tiles, cream numbers, gold labels. It counts down to **7:00 AM on arrival day**; once the itinerary has anything on arrival day, it counts down to **the first item on arrival day** instead. When several are active, they rotate every **10 seconds**: the current one **fades out over 500 ms**, then the next **fades in over 500 ms**. One notification → no rotation.

**What it does / who uses it.** On the trip's Home tab, a small section sits in the gap under "Your trip to · City, ST" (+ dates and weather) and above the Live / Upcoming boxes. It shows friendly, helpful nudges ("Mom" advice) that change with what's happening on the trip — e.g. a flight tomorrow: "Don't forget to check in for your flight!" with a button straight to the airline's check-in. Every player sees the tips that apply to *their own* plans.

**Rules (owner's).**
- **Every message is written in the code and approved by the owner.** Nothing is generated, pulled from the internet or written by AI at runtime. Adding / changing a tip = a code change the owner signs off on.
- **Each tip has a condition** (when it shows) and can have **one button** (a link out, e.g. the airline's check-in page). Links only go to an approved list of official sites.
- **It's a living list:** new tips get added over time, one at a time, each approved first.

**How it's built (simple).**
- `lib/platform/momTips.ts` — the approved tip list. Each tip: `id`, the message text, an optional button (label + approved link), and a plain rule for when it shows, written against the trip data we already have (itinerary items, trip dates, "now"). One function `momTipsFor(trip, now)` returns the tips to show, most urgent first.
- `momTips.test.ts` — a test per tip: shows when it should, hidden when it shouldn't.
- Home shows the active notifications as a rotating stack (10 s each, 500 ms fade out then 500 ms fade in), styled to match the maroon header.
- Preview only for now: same dev trip data as the Itinerary; nothing saved; no notifications / texts / emails.

**First tip, for approval (only this one is built in round 1):**
1. **Flight check-in** — shows from 24 hours before a flight departs until it departs. **Approved bucket (owner, 2026-10-06), one picked at random:** *"Don't forget to check in for your flight to {airport}."* · *"Time to check in for {airline} {flight #}. It leaves at {time}."* Small **Check in** button at the end of the line. Push (later round): *"Check-in opens in 5 minutes."* Button: **Check in** → the airline's official check-in page, only for airlines on the approved list (American, Delta, United, Southwest to start — exact URLs verified before building). Unknown airline → the tip shows with no button.

2. **Next-round reminder (fallback)** — when there's no notification and no countdown (the trip is under way), the Mom box shows *"Next up is {course}"* with a sub heading *"{format} · Round {n} · {tee time}"* (format when known; tee time only if one is assigned to me). Nothing when no rounds are left. Approved by the owner 2026-10-06.

**Ideas for later (not built until approved one by one):** pack your clubs / sunscreen the night before; tee time in the morning → "Early night!"; rental car return today; weather (rain / heat) on a golf day; "Hydrate" on hot golf days.

**Push notifications (later round, same approved list).** The Mom tips double as push notifications: each tip can also have an approved **notification** — its own short, fun line and an exact send time worked out from the trip data. Same rules: written in code, owner-approved, one test each. First one planned: **24 hours 5 minutes before a flight** → *"5 min to check-in time! ✈️"* (exact wording to be approved). Building it needs the real push setup (permission prompt, device tokens, a scheduled sender) — a separate spec + approval before any of that.

**Not in this round:** sending push notifications (planned above), choosing a favorite airline app (deep links into installed apps), anything not on the approved list.

**Done means:** the flight check-in tip shows on Home only inside its 24-hour window, with the right airline's check-in button; tests for the window and the unknown-airline case pass; `tsc`, lint and tests pass; checked at phone width in the dev simulator.

### Round: Player rounds Step 2A — database foundation (spec 2026-10-06, approved and built 2026-10-06; `supabase/player_rounds.sql` not run yet)

**What it does / who uses it.** Signed-in players. This puts the "one saved round per account" model (Step 1, dev preview) into the real database with its security rules, plus a working **Settings → Privacy** switch and a **Rounds** list on the real Profile. Trips and History will save into it in later steps (2B trips, 2C History); nothing in the real app saves a round yet, so the list starts empty for everyone.

**Tech / data.**
- New `supabase/player_rounds.sql` (owner runs it — first in the .env Supabase, production later; Claude never runs SQL). Prerequisite: `schema.sql` (profiles). Not tied to `golf_trips.sql`, so it can run on its own.
- Table `player_rounds`: `id`, `profile_id` (→ profiles, deleted with the account), `source` (trip / tournament / personal / history), `source_key` (e.g. `trip:<trip id>:<round id>`; **unique per account**, so a round can only be saved once), `source_label` (e.g. the trip's name, kept even if the trip is deleted later), `date_played`, `course_ref` / `course_name` / `course_place`, `tee_name` / `tee_rating` / `tee_slope` (snapshot, may be empty), `holes_played` (9 / 18), `format`, `holes` (hole-by-hole list), `total`, `counts_for_handicap`, `not_counted_reason`, `differential`, `entered_by` (player / organizer), `created_at`.
- `profiles.rounds_visibility`: `public` / `private`, default **private**.
- Security: nobody reads or writes the table directly (row security on, no policies). The server calls database functions with the signed-in user's id, like Flights:
  - `save_player_round(profile, round)` — saves if new, otherwise returns the round already saved (locked after submit). It re-checks the rules: total = sum of the holes, a counted round must be the player's own with a rating + slope, and the differential must match the handicap formula.
  - `list_my_player_rounds(profile)` — my rounds, newest first.
  - `set_rounds_visibility(profile, visibility)` / reading it with the profile.
- Server code: `lib/platform/playerRoundsServer.ts` (list mine, save mine, read / set privacy), reusing Step 1's `buildPlayerRound` rules so the app and the database agree. If the SQL hasn't been run yet, pages show the empty state instead of an error.

**Screens.**
- **Settings → Privacy** card under Account: Public / Private with one plain sentence for each (same words as the dev preview). Saves straight away; shows an error if it couldn't save.
- **Profile → Rounds**: a "Golf rounds" list from `player_rounds` (course, date, where it came from, total, counts / not counted + why), shown under the existing handicap view for players who have one, or on its own for everyone else. Empty: "Rounds you play on golf trips will show here."
- The handicap index stays the existing one for now. Adding saved rounds into it comes with Step 2B, the first step that actually saves rounds (until then nobody has any).

**Who can see a profile's rounds:** today only you can open your own profile, so Step 2A stores the Public / Private choice and shows it in Settings. The rule (Public: anyone signed in; Private: only you, plus your handicap index for people you play with) is enforced when pages for viewing other players' profiles are built. The database never hands rounds to anyone else in 2A.

**Not in this step:** trips or History saving rounds, viewing other players' profiles, merging new rounds into the handicap index, moving the old handicap / Maroon rounds over, the 9-hole handicap rule.

**Done means:** the SQL runs cleanly twice in a row on a fresh database (PGlite test, like Flights); tests prove a round saves once, bad rounds are refused, one account can't read or save as another, and privacy defaults to private and can change; Settings → Privacy and Profile → Rounds work against the .env Supabase once the owner runs the SQL (and show the empty state before); TypeScript, lint and tests pass.

### Round: Profile identity foundation (owner request 2026-10-08, built; `supabase/profile_identity.sql` not run yet)

**Rule:** ACCOUNT (Supabase auth) = login only. PROFILE = the golfer and the source of truth for the person. Golf / product records point at the profile (`profile_id`), never at email, username, display name, `player_slug` or a team. Teams belong to a context (an edition roster, a trip), never to a profile.

- **profile_id = `profiles.id`.** It is already permanent and is both the primary key and a foreign key to `auth.users(id)`, so one account has exactly one profile, and "which profile does this account control?" is `profiles.id = auth.uid()`. No second id was added.
- `supabase/profile_identity.sql` (owner runs; checks existing data first and stops with a message if anything breaks the rules):
  - Unique `profiles.player_slug` and unique `player_slots.claimed_by`, so the legacy Maroon link is one-to-one.
  - Unique (`tournament_id`, `profile_id`) on `tournament_players` for linked players.
  - Column comments documenting the rule.
- Server helper `lib/profile/currentProfile.ts` (`getCurrentProfile()` → signed-out / no-profile / ok + `ProfileIdentity`) and `lib/profile/profileIdentity.ts` (`ProfileId`, `legacyMaroonPlayerSlug` marked as legacy compatibility). New code uses `profile.profileId`; Profile, Settings → Privacy and player rounds already do.
- Player rounds already reference `profiles(id)` (`player_rounds.profile_id`); only the wording changed from "account" to "profile".
- Not enforced in the database: that every account HAS a profile (signup creates both and removes the account if the profile insert fails). Dev database check 2026-10-08: 16 accounts, 14 profiles, 2 accounts with no profile (left alone; owner decides).
- Not in this step: profile UI redesign, public profiles, Maroon U, migrating Maroon history, refactoring older code that passes `user.id` (same value as `profile_id`) or reads `player_slug`.

### Round: Golf Trip membership identity (owner request 2026-10-08, built; `supabase/golf_trip_invitations.sql` not run yet)

**Rule:** profile → `golf_trip_members` → `golf_trip`. A member row is one profile's participation in one trip. Once it has a `profile_id`, that is the golfer; name / email on the row are only the invitation and a name snapshot.

- **Invitations (new):** the organizer invites a name + optional email. That creates the member row now (`profile_id` NULL, `pending`, `invite_token_hash`, `invited_by`). The invite link carries a random secret, and only its SHA-256 hash is stored. A signed-in golfer who opens the link and accepts gets their profile attached to that same row (`accepted`, `claimed_at`). The email is never used to find an account, and replies are the same either way, so there is no account enumeration.
- **SQL `supabase/golf_trip_invitations.sql`** (owner runs; checks existing data first):
  - Unique rules: one organizer row per trip, an email invited once per trip, one row per invite secret.
  - Trigger: a claimed row can't move to another profile.
  - Functions: `invite_golf_trip_member`, `get_golf_trip_invitation`, `accept_golf_trip_invitation` (safe to repeat), `remove_golf_trip_member` (organizer; cancels invites), `leave_golf_trip` (members).
- **Server / routes:** `lib/platform/golfTripsServer.ts` (now via `getCurrentProfile()`), `lib/platform/golfTripInvitations.ts`.
  - `POST /api/golf-trips/<id>/members`
  - `DELETE /api/golf-trips/<id>/members/<memberId>`
  - `POST /api/golf-trips/<id>/leave`
  - `GET` and `POST /api/golf-trips/invitations/<secret>`
  - Create / delete / flights routes now use the profile too.
- **Not built:** screens for inviting, the invite-link page, Accept / Decline buttons, Leave / Remove buttons, trip teams.
- **Teams (planned, not built):** a trip competition table plus a per-competition participant table (member → team / sitting out). Never `team_id` on `golf_trip_members`, never on profiles.

### Round: Golf Trip invites — usable end-to-end (owner request 2026-10-08, built; SQL re-runs pending)

- **Trip Settings:**
  - General (everyone): a **Members** card with names and badges (Organizer / Member / Invited / Declined), plus "N players · M invited".
  - Normal members also get **Leave trip**.
  - Organizer tab: **Members** with **Invite member** (name, optional email), which shows the invite link once with **Copy invite link**. Pending rows get **New invite link** and declined rows **Invite again**; both make a new link on the same row and kill the old one. **Cancel invite** and **Remove** have confirms. Then **Delete trip**.
- **Invite page `/golf-trips/invite/<secret>`:** a safe preview (trip, dates, place, "Cade invited John Smith"; never the email).
  - Signed out: **Log in** / **Create an account**, which return to the invite (`?next=`; only invite pages are allowed).
  - Signed in: **Accept** (profile attached to the same row, then on to the trip) or **Decline** (with confirm).
  - Other states: already in the trip, already accepted by someone else (no identity shown), and invalid link (cancelled / replaced / declined / unknown).
- **Decline** keeps the row as history (`declined`, `declined_at`, no profile) and clears the link's hash, so it can never be accepted later. Only the organizer re-opens it, with a new link.
- **Privacy:**
  - The server sends other members' emails to the organizer only (`membersForViewer` in `getGolfTrip`, used by the trip page and Trip Settings). The organizer's email no longer reaches members through the trip page either.
  - Members' rows can't be read directly from the browser (no grant or policy). `is_my_golf_trip_member()` keeps the Flights policy working.
- **Players** = accepted members with a profile (`acceptedMembers`; My Trips `memberCount` counts only those).
- **SQL (owner runs, in this order, all safe to re-run):** `golf_trips.sql` → `golf_trip_flights.sql` → `profile_identity.sql` → `golf_trip_invitations.sql`.
- **Tests:** `npm run test:browser:golf-trip-invite` (after `next build`). Note: `test:browser:golf-trip` (Create) was already failing before this step; it doesn't tap the Congratulations pop-up added on 2026-10-01.

### Round: Tournament player identity (owner request 2026-10-08, built; `supabase/tournament_player_identity.sql` not run yet)

**Model (kept as it already was; no schema reshuffle):**
- `profiles.id` is who the golfer is.
- `tournament_players.id` is their place in one tournament, kept across all its editions.
- `edition_roster` (key: edition + tournament player) is that player in one year, with `team_id` and handicap.
- `edition_teams.captain_player_id` is the captain of one year's team.
- `tournament_members` holds tournament roles and access (owner / organizer / player / viewer).
- Nothing about teams or captaincy is on profiles.

**Added:**
- `supabase/tournament_player_identity.sql`:
  - Organizer-added golfers stay `profile_id` NULL until they claim their place through an invite link (`invite_tournament_player`, `get_tournament_player_invitation`, `accept_tournament_player_invitation`; only a hash of the secret is stored). Claiming attaches the profile to the same row and adds a 'player' tournament member.
  - Unique (tournament, profile).
  - Trigger: a claimed player can't move to another profile.
  - Legacy bridge: claiming or unlinking a Maroon player slot now updates that tournament player's `profile_id` (trigger plus a one-time backfill).
- Server code `lib/platform/tournamentPlayersServer.ts` and `lib/platform/tournamentPlayerInvitations.ts`.
- Routes:
  - `POST /api/platform/tournaments/<t>/<year>/players/<playerId>/invite`
  - `GET` and `POST /api/platform/tournament-invitations/<secret>`
- `loadMyTournaments`, `loadMyPastTournaments` and `loadMyPlayingTournaments` now use `getCurrentProfile()`.
- `testDatabase` and the fake Supabase load `profile_identity.sql` and `tournament_player_identity.sql`.

**Not built:** an invite button in the Tournament Dashboard, the invite landing page, decline, "copy last year's roster" (re-adding by name makes a second unclaimed player), and moving Maroon live scoring off `player_slug`.

**SQL order (owner runs):** `profile_identity.sql` → `tournament_player_identity.sql` (after the platform files already in production).

### Round: Tournament player invites — usable end-to-end (2026-10-09, built; `tournament_player_identity.sql` still not run)

- **Dashboard → Edit players:** each saved player shows **Joined / Invited / Declined / Not invited** (organizer-only `GET …/players/invites` → `list_edition_player_invites`). Players who haven't joined get **Make invite link / New invite link**: the link is shown once, with **Copy invite link**, and a new one replaces the old.
- **Invite page `/tournaments/invite/<secret>`:** a safe preview (tournament and player name; never an email).
  - Signed out: **Log in** / **Create an account**, which return to the invite (`?next=` now allows golf-trip and tournament invite pages only).
  - Signed in: **Accept** (profile attached to that tournament player, then on to My Tournaments) or **Decline** (with confirm; the player stays unclaimed, `declined_at` is set, the link dies).
  - Other states: already playing, already accepted by someone else, invalid link.
- **Platform admins** can make invite links (`can_manage_tournament_players`, same rule as the dashboard).
- **Tournament access and loaders now use the profile:** `requireTournamentRole` returns `profileId` (was `userId`), `ManagedEdition.profileId`, and the activity / public site / tournament home loaders use `getCurrentProfile()`. `currentProfile.ts` no longer imports `server-only`, so tests can load the access check.
- **Tests:** 8 tournament identity DB tests; `npm run test:browser:tournament-invite` (after `next build`).

### Round: Recurring tournament players — one tournament player across editions (2026-10-09, built; SQL not run)

- **Dashboard → Edit players** now offers **+ Add new player** (always a new person; never matched by name or email) and **+ Add existing player**: this tournament's players not on this edition yet, with name, Joined / Not joined yet, and last season played. Picking one reuses that `tournament_players` row and adds only this edition's roster row. Team, handicap and captaincy start blank, so nothing carries over.
- `list_tournament_player_pool` (organizers / admins only, no profile ids) was added to `supabase/tournament_player_identity.sql`.
- The players section check (`sectionRules.ts`) now accepts an existing player's id that isn't on this edition yet. The database still refuses players from other tournaments ("Unknown player.").
- **Unchanged guarantees:**
  - `edition_roster` key (edition, tournament player) means once per edition;
  - unique (tournament, profile);
  - a claimed player can't be transferred;
  - invites and claims live on the tournament player, so a returning claimed golfer needs no new invite, and an unclaimed one keeps their open link.
- **Not built:** an app flow to start a new edition (year) of a platform tournament.

### Round: Tournament access vs playing — one source of truth each (2026-10-09, built; SQL not run)

- **`tournament_members` = access only:** owner, organizer or viewer (platform admins have access everywhere through `profiles.platform_role`). **`tournament_players` (claimed `profile_id`) = who plays.** `'player'` is no longer a membership role: the check is now `owner | organizer | viewer`. The PK (tournament, profile) allowed one role per profile, so "organizer who plays" could never be expressed as a role anyway.
- **Player access is derived from the player record:**
  - viewing a private tournament (`can_view_tournament`, `platform_public_site.sql`);
  - players-only activity (`get_tournament_activity`, `platform_activity.sql`; `viewer.role` is now the access role only).
- **Claiming** (`accept_tournament_player_invitation`) no longer writes a 'player' member row.
- **Migration** (`tournament_player_identity.sql`): existing 'player' member rows are deleted when that profile is a tournament player there (redundant), otherwise changed to 'viewer' (same access). Then the role check is tightened.
- **App:** `TournamentRole` is `viewer | organizer | owner`. Tests that faked players with member rows now use claimed tournament players.
- **SQL to re-run (owner, dev first):** `platform_public_site.sql`, `platform_activity.sql` (changed in place), then `profile_identity.sql` → `tournament_player_identity.sql`.

### Round: Start next year — new edition of a recurring platform tournament (2026-10-09, built; `platform_next_edition.sql` not run)

- **Entry point:** the Studio tournament bar has **Start next year** (organizer pages only; hidden for The Maroon, whose years come from the Admin Center). It opens `/tournaments/<t>/<year>/next`:
  - year (suggested = latest + 1; a year that exists is flagged and the button disabled), optional start / end dates;
  - **Keep the team names** (default on when the year has teams: empty teams, no captains);
  - **Returning players** checklist with **nobody ticked**. **Select <year>'s roster** ticks this year's golfers, and **Clear** unticks all.
  - **Start <year>** lands on the new edition's dashboard, where new golfers are added with Add new player.
- **SQL `supabase/platform_next_edition.sql`:**
  - `get_next_edition_draft` and `create_next_edition` (owners / organizers / platform admins; not legacy).
  - The new edition copies settings (scoring and plan), round numbers / days / labels / formats, destination and timezone. It never copies courses, dates, start times, roster teams, handicaps or captains.
  - Roster rows are only for the picked tournament players (must belong to this tournament).
  - Duplicate years are refused ("This tournament already has 2028"). The source edition is only read. All or nothing.
- **Code:** `lib/platform/nextEdition.ts` (input checks, draft reader), `dashboardServer.ts` (`getNextEditionDraft`, `createNextEdition`), `POST …/next-edition`, `components/tournament-dashboard/NextEditionForm.tsx`.

### Round: Rounds follow profile identity — source identity + one history query (2026-10-09, built; `player_rounds.sql` changes not run)

- **`player_rounds` stays the canonical finished-round history per golfer profile.** It isn't renamed or replaced, and it isn't the live-scoring engine.
- **Source identity** (`supabase/player_rounds.sql`, additive, safe to re-run):
  - nullable context columns `golf_trip_id`, `golf_trip_round_id`, `edition_id`, `edition_round_id`, `tournament_player_id`, `personal_round_id`, `scorecard_submission_id`, `submission_revision`, `visibility` (personal only), `removed_from_profile`, `updated_at`.
  - **No foreign keys** on them, so history survives trip, tournament or scorecard deletion and there's no migration-order dependency on scoring files.
  - The check `player_rounds_source_identity` ties `source_key` to the ids (`trip:<trip>:<round>`, `tournament:<edition>:<round>`, `personal:<id>`) and keeps each source to its own ids.
  - `scorecard_submission_id` is unique where set. Course + date is never identity.
- **`publish_player_round(profile, round + context)`:** the door the scoring side calls (service_role).
  - It builds the key from the context and uses the same rules as `save_player_round` (shared `assert_player_round`).
  - Results: `created` / `updated` (a higher revision rewrites the same row) / `unchanged` (a replay or older revision). If the round is refused, it raises.
- **`list_profile_rounds(viewer, owner)` + `getProfileRounds(ownerId)`:** every modern round for a profile, privacy decided in the database.
  - Owner: all but hidden.
  - Others: only when the owner's Rounds is Public, and a personal round must be Public itself.
  - A public trip or tournament never makes a round public.
  - Others never get profile or scoring ids.
- **Contract:** `docs/player-rounds-scoring-contract.md`. No scoring files changed. Legacy `handicap_rounds` / live / archives aren't touched.
- **Done =** the 5 new DB tests pass (sources, duplicates, same course and day, revisions, mixed query + privacy, legacy untouched), plus TS and lint.

### Round: Explore becomes "Play" (spec 2026-10-07, approved and built 2026-10-07)

**What it does / who uses it.** Everyone who opens the home page (`/`). The home page turns into a "Play" page that starts with ways to play golf. The Maroon's articles (the ribbon and everything under it) stay below.

**Bottom menu.**
- The **Explore** button is renamed **Play** and gets a **golf flag** icon (flag in the hole, `LandPlot` from the icon set the app already uses). It still opens `/`, and still lights up on `/` and the `/the-maroon/...` sub-pages.
- The other buttons don't change.

**Top of the home page (top to bottom).**
1. **Play a round card** (big photo card, full width, replaces today's "Your next tradition" card). Headline about playing a normal round. One button, **Pick a course →**. It switches the ribbon below to **Courses** and scrolls down to the course search that's already there. No scoring yet.
2. **Two smaller cards side by side** (they stack on narrow phones):
   - **Tournament:** **Join Tournament →** opens `/tournaments/join`. **Create Tournament →** opens `/tournaments/create` (sign-in required, same as today).
   - **Golf Trip:** **Join a Trip →** opens `/golf-trips`, where the existing "Join a Trip" box is. **Create a Trip →** opens `/tournaments/create/golf-trip` (sign-in required, same as the Golf Trips page).
3. The "Already part of the club? Log In" line stays for signed-out visitors.

**Ribbon (filter row) underneath.**
- The leftmost item, **Discover**, becomes **Explore**, using the Explore icon (the one currently in the bottom menu) with "Explore" under it. It shows the same "There's more to the game" feature that Discover shows today.
- Courses, Equipment, Teaching and News stay exactly the same.

**Everything below the ribbon** ("Beyond the scorecard", the category cards and sections) doesn't change.

**Tech / data.** Only changes the look: `components/platform/PlatformHome.tsx`, its `MobileHome.module.css`, and `components/nav/SiteBottomNav.tsx`. No database, API or new pages.

**Not in this round:** a real "play a round" / scoring flow, any new pages, or changes to the Golf Trips, Tourneys or Explore article pages.

**Done means:** the bottom menu shows Play with a flag; the home page shows the round card, then the Tournament and Golf Trip cards, then the ribbon starting with Explore; every button goes where listed above; Pick a course opens course search; TypeScript, lint and tests pass; checked at phone width in the dev simulator with no errors.

### Round: Play a round — personal rounds (spec 2026-10-07, approved 2026-10-07; building in 4 steps: solo, friends, games, import; Steps 1 (solo), 2 (friends) and 3 (games, Play a round only) built 2026-10-07, not committed; trip round settings games + Step 4 import not built yet)

**What it does / who uses it.** A signed-in player plays a normal round on their own (no trip or tournament). The finished round is saved to their account (`player_rounds`, source `personal`), shows in **Profile → Rounds**, and counts toward their handicap when it qualifies (same rules as trip rounds).

**Flow (one new page, `/rounds/new`, in steps):**
1. **Play page → "Play a round"** (the card button is renamed from "Pick a course"). Not signed in → asked to sign in first.
2. **What course?** Search box (the same course search used on the Play page), pick a course.
3. **Round setup** (a few quick questions, sensible defaults):
   - **Tee box** (from the course's tees, which give rating + slope). Without a tee the round still saves but shows "not counted".
   - **Holes:** 18 · Front 9 · Back 9.
   - **Keep stats?** On: putts, fairways, greens. Off: strokes only.
   - **Count toward my handicap?** On by default. Off = practice round (saved, marked "not counted").
   - **Date:** today (can change it, for logging a round played earlier).
   - **Who's playing?** Just me, or **add friends** (up to 5 players in the group, for Wolf and Daytona): search Maroon accounts by name, or add a **guest by name** (no account).
   - **Format / game** (optional, only with friends). One shared game list (below), also used by trip rounds. Picking a **team format** (Scramble, Shamble, Alternate Shot, Chapman) keeps it selectable but **greys out "Count toward my handicap"** with the note "Team formats can't count toward a handicap."
4. **Play:** the **same scoring / scorecard screen as the trip** (`GolfTripScoring`), with GPS when the course has GPS data. Whoever starts the round is the **scorekeeper** and enters every player's strokes (each player keeps their own stats only if they score on their own phone in a later version). A live **game** strip shows who's winning (match status / skins won / Nassau standings). Progress is kept on the phone, so closing the app or refreshing mid-round doesn't lose it.
5. **Submit & Save** → saves the scorekeeper's round (locked after submit, like trip rounds) → a "Round saved" screen with totals, the **game result**, whether it counted, and a link to Profile → Rounds.
6. **Friends with accounts** get a request: "Cam played Pebble Beach with you — add this round (82) to your profile?" → **Accept** saves it to their account (counts toward their handicap if it qualifies, attested by the scorekeeper) / **Decline** saves nothing. Guests' scores stay on that round only and are never saved to a profile.

**Tech / data.**
- Reuses `GolfTripScoring`, the course search, `buildPlayerRound` (handicap rules), the trip's game formats (`lib/platform/roundCompetition.ts`), and `saveMyPlayerRound` (`lib/platform/playerRoundsServer.ts`). New: the `/rounds/new` page, Skins + Nassau scoring (plain tested functions), an API route to save the round, and the friend accept / decline request.
- **New SQL (owner runs it):** a small `personal_round_shares` table for the friend requests (round, friend's account, scores, status pending / accepted / declined), with the same security style as `player_rounds` (nobody reads it directly; server functions check the signed-in user). **Needs `supabase/player_rounds.sql` run in Supabase** (written earlier, not run yet). Until it's run, Submit shows "Rounds can't be saved yet" instead of breaking.
- The handicap number updates from saved rounds when the trip handicap merge (Step 2B) lands. Until then the round shows as "counts" in Rounds, but the index number isn't recalculated yet.

**Shared game list (personal rounds + trip round settings):**
- Already in the trip: Stroke Play, Stableford, Match Play (gross / net / both), Scramble, Shamble, Alternate Shot, Chapman.
- New: **Best Ball**, **Skins**, **Nassau** (front / back / overall), **Wolf** (rotating Wolf picks a partner or goes Lone Wolf, 4 or 5 players), **Vegas** (2v2, team scores combined into a 2-digit number, 4 players), **Daytona** (5 players, owner's rules: on each tee the 2 players on the left are a team, the 2 on the right are a team, the middle player is alone. Left vs right play best ball against each other. The middle player can't lose, but if they win the hole they win points from everyone. Scorekeeper picks who's left / middle / right on every tee. Middle wins = outright lowest score of all 5 → 1 point from each of the other 4. Otherwise the lower best ball wins → each winner gets 1 point from each loser; tied best balls = no points; if the middle wins, the left / right result doesn't also score.), **Bingo Bango Bongo** (first on, closest once on, first in), **Nines / 5-3-1** (3 players), **Sixes / Round Robin** (4 players, partners change every 6 holes), **Snake** (last 3-putt holds the snake).
- **"Birdies double points"** toggle (off by default) on every points game: Stableford, Skins, Wolf, Vegas, Daytona, Bingo Bango Bongo, Nines / 5-3-1, Sixes. When the winning score on a hole is a birdie or better, that hole's points are doubled (Stableford: a player's own birdie-or-better hole is doubled). Not on hole-based games (Match Play, Nassau, Stroke Play, team formats) or Snake (a penalty, not points).
- Each game shows only when the player count fits (e.g. Vegas and Sixes need 4, Wolf needs 4 or 5, Daytona needs 5). Points / standings only, no money tracking. Each game's scoring is a plain tested function. Bingo Bango Bongo and Snake need a quick extra tap per hole (who got the point / who 3-putted).
- Trip rounds: the new games are added to the trip's round settings (`RoundCompetitionSettings`) and its live leaderboard.

**Profile → Import rounds.** A new **Import rounds** button on Profile → Rounds:
- **Add a round by hand:** date, course (search, or type the name), tee, holes (9 / 18), total score (hole-by-hole optional).
- **Upload a file:** a CSV / Excel of past rounds (e.g. copied from GHIN's score history or another app), previewed as rows before saving, with any bad rows flagged.
- Imported rounds show as **"Imported"** in Rounds and **don't count** toward the Maroon index (they can't be verified). Saved with source `history` in `player_rounds` (no new table).
- Optional field: **"My GHIN Handicap Index"**, used for net games when the player has no Maroon index yet.

**Not in this round:** each friend scoring on their own phone at the same time (live sync), betting / money tracking on games, editing a submitted round, any GHIN connection (see the GHIN note below).

**GHIN note (owner question 2026-10-07, not being built).** GHIN (run by the USGA) has no public API. Reading or posting scores needs approval as a USGA licensed partner. Unofficial access is against their terms. Until then: typing in a GHIN index and importing rounds by hand or file (both built above, in Profile → Import rounds). Our number must be labelled as an estimate (e.g. "Maroon index"), not an official Handicap Index®.

**Done means:** Play a round → course → setup → score holes → Submit saves the round and it appears in Profile → Rounds marked counted / not counted correctly; a refresh mid-round keeps the scores; signed-out users are sent to sign in; TypeScript and tests pass; checked at phone width.

#### Change: invite-only shared rounds (spec 2026-10-07, approved and built 2026-10-07, not committed; needs `shared_rounds.sql` run)

**What changes.** Play a round with friends becomes **invite only** and **live on every player's phone**. Replaces guests and the after-round "add this round" request (`personal_round_shares.sql` is dropped; it was never run).

**Owner decisions (2026-10-07):** start any time, invitees can join late; each player enters their own score and the **host** can also enter for anyone; invites show as a **card on the Play page**; only the **host** can invite / remove players, change the game or end the round after it starts.

**Flow.**
1. **Setup (host):** course, tee, holes, game as now. **Who's playing?** = search Maroon accounts → **Invite** (up to 4). No guests. An **Invites** list shows each person: Invited · Joined · Declined, with Cancel.
2. **Start round:** creates the shared round in the database (any time, even with invites still pending).
3. **Invited player:** a card at the top of **Play**: "Cam invited you to play Pebble Beach · Wolf" → **Join** opens the round on their phone, **Decline** removes it.
4. **Playing:** the same scoring screen on every phone. **My Score** is mine; other players' boxes are view-only for players, editable for the host. Scores and the game's per-hole picks (Wolf partner, Daytona spots, etc.) sync every few seconds. Players who haven't joined yet show as "Invited"; the host can keep their score.
5. **Host menu during the round:** invite more, remove a player, change the game, end the round.
6. **Finish:** each player taps **Submit & Save** for their own card → saved to their own Profile → Rounds (counts toward their handicap when it qualifies; stats are theirs, kept only if they scored on their own phone). The host's card submits the same way. Game result shows for everyone.

**Data (new SQL, owner runs it): `supabase/shared_rounds.sql`** (prereq `player_rounds.sql`)
- `shared_rounds`: id, host, course / tee / holes / game setup (JSON), status (live / ended), started / ended times.
- `shared_round_players`: round, profile, status (invited / joined / declined / removed), order in the group.
- `shared_round_holes`: round, profile, hole, strokes, putts, fairway, green, entered_by, updated_at (one row per player per hole).
- `shared_round_picks`: round, hole, the game's per-hole pick (JSON).
- Security as before: no direct table access; server functions check the signed-in user is the host or a joined player, players can only write their own scores, the host can write anyone's.
- Local phone storage stays as a backup so a dropped connection never loses a score.

**Not in this change:** push notifications, invite links, guests, invites on Profile.

**Done means:** host invites 2 accounts, starts; one joins late and enters their own scores on their phone; host sees them live and can fix a score; the other declines and disappears from the round; each joined player submits their own card and it shows in their Rounds; tests for the database rules (who can read / write what); TypeScript, lint and tests pass.

### Round: Profile read model — one viewer + subject loader for /profile (2026-10-09, built; `profile_read_model.sql` not run)

- **What:** `/profile` loads one typed read model for a **subject** profile as seen by a **viewer** (the same person on `/profile` today). It's data and architecture only: no redesign, no public profile routes.
- **Sections** (`lib/profile/profileReadModel.ts`, pure; `profileReadModelServer.ts` wires Supabase; `myProfileServer.ts` = session → viewer = subject):
  - **identity:** name, username, initials, member since, photo / bio (legacy players), can-edit-bio, Rounds privacy. No email, no ids, no team.
  - **rounds:** `list_profile_rounds` (every modern source, privacy in the database).
  - **trips:** accepted, profile-backed `golf_trip_members` only (pending / declined aren't history), split current / past.
  - **tournaments:** `tournament_players` → `edition_roster` only, with that edition's team and captaincy. Access roles (`tournament_members`) aren't playing history; an organizer who also plays counts. Rows for legacy-adapter tournaments are left to the legacy section.
  - **teamHistory:** per year, derived from editions plus legacy Maroon archive years. No `profile.team`.
  - **legacy:** LEGACY COMPATIBILITY via `profiles.player_slug` (bio / photo, archive years with team, handicap history, latest scorecard). Loaded only for the owner when a slug exists; never the identity; a failure leaves it null.
- **SQL `supabase/profile_read_model.sql`:** `get_profile_history(p_viewer, p_subject)` (service role). Only the subject gets trips / tournaments for now; anyone else gets `restricted`. Display fields only.
- **Cleanup:** the 4 unused tournament-list lookups and the unused career stats / teams loading are gone; `maroonYearsPlayed`, `teamsPlayed` and `mergeCompleted` were removed (superseded). `careerStats` is kept, unloaded, for the coming Stats design.
- **States:** each section is `ok` / `unavailable` (e.g. SQL not run) / `hidden` (not for this viewer). A brand-new golfer sees "will show here" lines; a login without a profile row sees "Finish setting up your profile".
- **Done =** read-model unit + DB tests, the updated `/profile` browser test, TypeScript, lint and the full suite.

### Round: Profile V1 — setup, editing, modern bio, public / private profiles (2026-10-10, built; `profile_v1.sql` not run)

- **Finish profile setup:** a signed-in login with no `profiles` row sees a Finish Profile Setup form on `/profile` (display name and username). `create_my_profile` creates exactly one row with `profiles.id = the login's id`. It's idempotent: a second call returns the existing row, and the primary key makes duplicates impossible. The email stored is the session's own; nothing is looked up by email.
- **Edit profile (`/profile/edit`, everyone):** display name, username and bio, via `update_my_profile`. ID, member since, history, teams, results and the legacy slug are not editable.
- **Username rules:** 3–30 characters, letters / numbers / `_` / `.`, starting with a letter or number. Unique ignoring case. Route words (`edit`, `setup`, `settings`, `me`, `new`, `admin`) are reserved, and so is the old Maroon player-code pattern (`MM` + up to 6 letters) unless it's already yours.
- **Bio:** `profiles.bio` (≤ 1000 characters) is the source of truth for everyone. For legacy Maroon players, the modern bio wins and the old approved bio is the fallback. Display name: the modern one wins, except the signup placeholder "Golfer", which falls back to the legacy full name.
- **Photo:** there's no profile upload system, so it's initials, or the old Maroon photo for legacy players. Upload is a gap.
- **Public profile `/profile/<username>`:** looked up ignoring case on the server; no ids or emails in the URL or the page. Viewing your own username redirects to `/profile`.
- **V1 privacy rules** (the existing Settings → Privacy switch, `profiles.rounds_visibility`, is the profile's setting):
  - **Owner:** everything.
  - **Others, Private:** name, username and initials only, plus "This profile is private".
  - **Others, Public:** name, username, initials, member since, bio, legacy photo / bio fallback and archive years; rounds by their own rules (`list_profile_rounds`); tournaments only for public tournaments' published, non-test editions. **Golf trips are never shown to others.** No legacy handicap / scorecard.
  - Never: emails, auth / profile ids, invite data.
- **Links (claimed profiles only):** accepted Golf Trip members with a profile (trip members list), and joined tournament players (organizer Players editor). Never pending invites, unclaimed players or dev fixtures.
- **Tabs:**
  - Overview: bio plus trip / tournament previews with empty states.
  - Rounds: `player_rounds` only, legacy handicap kept separate.
  - Stats: modern stats from visible rounds (rounds played, 18-hole average, best 18, handicap index when there are counting rounds), else an empty state; the legacy Maroon archive is a separate section.
- **SQL:** `supabase/profile_v1.sql` (new), and `profile_read_model.sql` / `golf_trips.sql` changed in place.

### Round: Legacy Maroon rounds → modern profile history; legacy profile retired (2026-10-10, built; nothing imported, SQL not run)

- **One profile system.** The modern profile is the only profile.
  - The old Maroon name, bio, photo and Player Portal details no longer feed it. A legacy-linked golfer looks like any new profile: empty bio = the normal empty state.
  - What stays visible is golf history only (archive years with that year's team, the old handicap history kept separately, the latest scorecard).
  - `profiles.player_slug` is a **migration bridge only** (slug → profile), not identity. Nothing is deleted.
- **Historical round sources (audit):**

  | Source | Golfer | Round identity | Date | Course / tee / rating / slope | Holes | Stats? | Handicap? |
  |---|---|---|---|---|---|---|---|
  | `handicap_rounds` + `handicap_round_holes` | `player_slug` | row id | `date_played` | `live_courses` name; `tee_set_name`, `rating`, `slope` stored | par / score / putts / fir / gir per hole | yes | yes (18 holes, rating stored) |
  | `archived_scorecard_rounds` + `archived_scorecard_holes` (2024–26 Maroon Tournament) | `player_slug` | (tournament_slug, player, round) | `round_format_setups.played_on`, else `played_on` | course text; tee from `round_format_setups.tee_setup`, else `handicap_setup` | par / yards / score / putts / fir / gir | yes | only with a verified single tee, own-ball format, 18 holes |
  | `career_archive_rounds` + `career_archive_live_holes` (2027+ Maroon Tournament) | `player_slug` | (season, round, player) | `played_on` / setup | course text; tee as above | score / putts / fir / gir (no par) | only `submitted` / `final`; not 2034 rehearsal | as above |
  | `live_hole_scores` | `player_slug` | (player, round, hole) for the active season | — | — | yes | **not imported**: the in-progress season; mirrored into `career_archive_live_holes` | — |
  | `career_stat_holes` / `career_stat_matches` / `career_match_participants` (workbook imports) | player **name** text | workbook rows | match `played_on` | course text, par / yards | per hole | **not imported**: no slug, so mapping would be guessing; match results aren't rounds | no |
  | static `lib/data/*` rosters | names → slug | edition | edition dates | — | — | team per year only (used for team history) | no |
- **Canonical imported round = an ordinary `player_rounds` row:** `source = 'legacy'`, `provenance` jsonb (`system`, `recordId`, `playerSlug`, `seasonYear`, `round`, `tournamentSlug`, old course / tee ids), `imported_at`, `source_label` ("2025 Maroon Tournament · Round 2" / "Logged round"). The check `player_rounds_legacy_provenance` means only the import can write them. Others never see the provenance.
- **Source keys (duplicate prevention):** `legacy:maroon:<year>:r<round>` (the same key in both archives, so a round held twice imports once; the 2024–26 archive wins) and `legacy:handicap:<id>`. Unique per profile, so re-running is a no-op. Never date / course / score.
- **Player mapping:** maps only when exactly one profile carries the slug and the slot isn't claimed by someone else. Unmapped and ambiguous players are refused and reported.
- **Handicap:** counts only with an own-ball format, 18 scored holes, and one verified tee with rating and slope. Everything else imports for history / stats with a reason (team format, no rating, mixed tees, 9 holes, no hole card). `handicap_rounds` and the old archive handicap view stay until the modern index is confirmed to match.
- **Stats:** one engine (`modernStats`) over all canonical rounds. Rounds played, 18-hole average, best 18 and handicap index come from `player_rounds`. Match results, team points, skins, money, putts / GIR / FIR % and per-hole-type splits are **not** reproduced.
- **Tooling:** `supabase/legacy_round_import.sql`: `import_legacy_rounds(dry_run, player_slug?)` → report (players / counts / skipped with reasons). Nothing imports until it's run with `false` by hand.
- **Player Portal deprecation:** the profile no longer links to `/portal/profile`; the classification and the delete-later list are in the 2026-10-10 report.

### Round: Historical Trip Import — generic architecture (2026-10-10, DESIGN ONLY — awaiting approval; no code, no SQL)

**Owner decision (2026-10-10):** the old Maroon account / profile system is dead. Everyone makes a brand-new normal account. The Maroon 2024–2026 data is treated exactly like any customer's past trips: a **generic Historical Trip Import**, with The Maroon as the first fixture. Nothing old is deleted until the replacement is verified (sequence in §13).

**What it does / who uses it:** an organizer (later any customer) says "we've run this trip for five years, import our history". The history exists before those golfers have accounts. Later, real profiles claim their part of it, and their Rounds / Stats / tournament history fill in. Users: trip organizers, platform admin, golfers claiming history.

**Supersedes** the "Legacy Maroon rounds → modern profile history" round above (rounds attached straight to old mapped profiles via `player_slug`). Not expanded further; see §11.

#### 1. Current old-system dependencies (audit)

| Old piece | Holds | Keyed by | Reliable? | Role from now |
|---|---|---|---|---|
| `lib/data/2024-pinehurst.ts`, `2025-danzante.ts`, `2026-palm-springs.ts` | edition, dates, venue, rosters + teams, matches (day / session / format / pairings / points / margin), team totals, individual leaderboard, champion, notes on unplayed matches | slug | yes (hand-confirmed with owner 2026-09-15) | export source: editions, teams, matches, results |
| `lib/data/scorecards-2024/25/26.ts` | per player per round: course, format, hole par / yards / score / putts / FIR / GIR | slug + true round number | yes | export source: hole scores (cross-checked with DB) |
| `archived_scorecard_rounds` + `archived_scorecard_holes` (DB) | same cards; may hold Admin `host_edited` corrections; repaired 2026-09-22 (duplicates / renumbering) | slug + (tournament, round) | yes after repair | wins over the TS file **only where host-edited**; every difference reported |
| `round_format_setups` (DB) | per year + round: verified course, date played, tee setup (rating / slope / per-hole tees) | year + round | yes | export source: round date, tee |
| `career_stat_team_holes` / `career_stat_matches` / `career_match_participants` (workbook import) | alt-shot / team cards, match rows | player NAME text | partly | team-format hole scores; otherwise verification oracle only |
| `docs/source-data/*_Player_Round_Map*.csv` + root `*.xlsx` workbooks | original cell maps / originals | names | original truth | provenance (file + cell) and verification |
| `career_archive_rounds` / live tables (2027+, 2034 rehearsal) | not a past trip | slug | n/a | **excluded** (Jan 2027 runs fresh on the new trip) |
| `handicap_rounds` (+ holes) | players' own logged rounds in the old portal | slug | yes | **not trip history** → backup only; owner decides later (D3) |
| `player_slots`, `profiles.player_slug`, `live_roster`, overrides, Player Portal (`/portal/*`, ~200 files reference it), MM usernames, `requirePlayer` (24 files) | old identity / app | slug | n/a | untouched now; deleted only at the end |
| wagers, MM coin, fantasy, odds, broadcast, shot videos | app features, not golf history | slug | n/a | not imported (videos flagged for a later media decision) |

#### 2. Proposed historical import model

```
historical_trip ("The Maroon Masters", optional → golf_trips.id)
  ├─ historical_participants   (people; profile_id NULL until linked)
  ├─ historical_imports        (one per committed package; provenance)
  └─ historical_editions       (2024, 2025, 2026 …)
       ├─ historical_teams                   (per edition only)
       ├─ historical_edition_participants    (who played that year, team, handicap)
       ├─ historical_edition_rounds          (schedule: round #, date, course, tee, format, scoring)
       │    └─ historical_matches → historical_match_players, historical_team_cards
       └─ results (team points, winner, individual champion)
player_rounds  (canonical individual rounds; owner = historical_participant_id until linked)
```

Reused modern pieces: `profiles.id` (only identity), `player_rounds` (only round record, one stats engine), `golf_trips` (the history's home), course library refs. **Not** reused: `golf_trip_members`, `golf_trip_rounds`, scoring groups — live-play tables built around real profiles and attestation; forcing NULL-profile people into them would break their rules.

#### 3. Historical participant

`historical_participants`: `id` (stable uuid), `historical_trip_id`, `display_name` (as imported), `original_email` / `original_contact jsonb` (optional, **never** used to match), `profile_id` NULL → profiles, `link_status` (`unlinked` | `pending` | `linked`), `linked_at`, `linked_by`, plus provenance (§8). Scoped to the historical trip, so one link covers every year. Can stay unlinked forever. No fake profiles. Unique `(historical_trip_id, source_key)`; unique `(historical_trip_id, profile_id)` when linked (one person = one participant per trip; duplicate spellings are merged in the package before import, never at link time).

#### 4. Profile link / claim

- Two-party: **organizer proposes → golfer accepts** (same rule as the 2026-10-06 History links), or **golfer requests → organizer approves**. Platform admin may link directly for bootstrapping; logged the same way.
- Never automatic: no name or email matching. The UI may *show* a hint, never act on it.
- A linked participant can't switch profiles silently: only an explicit, logged admin unlink, then a new link.
- Ambiguous people stay `unlinked`.
- `historical_participant_links`: append-only log (`requested`, `accepted`, `declined`, `approved`, `unlinked`; actor, time, note).

#### 5. Historical round ownership

- `player_rounds` gets `historical_participant_id` (nullable); `profile_id` becomes nullable. Rule: `source = 'historical'` ⇔ `historical_participant_id` set **and** `profile_id` NULL; every other source still requires `profile_id`.
- Linking writes nothing to rounds. Readers resolve ownership through the link: my rounds = `profile_id = me` **∪** rounds of participants linked to me. Unlinking hides them again. One real round = one row, never copied.
- Only individual own-ball cards (Singles, Fourball, Stroke Play) become `player_rounds`. Team cards (Alt Shot, Scramble, Play 4 Take 3) live once on the match, not copied onto each partner.
- Imported rounds: `entered_by = 'organizer'`, `counts_for_handicap = false`, reason "Imported history" (D1).
- Existing readers filter `profile_id = …`, so historical rows stay invisible until `list_my_player_rounds` / `list_profile_rounds` gain the union — safe by default.

#### 6. Trip / tournament representation

Editions: year, label, destination, start / end dates, notes. Edition rounds: round #, day, session, play date, course name + library ref, tee snapshot (rating / slope / holes), par + stroke index, format, scoring (match / stroke), net / gross, points per match, `status` (`played` | `not_played`, e.g. 2024 Talamore scramble). Matches: match #, sides (team + participants), result text, margin, holes remaining, points per side. Teams exist only inside an edition (no permanent team identity, never on a profile). Results: team points per team, winning team, individual champion; individual leaderboard **recomputed** and compared with the source.

#### 7. Stats

One engine over canonical rounds: modern + linked historical `player_rounds`. Match record (W-L-H, points) computed from `historical_matches`. Old summaries (`career_stat_*`, generated career archive) are **never** copied as truth — test oracles only. Claiming a participant makes stats appear with no extra step.

#### 8. Import provenance

Every imported row: `import_id`, `source_file`, `source_ref` (original record, e.g. `scorecards-2024.ts#cam-latto/r1`, `archived_scorecard_rounds:<id>`, `2024_…Map.csv!F14:W14`), `source_key` (stable natural key, unique per trip per table). `historical_imports`: format version, source name, source files with sha256 + row counts, package sha256, imported_by, imported_at, summary report. Idempotent: same package → nothing new (on conflict do nothing by `source_key`); a changed value under an existing key is **reported as a conflict, never silently overwritten**. Claimed? = participant `link_status` + link log. History round key: `hist:<historical_trip_id>:<edition key>:<round #>:<participant key>`, unique where `source = 'historical'`.

#### 9. Generic import format

- **Canonical:** versioned JSON package (`maroon.history-import/v1`): `trip`, `editions[]`, `participants[]` (key, name, optional email), per edition `teams[]`, `roster[]` (participant, team, handicap), `rounds[]` (schedule + course / tee / par / stroke index), `scores[]` (participant × round × holes; putts / FIR / GIR optional), `teamCards[]`, `matches[]` (optional, derivable), `results` (optional; checked, not trusted), `provenance` per record.
- **Customer-facing:** the existing XLSX / CSV template (`public/templates/trip-history-*`: Tournament Setup + Player Rounds, one file per year) converts into the package; results recomputed and compared (agreed 2026-10-09).
- The Maroon exporter writes the same package. No Maroon-only code in the importer.

#### 10. Maroon 2024–2026 export plan

A read-only script builds `out/history/the-maroon-masters-2024-2026.json` + a plain-English report:
- People: 15 names across 3 years (8 / 8 / 12), keyed by package key; old slug only in provenance.
- Editions: Pinehurst 2024 (Maroon 13.5 – White 19.5), Danzante Bay 2025 (32.5 – 31.5), Mission Hills 2026 (17 – 16); champions Cade / Cade / Nate.
- Dates / tees from `round_format_setups`; holes from scorecard files with DB host-edits winning and every diff listed; team cards from `career_stat_team_holes`.
- Flagged, not guessed: 2024 Talamore scramble (`not_played`); 2024 g19 Collin solo card (round yes, match no); 2024 Cradle Play 4 Take 3 (9-hole team format, match result only); rounds without a verified tee; mixed tees; any card missing holes; course handicaps not in the source (left empty, net results taken from the recorded match result); Luke's missing 2024 round 7.
- Verification: recomputed team points, match results and individual to-par must equal the season files; per-round totals must equal the archive.

#### 11. What `legacy_round_import` becomes

Frozen proof that score conversion works. Not run in production, not extended. Its DEV rows (`source = 'legacy'`) are test data; the owner removes them in DEV later with its documented undo line. Its hole-shaping / tee rules move into the exporter. `source = 'legacy'` stays allowed until DEV is clean, then is removed. The dev-only `historyLinks.ts` (copies rounds on accept) is replaced by the participant link model.

#### 12. Database changes (new `supabase/historical_import.sql`, additive, NOT run)

New tables (RLS on, no policies, service-role functions only): `historical_trips`, `historical_imports`, `historical_participants`, `historical_participant_links`, `historical_editions`, `historical_teams`, `historical_edition_participants`, `historical_edition_rounds`, `historical_matches`, `historical_match_players`, `historical_team_cards`. `player_rounds`: `profile_id` drop NOT NULL; add `historical_participant_id`, `historical_edition_round_id`, `historical_import_id`; source `'historical'`; owner check; partial unique index. Functions: `commit_historical_import(package, dry_run)`, link request / answer / admin link / unlink, extended readers. Rollback: delete one import's rows by `import_id` (rounds first).

#### 13. Migration / deletion sequence

1. Approve this spec. 2. Foundation: package schema + validator + dry-run CLI + SQL file (not run) + tests. 3. Maroon export → owner reviews report. 4. Owner runs SQL in DEV; import; verify vs known 2024–2026 data. 5. Link / claim flow + readers; verify a profile claims history. 6. Rounds / Stats / trip History display verified. 7. Back up / archive old tables, workbooks, TS files. 8. Production run. 9. Delete old pieces one at a time, owner approval each.

#### 14. Tests required

Validator (good package, each invalid kind, duplicate keys, unknown references); dry run writes nothing; idempotent re-import (0 new); changed-value conflict; team format not copied per partner; round owner check; link: no auto-match, accept / decline, no silent switch, unlink hides rounds, one profile per trip; reader union returns linked rounds once; stats include them; Maroon fixture totals / points / champions match the season files; SQL tested in the same DB harness as `legacyRoundImportDatabase.test.ts`.

#### 15. Temporary vs eventually deleted

Stays until step 9: all old identity / app pieces in §1, `legacy_round_import.sql` + tests, the archive tables (the exporter reads them), `handicap_rounds` (pending D3). Eventually deleted: old accounts' Maroon links, MM usernames, `player_slots` claiming, `profiles.player_slug`, Player Portal, overrides, legacy bio editor, special old-player profile code, `legacy_round_import`, `source = 'legacy'`, and the old archive tables once the backup exists.

#### Open owner decisions

- **D1** Imported history counts toward handicap? Recommend **no** (2026-10-06 rule: organizer-entered history never counts).
- **D2** Claim paths: organizer proposes + golfer accepts, golfer requests + organizer approves, admin direct link. Recommend **all three**, all logged.
- **D3** Old personal `handicap_rounds`: back up only, or a separate personal import later? Recommend **back up only for now**.
- **D4** Attach the Maroon history to the "The Maroon Masters" golf trip (`golf_trip_id`)? Recommend **yes, optional link**.

**Done for the next task (foundation, after approval):** `supabase/historical_import.sql` written (not run); `lib/history/import/` package types + validator + dry-run planner; dry-run CLI that writes nothing; tests above passing (unit + DB harness); `tsc` clean. No UI, no deletions, no scoring changes, no commit unless asked.

### Round: Historical Trip Import — foundation (2026-10-10, built; `historical_import.sql` not run, nothing imported)

- **Product rule (owner):** everyone makes a brand-new account and profile; no old Maroon accounts, MM usernames, Player Portal identities or profile records are migrated. Historical data is a standard feature for every group; The Maroon 2024–2026 is its first dataset. `legacy_round_import.sql` is frozen proof-of-concept only (never run in production).
- **Decisions:**
  - D1: historical rounds don't count toward handicap (V1).
  - D2: three ways to link — organizer proposes → golfer accepts, golfer requests → organizer approves, admin links directly — all audited.
  - D3: personal `handicap_rounds` stay out (preserve / back up only).
  - D4: 2024 / 2025 / 2026 are editions of one event, The Maroon.
- **Schema (`supabase/historical_import.sql`), only what has no modern home:**
  - `historical_imports` (provenance: dataset key + checksum)
  - `historical_events` (organizer, optional `golf_trip_id`)
  - `historical_participants` (`profile_id` NULL forever if never linked)
  - `historical_editions` (teams per year as data, recorded results)
  - `historical_roster`
  - `historical_rounds` (schedule, course snapshot, format, individual / team card)
  - `historical_scores`
  - `historical_matches`
  - `historical_link_requests`
  - `historical_link_events` (append-only audit)
- **Reused:** `profiles`, `golf_trips` (optional link), `profiles.rounds_visibility` privacy, the `player_round_json` round shape, Profile → Rounds / Stats (`list_profile_historical_rounds` is merged into the profile read model's rounds), `modernStats`.
- **No copying:** a profile reads its participants' rounds through the link; linking / unlinking changes only `historical_participants.profile_id`.
- **Idempotent:** a dataset applies once; the same checksum again = "already imported"; different content = refused. Rows are unique by package key within their parent.
- **Package format v1** (`lib/history/historicalPackage.ts`): dataset, event, participants, courses, editions (teams, roster, rounds with cards, matches, recorded results), flags. Stable keys; no emails / account ids anywhere; unknown = null plus a flag. Checked by `validateHistoricalPackage`.
- **Dry run:** `planHistoricalImport` and `scripts/historical-import-dry-run.ts` write nothing; the database's `import_historical_package(actor, package, true)` runs the import in a rolled-back block.
- **Maroon exporter:** `lib/history/maroonHistoryExport.ts` / `scripts/export-maroon-history.ts` builds `out/history/the-maroon-2024-2026.v1.json` from the checked repository archive. Round numbers come from the archive's own rules.
- **Generic audit (2026-10-10, before any SQL run):** nothing outside `maroonHistoryExport.ts` / `export-maroon-history.ts` knows about the Maroon (no slugs, MM usernames, Player Portal, years, Maroon / White teams, or name / email matching in the package, planner, SQL or profile reader). Three fixes:
  - Event keys are shared by every group: a package whose event key already belongs to a differently named event is refused (it used to merge silently into that event). A later dataset may add NEW years to the same event (same key + name, by its organizer / an admin); a year already there is refused, not silently skipped. The result reports `event: new | existing` and `participantsReused`.
  - The database refuses the same account fields as the app (`auth_id`, `accountid`, `account_id`, `password`, `e-mail` were missing).
  - Profile → Rounds hides superseded `source = 'legacy'` copies once linked history exists, so one real round never shows twice.

### Round: Golf Trip → Golf → Predict (prediction market) (spec 2026-10-11, decisions approved 2026-10-11; bet list to come from the owner)

**What it does / who uses it.** Trip members predict outcomes of the trip (who wins, low round, birdies…) in a prediction-market tab. The organizer turns the market on / off and picks which bets are offered.

**Owner decisions (2026-10-11):** odds from the model and live scores (not betting volume); settled automatically from scores where the scores can answer it, the rest by the organizer; players can back themselves to win but never bet against themselves; currency = **Maroon Coins**: a separate in-game balance per trip, play only.

**Currency (decided 2026-10-11): Maroon Coins.** Each trip member gets the same starting Maroon Coins for that trip. No money changes hands: coins can't be bought, sold, carried to another trip or cashed out, and there are no prizes. Separate from the Maroon Tournament's MM coins.

**Legal / currency note (kept for the record).** LEGAL_COMPLIANCE_SPEC.md and THE_MAROON_PRODUCT_SPEC.md limit wagers / MM coins to the Maroon Tournament and say any expansion, coins included, needs a fresh professional review. MM coins are one global balance per Maroon player (`mm_coins_balance`), so using them on every golf trip is that expansion. Options: (a) get the review, then use MM coins; or (b) **trip coins**: the same look and feel, but a separate balance per trip that starts equal for everyone, can't be bought, carried over or cashed out (recommended to ship now).

**Golf tab.** A new **Predict** section after Stats (Leaderboard / Matches · Games · Stats · **Predict**), shown only when the organizer has the market on.
- Top: my coin balance, my open positions and profit / loss, and a **Top predictors** mini-leaderboard.
- Market cards (one per bet the organizer turned on), Kalshi / Polymarket style: the question, each outcome with its **% chance** (price) and a small price-history line, volume, closes-at time. Tap an outcome → buy shares (amount slider, shows cost, payout if right, and new price). My position shows with **Sell** to cash out early at the current price.
- Settled cards show the result, and what I won or lost.

**Organizer settings → Predict card.**
- **Prediction market: On / Off** (Off hides the Golf → Predict section for everyone; open positions are kept, not refunded, until it's turned back on, or refunded if the organizer chooses Close & refund).
- Under it, the **bet list**: each bet with an on / off toggle (bets list to be provided by the owner).
- Per bet: when it closes (e.g. at that round's first tee time), and **Settle** for anything the scores can't answer.

**Pricing (changed 2026-10-11): odds come only from the model, never from betting volume.** Every price is the Monte Carlo model's chance (lib/platform/predictModel.ts + predictBets.ts): from players' history before the trip, then re-run with the live scores locked in (played holes / finished rounds are real, only the rest is simulated), so odds move with play. Buying locks in the current price: shares = coins ÷ price (kept between 1% and 99%), each share pays 1 Maroon Coin if it comes true. Selling cashes out at the model's current price. Decided bets go to 100% / 0%.

**Data (new SQL, owner runs it).** `trip_prediction_markets` (trip, bet type, options, status open / closed / settled, result), `trip_prediction_trades` (who, market, outcome, shares, coins), balances per the currency decision, organizer settings on the trip. Server functions check: member of the trip, market open, enough coins, the can't-bet-against-yourself rule.

**Not in this round:** real money, prizes, buying coins, markets created by players, parlays.

**Done means:** organizer turns Predict on and picks bets; members see the tab, buy / sell, prices move; auto-settle pays out from final scores; organizer settles the rest; the self-bet rule is enforced in the database; tests for pricing, payouts and the rules.

#### Predict: bet list and tabs (owner list 2026-10-11)

Three tabs in Predict, each bet a card; *(team)* = only for trips with a team competition (greyed out in organizer settings for individual-only trips).

| Winners | Scoring | Props |
|---|---|---|
| Team winner *(team)* | Lowest total to par: who | Most / Least birdies (Most · Least switch on the card) |
| Team winner spread *(team)*: slider for alternate spreads | Lowest one-round score: ladder (under 75, 72, 70…) | Most / Least doubles or worse (switch) |
| Individual winner (lowest total strokes) | Highest total to par: ladder (over +40, +50…) | Hole in one (anyone, any round) |
| Highest point earner *(team)* | Highest one-round score to par: ladder | Largest match margin *(team)*: ladder (3&2+, 4&3+, 5&4+) |
| Lowest point earner *(team)* | | |

- Every bet's opening odds come from the Monte Carlo model (lib/platform/predictModel.ts): players' real hole-by-hole history, good / bad days, course difficulty; team matches are simulated hole by hole (singles = each player; four-ball = best ball; scramble / alternate shot / shamble / Chapman approximated as best ball).
- Hole in one: 1 in 12,500 per par-3 tee shot for an amateur, × every par 3 every player plays on the trip.
- Player over / unders (added 2026-10-11): **score** (strokes) per round (Today) and for the trip (Scoring); **greens hit / fairways hit / putts** per round (Today) and for the trip (Props), one card each with a Greens · Fairways · Putts switch. Stat rates come from each player's own holes (legacy blank = miss), blended with typical numbers for their handicap; holes already played count as real. Bets that list every player show the top 3 with **Show all** opening a scrolling list.
- Ladders (Kalshi style): one yes / no market per line. Spreads: one market per line, the card's slider moves between lines.

## Player public trip profile — profile photo (2026-10-15)

- The pop-up you get by tapping a player on a trip leaderboard shows their **profile photo** on the left of the header (above the line), with "Player public trip profile" + their name to its right. No photo → their initials in the same circle.
- Photos come from Settings → Profile photo (`profiles.avatar_path`, `supabase/profile_photos.sql`). Same privacy rule as the profile page: you always see your own; someone else's only if their profile is Public.
- Real saved trips only; sample/dev trips show initials. Until `profile_photos.sql` (and `player_rounds.sql`) are run, everyone shows initials.
- Not included: forcing a face in the photo (dropped by the owner 2026-10-15).

### Round: Golf → Matches tab "match center" (spec 2026-10-15, awaiting approval)

**What it does / who uses it.** Anyone on the trip, especially people not in a match, can follow every match of a round: the team totals at the top, every match listed below, and one tap opens everything about a match.

**Pages and flow (Golf tab → Matches).**
1. **Top card:** the same Maroon / White tournament card as the Leaderboard (team totals, TO WIN, win %, stats row, Predict button; tap to extend each team's box with its players' points). It replaces the current featured-match card and its match picker on the Matches tab.
2. **Below it:** that round's matches (the existing list, round picked with the round header's < >).
3. **Tap a match → match detail** (a full-screen sheet over the tab, closed with a back arrow or ×):
   - **Header:** both sides' players and the status, e.g. "Maroon 1 UP thru 1" or "Maroon won 3&2".
   - **Match-play scorecard:** holes 1–18 (front / back nine), par, every player's strokes (handicap strokes marked with a dot when the match is net), each side's score for the hole (best ball for pairs), who won the hole, and the running status after each hole ("1 UP", "AS", "2 DN" from Maroon's side).
   - **Win chance graph:** a line from hole 0 (before the first tee shot) to the last hole played, showing Maroon's chance of winning the match after each hole, with a 50% midline, shaded toward whichever side is ahead, plus the current Maroon / halve / White chances. Same method as Predict: each player's model from their history and handicap (lib/platform/predictModel.ts), the holes already played locked in, the rest of the match simulated thousands of times. So before hole 1 the stronger side is favored, and each won or lost hole moves the line.
   - **Team stats under the names:** fairways hit %, greens in regulation %, average putts per hole for each side, from the holes played so far ("—" until there's data).

**Data.** No new tables. Everything comes from data the Golf tab already has: players' hole scores (leaderboard holes), the match pairings, par / stroke index, players' handicaps and history. The match status is worked out from the players' hole scores so the scorecard, the status and the graph always agree. **Test trip (app simulator):** its match results are currently made up separately from the players' hole scores; they will be computed from the hole scores instead. Per-hole fairway / green / putts aren't in the test data, so the simulator's existing per-match stats are used there.

**Files.** components/platform/GolfTripMatch.tsx (list rows tap to open; new MatchDetail sheet with scorecard / graph / stats), GolfTripHome.tsx (Matches tab top card), new lib/platform/matchCenter.ts (hole-by-hole results + win-chance-by-hole from the Predict model) with tests, lib/dev/golfTripSimulatorData.ts (test-trip match results from hole scores).

**Done means:** the Matches tab shows the tournament card with the round's matches below; tapping a match opens the sheet with a scorecard that adds up, a win-chance graph that starts from team strength and moves hole by hole, and both sides' stats; tests for hole results, running status and the win curve (stronger side favored at hole 0, 100% once a match is won); checked in the app simulator.

### Round: Golf → Stats tab, Course / Individual views (built 2026-10-15)

- **Course:** every course played on the trip ranked hardest → easiest (average to par per 18-hole round), hardest / easiest hole, most birdied / most bogeyed hole (share of plays), hardest / easiest 3-hole stretch, best / toughest round, scoring by par 3 / 4 / 5, and the mix of every hole (eagles … doubles+).
- **Individual:** best and worst player (tap for everyone ranked) for scoring average, par 3s / 4s / 5s, bounce back (birdie+ after bogey+), fall off (bogey+ after birdie+), fairways, GIR, putts per round, 3-putts per round, scrambling, birdies per round, par-or-better %; then the existing all-players table. Minimum chances so one hole can't top a list.
- Data: the trip's saved rounds (lib/platform/tripInsights.ts). Simulator: Golf Trip Active → Stats → "Sample trip stats" (lib/dev/sampleTripRounds.ts).

### Round: Player pop-up shows the player's own trip stats (owner request 2026-10-19, approved and built 2026-10-19, not committed)

**What it does / who uses it.** Anyone on the trip taps a player on Golf → Overview (the leaderboard). The pop-up that opens now also shows **that player's stats from this trip** — the same numbers the Stats tab compares across everyone, but just for them.

**What's added to the pop-up** (a new "This trip" section, under the Round / Overall snapshot, above "Their game"):
- **Top line:** Rounds · Scoring avg · Putts · FWY % · GIR % (their row from the Stats tab's All players table).
- **Every Individual stat:** Scoring average, Par 3s, Par 4s, Par 5s, Bounce back, Fall off, Fairways hit, GIR, Putts per round, 3-putts per round, Scrambling, Birdies per round, Par or better — each with their value and where they rank on the trip (e.g. "2nd of 8").
- Fixed layout: every row is always there; "—" when they don't have enough holes yet (same minimums as the Stats tab). No trip stats at all → the section shows "—" everywhere with "Shows once rounds are submitted."
- "Their game" (career numbers from all their rounds) stays as it is.

**Data.** No new tables, no SQL. Uses the trip stats the Golf tab already loads (`tripStats`) and the same math as the Stats tab (`playerStats` in lib/platform/tripInsights.ts). Player matched by name, like the existing team stats sheet.

**Files.** components/platform/GolfTripHome.tsx (pass `tripStats` to the leaderboard), components/platform/GolfTripMatch.tsx (leaderboard → pop-up, new "This trip" section), GolfTripMatch.module.css (its styles).

**Done means:** in the app simulator (Golf Trip Active with sample trip stats), tapping any leaderboard player shows their trip numbers matching the Stats tab exactly; a player with no rounds shows "—"; typecheck + existing tests pass.

## Highlights Engine — Google Sheet rulebook → published configuration (decisions 2026-10-16, revised 2026-10-17)

**What it does / who uses it.** Organizers/developers (platform admins) edit highlight rules and notification copy in the Google Sheet "The_Maroon_Highlights_Source_of_Truth" and publish them to The Maroon without a code change or app release. Players only ever see published, approved copy.

**Owner decisions (2026-10-16).**
1. Detection moves from SQL triggers (`supabase/golf_trip_momentum.sql`) to TypeScript **gradually**. The existing momentum pipeline (triggers, `trip_momentum_events`, push outbox, `lib/platform/momentumCopy.ts`) stays exactly as is until a separately approved cutover.
2. The **six category tabs** are the only source: Individual performance, Match play drama, Team competition, Individual leaderboard, Trip and tournament milestones, Fun and social highlights. START HERE / Parent Rules / Conditionals are legacy and ignored. The six-tab layout is preserved (columns: Rule ID · Row type · Rule / conditional · Tier · Headline · Notification text · Status · Detection notes).
3. Every conditional has a **permanent ID** `HL-001-C03`, typed into the Rule ID column of its CONDITIONAL row (that column is blank today). Never derived from row position. The parent part must match the rule above it. Rule IDs are `HL-001`.
4. Statuses are **Draft, Approved, Disabled**. A conditional goes live only when it **and** its parent rule are Approved. Anything else ("Needs copy", "TBD") is rejected by the validator.
5. Publishing / rollback permission = `profiles.platform_role = 'admin'`, enforced on the server (route + SQL function), never trusted from the client.
6. Birdie streak (HL-001) fires from **3** consecutive birdies, tiers **3–10**.
7. Detection is separate from push delivery: post-commit detection, idempotent (same source key → one event), with a reconciliation pass that can re-run detection and withdraw/repair events. Scoring saves never wait on or fail because of highlights.
8. Reuse existing scoring engines (`lib/platform/game-engine`, `lib/live/scoring.ts`), correction/withdrawal logic, `trip_momentum_events` and the web-push outbox.

**Copy vs behavior.** Headline / Notification text = *copy*. Rule or conditional added/removed from the live set, status change, Tier = *behavior*. Rule name, condition label, category, notes = *metadata* (no live effect). Changes are measured on what would actually go live (Approved only). A publish containing any behavior change needs a second explicit confirm (later phase).

**Templates.** Plain text with `{variable}` placeholders, e.g. `{player}'s heating up! 🔥`. Supported variables: `{player}`, `{players}`, `{team}`, `{opponent}`, `{count}`, `{hole}`, `{round}`, `{course}`, `{margin}`. `{player}` is one golfer **or a whole match side** ("Cam & Cade"); `{players}` is a list of golfers ("Cam, Drew, and Cade"), built by the detector. Rules with a TypeScript detector declare which variables they provide; using one it can't provide is an error. Real names typed into copy (e.g. "Cam") must be replaced with `{player}` before approval. Notification length: a warning when a headline could pass 80 characters or a body 180 with long names (the push limits in `lib/notifications/format.ts`; longer text gets cut off with "…").

**Validation.** Structural problems (missing tab/header, bad or duplicate IDs, missing conditional ID, ID not matching its parent, conditional with no parent, unknown row type or status) are always errors. Content problems (empty copy, bad/unknown variables, tier the detector can't handle, duplicate tiers) are errors on rows that would go live, warnings on Draft/Disabled rows. Warnings: rule with no TypeScript detector yet (stored, never fires), " / " looking like two messages in one cell, Approved conditional under a non-Approved rule. Publish is allowed only with zero errors.

**Architecture (revised 2026-10-17 — no Google Cloud).** No Google Cloud project, service account, Sheets API or Firebase credentials. Flow: Google Sheet (editorial master) → organizer downloads **File → Download → Microsoft Excel (.xlsx)** → uploads it in the Admin Center → validate → **draft** → preview → explicit **Publish** → immutable version in Supabase → Highlights Engine → platform-specific delivery.
- **Upload safety:** platform admins only, same-origin; max 2 MB; `.xlsx` only (zip signature checked; `.xls`, `.xlsm`, CSV rejected); only the six category tabs are parsed, max 2,000 rows each, formulas never evaluated (cached text only), nothing in the file executed. The original file is **never stored** — only its SHA-256, name and size.
- **Fingerprint:** SHA-256 of the canonical config (rules and conditionals sorted by ID, no sheet row numbers, text as imported). Moving rows, blank rows, fonts, colors and column widths don't change it; any wording, emoji, status, tier or note change does.
- **Draft → Publish:** a draft holds the canonical config, validation report, change list vs the live version and the live version it was compared with. Nothing is published automatically. Publish needs zero errors and at least one live change; behavior changes need a second confirm; publish is refused if another version went live after the draft was made (upload again).
- **Versions and rollback:** each publish is a new immutable version; rollback moves the active-version pointer (logged), never edits or deletes a version.
- **Events keep their words:** every published highlight event stores its rendered headline, body, rule ID, conditional ID and config version. Editing or rolling back templates never changes past notifications.
- **Engine vs delivery:** the engine only decides what happened and what it says (a platform-neutral event). Delivery turns events into notifications per device. Detection and delivery failures never block scoring; missing/broken config = no highlights.
- **Shadow mode:** TypeScript detectors run beside the existing SQL momentum detection, writing only to a shadow table; results are compared and differences resolved before an approved cutover.
- **Delivery (phase H6+), coordinated with "Notifications — native App Store app":** reuse its `AppNotification` shape, its planned device-token table and preferences — no competing device-token tables, preferences or delivery pipeline. One channel interface: Web Push (existing sender), APNs alerts (later, owner's .p8 key in server env only), FCM (interface only, no credentials). Live Activity updates are a separate pipeline (latest state wins, APNs live-activity push type) and never go through the highlight outbox.

**Phases (each separately approved).** (1) Pure TypeScript foundation — built 2026-10-16. (H2) Pure XLSX foundation: read workbook, canonical fingerprint, draft builder, check script, `{players}`, length warnings — this round. (H3) `supabase/highlights_config.sql` (drafts, immutable versions, active pointer, audit, publish/rollback functions), tested on PGlite only. (H4) Admin Center upload → preview → publish → rollback (routes + page, `requirePlatformAdmin`). (H5) TypeScript detectors (HL-001–HL-004 first) in shadow mode. (H6) Delivery interface with the native-notifications work. (H7) APNs + separate Live Activity sender. (H8) Approved cutover.

### Round: Highlights Engine Phase 1 — pure TypeScript foundation (owner request 2026-10-16)

**Files.** `lib/highlights/`: `types.ts` (config types, statuses, tabs, headers), `sheetRows.ts` (raw sheet cells → typed rows, header-matched, blank separators), `importer.ts` (rows → config + structural issues), `catalog.ts` (what each TypeScript detector supports; HL-001 only for now), `template.ts` (find/check/render `{variables}`), `validator.ts` (full report + `publishableConfig`), `changes.ts` (copy / behavior / metadata classifier), tests next to each, plus `sheetFixture.ts` test data in the six-tab layout.

**Not in this round.** No database tables or migrations, no Google credentials or network, no admin UI or API routes, no detectors, no change to scoring, momentum, push or production. No Apple notifications.

**Done means.** All new tests pass, the full existing test suite still passes, TypeScript type-checks the new files, and nothing outside `lib/highlights/` and this spec changes.

### Round: Highlights Engine Phase H2 — pure XLSX foundation (approved 2026-10-17)

**Files.** New in `lib/highlights/`: `xlsxSource.ts` (file checks + read the six tabs from .xlsx bytes into the importer's input), `canonical.ts` (canonical config without row numbers + SHA-256 fingerprints), `draft.ts` (one upload → canonical config, report, changes vs live version, fingerprints, sample previews; never publishes), tests for each. Changed: `template.ts` (`{players}`), `validator.ts` (length warnings), `types.ts` (sheet row location optional, so stored configs carry none). New `scripts/check-highlights-xlsx.ts`: `npx tsx scripts/check-highlights-xlsx.ts <file.xlsx>` prints the report; reads the local file only, writes nothing, no network.

**Not in this round.** No database, migrations, API routes, admin pages, detectors or delivery; no change to scoring, momentum or notifications; no Google credentials.

**Done means.** New and existing highlights tests pass, TypeScript and targeted lint are clean, the check script reports correctly on a real export, and nothing outside `lib/highlights/`, the script and this section changes.

### Round: Highlights Engine Phase H2.1 — message variations (owner request 2026-10-17)

**Hierarchy.** Parent Rule (`HL-001`) → Conditional Trigger (`HL-001-C01`, owns the Tier) → Message Variations (`HL-001-C01-V01`, `-V02` …). A conditional can have any number of variations. Detection only looks at rule + tier; variations only change what the notification says.

**Sheet rows (same six tabs, same eight columns — no new column).**

| Rule ID | Row type | Rule / conditional | Tier | Headline | Notification text | Status |
|---|---|---|---|---|---|---|
| HL-001 | PARENT | Birdie streak | | | | Approved |
| HL-001-C01 | CONDITIONAL | 3 consecutive birdies | 3 | *(blank)* | *(blank)* | Approved |
| HL-001-C01-V01 | VARIATION | *(optional short name)* | *(blank)* | {player}'s heating up! 🔥 | {count} birdies in a row. | Approved |
| HL-001-C01-V02 | VARIATION | | | Somebody check those clubs! 👀 | … | Approved |
| HL-001-C01-V03 | VARIATION | | | Three's a party! 🐦 | … | Draft |

- VARIATION rows belong to the nearest CONDITIONAL above them under the same PARENT; one with no CONDITIONAL above it is an error. Row type is matched in any case.
- Variation IDs are typed (`<conditional ID>-V01`, two digits, unique, never from row position). `V00` is reserved (see legacy). A Tier on a VARIATION row is ignored with a warning.
- **Statuses:** Draft / Approved / Disabled on every row. A message can be picked only when the variation, its conditional and its rule are all Approved. A conditional fires only if it has at least one such message.

**Legacy single-message conditionals (backward compatible).** A CONDITIONAL row with its own Headline / Notification text and no VARIATION rows still works: that copy becomes its one built-in variation `<conditional ID>-V00`, sharing the conditional's status cell. Today's sheet (61 conditionals) imports as 61 × V00 unchanged. Moving that copy into a `-V01` row later is a copy change (V00 removed, V01 added), not a behavior change. A conditional with BOTH its own copy and VARIATION rows is an error once Approved (warning in Draft): move the copy into a VARIATION row.

**Validation added.** Missing / malformed / reserved / duplicate variation IDs and IDs not matching their conditional (always errors); orphan VARIATION rows; Approved trigger with no message at all (error) or none Approved (warning — it won't fire); copy, template, variable, detector-variable and length checks per variation (errors only on live ones; Disabled ones skipped); identical wording in two variations (warning); Approved variation under a non-Approved conditional (warning).

**Change classification.** Adding, removing, rewording or approving a variation = **copy** (no behavior confirm). A conditional starting or stopping to fire — including when its last live variation is turned off — or its Tier changing = **behavior**. Variation label / notes = metadata. Fingerprints ignore variation row order; any variation wording or status change gives a new one. Stored config `schemaVersion` is now 2.

**Selection (designed now, built in H5 with the detectors — not in this round).**
- **Once per event:** when a highlight event is first created, one variation is picked and rendered; the event stores the exact headline, body, rule ID, conditional ID, variation ID and config version. Re-processing, reconciliation, corrections that withdraw/restore it, template edits and rollbacks never re-pick or re-render a stored event. Every recipient sees the same text.
- **Random with anti-repetition, scoped per group + conditional:** eligible = the live variations of that conditional in the active version. Exclude the ⌊n/2⌋ most recently used variations for that same conditional in that same trip / tournament edition (read from its stored events — no extra state); pick uniformly at random from the rest with a server-side random source (injected in tests).
- **Edge cases:** n = 1 → always that one (no protection possible); n = 2 → alternates; n = 3 → never the previous one; n = 6 → never one of the last 3. Recently used IDs that are no longer live are ignored. No live variation → the conditional doesn't fire (the validator warns).

**Files (H2.1).** Changed in `lib/highlights/`: `types.ts` (HighlightVariation, VARIATION_ID_PATTERN, schemaVersion 2), `sheetRows.ts` (VARIATION row type), `importer.ts` (variations + legacy V00), `validator.ts` (variation checks, `isApprovedTrigger` / `isLiveVariation`), `changes.ts` (variation-level copy changes), `canonical.ts` (variations in the fingerprint), `draft.ts` (one preview line per live variation, variation counts), `scripts/check-highlights-xlsx.ts`, tests + `variationSheet()` fixture. No SQL, routes, UI, scoring or notification changes; the Google Sheet is not edited.

### Round: Highlights Engine Phase H3 — versioned configuration database (approved 2026-10-17; `supabase/highlights_config.sql` NOT run anywhere yet)

**Tables (all RLS on, no browser access, server read-only; every write through admin-checked functions).** `highlight_config_drafts` (one upload: file name / size / SHA-256 — never the file — canonical config, report, changes, change kind, has-errors, base version, status pending / published / discarded, 7-day expiry); `highlight_config_versions` (immutable: config, fingerprint, schema 2, change kind + list, source draft, previous version, note, publisher; numbered 1, 2, 3 … with no gaps); `highlight_config_active` (one row: the live version, why, who, when); `highlight_config_audit` (append-only: upload / publish / rollback / discard). Triggers block update, delete and truncate on versions and audit, even for the table owner.

**Functions (service_role only; each re-checks `profiles.platform_role = 'admin'`).** `save_highlight_draft(actor, payload)` — refuses a draft compared with a version that is no longer live; `publish_highlight_draft(actor, draft, confirm_behavior, note)` — one transaction: refuses non-pending, expired, has-errors, no-change, unconfirmed-behavior and stale drafts, re-runs the structural check, adds the version, moves the pointer, marks the draft, writes the audit; `rollback_highlight_config(actor, target, expected_current)` — moves the pointer to any other version, refused if the live version moved; `discard_highlight_draft`; `list_highlight_config_versions(actor)`; `get_active_highlight_config()` for the engine (server only). `highlight_config_problems(config)` re-checks shape, schema 2 and rule / conditional / variation IDs in the database. Stale = SQLSTATE `HL409`, not allowed = `42501`.

**Files.** `supabase/highlights_config.sql`; `lib/highlights/configRows.ts` (payload for `save_highlight_draft`, parser for `get_active_highlight_config`) + tests; `lib/highlights/configDatabase.test.ts` (practice database: authorization, roles, immutability, stale drafts, rollback, atomic publish, structure, momentum messages untouched).

**Later, manual (not part of this round).** After approval: run `highlights_config.sql` in a staging project first, then production, in the Supabase SQL editor; it needs `platform_foundation.sql` (already in production) and at least one profile with `platform_role = 'admin'`.

### Round: Highlights Engine Phase H4 — Highlights Admin (approved 2026-10-17; built, tested on the practice database only)

**Page.** `/portal/admin/highlights` (linked from Admin Center → Global Tools). Platform admins only: signed out → /login, anyone else → home. Sections: **Live now** (version or "nothing published"); **1. Check a new file** (choose .xlsx → Check file → errors / warnings with tab + row, what changes for players labeled Behavior / Wording / Notes only, every live message rendered with sample names → **Save as draft**, only when there are no errors and something changes); **2. Drafts waiting to publish** (changes, messages, "out of date" if another version went live, a required "I understand this changes which highlights fire" checkbox for behavior changes, optional note, **Publish** / **Discard**); **3. Version history** (every version, live one marked, **Make live again** with an inline confirm = rollback).

**API (`app/api/portal/admin/highlights`).** `GET /` state; `POST /drafts` (multipart file + action `preview` | `save`; save must re-send the same file — its fingerprint must match the previewed one); `POST /publish`, `/rollback`, `/discard`. Every write: same-origin only → session platform-admin check (`lib/portal/requirePlatformAdmin.ts`, user id from the session, never the request) → admin-checked database function. Database refusals map to 400 / 403 / 404 / 409 with their plain-English messages; anything unexpected is a generic 500, logged server-side only; 503 when the SQL isn't installed. Logic lives in `lib/highlights/adminApi.ts` (dependencies injected; tested with fakes and against the real SQL); `lib/highlights/adminServer.ts` wires the service-role client (server only).

**Not in this round.** No migration run anywhere, no deploy, no detectors (H5), no change to scoring, momentum or push.

### Round: Highlights Phase H4.5 + H5A — expanded sheet, eligibility, preferences, simulator (owner request 2026-10-19)

**Sheet (export of 2026-10-19 10:39).** Seven tabs: the six golf tabs (HL-001 … HL-053; HL-049 = shared birdies in the same group, HL-053 = across different groups) + **Travel and itinerary alerts** (TR-001 … TR-022). Each CONDITIONAL row carries the first quip itself (V1); two VARIATION rows (`-V02`, `-V03`) follow. Golf PARENT rows carry Notification Category, Competition Eligibility, Minimum Alert Level; the travel tab has its own columns (Category, Audience, Reminder / trigger, Source requirement, Notes, Platform check) instead of Tier / Detection notes.

**Importer / schema decisions (config `schemaVersion` 3; stored v2 configs stay readable and are upgraded in memory).**
- IDs: `HL-` or `TR-` + 3 digits; conditionals `-C01`; variations `-V01`… HL rules live in the six golf tabs, TR rules only in the travel tab.
- The CONDITIONAL row's own copy is its variation **`<conditional ID>-V01`** (was V00 in v2, when it couldn't be combined with VARIATION rows). VARIATION rows then use V02+; a VARIATION row typed V01 under a conditional that has its own copy is a duplicate. V00 is no longer valid.
- A VARIATION row with a blank Status inherits its conditional's status. "Needs copy" is still not a status (error).
- A Tier cell holding a version label (`V1`, `V2`…) is a label, not a tier (four tabs have no Version column).
- Rule metadata is read from the PARENT row and stored as typed in `rule.meta` (notificationCategory, competitionEligibility, minimumAlertLevel, audience, reminderTrigger, sourceRequirement); the code interprets it. Child rows repeating it are ignored (warning if they disagree). Unparseable metadata is an error on live rules, a warning on Draft ones.
- Placeholders match case- and spacing-insensitively. Supported: Player, Players, Player 1–3, Player 1/2 + Team A/B, Team, Team A, Team B, Hole, Count, Margin, Round, Course, Time, Date, Destination, Flight Number, Flight Status, Location, Carpool Name, Property, Venue, Event Name, Announcement. `{Team}` = the team the moment is about; Team A = that side, Team B = the other side.
- Validator adds: family/tab mismatch, metadata parsing, headline-without-emoji warning. Change classifier: eligibility, alert level, category, audience, trigger and source changes are **behavior**.
- `supabase/highlights_config.sql` (still NOT run anywhere) accepts schema 2 and 3 and TR IDs; re-running it upgrades the constraints.

**Eligibility (from the trip's real setup, not a label).** Competition profile = individual competition (Stroke Play / Points Based), match play (a team format and Match Play rounds), team competition (2 Teams), tournament = any of those. Trip types: Match + Individual, Match Only, Individual Only, Noncompetitive. "(team competition active)" and "(tournament configured)" add those requirements. Noncompetitive trips never get match / team / leaderboard results.

**Preferences (simulator state only; no tables).** Golf highlights: Off / Big Plays / Balanced (default) / All — a ranking: Big Plays rules reach every level, Balanced rules reach Balanced + All, All rules only All. Categories (each on/off): Trip essentials, Golf performance, Match and competition, Individual leaderboard, Flights and transportation, Group announcements, Fun and social. Sheet → preference category: Individual performance → Golf performance; Match play drama + Team competition → Match and competition; Individual leaderboard → Individual leaderboard; Trip and tournament milestones → Trip essentials; Fun and social highlights → Fun and social; Flights + Transportation → Flights and transportation; Golf schedule + Lodging + Trip changes + Trip milestones → Trip essentials; Group activities + Organizer messages → Group announcements. Travel ignores golf intensity. Account-level preferences with optional per-trip overrides. A muted category only stops the push / inbox entry; itinerary data and event history stay.

**Decision for one recipient (shown in the simulator).** (1) competition / activity enabled, (2) recipient in the audience, (3) category on, (4) golf intensity includes the rule (golf only), (5) rule Approved with an Approved variation (simulator can preview Drafts, labeled), (6) every placeholder resolvable for the chosen variation (variations that can't be filled are skipped; none left = suppressed). Outcome: not created (1, 2, 5, 6), muted (3, 4: kept in history, no push), or delivered. Plus modeled (not live): event keys / duplicate suppression, withdrawal on score correction, reminder rescheduling on itinerary edits, trip-time-zone send times, a per-recipient golf highlight volume cap.

**Simulator (existing Notifications group — no new group, existing screens kept).** Phone and In-app pages get a "Highlights scenario" panel in column 3 (like Trip scenario): data source (design samples vs Highlights Engine), scenario (golf + travel), trip competition, team competition, recipient, golf intensity, categories, variation (V1/V2/V3/random), Draft preview, read/unread, delivery state. Phone gains an Android notification screen. The panel shows the six checks and the rendered result. Config comes from a generated snapshot of the 2026-10-19 export (`lib/dev/highlightsSnapshot.json`, clearly a fixture). Nothing is sent.

**Not in this round.** Live scoring hooks, real detection (H5B), scheduled jobs, real push, preference tables, migrations, deploys, Google Sheet edits.

### Round: H5C Part 1 — Golf Trip rounds linked to real course + tee pars (owner request 2026-10-20; built locally, SQL NOT run anywhere)

**What it does / who uses it.** The organizer gives each saved-trip round its real hole pars before tee-off: from the round's course + tee already picked in Trip Settings (course library first, then OpenGolf, through the same `scoringCourse()` as personal rounds, with a tee's own par applied hole by hole), or typed by hand when the course has no 18-hole scorecard. Nothing is saved until **Confirm pars**; pars lock at the round's first score. Shotgun: the organizer sets each scoring group's starting hole until that group has a score. Players see the pars on read-only scorecards; Highlights detection reads the confirmed snapshot and start holes.

**Data model (`supabase/golf_trip_round_pars.sql`, additive).** Pars stay in the existing `golf_trip_rounds.momentum_pars` (the column momentum alerts and trip games already read), plus `par_source` (course | manual), `par_course_ref`, `par_course_name`, `par_tee`, `pars_confirmed_by`, `pars_confirmed_at`; `scoring_groups.start_hole` (1–18, default 1). Functions: `confirm_trip_round_pars` (organizer only, 18 pars 3–6, refused after the first score), `set_trip_group_start_hole` (organizer only, refused once the group scores), `set_trip_momentum_pars` now labels its pars manual, a trigger clears pars when the round's course changes before scoring, `get_trip_round_scoring` adds `pars` + each group's `startHole`, and `trip_submission_round` carries each hole's confirmed par into profile history / stats. Run after golf_trip_scoring*.sql, player_rounds.sql, golf_trip_scoring_corrections.sql and golf_trip_momentum.sql.

**Pages / flows.** Trip Settings → a round → Course Yardage → Round pars (saved trips, organizer). API `GET/POST /api/golf-trips/<id>/round-pars` (organizer only; "course" pars are re-loaded on the server and must match). Saved-trip read-only scorecards (`SavedTripScorecards`) use the confirmed pars. `/dev` Notifications → Highlights detection fixtures: course pars, pars entered by hand, none confirmed, saved shotgun start.

**Owner decision (2026-10-21): par is reference information, never an automatically entered score.** On saved Golf Trip scorecards untouched holes stay null/unentered, the confirmed par is shown for reference, and only explicitly entered scores count toward scoring, stats, competitions and Highlights. Attestation, submission, the offline queue and corrections are unchanged. Part 1 keeps the existing scorecard UI: the live scoring sheet (`GolfTripScoring`) still gets no pars on saved trips, because with pars it counts untouched holes as par.

**H5C Part 2 requirements.** Show the confirmed par on the live saved-trip scoring sheet for reference only: no par default when stepping a hole, no par fill for untouched holes in Submit completeness, attestation matching or totals; Submit still needs every hole explicitly entered; offline queue and corrections unchanged; regression tests that an untouched hole stays null with pars present. No migrations run, no deploys, no push, no live detection hooks.

**H5C Part 2 — built 2026-10-21 (uncommitted).** `GolfTripScoring` takes `parIsReference` (set by `savedTripPresentation` for saved trips, which now passes the round's confirmed pars): the hole shows "Par N", an untouched score box shows "—", and `countedStrokes()` (lib/platform/liveCards.ts) keeps untouched holes null for Submit completeness, attestation matching, totals and the live card. + / − start from par and change only the current hole. Dev preview and Play a round keep untouched = par. Offline queue, version conflicts, corrections and match results unchanged (only entered holes ever reach the queue).

**H5C Part 3 (next) — read-only shadow integration.** Run the H5B detectors against real saved-trip scoring (confirmed pars + start holes via detectionSetup) in shadow mode on the server, read-only: compare with momentum alerts and record or display the shadow report without delivering anything; no new tables unless approved; no push; no scoring writes.

**App Store readiness blocker (2026-10-21).** The trip API routes (including `/round-pars`) trust a browser session cookie and refuse any request whose Origin is not the website. A native Capacitor app cannot call them as they stand. Needs a native-compatible API contract (token auth + allowed native origin); the fix must NOT be making the native app load the hosted website.

**Done =** organizer can load/confirm/enter pars and start holes on a local database; scorecards, stats and Highlights read only confirmed pars; missing pars stay missing; existing scoring, attestation, offline queue, momentum and games tests unchanged.

## Notifications — native App Store app (proposed 2026-10-16; Phase 1 approved and built 2026-10-16)

**What it does / who uses it.** Players and organizers get alerts about their trips and tournaments in three places: (1) **phone notifications** on the lock screen and as banners when the phone is unlocked, (2) a **Live Activity** on the iPhone lock screen and Dynamic Island while a round is live, (3) **in-app notifications**: a bell with a list, plus a short banner at the top while the app is open. The Maroon is becoming a real App Store app (Capacitor wrapper, Xcode already set up by the owner), so everything is built native-ready: the web code, the Swift files and the bridge are all in the repo, ready to drop into Xcode.

**Owner decisions so far.** Native App Store app via Capacitor (`@capacitor/core` already installed). Live Activities are real (ActivityKit), not a web imitation. New dev simulator group: **Notifications**.

**Signed in vs signed out (owner decision 2026-10-16).** Like Sleeper: a phone keeps getting the **real** notifications for its groups (names, scores, trip details) even when the person is signed out or the app is closed. The phone stays linked to the last account that turned alerts on. It stops only when the person turns alerts off on that phone, or a different account signs in on it. Opening a notification while signed out shows the sign-in screen first, then the linked screen.

**Tech stack.** Next.js (existing), Supabase (existing), Capacitor 8 + `@capacitor/push-notifications` (new), Apple Push Notification service (APNs, new), Swift ActivityKit widget extension (new, in Xcode). The existing web push (`trip_push_subscriptions`, `public/trip-push-sw.js`, momentum outbox) keeps working for website users. Native push is added beside it, not instead of it.

**One shared notification shape** (`lib/notifications/`, pure TypeScript, tested): `AppNotification` = id, kind, title, body, link (in-app path), tripId?, createdAt, read. The same object feeds the push payload, the bell list and the top banner. `LiveRoundActivity` = trip, round, course, my score to par, thru, position, match status (e.g. "2 UP thru 12"), updatedAt. This matches what the Swift widget shows.

**Kinds (first set).** Momentum highlights (existing copy), round starting / tee time soon, opponent submitted / card mismatch, round final, join request / accept / decline, invite, link-history request. The wording follows the existing approved-copy rules: no new copy goes live without owner approval.

**Data (SQL prepared, not run).** `app_notifications` (the bell list, per profile, read flag) and `device_push_tokens` (profile_id nullable when signed out, APNs token, platform, live-activity push token). Service-role only, same pattern as the momentum tables.

**Phases (each one separately approved, one commit each).**
1. **Dev Notifications group:** preview screens with mock data, no real sending. Lock-screen notification, unlocked banner, notification while the app is open, signed-out version, Live Activity (lock screen, Dynamic Island compact / expanded / minimal, round-end state), bell list (empty / unread / read) and top banner. Shared types + tests.
2. **In-app for real:** `app_notifications` SQL + bell + top banner reading it.
3. **Native push:** Capacitor push plugin, ask permission, save device token, server sender to APNs, tap → opens the right screen, sign-out unlinks.
4. **Live Activity:** Swift widget extension files + a small Capacitor bridge plugin (start / update / end), APNs live-activity updates from live scoring.

**Needs from the owner later (phase 3–4).** Apple Developer → Keys → an APNs key (.p8) + Key ID + Team ID, stored only in server env vars. In Xcode: turn on Push Notifications + Background Modes, and add the Widget Extension target.

**Folder question (Phase 4).** No Xcode project yet (owner builds on Windows first, Mac later). Swift files will need a home. Ask before Phase 4: a new top-level `ios-native/` folder.

**Not in this plan.** Email or SMS, marketing blasts, notification settings beyond on/off per kind, new notification wording without approval.

**Done means (Phase 1).** The /dev simulator has a Notifications group showing every surface and state listed above at phone width. Shared types/logic have unit tests. TypeScript, lint and the full test suite pass. Nothing real is sent and no SQL is run.

## Accounts Step 2 — Signup & profile initialization reliability (approved plan 2026-10-16; Step 2d built locally 2026-10-17, not deployed)

**Why.** The 2026-10-16 audit (`docs/account-architecture-audit-2026-10-16.md`) and the live read-only inspection
(578 rows: 16 accounts, 14 profiles, 2 accounts with no profile, 6 never verified, no migration history) found:
- Signup makes the login and the profile in two separate steps (`app/api/auth/signup/route.ts`). If the profile
  step fails, it deletes the account id Supabase returned (line 54). When the same not-yet-verified email signs up again,
  Supabase may return the **existing** account, so that cleanup can delete a real pending account. This is suspected and
  will be reproduced locally in Step 2c.
- `MM…` player codes are predictable, and today typing one at signup claims that old Maroon player's records.
- All 6 live functions from `profile_v1.sql` (including `create_my_profile`) are an unknown version, so they can't be
  relied on as written in the repo.

### Owner requirements (2026-10-16)
1. Authentication and profile creation are **separate**. No signup endpoint may delete an existing account during
   cleanup.
2. Profile initialization is **idempotent** and goes through **one central authenticated pathway**, not only the web
   login route. It must work for the future iOS app and other sign-in providers (Apple, Google, magic link).
3. A **missing** profile and an **initialized but incomplete** profile are different states. No fake public
   usernames (no more `golfer_<random>` / "Golfer").
4. Historical player-code claims are verified securely. A predictable identifier alone can never claim someone's
   records.
5. The admin-invite cleanup is tested for ownership safety. It may only remove an account that same request created.
6. All existing account ids, profile records, legacy player links and golf history are preserved.
7. **No production changes** (SQL or deploy) until the work is tested locally and reviewed by the owner.

### Profile states
| State | Meaning | What the app does |
|---|---|---|
| **no account** | signed out | sign-in / sign-up |
| **unconfirmed** | account exists, email (or provider) not confirmed | cannot sign in; no profile is ever created |
| **missing** | confirmed account, no `profiles` row | call the initialization pathway (below), then setup |
| **incomplete** | `profiles` row exists, but no username or no display name | Finish setup form; no trips, tournaments, rounds or public page until complete |
| **complete** | username and display name set | everything |

- `getCurrentProfile()` reports `signed-out`, `no-profile`, `incomplete` or `ok`. Every feature that needs a golfer
  keeps requiring `ok`, as today. `incomplete` is new; until a page handles it, it behaves like `no-profile`.
- "Complete" is **derived** (username and display name both set). No new status column, and nothing to backfill.
  All 14 existing profiles have both, so they are complete as they are.
- `profiles.username` and `profiles.display_name` become **nullable**, only so an incomplete profile can exist without
  an invented name. Case-insensitive uniqueness stays (several NULLs are allowed). An incomplete profile has no
  public page and is never shown by username.

### The pathway (one function, many callers)
- **Database:** `initialize_my_profile(p_account uuid)` (new file `supabase/profile_initialization.sql`):
  - refuses unless `auth.users` has that id and it is **confirmed** (`confirmed_at` is not null; covers email,
    phone and OAuth providers);
  - `insert … on conflict (id) do nothing`, so it is safe to call any number of times, concurrently;
  - copies the account email into `profiles.email` as today (needed by username login) and never touches an
    existing profile's fields;
  - returns `{ state: 'incomplete' | 'complete', created: boolean }`.
  - `complete_my_profile(p_profile uuid, p_input jsonb)` sets display name + username (same rules as today's
    `profile_username_problem`) only while incomplete; later edits stay in `update_my_profile`.
  - Both are `security definer`, pinned `search_path`, `revoke … from public, anon, authenticated`, granted to
    `service_role` only. The account id always comes from the **server session**, never from a request body.
- **Server:** `lib/profile/profileInitialization.ts` → `initializeCurrentProfile()` reads the session
  (`auth.getUser()`), calls the function, and returns the new `getCurrentProfile()` state.
- **HTTP:** `POST /api/account/initialize`. It accepts the web cookie session **or** `Authorization: Bearer <access
  token>` (for the iOS app and other clients), validated with Supabase `auth.getUser(token)`. It has no request body,
  so it cannot be pointed at another account.
- **Callers:** the web login route after a successful sign-in, `/auth/callback` (future OAuth / magic links), the
  Finish setup form before it saves, and the iOS app after any sign-in. Each is just a caller; none is required.
- **No trigger on `auth.users`** (requirement 1). A broken trigger there would stop all signups.

### Signup endpoint (after the change)
- Only `auth.signUp({ email, password })`. **No profile insert, no service-role client, no `deleteUser`.**
- The same response for a new email, an existing verified email and an existing unverified email: "Check your email".
  This also stops the endpoint revealing which emails have accounts.
- Input checks stay (email format, password length). The signup UI is unchanged. An `MM…` code typed at signup no
  longer claims anything (see below).

### Historical player claims (old Maroon `player_slots`)
- **Never** claimable by the code alone.
- **Automatic claim** only when the confirmed account email exactly matches (ignoring case) the `player_slots.email`
  the admin sent that player's invite to, and the slot is unclaimed. It happens inside `initialize_my_profile` in
  the same transaction, using the existing uniqueness rules (`profile_identity.sql`): one slot per profile, one
  profile per slot.
- **Otherwise:** no claim. The player asks, and an admin approves, using the audited link-request model already
  designed for historical records. Its UI is a later step and is not part of Step 2.
- The 13 slots already claimed stay exactly as they are.

### Admin invite (`app/api/portal/admin/invite/route.ts`)
- No behavior change planned. A test must prove that cleanup only ever deletes the account that same request just
  created (Supabase refuses to invite an existing email, so an existing account is never deleted), and that a
  failure after the profile insert leaves no half-made account.

### Legacy trigger on `auth.users`
- `sync_player_slot_password_created` runs **after a password update** only, not on signup. Its live text is an
  unknown version. Step 2b reads it, and Step 2c checks locally that password set/reset and signup still work with it
  installed. Revoking browser access to it and its pair is a separate later item.

### Preserved (requirement 6)
- No existing account, profile, legacy link or golf row is rewritten or deleted.
- The only schema change is dropping `NOT NULL` on two `profiles` columns, plus new functions.
- The 2 accounts with no profile get one the next time they sign in (initialize → incomplete → Finish setup).

### Steps (each needs owner approval before it starts)
- **2a** this spec. **2b** read-only live diagnostic `docs/database-inspection-signup.sql` (owner runs it).
- **2c** local Supabase in Docker (email confirmation on, locally only); reproduce the duplicate-signup deletion on
  today's code.
- **2d** `supabase/profile_initialization.sql` plus database tests. Not run on live.
- **2e** signup / login / initialize route changes plus `getCurrentProfile` `incomplete` state.
- **2f** regression tests: route tests, database tests, and local-Supabase end-to-end tests (signup, duplicate
  email, repeated and concurrent requests, confirmation, failed initialization and recovery, login, admin-invite
  cleanup ownership, legacy trigger, a signup that skips the website, body can't choose the account).
- **Going live (later, separate approval):** the owner runs the SQL, then the code is deployed, in that order.

### Open owner decisions (do not block 2b/2c)
- How legacy players were given their `MM…` codes: by admin invite email (then email-match auto-claim covers them),
  or some other way.
- Whether an incomplete profile may accept a trip invite (current plan: no, finish setup first; the invite link keeps
  working afterwards).

### Done means (Step 2 as a whole)
Every test above passes locally. The duplicate-signup deletion is shown on the old code and gone on the new. No code
path in signup can delete an account. Initialization is idempotent and works with a cookie or a bearer token.
TypeScript, lint and the full test suite pass. Nothing is run on production.

**Phase 1 built (2026-10-16).** Files: `lib/notifications/types.ts` + `format.ts` (+ tests: to-par, thru, time ago, unread, safe links, Apple payload with `thread-id` = group, Live Activity content for Swift); `lib/dev/sampleNotifications.ts` (sample data + the 15 preview screens); `components/notifications/NotificationPreviews.tsx` (+ CSS); pages `/dev/notifications/phone`, `/live-activity`, `/in-app`; simulator state `notificationPreview`. Try it: `/dev` → Notifications group. Non-highlight wording is preview-only, not approved for sending.

### Step 2d as built (2026-10-17, local only, owner decisions applied)
Full write-up: `docs/accounts-v2-architecture-2026-10-17.md`. Changes from the plan above:
- **V2 framing (owner, 2026-10-17):** V1.0 holds the existing accounts and history; V2.0 is the public App Store app.
  No new users until V2 is ready, so no emergency deploy.
- **Golf Trip invites:** an incomplete profile **may** accept and view a trip; scoring and competition (scoring groups,
  saved rounds, shared rounds, tournaments) need a finished profile, enforced in the database and in the app.
- **Old player claims:** **no** automatic email-match claim. A claim completes only through an admin player-claim
  invitation bound to one auth account id (`player_claim_invitations`), once that account is verified. Player codes
  claim nothing.
- **Admin invite route changed** (the plan said "no change"): no profile at invite time, no delete on failure; saves
  the bound invitation with the player's real name (prefills the display name).
- Initialization is also called after `/api/auth/password-session` (invite / recovery links) and when accepting a trip
  invite.
- **Going live** = run `supabase/profile_initialization.sql` (after a backup), then deploy the code. Separate approval.


### Round: Golf trip → Games with Play's rules (built 2026-10-17)

- Same games and rules as Play a round: scored by `scoreGame` and the per-hole picks (`HolePicks`) from lib/platform/roundGames.ts / PlayRound.tsx, not a copy.
- Only with people in your group (your tee time; without tee times, the players in your match). New game: round → players from your group → a game that fits that many → Gross / Net, Birdies double (points games), Teams (team games).
- During the round each game card shows the hole's pick (Wolf partner, Daytona spots, Bingo Bango Bongo, Snake) with a hole stepper that opens on the hole being played, and live standings from the scorecard's hole scores (lib/platform/tripGames.ts).
- Preview: games are kept on this device. Step 2 (database): save games per trip so the whole group sees the same game and picks.

### Round: Golf trip → Games, saved to the trip (spec 2026-10-17, approved "go ahead with the database")

**What it does.** Games created on a saved trip are stored in the database, so everyone in the group sees the same game cards and picks on their own phone, and games survive a reload or a new phone. The simulator keeps on-device games for previews.

**Data (new SQL `supabase/golf_trip_games.sql`, owner runs it).**
- `golf_trip_games`: trip, round, game type (one of Play's 17), net, birdies double, teams (0/1 per player), players (profile ids, 2–5, game's allowed sizes), started, created by, a client request id (a double tap creates one game).
- `golf_trip_game_picks`: one row per game per hole: the hole's pick (Wolf partner, Daytona spots, Bingo Bango Bongo, Vegas teams), who saved it, when.
- Rules the database enforces: you must be on the trip; every player must be in your scoring group for that round (before the round's groups exist: accepted trip members); only the game's players see it and make its picks; teams only change before Start; only the person who created a game removes it. RLS on with read policies for the game's players (Realtime), no write policies — writes only through the functions, called by the server with the signed-in profile.
- Functions: `get_trip_games`, `create_trip_game`, `update_trip_game` (teams / start), `save_trip_game_pick`, `delete_trip_game`. Both tables join Supabase Realtime so picks show up live.
- Scores still come from the scorecard (hole_score_entries, putts for Snake). Pars come from the round's saved pars (`golf_trip_rounds.momentum_pars`, Organizer → round pars); without them games still score, but birdie rules can't tell birdies.

**App.** `/api/golf-trips/[tripId]/games` (GET list; POST create / update / pick / delete) → lib/platform/tripGamesServer.ts. On a saved trip the Games tab loads and saves through it, its group comes from the round's scoring groups, and it refreshes when a pick or game changes.

**Done means:** SQL tested against a real Postgres (PGlite) for every rule above; the Games tab on a saved trip creates, picks, starts and removes games through the server; simulator unchanged.
### Live Activity — rules and the "Both" competition type (owner decisions 2026-10-17)

**One Live Activity per round** (Apple caps one at ~8 hours live + up to 4 hours on the lock screen after it ends).

| Step | Trigger | Shows |
|---|---|---|
| Pops up (`pre`) | 60 min before the player's tee time | Tee time, group / opponent, course, team score, leaderboard |
| Live (`live`) | The organizer starts the round for the player's group (or for all groups) | Updates as scores come in |
| Round over (`over`) | Every player in the group / match has submitted their card | Final match result + next tee time and course (if another round is coming) |
| Goes away | 60 min after round over, **or** when the next round's Live Activity pops up, whichever comes first | — |
| After the last round (`final`) | Last group submits | Final match result, gone after 60 min |

- Hand-off: the next round's Live Activity keeps the same look and carries the last match's result plus the new tee time and group. Example: tee times 8:00 and 2:00 → pops up 7:00, organizer starts 7:57, all cards in 12:49, round 1 ends 1:00 (next round 60 min away), round 2 pops up 1:00.
- A gap with no Live Activity between rounds is fine (e.g. round ends 10:00, next tee 2:00 → shows 10:00–11:00, then 1:00 on).
- Signed out: same behavior (real notifications decision).

**"Both" (team + individual) — three sections on the lock screen / expanded view (to be designed next):**
1. **Team score** — always shown, updates live (e.g. 3½ – 1½).
2. **Individual leaderboard** — three rows straight from the leaderboard: user in the top 3 → the top 3 (with the user in place); otherwise rows 1, 2, then the user. Ties shown as `T2`.
3. **The user's round status** — before round 1: tee time + opponent; live: round score, thru, match status; between rounds: final match result + next tee time + course; after the tournament: final match result.

**Dynamic Island pill (compact)** — left of the camera: team points, my team first, each in its team's color (bright enough to read on black). Right of the camera: the status, following the steps above:

| Step | Right side | Tiny circle (another app's Live Activity also running) |
|---|---|---|
| Pops up | Countdown + tee time: `13m 2:24` (at 2:11 for a 2:24 tee) | `13m` |
| Live | Round score, match arrow, thru: `+2 3▲ 15` (holes then a filled triangle on the right, ▼ when down, no UP/DN word; `AS` when even) | `3▲` |
| Round over, next round coming | `Next 2:00` | `2:00` |
| Round over with no next round / after the last round | Match result: `W 3&2` | The margin: `3&2`, `2▲` / `1▼` (won / lost on the last hole), `AS` (halved) |

Code: `pillStatus()` / `teeClock()` / `minutesUntil()` / `formatPoints()` / `matchMark()` in `lib/notifications/format.ts` (tested). Previews: `/dev` → Notifications → Live Activity → "Pill · …".

**Lock screen / expanded / Android pinned layout (owner 2026-10-17, built as previews):** looks like the Golf tab board.
1. The two teams side by side, my team on the left, **no lead fill** (owner 2026-10-17): each team's name + points are written in its team color, split by a thin line. Text uses the team's app-wide on-dark color (`TeamColor.onDark` in `lib/platform/teamColors.ts`, the same one the Golf board's win % uses: the team color itself, lightened only as far as needed to read on dark maroon). On the Live Activity it is a hair brighter (`liveTeamText()`, +12% toward white; the Golf board is unchanged). Card background = the app background (maroon-900).
2. Three leaderboard rows: cream rank badges like the leaderboard (19×15, 15% smaller than first drawn), **mine in black**; no line or gap before my row (owner 2026-10-17). Names 12px.
3. A black match status pill: popped up `Tee 2:24 vs Collin Ross · 13m`; live `3▲ vs Collin Ross · +2 · Thru 15`; round over `W 3&2 vs Collin Ross · 2:00 · PGA West Jack Nicklaus` (no "Next" word on the iPhone pill, owner 2026-10-19, so the course has room; Android keeps "Next"); after the last round `W 3&2 vs Collin Ross · Final`.
Fixed 151px tall in every state (Apple's lock-screen limit is 160pt). Code: `liveLeaderboard()` in `lib/notifications/format.ts` (tested). **Result colors (owner 2026-10-19):** every finished match result (`W 3&2`, `3&2`, `2▲` …) is **gold for a win, gray for a loss**, white when halved: tiny circle, Android chip, pill and lock screen alike (`resultTone()`). **Pairs formats (fourball etc.):** the other side shows as last names, `W 3&2 vs Sherrell & Ross` (`opponentLabel()`); one opponent shows in full. The match side never gets cut off; the course name on the right shortens first. The status pill gets the room saved above (32px tall, 14px text). Previews: `/dev` → Notifications → Live Activity → "Lock screen · …" and "Dynamic Island · expanded".

**Other competition types (proposal 2026-10-17, previews built, awaiting owner review)** — same pieces, minus what the trip doesn't have; same lifecycle and pill rules:

| Type | Lock screen / pinned notification | Pill: left of the camera | Pill: right |
|---|---|---|---|
| Both | Teams + 3 leaderboard rows + status pill | Team points | Status |
| Individual only | App icon + "The Maroon", a line, then 3 leaderboard rows + status pill (left side: `Round 2 · course`) | My leaderboard spot in my black badge (`6`) | Status (no match arrow) |
| Team only | Bigger team boxes + status pill (with match) | Team points | Status |
| No competition | Logo + trip name + status pill (`Round 2 · course`, score, thru) | Logo | Status (score, thru) |

Previews: `/dev` → Notifications → Live Activity → "Individual only · …", "Team only · …", "No competition · …". Every phone / Live Activity preview has **Wallpaper · default / darker / lighter** conditions to check contrast.

### Android (owner decision 2026-10-17: build Android alongside iPhone)

Same Capacitor app ships to Google Play. Android has no Live Activities or Dynamic Island; its equivalent is **Live Updates** (newer Android) and a pinned ("ongoing") notification on older versions.

| iPhone | Android |
|---|---|
| Dynamic Island pill / tiny circle | **Status bar chip** next to the clock: logo + the same short status as the tiny circle (`13m`, `3▲`, `2:00`, `3&2`) on the app's dark maroon background |
| Lock screen Live Activity (3 sections) | **Pinned notification** on the lock screen and pull-down menu, same 3 sections, updates live, can't be swiped away while the round is live |
| Phone notifications (APNs) | Phone notifications via **Firebase Cloud Messaging (FCM)**, Google's push service (new third-party service; needs a free Firebase project + a server key in env vars) |

Same lifecycle rules as iPhone (pops up 60 min before tee time, live when the organizer starts, gone 60 min after / at hand-off), even though Android has no 8-hour cap, so both phones behave the same. Signed-out phones get real notifications on Android too. Previews: `/dev` → Notifications → Live Activity → "Android chip · …" (pick a Google Pixel device in the simulator).

### Step 3 — Account deletion (decisions 2026-10-17; database layer built locally 2026-10-17, not deployed)
Design `docs/account-deletion-design-2026-10-17.md`; hard vs soft test `docs/auth-deletion-test-2026-10-17.md`;
implementation + tests `docs/account-deletion-implementation-2026-10-17.md`.
- **Decisions:**
  - D1: no grace period; access closes at once.
  - D2: Supabase **hard** delete (soft delete left a revivable account).
  - D3: trips transfer only to a member who **accepted** a hand-off; otherwise ended trips are archived and active ones
    restricted; deletion is never blocked.
  - D4: 30-day cleanup of abandoned unverified V2 accounts planned (V1 excluded), not built.
  - D5: open MM Coins bets cancelled and balance removed; settled bets kept de-identified pending review.
  - D6: 90-day operational log; minimal UUID ledger for restore protection.
  - D7: legal review list.
- **Built locally:** `supabase/account_deletion.sql` (tombstone profiles, detached from `auth.users`;
  RESTRICT on trip creator / round host; restrictive `active_account_only` policies + PostgREST pre-request hook so old
  JWTs stop working immediately; resumable ledger), `lib/account/accountDeletion.ts`, tests.
- **Next (separate approval):** deletion UI + route, hand-off UI, sweeper cron, then a production migration plan.
- **Step 3d built locally (2026-10-17):** Settings → Account → Delete account (`/settings/delete-account`), organizer
  hand-off (ask / accept / decline / withdraw; Settings "Organizer requests"), `POST|GET /api/account/delete`,
  `/api/golf-trips/[tripId]/organizer-handoff`, cron retry job `/api/internal/account-deletions` (every 10 min,
  CRON_SECRET only). Deleted people's old player records are unlinked AND locked (no automatic reassignment). Report:
  `docs/account-deletion-ui-2026-10-17.md`. Not deployed; SQL not run in production.


### Short course names (owner approved 2026-10-19, built)

**What:** long course names get a short display name for tight spots (Live Activity, Dynamic Island, Android chip), the way Apple Sports / ESPN shorten team names. The full name still shows wherever there's room.

1. **Automatic** (`courseShortName()` in `lib/platform/courseShortName.ts`, tested): removes filler (Golf Club, Country Club, Golf Course, Golf Links, Resort & Spa, Tournament / Championship Course, CC, GC, a leading "The"; ALL-CAPS words calmed, acronyms like TPC kept). "Club – Course" names keep both parts when they fit 24 letters (`Pinehurst No. 2`, `PGA West Jack Nicklaus`), otherwise the named course (`Pacific Dunes`, `Dinah Shore`). On screen the course name **shrinks to fit, down to 85%** (SwiftUI `minimumScaleFactor(0.85)` / Android auto-size), then "…" as the last resort; the match side of the pill never shrinks or gets cut. Measured 2026-10-19: a 22-letter name fits a regular iPhone 16 at 85% with one opponent; with a fourball pair it still needs "…" there; everything fits a Pro Max at full size.
2. **Organizer's own:** Settings → Golf Schedule → a round → **Edit** → **Short name** (up to 24 letters, owner 2026-10-19, starts as the automatic one; saving the automatic name or a blank stores nothing, so it keeps following the rules). Stored by full course name, so a course played twice shares one and moving / deleting rounds can't lose it. `courseDisplayName(full, short)` = the organizer's, else the automatic one.
3. **Saved:** `courseShortNames` in the trip's saved setup settings (`golf_trip_setup.settings`, whitelisted + checked in `lib/platform/savedTripSetup.ts`: text, non-blank, ≤ `COURSE_SHORT_NAME_MAX` (24), ≤ 64 courses). **No database change needed.**

Not yet: the server that builds real Live Activities reads `courseShortNames` (Phase 4).

### Previews show what phones really draw (owner 2026-10-19)

| Surface | Font / layout |
|---|---|
| iPhone Live Activity, Dynamic Island | **Ours** (Barlow / Spectral bundled in the app; Apple allows it — test on a real iPhone in the Xcode step, one developer reported a custom-font Live Activity not appearing). |
| iPhone + Android phone notifications, iPhone lock-screen clock | **The phone's font.** Previews use Inter as the stand-in for Apple's SF Pro, Roboto for Android. |
| Android Live Update (status bar chip + pinned notification) | **Google's standard template only** (Android 16: Standard / BigText / Call / Progress style, no custom views, so no custom layout or fonts): header (one-color small icon, app, trip, when), a title line, one text line, a progress bar while live. The chip = small icon + the tiny-circle text. Our dark maroon is a requested color; Android may show its own. The small icon must be a one-color silhouette (to design; the preview uses an "M"). |

Android text (`androidLiveUpdate()` in `lib/notifications/format.ts`, tested): title `Maroon 3½ – 1½ White` (Individual only `6th · Cade Barone +5`, None the trip name); text by step — popped up `Tee 2:24 vs Collin Ross`, live `3▲ vs Collin Ross · +2 thru 15 · 6th`, round over `W 3&2 vs Collin Ross · Next 2:00 · <course>`, after the last round `W 3&2 vs Collin Ross · Final · 6th`. Win/loss colors can't be relied on in Android's template text, so the words W / L carry it there. Previews: `/dev` → Notifications → Live Activity → "Android pinned Live Update · …".

### Trip Home: bell + chat open the same slide-up sheet (owner 2026-10-19, built)

The bell (notifications) and the chat bubble both open one sheet that **slides up from the bottom to 85% of the screen** (743 of 874px on an iPhone 17 Pro), over the bottom menu, with a grab handle and a dimmed backdrop; tapping the backdrop or ✕ closes it. The settings wheel still goes to the settings page. The real notification list is built separately (another window) and drops into the bell's sheet: today it holds the existing Team Draft notice + Round alerts. Files: `GolfTripHome.tsx` / `.module.css` (`.sheetBackdrop`, `.notificationsDropdown`), `GolfTripChat.tsx` / `.module.css` (`.dialog`).


### Maroon U removed for now (owner request 2026-10-23)
- The Maroon U is planned for a later version. Removed: the `/maroon-u` Coming soon page, The Maroon U card on Golf Trips, the dev-only `/dev/tournament/maroon-u` preview (and its settings page and fixture), and the simulator's Maroon U Active group. Older notes in `docs/app-workflow.md` describe it as it was; git history has the code to bring back.

## Feature: Tournaments by code (spec 2026-10-23, approved 2026-10-23; owner picked: multiple rounds, organizer picks gross or net, strokes only, organizer may sit out)

**What it does / who uses it.** An organizer creates a simple stroke-play tournament and gets a short join code. They send the code to players (text, group chat). Players type the code in the app and are in. The tournament page is deliberately bare: the scorekeeper slide-up, its scorecard (swipe right inside the sheet), and an individual leaderboard styled like the golf trip one. Nothing else (no teams, matches, games, Predict, stats tabs, chat or venue).

**Flow.**
1. Organizer: Tourneys → Create a Tournament → **Tournament** → name, gross or net, then one or more rounds (each: course from the same search as Play with the OpenGolf scorecard, tees, date; + Add round) → Create. Rounds can be added later too, until the tournament ends. The next screen shows the code big (6 characters, e.g. `K7Q-4MZ`) with Copy and Share. The organizer picks **I'm playing** (on by default) or not: an organizer who isn't playing isn't on the leaderboard and gets no scorekeeper, but can still open the tournament, see the code and leaderboard, add rounds and end it.
2. Player: Tourneys → **Join with code** → type the code → sees the tournament name, course and date → Join. Signed-in Maroon account needed (sign in first if not).
3. Tournament page (Tourneys → My Tournaments → the tournament, or straight after joining/creating):
   - Header: tournament name, and the round being shown (course, date) with arrows to step between rounds, like the trip's round header.
   - Individual leaderboard, same look as the trip leaderboard: Pos, Player, To par (whole tournament), Thru and Today (the shown round), Total. Net tournaments rank by net (handicap strokes off on the hardest holes first, the same rule as trips). Tapping a player opens their scorecard. Updates live while people score.
   - Scoring slide-up (the trip / Play scorekeeper), strokes only (no fairway / green / putts): it opens for the current round (the round dated today, else the next one not yet submitted); each player keeps their own card hole by hole; the Scorecard view sits to the right inside the sheet. Scores save as they're entered and show on everyone's leaderboard. Submit locks that round's card.
4. The organizer can end the tournament; it then moves to Past Tournaments for everyone in it.

**Data (Supabase; new file `supabase/tournament_codes.sql`, owner runs it).** `code_tournaments` (id, code unique, name, organizer, organizer plays yes/no, scoring gross/net, status live/ended), `code_tournament_rounds` (tournament, round number, course + tee + par / stroke index JSON, date), `code_tournament_players` (tournament, profile, handicap, joined at), `code_tournament_holes` (tournament, round, profile, hole, strokes), `code_tournament_cards` (tournament, round, profile, submitted at). RLS on with no direct access; the server calls security-definer functions with the signed-in user (same pattern as shared rounds): create, add round, find by code, join, set my strokes, submit a round, end, read leaderboard. Only members read a tournament; a player writes only their own strokes; only the organizer ends it. Codes skip look-alike letters (0/O, 1/I/L). Everyone's scores refresh every 5 seconds while the page is open (same approach as Play's shared rounds).

**Not in this step.** Fairway / green / putt stats, teams or matches, side games, attesting / score corrections, organizer editing other players' scores, payments, the existing Maroon Tournament and organizer-studio pages (left as they are).

**Done when.** In the simulator and on a real account: an organizer creates a tournament and sees a code; a second account joins with the code; both score holes and see each other on the leaderboard live; gross and net rank correctly across two rounds; Submit locks a card; a wrong or ended code shows a clear message; database tests cover create / join / scoring / permissions.

## Feature: Watch codes, read-only tune-in for tournaments and trips (spec 2026-10-23, approved 2026-10-23)

**What it does / who uses it.** Every tournament and every golf trip gets a second code, a **watch code**, separate from the join code. Anyone with it (family, friends, other golfers) can follow along live without being part of the event and without a Maroon account. Spectators can only look. They can't score, join, chat or see anything private. Owner picked: no account needed, golf only for trips, always on.

**Flow.**
1. **Getting the code.** It exists from the start (always on). Tournaments: the organizer sees it next to the join code on the tournament page (**Watch** chip, tap to copy, with Share). Trips: the organizer sees it in Trip Settings (and members can see it on the trip page too, so anyone in the group can share it). Spectator codes look different from join codes so they're never mixed up: 6 characters starting with **W** (e.g. `W4K-9PZ`).
2. **Tuning in.** Tourneys → the same code box (**Join a Tournament** becomes **Join or watch**): a join code goes to joining as before; a watch code opens the watch page. There's also a direct link (`/watch/W4K9PZ`) for sharing in a text, which works signed out (no login screen).
3. **What spectators see.**
   - **Tournament:** the round header (arrows between rounds) and the individual leaderboard, exactly as players see it, tap a player for their scorecard. No scoring sheet, no organizer buttons, no code chips.
   - **Golf trip:** the Golf tab only, the round header, Leaderboard, Matches (match list and match center) and Stats, read-only. Never the Home / Venue / Itinerary tabs, lodging, flights, chat, invites, settings, Games, or Predict.
   - Scores refresh every few seconds while the page is open. No banner (owner: not needed).
4. **When it stops working.** If the tournament or trip is deleted, the watch code shows "This event isn't available." Ended tournaments and finished trips stay watchable (final results).

**Data / security.**
- New column `watch_code` (unique) on `code_tournaments` and on `golf_trips`, filled for existing rows; new SQL file `supabase/watch_codes.sql` (owner runs it).
- Spectators never get database access. The server looks up the watch code with the service key and returns only the read-only leaderboard / match / stats data. No emails, phone numbers, profile ids, join codes, invite links, lodging or chat ever leave the server.
- Player names (and profile photos where the trip already shows them) are visible to spectators, since that's what a leaderboard is.

**Effort note.** Tournaments are quick (their leaderboard is already built from one server reply). Trips are bigger: the trip's Golf tab is put together from several member-only sources, so it needs a spectator version of that loader. I'd build tournaments first, then trips, on one branch.

**Not in this step.** Turning watching off or making a new watch code (always on was chosen; can add later), seeing who's watching, spectator chat or reactions, Predict for spectators.

**Done when.** A signed-out browser can open a tournament's and a trip's watch link and see the live leaderboard (and trip matches / stats) update; nothing private shows; a join code still joins; a watch code can't score or join; a deleted event's watch code says it's unavailable; database tests cover the lookups and that spectator replies leave out private fields.

## Feature: Sign in with Google and Sign in with Apple (spec 2026-10-28, approved 2026-10-28; Step 1 web sign-in built 2026-10-28, uncommitted)

**Owner decisions 2026-10-28.**
- **D1 approved:** Supabase's automatic linking for the same *verified* email is allowed. The existing Supabase user id and permanent profile id stay. Never merge users or profiles by name or by an unverified email.
- **D2 approved if compatible:** `@capgo/capacitor-social-login`, only if it works with our Capacitor 8.5.2; native Google/Apple token + nonce handling and the Supabase hand-off are verified before the native steps are built.
- **D3 build now:** Google-only / Apple-only users can delete their account without a password they don't have, keeping the existing deletion design (profile tombstones, trip hand-off rule, history kept) plus Apple token revocation.
- **D4:** a borrowed Mac with Xcode and the iOS simulator is available for the iOS step; Windows stays the main machine.
- Safeguards: no production auth settings changed or providers enabled; development/test environments only; no credentials in code or chat; the uncommitted `/dev/auth` preview work is left untouched. Provider buttons only appear when Supabase reports that provider as turned on, so the live site looks the same until the owner enables one.
- Automated tests required for: linking, repeat sign-ins, conflicting identities, social-only deletion, onboarding routing.

**Step 1 status (2026-10-28, local only, not committed).** `lib/auth/oauth.ts` (+ tests), `lib/auth/oauthServer.ts` (reads which providers Supabase has on), `POST /api/auth/oauth` (same-origin form only; PKCE), `/auth/callback?flow=oauth` branch (email-link flows unchanged), `components/auth/SocialSignIn.tsx` on `/login` and `/signup` step 1 (hidden with a player code). Tests: unit 6/6; `scripts/auth-local/oauth-regression.mts` 28/28 on the isolated stack (real PKCE codes via reset links; Google/Apple themselves need dev credentials). Older suites `regression.mts` / `password-regression.mts` / `session-regression.mts` currently stop at setup on the shared isolated stack (leftover `v1_player` from 2026-10-21 and changed signup email links), not caused by this step; rebuilding that stack is the owner's call because the mobile work uses it.

**What it does / who uses it.** Anyone signing up or logging in to The Maroon V2 (website, iPhone app, Android app) can tap **Continue with Google** or **Continue with Apple** instead of typing an email and password. Signed-in golfers can also add Google / Apple to the account they already have from **Settings → Sign-in methods**, so they can use either one next time. Email + password, email verification and profile onboarding keep working exactly as now.

**What already exists (inspected 2026-10-28).**
- Web: Supabase Auth with cookie sessions (`@supabase/ssr`). Password login is `POST /api/auth/login`; email links land on `app/auth/callback/route.ts`, which today always sends a code exchange to the password-reset or website-complete page. After any sign-in, `initializeAfterSignIn()` (`lib/profile/profileInitialization.ts`) calls `initialize_my_profile`, which makes a profile only if the account has none (safe to repeat). `getCurrentProfile()` returns signed-out / no-profile / incomplete / ok; incomplete profiles finish setup.
- Native: the Capacitor client is the sibling repo `../maroon-a6-poc` (Android only so far, app id `site.themaroon.app.poc`, no iOS project yet). It keeps its own Supabase session in encrypted storage and calls our server with `Authorization: Bearer` (`POST /api/account/initialize` and `/api/account/me` already accept that).
- `lib/account/reauth.ts` already treats `oauth` as a real sign-in. `POST /api/account/delete` always requires a password, so a Google/Apple-only account cannot delete itself today (App Store blocker; see Step 5).
- Uncommitted dev previews (`/dev/auth/*`, `AuthWelcomePreview`) already sketch "Continue with Google / Apple" buttons. They belong to another work-in-progress and are not touched by this plan; the real screens reuse that look once it's committed.

**Identity rules (unchanged + new).**
- One Supabase account = one permanent profile (`profiles.id = auth.uid()`). Google/Apple are extra *identities* on that same account, never a second profile.
- Profile creation still only happens through `initialize_my_profile` (it already refuses to make a second one).
- **No automatic merging by us.** We never look up another account by email and join them. Supabase itself attaches a new Google/Apple identity to an existing account only when both emails are the same and verified (its built-in rule; see Decision D1). An Apple "Hide My Email" address (`…@privaterelay.appleid.com`) never matches, so it becomes a separate new account; the screen tells the person "Already have an account? Log in with email, then add Apple in Settings."
- Linking from Settings uses Supabase's manual linking (`linkIdentity`), always to the account that is signed in right now. If that Google/Apple login already belongs to a different account, linking is refused with a clear message; nothing is moved or merged.
- No golf rounds, trip memberships, stats or profile rows are created, moved or deleted by this feature.

**Flows.**
1. **Web sign-in (Google + Apple):** button → Supabase OAuth with PKCE (the browser keeps a one-time secret in a cookie) → Google/Apple → `/auth/callback?flow=oauth&returnTo=…` → server exchanges the code, runs `initializeAfterSignIn`, then sends: profile complete → `returnTo` (same allow-list as today) or `/profile`; profile missing/incomplete → the existing onboarding/finish-setup screen.
2. **iPhone:** Apple = native Apple sheet (Face ID). Google = native Google sign-in. The app makes a random nonce, sends its SHA-256 to Apple/Google, receives an ID token, and calls `supabase.auth.signInWithIdToken({ provider, token, nonce })`. Session goes into the existing encrypted storage, then `POST /api/account/initialize` with the bearer token, then the same complete/incomplete routing.
3. **Android:** Google = native Credential Manager (ID token + nonce, same as above). Apple has no native Android sheet, so Apple opens a secure in-app browser with the PKCE OAuth flow and returns to the app through a verified App Link; the app finishes the code exchange itself.
4. **Settings → Sign-in methods (new card on `/settings` and the app's Settings):** shows Email/password, Google, Apple with Linked / Add. Add = sign in with that provider again while signed in → linked to *this* account. Shows the Apple relay address when that's what Apple shared. (Unlinking is not included unless the owner asks.)
5. **Errors (all shown in plain words, nobody left half signed-in):** cancelled ("Sign-in cancelled", no error tone), access denied, expired/invalid token or nonce mismatch, network/timeout, provider not enabled yet, "This Google/Apple login is already used by another Maroon account", Supabase manual linking turned off, closed (deleted) account.

**Where things live.**
- Web: new `lib/auth/oauth.ts` (flow names, safe redirect building, error → message mapping, pure + unit tested); `authCallbackPath` gains `oauth` / `link` flows; buttons on `/login` and the sign-up screen; Sign-in methods card in `app/settings`.
- Native (`../maroon-a6-poc`): one plugin for Google + Apple (proposed `@capgo/capacitor-social-login`, handles nonce on both platforms) plus `@capacitor/browser` / `@capacitor/app` for Apple-on-Android; deep-link handler; iOS project added when the Mac step is ready.
- Server: `public/.well-known/apple-app-site-association` and `assetlinks.json` for verified return links. No new database tables. No SQL.

**Secrets.** Google client secret and Apple's `.p8` key / client-secret JWT go **only** in the Supabase dashboard (and, for Step 5, Vercel server-only env vars such as `APPLE_PRIVATE_KEY`). Never `NEXT_PUBLIC_`, never in the app bundle, never committed. Client IDs are public and are fine in app config.

**Build steps (one commit each, each tested before the next).**
1. Web sign-in + callback routing + error handling, against the isolated local Supabase stack (`maroon-auth-test`) with dev-only Google/Apple test apps.
2. Settings → Sign-in methods (web linking + duplicate-identity handling).
3. Native Android: Google native, Apple via browser + App Link, linking from app Settings.
4. Native iOS: Apple native, Google native (needs a Mac / Xcode, see D4).
5. (If approved, D3) Re-confirm-it's-you with Google/Apple for delete account + device sign-out, and revoke the Apple token on account deletion (Apple requirement).
6. Physical-device checklist on a real iPhone and a real Android phone (owner runs, I provide the steps).

**Tests.** Unit tests for flow/redirect/error mapping and complete-vs-incomplete routing; local-stack regression: new Google user → onboarding; existing complete user signs in with Google (same verified email) → normal app, no onboarding, same profile id, same round/trip counts; Apple relay → separate new account, nothing merged; link Google in Settings → same profile id; link a Google already used elsewhere → refused, both accounts unchanged; cancel/deny/bad nonce leave no session; existing password + email-verification regression suites still pass. Device: each provider on each platform, cold start, app killed mid-flow, airplane mode, denied permission.

**Decisions for the owner.**
- **D1 Supabase same-email linking:** Supabase automatically attaches Google/Apple to an existing account when both emails match and are verified. Accept that (recommended; it's how "existing users don't redo onboarding" works), or require everyone to link manually from Settings?
- **D2 Native plugin:** `@capgo/capacitor-social-login` (one plugin for both, recommended) vs separate Apple + Google plugins.
- **D3 Step 5 now or later:** without it, a Google/Apple-only user can't delete their account, which the App Store rejects.
- **D4 iOS build machine:** this PC is Windows; iOS builds and physical iPhone testing need a Mac (own or cloud Mac). Android can be done here.

**Not in this step.** Unlinking providers, other providers (Facebook etc.), changing email/password flows, any production dashboard change, any SQL.

**Done when.** On the local stack and dev provider apps: Google and Apple sign-in work on web, Android and iPhone; existing complete profiles go straight in; new accounts get onboarding; no second profile is ever made; linking in Settings adds to the current account and refuses duplicates; every error case shows a clear message and leaves no half session; no secret is in client code or git; all existing auth regressions pass; owner confirms the physical-device checklist on one iPhone and one Android phone. Production providers stay off until the owner approves.

## Feature: Pending accounts, onboarding activation & 13+ eligibility — Phase 0 architecture (approved 2026-10-28; SPEC ONLY — nothing built, no SQL)

**Status.** Phase 0 = this specification. No application code, SQL migration, Supabase setting or deployment is part of
it. Every later phase needs its own approval, tests and review. `accounts-a1` (`../MM-Website-a1`) stays unmerged and
untouched. The Apple/Google work in progress in this working directory (section above, "Sign in with Google and Sign in
with Apple") is not overwritten; Phase 7 integrates with it.

**What it does / who uses it.** Everyone who creates a Maroon V2 account (website, iPhone, Android), by email + password
or by Apple / Google. An account is only a usable golfer once onboarding is finished and the server has activated it.
The Maroon is strictly for people **13 and older**.

### 1. Approved flows (existing designs and screen order kept; dev previews at `/dev` → Authentication)

**Email registration**
1. Welcome — Sign Up or Log In.
2. Sign Up — email + password, with Terms of Service and Privacy Policy links.
3. Verification Code — proves the person owns the email.
4. Email Confirmed — confirmation screen (also the landing page when the emailed link is used instead of the code).
5. Name + Username — saves the golfer's identity details.
6. Birthday — decides whether the person is at least 13.
7. Profile Photo — optional.
8. Settings — privacy preference (Public / Private) and notification settings.
9. **Finish** — the button on Settings; validates everything on the server and activates the profile.
10. Profile Created — shown **only** after the server confirms activation.
11. Let's Go — goes straight to Play.

**Apple / Google registration.** Same Sign Up screen → provider sign-in → **skips** Verification Code, Email Confirmed
and password → Name + Username (prefilled where the provider gives a name) → Birthday → Profile Photo → Settings →
Finish → Profile Created → Play. Only Finish activates.

**Login.** Active → Play. Pending → resume at the first unfinished required step. Ineligible → access denied with an
eligibility message (no usable session is kept).

**Password recovery (screens kept: Forgot Password → recovery verification → Reset Password).**
| Piece | Real today (this working directory) | Designed only (simulator) |
|---|---|---|
| Forgot Password | **Email link**: `POST /api/auth/forgot-password` → `resetPasswordForEmail` → `/auth/callback` → `/reset-password` | Email + "Send code" screen |
| Recovery verification | none — the link itself is the proof | 6-digit "Enter Code To Reset" screen (`/dev/auth/reset-code`) |
| Reset Password | `/reset-password` + `POST /api/auth/reset-password`: only a session from the recovery link, used within 1 hour; signs out every session afterwards | same screen, reached after the code |
| Sign-up verification | **Email link** only (`signUp` → link). The 6-digit code check exists only in `accounts-a1` (not here) | 6-digit Verification Code screen |

The code-based recovery and code-based sign-up verification are **not operational** until a later phase builds them
(Supabase OTP `verifyOtp`, email template with the code). Both links and codes may be supported; the phone app needs
codes (email links don't return into the app without deep-link setup).

### 2. Account lifecycle

| State | Definition | Allowed | Blocked |
|---|---|---|---|
| **Pending** | A Supabase Auth identity exists; Finish has not succeeded | resume onboarding; save name/username, birthday, photo, settings; sign out; delete the account | Play, every golf feature, being found or viewed by anyone else (search, friends, public profile, history) |
| **Active** | authentication satisfied (email verified, or Apple/Google); required golfer details validated; birthday eligibility confirmed; current Terms accepted; Finish succeeded and `activated_at` is set | normal app | — |
| **Ineligible** | determined to be under 13 (or otherwise age-ineligible) | the eligibility message; request a birthday correction; delete the account | every authenticated service; sessions revoked |

- Transitions: Pending → Active **only** by Finish. Pending → Ineligible when an under-13 birthday is submitted.
  Active → Ineligible only through an approved birthday correction (§5). Ineligible → Pending only through an approved
  correction. Nothing else.
- Permanent identity is unchanged: one Supabase account = one permanent profile (`profiles.id = auth.uid()`), made only by
  `initialize_my_profile` (`on conflict (id) do nothing`). Apple / Google are extra identities on the same account, never
  a second profile.
- `activated_at` is set once and never cleared; ineligibility is recorded separately, so history is kept.

### 3. Database and security architecture (proposed; built in Phase 1+)
- `profiles.activated_at timestamptz` — set only by the activation function.
- Private, server-only tables (RLS on, `revoke all` from `public`/`anon`/`authenticated`, `service_role` only):
  - `account_birthdates` (account → `auth.users` on delete cascade, birth date, recorded at, source);
  - `account_eligibility` (account, status `ineligible` / `review`, reason, decided at);
  - `terms_acceptances` (account, document, version, accepted at, method; Privacy Policy acknowledgement recorded the same
    way) — rebuilt here, not merged from `accounts-a1`;
  - `pending_invitations` (account, kind, invitation reference, created at) — invitation *intent* only (§7);
  - `birthdate_corrections` (audit log of requests and decisions).
- Server-only `security definer` functions (pinned `search_path`; the account always comes from the verified session,
  never a request body): `profile_is_active`, `set_my_birthdate` (write-once), `activate_my_profile`,
  `record_terms_acceptance`, `close_ineligible_registration`, `admin_correct_birthdate`.
- **Active-only enforcement, every layer:**
  - Pages: Play (`app/page.tsx`), `app/play/*`, golf trip, tournament, rounds and profile pages send Pending to resume
    onboarding and Ineligible to the eligibility message.
  - APIs: every authenticated golf / social API requires Active through `getCurrentProfile` /
    `getCurrentProfileForRequest` (cookie **or** `Authorization: Bearer`, already supported by `lib/supabase/server.ts`).
    Includes the routes that today only call `auth.getUser()` (inspected 2026-10-28: `code-tournaments` 6, `rounds` 4,
    `wagers` 3, `platform` 3, `fantasy` 2, `courses`, `portal`, `account`).
  - Database: `profile_is_active()` replaces "complete" in the `require_complete_profile` trigger (today only
    `scoring_group_players`, `player_rounds`, `shared_round_players`) and in the account-deletion hand-off checks, and is
    added to golf-table write policies.
  - Visibility: search, friends, public profile and `get_profile_history` only ever return Active profiles. (Today a
    profile counts as finished as soon as name + username exist, which under this flow would be before Finish.)
- Sessions: ineligible lockout reuses the `account_deletion.sql` revocation (`session_is_revoked`, restrictive
  `active_account_only` policies) so not-yet-expired JWTs stop working.

### 4. Age and privacy requirements
- **13+ only.** Age is computed on the server from the stored date (not trusted from the client). 29 February counts as
  1 March in non-leap years. Eligibility is checked when the birthday is submitted **and again by Finish**, on every
  registration path (email, Apple, Google, future native sign-in).
- **Birthday is private:** stored only in `account_birthdates`; never in `profiles`, never returned to the client after
  entry (only "eligible: yes/no"), never logged, never shown on any profile.
- **Under 13 submitted:** in one server operation — onboarding stops, account marked Ineligible, all sessions revoked,
  protected functionality blocked, safe cleanup started (§6). It is never activated and never appears in search or
  social features.
- **Not used:** no email fingerprint / HMAC retention of ineligible registrations (owner decision); no device-only lock
  as a security boundary (a device hint may exist for UX only).

### 5. Birthday: write-once and correction process
- `set_my_birthdate` saves once. A second submission is refused: "Contact support to correct your birthday." There is no
  self-service edit, so an under-13 result can't be retried with a different date.
- **Correction:** Settings → Account (or the eligibility message) → *Request a birthday correction* → a support request to
  the support address with a reason (no new date typed into the app). Support verifies (evidence when eligibility would
  change). An admin applies it with `admin_correct_birthdate` (admin-only, reason required, audit entry). Eligibility is
  re-evaluated at once: Active corrected to under 13 → Ineligible (restricted, records kept, review); Ineligible corrected
  to 13+ → Pending (finish onboarding again). One open request per account.
- Accounts in manual review stay restricted until resolved. No fixed review deadline (owner decision).

### 6. Ineligible cleanup (safe, data-minimizing)
- **Full removal only when all are true:** never activated; no player claim; no golf trip / tournament membership; no
  rounds, scores or invitation acceptances; the account is the verified session's own. Then: delete the Supabase Auth user
  through the server admin API (SQL can't safely delete `auth.users`), and remove the profile row, birthday, Terms rows and
  pending invitations. Reuses `lib/account/accountDeletion.ts` and the deletion retry job.
- **Otherwise:** lock (Ineligible, sessions revoked, hidden) and flag for review. Never delete another person's account,
  shared records or existing golf records.
- Abandoned unverified Pending accounts: covered by the already-planned 30-day cleanup (Step 3 deletion decision D4).

### 7. Golf Trip and tournament invitations during onboarding
- Invitation links (`/golf-trips/invite/[token]`, `/tournaments/invite/[token]`, `/tournaments/code/invite/[token]`) keep
  working for Pending accounts: they can view the invitation; "accept" stores **intent** in `pending_invitations`. A
  Pending account never gets an active membership (`golf_trip_members.invitation_status` stays `pending`) or golf access.
  This replaces today's rule where `tripProfileId()` lets unfinished profiles accept.
- At Finish, after activation succeeds: each valid invitation is accepted with the existing accept rules — repeat-safe,
  never overwriting an existing member or organizer row, skipping revoked / expired / declined invitations.
  **Invitation processing is optional:** a failed or skipped invitation never undoes or blocks an otherwise valid
  activation; the result is reported on Profile Created.

### 8. Finish (the definitive activation operation)
`POST /api/account/finish` (cookie or bearer; no account id in the body), in order:
1. Authenticate the caller; refuse closed (deletion) or Ineligible accounts.
2. Verification: email confirmed, or an Apple/Google identity.
3. Eligibility: birthday on file and 13+ today.
4. Name and username valid (database rules, unique).
5. Required onboarding information present (profile initialized; Terms).
6. Current Terms version accepted (Privacy Policy acknowledged).
7. Privacy preference valid (Public / Private).
8. Activate atomically: one transaction with the profile row locked (`for update`) sets `activated_at`. **Idempotent:** a
   repeat or concurrent Finish returns the same success and changes nothing.
9. Process pending invitation intent (§7) without affecting the activation result.
10. Return `{ activated: true }` (+ invitation results).

Only then does the UI show Profile Created; its route checks Active on the server and otherwise sends the person back to
resume. Let's Go → Play. **If Finish fails**, nothing saved is lost; the person stays on Settings with a recoverable
message naming the step to fix.

**Resuming onboarding** is derived from saved data (verified? name + username? birthday? Terms? activated?), so it works
on any device and after the app is closed. Photo and Settings are optional and never block resuming.

### 9. Terms of Service and Privacy Policy
- Terms of Service linked from Sign Up; Privacy Policy linked from Sign Up and Settings.
- Acceptance of the Terms (with version) and acknowledgement of the Privacy Policy are recorded on the server: in the
  email sign-up request, or on return from Apple/Google. Finish requires the **current** version; if it changed, a short
  "accept updated Terms" step appears before Finish.
- Final legal documents are required before launch. No legal text is invented here, and draft pages are not legally
  approved documents.

### 10. Existing accounts (migration rules)
- Preserved without change: permanent profile id, rounds and statistics, tournament history, Golf Trip memberships,
  friend relationships, every other record. No duplicate profiles.
- Backfill: existing **complete** profiles get `activated_at`, **only after** excluding deleted / deletion-pending,
  restricted or otherwise exceptional accounts (closed accounts, tombstones, accounts under review). Exclusions are listed
  and reviewed before the backfill runs. Incomplete existing profiles become Pending and use normal onboarding.
- **Missing birthday:** at the next login, before any golf feature, the account must complete the Birthday step (same
  screen). No grace period. 13+ → saved, normal access resumes with the same profile. Under 13 → restricted and sent to
  review / cleanup (§6); historical and shared data are never blindly deleted.
- The migration must be repeat-safe and run only after its prerequisite SQL.

### 11. Security and mobile requirements (kept or planned)
Email/password verification and recovery; Apple/Google sign-in; one permanent identity per account; secure linking of
extra login methods (Settings → Sign-in methods, manual `linkIdentity` to the signed-in account); protection against
duplicate profiles; passwordless re-authentication for Apple/Google-only accounts (they have no password; needed for
deletion and device sign-out — App Store requirement); account deletion; session management; private birthday storage;
server-side validation; API **and** database Pending/Ineligible restrictions; native iOS/Android compatibility (bearer
tokens, OTP codes rather than links); safe resume; no public exposure of incomplete profiles.
- **Identity linking caution:** a matching email address alone is not proof that two logins are the same person. Only
  Supabase's own same-*verified*-email linking (approved in the Google/Apple section, D1) and explicit signed-in manual
  linking are allowed; we never merge accounts or profiles by email or name. Apple "Hide My Email" produces a separate
  account by design.

### 12. Phased roadmap (each phase: separate approval, tests, review)
1. **Phase 1 — Database activation foundation:** `supabase/account_activation.sql` (tables, functions,
   `profile_is_active`, trigger/policy changes, reviewed legacy backfill) with isolated database tests. Not run in production.
2. **Phase 2 — Server account states and eligibility rules:** `lib/account/age.ts`; `pending` / `ineligible` / Active in
   `lib/profile/currentProfile.ts`; `tripProfileId` change.
3. **Phase 3 — Account APIs, Finish, resume:** `api/account/birthday`, `api/account/finish`, `api/account/onboarding`,
   `api/account/birthday-correction`, Terms recording in `api/auth/signup`.
4. **Phase 4 — Ineligible restriction and cleanup.**
5. **Phase 5 — Active-only access across pages, APIs and database policies.**
6. **Phase 6 — Connect the existing onboarding UI** (the approved `/dev/auth` designs) to the real APIs, including code
   verification and code-based recovery.
7. **Phase 7 — Apple/Google integration:** new provider accounts become Pending and go through onboarding (coordinated
   with the in-progress work above).
8. **Phase 8 — Legal documents, provider configuration, production migrations, end-to-end testing.**

### 13. Implementation dependencies
- Owner: legal review (§15); final Terms / Privacy text and versions; Supabase dashboard (custom SMTP — the built-in sender
  allows only a few emails an hour — OTP email templates containing the code, OTP expiry, Apple/Google providers).
- Database order in production (backup first): `profile_initialization.sql` → `account_deletion.sql` →
  `account_activation.sql`, then deploy. (Per project notes the first two were not in production as of 2026-10-17;
  re-check before Phase 8.)
- Code: the in-progress Apple/Google web work committed before Phase 7; the isolated auth test stack
  (`scripts/auth-local`) rebuilt (its older suites stop at setup, per the section above) before Phase 1 tests.
- `accounts-a1` stays separate; any idea reused from it is rebuilt here, not merged.

### 14. Test and acceptance criteria
- **Database (Phase 1):** birthday write-once; 13th birthday today, day before, 29 Feb; under 13 → Ineligible; Finish
  refuses each missing requirement; Finish repeat and concurrent → one activation; backfill activates only eligible
  complete profiles and skips exclusions; legacy records unchanged (row counts and ids before/after); Pending blocked by
  triggers and policies; Pending/Ineligible invisible in search, friends and history; cleanup deletes only qualifying
  accounts and never another account's rows.
- **Server/API (Phases 2–5):** each state on each guarded route (cookie and bearer); caller can't act for another account;
  Finish failures keep progress; invitation intent processed once, never overwrites members/organizers, skips expired /
  revoked ones, never blocks activation; Ineligible sessions revoked.
- **UI (Phase 6):** full email flow and Apple/Google flow end to end; resume after closing at every step; Profile Created
  never shown without activation; Let's Go → Play; legacy account forced to Birthday before golf features.
- **Regression:** existing auth, password, session, deletion and Apple/Google suites still pass; TypeScript and the full
  test suite pass.
- **Done (whole feature) when:** no Pending or Ineligible account can reach Play, a golf API or a golf-table write; Finish
  is proven idempotent and concurrency-safe; legacy profiles and golf records survive the migration unchanged; legal
  launch blockers are resolved.

### 15. Launch blockers and unresolved legal requirements
- **RELEASE-BLOCKING legal/privacy review — age-screen order.** Approved product direction keeps Birthday **after**
  Verification and Name + Username. Its legal compliance is **not** approved. Review must cover: collecting personal
  information (email, password, name, username, and Apple/Google profile data) before an under-13 user is identified;
  Supabase creating an Auth record (and sending a verification email) before the birthday step; data-minimization and
  retention requirements; COPPA and other applicable child-privacy laws; whether age screening must move before
  registration. If review finds the order impermissible, this architecture is revised before release. Pending status and
  later deletion are **not** evidence of legal compliance.
- Final Terms of Service and Privacy Policy (none exist on this branch; drafts elsewhere are not approved text).
- Passwordless re-authentication for Apple/Google-only accounts (deletion and device sign-out) — App Store requirement.
- Code-based verification and recovery built and tested (today: links only on this branch).
- Supabase custom SMTP and OTP templates configured; production migrations run in order.

### Relationship to earlier sections (reconciled 2026-10-28)
- *Accounts Step 2 — Profile states:* "complete = username + display name → everything" and "complete is derived, nothing
  to backfill" are superseded for access purposes: access now requires **Active** (`activated_at`). Name + username
  remain required inputs to Finish.
- *Accounts Step 2 — open decision on incomplete profiles accepting trip invites:* resolved by §7 (intent held, accepted at
  Finish).
- *Sign in with Google and Sign in with Apple — Flow 1 routing* ("complete → returnTo or `/profile`; incomplete →
  finish setup") becomes "Active → Play / return page; Pending → resume onboarding; Ineligible → message" in Phase 7.

### Phase 6 — onboarding UI connected (built + approved 2026-10-29; committed locally; NOT public)
- **Switch:** `MAROON_V2_ONBOARDING=on` (exactly "on"; off by default). Off → every new page and `POST /api/auth/verify-code`
  answer 404 and nothing else changes. Independent of `MAROON_ACCOUNT_ENFORCEMENT` and of the database activation switch.
- **Real screens** (the approved `/dev/auth` designs, same CSS modules): `/start` Welcome, `/start/sign-up`,
  `/start/password`, `/start/verify`, `/start/confirmed`, `/start/log-in`, `/start/forgot`, `/start/reset-code`,
  `/start/reset-password` (public); `/onboarding` (resume), `/onboarding/name|birthday|photo|settings|created` (any signed-in
  state; each page asks the server for the account's step and only shows the screen that step allows —
  `lib/account/onboardingRoutes.ts`). Profile Created only for an account the server confirms Active; Let's go → Play (`/`).
- **Order (D1):** Sign up (email) → Create password (account made here) → Verification Code → Email Confirmed → Name →
  Birthday → Photo → Settings → Finish → Profile Created. The dev previews list the code before the password; the real
  progress bar follows the real order.
- **Codes:** `POST /api/auth/verify-code { email, code, type: signup|recovery, client?: "app" }` → Supabase `verifyOtp`.
  5 tries per address per kind per 15 minutes (`supabase/auth_code_attempts.sql`, SHA-256 of the address only), plus
  Supabase's per-IP limit. Wrong / expired / used code and unknown address → one identical answer. Website: session in
  cookies; app: session returned in the reply (no cookies).
- **Recovery:** Forgot → reset code → `/start/reset-password` → existing `POST /api/auth/reset-password` (code or link
  session within the hour; signs every session out) → Log in.
- **Link fallback:** the same emails also carry the link; `next: "/onboarding"` / `"/start"` make it land on Email
  Confirmed / Set a new password (`lib/auth/websiteFlow.ts`).
- **Terms:** a "By continuing, you agree…" line on Sign up; the current versions are recorded right after verification and,
  if still missing (or changed), on Finish with a line on Settings. No links until final legal texts exist.
- **`/account/status`:** with the switch on, Pending and Active-needs-birthday accounts are sent straight to their step.
- **Hosted prerequisites (owner, later):** add `{{ .Token }}` to the Confirm signup and Reset password templates (local
  versions: `scripts/auth-local/templates/`), allow `<site>/auth/callback` redirects, run `auth_code_attempts.sql` after
  `account_activation.sql`, publish legal versions.
- **Known gaps:** name / photo / privacy saves (`/api/account/profile|photo|privacy`) and the trip-invite accept route are
  cookie-only, so the phone app can't call them yet (verify-code, birthday, finish, onboarding, terms accept Bearer);
  the Notifications switch has nothing to save to yet; Google / Apple buttons are hidden on these screens until Phase 7.

### Phase 7A — authentication polish and test repairs (built + approved 2026-10-29; committed locally)
- **Profile Created is one-time.** Website Finish sets `maroon_just_activated` (HttpOnly, SameSite=Strict, 10 minutes)
  holding the account's own `activated_at` — no id, no secret — only when that activation is under 10 minutes old. The
  page shows only when the value equals the database's `activated_at` for the signed-in account and is still fresh;
  on screen it calls `POST /api/account/activation-seen`, which deletes the cookie. Everyone else (returning Active
  users, refresh, revisits, forged or expired markers) goes to Play. Viewing it never activates anything.
  (`lib/account/activationMarker.ts`.) The phone app will need its own equivalent in Phase 7B.
- **Test repairs.** `POST /api/auth/signout` (app token) answered 503 for a token whose session or account no longer
  exists; it now treats Supabase's 401/403/404 as already signed out, like the website path. The deletion test sent golfer
  C's leftover cookies with A's token, which the cookie/Bearer conflict rule (since `e73b73e9`) rightly refuses; it now
  sends an app request with no cookies, and the conflict refusal is tested separately.
- **Notification preference: not built.** The approved notifications plan makes alerts on/off per phone and per kind,
  with device and preference tables owned by the notifications work (another window). A per-account switch here would
  be a competing system, so the onboarding switch still saves nothing until that structure exists.

### Phase 7B — mobile account APIs (built + approved 2026-10-29; committed locally)
- `/api/account/profile` (POST, PATCH), `/api/account/photo` (POST, DELETE), `/api/account/privacy` (PUT) and the Golf
  Trip invitation accept / decline routes take a website cookie **or** an app `Authorization: Bearer` token, through one
  shared check (`lib/account/selfServiceRequest.ts`): the verified identity resolver (invalid, expired, revoked or
  mismatched cookie/token → signed out), the Phase 3 cross-site check for cookie requests only, private no-store replies.
- Ineligible, under-review and closed accounts are refused (403) by these routes wherever the lifecycle foundation is
  installed — enforcement on or off. Before this, the access policy let them change name / photo / privacy, because
  "account" paths pass the gate untouched. Without the foundation the routes behave exactly as before.
- Account and profile ids always come from the session; ids in the body are ignored. Username rules + uniqueness, photo
  type / size checks and the photo folder (server-chosen, the caller's own) are unchanged.
- Invitations: Pending + enforcement on → held (membership at Finish), as before; no invitation expiry exists in the
  schema (a link lasts until accepted, declined or replaced). Tournament invitation routes are unchanged (cookie only).

### Phase 7C — web Google / Apple sign-in joins the onboarding lifecycle (built 2026-10-29; awaiting review)
- **Routing** (only with `MAROON_V2_ONBOARDING=on`; off = unchanged, `/profile`): after Google / Apple the callback sends
  the person to `/onboarding`, which routes by lifecycle — Pending → next required step (Name for a new account),
  Active → Play, Active without birthday → Birthday, Ineligible / restricted / closed → `/account/status`, unknown →
  `/account/status`. An allow-listed return page (invite / dashboard) still wins. A sign-in started on the `/start`
  screens (`onboarding=1`) returns cancel / failure to `/start/log-in?error=…` (fixed words only).
- **Screens:** `/start/sign-up` and `/start/log-in` show "or" + Continue with Google / Apple only for providers switched
  on in Supabase (unchanged rule); same styles as the Sign up design. Provider accounts skip Verification Code, Email
  Confirmed and Create password; Name, Birthday (13+), Settings (privacy) and Finish are still required.
- **Name:** Google's given / family name or Apple's first-sign-in full name only PREFILLS the Name screen (editable);
  nothing is written to the profile until the person saves, and the Name step only saves an incomplete profile, so an
  existing name is never replaced.
- **Terms:** provider accounts have no code step, so the current Terms / Privacy are accepted on Settings at Finish
  (the existing "terms" step). Final legal texts remain a launch blocker.
- **Identity:** one profile per Supabase account (`initialize_my_profile`, idempotent; profile id = account id).
  Matching names never merge. Apple Hide My Email = its own account unless linked while signed in (Phase 7D).
  Supabase's automatic linking of a provider login to an existing account with the same VERIFIED email (decision D1)
  can only be exercised with real provider credentials — open risk to verify: an unverified email/password account
  for the same address must not be taken over.
- **Fix found while testing:** onboarding steps no longer call `router.refresh()` after moving on; the refresh of the
  finished step raced the move (Birthday could jump to Settings and skip Photo).
- **Local tests only:** `AUTH_LOCAL_PROVIDERS=on node scripts/auth-local/setup.mjs` switches Google + Apple on with dummy
  local credentials; the browser test intercepts Supabase's authorize step (nothing reaches Google / Apple).

## Feature: Play page ribbon content — admin-posted Explore, Courses, Equipment, Teaching & News (spec 2026-10-29; database, server and uploads built 2026-10-30 on `cam/explore-content`, NOT live)

**Build status (2026-10-30).** Built and tested locally: `supabase/ribbon_content.sql`, `/api/content/*`, `/join-team/[token]`, R2 uploads. `supabase/ribbon_content.sql` has NOT been run on any real database, so production keeps showing built-in content (the Play page falls back when the tables can't be read). Still to do: run it on `maroon-auth-dev` and test signed in end to end, get Cade's OK, then production. Changes from the plan below:
- Posts open in the existing full-screen article, so there is no `slug` column and no `/explore/[slug]` page.
- `ribbon_content` also stores `format` and `cover_video_url`. One-time invite links are `content_team` rows with no `profile_id` until used, which keeps it to two tables.
- Not built: a Poster editing their own live post as a new pending version. Posters ask an Admin to edit or unpublish a live post.
- Uploads: photos up to 15 MB, videos up to 500 MB. Files from a post that is never saved stay in R2.


**What it does / who uses it.** The Play page ribbon (Explore · Courses · Equipment · Teaching · News, `components/platform/PlatformHome.tsx`) stops being hard-coded. Content Admins approve and publish; Posters they invite write drafts (see **Roles, approval and invites** below). A published post shows up for everyone the next time they open that tab — no code change, no redeploy, no App Store update. Everyone sees the same posts. Visitors and signed-in players only read.

**Owner decisions (2026-10-29).** Only the content team posts (Admins + invited Posters, 2026-10-30). A post can include anything (photos, text, links, video, a full article). Explore always shows a trip promo, and admins can put in a new weekly trip plan.

**Tech stack.** Existing only: Next.js App Router, Supabase (two new tables), Cloudflare R2 for photos/video (existing bucket and presigned-upload pattern from `app/api/portal/admin/broadcast/playlist/upload/*`, new `ribbon/` folder), a new server-side guard for content roles (pattern copied from `requirePlatformAdmin`). No new service, package or key.

**Pages and flows.**
- Public (no sign-in): Play page ribbon tabs read published content. Tapping a post opens a post page, `/explore/[slug]`.
- **Two kinds of post (owner request 2026-10-30):**
  - **Story:** an ESPN-style article. Card shows cover photo, headline, intro line and "Read · N min". Tapping opens a full-screen article page: cover photo, kicker (The Maroon · tab), headline, intro line, date and read time (no author), then the body in the order written: paragraphs, subheadings, photos with captions, videos (uploaded file or YouTube link) with captions, quotes and link buttons. "More from [tab]" at the end.
  - **Quick post:** one photo or one video plus a short message (up to 200 characters). Card shows the photo (or the video playing silently) with the message; tapping opens the photo or video full width with the message and date.
  - The editor starts with a Story / Quick post choice; Story blocks can be moved up and down; "See the full article" opens the full page preview before saving.
- Explore tab: the **Featured trip** card is always there. It shows the newest published trip plan; if none is published, it falls back to today's built-in Palm Springs plan, so the spot is never empty. "Plan this trip" keeps working exactly as today. Regular Explore posts appear below the featured trip.
- Courses tab: posts (e.g. "Course of the week") sit below the existing course search, which is unchanged (owner request 2026-10-30).
- Equipment, Teaching, News: a list of posts only, newest first. The old built-in photo + headline cards are removed (owner request 2026-11-02, built). With no posts, players see a short "No posts yet" line so the tab doesn't look broken.
- Courses tab clean-up (owner request 2026-11-02, built): remove the empty space under the course search (`.panel` `min-height:460px`) so posts follow right after it, and remove the sentence "Or type at least two letters to search courses across the country." Search itself doesn't change.
  - Done means: on a phone-sized screen, Courses has no gap above its posts and no such sentence; Equipment, Teaching and News show no built-in card, with posts first when there are any and the "No posts yet" line when there aren't, for each role; Explore's featured trip and the course search are unchanged; TypeScript, lint and tests pass; checked in the dev simulator.
- **Feed order on every tab (owner request 2026-10-30, built):**
  - Permanent content always comes first: featured trip (Explore), course search (Courses). Equipment, Teaching and News have no permanent content. Then **+ Add to [tab]** for the content team, then posts.
  - The newest post is at the top, by when it went live. Drafts and waiting posts count from their last save.
  - A scheduled post (only Admins and its author can see it) counts from when it was last saved, not its future date, so it can't sit above a newer live post. When its date arrives it moves to the top as the newest post.
  - Done means: a post published now is first under the permanent content on all five tabs, including with a scheduled post on the tab; times are compared as real times, not as text; tests cover both; TypeScript, lint and tests pass; checked in the dev simulator.
- Content team only (Admins and Posters, see roles below). Admins also get a **Content team** screen at `/settings/content-team` (the old `/portal/admin` area was retired on main 2026-10-29) and a **Waiting for approval** list.
  - **Editing happens on the Play page itself**, not a separate-looking screen (owner decision 2026-10-29; mockup: https://claude.ai/artifact/CkLH2AKc4xqAx6QSRJkWEQ). Admins see the exact same Play page and ribbon as everyone else, plus: a thin gold admin bar at the top with an **Admin / Player** switch (Player shows exactly what everyone sees: drafts and scheduled posts hidden, no admin buttons); an **+ Add to [tab]** button at the top of each tab's posts; and on each post card a status pill (Live / Scheduled + date / Draft) and an **Edit** button. The featured trip card has a **Swap trip** button.
  - Tabs stay separate: there is no "All" view, and a post added from a tab can only go on that tab.
  - **No author is shown** anywhere (not on cards, not in the admin view). `created_by`/`updated_by` are still stored for the record but never displayed.
  - Posts use the same card look as today's Featured trip card (photo with the title and caption over it). Equipment, Teaching and News have no photo header (removed 2026-11-02). Courses posts sit below the existing course search.
  - Add / Edit opens a bottom sheet in the app's cream style: cover photo, title, caption, "+ more" for extra photos / video / link button / full article, a live preview card, optional schedule date, then Publish now / Schedule / Save draft (editing also offers Unpublish and Delete with a confirm step). Missing title or schedule date shows a plain message saying what to fill in.
  - **New post** form: tab, title, short summary, cover photo, body made of blocks in any order (text, photo, photo gallery, video upload or YouTube link, link button), publish date.
  - **New trip plan** form (Explore only), the same fields the featured trip uses today: city, region, length, number of players, photo, and 1–3 price levels, each with a label, price, lodging, courses, day-by-day plan and what's included.
  - Buttons: Save draft, Schedule (pick a date and time), Publish now, Unpublish, Delete (with a confirm step).
- **Previewing before the world sees it:**
  1. A live phone-sized preview next to the form, built from the same card and post-page components the app uses, so it can't look different.
  2. Drafts and scheduled items also show **inside the real app, only for admins**, with a "DRAFT — only admins can see this" label, so you can check them in the iPhone simulator or on a phone before publishing.

**Roles, approval and invites (owner decisions 2026-10-30).**
- **Two roles, for this feature only:**
  - **Admin:** posts and publishes directly; approves or sends back Posters' drafts; edits, unpublishes and deletes any post; invites and removes Posters.
  - **Poster:** writes posts and trip plans as drafts and sends them for approval; edits only their own drafts; cannot publish, delete or touch anyone else's posts; cannot invite anyone.
- **Who is an Admin:** accounts with `profiles.platform_role = 'admin'` (Cade and Cam; set by hand, as today) plus anyone in `content_team` with role `admin`. Only Admins can invite Posters. There are only two Admins (Cade and Cam); Admins cannot invite or create other Admins from the app (owner decision 2026-10-30), so `content_team.role` is always `poster`.
- **Approval flow:**
  1. Poster fills in the post and taps **Send for approval** (or **Save draft** to finish later). The card shows "Waiting for approval" to the Poster.
  2. Admins see a **Waiting for approval (N)** count in the gold admin bar; tapping it opens the list. Each item opens in the same preview as the live card.
  3. Admin taps **Approve & publish**, **Approve & schedule** (pick a date), or **Send back** with a short note. Sent-back posts show the note to the Poster, who fixes and resends.
  4. A Poster editing their own already-published post creates a new pending version; the live version stays up until an Admin approves the change.
- **Where everything lives (2026-10-30):**
  - **Play page, gold admin bar** (Admins and Posters only): Admin / Player switch. Admins also see **Waiting for approval (N)**, which opens the approval list; Posters see **My drafts (N)** with each draft's status (Draft / Waiting for approval / Sent back + note).
  - **Play page, each tab:** **+ Add to [tab]** and **Edit** on cards (Posters: only their own drafts).
  - **Profile → ⚙️ Settings → Content team** (Admins only, new section in `app/settings/page.tsx`): opens `/settings/content-team` with the Posters list and **Invite poster**.
  - **Invite card for the invitee:** shown at the top of the Play page and in Settings (same Accept / Decline pattern as the existing Organizer offers card, `components/settings/OrganizerOffers.tsx`).
- **Inviting a Poster (Admins only), from Settings → Content team → Invite poster:**
  - **Has an account:** search by username or email, tap **Invite**. They see an in-app card ("You've been invited to post on The Maroon", Accept / Decline) next time they open the app. Accept → role becomes active and the gold bar appears for them.
  - **No account yet:** tap **Create invite link**, send it by text. The link works once and expires in 7 days. They sign up or log in, then see the same Accept / Decline card.
  - The Content team screen lists everyone with their role and status (Invited / Active), who invited them and when, with **Cancel invite** and **Remove** (instant; their drafts stay for an Admin to keep or delete).
  - Each Poster's row also shows their post counts (owner request 2026-10-30): **Published**, **Waiting for approval** and **Sent back**, plus the date of their last published post. Counted live from `ribbon_content` (`created_by`), no extra table. A published post counts for the Poster who wrote it, even though an Admin approved it. Counts stay visible for removed Posters in the history.

**Data model.**
- New table `ribbon_content` (SQL file `supabase/ribbon_content.sql`, run once in the Supabase SQL editor):
  `id`, `kind` (`post` | `trip_plan`), `tab` (`explore` | `courses` | `equipment` | `teaching` | `news`; trip plans are always `explore`), `slug` (unique, used in the post page link), `title`, `summary`, `cover_image_url`, `body` (JSON list of blocks for posts / trip-plan fields for trip plans), `status` (`draft` | `published`), `publish_at` (scheduling: a published item with a future date is "Scheduled"), `created_by`, `updated_by`, `created_at`, `updated_at`.
- `ribbon_content.status` becomes `draft` | `pending` (sent for approval) | `changes_requested` (with `review_note`) | `published`; plus `approved_by`, `approved_at`.
- New table `content_team`: `profile_id`, `role` (`poster` only), `status` (`invited` | `active` | `removed`), `invited_by`, `invited_at`, `accepted_at`, `removed_by`, `removed_at`, and for link invites a hashed one-time `invite_token` + `expires_at` (7 days). One row per person; history kept when removed.
- Security: the public can only read rows with `status = 'published'` and `publish_at <= now()`. All writes go through API routes that check the caller's content role on the server (session user only, never a role sent by the app) and use the service-role client. Posters can only create and edit their own rows and can never set `published`; only Admins can publish, schedule, unpublish, delete, approve, send back, invite or remove. Admin preview reads go through an admin route, never the public read.
- Files: photos and videos in R2 under `ribbon/<content id>/…`; the table stores only their public URLs. Deleting a post also removes its files.
- No player or personal data is stored; the only people referenced are the admin authors (`created_by`/`updated_by`).

**Third-party services.** Supabase (existing), Cloudflare R2 (existing). YouTube links are shown as embeds only if pasted by an admin.

**Out of scope.** Content roles do not unlock any other part of the Admin area (scores, wagers, players, broadcast). Comments/likes, per-group or per-user content, push notifications for new posts (can reuse the notification plan later), editing the App Store wrapper.

**Open item before building.** Cade to OK the change to his Play page (`PlatformHome.tsx` / `TripPromos.tsx`) and the new table.

**Done =**
- Admin can create, preview, schedule, publish, unpublish and delete posts on all 5 tabs and weekly trip plans on Explore, on a local/test database.
- Admin can invite a Poster (by username and by link), the Poster can accept, write a draft and send it for approval, and an Admin can approve, schedule or send it back; Admin can remove a Poster.
- The Content team list shows correct Published / Waiting / Sent back counts and last-post date per Poster (tested).
- Posters cannot publish, delete, edit others' posts, invite anyone or open other Admin pages (tested on the server, not just hidden buttons).
- Non-admins see only published, due content; drafts and scheduled items are hidden from them and from the public API (tested).
- Explore always shows a featured trip (newest published plan, or the built-in fallback); "Plan this trip" fills the trip setup as today.
- Courses search and the existing ribbon behave as before when there is no content.
- Previews match the live look (same components); checked in the browser and the iPhone simulator.
- Typecheck, lint and new tests (admin guard, visibility rules, scheduling, fallback) pass; existing Play page tests unchanged.

## Feature: Posts always sit below a tab's fixed content (spec 2026-10-30, approved + built 2026-10-30)

**What it does / who uses it.** Everyone who opens the Play page. On every ribbon tab, posts appear underneath the tab's fixed content. Explore (trip card, then posts) and any tab with a banner already work this way, so the only change is Courses: course search moves above the posts.

**Tech stack / data / services.** Existing only. No data change, no new package, service or key.

**Pages / flows.** Play page (`/`) only: swap the order on the Courses tab in `components/platform/PlatformHome.tsx`. The content team's Add to Courses button moves with the posts, below course search.

**Out of scope.** Saving real posts, any other tab's layout.

**Done =** On Courses, course search comes first and works as before, with the Add button and posts below it; other tabs are unchanged; typecheck, lint and tests pass; checked in the browser at phone width with no errors.

## Feature: Remove the fixed banners from the Play page ribbon tabs (spec 2026-10-30, AWAITING APPROVAL — nothing built)

**What it does / who uses it.** Everyone who opens the Play page. The fixed photo banners on the Equipment ("Inside the bag."), Teaching ("Keep getting better.") and News ("Around the Maroon Tournament.") tabs go away, so those tabs show only posts. The featured trip card on Explore stays.

**Tech stack.** Existing only. No new package, service or key.

**Pages / flows.** Play page (`/`) only, `components/platform/PlatformHome.tsx`.
- Stays as is: the featured trip card, Explore and Courses posts, course search on Courses, and everything above the ribbon (Play a round, Tournament, Golf Trip).
- A tab with no posts shows one short line for everyone: "Nothing here yet." The content team keeps its existing Add button and message.

**Data.** No data change. `lib/data/theMaroon.ts` stays in the repo, unused, so the banner wording isn't lost.

**Third-party services.** None.

**Out of scope.** Building real saved posts, removing the banner's unused styles or file, any change above the ribbon.

**Done =**
- Equipment, Teaching and News show no banner; posts show when there are any, and "Nothing here yet." when there are none.
- Explore's trip card, Courses and the cards above the ribbon look and work as before.
- Typecheck, lint and tests pass; checked in the browser at phone width with no errors.

## Feature: Comments on Play page posts (spec 2026-10-30, AWAITING APPROVAL — nothing built)

**What it does / who uses it.** A small **Comment** button with a count sits underneath each published post on the Play page ribbon tabs. Tapping it opens that post's comments directly below the card, with a box to add one. Anyone can read comments. This replaces "Comments" in the Out of scope list of **Play page ribbon content**; likes stay out of scope.

**Tech stack.** Existing only: Next.js, React, TypeScript, CSS modules, `lucide-react` icon. No new package, service or key.

**Pages / flows.** No new pages.
- Button shows on published posts in the ribbon feed only. Not on drafts, scheduled posts, the editor preview or the featured trip card.
- It sits outside the card's tappable area, so tapping Comment never opens the post.
- Comment box: plain text, 500 characters at most, empty comments can't be sent. Newest comments last.
- A person can delete their own comment. A Content Admin can delete any comment.

**Data.** This round: sample mode only, like the posts themselves (`DEV_RIBBON_SAMPLE=true`). Comments live in `RibbonProvider` memory and disappear on refresh. New type in `lib/content/ribbon.ts`: `RibbonComment = { id, postId, authorId, authorName, text, createdAt }`. No database table.

**Third-party services.** None.

**Out of scope this round.** Saving comments to the database, replies, likes, notifications, comments inside the full post page, report/block tools. Before real comments go live they need the `ribbon_comments` table, a server check on who can write, and report/block tools (Apple requires these for user-posted content; see `FEATURE_COMPLIANCE_CHECKLIST.md`).

**Done =**
- Each published post in the feed shows the small Comment button with the right count; other items don't show it.
- Adding and deleting a comment works and updates the count; empty and over-500-character comments are refused.
- Tapping Comment doesn't open the post, and tapping the card still does.
- Own-comment and Admin delete rules are unit-tested.
- Typecheck, lint and tests pass; checked in the browser at phone width with no errors.

## Feature: Import a past trip from a spreadsheet (spec 2026-11-06, approved 2026-11-06; built 2026-11-08 on `cam/explore-content`, NOT live — `supabase/golf_trip_import.sql` not run yet)

**What it does / who uses it.** Any signed-in golfer who wants an old trip in the app. On Golf Trips, next to the **Past Trips** heading, an **Import past trip** button opens a short flow:
1. Pick the kind of trip: **Individual**, **Team** or **Both**.
2. Download that kind's Excel template and fill it in (Excel, Numbers or Google Sheets).
3. Upload the filled-in file. The app checks it and shows a preview: trip name, dates, players, rounds, team result and individual champion, plus a plain list of anything to fix ("Matches row 6: Riley Foster is in two matches in round 3").
4. Pick **which player is you**, then tap **Add trip**. The trip appears under Past Trips and opens on the normal trip page.

**Tech stack.** Existing only: Next.js, Supabase, and `xlsx` (SheetJS), which is already installed. No new package, service or key.

**Templates.** The three templates (`out/trip-templates`) move to `public/templates/` so the app can hand them out: `past-trip-individual.xlsx`, `past-trip-team.xlsx` and `past-trip-team-and-individual.xlsx`. Changes before they ship:
- Formats renamed to the app's names: **Fourball (best ball)**, Singles, Alternate Shot, **Chapman** (replaces Greensomes, which the app doesn't have), Scramble, Shamble, Stroke Play and Stableford. The individual file's "Match play" becomes Singles.
- Own-ball formats (Fourball, Singles, Stroke Play, Stableford) count for the individual. Shared-ball formats (Alternate Shot, Chapman, Scramble, Shamble) count for the team only.
- The builder script moves to `scripts/build-past-trip-templates.py`.
- The older unused `public/templates/trip-history-*` files stay as they are. Deleting them needs a separate OK.

**How the upload is read.** On the server, `POST /api/golf-trips/import`, signed-in only. The file must be `.xlsx` and at most 2 MB.
- The app reads only the yellow input cells and works everything out again in code (points, nets, winners, every check from the Problems columns). It never trusts the sheet's formulas, because Numbers and Google Sheets may not keep them.
- **Preview** returns the summary and the problems list and saves nothing. **Add trip** sends the same file again and saves the trip in one step, so a double tap can't make two trips.

**Data: it becomes a real trip**, the same tables a live trip uses, so it shows the same screens:
- `golf_trips`: name, where, dates and `status = 'completed'`, plus a new column `imported boolean default false`.
- `golf_trip_members`: you as the organizer, linked to your account. Everyone else is a member with no account yet (`profile_id` empty). That's the same way an invited player who hasn't joined is stored, so the existing invite flow can link them to their accounts later. No fake accounts.
- `golf_trip_rounds`: round number, date and course.
- ~~`golf_trip_setup.settings`~~ **Changed while building:** no setup row is written. Teams, formats and pairings live in `golf_trip_imported_results` with everything else, and the trip page builds its view from that. That avoids player-position settings breaking if a member row is cancelled.
- **Linking a player later:**
  1. The organizer opens the imported trip → Members → that player → **New invite link** (the existing button) and texts it to them.
  2. The player signs up or logs in, then opens the link.
  3. `accept_golf_trip_invitation` puts their account on that same member row.
  - Results are stored by member row, so their scores and matches follow them automatically.
  - A link only works once, and a claimed row can never move to someone else.
- **New table `golf_trip_imported_results`**, one row per trip:
  - Holds each player's score per round (by member row id): a total, plus holes 1–18 when given.
  - Holds each match's winner.
  - Holds how the individual winner is decided.
  - It exists because live scores can only be saved for players with accounts (`scoring_group_players.profile_id` must be a real account), and old trips mostly don't have that.
  - Members can read it through the server. Nobody writes it directly.
- New SQL file `supabase/golf_trip_import.sql`, run by you in Supabase, the same way as before.

**What the imported trip page shows.** The same trip page (`/golf-trips/<id>`).
- **Same as a live trip:** trip header, rounds and courses, players and teams, the team standings and match results, the individual leaderboard and the champion.
- **Scorecards:** a player entered hole by hole gets a full scorecard. A player entered as a total only shows the total.
- **Hidden** because the trip is over: score entry, tee times, flights and travel plans, games, predictions, and changing dates or rounds.
- **Who can see it:** you, plus any player who later links their account to their name on the trip.

**Built differently from the plan above (2026-11-08):**
- **Par column.** Rounds gets a **Par** column in the individual and team + individual files, needed for rounds with individual scores. The leaderboard shows totals against par (+6, E), so it needs the par.
- **Team-only file.** It has no Scores sheet.
- **Imported trip page** (`components/platform/ImportedGolfTripHome.tsx`):
  - A bar at the top: Golf Trips, PAST TRIP and Settings, then the final result ("Pines won 5–3", "Champion: Alex Brooks").
  - Underneath, the normal trip page in read-only mode (the same mode as watch links): leaderboard, matches and stats.
  - A team-only trip opens on Match.
  - Matches show WON or AS, since the template doesn't ask for margins.
- **Imported trip Settings** (`ImportedTripSettings.tsx`): Members (New invite link) and Delete Trip only.
- **Not done:** the "Upload a CSV" option.
- **App simulator sample** (added 2026-11-09 on request): Golf Trip Active → **Import past trip (sample)** (`/dev/import-trip`). The real flow and checks, with no sign-in. Add trip keeps the trip in the dev server's memory only (`lib/dev/samplePastTrips.ts`, `/api/dev/past-trip-import`); development only.
- **Checked:**
  - Unit, database and presentation tests.
  - The route checked once with stand-ins for sign-in and the database. That test isn't in `npm test`, because it needs Node's module-mock flag.
  - Screens checked in the browser through a temporary preview page, since removed.
- **Not yet tried with a real account.** That needs `golf_trip_import.sql` run first.

**Third-party services.** None new.

**Out of scope this round.**
- Editing an imported trip. To fix one, delete it in trip settings and import it again.
- Counting imported rounds toward handicaps or player stats.
- Uploading CSV files or more than one trip at once.
- Filling in the template inside the app.

**Done =**
- The Import past trip button shows next to Past Trips for signed-in users. The kind picker hands out the right template.
- Each of the three example files imports with no problems and gives the same results as the sheet:
  - Team file: Pines win 5–3.
  - Individual file: Riley Foster is champion.
  - Team + individual file: Pines win 5–3 and Alex Brooks is champion.
- A broken file shows each problem with its sheet and row, and nothing is saved. A non-Excel file, an oversize file or a signed-out request is refused.
- The imported trip is listed under Past Trips and opens on the trip page with the standings, matches, leaderboard and champion. Live-only parts are hidden.
- Tapping Add trip twice makes one trip. A stranger opening its link sees "not found".
- The import rules are unit-tested (reading, checks, points, own-ball rule, nets, champion). The database part is tested with PGlite.
- Typecheck, lint and tests pass, and the flow is checked in the browser at phone width.

## Feature: Import past trip, phone-first — walkthrough or spreadsheet, players fix their own scores (spec 2026-11-09, revised 2026-11-09: photo fill removed; approved + built 2026-11-09 on `cam/explore-content`, NOT live — `supabase/golf_trip_import_edits.sql` not run yet)

**What it does / who uses it.** Builds on **Import a past trip from a spreadsheet** (built, above). The **Import past trip** button on Golf Trips stays the single way in. It now asks how you want to add the trip:
1. **Enter it in the app** (marked recommended): a 7-step walkthrough built for a phone.
2. **Use a spreadsheet**: today's template flow, unchanged, labelled "best on a computer, for lots of history".

After a trip is added, **each player who has linked their account can fix their own scores**, and the organizer can fix any result.

**Tech stack.** Existing only: Next.js, Supabase and `xlsx`. No AI, no new package, service or key.

**One trip format behind both.** The spreadsheet reader's output (`ImportedTrip` in `lib/platform/pastTripImport.ts`) becomes the shared format.
- The checks move into one function that takes an `ImportedTrip` draft from either source and returns the problems in plain words. Problems point to the walkthrough step, or to the spreadsheet row for the spreadsheet.
- The spreadsheet reader becomes "spreadsheet → draft → the same checks", so the results stay identical.
- `/api/golf-trips/import` accepts either the file (as now) or the draft as JSON, and always re-checks on the server.
- The database save (`import_golf_trip`) and the imported trip page don't change.

**Pages / flows.**
- **Choice sheet** (from the button): the two options above.
- **Walkthrough:** a new full-screen page, `/golf-trips/import`, signed-in only. A progress bar, then Back and Next on each step.
  1. **Kind:** Individual, Team or Both.
  2. **Basics:** trip name, where (the existing place search), and start and end dates (the existing date picker). Past dates only.
  3. **Rounds:** for each round, the date (within the trip), the course from the existing course search (fills in par automatically, or type a course name and par), and the format. The format list depends on the kind, the same as the templates. Add and remove rounds.
  4. **Players:** type names one after another, with handicap optional. For team trips, name the two teams and tap each player onto a team.
  5. **Matches** (team rounds, plus Singles rounds in an individual trip):
     - Each match is a card. Tap players in from the round's team lists, then tap **[Team 1] / Halved / [Team 2]** (or the player names).
     - Shared-ball and own-ball formats get the right number of players per side automatically.
  6. **Scores** (own-ball rounds, individual and Both only):
     - A list of players for each round, with a number pad for the total (points for Stableford).
     - "Add hole by hole" opens an 18-box card for that player.
     - Shared-ball rounds say "No individual scores in Alternate Shot" and have no boxes.
  7. **Review:**
     - The same summary as today (players, rounds, team score, champion), plus anything still to fix, each with a "Fix" link back to its step.
     - Then "Which player is you?" and **Add trip**.
- **Saved as you go:** the walkthrough draft is kept on the phone (browser storage). Leaving and coming back resumes it. **Start over** clears it.
- **Fixing scores after it's added** (imported trip page):
  - **A player with a linked account:** **Edit my scores** changes their own round totals and holes, on the same score screen as step 6.
  - **The organizer:** **Edit results** changes any score and any match winner.
  - **Not editable:** the players, rounds and formats. To change those, delete the trip and import it again, same as today.
  - Every change runs the same checks, and the team score, leaderboard and champion update straight away.
- **App simulator sample:** both choices work in **Import past trip (sample)**, with nothing saved.

**Data.**
- **No new tables for the walkthrough.** It produces the same draft and the same `import_golf_trip` call.
- **New SQL file `supabase/golf_trip_import_edits.sql`** (you run it):
  - **Function `update_imported_trip_results(p_profile, p_trip, p_changes)`:** a player may change only score rows for their own member row, while the organizer may change any score or match winner. The server checks first and the function checks again.
  - **New table `golf_trip_imported_edits`:** who changed what and when (member row, before and after). It isn't shown in the app this round.
  - Members still read results through the server only.

**As built (2026-11-09):**
- **Shared rules:** `lib/platform/pastTripModel.ts` holds the trip format, `checkDraft`, the results and `applyResultChanges`, with no spreadsheet code, so the phone screens can use it. `pastTripImport.ts` re-exports it.
- **Spreadsheet checks:** the spreadsheet keeps its row-by-row checks (so problems name the row), then also runs `checkDraft`. Both ways in accept exactly the same trips.
- **One request reader:** `lib/platform/pastTripImportRequest.ts` reads either a file or a draft, for both the real route and the simulator route.
- **Walkthrough:** `components/platform/ImportWalkthrough.tsx` at `/golf-trips/import`.
  - "Where" is a plain text box, because the trip-creation place search is tied to that form.
  - Round dates are picked from the trip's days.
  - Next is blocked while the current step has problems.
- **Fixing results:** `EditImportedResults.tsx` and `PATCH /api/golf-trips/[tripId]/imported-results`. The page sends back the revision it loaded, and a save returns the new results, so the sheet shows them straight away.
- **Simulator:** `/dev/import-trip` covers both choices and fixing results, with a "View as a player" link.

**Third-party services.** None.

**Out of scope this round.**
- Filling in a trip from photos or screenshots (removed by the owner, 2026-11-09).
- Editing players, rounds or formats after import.
- Showing the edit history in the app.
- Importing several trips in one go.
- Getting other players to approve each other's score edits.
- Pre-filling players from people you've played with before.

**Done =**
- **The button:** it opens the two-choice sheet, and each choice leads to its flow. The spreadsheet flow works exactly as today.
- **Walkthrough:** each of the three example trips can be entered by hand on a phone-width screen.
  - The result matches the template's: Pines 5–3, Riley Foster, Alex Brooks.
  - Wrong entries can't be saved (two matches for one player, a score in a shared-ball round, a round outside the trip dates, a missing par).
  - Leaving and coming back keeps the draft.
- **Fixing scores:**
  - A linked player can change their own score but not anyone else's (refused on the server too). The organizer can change any score or winner.
  - The page updates, and each change is recorded in `golf_trip_imported_edits`.
- **Tests:**
  - Unit tests: the shared checks for both sources, the draft to results, and the edit rules.
  - PGlite tests for the edit function.
  - Typecheck, lint and the full test suite pass.
  - Clicked through in the app simulator sample at phone width.

## Feature: Stats on imported trips (spec 2026-11-09, approved + built 2026-11-09 on `cam/explore-content`, NOT live — re-run `supabase/golf_trip_import_edits.sql` for the pars rule)

**What it does / who uses it.** An imported trip's Golf tab gets working **Stats**, the same Stats a live trip shows:
- scoring average, putts per round, fairway % and greens-in-regulation %, best and worst player per stat;
- courses ranked, hardest and easiest holes and stretches, birdies and bogeys.

Hole-by-hole cards also show par, putts, fairways and greens, as on a live trip. Owner decisions (2026-11-09):
- **Full stats per hole:** strokes, putts, fairway and green.
- **Golf tab only:** Leaderboard, Matches and Stats. No Predict, Games, Home, Venue or Itinerary on an imported trip, same as today.

**Tech stack.** Existing only. Hole pars come from the app's existing course detail (`/api/courses/<ref>`, the course's scorecard). No new package, service or key.

**What gets entered.**
- **Hole pars for each round** (needed for stats):
  - Picking a course from search fills in all 18 hole pars when the course has a scorecard on file.
  - Otherwise, or for a typed course, the pars are entered in an 18-box par grid on the Rounds step.
  - When all 18 pars are known, the round's par is their total.
  - Hole pars are optional. Without them, that round just has no hole-by-hole stats.
- **For each player, each hole** (optional; only where that hole's strokes are entered):
  - **Strokes** (as now).
  - **Putts** (0–10, no more than the strokes).
  - **Fairway** on par 4s and 5s: Left, Hit or Right.
  - **Green in regulation:** Hit or Missed.
  - Stored the same way live scoring stores them: fairway left / center / right; green center for hit and "right" for a miss. (That's the miss value the 2026 historical import already uses, since the direction of a past miss isn't known.)
- **Walkthrough:** the Scores step's **Holes** card becomes a list of 18 rows. Each row shows the hole and its par, then strokes, putts, fairway buttons (par 4s and 5s) and green buttons. Everything except strokes is optional, so people enter as much as they kept.
- **After import:** **Edit my scores** and **Edit results** use the same hole card.
  - Each player can add their own putts, fairways and greens later, which spreads the work.
  - The organizer can also fill in hole pars for any round (for example, after a spreadsheet import).
- **Spreadsheet:** unchanged (strokes per hole and totals). The stats get added afterwards, through Edit my scores or Edit results. 54 more columns would make the template unusable.

**Checks** (same in every path, in `pastTripModel.ts`):
- Hole pars are 3–6, and when all 18 are known the round par matches their total.
- Putts are 0–10 and no more than the strokes.
- Fairway only on a par 4 or 5.
- Putts, fairway and green only on a hole that has strokes.

**Data.**
- **Stored with the rest:** `golf_trip_imported_results` gains, for each round, `holePars` (18 values or null), and for each score, `putts`, `fairway` and `green` (18 values each, or null). Old imported trips without them still work.
- **Database change:** `supabase/golf_trip_import_edits.sql` gets one more rule: only the organizer may change hole pars. You re-run that file once; it's safe to run again.
- **No new tables.**

**Pages / flows.**
- **Imported trip page:** the Stats section is filled from the imported scorecards, built with the same stats code a live trip uses (`tripStats`, `tripInsights`). The leaderboard's scorecards show pars, putts and the shot details.
- **Rounds without hole-by-hole cards:** they still count toward the leaderboard but not toward per-hole stats. That's the same rule a live trip uses for incomplete cards.
- **Simulator:** the sample flow covers all of it.

**As built (2026-11-09):**
- **Shot values:** `FairwayResult` / `GreenResult` in `pastTripModel.ts`.
- **Round par:** when all 18 hole pars are known, the round's par is their total, so "add the course par" isn't asked separately.
- **Stats section:** built in `importedTripPresentation.ts` (`statsFor`) with `tripStats()` and the live `GolfTripStats` Course / Individual views.
  - It uses own-ball, non-Stableford cards that have 9 or 18 holes with both strokes and a par.
  - Total-only rounds count on the leaderboard, not in hole stats.
- **Spreadsheet imports:** now return the trip as tidied by the shared checks, so both ways in give identical data.
- **Checked:**
  - Unit tests for the stat rules and the Stats numbers, and a PGlite test that only the organizer can change pars.
  - In a browser: Erin Hills from course search filled all 18 hole pars and par 72, a full card was entered, and the Stats tab showed it.
- **Fixed on the way:** checking a fix to a trip could use a placeholder date ("9999-12-31") that made it look unfinished. It now uses the day after the trip.

**Out of scope.**
- Stats columns in the spreadsheet template.
- Penalty strokes.
- Sand saves and up-and-downs.
- Games results (skins and so on) for imported trips.
- Predict, Home, Venue and Itinerary tabs on imported trips.

**Done =**
- **A trip with stats:** entered in the walkthrough with full hole cards (pars, putts, fairways, greens), its Stats section shows the same numbers a live trip would. Unit-tested against `tripStats` on the same rounds.
- **Hole pars:** picking a course with a scorecard fills in all 18 hole pars.
- **Adding stats later:** a player can add their own stats afterwards through Edit my scores, and only theirs. The organizer can add hole pars, and a player can't (refused on the server and in the database function).
- **Bad entries refused:** 5 putts on a 4, a fairway on a par 3, a par of 9.
- **Older trips:** imported trips without stats still open and work.
- **Tests:** typecheck, lint and the full test suite pass, and the flow is clicked through in the simulator at phone width.

## Account retirement and legacy testing (decisions approved 2026-10-30; PREPARED FOR REVIEW, nothing run)

**What it does / who it affects.** V2 starts with **zero legacy logins**: everyone, including organizers and past
players, registers again. Every independent Maroon Masters record stays in production. Legacy golf data (trips, player
rounds, scores, account relationships) is kept only in an isolated LOCAL test copy. Nothing reconnects old records to new
accounts automatically; owner and organizer powers return only after a fresh sign-up and an explicit grant.

**Approved decisions:** (1) local Docker copy `maroon-legacy`, not `maroon-auth-dev`; (2) production is on the Free plan
(no Supabase backups: our dump is the only one); (3) public Maroon archive names kept in the local copy; (4) profile photos
kept in the local copy; (5) V1 registration stays open until the approved cutover; (6) no production reset until V2
authentication is fully built and tested; (7) tester allowlist and strict 13+ enforced at the Supabase / server boundary,
including direct API and OAuth; (8) encrypted backups kept until the owner explicitly approves deleting them.

**Documents:** `docs/account-retirement-architecture-2026-10-30.md` (data classification, sequence, checklists, gates,
risks, local setup) and `docs/v2-auth-enforcement-spec-2026-10-30.md` (hook, birthday-first, OAuth limits, tester
activation, bypass tests). `docs/account-reset-plan-2026-10-30.md` keeps the scripts' background; its sequencing is
superseded.

**Data, in four places:**
- *Production, permanently kept:* archived scorecards (159 rounds), shot videos, career archive / stats, edition rosters /
  teams / rounds, live scoring, handicap rounds, broadcast, player records (13), The Maroon tournament and its 11
  editions and players, course library, settings. Only account links are emptied.
- *Production, removed at the reset:* 16 logins and their Supabase login data, 14 profiles, 162 personal player-round
  copies, 1 golf trip, 2 shared rounds, personal scoring, code tournaments, customer tournaments, MM coin, account-only
  rows, profile photos; typed-in emails on kept records emptied (S7, owner confirms).
- *Local copy:* everything restored from the backup, sanitized (test emails `legacy-NN@legacy.invalid`, one test password,
  no real passwords / tokens / sessions / OAuth / phones / push endpoints, webhooks off). Private account names,
  usernames, bios and typed-in trip names anonymized (G4 approval, 2026-10-30); public Maroon archive names and profile
  photos (local only) kept.
- *Encrypted backups (outside Git and synced folders):* the full production dump plus Storage files, kept until approved.

**Built for review (2026-10-30, local tests only):** `scripts/legacy-local/` (guard, stack, backup-storage, verify-backup,
restore-local, sanitize, rehearse-reset, start-app, history snapshot, unit tests); `scripts/backup-database.ts` now
requires `MAROON_BACKUP_DIR` and the production project. Draft corrections: Part 1 S2 deletes only personal scoring
groups and stops on tournament ones; Part 2's allowed list names `profile_friend_requests`; the re-grant takes `owner` or
`organizer`.

**G4 (approved 2026-10-30) built LOCALLY, nothing hosted:** sign-up gate (`supabase/signup_gate.sql`): Supabase Auth
Before User Created hook refuses any new login without a single-use 13+ age pass bound to its email, refuses non-allowlisted
emails in `testers` mode and every non-email provider (no Apple / Google sign-up in the beta); a profile trigger stops any
login made around the hook from getting a profile. Birthday-first screens and `POST /api/auth/age-check`; under 13 stores
nothing. Testers activate without recording Terms acceptance (`tester_activations`); Pending profiles are hidden from search.
V1 player invites closed while V2 is on. Local results: 51 / 51 bypass checks, 52 / 52 onboarding checks. Confirmed platform
limit: Supabase's admin API skips the hook (mitigated as above). Details and hosted steps:
`docs/v2-auth-enforcement-spec-2026-10-30.md` section 11.

**Done (this preparation) when:** the owner approves the architecture and the enforcement spec. **Done (whole feature)
when:** V2 enforcement bypass tests pass; the local copy is restored, sanitized and rehearsed; production is reset with
Maroon history counts unchanged and zero legacy logins; the owner and each organizer are re-granted after fresh sign-up.
## Vercel Hobby cron blocker — tester-preview branch (approved 2026-10-30; branch `v2-tester-preview`, local only)

**Problem.** Every deployment since 2026-10-09 (production and preview) failed before building: *"Hobby accounts are limited
to daily cron jobs. This cron expression (`* * * * *`) would run more than once per day."* `vercel.json` scheduled
`/api/internal/trip-push` every minute (added `03748a87`) and `/api/internal/account-deletions` every 10 minutes (added
`84d11d4f`). Production still serves the 2026-10-08 deployment (`8f6d17c3`). The owner chose not to upgrade Vercel for this.

**Production protection (checked before editing, 2026-10-30).** Vercel project setting `autoAssignCustomDomains` is
`false` (the manual-promotion step of `docs/deploy-gate-2026-10-19.md`): a successful `main` build gets only its own
`…vercel.app` address; `themaroon.site` changes only when someone presses **Promote**. `main` is not changed by this work.

**Change (this branch only; nothing merged, pushed or deployed).**
- `vercel.json`: `trip-push` entry removed; `account-deletions` runs once a day, `0 9 * * *` (09:00 UTC; Hobby fires it
  any time in that hour). Vercel runs cron jobs for **production** deployments only, so previews never run either job;
  they only have to pass the schedule check.
- Both route implementations are unchanged.
- Push opt-in can't promise alerts nobody sends: `tripPushDeliveryEnabled()` (`lib/platform/tripPush.ts`) requires the
  push keys, `CRON_SECRET` **and** `TRIP_PUSH_DELIVERY=on`. Without it the Round alerts panel shows "Push alerts are not
  available yet." with the button disabled, and `POST /api/golf-trips/[tripId]/push` refuses to save (503). Turning
  alerts off (`DELETE`) still works. `TRIP_PUSH_DELIVERY` is set nowhere; set it only after a per-minute scheduler
  (e.g. Supabase Cron + `pg_net`) calls `/api/internal/trip-push` with the cron secret.
- Account-deletion safeguards are unchanged: deletion still runs in the request (block everywhere, sessions signed out,
  database → Storage → login); the daily job only finishes interrupted deletions, under-13 cleanups and late files.

**Tests.** `lib/platform/tripPush.test.ts`: the switch (each missing piece, wrong values) and `vercel.json` (only
`account-deletions`, every schedule once a day). Full unit suite, TypeScript and lint run on the branch.

**Not done / next.** Push branch and run the protected preview (owner approval); per-minute scheduler for web alerts
(only if web alerts are wanted before native push); native push (APNs/FCM) belongs to the notifications work; mobile
authentication API audit is a separate future phase.

---

## Sign-up order: birthday AFTER account creation (owner decision 2026-11-02, replaces "birthday first" of 2026-10-30) — APPROVED + BUILT

**Why.** The owner wants sign-up to feel like a normal app: create the account first, birthday afterwards. Under 13 →
the process stops and the account is never finalized. This reverses owner decision 4 of 2026-10-30 (birthday first);
the owner was told the trade-off (an under-13's email/password is briefly held before their age is known).

**New order.** Welcome → Sign up (email) → Create password → 6-digit code → Name → **Birthday** → Finish.
- 13+ → Finish → Active account (testers activate as today).
- Under 13 → the existing Pending-accounts Phase 4 path: account becomes Ineligible, signed out everywhere, its login and
  data removed by the cleanup (daily job retries any interrupted cleanup). No profile is ever made Active.

**What changes.**
- `supabase/signup_gate.sql` (new re-runnable file, e.g. `signup_gate_birthday_after.sql`): the Before User Created
  hook keeps **closed / testers allowlist / email-only**, but no longer requires an age pass. The two age-pass triggers
  (`require_age_pass_for_profile`, `guard_post_gate_birthdate`) are dropped so the onboarding Birthday step
  (`set_my_birthdate`, write-once, 13+) is how every new account gives its birthday. `age_passes` table kept (unused).
- `app/start/[screen]/page.tsx`: Sign up / Create password no longer redirect to Birthday; Welcome goes to Sign up.
- `app/api/auth/signup/route.ts`: no age pass required. `/api/auth/age-check` and the start Birthday screen retired.
- The onboarding Birthday screen after Name (already built, Phase 6) becomes the birthday step for everyone.
- Tests: update gate regression + onboarding regression + unit tests to the new order; run on the local gate stack.

**Not changing.** Tester allowlist, email-only sign-up, 13+ rule, under-13 cleanup, admin re-grant, production data.

**Done =** on the local stack: a tester signs up → code → name → birthday 13+ → Active; an under-13 birthday → signed out
and the login removed; a non-allowlisted email is refused; all suites green. Then owner runs the SQL on production and
the code is deployed + promoted (production uses manual promotion: `autoAssignCustomDomains` is false).

**Built 2026-11-02.** `supabase/signup_gate_birthday_after.sql` (run on production 2026-11-02); `/start/birthday` now forwards
to Sign up; Name → Birthday → Photo; `/api/auth/age-check` answers 410 retired. Tests on the local gate stack: unit
1803/1803, `scripts/auth-local/signup-birthday-after-regression.mts` 27/27, `onboarding-browser.mjs` 81/81, tsc + eslint
clean, `next build` passes. `signup-gate-regression.mts` still tests the old birthday-first locks (superseded).

### Round: Trip Builder — golf trip setup wizard + optional tutorial (spec 2026-11-03, approved 2026-11-03)

**What.** Rebuild Golf Trip creation as "Trip Builder": Welcome → first-time Learn screen (phone-in-phone, 3 swipes,
optional 5–7 slide tutorial) → name + destination → dates + group travel → people + competing (team mini-wizard) →
rounds + courses → competition formats (suggested setups + Make your own) → lodging → "Your trip is ready" (Email
confirmed look) → invite pop-up with native share → trip home with first-visit coach marks. Players moves to Settings →
General with the invite link at the top (organizer-only edits). New simple "Join this trip" sign-up page reached from the
trip link.

**Who.** Organizers creating a trip; invited friends joining from a shared link.

**Stack / data.** Existing Next.js + Supabase. New SQL (trip-wide join link + join function) written by Claude, run by the
owner. Tour/tips "seen" remembered per account.

**Done =** see the full design: `docs/superpowers/specs/2026-11-03-trip-builder-design.md`.

---

## Venue tab → Places recommendations (owner decision 2026-11-02) — APPROVED (phase 1 = simulator design)

**What it is.** The Golf Trip's Venue tab becomes a place-recommendation list (reference: a "Find a Place" list screen —
search bar, round category pictures, big place cards). It is NOT a map: every place has **Open in Maps** (Apple Maps on
iPhone, Google Maps on Android / web — a plain link, no API cost) for directions, hours and reviews, and **Add to
itinerary** so the group can plan it. Goal: a recommendation platform that feeds itineraries, not a maps replacement.

**Data: free, and our own database grows over time (Untappd-style).**
- Base data: **OpenStreetMap** (free, ODbL — may be stored permanently with visible "© OpenStreetMap contributors"
  credit). Fetched through the public Overpass API once per destination area + category, then stored in OUR database
  and reused by every trip to that area (re-fetched at most every ~30 days). Never called from phones directly.
- Our layer (the long-term value): every save (heart), add-to-itinerary and later rating/check-in by our users is stored
  against the place, and ranks it ("Added by 4 trips", "Your group saved this", organizer's picks). Organizers/users can
  add a place OSM doesn't have. No Google Places / Foursquare in this version (paid; may add photos on tap later).
- Trip location: the trip's saved destination coordinates; without them the tab asks the organizer to set a destination.

**Screens (Venue tab, maroon/cream app style).**
1. Top: the trip destination in a search-bar pill ("Scottsdale, AZ"); tap = search places by name within the area.
2. "What are you looking for?" — round category pictures: Food · Bars & Breweries · Golf · Coffee · Things to do.
3. Place cards: picture area (category artwork until we have real photos), heart (save), name, address, distance from
   the trip venue, one detail line (cuisine / type), our badge ("Added by N trips" / "Your group saved this"), buttons
   **Add to itinerary** and **Open in Maps**.
4. Simulator conditionals (Golf Trip Active → Venue): Loading · Places list · Category picked · Place saved / added ·
   No places found · No destination set.

**Phases.** (1) Design in the dev simulator with sample places (no data/API) → owner signs off on the look.
(2) Database tables (`places`, `place_area_fetches`, `place_saves`, `place_trip_adds`) + server-side OSM fetch/cache.
(3) Add to itinerary + rankings from our users. Each phase approved separately; SQL is run by the owner.

**Phase 4 — after-visit ratings (approved 2026-11-02).** The first app open the day AFTER an itinerary plan: a
slide-up "How was yesterday?" listing the places you went, a 1-10 rating each (Skip allowed; asked once per place).
Each place keeps its average + count; avg 8+ from at least 5 ratings = "Ranked highly by Maroon users" badge and a
higher spot for the next trip to that area. Designed first in the simulator (Golf Trip Home conditionals).

**Data source change (owner decision 2026-11-03, option 3) — APPROVED ("as long as it's free").** The free public OpenStreetMap
(Overpass) servers proved unreliable (at capacity / timing out on almost every attempt during testing), so places come
from **Overture Maps Places** instead: a free, openly licensed dataset (~60M+ places; Amazon / Meta / Microsoft /
TomTom-backed Overture Maps Foundation; open licences that allow storing). Tested 2026-11-03: one ~15 km area reads in
~7 s straight from Overture's public files on Amazon storage — no server to be "busy". Each place has name, address,
website, phone, category, a confidence score and open / closed status.
- **Where it runs:** a free daily **GitHub Actions** job (Python + DuckDB, no paid service): reads the areas of upcoming
  trips from our database, reads each area from Overture's newest release, keeps our five categories, drops closed
  places and low-confidence ones (< 0.7), and stores them (source 'overture') in our `places` table. Trips get their
  places within a day of being created (the job can also be run by hand from GitHub at any time).
- **Category mapping:** Food = restaurant, casual eatery, fast food, food court · Bars & Breweries = bar, brewery,
  winery, distillery, nightlife · Coffee = coffee shop, cafe · Golf = golf course + anything golf (driving ranges, golf
  shops) · Things to do = museum, aquarium, zoo, amusement / gaming / music / theatre venues, trails, national parks.
- **Credit** on the Venue tab: "Places data © Overture Maps Foundation".
- **Removed:** the Overpass lookups (app route + Vercel daily job). The app route only reads our database.
- **One-time setup by the owner:** two secrets in GitHub (Settings → Secrets → Actions): the Supabase URL and the
  service-role key, so the job can write places. Free (GitHub's included Actions minutes).

**Done (phase 1) =** the new Venue tab in the simulator with every conditional, Open in Maps links working, owner
approval of the look. Nothing live changes until phases 2–3.

**Built 2026-11-03 (uncommitted, on main alongside the other agent's work).** Plan: `docs/superpowers/plans/2026-11-03-trip-builder.md`.
New: `supabase/golf_trip_join_links.sql` (**NOT run in production** — owner runs it), join page `/golf-trips/join/<code>`,
join-link API, invite link card at the top of Settings → General → Players, Trip Builder steps (basics, dates, players,
teams, golf, courses, format, lodging → Create → Your trip is ready → invite pop-up), Learn screen + tour, coach marks.
Dev previews: `/dev/trip-builder/join`, `/dev/trip-builder/ready`, `/dev/trip-builder/tips`. `@capacitor/share` 8.0.3
added (`npx cap sync` not run). The Maroon photo goes at `public/images/the-maroon.jpg` (then set `MAROON_PHOTO`).


## Feature: The Maroon as a real iPhone app (Capacitor, screens bundled) — Phase 1: on TestFlight (spec 2026-11-10, approved 2026-11-10 — bundle ID `site.themaroon.app`; IN PROGRESS, uncommitted)

**What it does / who uses it.** The Maroon becomes a real iPhone app, installed through TestFlight. Owner decision (2026-11-10, "Option 1"):
- The app's screens are the Next.js screens, packaged inside the app.
- The app does **not** open the website.
- It talks to the server (`https://themaroon.site`) only for data, signed in with the app's own login.

Phase 1 is the smallest real app worth testing. Android uses the same build and comes in Phase 2.

**Tech stack.**
- **Existing:** Next.js, Supabase, Capacitor 8 (`@capacitor/core`, `@capacitor/haptics`, `@capacitor/share` already installed), and Xcode 16 on this Mac.
- **New:** `@capacitor/cli` and `@capacitor/ios`, to build the Xcode project.
- **New:** an iPhone Keychain storage plugin, so the login is stored encrypted (Capacitor's Preferences isn't encrypted, so it isn't used for that). Planned: `@aparajita/capacitor-secure-storage`, confirmed at build time.
- No new services. Uses the owner's Apple Developer account.

**How the app build works** (no new top-level folder):
- **Website build:** `npm run build` works as it does now.
- **App build:** `npm run build:app` makes a static copy of only the app's screens into `capacitor-web/` (Cade's `webDir`). It uses Next's `pageExtensions` setting, so it picks up only files named `page.app.tsx` / `layout.app.tsx`, which sit next to the website's own `page.tsx`.
  - The website build ignores those files, and the app build ignores the website's pages and all `/api` routes.
- **App screens are thin:** each one loads its data from the server, then shows the **same components** the website uses (`GolfTripHome`, `SavedGolfTripHome`, `ImportWalkthrough`, `ImportedGolfTripHome`, `PlatformHome`…). So the app and the website look and work the same.
- **Addresses with an id** become query addresses in the app (`/golf-trips/trip?id=…`), because a packaged app can't have one page per trip. The website keeps its addresses.
- **Two app settings files:**
  - The **TestFlight build** has the screens inside it, with app name "The Maroon" and bundle ID `site.themaroon.app` (owner to confirm).
  - The **dev build** keeps Cade's live-reload setup (`localhost:3001`), for the Xcode simulator only.
- **Cade's `ios/mac-simulator-setup` branch** is merged in first, so his Xcode project is the starting point.

**App login** (Phase 1: email and password, through the existing Supabase login and Cade's existing sign-up and onboarding rules):
- The app keeps its own Supabase session, stored in the Keychain, and sends `Authorization: Bearer <token>` on every request.
- Signing out clears it.
- The same rules as the website apply: unfinished accounts go to onboarding first, and age and eligibility rules are unchanged.
- Google and Apple sign-in come in a later phase, using the native sheets described in "Sign in with Google and Sign in with Apple". Apple requires Sign in with Apple only when other third-party sign-ins are offered, so email-only is fine for Phase 1.

**Server changes:**
- **Requests from the app:** API requests from the app (`capacitor://localhost`) are allowed. That covers the browser's permission check before each request (CORS and preflight) in `middleware.ts`. Website pages are unchanged.
- **Every route a Phase 1 screen uses accepts the app login:** cookie or `Bearer`, through the existing `getCurrentProfileForRequest`.
  - That's about 20 routes: golf trips list and trip, setup, scoring (entries, submit, corrections), round pars, games, plans, flights, join links and invitations, import past trip and imported results, course search, the Play ribbon, and profile compare.
  - Routes that check the request came from the website (for example `round-pars`) also accept the app.
- **New read routes** for screens that are built on the server today. Each returns what the web page builds, from one shared function, so the app and the website can't drift apart:
  - `GET /api/golf-trips/<id>/page` returns the trip, setup, travel, flights summary, scoring and corrections, or the imported view.
  - `GET /api/play` returns the Play page's ribbon setup.

**Screens in Phase 1:**
1. **Sign in** (email and password, plus forgot-password) and sign-up, using Cade's screens and rules.
2. **Play (home).**
3. **Golf Trips list:** join a trip, create a trip, upcoming and past trips, and Import past trip (both ways).
4. **Trip page:** Home, Golf, Venue, Itinerary, scoring a live round, settings, and the imported trip page, all working as they do on the website.
5. The bottom menu.

Anything not in the app yet (Profile, Tourneys, Pick'ems, the rest) shows "Coming to the app soon" instead of a broken screen. Those come in Phase 2.

**Getting it on TestFlight (owner steps, written up when Phase 1 is done):**
1. Apple Developer account signed into Xcode.
2. Create the app in App Store Connect with the same bundle ID.
3. Run `npm run build:app`, then `npx cap sync ios`, then open Xcode.
4. Product → Archive → Distribute → App Store Connect.
5. TestFlight → internal testers.

**Data.** No database changes. The website must be live on `main` with the server changes before the app can use them.

**Out of scope for Phase 1.**
- Android: Phase 2, same build plus `npx cap add android`.
- Profile, Tourneys, Pick'ems, Fantasy, Watch, admin and portal screens: Phase 2 and later.
- Native Google and Apple sign-in.
- Push notifications and Live Activities: their own spec.
- Offline use beyond what live scoring already does.
- iPhone-style slide and swipe-back transitions and the other polish: Phase 2.
- Public App Store release.

**Risks to check first.**
- Cade may already be building the app another way (`maroon-a6-poc`). Owner to check with him before building.
- Some trip screens may have parts that only work on the server. Those are found during the build, and each gets its own read route.

**Done =**
- **App build:** `npm run build:app` makes the app's screens with no errors. `npx cap sync ios` and an Xcode build both run.
- **On the simulator** (with no `localhost`): sign in with email, see Play and the Golf Trips list, open a trip, score a hole, and import a past trip both ways. Everything is saved to the real database through the app login.
- **Routes:** each Phase 1 route works with an app login and still works with the website login. A request with no login, or with someone else's login, is refused (tests).
- **Website unchanged:** typecheck, lint and the full test suite pass.
- **Archive:** Xcode Archive succeeds with the owner's Team set, ready to upload to TestFlight.

**Progress (2026-11-10):**
- **App build works:** `npm run build:app` makes all 9 Phase 1 screens as static files with no server needed:
  - `/`, `/login`, `/golf-trips`, `/golf-trips/import`;
  - `/golf-trips/trip` and its `settings`, `settings/delete` and `flights` pages.
  - It then copies them into Xcode (`cap sync ios`) and restores the website's route types (`next typegen`).
- **Cade's Xcode project** (`ios/mac-simulator-setup`) taken in as files only: `ios/` and `capacitor.config.ts`, renamed "The Maroon" with bundle ID `site.themaroon.app`.
  - His browser preview tool (`/dev-iphone`) was **not** merged. It was built on three-week-old shared files and would have undone newer work. It stays on his branch.
  - Capacitor went from 8.5.2 to 8.6.0 (core, ios, cli), which `@capacitor/share` needs.
  - Added the Keychain plugin, `@aparajita/capacitor-secure-storage`.
- **Server:**
  - **App login accepted everywhere:** `createSupabaseServerClient()` accepts the app's `Authorization: Bearer` on any request, verified by Cade's `requestIdentityClient` with its cookie-conflict check, so every route and loader works for the app.
  - **Requests from the app:** `middleware.ts` answers the app's permission checks (`lib/app/appCors.ts`: `capacitor://localhost`, `https://localhost`, and `http://localhost:3002` in development only). No credentials are allowed across sites.
  - **`round-pars`** accepts the app (its origin plus a Bearer token).
  - **New data routes:** `GET /api/app/golf-trips/<id>` (`?view=page|settings|flights`) and `GET /api/app/play`. They use the same loaders as the website pages: `lib/platform/tripPageData.ts` and `lib/content/playData.ts`.
- **Links:** `golfTripUrl(id, page?, query?)` builds `/golf-trips/trip/<page>/?id=` in the app. `lib/app/appPaths.ts` turns website-style links from the server into app links.
- **App runtime** (`lib/app`, `components/app`):
  - Supabase login on the phone (Keychain; browser storage only in `dev:app`).
  - A `fetch` wrapper that sends `/api/…` to the server with the login.
  - A sign-in gate, "Coming to the app soon" for screens not in the app yet, and the website's frame and bottom menu.
  - Sign-in is email and password. An unfinished account is told to finish setup on the website for now.
- **`npm run dev:app`:** the app's screens at `localhost:3002`, talking to the website dev server at `localhost:3001`.
  - While it runs, `next-env.d.ts` points at the app's types. Run `npx next typegen` after stopping it.
- **Blocked on hardware:** this Mac has Xcode 16.2, and Capacitor 8's iPhone library needs Xcode 26 (Swift 6.2), which needs a newer macOS than this Mac can run. The iPhone build waits for a newer Mac (owner buying one).
- **Still to do in Phase 1:**
  - Creating a trip in the app (`/tournaments/create/golf-trip` and `/golf-trips/new/*`), and joining by invite or join link.
  - ~~Cade's sign-up and onboarding screens in the app~~ **Done (2026-11-10), see below.**
  - Signed-in checks with a real account in `dev:app` (needs the owner's login).
  - Updating `docs/app-workflow.md` and the compliance review (AGENTS.md), then committing.

**Sign-in = Cade's real screens (2026-11-10):**
- **Every screen:** the app uses Cade's Pending-accounts Phase 6 screens: Welcome, Sign up, Create a password, Email Verification, Confirmed, Log in, Forgot password, Reset code, Set a new password, then Name → Birthday → Photo → Settings → Profile Created, plus Your account (`/account/status`).
  - App pages: `app/start/page.app.tsx`, `app/start/[screen]/page.app.tsx`, `app/onboarding/page.app.tsx`, `app/onboarding/[screen]/page.app.tsx` and `app/account/status/page.app.tsx`, all through `components/app/AppOnboarding.tsx`.
  - They make the same step decisions as the website's server pages, from `GET /api/account/onboarding` and `lib/account/onboardingRoutes.ts`.
  - Signed out, the app opens at Welcome.
- **Getting the login into the app:** Cade's contract, `client: "app"`, returns the session instead of setting cookies.
  - It already existed on `/api/auth/verify-code` and is added to `/api/auth/login`.
  - `lib/account/onboardingClient.ts` `send()` asks for it in the app build and keeps the session on the phone. It signs the phone out when the server says `signedOut` (Birthday under 13). Finish sets a one-time marker so Profile Created shows once, where the website uses a cookie.
- **Status messages:** shared by both in `components/auth/AccountStatusView.tsx`.
- **Not in the app yet:** Google / Apple (need the native sheets, a later phase). Sign-up and the email code still only work where `MAROON_V2_ONBOARDING=on`, the same server gate as the website (legal review pending).
- **Local testing:** the website dev server is run with `MAROON_V2_ONBOARDING=on` (in the command, not `.env`).
- **Checked:** the app's Welcome and Log in screens are pixel-identical to the website's; a wrong password shows Cade's message; signed-out visits to a setup step go to Welcome. 49 sign-in tests pass.

**Profile in the app (2026-11-10, owner request):**
- **App screens:** `/profile`, `/profile/edit` and `/settings`. They use the same loaders as the website pages (`lib/profile/profileScreensData.ts`) through `GET /api/app/profile?view=profile|edit|settings`, an Active-only rule.
- **Shared Settings look:** `components/settings/SettingsView.tsx`, used by both the website and the app.
- **Sign out in the app** also clears the phone's login (`signOutAccount`).
- **Still "Coming to the app soon":** Find golfers, Friends, other people's profiles and Delete account.
- **Checked:** signed out, Profile in the app goes to Welcome; the website's Profile and Settings are unchanged; 71 related tests pass.

## Feature: The Maroon iPhone app — Phase 2: every app screen works in the app (spec 2026-11-10, approved 2026-11-10; building group by group)

**What it does / who uses it.** The owner asked (2026-11-10) for the app to work completely, so it's ready for TestFlight when the new Mac arrives. That means building trips and everything that now shows "Coming to the app soon". Every screen the app's own menus and buttons lead to works inside the app, exactly as on the website, using the same approach as Phase 1:
- **Shared loader:** a server page's data loading moves into one function the website page and an app data route both use.
- **App page:** the app page loads that data and shows the website's own components.
- **Id addresses:** screens with an id in the address use the app's `?id=` form, and `lib/app/appPaths.ts` converts website links.

No screen is redesigned. The website keeps working exactly as now.

**Inventory** (107 user-facing pages; about 22 already in the app; the rest grouped):
- **2A, golf trips and rounds** (core):
  - The trip builder: `/golf-trips/new`, its steps (courses, dates, flights, format, golf, lodging, players, review, teams, transportation, learn, tour) and `/tournaments/create/golf-trip`.
  - Joining: `/golf-trips/join/<code>`, `/golf-trips/invite/<token>`.
  - Rounds: `/rounds/new`.
- **2B, Tourneys and Pick'ems:**
  - `/tournaments`, `/tournaments/join`, `/tournaments/mine` and `/tournaments/new`.
  - `/tournaments/create` and `/tournaments/create/<type>`.
  - Code tournaments: `/tournaments/code/new`, `/code/join`, `/code/<id>` and `/code/invite/<token>`.
  - `/tournaments/live/<id>`, `/tournaments/invite/<token>` and `/tournaments/request-access`.
  - `/tournaments/<tournament>/<year>` with `next` and `preview`.
  - Watch codes (`/watch/<code>`) and `/pickems`.
- **2C, Profile and account:** `/profile/search`, `/profile/friends`, `/profile/<username>`, `/settings/delete-account`, `/settings/content-team` and `/account/choose`.
- **2D, Play tournament pages and the rest the app links to:** `/play/<tournament>/<year>` (with leaderboard, matches, players, more), `/t/<tournament>` pages, `/schedule` and `/schedule/<slug>`, `/contact` and `/watch-live`.
- **2E, ready for TestFlight:**
  - iPhone feel: safe areas, keyboard handling, swipe-back and slide transitions, pull-to-refresh where lists refresh.
  - App icon and launch screen from the logo.
  - Links outside the app (Terms, Privacy, email) open properly.
  - An "update available" check.
  - The Android project (`npx cap add android`) from the same build.
  - `docs/app-workflow.md` updated and the AGENTS.md compliance review recorded.
  - A full test run, then the owner's TestFlight steps written out.

**Owner decisions (2026-11-10): all three recommendations accepted.** (1) the old season website pages stay website-only; (2) Wagers and Fantasy are left out of the TestFlight app, to be decided before the public release; (3) email only for TestFlight, native Google + Apple later. The original questions:
1. **The old Maroon Masters season website pages:** Leaderboard, Teams, Players, History, Merchandise, Sponsorship, Vault, Videos, The Maroon articles, My Team / Join Team. Nothing in the app links to them.
   - **Recommended:** leave them on the website only, out of the app.
2. **Wagers and Fantasy:**
   - Apple only allows real-money betting apps from licensed operators.
   - Even play-money betting screens get extra review, and can get an app rejected or age-rated 17+.
   - **Recommended:** leave them out of the TestFlight app for now (they say "Not in the app"), and decide before the public App Store release.
3. **Google / Apple sign-in in the app:**
   - These need the native sign-in sheets and the Apple / Google developer set-up.
   - Apple requires Sign in with Apple whenever Google sign-in is offered.
   - **Recommended:** email only for TestFlight, native Google + Apple as their own step.

**Tech stack.** Existing only. No new services. The packages from Phase 1, plus possibly `@capacitor/app` and `@capacitor/keyboard`, which are already installed alongside the Keychain plugin.

**Data.** No database changes expected. If a screen turns out to need a new server route, it's listed here before it's built.

**Out of scope.**
- Push notifications and Live Activities (their own spec).
- Native Google / Apple sign-in (decision 3).
- Public App Store submission.

**Done =**
- **Every screen** in groups 2A–2D opens and works in the app (`npm run dev:app`) the way it does on the website, signed in with a real account.
  - That includes building a trip from start to finish, joining by code and invite link, starting a round, creating and joining a code tournament, watching by code, Pick'ems, and other people's profiles.
- **Nothing the app links to says "Coming soon"**, except what the owner keeps out (decisions 1–2).
- **App build:** `npm run build:app` builds every app screen with no errors.
- **Tests:** the full test suite, typecheck and lint pass. Each new data route is covered by the access-rules test and refuses a request with no login.
- **Android:** the project opens in Android Studio.
- **Ready for the Mac:** on the new Mac, the only remaining steps are installing Xcode 26, `npm run build:app`, Archive and Upload.

**Size.** About a week of work across several sessions. It's built and checked group by group (2A first), with a progress note added here after each group.

**Progress (2026-11-11): groups 2A–2D built, uncommitted.**
- **2A, golf trips and rounds:** the trip builder and all its steps, Learn and Tour, joining by code and invite link, and `/rounds/new` work in the app. The join and invite links read their code from the address (`?code=`, `?token=`). `GET /api/golf-trips/join/<code>` shows the trip before you join. Shared links always point to themaroon.site (`lib/app/shareOrigin.ts`).
- **2B, Tourneys and Pick'ems:** all the Tourneys pages, code tournaments, live and invite pages, request access, watch codes and Pick'ems work in the app. Server additions: `GET /api/code-tournaments/invite/<token>` and `/api/app/tourneys`.
- **2C, Profile and account:** Find golfers, Friends, other people's profiles, Delete account and the Content team page work in the app, all from `/api/app/profile?view=…`.
- **2D, tournament pages and the rest:**
  - Play's league home and tabs (`/play/tournament/`), a tournament's public site (`/t/site/`), and the organizer's studio, Start next year and Preview (`/tournaments/studio/…`) work in the app.
  - All of them get their data from `/api/app/tournament?kind=…` (`lib/platform/tournamentScreensData.ts`).
  - The public site and preview views now live in their own files (`TournamentSiteView.tsx`, `TournamentPreviewView.tsx`), so the app doesn't load website-only code.
  - Schedule opens Golf Trips. Contact shows the support email. Watch live opens the TV broadcast in the browser.
- **Address conversion:** `lib/app/appPaths.ts` converts every website address with a value in it (tests in `lib/app/appPaths.test.ts`).
- **Checked:** typecheck and lint are clean. Every new app page opens on `localhost:3002`, and the website pages still work. Data loading has only been tested signed out; a signed-in pass with a real tournament comes in 2E.
- **Next:** group 2E.

**Progress (2026-11-11): group 2E built, uncommitted.**
- **Found by the full app build:**
  - Tourneys, My Tournaments (playing) and the organizer's My Tournaments loaded their data on the server, so they can't be packaged.
  - They now get their data from `lib/platform/tourneyScreensData.ts`, which the website pages and `/api/app/tourneys?view=join|mine|organizer` share.
- **iPhone feel:**
  - Swipe from the left edge goes back (`MaroonViewController` in `ios/App/App/SceneDelegate.swift`).
  - Pull down at the top of a screen to refresh it, and screens refresh when you come back to the app (`components/app/AppNative.tsx` and `appRefresh.ts`).
  - The Android back button works.
  - `@capacitor/app` and `@capacitor/keyboard` are added (exact versions).
- **Icon and launch screen:**
  - The app icon is The Maroon's M (`public/brand/maroon-app-icon.svg`), and the launch screen is the white M on maroon.
  - The old Capacitor images are in `out/backups/ios-assets-2026-11-11/`.
- **Links out of the app:**
  - A link to a website-only page (Terms, the old season pages and so on) opens on themaroon.site in the phone's browser.
  - Wagers and Fantasy show "Not in the app" with no link out.
  - Any other unknown address shows "Not in the app".
  - "Forgot it?" opens the app's own reset screen.
- **Update check:** `/api/app/version` (public) together with `APP_BUILD` in `lib/app/appVersion.ts`. Setting `MAROON_APP_MIN_BUILD` on the server makes older builds show "Update The Maroon".
- **Android:** `android/` was created with `npx cap add android`, using the same screens and plugins. It has not been built yet, because this Mac has no Android Studio or Java. Its icon is still Capacitor's default.
- **Docs:**
  - `docs/testflight.md` has the owner's step-by-step TestFlight guide.
  - `docs/iphone-app-review.md` has the compliance review (review_required) and is registered in `lib/compliance/featureRegistry.ts`.
  - `docs/app-workflow.md` and its HTML were updated.
- **Checked:**
  - `npm run build:app` builds all 82 app screens and syncs all 5 plugins into the iPhone project. The Keychain plugin was missing before this sync.
  - Typecheck and lint are clean, and the app and website pages load.
- **Not checked:**
  - A real iPhone build, which needs Xcode 26 on the new Mac.
  - A signed-in pass with a real account.
  - An Android run.

**Progress (2026-11-12): TestFlight packaging.**
- **Owner asked for TestFlight only.** The public App Store plan was dropped.
- **Info.plist additions:**
  - Photo, camera and location permission messages. Without them, iOS stops the app when the photo picker offers the camera, and location can't be asked for.
  - `ITSAppUsesNonExemptEncryption = false`, so each upload doesn't ask the encryption question.
- **Blocker found (owner action):**
  - themaroon.site (production) is behind Vercel Authentication. Every request, including the app's API calls, is sent to a Vercel login, so the app can't sign in.
  - Fix: Vercel → Settings → Deployment Protection. Steps are in docs/testflight.md.
  - The app's `/api/app/*` routes also go live only after this branch is merged to `main` and deployed.

## Feature: Leagues (replaces Pick'ems) — spec 2026-11-12, approved 2026-11-12 with the owner's answers below; Stage 1 (dev preview) in progress

**What it does / who uses it.**
- **Leagues replace the empty Pick'ems tab** in the bottom menu (same spot, new name and icon). Pick'ems is a blank placeholder today, and the old Wagers / Fantasy / My Team addresses that redirect to it will redirect to Leagues instead.
- **A league is a hybrid of Play and a Golf Trip:**
  - Simpler than a trip: no lodging, travel, flights or multi-day schedule.
  - More than Play: groups, league games and random teams.
- **Who uses it:**
  - A league organizer (anyone signed in) creates the league and runs each league day.
  - Members join by code or invite link.

**How it works.**
1. **One league round (owner's choice).** A league is one round on one course, on one day, with one tee. When it's done, it's done. A **Copy this league** button starts next time's league with the same players and settings.
2. **Groups.**
   - The league's players are split into groups (foursomes by default, sizes 2–5).
   - The organizer can split them automatically or drag players between groups.
   - Groups get tee times or a shotgun start, reusing the code tournaments' tee sheet (`foursomes`, `TeeTiming`).
3. **First screen: a very basic leaderboard.**
   - One row per player with their total strokes and how many holes they've played.
   - A **Gross / Net** switch at the top. Net uses each player's handicap, the same way code tournaments do.
4. **League games (owner's choice, 2026-11-12).**
   - **League-wide skins:** gross or net, across every player in the league, not per group. Ties carry over or don't, as the organizer chooses. No money: skins are counted only.
   - **2-person team game with random pairs.** The organizer picks the format:
     - **Best Ball:** the lower of the two scores on each hole.
     - **Combined:** both scores added.
     - **Stableford Best Ball:** the better of the two Stableford points on each hole (par 2, birdie 3, eagle 4…).
     - **Stableford Combined:** both players' points added.
   - Each format can be **Gross or Net**.
   - **Winner segments:** the organizer picks **6 holes** (winners for holes 1–6, 7–12 and 13–18), **9 holes** (front 9 and back 9) or **18 holes** (one overall winner). Each segment has its own pairs leaderboard.
   - Every score is worked out from the players' own hole-by-hole scores, so partners don't need to play in the same group.
5. **Random pair rules.** The organizer picks how pairs are drawn:
   - **Random:** a plain shuffle.
   - **Balanced (A-B draw):** players are ranked by handicap, and each pair gets one from the better half and one from the other half.
   - **Split up groups:** partners come from different playing groups.
   - **Keep groups together:** partners play in the same group.
   - **Odd number of players:** one team has 3 players. Its best ball counts, and for Combined formats its best 2 scores count.
   - The organizer can **re-draw** until it's right, then **lock** the pairs before the round starts. Everyone sees the pairs once they're locked.
6. **Play a round within the group, exactly like a trip.**
   - One scorer per group (owner's choice) enters the group's scores hole by hole with the trip's scorecard (offline-safe, submit at the end).
   - A group can also add its own group games (Wolf, Vegas, Nassau, match play…) the same way trip groups do.
   - Every score feeds the league leaderboard and the league games.

**Screens (website and iPhone app).**
- **Leagues tab (`/leagues`):**
  - Your leagues, sorted Live, then Upcoming, then Past.
  - Buttons to create a league and to join by code.
- **Create a league (`/leagues/new`):** name, course and tee (the existing course search), date, Gross/Net default, and the league games.
- **A league (`/leagues/<id>`, app `/leagues/league/?id=`):**
  - The tabs are **Leaderboard** (first), **Skins**, **Pairs**, **Groups** and **My Round**.
  - The organizer also gets **Settings**: players, groups, teams, games, and ending the league.
- **Joining:** `/leagues/join` by code, and invite links reuse the code-tournament invite pattern.
- **Dev preview: `/dev/leagues`.** A full sample league with 16 players, 4 groups, scores in progress, skins and random pairs, so you can click through without a database. It's gated like the other `/dev` pages and shows on 3001 and in the app on 3002.

**Data (new Supabase tables, `supabase/leagues.sql`, to run in the Supabase SQL editor).**
- `leagues`: id, code, name, organizer, course, tee and date, scoring (Gross/Net) and status (live/ended).
- `league_players`: the members and their handicap for this round.
- `league_groups` and `league_group_players`: the groups, tee times and scorer.
- `league_games`: the skins settings, and the pairs game's format, gross/net, segments and draw rule.
- `league_pairs`: the locked pairs.
- `league_holes`: one row per player per hole with strokes.
- **Access:** row-level security so only members see a league, only the organizer changes it, and only a group's scorer (or the organizer) enters that group's scores.
- **Server:** API routes under `/api/leagues/...`, each with an entry in `lib/account/accessPolicy.ts`. The app reads through `/api/app/leagues`.

**Tech stack.** Existing only (Next.js, Supabase, Capacitor). No new services or packages.

**iPhone app.**
- Every Leagues screen gets a `page.app.tsx`.
- Leagues gets a shared loader + view + app data route, the `appPaths` mappings and an AppShell entry.
- Done only after `npm run build:app` passes.

**Out of scope (first version).**
- Seasons: standings across many league days.
- Handicap updates from league rounds.
- Money and payouts.
- Push notifications.
- TV / Tap In display.

**Done =**
- The dev preview at `/dev/leagues` works on the website and in the app.
- With `supabase/leagues.sql` run, you can create a league, join by code, auto-group players, draw random pairs under each rule, score a round in a group like a trip (one scorer per group), and watch the Gross/Net leaderboard, league-wide skins and the pairs segment winners update.
- The full test suite (with new tests for the leaderboard, skins, pair draws, pair formats and segments, and access rules), typecheck, lint and `npm run build:app` pass.

**Size.** Large: about the size of code tournaments. It's built in stages, each checked:
- **Stage 1:** the dev preview with sample data, so you can look and give feedback early.
- **Stage 2:** the database and server.
- **Stage 3:** real scoring and the app.

**Not in the first version (owner's choice, 2026-11-12):** low gross / low net prizes, closest to the pin and long drive.

**Progress (2026-11-12): Stage 1 (dev preview) built, uncommitted.**
- **Code:**
  - `lib/platform/leagues.ts` has the rules: Gross/Net leaderboard, league-wide skins with carryover, the 4 pair draw rules (odd numbers make one team of 3), the 4 pair formats, and 6 / 9 / 18-hole winners. Tests are in `lib/platform/leagues.test.ts` (9 pass).
  - `components/platform/LeagueHome.tsx` has the Leaderboard, Skins, Pairs and Groups tabs, the scorer's group card (the trip scorecard), and League Settings for skins and the pair draw/lock.
  - `lib/dev/sampleLeague.ts` is the sample league.
  - The preview lives at `/dev/leagues` on the website dev server, with an app page that only shows on the dev server.
- **Checked:**
  - Works on 3001 and 3002, with no browser errors.
  - Entering a score on the scorer's card updates the leaderboard.
  - `npm run build:app` builds 85 screens. Typecheck and lint are clean.
- **Left for later stages:**
  - The bottom-menu Pick'ems → Leagues switch and `/leagues` (Stage 2, once leagues are saved).
  - Create, join, the database and the server.
  - Group games inside a group (Wolf, Vegas…) on the scorer's card.

**Owner changes (2026-11-12), built in the preview:**
- **Players see no setting pills.** Gross/Net on the leaderboard is the organizer's setting: only the organizer gets the switch, and the last column's header says which one it is. Skins carryover is an organizer-only switch on the Skins tab, and the Skins tab is stripped down to winners and holes.
- **Pairs:** strokes formats (Best Ball, Combined) show score to par, with Combined counting double par. The Stableford formats show points.
- **"Groups" is renamed "Tee Times".**
- **New "Group" tab:** each group plays its own game, exactly like Play's "Play a round".
  - The group's scorer picks it using the same game sheet, team picker, Net and Birdies double.
  - The scorer's card gets the game's per-hole picks (Wolf partner and so on) and live standings.
  - Everyone in the group sees the standings.
  - Stored on the group (`LeagueGroup.game`, `inputs`).

**Progress (2026-11-12): Stage 2 (real leagues) built, uncommitted. `supabase/leagues.sql` must be run in Supabase before leagues work on the live site.**
- **Database:** `supabase/leagues.sql` adds 4 tables, locked down, with checked functions for create, look up, join, load, list, settings, tee times, strokes, group game, submit, end, copy and delete. Tested against a real Postgres (PGlite), covering every access rule, ran twice to confirm it's safe to re-run, with no public grants.
- **Server:**
  - `lib/platform/leaguesServer.ts` holds the database calls and `lib/platform/leaguesRequest.ts` the request checks (with tests).
  - Routes: `/api/leagues` (list and create), `/lookup`, `/join`, and `/<id>` (load, save a change, copy, delete).
  - `/api/leagues` is in `lib/account/accessPolicy.ts` (Active accounts).
- **Screens (website and app):**
  - The Leagues tab replaces Pick'ems in the bottom menu (`/pickems` → `/leagues`).
  - Create a league (course search with an 18-hole scorecard only, tee, date, Gross/Net, playing and handicap) shows the code with Copy and Share link.
  - Join works by code or by link (`/leagues/join?code=`).
  - The league page (`/leagues/<id>`, app `/leagues/league/?id=`) loads and refreshes every 5 seconds. Each change shows at once and saves in order.
- **League Settings now has:**
  - The join code with Copy and Share link.
  - A Tee Times editor: make tee times on a timing (first time, minutes between, Off 1 / Off 1 & 10 / Shotgun), then change any group's time, starting hole or scorer, move players, or add late joiners.
  - Copy this league (new date, same players and settings), End league and Delete league.
- **The preview** `/dev/leagues` uses the same change list (`applyLeagueChange`), so it behaves like the real thing.
- **Docs:** compliance review `docs/leagues-review.md` (review_required, registered), and `docs/app-workflow.md` updated.
- **Not in this stage:**
  - Emailed invites (the share link covers inviting).
  - The organizer entering scores without being a scorer.
  - A signed-in pass on the live database, which needs the SQL run first.

## Feature: One way to join everything — a code, or an email with the code (spec 2026-11-12, approved 2026-11-12 with the owner's answers below; building)

**What it does / who uses it.** The owner asked (2026-11-12) for Play rounds, Golf Trips, Tourneys and Leagues to join the same way. Each one gets a **6-character invite code** (like `K7Q-4MZ`), and whoever runs it can **email the code** to people.

**How it works today (2026-11-12):**

| | Code | Email | Other |
|---|---|---|---|
| Play (round with friends) | none | none | the host invites by name; an invite card shows on Play |
| Golf Trip | none (only a long join link) | yes: a private link per email, Accept/Decline | |
| Tourney | yes | yes (from a spreadsheet of names and emails) | per-person invite links |
| League | yes | none | a share link |

**What changes:**
1. **Every Play round, trip, tourney and league has a 6-character code.**
   - It uses the same letters as now (no 0/O, 1/I/L look-alikes) and never starts with W, which is reserved for watch codes.
   - The code is shown wherever the host or organizer manages it, with **Copy code**, **Share** (the phone's share sheet: Messages, WhatsApp…) and **Email the code**.
2. **Each tab's own "Join with a code" box (owner's choice, 2026-11-12).**
   - Play takes Play round codes, Golf Trips takes trip codes, Tourneys takes tourney codes, and Leagues takes league codes. A code typed in the wrong tab says "No round / trip / tourney / league has that code".
   - Each kind's share link opens its own Join page:
     - `/rounds/join?code=`
     - `/golf-trips/join?code=` (the existing trip join page also takes the new 6-character codes)
     - `/tournaments/code/join?code=`
     - `/leagues/join?code=`
   - You see what you're joining, add your handicap if it needs one, then tap **Join**.
3. **"Email the code"** is the same card everywhere:
   - Type one or more email addresses (a name is optional), or, as now for tourneys, drop in a spreadsheet.
   - Each person gets an email: "*Cam invited you to Thursday Night League*", with the code in big letters and a **Join** button.
   - Golf Trip emails keep their own Accept/Decline link too, and Tourney emails keep their per-person link. Both just add the code.
4. **What joining does:**
   - **Play round (owner's choice: code + name invites):** you're added to the round (still up to 5 players), the same as accepting the host's invite.
   - **Golf Trip:** you're added straight in as a member (owner's choice), the same as today's join link. The organizer can still remove people.
   - **Tourney / League:** unchanged.
5. **What stays:** Play's invite-by-name and Play-page invite cards, trip join links, and tourney and trip invite links all keep working.

**Safety:**
- Only the host or organizer can email the code. Emails are capped at 50 per round, trip, tourney or league, and 200 a day per person.
- The same address isn't emailed twice for the same thing within an hour.
- Emails contain no personal details beyond the sender's display name.
- Each send is recorded (who sent it, to which address, for what, and when) so the caps work. The records are kept 90 days.

**Data (Supabase SQL to run, `supabase/join_codes.sql`):**
- Adds a `code` column to `shared_rounds` and `golf_trips`, and gives every existing round and trip a code.
- Lookup and join-by-code functions for rounds and trips. Tourneys and leagues already have them.
- A new `email_invites_sent` table holds the send records (service role only).

**Server:**
- Round and trip code lookup and join go on their existing routes.
- `POST /api/invites/email` sends the code by email. The sender must be the host or organizer.
- All three go into `lib/account/accessPolicy.ts`.

**Third-party service: Resend (email).**
- Already used by tourney invites. It needs `RESEND_API_KEY` and `EMAIL_FROM` (a verified sender) on Vercel and in `.env`.
- These aren't set up yet. Until they are, "Email the code" says email isn't set up, and Copy and Share still work.

**iPhone app:** every new screen works in the app (`page.app.tsx`, `appPaths`). `npm run build:app` must pass.

**Out of scope:** text-message sending from the server (the phone's Share sheet covers texts), push notifications, and contacts import.

**Done =**
- All four have a code with Copy, Share and Email.
- Each tab's code box, and each share link, joins the right thing on the website and in the app.
- Emails send once Resend is set up, and the caps are tested.
- Existing invites and links still work.
- The full test suite, typecheck, lint and `build:app` pass. The SQL is tested against Postgres before you run it.

**Progress (2026-11-12): built, uncommitted.**
- **To run in Supabase:** `supabase/join_codes.sql`. Tested against the real `shared_rounds`, `golf_trips`, `golf_trip_invitations`, `tournament_codes` and `leagues` SQL files in Postgres (PGlite), and safe to run twice.
- **Email needs Resend set up:** `RESEND_API_KEY` and `EMAIL_FROM`.
- **Play rounds:**
  - Round setup has "Let friends join with a code".
  - The round screen shows the invite card to everyone playing; only the host gets Email.
  - The Play page has a "Have a code?" box that goes to `/rounds/join?code=` (website and app).
- **Golf Trips:**
  - Trip Settings → Members starts with the invite card. Anyone on the trip can share; the organizer can email and make a new code.
  - The Join a Trip box takes the code (or a pasted join link).
  - `/golf-trips/join/<code>` and its route and app page take both kinds of code.
- **Tourneys:** unchanged (they already had code + emailed invites).
- **Leagues:** the invite card in League Settings and after Create.
- **Shared code:**
  - `lib/platform/codeInvites.ts` holds the Join pages, address reading and the email (with tests).
  - `lib/platform/joinCodesServer.ts` holds the database calls and sending.
  - `components/platform/InviteCodeCard.tsx` is the one card.
- **Review:** `docs/join-codes-review.md` (review_required, registered). Open follow-up: whether invite emails need an unsubscribe link.
- **Owner change (2026-11-13): one identical Join card, join codes only.**
  - `components/platform/JoinCodeCard.tsx` is the same white card ("Join a Round / Trip / Tournament / League", one code box, Join) on Play (under Play a round), Golf Trips, Tourneys (under Join a Tournament) and Leagues.
  - It takes only a 6-character join code, so pasted links, Trip IDs and watch codes are no longer taken there. Shared links and watch links still open as before.
  - The old boxes `GolfTripJoin.tsx` and `JoinCodeEntry.tsx` were removed (still in git history).

## Dev simulator → Golf Trip Active → Home sub-pages (owner request 2026-11-11) — APPROVED + BUILT 2026-11-11 (uncommitted)

**What it does / who uses it.** Dev only (the owner, designing in the `/dev` App simulator). Today every Home state sits in
one long Conditionals list on "Home". This splits Home into child pages, one per thing on Home, each with its own
Conditionals, so each piece (especially the two drafts) can be checked and signed off on its own. No real trip data is
written; nothing changes for players.

**Pages under Home** (same `parentId` pattern Settings already uses; each opens the Home tab in the phone):
1. **Overview**: today's Overview conditionals.
2. **Big Board**: today's top + upcoming conditionals.
3. **Team Draft**: opens Home with the Team Draft strip; a "Draft Room open" conditional opens the room itself.
   Conditionals: Draft type (Captain's Picks / Duck Race) · Draft order (Snake / Straight) · Player count (4, 8, 12, 16,
   odd number) · When (no date set / countdown running / draft time reached) · Teams (none picked / half picked / all picked).
4. **Match Selection** (renamed from "Match Draft" in the simulator): opens Home with the Match Selection strip; a "Match
   Room open" conditional opens the room. Conditionals: Type (Response / Ranks / Randomized) · Format (Singles 1v1 /
   Pairs 2v2) · Players per team (2, 4, 6, 8, uneven teams) · When (not set / countdown / time reached) · Round locked.
5. **Invite players**, 6. **Players**, 7. **Competition**, 8. **Rating prompt**: today's conditionals, moved.
"Home" itself keeps only the "Whole trip" conditionals (data source, competitive, round state, signed in as).

**Data.** New simulator state keys only (lib/dev/simulator.ts + parse validation + simulator.test.ts), sample rosters
from lib/dev/matchDraftPreview.ts / a new team-draft sample. No database, no storage beyond the simulator's own.

**Done looks like.** Each sub-page shows in the simulator under Home; every conditional changes what the phone shows;
simulator tests + type check pass; checked in the browser. Renaming "Match Draft" to "Match Selection" in the real app
UI is a separate step, after this.

### Team Draft room for 2 Teams, Pairs, 3-Ball, 4-Ball (owner request 2026-11-11) — APPROVED + BUILT 2026-11-11 (uncommitted)

**Owner decisions (2026-11-11):** Pairs / 3-Ball / 4-Ball drafts use **one captain per team**; the room shows a **grid of
team cards** (two per row, scrolling) instead of the two A/B columns.

**The room (components/platform/TripDraftRoom.tsx), by team type:**
- **2 Teams:** looks and works as today (Team A / Team B columns).
- **Pairs / 3-Ball / 4-Ball:** team size 2 / 3 / 4; number of teams = players ÷ size, rounded down (same rule as Settings),
  labelled Team A, B, C… Each card: letter badge, team name, numbered slots; slot 1 = the captain (already placed), the rest
  "Open spot". The team picking now is highlighted ("On the clock").
- **Pick order** across all teams: Snake = A→last, then last→A, repeating; Straight = A→last every round. Full teams are
  skipped. The draft ends when every team is full; leftover players (e.g. 7 players in Pairs) stay in the list, not picked.
- **Fix:** whose turn it is counts players already on a team (today it ignores them — the "half picked" bug).
- Players sheet: Available plus a team filter that works for any number of teams. Draft button says "Draft to Team C".
- Still memory-only like today (closing loses picks). Saving / live / captain-only is a later step.

**Captains:** the simulator uses the first players as captains. In the real app slot 1 uses the captains set in Settings →
Players when there are any; with none, slot 1 is just the team's first pick.

**Simulator:** under Home → Team Draft, four room pages — **2 Teams room, Pairs room, 3-Ball room, 4-Ball room**. Each has
the Team Draft conditionals (players, order, when, how many picked, room open/closed) with its team type built in, and its
"start here" sample opens the room. Player counts per page fit the type (e.g. Pairs 4/8/12/16 + an odd count).

**Done looks like:** all four rooms render and draft correctly in the simulator (order, skipping full teams, ending when
full), unit tests for the pick order, browser check of each room, existing 2 Teams behaviour unchanged.

### Match Selection: rebuilt room, captains, saved and final (owner decisions 2026-11-12) — APPROVED + BUILT 2026-11-13 (committed in f6d62103; golf_trip_match_selection.sql run in prod 2026-11-13)

**As built:** rules `lib/platform/matchSelection.ts` (+ `matchSelectionSetup.ts`, tests), SQL `supabase/golf_trip_match_selection.sql`
(+ database tests; the round's state lives server-only, phones get only a version number through Realtime so hidden picks
can't leak), route `app/api/golf-trips/[tripId]/match-selection/route.ts`, `lib/platform/useMatchSelection.ts`, room
`components/platform/TripMatchDraftRoom.tsx` (rebuilt), pretend server `lib/dev/mockMatchSelection.ts` (also runs simulator
samples / dev trips), test panel `components/dev/MockMatchPanel.tsx`, setup fields `matchSelectionResults` /
`completedMatchDrafts`. The organizer sees both teams' picks (they run it); everyone else follows the hiding rules.

Replaces the earlier "VS board" plan. Built all at once: the look, the rules, saving, and a Mock match selection test run.
Round Robin (a schedule, not a selection) is untouched.

**Owner decisions (2026-11-12):** each team's **captain** sets their own team's players (the organizer can step in for
either team) · **Ranks are hidden** from the other team until locked · **Response groups are shown** to the other team the
moment they're submitted · everything is **saved and final**, live on every phone.

**The room** (components/platform/TripMatchDraftRoom.tsx) — same look as the Team Draft room:
- Header: **"Match Selection Room"** centered, countdown under it, the day over the time in the corner.
- **VS board right under the header line:** team names across the top (small gold, like Home's Teams). One row per match:
  "Match 1" (Ranks: "Rank 1"), **[Team A box] VS [Team B box]**; Pairs (2 v 2) stack two boxes per side. Empty = "Tap to
  place"; filled = avatar + name + HCP. Hidden ranks show as "Ranked ✓" (no name) until revealed.
- A slim bar above the Players pull-up: **Round** picker, whose turn / the timer, and the buttons (Start, Submit, Lock in
  ranks, Randomize).
- **Players** pull-up at the bottom: rests 35% up, tap → 85% with the blur; the same player boxes as the Team Draft
  (avatar, name, stats row, tap → profile). It only lists the team you're placing for.
- **Tap a box → pick a player** for it. Only boxes the person holding the phone may fill right now are tappable.

**The three types (rules the server enforces):**
- **Response:** matches go in order; the team that puts forward first alternates each match (A for Match 1, B for Match 2…).
  The captain on turn places a single / pairing and taps **Submit** — then it's saved and the other team sees it; the other
  captain responds. Each turn has its timer (Settings: put forward / respond minutes); when it runs out, the empty spots are
  filled at random from that team's unused players (anything already chosen is kept).
- **Ranks:** one shared window (Settings: minutes). Each captain ranks their team (rank 1 plays rank 1…) and can change it
  until they tap **Lock in ranks** or time runs out. The other team can't see them. Both are revealed together when both are
  locked or the time is up; spots still empty at that point are filled at random from that team's unranked players.
- **Randomized:** the organizer taps **Randomize** once; the matches are drawn, saved and final.
- When every match is set, the round's selection is **complete**: the matches are saved with the round and Home's Match
  Selection card shows "Match selection complete". No undo, no changes.
- Only rounds set to Match Draft in Settings; a round that's already been played is locked. Teams must be set (the team
  draft done) first.

**Data (Supabase, new `supabase/golf_trip_match_selection.sql` — to run in production before it works there):**
- `golf_trip_match_selection`: trip, round key, type, started at, the current deadline, each team's "locked in" time,
  completed at.
- `golf_trip_match_selection_spots`: trip, round key, match number, team, spot, the player's account, who placed them, when,
  and whether it's been submitted/revealed. One player per round once; a spot filled once (Response) — Ranks spots can be
  changed only by their own captain until locked.
- Database functions (called only from our server): read (hides the other team's unrevealed spots), start (organizer),
  place / submit / lock in (captain of that team or organizer, right turn, inside the time), randomize (organizer),
  catch up timers (fills expired turns at random), finish (saves the matches into the trip setup as
  `matchSelectionResults[round]` and adds the round to `completedMatchDrafts`). Added to Realtime.
- Route `/api/golf-trips/[tripId]/match-selection` (GET / POST), same pattern as the team draft.

**Mock match selection (test run):** simulator Home → Match Selection → **Mock match selection (test run)**, test panel
left of the phone exactly like the Mock draft: **In control** (Organizer · Team A captain · Team B captain · Player), **What to
do next**, **Checks** (✅/❌), **Log**, buttons (Try a wrong move · Next step automatically · **Jump the clock** · Run to the end ·
Reset). Setups: Response · Singles 4 v 4 · Response · Pairs 4 v 4 · Ranks · Singles · Ranks · Pairs · Randomized · Response
with a timed-out turn · Ranks with a timed-out window · Round already played (locked) · Teams not set yet (can't start).
Checks include: only the right captain can place · the other team can't see unsubmitted Response picks or unlocked Ranks ·
a player can't be placed twice · timeouts fill only empty spots from that team · results saved when complete.

**Done looks like:** rule tests + database tests (wrong captain, hidden ranks, double placement, timeouts, finish); the
mock run passes every setup; a two-phone check on the local test database; lint/types clean.

## Team Draft: picks are saved and final (owner request 2026-11-12) — APPROVED + BUILT 2026-11-12 (uncommitted; SQL run in prod 2026-11-12)

**As built (differences from the plan below):** picking opens when the organizer taps **Start team draft** (automatic
opening at the draft time needs the trip's time zone, which trips don't store yet). Captains are set in **Settings →
Team Competition → Draft → Captains** (one dropdown per team, saved by account as `draftCaptains`), and every team type —
2 Teams too — puts its captain in spot 1. Files: `lib/platform/teamDraftPicks.ts` (+ tests), `lib/platform/useTeamDraft.ts`,
`app/api/golf-trips/[tripId]/team-draft/route.ts`, `supabase/golf_trip_team_draft.sql` (+ `lib/platform/golfTripTeamDraftDatabase.test.ts`).

**Owner rule:** when a player is drafted they belong to that team for good — off the draft board, onto the team, never
moved. So every pick is saved to the trip the instant it's made, and every phone in the trip sees the same draft.

**Who uses it:** the trip's captains (they pick), the organizer (starts the draft, can pick for any team), everyone else
on the trip (watches live, can't pick).

**How it works (all team types: 2 Teams, Pairs, 3-Ball, 4-Ball):**
1. Before the draft time the room shows the countdown; no Draft buttons.
2. **Picking opens at the draft time** (the organizer can also tap "Start team draft" to open it early).
3. Only the **captain of the team on the clock** (or the organizer) sees Draft buttons. The server re-checks this — the
   button alone never decides.
4. Tap Draft → the server saves the pick → the player leaves the Players list and lands in the team's box on **every**
   phone (Supabase Realtime, with a 10-second refresh as backup — same as live scoring).
5. **No undo, no moving players** once picked. If two people tap at once, only the first pick counts; the other phone
   gets "That pick was already made" and refreshes.
6. When every spot is filled the draft is **complete** automatically: the teams are saved as the trip's teams (the same
   place Settings → Teams saves them), so Home, Competition and Match Selection use them. The manual "Complete team
   draft" button goes away.
7. Closing the room, refreshing, or tapping into someone's profile and coming back loses nothing.

**Captains:** the captains set in Settings → Players. The server matches them to trip members (signed-in accounts).
Captain's Picks needs a captain on every team; until then the room says "Set captains in Settings → Players".

**Data (Supabase, new file `supabase/golf_trip_team_draft.sql` — must be run in production before it works there):**
- `golf_trip_team_draft_picks`: trip, pick number (1, 2, 3…), the picked member's profile, team number, who picked, when.
  One row per pick; a player can be picked once; pick numbers can't repeat (that's what stops double picks).
- `golf_trip_team_draft_state`: trip, started at, completed at.
- Database functions (security definer, called only from our server with the signed-in profile): read the draft (any
  trip member), start it (organizer), make a pick (captain on the clock or organizer, right pick number, player free),
  complete it (writes the teams into the trip setup). Tables added to Realtime.
- Server route `/api/golf-trips/[tripId]/team-draft` (GET read, POST start / pick). Whose turn it is comes from the
  same rule the room uses (`teamDraftTurn` in lib/platform/teamDraft.ts).

**Simulator:** sample drafts keep their picks for the browser tab (so profile → back keeps them); no database.

**Not in this step:** pick timers / auto-pick, Duck Race, Match Selection saving (next), push notifications for "you're
on the clock".

**Done looks like:** unit tests for turn + pick checks; database tests (wrong captain refused, double pick refused,
picked player can't be picked again, complete writes teams); browser check with two signed-in phones in the local dev
stack; simulator still works; lint/types clean.

## Dev simulator: Mock Draft + Mock Match Selection test runs (owner request 2026-11-12) — APPROVED; Mock draft BUILT 2026-11-12 (uncommitted); Mock match selection waits for the Match Selection rebuild

**As built:** `lib/dev/mockDraft.ts` (+ tests), `components/dev/MockDraftPanel.tsx`, page `home-team-draft-mock`, state `mockDraft` / `mockDraftViewer`; the Draft Room's saved-draft helper (`useTeamDraft`) takes an optional pretend server (`TeamDraftTransport`).

**What it does / who uses it.** Dev only (the owner, in `/dev`). Run a whole draft from start to finish inside the phone,
switching who is holding the phone, with a **test panel just left of the iPhone / Android screen** that says who is in
control, what to do next, and whether each step behaved correctly. Nothing touches the real database.

**How it works.** The phone shows the **real** Draft Room in its saved-draft ("live") mode. Instead of the server, it
talks to a pretend server that runs in the browser with the **same rules** (`lib/platform/teamDraftPicks.ts`). The test
panel and the phone share it, so a pick made in the phone shows in the panel instantly and vice versa. Each test run is
kept for the browser tab until you press Reset.

**Pages (simulator):** Home → Team Draft → **Mock draft (test run)**; Home → Match Selection → **Mock match selection
(test run)**. Conditionals on each page = the setups to run:
- Mock draft: 2 Teams · 8 players · Snake; 2 Teams · 7 players (odd) · Straight; Pairs · 8 (4 teams); Pairs · 7 (one left
  over); 3-Ball · 12; 4-Ball · 16; "A team has no captain" (should refuse to start).
- Mock match selection: Response · Singles 4 v 4; Response · Pairs; Ranks · Singles; Ranks · Pairs; Randomized; Uneven 5 v 4;
  Round locked.

**The test panel (left of the phone):**
1. **In control:** Organizer · Team A captain · Team B captain (… one per team) · Player (can only watch). Tap to switch —
   the phone changes to what that person sees.
2. **What to do next:** one plain instruction, e.g. "Organizer: tap Start team draft", "Team B captain is on the clock —
   switch to Team B captain and draft someone", "Try drafting as Team A captain now — it should be refused".
3. **Checks** (✅ / ❌, updated as you go): picking can't start before Start · only the captain on the clock can pick · pick
   order matches Snake/Straight · a picked player can't be picked again · full teams are skipped · leftovers stay unpicked
   · the draft finishes when every spot is filled and the teams are saved.
4. **Log:** every action in order ("Team A captain drafted Pete → Team A", "Refused: It's not your pick").
5. Buttons: **Reset**, **Next pick automatically** (makes the correct person pick), **Run to the end**.

**Mock match selection** works the same way (Team A / Team B captain, organizer, player; who puts forward / responds /
ranks; timers can be skipped with "Jump the clock"). Note: the Match Selection room is still the old one (only the
organizer can act). Its controls get rebuilt in the approved "Match Selection room = VS board" work — recommended order:
build **Mock draft now**, and **Mock match selection together with that rebuild** so it tests the new rules, not the old.

**Data:** browser storage only (dev); no database, no API, no production code paths change except the Draft Room
accepting the pretend server (the real one stays the default).

**Done looks like:** each mock setup runs start → finish in the simulator; switching controller changes the phone; a
wrong-person pick shows ❌-proof ("refused") and a correct one ✅; browser-checked; tests/lint/types clean.

## Trip Settings → General → General Settings: the trip's basics in one place (owner request 2026-11-12) — APPROVED + BUILT 2026-11-12 (uncommitted; supabase/golf_trip_details.sql RUN in prod 2026-11-12)

**Owner answers:** (a) Trip Name / Destination / Travel are changeable (new `update_golf_trip_details` + PATCH `/api/golf-trips/<id>/details`); (b) Travel included.

**What it is:** The General Settings box (top left of Trip Settings → General) opens one page with the trip's basics from Trip Builder. **Everyone on the trip can open and see it. Only the organizer can change anything**; for players every control is shown but locked.

**Sections on the page (top to bottom):**
1. **Trip:** Trip Name and Destination (the same search used in Trip Builder step 1).
2. **Dates:** Arrival and Departure (the same date picker). These **move here from Organizer → Golf Schedule**; Golf Schedule keeps "Golf on Arrival Day" / "Golf on Departure Day" and shows the dates as plain text.
3. **Players:** the player amount (− / + stepper). It **moves here from General → Players**. The Players page then just shows "X of Y joined" (Y = this number); no stepper there. Same limits as today: can't go below the number already joined, max stays the same.
4. **Golf Schedule:** a simple list the organizer can fill in any time: Round N, the course, and the date (one row per round, + Add Round). It writes to the **same rounds** as Organizer → Golf Schedule, so the two always match; tee times, groups and the rest stay only in Organizer → Golf Schedule.
5. **Travel (suggested from Trip Builder):** "How's everyone getting there?" — Flying / Driving / A mix.

**Not moved here:** "Are you all competing?", team structure and formats (already in Organizer → Competition); lodging (already on the Venue tab).

**Where it's saved:** dates, player amount and rounds already save with the trip's settings (`/api/golf-trips/<id>/setup`), so no database change. **Trip Name, Destination and Travel are stored on the trip itself (travel as its flight plan answer) and nothing can change them after the trip is made yet**: editing them needs a new save route and probably a SQL change (OPEN QUESTION below).

**Done looks like:** organizer can change each item on General Settings and it shows the same everywhere it's used (Golf Schedule, Players, trip Home); a player sees every item but can't change it; dev preview and saved trips both work; type check + tests pass; checked in the browser.

**Open questions for the owner:** (a) Should Trip Name / Destination / Travel be editable now (needs a database change), or shown read-only for this step? (b) Include the Travel section, yes or no?

## Team sizes: everyone on a team, every team the same size (owner rule 2026-11-12) — APPROVED + BUILT 2026-11-12 (uncommitted)

**Rule:** in a team competition everyone is on a team and every team has the same number of players. So the number of
players must be: **2 Teams → even** · **Pairs → a multiple of 2** · **3-Ball → a multiple of 3** · **4-Ball → a multiple of 4**.
No leftovers, no uneven teams.

**Changes:**
1. **Draft rules** (`lib/platform/teamDraftPicks.ts`, used by the server, the room and the mock draft): if the trip's
   players don't fit the rule, the draft can't start — the room says e.g. "Pairs needs players in multiples of 2 (you have
   7). Add or remove a player first." 2 Teams fills both teams to exactly half. The "leftover players" behaviour goes away.
2. **Settings → Team Competition:** the **Add Sub/Uneven Teams** switch is removed (teams can't be different sizes). When
   the trip's player count doesn't fit the chosen team type, a plain note shows under it (same wording as above).
3. **Simulator + Mock draft:** the odd / leftover setups become "can't start" checks (7 players · 2 Teams, 7 · Pairs,
   10 · 3-Ball, 10 · 4-Ball) — the Draft Room must refuse and say why. Home → Players' "one left over" conditional becomes
   "Wrong number of players (can't draft)".

**Not changed:** individual (non-team) competitions; trips already saved with uneven teams keep their saved teams.

**Done looks like:** tests for the rule (each type, good and bad counts); mock draft + simulator conditionals show the
refusal; Settings note and no uneven switch; lint/types clean; browser-checked.

## Feature: Upload to TestFlight from GitHub (no Mac needed) — spec 2026-11-13, approved + built 2026-11-13 (uncommitted)

**What it does / who uses it.**
- The owner's Mac can't run Xcode 26, which Apple has required for uploads since April 2026, so the app is built and uploaded on GitHub's own Macs (`macos-26`, with Xcode 26).
- The owner (or Cade) opens GitHub → **Actions** → **Upload to TestFlight** → **Run workflow**. About 20–30 minutes later the build is in TestFlight.
- The repo is public, so these builds are free.

**What gets built:**
- **`.github/workflows/testflight.yml`.** It starts only by hand (no automatic runs), with one upload at a time and a 60-minute limit. It:
  1. Gets the code, then installs Node 22 and the project's packages (`npm ci`).
  2. Builds the app's screens with the public Supabase values (`MAROON_APP_BUILD=1 next build`), then `npx cap sync ios`.
  3. Sets the build number to GitHub's run number, so every upload gets a new one automatically (Apple refuses repeats). The same number goes into the app's update check: `APP_BUILD` in `lib/app/appVersion.ts` reads `NEXT_PUBLIC_APP_BUILD`, defaulting to 1.
  4. Has Xcode archive and sign the app (Release) using the App Store Connect key, with automatic signing, so no certificates are handled by hand.
  5. Exports and uploads it to App Store Connect (TestFlight).
  6. Always deletes the key file from GitHub's Mac at the end, even if a step fails.
- **`ios/ExportOptions.plist`:** the upload settings (App Store Connect, upload, automatic signing). It contains no secrets.

**Third-party services:**
- **GitHub Actions:** free for public repos.
- **Apple App Store Connect API:** a key the owner makes, Admin access.

**Secrets** (GitHub → Settings → Secrets and variables → Actions; never in the code):
- `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` (the key file's text), `APPLE_TEAM_ID`.
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. These are public values; they're secrets only so they live in one place.

**Out of scope:** automatic uploads on every push, App Store (public) submission, and Android.

**Done =**
- The workflow file is checked: its YAML is valid, the commands match `build:app`, and the steps are walked through against Apple's `xcodebuild` options.
- After the owner adds the secrets, one manual run uploads build 1 to TestFlight.
- This can only be fully proven by a real run on GitHub, which needs the Apple key and secrets first.

**Progress (2026-11-13): built.**
- **Files:** `.github/workflows/testflight.yml`, `ios/ExportOptions.plist`, and `APP_BUILD` reading `NEXT_PUBLIC_APP_BUILD`.
- **Rehearsed** in a clean copy with no `.env`, only the public values: `npm ci`, the app build (94 screens) and `cap sync ios` (5 plugins) all pass. The YAML is valid.
- **Not yet proven:** the signing and upload steps need GitHub's Xcode 26 and the owner's Apple key, so the first real run is the test.
  - **Archive:** reports say Xcode, using the API key, makes its own development certificate ("Created via API").
  - **Export:** Apple's cloud signing handles the distribution signature.
  - **If the archive step refuses** (no development certificate), the fallback is to keep one signing certificate in GitHub secrets.
- **First real run (2026-11-20):** Archive failed with "No profiles for 'site.themaroon.app' were found" (signing the archive needs a development profile, and the team has no registered iPhones). Fix: the archive is now built unsigned, and the upload step signs it for the App Store with Apple's cloud signing (no devices needed).
- **Second run (2026-11-20):** Archive stopped at an old "Guard development wrapper" build step left in the Xcode project from the earlier dev-wrapper prototype, which refused every non-Debug build. Removed: the project packages its screens (only `MAROON_APP_DEV=1` loads localhost, never on GitHub), so Release builds are safe.
- **Third/fourth runs (2026-11-20):** the archive builds. Upload failed on the key: first Apple's "Auth error" (secrets re-pasted), then "invalidPEMDocument" (the .p8 text damaged in copy-paste). The key step now rebuilds the key from its letters (line breaks, spaces and BEGIN/END lines don't matter) and checks each secret's shape, naming the one to re-paste.
- **Optional secret:** `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`. If that key is limited to website addresses, the app's maps won't load until the app is allowed too.

## Feature: Every qualifying round counts, with a letter showing where it came from — spec 2026-11-13, approved 2026-11-13 (letters P / T / L / C; leagues count automatically; trips fixed too); building

**What it does / who uses it.** The owner asked (2026-11-13) for two things: every handicap-qualifying round from all four ways of playing should reach the golfer's Profile → Rounds and handicap, and each round card should show a small letter for where it came from.

**Today (checked 2026-11-13):**

| Way of playing | Saved to Profile → Rounds? | Can count toward handicap? |
|---|---|---|
| Play (solo / with friends) | yes, on Submit & Save | yes, if it qualifies |
| Golf Trip | yes, on card submit | **never**: trip rounds don't store the tee's rating and slope, so they're always "No course rating for this tee" |
| Tourney (code tournaments) | **no** | no |
| League | **no** | no |

The handicap (`lib/profile/profileReadModel.ts`) uses the counting rounds in `player_rounds`: the best 8 of the latest 20 differentials.

**Qualifying rule:** the same rule everywhere, today's `handicapEligibility` in `lib/platform/playerRounds.ts`.
- **What counts:** own ball (not scramble, alternate shot and so on), all 18 holes scored, and a tee with a course rating and slope (slope 55–155). Organizer-entered rounds don't count.
- **Differential:** (score − rating) × 113 ÷ slope, to one decimal.
- **Rounds that don't qualify** are still saved to the profile, labeled with why they don't count. That's how Play and Trips work today.

**What gets built:**
1. **Tourneys:** when a player submits their round card, it's saved to their profile. The course, tee, rating and slope come from that round's setup, and the format is "Stroke play". Re-submitting never makes a second copy, and the round stays if the tourney is deleted.
2. **Leagues:** when a group's scorer submits the group card, every player in the group gets the round in their profile. The scorer is the attester, so they count automatically (owner's choice). Course, tee, rating and slope come from the league.
3. **Golf Trips:**
   - When the organizer confirms a round's pars from the course (Trip Settings), the tee's course rating and slope are saved too. They come from the same course data the pars come from.
   - Trip cards submitted after that count when they qualify. Rounds with pars typed by hand still don't count, because there's no rating.
   - Cards already submitted are re-checked once, with no duplicates.
4. **Backfill:** tourney cards and league groups already submitted are saved to profiles once.
5. **The letter:** each round card in Profile → Rounds gets a small round badge before the date: **P** (Play), **T** (Trip), **L** (League) and **C** (Tourney, for Competition; old-system tournament rounds get C too) (owner's choice). Past-trip and old Maroon rounds keep their wording with no letter.

**Data (`supabase/rounds_everywhere.sql`, to run in Supabase):**
- `player_rounds.source` also allows `'tourney'` and `'league'`. Their keys are `tourney:<id>:<round>:<player>` and `league:<id>:<player>`.
- New columns on `golf_trip_rounds`: `par_tee_rating` and `par_tee_slope`.
- `trip_submission_round` uses them.
- Tourney submit and league submit call the same `publish_player_round` that trips use.
- The file is tested against Postgres before the owner runs it, and is safe to run twice.

**Server:** the trip Round Pars confirm route sends the rating and slope with the pars. No other new routes.

**Out of scope:**
- 9-hole rounds counting (still "will count once 9-hole scoring is added").
- The WHS adjusted gross score (net double bogey cap). Today's rule uses the actual total; that's a separate decision.
- Imported past trips (no hole-by-hole own-ball rounds).

**Done =**
- A qualifying round from Play, a trip (course pars confirmed), a tourney or a league shows in Profile → Rounds with its letter and changes the handicap.
- A non-qualifying one shows with its reason.
- Nothing is saved twice.
- The full test suite, typecheck, lint and `build:app` pass.

**Progress (2026-11-13): built, uncommitted. To run in Supabase: `supabase/rounds_everywhere.sql`.**
- **Database:** tourney card submit and league group submit save each player's round to `player_rounds` (through `publish_player_round`, quietly, so a card always submits).
  - Trip rounds count once the organizer confirms course pars from one rated tee: new `par_tee_rating` and `par_tee_slope` columns, cleared when the course, tee or pars change.
  - Earlier tourney cards and league groups are saved once.
  - Tested against Postgres with the real files (`lib/platform/roundsEverywhereDatabase.test.ts`, 5 tests).
- **App:**
  - The round sources `tourney` and `league` were added.
  - Profile → Rounds shows the letter badge: P, T, L, and C (tourney and old-system tournament).
  - The trip Round Pars confirm sends the one tee's rating and slope (`coursePars`).
  - The profile preview's sample rounds show every letter.
- **Not changed:** 9-hole rounds, adjusted gross score, and imported past trips.
  - Trips whose pars were confirmed before this file need their pars confirmed again to save the rating.
  - Cards submitted before the rating was saved stay "not counted".
- **Owner change (2026-11-13): 9-hole rounds count in pairs.**
  - Qualifying 9s (own ball, all 9 holes, a rated tee) are combined oldest first: the 1st with the 2nd, the 3rd with the 4th, and so on. Each pair becomes one 18-hole differential = (both scores − both 9-hole ratings) × 113 ÷ their average slope, dated the second 9. A listed rating over 50 is halved.
  - The newest unpaired 9 shows "Waiting for 9"; paired 9s show "<differential> · 9+9".
  - One helper, `countingDifferentials` and `nineHolePairs` in `lib/platform/playerRounds.ts`, feeds every handicap: profile stats, round stats and the handicap summary.
  - This is the classic combine method. Today's WHS instead scores single 9s with an expected score; the owner chose combining.


## Edit profile — Instagram-style screen (owner request 2026-11-13) — APPROVED + BUILT 2026-11-13 (uncommitted; `supabase/profile_edit_v2.sql` RUN in production 2026-11-13, verified; simulator conditionals not added yet)

**What it is:** `/profile/edit` (and its dev copy `/dev/profile/edit`) gets the look of Instagram's Edit profile
(owner screenshot 2026-11-13): back arrow top-left, "Edit profile" title centered, a **Done** button top-right, then
the photo + avatar at the top, then flat rows with the label on the left and the value on the right, separated by thin lines.
Who uses it: any signed-in golfer editing their own profile. Mobile first.

**Top of the screen:** two circles side by side — your **photo** (or initials) and your **avatar** — with
"Edit picture or avatar" underneath. Tapping it opens a small sheet: Change photo / Remove photo (the same upload Settings
already uses, `/api/account/photo`). The avatar is automatic (see Avatar below).

**Rows (top to bottom):**
1. **Name** — type in the row (same rules as today, ≤ 60 characters).
2. **Username** — type in the row (same rules as today).
3. **Bio** — type in the row, up to 3 lines / 150 characters (same as today).
4. **Links** — shows how many links you have and a `>`. Tapping it opens a Links screen: add / edit / remove up to
   **5 links** (a title + a web address, `https://` only). Links show on your profile under the bio.
5. **Gender** — shows your choice and a `>`. Choices: Man / Woman / Prefer not to say. **Private: never shown to anyone else.**
6. **Profile visibility** — Public / Private switch. It's the **same setting** as Settings → Privacy
   (`profiles.rounds_visibility`), so changing it in either place changes both. Same explanation text.

**Not included (owner said no):** Pronouns, Banners, Reorder grid, AI creator, Public business info / Facebook.

**Owner changes 2026-11-13 (built):** no site header on this screen — "Edit profile" sits at the very top under the
camera (SiteChrome treats /profile/edit as its own shell); the whole page is solid maroon (maroon-900, light mode too);
**Done → Save**, dim until something changes, lit gold once you can press it (Name / Username / Bio / Gender).

**Saving:** Name / Username / Bio / Gender save together when you tap **Done**. The back arrow leaves without saving
(asks "Discard changes?" only if you changed something). Photo, Links and Profile visibility save right away when changed
(like Settings does today).

**Where data is stored (Supabase):**
- Name, username, bio, photo, visibility: already exist — no change.
- **Gender:** new column `profiles.gender` (`man` / `woman` / `prefer_not_to_say` / empty). Only the owner can read it.
- **Links:** new table `profile_links` (profile, title, url, order). Shown to others only when the profile is Public.
- New SQL file `supabase/profile_edit_v2.sql` — has to be run in production before this works there.

**Settings page:** unchanged (its Profile / Photo / Privacy boxes keep working alongside this screen).

**Done looks like:** the screen matches the screenshot's layout in our colours and font; each row saves and shows the
saved value after a reload; Links show on the profile; gender never appears to other people; the visibility switch
matches Settings; dev preview works with the sample profile; simulator conditionals for the states (saving, errors,
no photo, no links, 5 links max); type check + tests pass; checked in the browser at phone width.

**Avatar (owner answer 2026-11-13):** the avatar is **your initials in a circle** in the Golf tab's pull-down board style
(`components/platform/GolfDayBoard.module.css` `.avatar`: thin gold ring, faint gold fill, gold Spectral initials). It's made
automatically from your name — nothing to pick or upload. **The photo shows when you have one; the avatar shows when you don't.**
This is the avatar style going forward: it becomes one shared `ProfileAvatar` component (photo-or-initials) used on this screen
and the profile page now; other screens switch to it later, one at a time, when the owner asks.
So: **no `avatar_key` column** — "Edit picture or avatar" opens Change photo / Remove photo, and the avatar circle updates
by itself when you change your name.

## Profile socials — 4 social profiles under the bio (owner request 2026-11-13) — APPROVED + BUILT 2026-11-13 (uncommitted; `supabase/profile_socials.sql` RUN in production 2026-11-13, verified)

**Owner answers:** pick the app + type your username (no "log in with" connecting); socials **replace** the plain Links
from the Edit profile build; the profile shows only the socials you added (no reserved empty space).

**What it is:** up to **4 social profiles** per golfer. On the profile they show **under the bio in 2 columns × 2 rows**:
each box = the app's icon + your @username, tapping opens that profile in a new tab. 1 social = 1 box, 3 = two rows,
none = nothing (no gap). Someone else's **Private** profile never shows them (same rule as Links today).

**Apps you can pick (preloaded list):** Instagram, Facebook, YouTube, TikTok, LinkedIn, X (Twitter), Threads, Snapchat,
Strava, and **Website** (any https address, for anything else). Each app can be added once.

**Edit profile:** the **Links** row becomes **Socials** (shows "2 of 4" and `>`). Its screen lists your socials (icon,
@username, remove) and **+ Add social**, which opens the list of apps; tap one, type your username (or paste your
profile link — we pull the username out of it), tap Save. When you have 4, + Add social is greyed out. Saves right away,
like Links does today.

**How the link is made (you only type the username):** instagram.com/<name> · facebook.com/<name> · youtube.com/@<name> ·
tiktok.com/@<name> · linkedin.com/in/<name> · x.com/<name> · threads.net/@<name> · snapchat.com/add/<name> ·
strava.com/athletes/<number> · Website = the address you type. Usernames are checked for each app's allowed characters,
so the link always goes to that app's own site.

**Icons:** simple one-colour icons (gold on maroon) for each app, drawn in our style; no logos from other sites are loaded.

**Where data is stored:** the same `profile_links` table, plus a `platform` column (which app); at most 4 per profile, one
per app. New SQL file `supabase/profile_socials.sql` (run in production after `profile_edit_v2.sql`, which is already run).
Any plain link saved before this becomes a "Website" social (and only the first 4 are kept).

**Not included:** real account connecting / verifying it's your account; follower counts; showing socials anywhere
except the profile.

**Done looks like:** add / remove up to 4 socials in Edit profile (dev preview + live); they show 2×2 under the bio and open
the right page; Private profiles hide them from others; bad usernames are refused with a plain message; tests for the
link-building rules + the SQL; checked in the browser.

## Profile search bar + searched-profile views + conditionals (owner request 2026-11-13) — APPROVED + BUILT 2026-11-13 (uncommitted; no SQL; Private profiles show bio + socials — owner approved the spec as written)

**Already built (unchanged):** search finds golfers by name or @username, Public and Private profiles both (never Pending
or closed accounts); tapping one opens `/profile/<username>`; someone else's Private profile hides the tabs.

**Changes:**
1. **Search bar at the top.** Tapping the search icon on your profile slides a search bar down at the very top of the
   screen (no new page): a text box ("Search name or @username") + Cancel. As you type (2+ letters) the results list drops
   down under it: photo / avatar, name, @username, a small "Private" tag on Private profiles, and the friend button
   (Add friend / Requested / Accept / Friends) like today. Tap a result → their profile. Nothing typed yet → your waiting
   friend requests (Accept / Decline), which used to be on the separate Find Golfers page. Cancel closes it.
   `/profile/search` stays working (old links) but the profile no longer goes there.
2. **Someone else's profile (searched up):**
   - **Public:** the whole profile — top (photo, name, @username, Friends · Rounds · Handicap, bio, socials) and the bottom
     (Overview, Rounds, Stats). Same as today.
   - **Private:** **the whole top shows** — photo, name, @username, Friends · Rounds · Handicap, **bio and socials** (new:
     today bio and socials are hidden on Private profiles). **The bottom shows only "Private Profile"** — no Overview,
     Rounds or Stats tabs, no rounds, no stats. Golf trips are never shown to others either way.
   - Your own profile always shows everything (it's yours).
3. **Simulator conditionals (Profile group)**, all on the sample profile, no sign-in:
   - My profile · sample stats / not enough rounds / no rounds (already there)
   - **Search open · nothing typed (friend requests)** · **Search · results** · **Search · no results**
   - Someone else's **Public** profile · Someone else's **Private** profile (already there, now with the new top/bottom rules)
   The dev search searches a handful of sample golfers (Public and Private) so it works without a real account.

**Where data is:** no database changes for search. Showing bio + socials on Private profiles is a rule change in the
profile read model (`lib/profile/profileReadModel.ts`), not SQL.

**Done looks like:** search bar opens/closes at the top, finds Public and Private golfers, opens their profile; Private
profiles show the full top and only "Private Profile" below; the new conditionals switch each state in the simulator;
tests for the privacy rule; checked in the browser.

**Question for the owner:** confirm Private profiles should show the **bio and socials** to everyone (the top part), or
keep those hidden and show only photo, name, @username and the numbers.

## Instagram-style Search page + other people's profiles (owner request 2026-11-18) — APPROVED + BUILT 2026-11-19 (uncommitted; `supabase/profile_suggestions.sql` NOT run in production; FindGolfers.tsx no longer used)

**Goal:** looking people up and viewing their profile should feel like Instagram, in our maroon / cream / gold look.

### 1. Search page (`/profile/search`, dev copy `/dev/profile/search`)
Its own page (replaces the drop-down search bar from 2026-11-13). The profile's 🔍 icon goes here.
- **Top:** back arrow, then a rounded search box ("Search"), with Cancel while typing.
- **Before you type:**
  - **Friend requests** (if any) — Accept / Decline, as today.
  - **Recent** — the last golfers you opened from search, newest first, each with an × to remove, and "Clear all".
    Saved on this phone only (not in the database).
  - **Suggested for you** — a handful of golfers you're not friends with yet, each with avatar, name, @username and an
    **Add friend** button. Shuffled each time you open the page. (See question A for who counts.)
- **After you type 2+ letters:** the results list drops in, Instagram-style rows: avatar, **@username** in bold, name under
  it in grey, a 🔒 on Private profiles, and the friend button on the right. Public and Private both show.
- **No results:** "No results for "…"".

### 2. Someone else's profile — Instagram layout (`/profile/<username>`, dev `/dev/profile?view=public|private`)
- **Top bar:** back arrow (left), their **@username** centred, nothing on the right.
- **Header:** avatar (photo, else initials avatar) on the left; **Rounds · Friends · Handicap** to its right; then their
  **name** (bold), **bio**, and **socials** (2 × 2) underneath — like Instagram's name/bio block.
- **Buttons row (full width):** **Add friend** (gold; becomes Requested / Accept / Friends ✓) and **Compare** (opens the
  stats comparison with you, Public profiles only).
- **Public:** then the tabs **Overview · Rounds · Stats** and their content, as today.
- **Private:** the same top bar, header and buttons; then a line and a centred 🔒 **Private Profile** — nothing else
  (no tabs, rounds or stats). (See question B.)
- Your **own** profile keeps its current look (edit, search, settings).

### 3. Simulator conditionals (Profile group, no sign-in)
- Search · **before typing** (requests, recents, suggestions)
- Search · **2 letters typed** → results (Public + Private mixed)
- Search · **no results**
- **Public profile** (Instagram layout) · **Private profile** (Instagram layout)
The dev sample grows to ~10 sample golfers (mix of Public and Private, some with photos-less avatars) so suggestions and
results look real.

### Data
- Recents: this device only (browser storage).
- Suggestions (live): **needs one small read-only SQL function** (`suggest_golfers`) that picks random active profiles
  you aren't friends with — never Pending or closed accounts. Dev uses the sample golfers.
- Nothing else changes in the database.

### Done looks like
Search page before / typing / no results all work in dev without signing in; tapping a golfer opens their profile with
the back arrow; Public and Private profiles match the layout above; conditionals switch each state; tests; browser-checked.

### Owner answers (2026-11-19)
- **Suggestions:** people you may know first (friends of your friends, then golf-trip mates), topped up with random golfers.
- **Private profile:** the top shows **without the Friends count** (Rounds · Handicap only). The bottom shows the three
  tabs **Overview · Rounds · Stats greyed out and not tappable**, and under them 🔒 **Private Profile**. No rule change:
  friends still can't open a Private profile.

## Simulator: swipe through every screen (owner request 2026-11-19) — SPEC, awaiting approval

**What it is:** in the dev simulator (`/dev`), step through screens one after another instead of clicking each page and
condition. A "screen" = one page in one of its states (each page's Conditionals count as separate screens; a page with
no conditionals is one screen).

**How you move:**
- **‹ and › buttons** under the phone, with a counter, e.g. "4 / 11 · Search (sample) · 2 letters typed".
- **← / → arrow keys** on the keyboard.
- **Swipe left / right** on the strip under the phone (the phone itself stays tappable, so you can still use the screen).
- A switch **This group / All groups**: step through just the group you're in (e.g. Profile), or every page in the app.
  At the end it wraps around to the start.

**Not changed:** clicking pages / conditions still works the same; nothing outside `/dev` changes. Dev only, no database.

**Done looks like:** ‹ › / arrow keys / swipe go through every screen of the Profile group in order and all groups when
switched; the counter and the highlighted page/condition match the phone; tested in the browser.

## Settings redo (owner request 2026-11-19) — APPROVED + BUILT 2026-11-19 (uncommitted; `supabase/profile_preferences.sql` NOT run in production)

**Rule (owner, 2026-11-19):** the **pencil = Edit profile only** (photo, name, username, bio, socials, gender, Private
profile — unchanged). **Settings (the gear)** = your account and how the app behaves. Nothing appears in both.

### Settings (gear) — new contents, top to bottom
0. **Account** — **Email** (shown, not editable) · **Password** › (Change password, as today) · **Devices** › (where you're
   signed in, as today).
1. **Notifications** — a switch for each: Friend requests · Trip invites · Draft starting · Your turn to pick · Scores
   posted · Chat messages; each with **Push** and **Email**. Saved to your account.
   *Honest note:* today only friend-request **emails** are actually sent; the rest are saved now and used as each alert is
   built (phone push comes with the App Store app).
2. **Golf preferences** — **Distance:** Yards / Meters · **Usual tees:** e.g. Blue / White / Gold (new rounds start on
   these when the course has them) · **Score entry:** Simple (strokes only) / Full (strokes, putts, fairways, greens).
   Saved to your account; each scoring / GPS screen reads them as it's updated.
3. **Appearance** — Dark / Light (as today).
4. **Organizer** — shown to **everyone** (owner answer A): what your settings look like when you organize. Items:
   **Organizer offers** (tournament hand-offs waiting for you, else "No offers right now") · **Content team** (works for
   content admins; for everyone else it shows greyed with "For content admins"). A line at the top: "When you organize a
   tournament or trip, your organizer tools live here."
5. **Help & legal** — **Contact us** (the existing /contact page) · **Terms of Service** · **Privacy Policy** (both
   **"Coming soon"** for now — owner answer B; writing them is on the to-do list, readiness checklist #49) · **App version**.
6. **Sign out**, then **Delete account** (red, at the very bottom).

**Removed from Settings:** Profile photo, Name / Username / Bio, Privacy (all already in Edit profile).

### Data
New SQL `supabase/profile_preferences.sql`: one row per profile — notification switches + distance + usual tees + score
entry; only the owner's server code reads / writes it. Friend-request emails start respecting the Email switch.

### Dev
`/dev/profile/settings` and `/dev/profile/edit` show the new layouts on the sample profile; simulator conditionals for
Settings (default, notifications all off, organizer with an offer / without).

### Done looks like
Each Settings switch / choice saves and is still set after a reload (dev + live); Account rows work from Settings;
nothing appears in both places; tests (incl. SQL); browser-checked.


## One avatar everywhere (owner rule 2026-11-19) — APPROVED + BUILT 2026-11-19 (uncommitted; tsc + lint clean; not yet checked on screen)

**What it is:** A person's avatar is their identity, the same on every page, like their name. By default it's their two
initials in gold inside a thin gold ring. It looks exactly like the circle next to a name on the Golf tab's pulled-down top
board (`GolfDayBoard.module.css .avatar`). When the person uploads a photo, the photo takes the circle's place.

**Who sees it:** everyone, on every page.

**Rules**
- One shared component: `components/profile/ProfileAvatar.tsx` (already exists, already this look). Every person-circle uses it.
- Default = initials (from their name), gold Spectral letters, 1px gold ring, faint gold fill. Their photo wins once they add one.
- An avatar is always ONE person. Circles that aren't one person are not avatars and are left as they are: the team-match
  circle with two players' letters, the group-chat people icon, "+3 more" dots, the Admin crest.
- Each spot keeps its current size and position; only what's drawn in the circle changes (no layout shift).
- No team-color rings on avatars (the old `ui/Avatar` maroon/white team ring goes away).

**Places that switch** (today's look → gold-ring avatar, photo if they have one)
1. Golf Trip Home → Players roster (Maroon logo mark today)
2. Team Draft room + Match Selection room rows (Maroon logo mark today)
3. Player tourney profile pop-ups (draft, match, profile round sheet)
4. Top Matchup box sides, singles matches only
5. Trip chat (thread list + open chat header, one-person chats)
6. My Travel invite list
7. Venue + itinerary "who's going" dots (each person; "+N" stays as-is)
8. Itinerary/event host dot (empty circle today → host's avatar)
9. Friends list, Find golfers, Settings photo row
10. Old /play pages (PlayTabs roster; team-color ring dropped)
11. Public tournament site player cards
12. Account badge (top corner) + leaderboard rows (`ui/Avatar` → shared avatar)
13. Website player dashboard

**Data:** no database changes. Photo comes from what each screen already has (`avatarUrl` / `photoUrl`); where a screen has
no photo today it shows initials.

**Third-party services:** none.

**Done looks like:** every one-person circle on the pages above shows the gold-ring initials (or the photo), sizes unchanged;
`npx tsc` and lint pass; checked on the dev simulator's Golf Trip, Profile, Search, Settings and /play screens.

**Build notes (2026-11-19):** switched 1–7, 9 (Friends), 10, 12, 13 and the Golf board itself to `ProfileAvatar` (now fills its
slot when no `size` is given; initials scale with the circle). Not switched, on purpose:
- 8 Event "host" dots: the hosts are labels (Flights, Lodging, Weather), not people, so not avatars.
- 9 Find golfers + Settings photo row: no page uses them any more.
- 11 Public tournament site: OPEN QUESTION for owner — it is a light, per-tournament-branded page; gold initials on its
  near-white background would be very hard to read.

## Simulator: phone keyboard (owner request 2026-11-19) — APPROVED + BUILT 2026-11-20 (uncommitted; components/dev/SimulatorKeyboard.tsx)

**What it is:** in the dev simulator (`/dev`), whenever you tap anywhere you type (search boxes, Edit profile fields,
sign-up / log-in, chat, socials, trip forms…), an on-screen keyboard slides up from the bottom of the phone, so you can
see how each screen looks with the keyboard open — on **iPhone** and **Android** separately.

**How it looks:**
- **iPhone presets (17 / 17 Pro / 17 Pro Max):** the iOS keyboard — light grey, rounded white keys, word suggestions bar on
  top, 🌐 and 🎤 row at the bottom, the blue/grey return key named to match the field (return / search / go / done / next).
- **Google Pixel presets:** the Android (Gboard) keyboard — darker keys, suggestions strip, comma/period keys, round
  return key with an icon.
- **The keyboard type follows the field:** email → @ and . keys; numbers (scores, player amount) → number pad; phone → phone
  pad; search → "search" return key; passwords → no suggestions bar.
- Real phone heights (about 336 pt on iPhone incl. suggestions, about 300 dp on Pixel). **The screen gets shorter** like
  on a real phone, so anything the keyboard would cover shows as covered — the point is to catch fields and buttons hidden
  behind it.

**How it works:**
- Tap a field → keyboard slides up; tap outside / tap the field's done key → it slides down. Typing still works with your
  computer keyboard, and the on-screen keys can be tapped to type too (letters, shift, numbers, space, delete, return).
- A switch in the simulator's side panel: **Keyboard: Show / Hide** (on by default) so screenshots can be taken without it.

**Not changed:** the real app and website are untouched; this is only the `/dev` simulator. No database.

**Done looks like:** tapping a field on Search, Edit profile, Compare and a sign-in screen brings up the right keyboard for
iPhone and for Pixel; the screen shortens; email / number fields get their own layouts; tapping keys types; the switch hides
it; tested in the browser.

## Notifications cleanup — one catalog, every type on every screen (owner request 2026-11-19, approved; steps 1–2 BUILT 2026-11-20; step 3 UI pass BUILT 2026-11-21, uncommitted)

**Why.** Notifications live in 5 places that don't agree: the 12 kinds in `lib/notifications/types.ts`, the 6 Settings
switches in `lib/profile/preferences.ts` (only 1–2 match a kind; friend requests, draft, your pick and chat have no kind),
the old trip "Round alerts" panel (web push, Big moments / Every score), the Highlights sheet (75 rules, 7 categories,
264 wordings) and the `/dev` previews (41 screens, but only 5 sample alerts). Goal: one master list, every type previewed
on every surface with its wording versions, so it's ready to drop into the app.

**Owner choices (2026-11-19).** Scope = catalog + previews (dev only, nothing sent, no SQL). "Versions" = **both** how a
type looks on each screen **and** its wording variations. Settings-only alerts **become real types** (wording marked
not approved).

**Who uses it.** The owner (to see and approve every alert) and later the app (the catalog feeds push, bell and banner).

**Tech.** Same stack: Next.js + TypeScript, pure functions with tests. No database, no new services, no new packages.

**1. One master list — `lib/notifications/catalog.ts`.** Every type has: id, name, Settings switch it belongs to, icon,
who gets it, what triggers it, where tapping goes, which surfaces it uses (phone / bell / in-app banner), and its wording
(V1, V2, V3 — title + body with `{player}`-style blanks), plus an **approved** flag. Golf highlights and travel keep
their wording in the Highlights sheet; the catalog points at those categories instead of copying them.

| Settings switch | Types in it |
|---|---|
| Friend requests | friendRequest *(new)* |
| Trip invites & requests | invited, joinRequest, requestAccepted, requestDeclined, linkRequest |
| Draft starting | draftStarting *(new)* |
| Your turn to pick | yourPick *(new)* |
| Round updates (was "Scores posted", same saved id) | teeTime, opponentSubmitted, cardMismatch, roundFinal |
| Big moments *(new switch)* | highlight — the 6 golf categories from the Highlights sheet |
| Travel reminders *(new switch)* | travel — flights, rides, golf schedule, lodging, activities (sheet's travel tab) |
| Chat messages | chat *(new)* |
| — always on (can't turn off) | announcement (organizer messages) |

`NOTIFICATION_KINDS` and the Settings list are both built from this catalog, so they can't drift apart again. Saved
preferences keep working (same ids; new switches start on).

**2. Previews — `/dev` → Notifications.**
- New page **All types**: the catalog as a list (name, switch, icon, trigger, wordings, Approved / Not approved). Tap a
  type → it shows on every surface below.
- Phone and In-app pages get two new simulator choices: **Type** (any catalog type) and **Wording** (V1 / V2 / V3).
  Every existing screen (iPhone lock, stacked, banner, signed out, Android, bell unread/read, top banner) then draws that
  type. Live Activity pages are unchanged (they're one round-only type).
- Each type gets realistic sample data (names, course, times) so blanks fill in.

**3. UI pass.** I go through every preview screen at iPhone and Pixel width, write down what looks off (spacing, cut-off
text, icon, contrast on the light/dark wallpapers, fixed sizes), show you the list, and fix only what you OK.

**Not in this round.** Sending anything (APNs / FCM need the Mac + keys), the `app_notifications` table or a real bell
in the app, changing the Live Activity, the old trip "Round alerts" panel (left working as is), emails, and approving
any new wording (all new lines are marked Not approved until you OK them).

**Open question.** Organizer announcements "always on" — OK, or should they get their own switch?

**Done means.** One catalog drives the kinds list and Settings; every type previews on every phone/in-app screen with
V1/V2/V3; tests check every type has a switch, an icon, a safe tap link, 3 wordings within the push length limits, and
every switch has at least one type; TypeScript, lint and the full test suite pass; checked in the browser at phone width.
Nothing sent, no SQL. Steps 1–2 = one commit, step 3 = a second commit after you OK the fix list.

**Built 2026-11-20 (steps 1–2, uncommitted).** `lib/notifications/catalog.ts` (+ `catalog.test.ts`): 16 types, 8 switches,
organizer messages always on (owner didn't pick; plan default). `types.ts` and `lib/profile/preferences.ts` now read it;
Settings gains Big moments + Travel reminders, "Scores posted" shows as Round updates (same saved id).
`supabase/profile_preferences.sql` (still NOT run in production) accepts the two new switch ids. Previews: new
`/dev/notifications/types` (`components/notifications/NotificationCatalog.tsx`), Type + Wording choices on Phone, In-app and
All types (`lib/dev/sampleNotificationTypes.ts` reads the Highlights snapshot; kept out of `lib/dev/simulator.ts`). Chat
uses the message itself as the body (its 3 versions only change the title line).

**Step 3 UI pass, built 2026-11-21 (owner OK'd all 10 fixes).** (1) Bell preview = the real slide-up sheet, 85% tall. (2) In-app
previews use Spectral (Barlow only for tiny caps). (3) In-app top banner is one fixed size (title 1 line, message 2 lines,
then …). (4) Bell badge no longer peeks out behind the banner. (5) New catalog flag `personal` (friend request): no trip
name, just "The Maroon". (6) `liveTeamText` brightens dark team colors until contrast 7 on the Live Activity card (real
code, not just preview). (7) Individual-only Live Activity header = trip name, not "The Maroon". (8) Lock screen buttons
show on the darker wallpaper. (9) One preview clock everywhere: `previewClock()` = Fri Oct 16, 2:11 (widget samples moved to
that date). (10) iPhone home screens get a status bar (hidden while a Live Activity pill is showing).


## Golf Trip create: skip the setup screen, Learn first time only, sign-up-style question pages, Settings → Tutorials (owner request 2026-11-20) — APPROVED + BUILT 2026-11-20 (uncommitted; GetStartedButton.tsx removed, TripWizardArt.tsx now unused)

**1. Create goes straight in (no setup screen, no animation).** Tapping **Create a Golf Trip** no longer shows the "Golf Trip setup / Welcome to Golf Trips" screen.
- **First time** (this account on this device): opens **Learn about Golf Trips** (`/golf-trips/new/learn`). Tapping **Skip for now** or finishing the tour marks it seen, and it never shows again from Create.
- **Every time after that:** opens the first question ("What's the trip?", `/golf-trips/new`) directly.
- How: the Create buttons (Golf Trips page, empty-list row, Create menu) and the old `/tournaments/create/golf-trip` address all go through the same first-time check (the one Get Started uses today). Back from the first question → Golf Trips page.

**2. Question pages laid out like Sign up.** Every trip question page (What's the trip?, dates, players, golf, courses, teams, format, lodging, transportation, flights, review) drops the cream animation band at the top. Like the sign-up screens: maroon page, progress line, title, the fields, then **Next** right under the fields and **Back** under that — all at the top of the page, nothing pinned to the bottom, so the phone keyboard has room to pop up underneath without covering anything. Steps with long content (e.g. review list) still scroll.

**2b. Follow-up (owner 2026-11-20, BUILT):** the page starts ~40px lower (clears the iPhone Dynamic Island), and **Back** (smaller, outlined, left) and **Next** (right) sit side by side in one row right under the last choice; Skip for now sits under that row. Same on Review (Back + Create Golf Trip).

**3. Settings → Tutorials.** New **Tutorials** section in Settings (website + app) with a **Golf Trips** row → the guided Golf Trips tour; when it ends (or Skip) it returns to Settings. Built so more tutorials can be added as rows later. Signed-out visitors see it too.

**Not changing:** the Learn page and tour content, the questions themselves and what they save, Join a Trip, other tournament types. No database changes.

**Done =** first Create → Learn; Skip → first question; second Create → first question directly; question pages have everything at the top with Next under the fields and no animation; Settings → Tutorials → Golf Trips plays the tour and returns to Settings; typecheck + lint + tests pass; checked in the browser at phone size.

## Friends page: Search · Friends · Suggested tabs + seeing someone's friends (owner request 2026-11-20) — APPROVED + BUILT 2026-11-20 (uncommitted; dev-checked on sample golfers; FriendsList.tsx now unused). Also: on the local dev site the bottom menu's Profile opens /dev/profile (sample golfer)

**What it does:** one place for people. The Search page gets 3 tabs under the search bar; tapping a Friends count opens a friends list.

**1. Search page tabs** (`/profile/search`, website + app + dev preview). Under the search bar: **Search · Friends · Suggested** (one row of tabs, the picked one highlighted).
- **Search** (default, what's there today): friend requests, Recent, then results once you type 2+ letters (searches everyone).
- **Friends**: your friends (golf trip mates + accepted requests), avatar, @username, name, "Golf trip" note. Typing in the bar filters your friends. Empty: "No friends yet" + a nudge to the Suggested tab.
- **Suggested**: the "Suggested for you" list (mutual friends first) with Add buttons. Typing in the bar switches to the Search tab.
- Tab is in the address (`?tab=friends` / `?tab=suggested`) so links and Back land on the right one.

**2. Your own Friends count** (on your profile) → the Search page with the **Friends** tab picked (`/profile/search?tab=friends`). The old `/profile/friends` page forwards there.

**3. Someone else's Friends count** → their friends list, `/profile/<username>/friends`: Back + @username at the top, a search bar that filters their list, then the list (tap someone → their profile, Add button on people you're not friends with yet).
- **Public profile:** the count is tappable and the list shows.
- **Private profile:** no count (as today), nothing to tap; opening the address directly shows "Private Profile" and no list.
- Signed-out visitors: same rules as viewing the profile itself.

**Data:** no database changes. Friends lists come from the existing friends logic (trip mates + accepted requests, `lib/profile/friendsServer.ts`); someone else's list is only read on the server after checking their profile is Public.

**Dev simulator:** Search page conditionals for the Friends and Suggested tabs; Public profile → Friends list (sample golfers); Private profile → no list.

**Not changing:** friend requests, Add friend / Compare buttons, profile layout, Recent, the search itself.

**Done =** the 3 tabs work and filter; own Friends count opens the Friends tab; a Public profile's Friends count opens their list; a Private profile shows no list even by address; typecheck + lint + tests pass; checked on screen at phone size.

## Sign up: "email already has an account" + password AFTER the code (owner request 2026-11-20) — APPROVED + BUILT 2026-11-21 (uncommitted; not deployed; local-stack regressions updated but NOT run: Docker was off)

**Why:** in TestFlight the owner signed up with an email that already had an account. The app said "check your email", but no email is ever sent for an existing account, so they waited for a code that never came.

**New sign-up order (app and website, same screens):**
1. **Sign up:** type your email → Continue.
   - **The email already has a verified account:** stay on this screen and show "There's already an account with this email." plus a **Log in** button that goes to Log in with the email filled in. No password screen, no email sent.
   - **The email was started before but never verified:** treated like new. A fresh code is sent and you go to step 2.
   - **New email:** the account is made and the code is sent → step 2.
   - Not on the tester list or sign-ups closed: the same message as today, on this screen.
2. **Email Verification:** type the 6-digit code (same screen as today).
3. **Create a password:** moved here, after the code. Same screen, rules (8+ characters) and look as today.
4. Then Name → Birthday → Photo → Settings → Finish, as today. The progress bar follows the new order.

**How it works (plain):**
- Supabase needs a password to make an email account, so on step 1 the server makes the account with a long random password that nobody ever sees or uses. Step 3 replaces it with the person's real one.
- The "already has an account" check uses Supabase's own sign-up reply, which marks an email that is already verified. No database changes and no SQL to run.
- The server remembers "password not set yet" on the login itself (`app_metadata`, which only the server can write). This covers people who verify and then close the app before step 3:
  - Opening the app again (still signed in) sends them back to **Create a password** before anything else.
  - If they got signed out, they can't log in (they never chose a password). **Forgot password** sends a code, lets them set one and clears the flag.
- **New `POST /api/auth/create-password`:** only works for a signed-in account that still has the "password not set yet" flag. It saves the password, clears the flag and keeps you signed in, so onboarding carries on. Works with the website login and the app login.
- The email templates, the code email and Supabase settings stay the same. Nothing to change in the Supabase dashboard.

**Trade-off (owner's call, accepted by asking for this):** anyone can type an email on Sign up and learn whether it has an account. Most apps work this way. Supabase's sign-up limits per device (IP address) still apply.

**Dev simulator:** the Sign up page gets a conditional for the "There's already an account with this email" state, and the progress bar shows the new order on every step.

**Small messages are white (owner request 2026-11-20, approved):** the small helper and error lines on the sign-up, log-in, code, password and onboarding screens (e.g. "At least 8 characters.", "Passwords don't match.", "That code is wrong…") turn white (#fbf8f1) instead of red. Same size and position, so nothing moves.

**Not changing:** Log in, Forgot password, Google/Apple, the tester list, the code screen's design, Name/Birthday and the later steps.

**Done =**
- An already-verified email shows the message and the Log in button on Sign up, and no email is sent.
- A new email gets a code, then the password screen, then Name.
- Closing the app after the code and opening it again lands on Create a password.
- Typecheck, lint and tests pass.
- Checked on screen in the website at phone size and in the app build (`npm run build:app`).
- Live in TestFlight only after a commit, push, deploy + Promote, and a new TestFlight build.

## Mock people: 5 pretend accounts for the main tabs (owner request 2026-11-21) — APPROVED + BUILT 2026-11-21 (uncommitted; tests + lint pass; checked on screen in the simulator)

**Why:** the owner wants to see how Play, Golf Trips, Tourneys, Leagues and Profile look for real kinds of people (busy, organizer, casual, just invited, brand new) without signing in or touching real data. Picked option 1 (preview pages in the simulator), not pretend sign-in on real pages or fake rows in Supabase.

**The 5 people** (one file, `lib/dev/mockPeople.ts`; friends are the existing sample golfers in `lib/dev/sampleProfile.ts` so their profiles open):
| Person | Their app |
|---|---|
| Cade Barone (heavy user) | 2 upcoming trips + 4 past trips, 2 tourneys playing + 3 past, 3 leagues, lots of friends |
| Jake Parker (organizer) | Organizes 1 upcoming trip + 1 past, runs 1 code tourney, 1 league, some friends |
| Mike Chen (casual) | 1 past trip, in 1 tourney, no leagues, a few friends |
| Alex Rivera (just invited) | Member of 1 upcoming trip (someone else's), nothing else, 1 friend |
| Sam Taylor (brand new) | Everything empty, no friends |

Trip names, destinations, dates, player counts and league names are realistic and fixed (same every time), with a few long names to catch wrapping.

**What you see:** a new simulator group **"Mock people"** with 5 pages: Play, Golf Trips, Tourneys, Leagues, Profile. Each page has 5 conditionals, "Signed in as Cade / Jake / Mike / Alex / Sam" (default Cade). Pick one and every tab shows that person's world.

**How it works (plain):**
- New dev-only pages under `/dev/people/…` (404 outside local dev). Each shows the **real** screen component with the chosen person's data handed in: `GolfTripsView` (trips list), `JoinTournamentPage` (tourneys), `LeaguesHome` (leagues), `PlatformHome` (Play), the existing profile preview (Profile).
- Small additions to two real components so they can be handed data instead of loading it: `LeaguesHome` gets an optional `leagues` list (skips its fetch when given), and `PlatformHome` gets an optional profile (skips its profile fetch when given). With nothing handed in, both behave exactly as today.
- Nothing is saved. No database, no SQL, no sign-in.

**Not doing:** tapping *into* a trip, tourney or league from these previews won't open a pretend version of it (links go to the normal pages). Not changing the real pages' look or the existing "Signed in as" accounts used inside Golf Trip previews.

**Builder's calls:** exact trip/league names and dates; which profile preview (full / a few / none) each person's Profile uses; Play's round invites stay hidden in the previews. Each person's Profile lists their own trips and past tourneys (same as their tabs); rounds/handicap are still the sample rounds.

**Done =**
- All 5 pages show in the simulator under "Mock people", and switching person changes every tab.
- Sam (brand new) shows the empty states correctly; Cade shows full lists.
- Real `/golf-trips`, `/tournaments/join`, `/leagues`, `/` and `/profile` still work as before.
- Typecheck and lint pass; each page checked on screen at phone size.

## Home screen widget: "What's next" for iPhone + Android (owner request 2026-11-21) — APPROVED; step 1 BUILT 2026-11-21

**Why:** the owner wants people to glance at their home screen and see the one golf thing they're doing now, or the next one coming up, without opening the app. It's part of the notifications work, and the list of native pieces is here: https://claude.ai/artifact/3zFuCwWE5A5c9TvS14Gj72

**What it shows (owner decisions 2026-11-21):**
- The **active** thing, or else the **next** thing, from anything the person does in the app: a Golf Trip, a round on their own, a league round or a tournament round.
- Tee times, course, score to par, holes played, match status. **View only:** no entering scores on the widget.
- **Tapping it opens the right screen** in the app: the live scorecard, that round, that trip, or the start screen when there's nothing.

**Which thing wins (builder's call, owner can correct):** a live round beats everything. Otherwise the soonest upcoming round or tee time wins. This uses the same live / now / next / upcoming order Trip Home's Upcoming already uses.

**Sizes:**
| Size | Shape | Nothing coming up | Coming up | Live round |
|---|---|---|---|---|
| Small | small square | "No rounds yet · Tap to start one" | course, day + tee time, "in 2 days" | score to par, thru, match status |
| Medium | rectangle | same, plus a Start a round line | the next 2 things on the schedule | small view + your group's scores |
| Large | big square | same as medium | the next 4–5 things on the schedule | your group's scores + the last few holes |
| Lock screen | circle, small rectangle, one line of text by the clock | blank / logo | tee time | score + thru |
On Android, people can resize the widget, so it picks the closest of the same three layouts.

**How it works (plain):**
- **One "widget snapshot"** built in our normal code (`lib/notifications/`, TypeScript, tested): what to show, the text for each size, and the link to open. Both phones get the same snapshot, so they always say the same thing. The words match the Live Activity text in `format.ts`.
- **The app saves the snapshot** for the widget whenever it opens, a round starts, or you enter a score (through the bridge plugin, into storage that the app and widget share). The widget lists the upcoming times ahead, so "in 2 days" → "Tomorrow" → "8:40 AM" changes by itself.
- **Live rounds:** the Live Activity / Live Update keeps updating from the server. The widget updates when the app saves a new snapshot.
- **iPhone:** a WidgetKit widget extension in SwiftUI (`ios/App`, new Widget Extension target + App Group). **Android:** a Jetpack Glance widget in Kotlin (`android/app`). One small bridge plugin on each phone with the same commands: save snapshot, refresh widget.

**Later step, not in this one:** the widget asking our server for fresh data by itself while the app is closed (so other players' scores show without opening the app). This needs the app's login to be shared with the widget. Do it after this works.

**Not doing:** entering scores on the widget, an iPad extra-large size, more than one widget style to pick from, and a dark/light choice (the widget follows the phone).

**Step 1 built 2026-11-21:** `lib/notifications/widget.ts` (+13 tests), `lib/dev/sampleWidget.ts`, `/dev` → Notifications → Home screen widget (Size × State × Phone). Checked on screen. Steps 2–4 (Xcode, Android, lock screen for real) not started.

**Order:** (1) widget snapshot in TypeScript + tests + a `/dev` preview of every size × state (simulator conditionals). (2) iPhone bridge + widget in Xcode. (3) Android bridge + widget. (4) Lock screen sizes. Each step is approved separately.

**Needs from the owner:** in Xcode, add the Widget Extension target and App Groups (walkthrough when we get there). Android Studio installed for step 3.

**Done =**
- `/dev` shows Small / Medium / Large / Lock screen for Nothing / Coming up / Live, with realistic data.
- On a real iPhone (TestFlight) and an Android phone: the widget shows the right thing for a trip round, a solo round and nothing at all, and tapping it opens the right screen.
- Typecheck, lint and tests pass. The app still builds for TestFlight.

## Sign-up Simulator: run the whole real sign-up with fake everything (owner request 2026-11-21) — APPROVED + BUILT 2026-11-21 (uncommitted; dev simulator only — owner approved without picking, so the recommended option; /dev/signup-sim)

**What it does:** a practice run of the real sign-up that you can repeat as often as you like. It uses the real screens, in the real order, with the real checks (8+ character password, valid email, username rules, 13+ birthday). Every answer from the "server" is fake, and nothing is saved anywhere: no account, no email, no database row. The last step ends on an **End of simulation** screen instead of opening the app.

**Who uses it:** the owner and testers, to try the flow and check changes without making real accounts.

**How it works (plain):**
- **Start:** a **Start sign-up simulation** button. It runs the same screens as the app: Sign up → Email Verification → Create a password → Email confirmed → Name + username → Birthday → Photo → Settings → **End of simulation**.
- **Fake email:** any made-up address works. A **Random email** button fills one in (e.g. `sim-4821@example.test`).
- **Fake code:** no email is sent. The code screen shows a small "Simulation code: 123456" note. A wrong code shows the real "That code is wrong…" message.
- **Practice cases (pick from a short list before starting):**
  - New person (normal path).
  - Email already has an account → the "There's already an account with this email" message, and Log in.
  - Under 13 → the real "can't finish" account screen.
  - Wrong code first → the error message, then the right code.
- **End of simulation:** a summary of what was "entered" (email, name, username, public/private), plus **Run again** and **Exit**. Nothing is kept after you leave.
- **Underneath:** while the simulation runs, the screens' requests to the server are answered by a fake that lives only on that screen. The screens themselves don't change, so the simulator always matches the real thing.

**Where it lives:**
- The **dev simulator** on the website (Authentication group): **Sign-up simulation** with the practice cases as Conditionals.
- **Open question for the owner:** should it also be in the **TestFlight app** (for example a hidden button in Settings → Tutorials, or long-press on the Welcome logo), so testers can run it on a real phone? Leaving it out of the app keeps the real app clean.

**Not changing:** the real sign-up screens, the real server, the database or any setting. No SQL.

**What it doesn't test:** the real server and email sending. Those stay covered by the local test scripts (`scripts/auth-local`, which need Docker Desktop on).

**Done =** you can run all four practice cases start to finish as many times as you want; End of simulation shows the summary; nothing appears in Supabase or in any inbox; typecheck, lint and tests pass; checked on screen at phone size.

## Widget handoff pack: settle the widget here so SwiftUI just copies it (owner request 2026-11-21) — APPROVED + BUILT 2026-11-21 (uncommitted; tests pass; checked on screen)

**Why:** the real widget has to be written in SwiftUI (iPhone) and Kotlin (Android), and Swift can't run on Windows. If every size, color, font, spacing and example is decided and checked here first, the Xcode step is copying, not designing. Owner said "yes, plan it" without picking an option, so this uses the recommended one: pieces 1–3 now, Swift files later on the Mac.

**Who uses it:** the owner (approves the look in `/dev`) and whoever writes the Swift/Kotlin later (reads the handoff files).

**Tech:** TypeScript only, inside the existing Next.js app. No database, no SQL, no new services, nothing sent to phones.

**What gets built:**
1. **One design sheet in code:** `lib/notifications/widgetDesign.ts`. Every number the widget uses: colors (maroon background top/bottom, cream text, gold label, live-dot red, under/over-par colors), fonts (Spectral for title and score, Barlow caps for the top label, with their sizes and weights), padding, gaps, corner radius, and the box size for each size on two iPhone sizes: regular Pro (158×158 / 338×158 / 338×354) and Pro Max (170×170 / 364×170 / 364×382), plus the lock screen circle and rectangle. The `/dev` preview stops using its own hard-coded numbers and reads from this sheet, so the preview and the handoff can't drift apart.
2. **Real sizes in the preview:** a new simulator switch **iPhone size: Pro / Pro Max** on the Home screen widget page. Android keeps the closest of the same three layouts.
3. **Handoff files for Xcode:** a small script (`npm run widget:handoff`) writes plain data files into `docs/native/widget-handoff/`:
   - `design.json`: the design sheet above
   - `samples/nothing.json`, `next.json`, `live.json`, `long.json`: the exact widget snapshots the preview shows (from `widgetTimeline` + `sampleWidgetItems`), which Xcode's own preview can load
   - `README.md`: one page saying what each field means, which field goes on which line for each size, and what tapping opens
   A test fails if those files are out of date with the code (run the script to fix).

**Not doing now:** the Swift and Kotlin files themselves (wait for the Mac so they can be tested), changing what the widget says or which round it picks (already approved), Android-specific sizes (Android resizes freely), and any dark/light versions.

**Things to know:**
- Using Spectral and Barlow on the real widget means adding those font files to the Xcode widget target later. The README says so.
- The iPhone 17 Pro's exact widget sizes get checked in Xcode. The two sizes above are Apple's published sizes for the regular and Max phones.
- `docs/native/` is a new folder inside `docs/`, not a new top-level folder.

**Pages / flows:** dev only, at `/dev` → Notifications → Home screen widget. Nothing public changes.

**Done =**
- The widget preview reads every number from `widgetDesign.ts` and looks the same as today on the Pro size.
- The Pro / Pro Max switch changes the box sizes, and nothing inside overflows in any of the 4 states.
- `npm run widget:handoff` writes `design.json`, the 4 sample files and the README, and the "up to date" test passes.
- Typecheck, lint and tests pass, and it's checked on screen.

---

## Feature: The Maroon Live: a Masters-style live site for every trip, tournament and league (owner request 2026-11-21) — APPROVED 2026-11-21 (existing trips start Link only: owner approved without answering, so the recommended option). Step 1 BUILT + committed (350d3c4b); Step 2 BUILT 2026-11-21, uncommitted (real /tap-in directory via /api/live + `supabase/maroon_live_directory.sql`, usernames kept for watchers so the trip profile name opens /profile/<username>, one top bar on every live page); Step 3 BUILT 2026-11-21, uncommitted (leagues: watch code, Who can watch in League Settings, share link under the Leaderboard, read-only league live page with Leaderboard / Skins / Pairs, Public leagues in the directory — `supabase/maroon_live_leagues.sql`); Dev simulator group "The Maroon Live" BUILT 2026-11-21 (owner request: every screen on sample data — Directory, Event live page, Who can watch, 4 TV mode pages; Conditionals per state; /dev/live/*). Step 4 BUILT 2026-11-22, uncommitted (look approved; real TV mode at /tap-in/<code>/tv?show=both|individual|match, `lib/platform/liveTvFromWatch.ts` turns the watcher data into the board, refreshes every 15 s; stages Upcoming / Live / Up next / Final; organizer "TV mode" pick + Open TV mode in trip, tournament and league Who can watch; a trip's location shows only when the trip is Public, else its course. Known gap: real trips show names and Thru only, no to-par totals or match board, same as the trip live page today); NONE of `maroon_live_visibility.sql`, `maroon_live_directory.sql`, `maroon_live_leagues.sql` run in prod (run in that order); leagues have the columns only (their settings come with Step 3)

**What it does / who uses it.** Every golf trip, tournament and league gets its own live site, built from one shared template, on the website and in the app. Anyone allowed in can follow the golf live: leaderboard, match play, scorecards, and each player's trip profile. Like the Masters app: you see Rory's scores, not his flight plans. Organizers can also put a scrolling leaderboard on a TV.

**Who can see it: 3 settings, picked by the organizer and changeable any time**
1. **Public:** anyone can find it (Tourneys search and Live / Upcoming / Past lists) and open it. No sign-in needed.
2. **Link only:** not listed or searchable. Anyone with the share link can open it. Players can share the link only if the organizer turned on **"Players can share the link."** If it's off, only organizers see the Share button.
3. **Private:** no live site and no working link. Only members see the event inside the app, the same as today.

- Changing to Private shuts off the live site and the link right away. Changing back turns the same link back on.
- New events start **Private**, to match how tournaments work today.

**What's shown (golf only)**
- Everything on the event's **Golf page**: individual leaderboard, match play / team leaderboard, rounds, scorecards, stats.
- **Tap a player's name** to open their **trip profile**, the same screen as tapping a name on the leaderboard inside the event. It only shows golf for this event.
- From the trip profile, a link goes to their **real Maroon profile**. That page follows the person's own Public / Private profile setting, like any profile visit.
- **Never shown:** travel, flights, lodging, destination details, feed / chat, money / bets, emails, join codes, invites, or settings.

**TV mode (BlueGolf-style).** Add `/tv` to the end of the live link for a full-screen leaderboard that scrolls slowly from top to bottom and repeats. It updates on its own, with no tapping, and is sized for a big screen. It shows the individual leaderboard, the match play leaderboard, or takes turns between the two if the event has both. The organizer picks. We'll design the look together first in the dev simulator.

**Builds on what's already here (nothing thrown away)**
- **Watch codes** (`/watch/<code>`, `lib/platform/watchView.ts`) already strip private data on the server for trips and tournaments. They become the **Link only** link.
- The tournament **Public / Private** switch (`supabase/tournament_public.sql`, `is_public`) grows into the 3 settings.
- `/tournaments/live/<id>` and `/watch/<code>` merge into **one live template** used by trips, tournaments and leagues.

**Tech / data**
- Same stack (Next.js + Supabase, Capacitor app). No new services.
- New column `visibility` (`public` / `link` / `private`) and `players_can_share` (yes/no) on `golf_trips`, `code_tournaments` and `leagues`. Leagues also get a watch code. Existing public tournaments become `public`, and everything else becomes `private`. Note: watch codes are "always on" today, so existing trips that people already watch by code would go Private. **Owner to confirm, or we start those at Link only.**
- Viewers never touch the database directly. The server reads with the service key and sends only the golf data (same rule as watch codes today).
- One new SQL file. Not run in prod until you say.

**Build order (one step per commit)**
1. Settings: the 3-way switch and "Players can share the link" in each event's Settings, plus the SQL.
2. One live template: Leaderboard, Matches and Scorecards for trips and tournaments, with tap-a-name → trip profile.
3. Leagues on the same template.
4. TV mode: design in the simulator, then build.
5. Simulator conditionals for every state (Public, Link only, Private / unavailable, no scores yet, live, final).

**Not in this step:** seeing who's watching, spectator chat or reactions, video streaming, custom web addresses per event.

**Done =** a signed-out browser can open a Public event from search and a Link only event from its link, and see live golf update. Private and changed-to-Private events say "This event isn't available." Nothing private appears in any reply (checked by tests). The share-link toggle hides or shows Share for players. TV mode scrolls and updates on its own. Typecheck, lint and tests pass, and it's checked on screen.

**TV mode: team formats + groups (owner request 2026-11-23) — APPROVED + BUILT 2026-11-23 (uncommitted). Owner picked B: Pairs / 3-Ball / 4-Ball show just the matches (no team header); each side = "Team <captain>" with its players' last names under it, in that team's color.**
- **All text in Spectral** on the TV board (done 2026-11-22).
- **Matches closer together:** match rows use only the middle 50% of the screen width (names and scores pulled in toward the middle). The team names and points above them line up with the same 50%.
- **Simulator Conditionals for our comp structure.** Each TV page gets a "Teams" section: **2 Teams / Pairs / 3-Ball / 4-Ball** (same names as the team draft). The existing pages already cover **Individual / Match / Both**. Sample data changes to fit: 2 Teams = Tigers vs Rebels; Pairs / 3-Ball / 4-Ball = several teams of 2 / 3 / 4 players.
- **Individual board, group divider lines:** a "Group size" Conditional (**2 / 3 / 4**). Before a round the board lists players by group (shared tee time) with a thin line between groups. During and after the round it's sorted by score, so no lines.
- **Open question:** how the match board looks for Pairs / 3-Ball / 4-Ball (more than 2 teams), see below.
- Dev / sample data only. The real `/tap-in/<code>/tv` board doesn't change in this step. No SQL.
- **Done =** each Conditional shows the right sample on the TV page in the simulator. Typecheck and tests pass, and it's checked on screen.

**Desktop = TV (owner request 2026-11-23, picked A) — APPROVED + BUILT 2026-11-23 (uncommitted). `components/tap-in/LiveEventPage.tsx` picks the board (wider than 700px) or WatchPage (phones); league names aren't clickable (leagues have no trip profile).**
- **Two pages:** the **Directory** (`/tap-in`) and an event's **Leaderboard** (`/tap-in/<code>`).
- **Wide screens (computer, TV browser, Xbox, laptop on HDMI, a cast Chrome tab):** the event page shows the **exact TV board**: same look, scrolling, Upcoming / Live / Up next / Final, refreshing on its own. Individual and match boards take turns (or the organizer's pick from the TV mode link).
- **Mouse extras (A):** a TV just ignores these. Click a name → their trip profile (same as today). Hovering over the board pauses the scroll so a name can be clicked. "The Maroon Live" (top left) links back to the Directory.
- **Phones (website and app): no change.** They keep today's live page (Leaderboard, Matches, Stats, scorecards), since phones are for tapping around.
- `/tap-in/<code>/tv` keeps working as it is, and the organizer's "Open TV mode" link stays.
- Trips, tournaments and leagues all get it. No SQL, no new services.
- **Done =** on a computer, a Public / Link only event opens as the TV board, names open trip profiles, hover pauses, the brand goes back to the Directory. Phones are unchanged. Private events still say "This event isn't available." Simulator Conditionals show it in Desktop and TV view. Typecheck and tests pass, and it's checked on screen.

**Board / TV mode pills (owner request 2026-11-23) — APPROVED + BUILT 2026-11-23 (uncommitted). In the app, full screen = cover the page (no status-bar / orientation plugin installed yet; Android app gets true full screen via the browser).**
- **Every event page (phone and desktop) gets two pills at the top: Board | TV mode.**
  - **Board:** today's live page (Leaderboard, Matches, Stats, scorecards), where you can tap or click around.
  - **TV mode:** the scrolling TV board.
- **Phone, TV mode:**
  - A **16×9 TV-shaped screen** sits near the top, under the pills, playing the TV board (its narrow-phone layout isn't used here; it's the real TV look, shrunk).
  - A **Full screen** button on it.
  - Under it, **stats insights**: the same stats as the Stats tab (hardest / easiest hole, most birdies, best round, player stats).
- **Full screen:**
  - In **the app**: true full screen, sideways, with the status bar hidden.
  - In **a phone's web browser**: iPhones don't let websites go true full screen, so the TV screen covers the whole page instead. Turn the phone sideways and it fills the screen. Screen mirroring (AirPlay / Chromecast) then sends a proper wide picture to the TV.
- **Desktop, TV mode:** the full TV board (what we have now), plus a **Stats** button. Pressing it slides a stats panel out on the right side, like Twitch chat, and the board shrinks to make room. Press again to close.
- **The real TV link (`/tap-in/<code>/tv`):** just the board, no pills. It also gets the Stats slide-out button, since a TV browser, Xbox or HDMI laptop can still press it.
- **Stats:** trips only for now. Tournaments and leagues have no stats today, so the stats area and button are hidden for them.
- **Which pill starts picked:** **Board, always** (phone and desktop); toggle to TV mode with the pill (owner 2026-11-23).
- Same data and privacy rules as now. No SQL, no new services.
- **Done =** pills switch both ways on phone and desktop. The phone's TV screen stays 16×9 and Full screen works (app and phone browser). Stats show under it on the phone and slide out on desktop / TV. Simulator Conditionals cover Board, TV mode, stats open, and full screen. Typecheck and tests pass, and it's checked on screen.

## Notification wording: all 3 versions approved, picked at random (owner request 2026-11-21) — APPROVED + BUILT 2026-11-21 (uncommitted)

**Why:** the owner wants every version used, so people don't get the exact same words every time for the same thing.

**What changes:**
1. **Approve all 3 versions** of the 13 types whose wording lives in `lib/notifications/catalog.ts` (`approved: true`). The All types page then shows "Approved" for those.
2. **Random pick when sending:** a new function `pickWording(kind, lastVersion?)` in `lib/notifications/catalog.ts` returns one of the type's 3 versions at random, **never the same version that person got last time for that type** (so it can't repeat back to back). The real sender (push / bell, built later) calls it and saves which version it used.
3. **Sheet-worded types** (Big moment, Travel reminder, Organizer message) already pick a random wording per event in the Highlights engine. Their approval stays in the Highlights spreadsheet, row by row (owner sets each to Approved there). No code change for those.
4. **`/dev` preview:** the All types page shows a small "Sent at random, never the same twice in a row" note on each type.

**Not doing:** sending anything (that's the native push step), weighting some versions more than others, or more than 3 versions.

**Tech:** TypeScript only. No database or SQL yet. Remembering "last version per person per type" gets its own small column when the real sender is built.

**Done =**
- All 13 catalog types show Approved; the 3 sheet types still follow the sheet.
- Tests: `pickWording` only returns that type's versions, never repeats `lastVersion`, and over many picks uses all 3.
- Typecheck, lint and tests pass; All types page checked on screen.
## Fix: app magnifying glass says "That profile wasn't found" (owner request 2026-11-21) — APPROVED + BUILT 2026-11-21 (+ tournament links)

**What the owner asked for:** on Profile, search the golfers in the database, tap Add friend; the other golfer gets told
someone wants to be friends; Accept → each shows in the other's Friends list; Decline → nothing happens.

**What already exists (built 2026-11-13 / 11-19, unchanged):** the Search page (`/profile/search`) searches every active
golfer by name or @username; Add friend → Requested; the other golfer sees a **red badge** on the Profile tab and the
magnifying glass, an **email** (if their Email switch is on), and the request at the top of Search with Accept / Decline;
Accept makes them friends and both show in Profile → Friends; Decline just marks the request declined (the sender gets
nothing). All of this works on the website.

**The bug (iPhone app only):** the app adds a "/" to the end of every link (`/profile/search/`). The app's link rule in
`lib/app/appPaths.ts` only skips `search`, `friends`, `edit` and `user` when there's no ending "/", so `/profile/search/`
is read as "the profile of a golfer called *search*" → "That profile wasn't found". The same thing hits the Friends link
(`/profile/friends/`) and Edit profile (`/profile/edit/`).

**The fix:** one change to that rule so those four words are skipped with or without the ending "/". Add test cases for
`/profile/search/`, `/profile/friends/`, `/profile/edit/` (stay as they are) and `/profile/cam/` (still opens Cam's
profile).

**Not changed:** no database / SQL, no new screens, no phone push notifications (those need Apple keys — not set up yet;
the badge + email are today's notification).

**Done looks like:** appPaths tests pass (old + new), type check passes, `npm run build:app` succeeds, and in the app
build the magnifying glass opens Search, Friends opens the list, and a golfer's profile still opens.

**Addition (owner approved 2026-11-21):** the same ending-"/" bug in the app's tournament links: Create tournament
(`/tournaments/code/new/`), Join (`/tournaments/code/join/`), tournament invites (`/tournaments/code/invite/`) and the
tournament site (`/t/site/`) were read as a tournament called "new" / "join" / "invite" / "site". Same one-line fix to
each rule in `lib/app/appPaths.ts`, with tests.

## App: tabs open instantly — remember + pre-load (owner request 2026-11-21) — APPROVED + BUILT 2026-11-21 (+ C: Vercel in yul1)

**Problem:** in the iPhone app, every time you switch tabs (Play, Golf Trips, Profile, Tourneys) the screen starts over:
loading screen, then a full trip to the server (login check with Supabase + several database lookups). Coming back to a
tab you just saw waits all over again.

**Who it's for:** every app user. App only — the website is unchanged.

**A. Remember each screen (`components/app/useAppData.ts`).**
- The app keeps the last data each screen loaded, in the phone's memory while the app is open.
- Opening a screen you've seen before shows that saved version **instantly** (no loading screen), then quietly asks the
  server for fresh data and swaps it in when it arrives.
- If that quiet check fails (no signal), the saved version stays on screen instead of an error.
- First visit to a screen still shows the loading screen (nothing saved yet).
- **Signing out wipes everything saved**, so the next person to sign in on that phone never sees the last person's data.
- Nothing is written to the phone's storage — closing the app clears it.
- Covers every screen that uses `useAppData` (Play, Golf Trips, Profile, Tourneys, Settings, Edit profile, Search,
  Friends, trip pages, …).

**B. Pre-load the main tabs (`components/app/AppShell.tsx`).**
- About 1.5 seconds after the app opens signed in (so the screen you're on loads first), the app quietly loads Play, Golf
  Trips, Profile and Tourneys in the background and saves them (using A). So even the **first** tap on a tab is instant.
- Happens once per sign-in; no loading screens, no errors shown if it fails (the tab just loads normally).

**Not in this round:**
- **Leagues** tab — it loads its own data a different way; it would need its own change.
- **C. Server next to the database:** primary database is in **Canada Central (Montréal)**. Moving our Vercel server to
  Montréal (`yul1`) is a one-line change in `vercel.json` — owner to say yes separately.
- **D. Login check on our own server.**

**No database / SQL changes, no new services or packages.**

**Done looks like:** tests for the memory (saved data shown first, fresh data replaces it, failed refresh keeps it,
sign-out wipes it); type check + full test suite pass; `npm run build:app` succeeds; in the app build, switching back to
a tab shows it instantly and the first tap on each main tab is instant after pre-load.

## Profile photo: move it inside the circle (owner request 2026-11-21) — APPROVED + BUILT 2026-11-21

**What the owner asked for:** when choosing a profile picture, let the golfer move the picture inside the circle.

**What already exists:** the "Move and scale" screen (`components/profile/PhotoCropper.tsx`, built 2026-11-02): the
photo fills a square with a circle showing what the profile picture will be; drag to move, pinch to zoom (scroll /
trackpad on a computer); the photo can never be moved so the circle shows empty space; Done saves the framed square as a
small JPEG (`lib/profile/photoCrop.ts`), Cancel saves nothing. **It's only used in the dev simulator** — the real photo
pickers upload the photo as picked.

**The change:** after picking a photo, open "Move and scale" first in all three real places, then save what was framed:
1. **Sign-up → Add a profile image** (`components/onboarding/OnboardingScreens.tsx`)
2. **Profile → Edit profile → Change photo** (`components/profile/EditProfileScreen.tsx`)
3. **Settings → Profile photo** (`components/settings/PhotoSetting.tsx`)
Cancel goes back with nothing changed. Works the same on the website and in the iPhone app.
**Built 2026-11-21:** 1 and 2 done. 3 was dropped: `PhotoSetting.tsx` isn't on any screen any more (Settings links to
Edit profile for the photo), so it was left unchanged.

**Bonus (comes free):** since the saved photo is the framed JPEG, big phone photos (over 3 MB, or iPhone HEIC) no longer
get "That photo is too big" — they're shrunk on the phone first.

**Not changed:** no database / SQL, no server changes (the photo API already takes these JPEGs), no new packages
(`react-easy-crop` is already installed).

**Done looks like:** in all three places, picking a photo opens Move and scale; Done saves the framed circle and it shows
on the profile; Cancel changes nothing; type check, lint and full test suite pass; `npm run build:app` succeeds; checked
in the browser at phone width.

## App sign-up: no white flash between steps (owner request 2026-11-21) — APPROVED + BUILT 2026-11-21

**What happens now:** in the iPhone app, each sign-up step (Create a password, Name, Birthday, Photo, Settings) first
asks the server "which step is this account on?" before it shows. While it waits it shows a plain "Loading…" line
(`Waiting` in `components/app/AppOnboarding.tsx`) on the page's default background, which is **cream (#fbf8f1, almost
white)**, not the sign-up screens' **maroon (#240001)**. Some steps pass through two of these in a row (e.g. Create a
password → "carry on" → Name), so you see maroon → white → maroon, with the "Loading…" text jumping in at the top.

**The fix:** that waiting screen looks like the sign-up screens — full-screen maroon with the Maroon logo, the same as
the app's opening splash (`styles.splash` in `components/app/App.module.css`). Moving between steps then stays maroon
the whole time; no white.

**Who:** new users signing up in the app. App only — the website's sign-up is drawn on the server and never shows this.

**Not changed:** the order of steps, the server checks, any database / SQL. (Cutting the number of hops would make it
faster too, but it touches the step rules — left for later if still wanted.)

**Done looks like:** the waiting screen is maroon with the logo; type check, lint and tests pass; `npm run build:app`
succeeds; checked in the browser at phone width that a sign-up step's waiting screen is maroon.

## Create a trip: course search with a drop-down + scorecard ready (owner request 2026-11-21) — APPROVED + BUILT 2026-11-21 (owner: tees later in Trip Settings)

**What the owner asked for:** on the create-a-trip Courses step, as you type a round's course a drop-down suggests
courses from the golf course scorecard API; picking one sets that round up with its scorecard, ready for the trip.

**What exists today:**
- Create a trip → **Courses** step (`components/platform/GolfTripCoursesStep.tsx`): one row per round with a **plain text
  box** (its own note says "a course search API comes later"). Only the typed name is saved (`golf_trip_rounds.course_name`).
- **Trip Settings** already has the real thing: `CourseSearchBar` (`TripScheduleCoursePicker.tsx`) searches
  `/api/courses/search` (OpenGolfAPI) as you type and saves the pick (`pickedCourses` in `golf_trip_setup`); then
  **Round pars** loads that course's scorecard (`loadRoundCoursePars`) and the organizer confirms it
  (`confirm_trip_round_pars`, plus the tee's rating + slope when one tee is picked).

**The change:**
1. **Drop-down on the Courses step.** Each round's box becomes the same course search used in Trip Settings: after 2
   letters, a moment after typing stops, a list drops down (course name · city, state · par). Tap one → the row shows the
   picked course with an × to clear it. If the course isn't in the list, a last row **Use "what you typed"** keeps a plain
   name like today (no scorecard).
2. **Saved with the trip.** The questionnaire keeps each pick (name + handle + place) for the Review step and Back/Next.
   When the trip is created, the server also:
   - saves the picks into the trip's settings (`pickedCourses`, same slots Trip Settings uses), so Trip Settings shows
     them already picked;
   - loads each picked course's scorecard (course library first, then OpenGolfAPI — the same code as Round pars) and
     confirms the round's **pars from the course** (as the organizer), so scoring is ready the moment the trip exists.
3. **Never blocks creating the trip.** If the course search or scorecard can't be reached, or the course has no full
   18-hole scorecard, the trip is still created with the course name; Trip Settings → Round pars works as today to finish it.

**Tees (question below):** the course's scorecard pars are the same from every tee on almost every course. A tee only
matters for **course rating + slope** (handicap). Plan default: **no tee at create** — the pars are ready, and the
organizer picks the tee later in Trip Settings (which adds rating + slope so rounds count toward handicap).

**Who:** organizers creating a trip, on the website and in the iPhone app.

**Data:** no new tables or SQL — uses `golf_trip_setup` (`save_golf_trip_setup`) and `confirm_trip_round_pars`, which exist.
No new services: OpenGolfAPI is already used.

**Done looks like:** typing on the Courses step shows the drop-down; picking fills the row; the Review step shows it;
creating the trip saves the course to Trip Settings and the round's pars come from the scorecard; a typed-only name or a
scorecard failure still creates the trip; tests for the slot mapping and the "never blocks" rule; type check, lint and
tests pass; `npm run build:app` succeeds; checked in the browser at phone width.

**Question for the owner:** pick the **tee at create** too (one more tap per round, rounds can count toward handicap right
away), or **later in Trip Settings** (plan default)?

## Play a round: one scorekeeper, join code, guests (owner request 2026-11-21) — APPROVED + BUILT 2026-11-21 (A: yes; B: host option for players' own stats; `supabase/shared_round_scorekeeper.sql` NOT run yet)

**What the owner asked for:** only one person in the group needs the app. The organizer (host) is the scorekeeper.
Friends with the app join with an invite code and watch live scores and standings. Friends without the app are added
as guests by name.

**What exists today (built Oct–Nov 2026):** host + up to 4 friends, all Maroon accounts (invite by search, or the
"Let friends join with a code" invite card — `join_codes.sql`); no guests; every player enters their own score and the
host can enter anyone's; each player taps Submit & Save on their own phone to put the round on their profile.

**The change:**
1. **Joining (app users):** unchanged ways in — the invite code / link (Play → "Have a code?") or the host's search
   invite. Still up to 5 in the group, guests included.
2. **Guests (no app):** in round setup and in the host menu, **Add a guest** → type a name (e.g. "Uncle Rob"). Guests
   get a scorecard row like everyone else. Their scores stay on this round only — never saved to any profile.
3. **One scorekeeper:** only the **host** enters scores (every player, every hole). Players who joined with the app see
   the **same live card and game standings, view-only** (no score boxes to type in). Scores sync every few seconds as now.
4. **Saving:** the **host's Submit & Save** saves the round to the host's profile **and** to every joined app player's
   profile at once (Profile → Rounds, counts toward handicap when it qualifies, the host as attester — same rule as
   League group cards). Joined players don't have to do anything. Guests are never saved.
5. **Stats (owner answer B):** round setup / host menu has **"Let players track their own stats"** (off by default).
   - Off: joined players are fully view-only; their saved rounds have strokes only.
   - On: in a joined player's view, **their own putts / fairway / green are the only thing they can edit** (strokes stay
     host-only; other players stay view-only). Those stats are saved with their round.
   The host's own putts / fairways / greens stay optional for the host as now.

**Who:** anyone playing a round with friends, on the website and in the iPhone app.

**Data — new SQL (owner runs it), `supabase/shared_round_scorekeeper.sql`** (prereqs `shared_rounds.sql`,
`join_codes.sql`, `player_rounds.sql`):
- guests on a round (name, order in the group) and their hole scores;
- only the host can write strokes; a player can write only their own putts / fairway / green, and only when the host turned stats on;
- the stats option on the round;
- the host's submit publishes each joined player's round to their profile (`publish_player_round`), once.
Tested against Postgres before you run it; safe to run twice. Until it's run: starting a round with guests or player stats
says it needs the database update, and the host's submit can't save friends' rounds (the host still keeps score).

**Not in this change:** push notifications; guests turning into accounts later; letting a player take over scoring.

**Done looks like:** host starts a round, adds a guest and shares the code; a friend joins with the code and sees the
live card and standings but can't type scores; the host scores all players; Submit & Save puts the round on the host's
and the friend's profiles (not the guest's); tests for the rules + the SQL; type check, lint, full tests pass;
`npm run build:app` succeeds; checked in the browser at phone width.

**Owner answers (2026-11-21):** A — yes, host-scored rounds count toward the friend's handicap. B — a host option lets
players track their own putts / fairways / greens (the only thing they can edit).

## Dev simulator: 4 feature groups, each with Main · Active · Onboarding (owner request 2026-11-21) — APPROVED + BUILT 2026-11-21 (uncommitted; Leagues/Play create+join pages not added — owner approved the spec as written)

**What it does and who uses it:** The owner (and agents) use the `/dev` simulator to look at every screen. Today the Groups list is long and mixed (Golf Trip Active, Golf Trip Onboarding, Tourneys, Tournament Active, Public / Marketing, Mock people, Invitations…). This regroups the main features so each one is laid out the same way, which makes it easy to compare them side by side and keep the UI consistent across features.

**The new layout (dev only, nothing in the real app changes):**
- **Top of the Groups column: 4 feature groups** — Golf Trips, Tourneys, Leagues, Play (bottom-menu order).
- Clicking one shows a **Main · Active · Onboarding** switch at the top of the Pages column. **Main** is picked by default.
  - **Main** = the feature's main page, what you see when you tap its bottom-menu button.
  - **Active** = inside the feature (a trip, tournament, league or round in progress) — where the tests/samples for that feature live.
  - **Onboarding** = getting into an active feature: the walkthrough to create one, joining, and receiving an invite.
- If a stage has nothing yet, it says "Nothing here yet" (same size panel, no jumping).
- The link remembers it: `/dev?group=Golf Trips&stage=Active`.
- **Every other group stays as it is, listed under the 4** (Website desktop/mobile, App Launch, Authentication, Live V2 Auth, Profile, Notifications, The Maroon Live, Dev tools). Conditionals, sub-pages and the phone preview work exactly as today.

**Where today's pages go:**

| Feature | Main | Active | Onboarding |
|---|---|---|---|
| **Golf Trips** | Golf Trips (`/golf-trips`), Mock people · Golf Trips | Everything now in "Golf Trip Active" (Home + its sub-pages, every tab/section, Settings preview, App settings, GPS prototype, Import past trip) | Everything now in "Golf Trip Onboarding" (Learn, Tour, Trip Basics + steps, coach marks, Your trip is ready, Join this trip) + Invitations → Golf Trip · Receive |
| **Tourneys** | Tourneys (`/tournaments/join`), Mock people · Tourneys | Tournament (sample): player, Net round 2, organizer, organizer not playing, spectator, ended; old "Tournament Active" (`/dev/play`, only when DEV_PLAY_DEMO is on) | Create a tournament + Join with code (pulled out of the sample's Conditionals into their own pages) + Invitations → Tournament · Receive |
| **Leagues** | Leagues (`/leagues`), Mock people · Leagues | Sample league (`/dev/leagues`) | Invitations → League · Receive |
| **Play** | Play / Home (`/`), Mock people · Play | Sample round (`/dev/round`) | Invitations → Play · Receive |

- The **Mock people** group goes away: each feature's mock page moves into that feature's Main (same "Signed in as…" Conditionals). Mock people · Profile moves into the Profile group.
- The **Invitations** group goes away (each invite moves into its feature's Onboarding).
- "One of each way to play" (`/dev/samples`) and the course-search harness move to **Dev tools**.
- **Not added in this step** (can add after if wanted): the real create/join pages for Leagues and Play (`/leagues/new`, `/leagues/join`, `/rounds/new`, `/rounds/join`) under Onboarding.

**Tech / data:** no database, no new services. `lib/dev/simulator.ts`: pages get an optional `stage` ("Main" | "Active" | "Onboarding"). `lib/dev/simulatorRoutes.ts`: sets `group` + `stage` for the pages above. `components/dev/DevSimulator.tsx`: the 4 features on top, the stage switch, `?stage=` in the link.

**Done means:** `/dev` shows Golf Trips, Tourneys, Leagues, Play at the top; each opens on Main; Active and Onboarding show the pages in the table; every page that was in the simulator before is still reachable (nothing lost); old `?group=Golf Trip Active` links still open the right place; `tsc`, lint and the simulator tests pass; checked on screen at localhost:3001/dev.

## Dev simulator: one "Website" group with a Desktop / Mobile switch up top (owner request 2026-11-21) — APPROVED + BUILT 2026-11-21 (uncommitted)

**What:** Remove the "Website desktop" and "Website mobile" groups (they hold the same 5 pages at two sizes). Replace them with **one "Website" group** under Other, holding each page once: Landing page, The Maroon Live / 0, 1, 3 and 12 trips.
- When a Website page is open, the top bar shows a **Website desktop · Website mobile** switch, styled and placed exactly like The Maroon Live's switch (next to Light mode / Dark mode). It changes the screen size; the page reloads at the new size. Default: Website desktop.
- No "App" option (these are website-only pages).
- Old `?group=Website desktop` / `?group=Website mobile` links open the Website group at that size.

**Tech:** dev only, no database. `lib/dev/simulatorRoutes.ts` (one set of pages, group "Website"), `components/dev/DevSimulator.tsx` (the switch; reuses The Maroon Live's switch code), `app/dev/page.tsx` unchanged.

**Done means:** only one Website group; the switch flips each of the 5 pages between desktop and mobile size; Maroon Live's switch still works; `tsc`, lint (my files) and simulator tests pass; checked on screen.

## Course data: GolfCourseAPI only, OpenGolfAPI removed (owner request 2026-11-21) — BUILT 2026-11-22 (uncommitted)

**What:** The app uses **GolfCourseAPI** (api.golfcourseapi.com, owner's key) as its only course source. **OpenGolfAPI is removed** completely. Goal: lowest cost now, upgrade later.
- **Search** (`/api/courses/search`) and **opening a course** (`/api/courses/<ref>`, `/api/rounds/course/<ref>`, trip round pars) use GolfCourseAPI: tee names, yardage, course rating, slope, each hole's par / yardage / handicap, men's and women's tees.
- **GPS map** keeps working the same way: GolfCourseAPI gives the course and its location → **OpenStreetMap** (free) gives fairway / green / bunker / water shapes → green targets. Courses OSM hasn't mapped show the scorecard only, no GPS (same as today).
- **GPS map photo = free US government photos (USGS The National Map, owner choice C, 2026-11-21)** instead of Google satellite. Sharp enough to see fairways, greens and bunkers for a whole hole; a little blurry when zoomed in very close; US courses only. The map is drawn with **MapLibre** (free, open-source map library, new npm package `maplibre-gl`) using USGS's free image service; credit line "Imagery: USGS The National Map" shown on the map. Same hole view features as today (hole turned tee-to-green, your dot, tap a target, yardages). Applies to the real GPS map (`components/platform/gps/GolfGpsMap.tsx`) and the dev course-search preview map. Easy to switch back to Google or another photo source later.
- **"Courses near me" is turned off for now** (GolfCourseAPI can't search by location). The "near me" button and `/api/courses/near` are removed; can come back later via Google Places.
- **Saved data:** production has 0 trip rounds and 0 player rounds pointing at OpenGolf courses (checked 2026-11-21), so nothing to move. The 8 OpenGolf test courses in the course library are cleared by the SQL below.
- **Course library** saves GolfCourseAPI courses (allowed by GolfCourseAPI's terms: caching from normal app use is OK; no bulk copying, no sharing the data outside the app). Saved courses are read from our database first, so each course costs GolfCourseAPI requests only the first time.

**Cost now:** GolfCourseAPI Free = 35 requests/day, Pro = $9.99/mo for 10,000/day. OpenStreetMap = free. USGS photos = free. Supabase/Vercel unchanged. Google Maps is no longer used by the GPS map.

**Tech / data:** new provider folder `lib/platform/golfGps/providers/golfCourseApi/` (client, reply checking, adapter, provider, tests), same shape as the OpenGolf one, which is deleted (`providers/openGolf/`, its tests, the `courses/near` route, `nearbyCourses.ts`). New provider name `golf_course_api` replaces `open_golf` everywhere (domain type, course library, GPS provisioning, dev course-search page, `/dev/gps`). Key: `GOLF_COURSE_API_KEY` in `.env` (saved 2026-11-21, server-only) + Vercel env vars before deploy; `.env.example` gets the blank line. Sent as `Authorization: Key <key>`. Server cache: search 1 hour, course detail 24 hours. Small SQL file `supabase/golf_course_api_provider.sql` (owner runs it in Supabase): allows `golf_course_api` in the course library, treats it as refreshable like OpenStreetMap, and removes the old OpenGolf test courses.

**Done means:** searching "Pinehurst" in the app shows GolfCourseAPI courses; opening one shows its tees and 18-hole scorecard; a course's GPS map still builds from OpenStreetMap; no code mentions OpenGolf any more; missing key / bad key / timeout / daily limit show the existing "unavailable" / "busy" messages (no crash); unit tests for the new provider (good replies, bad replies, errors) pass; existing course/GPS tests updated and passing; `tsc` and lint pass; checked on screen at localhost.

## Play works without course search + a course library we fill ourselves (owner request 2026-11-21) — Part A + search order BUILT 2026-11-21 (owner: library first → OpenGolfAPI → add by hand; first course Eagle Pointe)

**Why now:** a tester plays tomorrow. Play's course search (`ExploreCourseSearch` → `/api/courses/search`) only asks
OpenGolfAPI, which is down (its database is disconnected). With no search results there's no way to start a round —
"Build the scorecard as I play" only shows after picking a search result.

**What exists:**
- **Maroon course library** (`golf_course_data.sql`: golf_courses, tee sets, holes): built for GPS, filled only by
  importing OpenGolfAPI courses from dev tools. Play reads it when *loading* a picked course, but search never looks in
  it, and there's no way to add a course by hand.
- **Old tournament course bank** (`live_courses`): host-only routes to add courses (name, holes/pars, tees, rating/slope)
  still exist, but no screen uses them and Play doesn't read it.

**Part A — for tomorrow (small, no database change):** on Play's "Where are you playing?" search, a **"Course not
listed? Add it"** row (always shown under results / when search is down): type the course name and city → the existing
**build-the-scorecard** setup (every hole par 4 until changed on the scoring screen; optional rating + slope so it can
count toward handicap). Pars built there are remembered on that phone for next time (as today).

**Part B — our own course library (next):**
1. **Add a course** screen (Profile → Settings → Course library; for the owner / content admins): name, city/state,
   18 pars, stroke index (optional), and tees (name, rating, slope, yardage optional). Saved in the Maroon course library
   as provider "maroon".
2. **Search looks in our library first**, then OpenGolfAPI (when it works). Library courses load with their scorecard
   and tees, so rounds count toward handicap.
3. A course built during a round can be **saved to the library** by the host at the end ("Save this scorecard for everyone").
4. Later: AI fills a course from its website scorecard (separate spec).
Needs `golf_course_data.sql` run in Supabase (check first) and small new server functions; spec details before building B.

**Done looks like (A):** with course search down, Play → "Add it" → name → round setup → start a round with a guest and a
code; checked in the browser and `npm run build:app`; pushed for TestFlight.

**Built 2026-11-21 (owner direction: "check our course library, if not there search the golfapi library, if not in either,
prompt to add by hand"):**
- `/api/courses/search` searches the Maroon library first (`searchCourseLibrary`, name contains every typed word), then
  OpenGolfAPI; if OpenGolfAPI is down the library's results still answer. Library courses we entered have a
  `maroon:<id>` ref (`lib/platform/golfGps/courseRefs.ts`); imported ones keep their OpenGolf ref.
- Play, Explore and trip round pars load a picked course from the library by either ref (`findLibraryCourse`).
- Play's search: **"Not listed? Add "…""** → round setup building that scorecard (`custom:<name>` ref; pars remembered
  by name on that phone).
- **First course: `supabase/course_eagle_pointe.sql`** (owner reviewed the preview: par 71, hole 10 par 4, Blue 70.2;
  tees Black 75.1/133, Blue 70.2/126, Green 69.3/120, Red 70.0/122; yardages from the post-2024 card; stroke index not on
  file). Tested on a practice database: saved once even when run twice; Play reads the 18 pars and 4 tees.
- Still to do (Part B): the Add a course screen, and saving a built scorecard to the library.
- **Courses from the owner's scorecard screenshots (2026-11-24):** each card goes in `scripts/courses/<course>.ts`;
  `npx tsx scripts/build-course-sql.ts` checks every card (18 pars, handicaps 1–18, each tee adds up to its printed
  total) and writes ONE file, `supabase/course_library_new_courses.sql` (Eagle Pointe's shape; men's and women's
  ratings; Play uses men's). Owner decisions: add each card without asking to confirm; run the one file in Supabase
  once all cards are in (~40). `lib/platform/golfGps/repository/courseFiles.test.ts` runs the file twice on a practice
  database and checks Play reads every course. Owner can also give course names: The Maroon finds the card online (GolfPass
  scorecard pages), runs the same checks and notes the source in the card file. 19 courses so far (see the file's header).
  NOT run in Supabase yet.
- **Play circle (owner request 2026-11-21):** Cade's new Play home (circles: Play · Live · On The Range) had no way to
  start a round; the **Play** circle (handicap) now opens Play a round (`/rounds/new`). Look unchanged.

## Play a round, round 2: trip-builder look, game section with stakes, simpler invites + stats (owner request 2026-11-21) — APPROVED + BUILT 2026-11-21 with owner changes (4 pages; push notifications later)

**What the owner asked for:** no "join with a code" option — the code is just on screen to send; adding someone with the
app sends them an app notification, and accepting brings them into the game; one short stats toggle; the game is its
own section with more options ($ per point, birdies double, eagles triple, …); the UI looks like the trip builder.

**1. Setup in the trip builder's look** (`SetupSheet` + step pages, same progress bar, cards, Back / Next):
   **Owner layout (2026-11-21), 4 pages:** 1) **Round** — course (search: library → OpenGolfAPI → add by hand), tees,
   holes, date, and the small round questions (Track stats, Count toward handicap, rating/slope for a built card) ·
   2) **Players** · 3) **Game** · 4) **Review** → Start.
**2. Players + invites:** add friends with the app (search) and guests (name). **No code switch:** every round with
   friends has a code, shown big on the round screen (and on Players once started) with Copy / Share, like the trip's.
**3. Invite notification:** an invited friend gets the invite **in the app** — a card at the top of Play ("Cam invited
   you to play Eagle Pointe · Skins") plus a red badge on the Play tab; **Accept** opens the round, Decline removes it.
   *A real phone notification (lock screen) needs Apple push set up first — see question B.*
**4. One stats toggle:** "Track stats" (putts · fairways · greens) — on = the host and every joined player keep their own;
   off = strokes only. Replaces "Keep stats" + "Let players track their own stats".
**5. Game section** (its own step), options shown only when they apply to the chosen game:
   - **Stakes:** $ per point / skin / hole / match (games with points or matches) → standings show each player's $ up/down.
   - **Birdies double**, **Eagles triple** (points / skins games).
   - **Carryovers** on/off (Skins). **Net (handicaps)** with allowance % (100 / 90 / 80).
   - **Nassau:** $ front / back / overall, automatic press when 2 down (on/off).
   - Teams (team games) as today. Money is shown only — nothing is paid or collected in the app.
**Data:** game options live in the round's setup (no new tables). The invite badge reads the existing invites list.
**Not in this round:** lock-screen push (question B), payments.

**Done looks like:** create a round step by step in the trip-builder look; invite a friend (card + badge, Accept opens the
round), add a guest, share the code; one stats toggle; pick Skins with $5 a skin, birdies double, eagles triple and see
$ standings; tests for the new game scoring (multipliers, stakes, carryovers, press); type check, lint, full tests;
`npm run build:app`; checked in the browser.

**Questions for the owner:**
- A. Which game options matter most? (plan: the list above)
- B. **Owner: hold off (2026-11-21).** Later project — lock-screen push notifications: an Apple push key (App Store
  Connect → Users and Access → Keys → Apple Push Notifications service, made by the Account Holder), the Capacitor push
  plugin in the app, a table of each phone's push token, and the server sending pushes (round invites first, then friend
  requests, trips, tournaments) respecting Settings → Notifications. Until then invites show in the app (card + badge).
- C. Tester tomorrow: push tonight's working version first (course search, Eagle Pointe, Play circle) and build this
  after? (plan: yes — this rebuild is too big to rush tonight)

## Play a round, round 3: double the hole, cleaner scoring + leaderboard, better Wolf picker (owner request 2026-11-21) — APPROVED + BUILT 2026-11-21 (A: the pull-up tab at the bottom holds hole-by-hole scoring, score entry, partner pick and Double bet; B: plan default — one double per hole, scorekeeper only)

**What the owner asked for:** a mid-round double toggle in the game settings that adds a "Double bet" button to double
the bet on a hole; hole-by-hole scoring more intuitive with slide scoring like the trip; a better-looking leaderboard
showing scores, money and what hole you're on — cleaner, simpler, less jumbled; a better Wolf partner picker.

**1. Mid-round doubles.** Game page: **"Allow doubles"** toggle (points games and Skins). When on, the scoring screen
shows a **Double bet** button on each hole; the scorekeeper taps it to double that hole (points / skins and their $),
tap again to undo. The hole shows a **×2** tag, and it stacks with birdies double / eagles triple (a doubled birdie = ×4).
Saved with the hole like the other game picks, so every phone sees it.
**2. Scoring screen.** Same scoring sheet as trips (Play already uses it), made easier: swipe left / right between holes,
bigger score boxes for each player, and the hole's game bits (Wolf pick, Double bet) in one tidy strip under the scores.
*See question A.*
**3. Leaderboard.** One clean card instead of today's standings + table: top line "**Hole 8 · thru 7**", then one row
per player — position, name, score to par (E / +2), and when there's a game its count (3 skins / +4 pts) and **money**
(+$15 green / −$5 red). Same card on the host's scoring sheet (short) and on friends' live view (full), with a
**Leaderboard | Scorecard** switch so the hole-by-hole table is one tap away instead of always on screen.
**4. Wolf picker.** A card for the hole: "**Cade is the Wolf**" (rotates as today), the other players as big buttons to
pick the partner, and a separate **Lone Wolf ×2** button; the pick shows clearly and can be changed until the next hole.

**Data:** no new tables — the double lives with the hole's game pick (`shared_round_picks`); `HoleInput.doubled`.
**Done looks like:** double a hole in Skins and Wolf and see points + $ double (tests); swipe between holes; the new
leaderboard on host and friend phones; Wolf pick in two taps; type check, lint, full tests; `npm run build:app`;
checked in the browser at phone width.

**Questions for the owner:**
- A. "Slide scoring like on trip": which part — (1) swiping left/right between holes, (2) a scroll wheel to pick each
  score instead of − / +, or (3) something else (a screenshot of the trip screen you like helps)?
- B. Doubles: one double per hole (plan), or allow re-doubling (×2, ×4…)? Only the scorekeeper can tap it (plan)?

**Added by the owner while building (2026-11-21):** scorecards don't show all 18 holes all the time — **tap a player's
name** on the leaderboard to open their scorecard (front / back nine: Par, Score, and a **$ row with what they won or
lost on each hole**, a P&L; `moneyByHole` in roundGames.ts). The always-on table is gone; friends see the leaderboard
first. Scoring in Play always uses the pull-up tab (`scoringViewOverride="slide"`), swipe left/right on the score boxes
to change holes (`swipeHoles`).

**Owner changes (2026-11-22):** the leaderboard is the trip's individual leaderboard (`GolfTripLeaderboard` look: POS ·
PLAYER · TOT · THRU, avatars, par colors) plus a **$** column (and SKINS / PTS for those games); tapping a name opens the
scorecard as two 9-hole rows with a $ row per hole. Leaderboard first on every phone; the scorekeeper's player list folds
into "N players · Manage". The bottom menu is hidden on /rounds/new so the scoring tab sits at the bottom
(`noBottomMenu`). "Allow doubles" starts on for points games. The Wolf pick is a list (one row per player, Lone Wolf
last), not pill buttons.
- **Owner (2026-11-22): no leaderboard inside the scoring tab** — only score entry, the Wolf pick and Double bet; the leaderboard is on the main screen.
- **Owner (2026-11-22):** Wolf picker is one horizontal row (players as columns split by thin lines, Lone Wolf last; no
  pills). A small **Next hole ›** under the par (plus the one at the bottom): tapping Next sends every player's score
  for that hole to the round, so the leaderboard updates (`onNextHole` → `finishHole`). A finished Wolf hole with no
  partner picked shows **red** in the hole chips (`holeAlert`). No THRU column on the leaderboard (everyone is on the same hole).
- **Owner (2026-11-22):** scorecards use fixed, equal hole columns so a card looks the same whatever's been scored and the
  nines line up (×2 in the corner); no PTS column on the leaderboard (SKINS stays for Skins); the small Next hole sits
  right under the score boxes.
- **Owner (2026-11-22):** scorecard score row — all numbers and shapes white: circle = birdie (double circle = eagle),
  square = bogey (double square = double bogey or worse), par plain.
  The leaderboard's TOT keeps red for under par (the trip leaderboard's colors).
- **Owner (2026-11-22):** Play's Card tab (in the scoring tab) drops the names + totals list under the table
  (`cardTotals={false}`); double circles / double squares are a thin second ring with a see-through gap (outline), the
  same on the Card tab and the leaderboard scorecard (no thick ring on the dark sheet).
- **Owner (2026-11-22):** no small Next hole button; the Next hole at the bottom of the scoring tab still sends every score.
- **Owner (2026-11-22):** a settings button (gear) top right of the round screen opens **Round settings**: the players
  (remove), Add players · Change game · End round (scorekeeper), the scoring tip, and Leave round on this phone. The main
  screen is the course, the leaderboard and the scoring tab.

**Build notes (2026-11-22):** built as specced, plus two fixes found while testing on screen: (1) OpenStreetMap matching no longer uses a bare club name that the course name already contains (`matchNames` in `providers/openStreetMap/provider.ts`) — at Pinehurst it tied with the resort outline and no GPS was attached; (2) MapLibre's background worker is served from `public/vendor/maplibre/` (`lib/platform/golfGps/loadMapLibre.ts`; a test keeps it in step with the installed version). `lib/platform/golfGps/loadGoogleMaps.ts` deleted (GPS maps no longer use Google). **Not done yet (owner steps):** run `supabase/golf_course_api_provider.sql` in Supabase (until then "Prepare GPS" / saving a course to the library fails in prod), and add `GOLF_COURSE_API_KEY` to Vercel env vars before deploying. Pre-existing unrelated test failure: accessPolicy COVERAGE wants rules for `PUT /api/account/links` and `PUT /api/account/preferences` (from commit e7a0411a).


## Cancel / leave a round: who can stop a scorecard (owner request 2026-11-22) — SPEC, AWAITING APPROVAL (nothing built)

**What it does / who uses it.** One clear way to stop a round on every scoring screen. The owner's rule:
**Play is player-led**: the golfer who started the round decides. **Trips, Tourneys and Leagues are organizer-led**: a
player who's been given a round (date, time, course, pairing) can't back out of it. They can leave the screen any time and
everything they entered is still there when they come back. Only the organizer can cancel or replace a player's round
(a no-show, for example).

**Today (checked 2026-11-22):**
- Play: back arrow keeps the round; "Discard round" (solo, phone only); host "End round" (ends for everyone, nothing
  saved to profiles, but the round's scores stay in the database); "Leave round on this phone". Spread across screens,
  different names.
- Trips: scores save hole by hole; no cancel. Organizer can remove a member from the trip and decide corrections.
- Tourneys: no player cancel. Organizer can change the tee sheet (pairings) and end the whole tourney.
- Leagues: no player cancel. Organizer can change groups and end the whole league.
- Nobody can mark one player's round as a no-show or put a replacement player in.

**1. Play (player-led).** Round settings (the gear) gets one **Cancel round** button for the golfer who started the round
(the host). It opens two choices:
- **Save & exit**: leaves the screen; the round stays open on Play's home ("Finish your round") with every score kept.
- **Delete round**: asks "Delete this round? Every score in it is erased for everyone in it. This can't be undone." Then
  the round and all its scores are erased from the database for everyone (invited players and guests included), and the
  phone's copy is cleared. Nothing is saved to any profile.
- Invited players (not the host) only get **Leave round**: they drop out and their scores stay in the host's round.
- This replaces today's separate Discard round / End round buttons, so there's one place with one set of names.

**2. Trips, Tourneys, Leagues (organizer-led).**
- **Players:** no Cancel or Delete. The back arrow and leaving the trip/tourney/league screen keep everything (it's already
  saved hole by hole). Coming back opens the same card where they left off.
- **Organizer, per player per round:** a new **Manage player's round** choice (in each feature's organizer settings,
  next to that round's players):
  - **Mark no-show**: that player's round for that day is cancelled. Their scores for it are erased, they drop off that
    round's leaderboard, the card can't be scored, and nothing goes to their profile. Asks to confirm first.
  - **Replace player**: pick another member (or, in tourneys/leagues, another player in the event) to take that
    pairing/tee time/slot. The old player's scores for that round are erased; the new player starts a blank card.
  - **Undo no-show**: only before the round is over; the player gets a blank card back.
- Every no-show / replace is logged (who, when, which round) and shows in the event's activity, so players can see what
  happened.

**3. After a card is submitted:** no Cancel, no Delete, no no-show. A submitted card is changed only through the existing
corrections (trips) or by removing the round from your profile.

**Data (Supabase):**
- Play: a delete function for a shared round (host only) that removes the round and its scores.
- Trips / Tourneys / Leagues: one new SQL file (`supabase/round_no_shows.sql`): a small no-show / replacement record per
  event + round + player, organizer-only functions to mark / undo / replace, and leaderboards that skip no-show players.
  Must be run in Supabase before it works live.

**Out of scope:** players asking the organizer to be excused (a request button). Refunds or game money changes for a
no-show. Changing anything about how submitted rounds count toward the handicap.

**Done =**
- Play: Save & exit keeps the round; Delete erases it for everyone, with a warning; invited players can only leave.
- Trips/Tourneys/Leagues: a player has no way to cancel, and their scores are always there when they come back.
- The organizer can mark a no-show, undo it, or replace a player for one round; leaderboards update; it's logged.
- Players can't call the organizer-only functions (tested against Postgres).
- Each new screen state is added as Conditionals in the /dev simulator (Play / Golf Trips / Tourneys / Leagues → Active).
- The full test suite, typecheck and build pass.

**Progress (2026-11-22): Part 1 (Play) BUILT, uncommitted. To run in Supabase: `supabase/shared_round_delete.sql`.**
- Database: `delete_shared_round` (host only, live rounds only; the round and every score, guest score, pick and invite go
  with it) and `leave_shared_round` (a player who isn't the host drops out; scores already in the round stay). Tested
  against Postgres (`lib/platform/sharedRoundDeleteDatabase.test.ts`, 3 tests).
- Server: `/api/rounds/shared/<id>` takes `delete` and `leave`.
- Screen (`components/platform/PlayRound.tsx`): one `CancelRound` (Save & exit / Delete round / Keep playing) for the host
  in Round settings and on a solo round; it replaces End round and Discard round. Players get Leave round (drop out);
  until the SQL is run, Leave falls back to leaving on this phone.
- Simulator: Play → Active → "Round · Cancel round (host)" (`/dev/round?view=cancel`) and "Round · Leave round (player)".
- Not built yet: Part 2 (Trips / Tourneys / Leagues: organizer no-show / replace / undo, `supabase/round_no_shows.sql`).

---

### Simulator: Apple Watch + CarPlay devices (owner request 2026-11-22)

**What it does.** Adds new choices to the /dev simulator's **Device → Preset** list, so any screen can be previewed on an
Apple Watch or a car screen. Dev only; nothing in the real app changes.

**New presets.**
- **Apple Watch (46mm)** — 208 × 248 screen, rounded watch corners, no notch, no keyboard.
- **CarPlay · Full screen** — a wide car screen (800 × 480). A pretend CarPlay side bar (clock + app icons, 80 px) is
  drawn on the left; our app fills the rest (720 × 480).
- **CarPlay · Dashboard · top card** and **· bottom card** — the split view where CarPlay shows a few apps at once.
  Same car screen with the side bar and a pretend map filling the big left area. The right column is two stacked cards;
  our app is one of them (300 × 237) and a pretend Now Playing card is the other. (Changed 2026-11-22 on owner's note:
  an app never gets the whole right column.)

**Rules.** The side bar and the map are drawings only (not tappable app parts). The width/height boxes show our app's
area. The phone keyboard and the camera cut-out don't show on these devices. The smallest allowed custom size drops to
160 × 160 so the watch fits.

**Files.** `lib/dev/simulator.ts` (the device list), `components/dev/DevSimulator.tsx` + `DevSimulator.module.css`
(the watch / car frames).

**Out of scope.** Making any screen actually look good on a watch or car (that's separate work per screen), real
Apple Watch or CarPlay apps.

**Done =** each new preset shows in the list; picking it shows the right frame and size with a page loaded inside;
switching back to an iPhone still works; typecheck + lint pass; checked in the browser.

**Progress (2026-11-22): BUILT, uncommitted.** All presets checked in the browser (watch, CarPlay full screen,
CarPlay Dashboard top + bottom card) with the Golf Trip Home loaded inside, and switching back to iPhone 17 Pro works. On a narrow
browser window the wide car screen runs off to the right; scroll sideways to see all of it (same as the desktop preset).
Typecheck clean; `lib/dev/simulator.test.ts` 29/29 pass.

### Simulator: one Device section for every view (owner request 2026-11-22)

**What it does.** The left **Device** section becomes the one place to pick how a screen is viewed. The size switches at
the top of the simulator ("Website desktop / Website mobile" on Website pages, "Website desktop / Website mobile / App"
on The Maroon Live pages) go away; Light mode / Dark mode stays at the top.

**The Device section.**
1. **View** — App · Mobile website · Desktop · TV · CarPlay · Apple Watch.
2. A second choice shows only when the view has options:
   - **App** and **Mobile website** → the phone list (iPhone 16 … 17 Pro Max, Google Pixel 9 / 9 Pro).
   - **CarPlay** → Full screen · Dashboard top card · Dashboard bottom card.
   - Desktop, TV and Apple Watch have no second choice.
3. Width / height, display scale, keyboard and safe-area testing stay as they are below it.

**How each view behaves.**
- **App:** the phone with its status bar / home-bar space, camera cut-out and keyboard (today's normal phone preview).
- **Mobile website:** the same phone size as a web browser, so no app status-bar space (what "Website mobile" does today).
- **Desktop:** 1440 × 900 (what "Website desktop" does today).
- **TV:** new 1920 × 1080 TV frame. The Maroon Live's TV mode pages open in it.
- **CarPlay / Apple Watch:** the frames built earlier today.
- On The Maroon Live pages, App / Mobile website / Desktop also tell the page which version to draw, the same as the old
  top switch.
- **Your pick stays when you change pages.** A page that only exists in one view (e.g. TV mode boards) switches to it.

**Files.** `components/dev/DevSimulator.tsx` + `.module.css`, `lib/dev/simulator.ts` (views + TV preset),
`lib/dev/simulator.test.ts`.

**Out of scope.** Redesigning any screen for TV / car / watch.

**Done =** every view and option above opens with a page loaded; Website and The Maroon Live pages still switch between
their versions using the Device section; the top switches are gone; typecheck + simulator tests pass; checked in the
browser.

**Progress (2026-11-22): BUILT, uncommitted.** Checked in the browser: App, Mobile website, Desktop, TV, CarPlay (Full
screen / Dashboard top / bottom card) and Apple Watch on Golf Trip Home; The Maroon Live directory switches between its
App / Mobile website / Desktop versions from the View; a TV mode board switches to TV and leaving it puts the earlier view
back; Website landing page at Mobile website and Desktop. The top switches are gone. Typecheck clean; simulator tests
30/30 (new: view options + Maroon Live version per view). The custom width box now goes up to 2000 px for TV.


## Feature: Simulators group + Scoring Simulator (owner request 2026-11-22) — APPROVED; base + Play BUILT 2026-11-23 (uncommitted)

Full design: `docs/superpowers/specs/2026-11-22-simulators-scoring-design.md`.
- **What / who:** a new **Simulators** group in `/dev`. Its first simulator is **Scoring**: pretend phones side by side, each
  running the real app signed in as a different pretend person, so the owner can rehearse a whole round (Play, Trip,
  Tourney, League) before anyone uses scoring for real. Later simulators (Sign-up, Trip / Tourney / League onboarding) go
  in the same group on the same base.
- **Tech:** `npm run sim` starts a second local copy of the app (`next dev`, own build folder `.next-sim`) wired to
  `scripts/fake-supabase.mjs` (every real SQL file in an in-memory Postgres) and a small front door that signs each phone
  in (`<person>.localhost:3005`), resets, logs and runs checks. No Docker, no real database, nothing in production.
- **Pages:** `/dev` → Simulators → Scoring (dev only).
- **Data:** in memory only (PGlite), seeded per scenario through the real database functions, and reset from a snapshot.
- **Third-party:** none (emails and pushes are logged, not sent).
- **Done =** see the design doc's "Done =". Every scenario plays start to finish on the real screens, with the checks
  green (card linked, saved, locked, on the profile once, handicap) and no unsupported calls.

**Progress (2026-11-23, plain English):**
- `npm run sim` starts the pretend database (port 3007), a second copy of the app (3006, build folder `.next-sim`) and the front door (3005). It prints "Simulator ready" once the app answers, refuses to start if a port is busy, and can never reach a real Supabase (hard guard).
- To use it: run normal `npm run dev` (3001), open localhost:3001/dev, then Simulators, then Scoring. Scenarios built: Play: solo; Play: with friends (Cam host, Cade joined, Jake invited and starts on Home to accept, guest Uncle Rob, Skins); Play: tee with no rating.
- Each phone is an iframe on `<person>.localhost:3005`; the front door signs each one in by itself (browser cookie rules for framed pages block normal cookies). Each phone has an address bar and Back. There is Reset (about 1 second), Refresh all phones, Checks (linked, saved, ended/locked, on the profile once, handicap per player, guest, deleted) and a What happened log (red = failed or unsupported).
- `npm run test:sim` plays every Play scenario through the real routes automatically (play-solo, play-friends, play-unrated, play-solo delete). All green, no app bugs found.
- Not built yet: Trip, Tourney and League scenarios (next plans), the Sign-up and Onboarding simulators, and the "Fill rest of holes" helper.
- Files: `scripts/sim/`, `lib/dev/sim/`, `scripts/fake-supabase.mjs` (+ `.d.mts`), `app/dev/simulators/scoring/`, `components/dev/simulators/`, `scripts/test-sim-play.ts`. `tsconfig.json` got two `.next-sim` include lines so `next dev` stops editing it.

## Standard search look: every search list looks like Friends search (owner request 2026-11-22) — APPROVED + BUILT 2026-11-22 (uncommitted)

**What:** One search look for the whole app, copied from the Friends / user search page (`components/profile/ProfileSearch.tsx`). Course search is first. Every other search moves over later, one at a time, only when the owner asks.

**The standard (taken from Friends search as it is today):**
- **Full screen, solid maroon.** Our font (Spectral) throughout.
- **Top bar stays put while the list scrolls:**
  - Back arrow
  - A rounded grey-tint search box with a magnifier icon
  - "Cancel" on the right, shown only while something is typed
- **Tabs (optional):** an underlined row under the bar. The picked tab is underlined in gold.
- **Rows:**
  - 48px picture on the left (a person's gold-ring avatar; for things that aren't people, a 48px round icon in the same spot)
  - A bold top line and a grey second line
  - An optional button on the right
  - No cards or borders; plain rows on maroon, each at least 64px tall
- **Before typing:** a "Recent" list (things you opened before, on this phone only, with "Clear all" and an × on each). If there's nothing recent, one grey hint line instead.
- **While typing:** search starts at 2 letters. The screen shows "Searching…", then the results, or "No results for '…'".
- **Errors:** a red bar at the top.
- **Shared code:** the bar, the tabs, the row and the messages become one shared piece (`components/search/`). Friends search switches to that shared piece with no visible change.

**Course search under the new look:**
- **Explore → Courses:** the inline cream search box becomes a tap target. Tapping it pulls up the full-screen maroon search page.
- **Each course row:**
  - A 48px round flag icon
  - Bold course name
  - Grey "City, ST · Par 72"
  - A chevron on the right
- **Recent courses:** shows courses you opened before (up to 8, on this phone).
- **Credit line:** "GolfCourseAPI" stays in small grey text under the results (the API's terms ask for it).
- **Tapping a course:** opens its preview, the same as today. Back returns to the search with your words still typed.
- **Play a round → pick a course:** uses the same full-screen search. Tapping a course picks it, the same as today.
- **The Create-a-trip course picker** (`TripScheduleCoursePicker`) is left alone for now. It's a drop-down inside a form, so it moves over later only if the owner says so.

**Not in this task:** the other searches (Live directory, tournament search, trip chat, Play-a-round invite, Compare rings, Find golfers) move over later, one per request.

**Data / services:** no change. Same `/api/courses/search`, same GolfCourseAPI, no new database tables. Recent courses are kept in this phone's browser storage only.

**Done looks like:**
1. Course search looks like Friends search on a phone: maroon, the same bar, the same rows, Recent.
2. Friends search looks exactly as it does today.
3. Search, open, back, Recent, clear, no results and the error message all work.
4. Play a round still picks a course.
5. The tests pass, and it's checked in the browser at phone width.

**Build notes (2026-11-22):**
- **Shared pieces:**
  - `components/search/Search.module.css` holds the standard styles.
  - `components/search/SearchBar.tsx` is the bar.
  - `components/search/recents.ts` handles Recent (it saves the moment you tap, because the screen closes in that same tap).
- **Friends search:** `ProfileSearch.module.css` now `composes` the shared classes, with no visible change. Its own buttons and badges stay in that file.
- **Course search:**
  - New `components/platform/CourseSearchScreen.tsx`.
  - Explore → Courses (`ExploreCourseSearch.tsx`) opens it on top of the page.
  - The Tournament / League "Add a round" (`AddRound` in `CodeTournamentCreate.tsx`) uses it as the whole page.
  - `CourseResult` and `place` moved there; they're re-exported from `ExploreCourseSearch`.
- **Par:** results show "Par 72" only when the search reply has it. GolfCourseAPI's search doesn't, so its rows show the city only.
- **Checked** at 390px: bar, 64px rows, Recent save / remove / Clear, no results, Back keeps the words, Back closes and scrolling works again, no sideways scroll, no console errors. Friends search looks the same. `/leagues/new` opens the new search.

- **Owner (2026-11-22):** the invite code card moves from under the leaderboard into Round settings (gear).
- **Fix (2026-11-22):** in the iPhone app the bottom menu still showed on Play (the app's address is /rounds/new/), covering the scoring tab; the hide rule now ignores an ending "/".
- **Owner (2026-11-22): playing order in Round settings** for games where order matters (Wolf: who's the Wolf each hole;
  Sixes: partner rotation) — **Randomize**, or ↑ / ↓ to set it by hand (`setup.playerOrder`, profile + guest ids). It
  can change until the first hole is scored, then it's set (so earlier Wolf picks keep their meaning).

## Play a round, round 4: on/off pill toggles + side games (greenies, longest drive, closest to the pin) (owner request 2026-11-22) — APPROVED + BUILT 2026-11-22 (A: from each other player; B: the group decides; C: both allowed)

**What the owner asked for:** every yes/no on the build screens is an on/off pill toggle instead of a checkbox; the build
screen can add greenies, longest drive and closest to the pin, each with a small money value for whoever wins it;
greenies show a small card under the Wolf card on the scoring tab with the group's names and a carryover option;
longest drive and closest to the pin let you pick which holes they're on.

**1. Pill toggles.** Every switch on the round-building pages (Track stats, Count toward handicap, Birdies double,
Eagles triple, Carryovers, Allow doubles, Use handicaps, Automatic presses, the new side games) becomes an on/off pill
(gold when on, grey when off) instead of a checkbox. Same look in Round settings.
**2. Side games — Game page, a "Side games" section** (works with or without a main game):
   - **Greenies** (toggle) + **$ per greenie**. On every **par 3**, the scoring tab shows a small **Greenie** card under
     the Wolf card: the group's names to tap who won it, plus **Carry over** (nobody got it → its value adds to the next
     par 3's greenie).
   - **Longest drive** (toggle) + **$** + **which holes** (tap hole numbers 1–18; par 4s and 5s suggested). On those holes a
     small **Longest drive** card with the names.
   - **Closest to the pin** (toggle) + **$** + **which holes** (par 3s suggested). On those holes a small **Closest to the
     pin** card with the names.
   - Only the scorekeeper taps the winners (saved with the hole like the Wolf pick, so every phone sees it).
**3. Money.** The winner collects the value **from each other player** (5 players, $5 greenie → +$20 / −$5 each), the same
way the main game's money works. It's added into the leaderboard's **$** column and each player's scorecard **$** row
for that hole. A carried greenie is worth its value × the number of par 3s it carried.
**4. Review page** lists the side games and their values.

**Data:** no new tables — side games live in the round setup (`sideGames`) and winners with the hole's picks.
**Done looks like:** pill toggles on every build page; greenies with carryover, longest drive and closest to the pin on
chosen holes; winners tapped on the scoring tab; money in the leaderboard and P&L rows (tests for the money and
carryover); type check, lint, tests; `npm run build:app`; checked in the browser.

**Questions for the owner:**
- A. Money: the winner gets the value from **each** other player (plan), or the value is split from the group's pot?
- B. Greenie rule: just tap whoever won it (plan — the group decides), or only offer it to someone who hit the green
  in one and made par or better?
- C. Can a hole have both a greenie and closest to the pin (par 3s), or does picking greenies replace closest to the pin there? (plan: both allowed)
- **Superseded 2026-11-23 (owner: "stick with Cade's") — see "Cancel / leave a round".** ~~Owner (2026-11-22): Delete round replaces End round and Leave round on this phone.~~ In Round settings the
  scorekeeper has one red **Delete round** button (confirm first): the round is deleted for every player and from the
  database (its players, scores, game picks, guest scores and invite code go with it — `deleteSharedRound`). Friends
  don't get the button (so nobody but the scorekeeper can wipe a round); when it's deleted their phone says so with
  Back to Play. After deleting, the scorekeeper goes to the Play home screen.
- **Owner (2026-11-22): Round complete pop-up.** After the scorekeeper's Next on the last hole, a pop-up shows the final
  leaderboard (scores, to par, game count, money; "Final") with **Save & exit round** (saves the scorekeeper's card and
  every joined player's round, then Play home) and Keep editing.
- **Owner (2026-11-22): simulator sample "Round complete (sample)"** (Play → Active, `/dev/round-complete`): the pop-up on
  a made-up finished round (4 players, Skins $5, greenies $2), nothing saved. The pop-up is `RoundCompleteSheet`, shared
  with the real round.
- **Owner (2026-11-22): Round complete is a hole-by-hole card, few words.** The course name, then everyone's scores hole by
  hole (front nine + Out, back nine + In), ending with each player's **Tot** and **$** (best money first); buttons
  **Save & exit** and **Back**.
- **Owner (2026-11-22): Round complete layout = like the Card tab** — holes down the side (1–18 with Par), one column per
  player (best money first), Out / In rows, then **Tot** and **$** at the bottom.
- **Owner (2026-11-22): Round complete = swipe between players**, each a normal scorecard (front / back nine with Par,
  Score and $ per hole), name + total + to par + money on top, dots underneath; best money first. Everyone in a round
  shows by first name — the scorekeeper too, instead of "You".

## Fix: an unfinished account never reaches the app (owner report 2026-11-22)

**What happened:** a new tester got into the app with sign-up not finished; trying to create a trip led to an old
"set up your profile" screen and a loop. **Rule (owner): the sign-up steps are the only place a profile is made — that
should never happen.**
**Fix (iPhone app):** whenever a signed-in account changes screen, the app asks the server where it is
(GET /api/account/onboarding); if sign-up isn't finished (password, name + username, birthday, terms / settings) it goes
straight to that step (`unfinishedRedirect`, lib/account/onboardingRoutes.ts) — before any tab, Create a trip or Play.
Once the server says Active, it stops checking (starts again if someone else signs in). The Profile tab's old setup form
is gone in the app: no profile → back to sign-up. The website isn't changed (its onboarding pages sit behind the
MAROON_V2_ONBOARDING switch).

## Feature: Simulator Studio — build your own rehearsal, phones play themselves (owner request 2026-11-23) — APPROVED; Phase 1 (Play) BUILT 2026-11-24 (uncommitted)

Full design: `docs/superpowers/specs/2026-11-23-simulator-studio-design.md`. Changes the Scoring Simulator's page; keeps its engine (`npm run sim`, fake Supabase, front door, Reset, checks, log).

- **What / who:** the owner (dev only) builds a pretend Play round (Phase 1: 1–4 players, named, host, sample course, Skins/none, guest) and later a Trip (Phase 2: 4–8 players, trip name/location, matches/individual, organizer), presses Create, and the real phones **play themselves** step by step (taps and typing on the real screens) while the instructions show on the left. He can take over any phone any time.
- **Layout:** left = setup → steps (Next / Play all / Pause / speed / fast-forward) → Checks + log; right = phones only, scaled to fit with no scrolling (1 big, 2 side by side, 4 = 2×2, 8 = 4×2); name and role under each phone.
- **Tech:** the front door adds a small driver script to phone pages (simulator only) that the left panel controls by postMessage; steps are generated from the setup; scores from a seeded random generator; sample courses seeded into the fake course library.
- **No faked results:** a step that can't find its button stops in red. No sim UI inside phone screens.
- **Data:** in-memory only (fake Supabase); nothing in Supabase prod.
- **Done (Phase 1):** a 4-ball created in the form plays start → invites → accepts → 18 holes → submit on the real screens with all checks green; take-over works; resize keeps all phones visible; tests (layout math, step generation, driver actions, custom seed, one Playwright end-to-end run) + full suite + type check pass; checked in Chrome.

**Owner decision (2026-11-23): keep Cade's "Cancel / leave a round"** — the scorekeeper's Cancel round → Save & exit /
Delete round / Keep playing, and friends' Leave round — instead of the Delete-round-only version. Needs
`supabase/shared_round_delete.sql` run in Supabase for Delete round and Leave round to work.

## Feature: Colour schemes in Settings → Appearance (owner request 2026-11-23) — APPROVED 2026-11-23 (A: saved on the account; B: Step 1 first). Step 1 BUILT 2026-11-23, uncommitted — re-run `supabase/profile_preferences.sql` in Supabase to add `color_scheme`

**What / who:** every user can pick the app's colours. Settings → Appearance gets a **Colour scheme** row under the
Dark mode switch: 7 round swatches, tap one and the whole app recolours straight away. Dark mode still works with every
scheme (Dark = the scheme's deep colour fills the pages; Light = cream pages with the scheme's colour on buttons and
accents — exactly how Maroon works today).

| Scheme | Main (deep) | Background | Accent |
|---|---|---|---|
| **The Maroon** (default, unchanged) | `#500001` | `#f7f4ee` | `#d6a75c` gold |
| **Clubhouse Green** | `#0b4d2c` | `#f6f3ea` | `#e8c547` yellow |
| **Links Navy** | `#14213d` | `#f4f1ea` | `#b33a3a` brick red |
| **Desert Resort** | `#b5562f` terracotta | `#faf3e8` | `#2f7d7a` teal |
| **Rivalry Cup** | `#1d3b6e` | `#ffffff` | `#c8102e` red |
| **Midnight** | `#0f1115` | `#eef0f3` (cool grey; dark pages come from the deep colour) | `#c9a86e` gold |
| **Stone** | `#2b2a27` | `#faf9f6` | `#8a7f6a` taupe |

**How it works (tech):**
- New `lib/theme/colorSchemes.ts`: the 7 schemes (id, name, swatch, and a full ramp for each — deep ×17 shades, accent
  ×6, background ×4) + `applyScheme()`. Saved **on this device** in a `scheme` cookie, same as Dark mode, so the right
  colours show from the first paint (website and iPhone app).
- `app/layout.tsx` sets `<html data-scheme="green">` etc. from the cookie (nothing set = Maroon).
- `app/globals.css`: one block per scheme that swaps the shared colour tokens the app already uses — the `maroon-*`,
  `gold-*`, `cream-*` ramps, the `--brand-*` maroons and the dark-mode `--lm-bg-*` maroons. About 3,200 colour uses
  already go through these tokens, so most of the app follows automatically.
- `AppearanceSetting.tsx`: adds the swatch row.

**Honest gap:** about 2,000 colours are still typed straight into individual screens (raw `#hex` / `rgba`). Those stay
maroon after Step 1. **Step 2** goes screen by screen (main tabs first: Home, Golf Trips, Play, Profile, Settings,
bottom menu) and points the maroon ones at the tokens. Step 2 is reviewed in the simulator and approved separately.

**Not changed by the scheme:**
- A tournament's or trip's own colours, and team colours (Team Maroon vs Team White).
- Golf score colours (red under par, etc.).
- The public Maroon tournament website and Admin Center.
- The app icon and splash screen.

**Done looks like:** pick each scheme in Settings → the app recolours immediately and is still set after a reload, on
the website and in the iPhone app (`build:app`); works in both Dark and Light; Maroon looks exactly like today; text
stays readable (contrast test for each scheme); tests, type check, lint and build pass; checked on screen in the simulator.

**Open owner decisions:**
- A. Save the choice **on this device** (recommended, matches Dark mode) or **on the account** (follows you to other phones; needs a SQL change).
- B. Build Step 1 now and Step 2 after you've seen it (recommended), or both together.

**Step 1 as built (2026-11-23):**
- Saved on the account: `profile_preferences.color_scheme` (+ `{ colorScheme }` in `set_my_preference`); GET
  `/api/account/preferences` returns it. The `scheme` cookie is this device's copy for the first paint; the website
  (`ColorSchemeSync` in `app/layout.tsx`) and the app (`AppShell`, once signed in) check the account and follow it.
  Until the SQL is re-run, everything else in Settings works and the colour row saves fail with "These settings aren't
  switched on yet."
- `app/color-schemes.css` is generated (`npm run build:schemes`) from `app/globals.css`: each token keeps its lightness
  and takes the scheme's hue, so readability matches The Maroon. A test fails if the file is out of date.
- Colour row shows only when signed in (it needs the account).


## Simulator: every Play-a-round game mid round (owner request 2026-11-24) — APPROVED 2026-11-24 with A (Round complete per game) and B (Golf Trip → Games) both in; BUILT 2026-11-24 (uncommitted)

**What / who:** dev only, for the owner. In the /dev simulator, **Play → Active → Round (sample)** (`/dev/round`) gets
Conditionals so every game in `lib/platform/roundGames.ts` can be seen part way through a round, on the real round
screens (standings card, the pull-up Scoring tab with that game's per-hole picks). Today the page is Skins only.

**Conditionals (side panel), each its own section:**
- **Game:** all 17: Stroke Play, Stableford, Match Play, Nassau, Best Ball, Skins, Wolf, Vegas, Daytona, Bingo Bango
  Bongo, Nines, Sixes, Snake, Scramble, Shamble, Alternate Shot, Chapman.
- **Players:** only the group sizes that game allows (e.g. Nines = 3, Daytona = 5, Match Play = 2 or 4); picking a game
  jumps to its first allowed size.
- **Where in the round:** Early (thru 3) · Halfway (thru 9) · Late (thru 15) · Last hole to play (thru 17).
- **Options** (only the ones the game has): Net or Gross · Birdies double / Eagles triple · Money on (sample $ stake) ·
  Hole doubled · Skins carry-overs on / off · Nassau auto-press · Side games (greenies, longest drive, closest to the pin).
- **You are:** Host (scorekeeper) or Player.

**Sample scores:** made up but fixed (same picks = same screen), chosen so each game shows its interesting moment:
a skins carry-over, a Nassau press, Wolf / Daytona / Bingo Bango Bongo / Snake picks filled in on played holes, a
tight match ("1 UP"), a Vegas birdie flip. Teams filled in for team games. Scores entered on the page still work and
are forgotten on reload, as today.

**Tech:** Conditionals in `lib/dev/simulatorRoutes.ts` pass `game=`, `players=`, `thru=` and option flags to
`/dev/round`'s address; `components/dev/DevRoundPreview.tsx` reads them and builds the game config + sample scores
from a new `lib/dev/sampleRoundGames.ts`. The real round components and scoring rules are reused unchanged. The
existing Cancel round / Leave round pages keep working.

**Not in this step:** any change to the real app. (Round complete and Golf Trip → Games were added by the owner, see A / B.)

**Done looks like:** every game × allowed player count × moment shows in the simulator without errors, with standings
that match the scoring rules (test that each sample scores with `scoreGame` and shows its moment); options that don't
apply to a game are hidden; typecheck, lint and tests pass; checked on screen in the simulator.

**Open owner decisions:**
- A. Also add **Round complete** for each game (the swipe-between-players end screen)? Recommended: yes, as a second step.
- B. Also cover **Golf Trip → Games** (games inside a trip round)? Recommended: later, separate step.

**As built (2026-11-24):**
- **Play → Active → "Games mid round":** one page per game (`/dev/round?game=<id>`). It shows the **real** round-with-friends
  screen (`SharedRoundScreen` in `components/platform/PlayRound.tsx`) on a made-up round held in memory: the screen's
  reads, saves and Save & exit go to the sample instead of the server (`SharedRoundSourceProvider`; the real app still
  uses the server, unchanged). Conditionals: Players (only the sizes the game allows; starts on 4 when it can), Where in
  the round (thru 3 / 9 / 15 / 17, **Round complete** = the Round complete pop-up for the scorekeeper, "Round ended" for a
  player), and only the options that game has (Scoring, Birdies, Money, Double bet, Carry-overs, Auto-press, Side games),
  You are (Scorekeeper / Player watching). The scorekeeper's phone has its card, so Scoring opens on the hole being played.
- **Golf Trip → Golf → Games:** new Conditionals "Sample game" (one game at a time) and "Sample game setup" (Started /
  Not started yet). Picks follow the holes the group has scored, so Live round / End of round / Trip complete each show
  the game right (a finished game moves to the Settled tab).
- **Simulator fix:** pages whose address has a "?" (these, and the existing Cancel / Leave round pages) now stay picked
  and load their own address (`simulatorPageForLocation`, the bridge's navigate, `isSimulatorPath`).
- **Found, not changed:** Nassau, Match Play and other games with no per-hole pick show an empty box in Scoring (the
  real app does this too). The old Round (sample) page logs a server-render error from the invite code card.

**Progress (Phase 1, Play) — BUILT 2026-11-24 (uncommitted):**
- **How to use:** run `npm run dev` (port 3001) and `npm run sim`, open `/dev` then Simulators then Scoring then Setup. Pick players 1–4 with names, the host, a sample course and tee, the game (None or Skins), whether there is a guest, and a seed. Press Create, then Next / Play all / Pause / Skip, change the speed, or fast-forward. Tap any phone to take it over yourself. If a step cannot find its button it stops in red (nothing is faked).
- **Phones:** they fit the area (1, 2, 3, 2×2, 3×2, 4×2). Each screen shows only the app, with the name and role under each phone.
- **Sample courses:** Stevens Park (real rating), Tenison Park Glen (sample values), Sample Municipal (no rating).
- **The seed:** the same seed always plays the same round.
- **Tests:** `npm run test:sim` now includes the driver tests and `scripts/test-sim-studio.ts` (a 4-ball plays itself on its own test ports 3025–3027). Green.
- **Real app bug found, NOT fixed (owner decision pending):** in Play, the host's Submit & Save does not wait for the last hole's score sends. A fast submit can leave a player's round off their profile (Jake showed 0).
- **Other app observations (not changed):** account search hides errors as "No Maroon accounts match"; players with the same first name get identical stepper labels; the Track stats switch label is missing a space; "Pick up where I left off" can reopen on an earlier hole.
- **Small inert hooks added to real components:** `data-sim` hole-number (GolfTripScoring), game-<id> and track-stats-on/off (PlayRound).
- **Start script:** `scripts/sim/start.ts` now accepts SIM_DOOR_PORT, SIM_APP_PORT, SIM_FAKE_PORT and SIM_BUILD_DIR (defaults unchanged). `.next-sim-alt` is the test build folder.
- **Not yet:** Phase 2 (Trip, 4–8 players, organizer), Tourneys and Leagues; the Chrome walk-through by the controller is pending (needs ports 3005–3007 free).

## Feature: The Maroon native app with Expo (React Native) — Step 1: bare app on the owner's phone (owner request 2026-11-24) — APPROVED + BUILT + PHONE-CHECKED 2026-11-24 (owner: sign in, Profile name, sign out, stays signed in, wrong password all OK in Expo Go; Expo Go on a real iPhone needs the same Expo account signed in on the phone and in `npx expo login`)

**Why.** Owner wants the phone app to feel perfectly smooth. The Capacitor app shows web pages inside the app, so it never feels fully native. Owner picked (2026-11-24) "Option 2": rebuild the **screens** natively with Expo (React Native), keep all the TypeScript logic, the Supabase database and the server. One codebase still makes iPhone + Android. The Capacitor app keeps shipping on TestFlight until the Expo app replaces it, area by area. The Apple Watch app stays Swift (designed in the /dev simulator first).

**Who uses it.** The owner, testing on their iPhone through the **Expo Go** app (installed 2026-11-24). Nobody else yet.

**Tech stack.**
- **New:** a `mobile/` top-level folder (owner said yes 2026-11-24) holding its own Expo project: Expo (current SDK, the version Expo Go supports), Expo Router (screens = files), TypeScript, `expo-secure-store` (login saved encrypted in the iPhone Keychain), `@supabase/supabase-js`.
- **Existing, unchanged:** the Next.js server at `https://themaroon.site`, Supabase, the `/api/app/*` routes, which already accept the app login (`Authorization: Bearer <token>`, `lib/supabase/requestIdentity.ts`).
- **No new services in Step 1.** An expo.dev account and EAS Build (cloud iPhone builds → TestFlight) come in a later step.
- Website, Capacitor app, `ios/`, `android/` and the TestFlight workflow are not touched.

**Screens in Step 1.**
1. **Sign in:** email + password (same Supabase login as today). Wrong password / no internet show a plain message. Sign-up, forgot-password and Google/Apple come later; Step 1 uses an existing account.
2. **Bottom tabs**, same five as today: Play · Golf Trips · Profile · Tourneys · Leagues, maroon + cream, Spectral font.
3. **Profile tab** loads `GET /api/app/profile` with the saved login and shows your name and username, which proves the app reaches the real server as you.
4. Other tabs show "Coming soon" for now. A **Sign out** button clears the saved login.

**Data.** Nothing new is stored. The login session lives only in the phone's Keychain. Supabase URL + public (anon) key are read from `mobile/.env` (same values as the website's `SUPABASE_URL` / `SUPABASE_ANON_KEY`; `.env` never committed; `mobile/.env.example` is the template). The server address is `https://www.themaroon.site`: the bare domain redirects there and a redirect drops the login header.

**How the owner runs it.** `cd mobile`, then `npx expo start --tunnel`, then scan the QR code with the iPhone camera, and it opens in Expo Go. Changes show in a second or two.

**Done when.** On the owner's iPhone: the app opens in Expo Go → sign in with a real account → five tabs → Profile shows their real name → sign out returns to Sign in → reopening the app keeps them signed in. A wrong password shows a message, not a crash. Type check passes in `mobile/`; the website's own tests/type check still pass (nothing outside `mobile/` changed except this spec, `.gitignore` if needed, and the root `tsconfig`/lint ignoring `mobile/`).

**Next steps (separate specs, one at a time).** Step 2: shared logic (move pure `lib/` code both apps use, or import it). Step 3+: rebuild areas one at a time: Play → Golf Trips → Scoring → Profile → Tourneys → Leagues. Then EAS Build → TestFlight, then Android. Apple Watch simulator screens run alongside.

## Feature: Insights — the stats dashboard on the website (owner request 2026-11-24) — SPEC, AWAITING APPROVAL (nothing built)

**What it is:** a stats dashboard for The Maroon golfers on the website, made for a computer screen. You log in on the web
and see your own stats, look up other golfers and compare stats, and scroll a feed of rounds. It is one extra feature, a
bigger place to see the same numbers the app has. Later it will hold deeper stats like strokes gained.
This is the first real feature on the website. The owner approved that on purpose (2026-11-24), so the 2026-10-19
"web = marketing + log in + admin" rule still covers everything else.

**Who uses it:** any logged-in Maroon account. There is no Insights page for people who aren't logged in.

**Where the numbers come from (no new tables):** the one saved round per account (`player_rounds`). Every hole already
has strokes and par, plus putts, fairway and green when "Track stats" was on. We read it through the existing
`list_profile_rounds` reader, which already follows the Public/Private setting. Nothing gets copied anywhere.

**Pages (all at `/insights`, login required, else go to /login and come back):**
1. **My Insights** (`/insights`). Top row: handicap index, rounds played, scoring average (18 holes), best round.
   Then: a chart of the last 20 scores, scoring average on par 3s, 4s and 5s, and how often you make birdie or better,
   par, bogey, or double+. Then putts per round, fairways hit % and greens hit %. These three only count rounds
   where stats were tracked, and they say "from N rounds".
2. **Look up a golfer** (`/insights/<username>`). Uses the standard search look (the same as Friends search).
   It shows the same dashboard for that person. If their profile is Private and you aren't them, you only see their
   name, photo and "This golfer's stats are private."
3. **Compare** (`/insights/compare?a=<username>&b=<username>`). You plus one other golfer, side by side: the same
   numbers in two columns, the better number in each row highlighted, and both score trends on one chart.
4. **Rounds feed** (a tab on `/insights`). Newest first: your rounds and your friends' rounds (Public or friends-only,
   whatever the reader allows). Each card shows the golfer, course, date, score, to par, and a small hole-by-hole
   card when you open it.

**Look:** the maroon + cream style and the Spectral font. Barlow only for tiny ALL-CAPS labels. Avatars follow the
one-avatar rule (gold-ring initials or photo). Desktop-first with a left menu (My Insights · Feed · Compare · Search).
At phone width it stacks into one column with the 16px gutter and no sideways scrolling. Each section stays a fixed
size whether it is loading, empty or full.

**Empty and edge states:** no rounds yet ("Play a round in the app and your stats show up here"); stats never
tracked (those three tiles say "Turn on Track stats"); only 9-hole rounds (scoring average is per 18 and is left
blank until there is an 18-hole round); a golfer not found; a Private golfer.

**Build order:**
- **Step 1, dev preview:** every Insights screen runs on sample golfers inside the /dev simulator, with each state above
  as a Conditional on that page. The stats math goes in one plain file (`lib/insights/stats.ts`) with tests.
- **Step 2, real data:** the real `/insights` pages read `player_rounds` for logged-in users. If the feed needs a new
  database reader for friends' rounds, the SQL file is written but not run until the owner runs it.

**Not in this version:** strokes gained, course-by-course stats, filters by date or course, the app version of these
screens, and editing rounds from Insights.

**Done means:** tests pass for the stats math (with empty, 9-hole, no-stats and Private cases); the type check and
lint are clean; every screen and state can be seen in the simulator; and Step 2 shows real numbers for a logged-in
account on the local dev site.

## Feature: The Maroon website, red edition: marketing + read-only stats and history (owner request 2026-11-24, revised same day) — APPROVED 2026-11-24: **keep Cade's look and layout** (owner: "keep his formatting but add to it"), add the missing tabs; step 1 BUILT 2026-11-24 (uncommitted): tabs + Features, Tutorials, Games, Help

**What / who:** the public website (not the app). Visitors learn what The Maroon does; signed-in golfers look back at
their own golf. **Rule (owner, 2026-11-24): the website is look-only.** Nobody plays, scores, creates or joins
anything here (no rounds, trips, tournaments, leagues, invites or settings). Every "do something" button says
**Get the app** and goes to Download.

**Look (owner decision 2026-11-24): keep Cade's current `/website` look and layout**: maroon header and footer,
cream sections, gold accents, Spectral headings, its section and card styles. The red / Supabase-style restyle is
dropped. New tabs are new pages in that same style. At phone width everything stacks (16px gutter, no sideways scroll).

**Tabs (top menu; the signed-in tabs show a lock and "Sign in" when signed out):**
| Tab | Who | What it shows |
|---|---|---|
| **Home** | everyone | Hero + Get the app, feature cards, how it works, numbers band, download. |
| **Features** | everyone | One section per app feature with screenshots: Golf Trips, Play a round, Tourneys, Leagues, The Maroon Live + TV mode, GPS, Profiles. |
| **Tutorials** | everyone | Step-by-step guides with screenshots: create a trip, invite your crew, team draft and match selection, start a round, keep score, pick a game, watch live / TV mode, import a past trip. Each ends with Get the app. |
| **Games** | everyone | The rule book: all 17 games + side games (greenies, longest drive, closest to the pin), each with how it's scored, group sizes and a worked example. |
| **Live** | everyone | The existing Maroon Live directory (`/tap-in`): watch Public events, read-only. |
| **Stats** | signed in | Your Insights numbers: handicap, rounds, scoring average, best round, last-20 trend, par 3/4/5 averages, birdie / par / bogey split, putts, fairways, greens. |
| **History** | signed in | Every saved round, newest first (course, date, score, to par, game, money); open one for the hole-by-hole scorecard. Plus your past trips, tournaments and leagues with results. Read-only. |
| **Help** | everyone | FAQ, contact us, Terms / Privacy (as in the app). |

**Connected dashboard (owner request 2026-11-24: "connect all profiles … say connected and show an option to get in to
each part"), building.** `/dashboard` reads the signed-in golfer's own profile (`loadProfileReadModel`, owner view)
and shows a card per part, each marked **Connected** with its count and an Open button: **Stats** (`/dashboard/stats`),
**Round history** (`/dashboard/history`), **Golf trips** and **Tournaments** (sections of History). The Stats and
History tabs open those pages. They live under `/dashboard` (not `/website/…`) because they read account data, which
the marketing boundary keeps out of `/website`. Signed out → sign in, then back. Dev: `?sample=1` on these pages shows
made-up rounds (local dev server only), for checking the look.

**Stats tab, the full breakdown (owner request 2026-11-24: "a very big breakdown"), building with the connected dashboard.**
Every number comes from the saved rounds (each hole: par, strokes, putts, fairway hit or miss direction, green hit
or miss direction, penalties; each round: course, tee rating / slope, date, 9 or 18, where it came from). A filter at the top:
**Last 10 · Last 20 · This year · All time**, and **18-hole only** on or off. Sections, top to bottom:
1. **Overview:** handicap index (and its trend), rounds played, scoring average, average to par, best and worst round,
   lowest 9, last 5 compared with career (better / worse arrow).
2. **Scoring:** score mix (eagle or better, birdie, par, bogey, double, triple+) as a bar and per round; birdies per
   round; bogey-free rounds; average to par on par 3s, 4s and 5s; front 9 compared with back 9; average on each hole
   number 1–18; bounce-back % (birdie or better right after a bogey or worse).
3. **Off the tee:** fairways hit %, misses left / right %, penalties per round, average score when the fairway is hit
   compared with missed.
4. **Approach:** greens in regulation %, miss pattern (short / long / left / right) on a small green picture, GIR on
   par 3s, 4s and 5s, average score with and without the green.
5. **Short game & putting:** putts per round, putts per green hit, 1-putt %, 3-putt % and 3-putts per round,
   scrambling % (par or better after missing the green).
6. **Trends:** charts over time for score, handicap, fairways, greens and putts.
7. **Courses:** every course played: rounds, average, best, most played first.
8. **Where you played:** Play rounds, trips, tournaments and leagues: rounds and average for each.
9. **Records:** best round, most birdies in a round, longest run of pars or better, eagles and holes-in-one (when and where).
Sections built from fairway / green / putt data say "from N rounds with stats tracked", and show "Turn on Track stats in
the app" when there are none. Built in the stats maths file (`lib/insights/stats.ts`) with tests for each number.

**Why /dashboard says "Not connected yet":** Cade's dashboard was built as a sign-in shell only. Its boxes (handicap,
round history, trips, tournaments) were placeholders, deliberately not reading any golf data yet
(`components/marketing/WebsiteAccountDashboard.tsx`: "Real identity only. No … statistics, scores"). The Stats and
History tabs replace those placeholders.

**Builds on what exists:** `/website` (`components/marketing/…`) gets the new look and tabs, keeping its marketing
boundary rule (`scripts/check-marketing-boundary.cjs`). `/dashboard` becomes Stats + History. The Insights spec above
supplies the stats (its maroon + cream look becomes red; its "Compare" and "Feed" pages wait for a later step). Live
reuses `/tap-in`. Tutorial / Features screenshots are captured from the /dev simulator on sample data.

**Data:** nothing new stored, nothing written. Rounds from `player_rounds` via `list_profile_rounds` (follows Public /
Private); trips / tournaments / leagues via the readers Profile already uses. The numbers band needs one small
read-only count; if that needs SQL, the file is written but not run until the owner runs it.

**Build order (each step checked before the next):**
1. Red look + Home, Features, Games, Help on `/website` (simulator Website group, Desktop + Mobile).
2. Tutorials with screenshots.
3. Stats + History on sample golfers in the simulator (no rounds, no tracked stats, 9-hole only, lots of rounds;
   signed out), stats maths in `lib/insights/stats.ts` + tests.
4. Real data for signed-in users; Live tab linked.

**Done looks like:** no page on the website can start, score, create, join or change anything; signed-out visitors
can't see Stats / History; a signed-in golfer sees their real stats and history; every tab looks right at computer and
phone width; boundary check, tests, type check, lint pass; checked on screen.

**Owner decisions (2026-11-24):** keep Cade's look (A/C settled); tab list as above (D: nothing added).
**Step 1 (building):** shared header with the tabs + footer for every website page (`WebsiteShell`), Home keeps its
sections; new pages `/website/features`, `/website/tutorials` (text steps; screenshots in step 2),
`/website/games`, `/website/help`. Stats and History open the existing `/dashboard` until step 3. The marketing
boundary check covers every `app/website/**/page.tsx`.

## Feature: Expo app Step 0 (building blocks) + Step 1 (Play) (owner request 2026-11-24) — APPROVED 2026-11-24 (tab bar: B, Apple's real iOS tab bar). Step 0 BUILT + owner-checked on the phone 2026-11-24 (dev gallery Profile → Building blocks; owner will tune the look as real screens arrive — change the block, every screen follows). Step 1a (Play home) BUILT + owner-checked 2026-11-24 ("really like it"; tweaks later) (round screens open placeholders until 1b/1c; course GPS map + "Plan this trip" wait for later steps; solo phone-only rounds join the board in 1b). Step 1b (Start a round) BUILT + owner-checked 2026-11-24 ("all good") (setup rules moved to shared lib/platform/roundSetupForm.ts and the website uses them too; 2,250 website tests pass; scoring screen still a placeholder until 1c). Step 1c split: 3a (live round screen + leaderboard + scorecards, shared lib/platform/roundBoard.ts, used by the website too) BUILT + committed 2026-11-24; 3b (scoring sheet: hole chips, swipe, score boxes, stats, Wolf/Daytona/BBB/Snake, Double bet, side games, Next hole, Card + Submit & Save, friends' own stats; rules in shared lib/platform/roundScoring.ts used by the website too) BUILT + committed 2026-11-24 (owner: tuck-in cream sheet like Kalshi, website card layout; tweaks later). 1d round settings (gear: players + remove, Add players, Change game, Wolf / playing order, invite code, Cancel round → Save & exit / Delete round, Leave round; order + Change game rules shared in lib/platform/roundBoard.ts + roundSetupForm.ts) BUILT + committed 2026-11-24. PLAY DONE (owner tunes the look later)

**Side:** App (`mobile/`). Server: no changes expected (every `/api/*` route already accepts the app login through `lib/supabase/server.ts` → `requestIdentity`). Follows `docs/architecture/app-first.md`.

**Why.** First real area of the native rebuild. Play is what golfers open first, and it holds the scoring screen that Trips, Tourneys and Leagues reuse later, so the building blocks and scoring built here carry over.

**Who.** Every signed-in golfer. Tested by the owner in Expo Go, side by side with the current TestFlight app.

### How it's built (my calls, correct me)
- **Same brain:** the app imports the website's own `lib/` code (`lib/platform/personalRound`, `roundGames`, `sideGames`, `sharedRoundCards`, `playerRounds`, `liveCards`, `lib/handicap/whs`, `lib/profile/roundStats`). Nothing is re-written. To make that work, `@/…` in `mobile/` means the repo root (same as the website), and the app's own code moves to `~/…` (`mobile/src`). Metro is told to watch `../lib`.
- **Same server:** the routes the website uses: `/api/app/play`, `/api/app/profile`, `/api/rounds/shared` (+ `/[id]`), `/api/rounds/personal`, `/api/rounds/join`, `/api/rounds/invites`, `/api/rounds/course/[ref]`, `/api/courses/search`, `/api/account/search`.
- **Live updates:** friends' phones refresh the round every few seconds, the same as now.
- **A round in progress on this phone** (solo, not yet shared) is kept in the phone's local storage so "Finish your round" works after closing the app (the website uses the browser's storage for the same thing).
- **Native feel:** the 85% slide-up uses the real iOS sheet (Expo Router `formSheet`), haptic taps on score entry, native swipe between holes.

### Step 0: building blocks (`mobile/src/components/`), each built once and used everywhere
1. **Button**: primary (gold), secondary (maroon outline), danger (red), with pressed + disabled + loading states.
2. **Card**: cream page card, and the dark maroon card.
3. **Avatar**: gold-ring initials (photo when the person has one), sizes 24–72.
4. **Sheet**: the 85% slide-up with the maroon rounded-square **X** and the blur backdrop.
5. **Search**: the Friends-search look (field, results list, empty / loading / error rows).
6. **Page header**: title, optional back arrow, optional gear on the right.
7. **Pill toggle**: gold on / grey off.
8. **Select + date picker**: native pickers in the Maroon look.
9. **Code card**: the big invite code with Copy / Share (iOS share sheet).
10. **Tab bar**: the five tabs, with a red badge on Play for round invites.
11. **Fixed-size slots**: loading / empty / error states keep each box the same height (no jumping).
Rules: the 16px gutter, Spectral (Barlow only for tiny ALL-CAPS labels), and colors only from `theme.ts`.

### Step 1: Play, built and phone-checked in 4 parts
Each part is phone-checked before the next starts. **"Nothing missing" checklist** (from today's code: `PlatformHome`, `PlayActiveBoard`, `JoinCodeCard`, `RoundInvites`, `RoundInviteBadge`, `RoundJoin`, `PlayRound`, `GolfTripScoring`, plus the approved "Play a round" rounds 1–4 and "Cancel round" Play specs):

**1a. Play home**
- [ ] "The Maroon" heading + the M logo.
- [ ] Profile snapshot: avatar, name, @username (tap → Profile); **HDP · AVG · ADJ** (a "?" when not known; tap → Profile stats).
- [ ] Active round board, with 3 states: a live/shared round → "Finish your round" (course + place, tap reopens it); a solo round saved on this phone → reopens it; none → "Ready for your next round?" + **Search for a course** (picking one starts setup with that course). Error → "Couldn't load your active round" + Try again.
- [ ] Round invite cards at the top ("Cam invited you to play Eagle Pointe · Skins"): **Accept** opens the round, **Decline** removes it. Red badge on the Play tab while invites are waiting.
- [ ] **Have a code?** card: type a 6-character round code → join that round (wrong / expired code → plain message).
- [ ] **Feed** heading (empty today, kept so the layout matches).
- [ ] **On The Range**: Explore · Courses · Equipment · Teaching · News filters. Explore = featured trip promo + Explore posts; Courses = course search + Courses posts; the others = their posts, or the empty message. Back arrow returns home.
- **Not in the app:** the admin ribbon editor (`RibbonAdminBar` / `RibbonEditor`). Posting stays on the desktop website.

**1b. Start a round (setup, 4 pages in the trip-builder look, progress bar, Back / Next)**
- [ ] **Round:** course search (library → GolfCourseAPI → add by hand with pars, rating/slope); tees; holes (18, front 9, back 9); date; **Track stats**, **Count toward handicap** pill toggles.
- [ ] **Players** (up to 5 including guests): add friends with the app (search) and **guests** by name; handicap per player; remove.
- [ ] **Game:** none or a game (the `roundGames` list); stakes ($ per point / skin / hole / match); Birdies double, Eagles triple, Carryovers, Allow doubles (on by default for points games), Use handicaps + allowance 100/90/80; Nassau front/back/overall + automatic press; teams for team games. **Side games:** Greenies ($ + carry over), Longest drive ($ + holes), Closest to the pin ($ + holes, par 3s suggested).
- [ ] **Review** lists everything → **Start**. Inviting friends sends them the in-app invite; the round's code shows with Copy / Share.
- [ ] Database not updated yet (shared round SQL missing) → the same "needs the database update" message as the website.

**1c. Scoring + leaderboard**
- [ ] Main screen: course, leaderboard, scoring tab at the bottom (no bottom menu on this screen), gear top right.
- [ ] Leaderboard (trip look): POS · PLAYER (avatars) · TOT (red under par) · **$** (+green / −red) · SKINS for Skins. No THRU column.
- [ ] Tap a name → their scorecard: two 9-hole rows, Par, Score (circle = birdie, double circle = eagle, square = bogey, double square = double bogey or worse, outline style), a **$ row** per hole, fixed equal columns, ×2 in the corner of doubled holes.
- [ ] **Scoring tab (pull-up):** big score boxes per player (scorekeeper only), swipe left/right between holes, hole chips (red = a finished Wolf hole with no partner), **Wolf** row picker (players as columns, Lone Wolf last), **Double bet** (one per hole, ×2 tag, stacks with birdie/eagle multipliers), **Greenie** card on par 3s (names + Carry over), **Longest drive** / **Closest to the pin** cards on their holes, **Card** tab (no totals list under it), **Next hole** sends every score for that hole.
- [ ] Track stats on: putts / fairway / green for the host, and for each joined player their own only.
- [ ] Friends (joined with the app): same leaderboard and cards, **view-only**, refreshed every few seconds.
- [ ] **Submit & Save** (host): saves to the host's and every joined player's Profile → Rounds (counts toward handicap when it qualifies). Guests never saved.

**1d. Round settings (gear) + leaving**
- [ ] Players (remove), **Add players**, **Change game**, the scoring tip.
- [ ] Host: **Cancel round** → **Save & exit** (round stays on Play home with every score) or **Delete round** (confirm: "Delete this round? Every score in it is erased for everyone in it. This can't be undone." → erased for everyone, phone copy cleared, back to Play home).
- [ ] Invited players: **Leave round** only (their scores stay in the host's round).
- [ ] A friend whose round was deleted sees that it was deleted + **Back to Play**.
- [ ] Back arrow keeps the round.

**Every screen also handles:** loading, no internet / server error (plain message + Try again, nothing lost), signed out → Sign in, fixed-size boxes.

**Not in this step:** the GPS map (it's dev-only on the website today); lock-screen push notifications (invites show in the app as today); Trips / Tourneys / Leagues scoring (they reuse 1c later); the Apple Watch.

**Done when:** every checkbox above works on the owner's iPhone in Expo Go, checked side by side with the current app; the same round scored in both gives the same totals and money; `npm test` + `npx tsc --noEmit` pass in `mobile/` (tests for the shared-code import, the code-entry and the local saved round); the website's tests still pass; the GitHub checks are green.

**Question for the owner (one):**
- **Tab bar look.** (A) **Keep today's maroon tab bar** (gold active icon), drawn to match the website exactly. (B) **Apple's real iOS tab bar** (the newer glassy one), which gives the most native feel, but it follows iOS's look and is less maroon. **Plan: A** for now, so the app matches what testers know; B can be tried later on its own.

## Feature: Expo app Step 2 — Golf Trips (owner request 2026-11-24) — APPROVED 2026-11-24. Part 2a (Golf Trips tab, join by code / link, accept / decline) BUILT + committed 2026-11-24; 2b (Trip Builder) BUILT 2026-11-24, uncommitted, awaiting phone check (Plan this trip prefill moved to shared lib/content/builtInTrip.ts planTripDraft)

**Side:** App (`mobile/`), plus Server only where a trip screen's logic lives in a website component and has to move into shared `lib/` (same rule as Play: one brain, used by both). Follows `docs/architecture/app-first.md`.

**Why.** Golf Trips is the second area of the approved rebuild order and the app's biggest: the trip list, the Trip Builder, the trip page (Home, Golf, Venue, Itinerary tabs), trip scoring (Player & Attest), the Team Draft and Match Selection, travel and flights, settings, and Import past trip. It's about ten times Play's size, so it's built and phone-checked in parts.

**How it's built (my calls, correct me).**
- Same as Play: the app uses the website's own `/api/golf-trips/*` and `/api/app/golf-trips/*` routes (all already accept the app login) and the shared `lib/platform/golfTrip*` code. Where a rule only lives inside a website screen, it moves into `lib/` first and the website uses it from there.
- The Play building blocks are reused (tuck-in sheet, leaderboard, search, sheets, cards, avatars, CodeCard). Trip scoring reuses the Play scoring sheet with a **trip mode** (my score + the player I attest, matched / mismatched, corrections).
- **Not changed in the app:** The Maroon Live directory and watch pages stay website pages (spectators, desktop companion); the trips list links to them in the browser.

### The parts (each gets its own "nothing missing" checklist, approved right before it's built)
| Part | What | Size |
|---|---|---|
| **2a** | Golf Trips tab: Create / Join, The Maroon Live link, Upcoming / Past trips, join by code or link, accept / decline an invite | small |
| **2b** | Trip Builder: Learn + tour (first time), name + destination, dates, players, teams, format, golf days, courses, lodging, transportation, flights, review → create | medium |
| **2c** | Trip page shell + **Home** tab: header + gear, tabs, big board + Momentum, roster, invite link card, draft widget, competition summary, Golf / The Trip / Travelers / Logistics sections, weather, tap-in invite, chat, tips | large |
| **2d** | **Golf** tab: Overview / Competition / leaderboard / matches / games / stats / Predict, round days, and **trip scoring** (Player & Attest, corrections) | large |
| **2e** | **Team Draft** room + **Match Selection** | medium |
| **2f** | **Venue** (places), **Itinerary** (add travel / items), My Travel, **Flights** page | medium |
| **2g** | **Trip Settings** (general, members + roles, games, pars, round robin, corrections, notifications, tutorials, delete), **Import past trip**, the imported trip page | large |

### Part 2a checklist (from `GolfTripsView`, `GolfTripsActions`, `JoinCodeCard`, `GolfTripJoinLink`, `GolfTripInviteResponse`)
**Golf Trips tab**
- [ ] "Golf Trips" title; **Create** (→ Trip Builder, part 2b; until then a "coming in part 2b" screen) and **Join** (→ slide-up with the 6-character Join a Trip code box, same rules as Play's).
- [ ] **The Maroon Live** row ("Check out other trips happening now") → opens the website's live directory in the browser.
- [ ] **Upcoming** and **Past Trips** cards (trips from `GET /api/golf-trips`, split by today in Chicago time, the shared `splitGolfTrips`): each row = icon, name, "destination · N players · Organizer / Member", date range; tap → the trip page (part 2c; until then a "coming in part 2c" screen with the trip's name).
- [ ] Empty Upcoming → "No upcoming trip yet · Start +" (→ Create). Empty Past → "No past trips yet".
- [ ] **Import past trip** button beside Past Trips → part 2g (until then "coming in part 2g").
- [ ] Signed out → "Log in to see your trips"; server down → "We couldn't load your trips" + Try again. Fixed-size slots, pull to refresh.

**Join by code or link** (`/golf-trips/join?code=`, `GET/POST /api/golf-trips/join/<code>`)
- [ ] Header: "Golf trip invite", trip name, dates · destination, "Organized by …".
- [ ] States: **Join trip** button (→ joined or already a member → the trip page), already in ("Open trip"), bad code ("That code isn't working…"), bad / replaced link, **expired** 30-minute link, no connection.

**Accept / decline an invite** (`/golf-trips/invite?token=`, `GET/POST /api/golf-trips/invitations/<token>[/decline]`)
- [ ] Header: "Golf trip invitation", trip name, dates · destination, "Cade invited Cam."
- [ ] **Accept** (→ the trip page) and **Decline** (asks first: "Decline this invitation? The link will stop working.").
- [ ] States: declined, cancelled / replaced / already answered, claimed by someone else, already yours / a member, account with no golfer profile ("Contact support…").
- [ ] Opening these links from a text message opens the app: needs app links (Universal Links), which come with the EAS build step; until then they open in the browser.

**Done when (2a):** every checkbox works on the owner's iPhone side by side with the current app; `npm test` + `npx tsc --noEmit` pass in `mobile/`; website tests still pass; GitHub checks green.

**Questions for the owner:** none for 2a. For later parts I'll bring questions with each part's checklist.

### Part 2b checklist — Trip Builder (from `app/golf-trips/new/*`, `SetupStepForm`, `lib/platform/tripBuilderSteps.ts`, `golfTripDraft.ts`, `useCreateGolfTrip`, `GolfTripGolfStep`, `GolfTripCoursesStep`, `TripFormatsStep`, `TripLodgingStep`, `TripReadyScreen`, `GolfTripInviteDialog`, `tour/*`) — APPROVED 2026-11-24, BUILT
Most of the rules are already shared (`tripBuilderSteps.ts`: step order, skipped steps, missing answers, golf days clamped to the dates; `golfTripDraft.ts`: rounds, dates, review rows). The answers are kept on the phone while you go step to step, like the website.

**Start**
- [ ] Golf Trips → **Create**: the first time on this account → **Learn** ("Plan it in one place…", **Learn about Golf Trips** / **Skip for now**); after that straight to the first question (shared `tripTour` "seen" rule).
- [ ] **Tour**: the swipeable slides (title + text) → the first question. *My call:* on the website each slide shows the real trip page inside a phone; in the app those pictures arrive once the native trip page exists (part 2c), so 2b shows the slides on a plain maroon card.

**Questions (trip-builder look: progress bar, Back · Next, Skip for now where the website has it)**
- [ ] **What's the trip?** Trip Name (required) + Destination (required; Google Places search, same `/api/places` the website uses).
- [ ] **When are you going?** Start + End date in one calendar (required) · "How's everyone getting there?" Flying / Driving / A mix (optional).
- [ ] **Who's coming?** Player count slider 1–24 (starts at 4) · "Are you all competing?" Yes / No (required; Skip for now).
- [ ] **How do you want to compete?** (only when competing) 2 Teams / Pairs / Every player for themselves (Skip for now).
- [ ] **Golf days:** − / + golf days (up to the trip's days); each day picks its date and 1 or 2 rounds; Next needs at least one; Skip for now = no golf yet.
- [ ] **Courses** (skipped when golf was skipped): one row per round (date, round number, course search with the drop-down, or the typed name = "No scorecard"); optional.
- [ ] **Formats** (only when competing): The Maroon picture + The Maroon Style, then Both (The Maroon Style) · Individual · Team · Create Your Own (a format per round or Decide later); cards never change size.
- [ ] **Lodging:** "Do you know where you're staying?" Yes it's booked / Not yet / Not sure yet → **Create Trip**.
- [ ] Opening a later step without the required answers jumps back to the first missing one (shared `firstMissingStep`); shortening the dates drops golf days outside them (shared `clampRoundsToDates`).

**Create + finish**
- [ ] **Create Trip** → `POST /api/golf-trips` with the answers and a request id (a double tap or retry never makes two trips), then the competition answers go to the trip's Settings (`PUT /api/golf-trips/<id>/setup`, shared `tripBuilderSetupValues` in `lib/platform/tripBuilderSetup.ts`); a failure there doesn't stop the trip.
- [ ] Errors keep every answer: "Couldn't reach the server…", the server's message, signed out → sign in.
- [ ] **Your trip is ready** (gold M + burst; no animation when Reduce Motion is on) → **Invite your crew**: the trip's 30-minute invite link (or the trip code before the join-link setup), Copy, Share, Done → the trip (part 2c; until then its placeholder).

**Not in 2b:** the Featured trip's "Plan this trip" prefill (Play → On The Range) gets wired here too once Create exists — *my call: include it, it's one line*; Flights / Transportation screens (not in the current step order); the tour's phone pictures (after 2c).

**Done when (2b):** a trip created in the app shows up in the current app's Golf Trips with the same name, destination, dates, players, golf days, courses and competition settings as one made on the website; every checkbox works on the owner's iPhone; tests (step order + draft rules stay shared; the app's draft storage and create retry), type checks, website tests, iPhone build pass.

### Part 2c checklist — Trip page shell + Home tab (from `app/golf-trips/[tripId]/page.tsx`, `SavedGolfTripHome`, `GolfTripHome` (`InfoAccount`), `GolfTripHeader`, `TripFeedTab` / `TripFeed`, `GolfTripChat`, `TripBigBoard`, `TripMomentum` (`TripMomentum`, `TripDraftWidget`), `MomSection`, `TripTapInInvite`, `TripHomeInvite`, `TripHomeRoster`, `TripHomeCompetition`, `TripTips`, `RatePlacesPrompt`; shared `lib/platform/bigBoard`, `homeCompetition`, `homeRoster`, `homeDraft`, `momNotifications`, `golfTripItinerary`, `tripTravel`, `golfTripFlights`, `tapIn`, `savedTripPresentation`) — APPROVED 2026-11-24 (owner also asked: weather later, likely via WeatherKit on the server). Slice 1 BUILT 2026-11-24, awaiting phone check: shell + tabs + placeholders, head, Big Board (scores / highlights / Mom countdown + next round, upcoming slides), The Maroon Live, Players / Teams + invite link, Competition; Home rules shared in lib/platform/tripHome.ts (the website uses its date + flights rules). Slice 2 BUILT 2026-11-24, awaiting phone check: Drafts (Team Draft countdown / No Date Set / Set up teams; Match Selection per round, Matches Selected, blocked reasons, round robin sides; rules shared in lib/platform/tripHomeDrafts.ts), Feed + Chat (memory only, like the website; photo picker = expo-image-picker), first-visit tips, "How was yesterday?" ratings. Differences until later parts, my calls: (1) Draft Room, Selection Room and round-robin result entry open the part 2e placeholder (the website enters round-robin results right on Home); (2) a match selection confirmed in the room shows as Matches Selected after the next reload (the website watches the room live); (3) first-visit tips are cards with Next / Done instead of bubbles pointing at the buttons

**Side:** App (`mobile/`). Server: none expected. The data already comes from `GET /api/app/golf-trips/<id>` (the same `loadTripPageData` the website uses), `GET /api/golf-trips/<id>/momentum` and `GET /api/golf-trips/<id>/join-link`. If either of the last two refuses the app's login, it gets the same Bearer support as the rest (that would be the only server change).

**How it's built (my calls, correct me).**
- **Same brain.** Every number, label and rule on Home comes from the shared `lib/` code the website uses. That covers Big Board score, upcoming plans, countdown and next-round reminder, competition summary, roster order, teams, Your team and invite-link states. The few rules that only live inside a website screen move into `lib/` first and the website uses them from there. These are `dateRangeLabel`, `validDay`, the flights slide text, the plan-slide text and Home's "which competition" choice.
- **Trip tabs.** The four tabs (Home · Golf · Venue · Itinerary) are built now. Golf, Venue and Itinerary open "coming in part 2d / 2f" placeholders until those parts.
- **Weather is left out.** The website's saved trips have weather switched off ("the app will use the phone's own weather"). Apple Weather needs a full app build, not Expo Go. So there's no weather on Home, same as the website today. Weather comes with the EAS build step.
- **Chat and Feed stay memory-only.** On the website, Trip Chat and the Feed don't save or send anything: messages and posts vanish on reload. The app copies that exactly and doesn't invent a backend. Making them real is a separate spec.
- **Imported past trips** open a "coming in part 2g" placeholder, because the imported trip page is part 2g.
- **No live scoring sheet yet.** Today's round scoring (Player & Attest) is part 2d. Home still shows a round as LIVE when the server says it's in play.

**Trip page shell**
- [ ] Opening a trip from the Golf Trips tab, an invite, or "Your trip is ready" (2b) loads `/api/app/golf-trips/<id>`.
- [ ] While it loads: the trip's name if we have it, plus a loading state. No blank flash.
- [ ] **Errors:**
  - Not a member, or the trip doesn't exist → "Trip not found" with Back.
  - Signed out → Sign in.
  - Server down or offline → "Couldn't load this trip. Try again." with Try again.
- [ ] Imported trip → part 2g placeholder with the trip's name.
- [ ] **Header:**
  - ← back to Golf Trips.
  - Feed icon (newspaper) and Chat icon on the left.
  - Trip name centered (`GolfTripTitle` rules; "Your Golf Trip" when empty).
  - Settings gear on the right. It opens a "coming in part 2g" placeholder for now.
- [ ] **Tab bar:**
  - Home · Golf · Venue · Itinerary; Home is selected on open.
  - A tap gives a small bump (none with Reduce Motion) and switches tabs.
  - Golf opens on Board for team trips, else Overview. That's the placeholder for now.
- [ ] Pull down to refresh reloads the trip.
- [ ] Coming back to the app reloads it too.

**Feed (header icon) — memory only, like the website**
- [ ] Full-screen "Feed" sheet with the maroon X.
- [ ] **Upload pictures** and **Make a post** buttons.
- [ ] **Post sheet:**
  - "What is happening on the course?" box, up to 2,000 characters.
  - Add pictures from the phone's library: up to 6, JPG/PNG/WebP, 10 MB each. Otherwise: "Choose up to 6 JPG, PNG or WebP pictures, 10 MB each."
  - Post is disabled until there's text or a picture. The X discards.
- [ ] Posts list newest first, "You" as author, with **Delete post**.
- [ ] Posts reset when the trip page closes, same as the website.

**Chat (header icon) — memory only, like the website**
- [ ] 85% slide-up sheet titled with the trip name and the maroon X. Tapping outside closes it.
- [ ] **Inbox:**
  - "Find someone in your group" search.
  - Column labels "Conversation · Messages".
  - Pinned **Trip Chat** row (group icon, "Your whole group, together" until a message).
  - Direct chats that have messages, newest first, numbered 01, 02…
  - With none: "Your conversations will appear here." / "Find someone in your group to start a chat."
- [ ] **Search:**
  - "In your group" lists members (not me) matching the text. Tap = start a direct chat.
  - No match: "No group members match "…"."
- [ ] **A conversation:**
  - ← back to chats, the avatar (group icon for Trip Chat) and the name.
  - Empty welcome text, Trip Chat: "Everyone. One conversation." / "Tee times, dinner plans, and everything in between."
  - Empty welcome text, a person: "Say hello to {first name}." / "Start your conversation with a message below."
  - Bubbles with time, day separators ("Today" or the date), autoscroll to newest.
  - Message box up to 4,000 characters; Send is disabled while empty.

**Home: maroon head**
- [ ] "Your trip to" plus the destination on one line (`shortPlace`: "City, ST" in the US, "City, CC" abroad). Just "Your trip" with no destination.
- [ ] The trip dates in gold ("Jan 7 – Jan 10, 2026"; the year once, or on both if it crosses a year; one date if only one is set). Left out with no dates.
- [ ] **Big Board top half, competition trips:** once a round is in play or done, `bigBoardScore`.
  - Team: both team names and points with TO WIN between.
  - Individual: Leader, total, thru.
  - Team & Individual: the team side, a divider, then the Top 4 including me.
  - Points shown as halves (½).
  - Highlights rotate under the score every 10 s, newest 5.
- [ ] **Big Board top half, otherwise:** the Momentum strip.
  - Highlights from `/momentum`, refreshed every 10 s and when the app comes back.
  - With no highlights, the Mom section:
    - My live notifications, rotating every 10 s with a fade, plus a small link button when a note has one.
    - Otherwise a Days · Hrs · Min · Sec flip countdown to arrival day's first plan, or 7:00 AM that day.
    - Once the trip has started: "Next up is {course}" over "{format} · Round {n} · {tee time}".
    - Nothing when no rounds are left.
- [ ] **Big Board bottom half (upcoming):** `upcomingSlides` from the itinerary of plans I'm going on.
  - Each slide: icon plus kind, the status (LIVE in play / NOW / NEXT / UPCOMING), when, the detail, and the title under it.
  - Swipe sideways, ‹ › arrows (disabled at the ends), and dots under the board. A new list starts at the first slide.
  - Tapping a slide opens the Itinerary tab (its placeholder until 2f).
  - Nothing left: "Nothing else coming up · See the full itinerary".
  - No itinerary at all: a Flights slide.
    - Next flight: "AA1234 · RDU → DFW", NEXT, the time, the counts.
    - Otherwise: "No upcoming flights" or "Add your flights".
    - Tapping it opens the Flights placeholder (2f).
- [ ] The board keeps the same height in every state, and the dots row keeps its height even with one slide.

**Home: The Maroon Live card**
- [ ] "The Maroon Live", **View** (opens the live page in the browser), and "Invite your peers to follow along."
- [ ] The tap-in link (`tapInPath` on themaroon.site), **Copy link** (shows "Copied"), and Share (the phone's share sheet: "Follow {trip} on The Maroon Live").
- [ ] With no code: "The Maroon Live link unavailable", and View, Copy and Share are disabled.

**Home: Drafts (trips with a team or individual competition)**
- [ ] **Team draft card** (`TripDraftWidget`), with the same states and words as the website:
  - Set up teams / team selection.
  - "Set team draft date and time".
  - "No Date Set".
  - Countdown to the draft (Days · Hrs · Mins · Secs).
  - Draft Room open.
  - Waiting To Start.
  - Teams complete · View teams.
  - Snake / Captain's Picks / Duck Race labels.
  - Organizer only: **Edit**, which goes to Settings (placeholder until 2g).
  - Blocked reasons: "Add at least two players first." / "Complete team assignments first." / "Complete the team draft first."
- [ ] **Match selection cards per match-play round:**
  - "Round x @ Course" plus its format, and its when.
  - Set up match selection / "Set match selection date and time".
  - Match Room open, Matches Selected, Match selection complete.
  - "Add match-play rounds to set up match selection."
- [ ] Tapping into the Draft Room or Match Room opens a "coming in part 2e" placeholder. "View teams" and "go to matches" open the Golf tab (its placeholder until 2d).
- [ ] With no draft or match card: "No drafts coming up". The section is hidden when teams are already shown.

**Home: Players / Teams**
- [ ] **"Players"** with "{joined}/{allotted}" (or just the count when there's no player number), sorted like the website (`sortHomeRoster`).
  - Each row: number, gold-ring avatar (photo or initials), name, @username (`shownUsername`).
  - None: "Players show up here as they join the trip."
- [ ] **Once teams are set** (draft done or saved in Settings) it becomes **"Teams"**: each team's name as a small gold label with its players under it (`homeTeamRoster`).
- [ ] **Invite link box under the heading** (hidden once the roster is full, `homeRosterFull`):
  - The trip's 30-minute link, plus Copy link → "Copied". If copying fails: "Hold link to copy". A fresh link is fetched on copy.
  - "Getting your link…" while loading.
  - "Invite links aren't switched on yet".
  - The server's error text.
  - Same height in every state.

**Home: Competition**
- [ ] The "Competition" heading.
- [ ] **The summary card** (`homeCompetitionSummary`):
  - Type, Team format, then "Your team" (2 Teams) or "Teammates" ("Not on a team yet" when none).
  - Individual format, Days, Rounds.
  - "Round robin standings: W-L-T / winning percentage" when a round uses round robin.
- [ ] **Formats:** Round n, format and course, with "Format not set" / "Course TBD" dimmed.
- [ ] Total points and To win (halves) when known.
- [ ] No tournament: "No competition". A tournament with nothing set up yet: "Team drafts, matches and skins will show here."

**Home: extras**
- [ ] **First-visit tips:** coach marks once per account (`coachStops`, organizer or player stops), starting 600 ms after the page settles. Settings → "Show tips again" will bring them back (2g).
- [ ] **"How was yesterday?" after-visit ratings:** for my going plans made from Venue (`placesToRate`, within `RATE_WITHIN_DAYS`), the same prompt and choices as the website, saved through the same route.
- [ ] **Not shown:** weather (see above), the website's unused Golf / The Trip / Travelers / Logistics sheets (dead code there), and anything from the /dev simulator.

**/dev simulator Conditionals to match.** Each of the website's Home Conditionals has a real counterpart the phone shows. This is checked side by side, not built as a simulator in the app:
- Overview: normal, no destination, no dates (weather-loading doesn't apply).
- Momentum: team scores, split, leader, highlights, arrival countdown, next round, empty.
- Upcoming: live, next, none, flights.
- Competition: none, empty.
- Invite: ready, loading, off, copied.
- Players: none, list, photos.

**Not in 2c:**
- Golf tab and trip scoring (2d), Team Draft / Match Selection rooms (2e), Venue / Itinerary / My Travel / Flights (2f), Settings and imported trip page (2g).
- Real weather.
- A real chat and feed backend.

**Done when (2c):**
- On the owner's iPhone, our test trip opens in the app and its Home matches the website's Home for the same account, section by section: head, Big Board, The Maroon Live, drafts, players / teams, invite link, competition.
- Feed and Chat work as on the website.
- Every error state shows its message.
- Tests: the newly shared rules, plus the app's trip loading and errors.
- Type checks, website tests and app tests pass.

### Part 2c checklist — trip page + Home (from `GolfTripHome` / `InfoAccount`, `SavedGolfTripHome`, `TripBigBoard`, `TripMomentum`, `TripHomeRoster`, `TripHomeInvite`, `TripHomeCompetition`, `TripTapInInvite`, `GolfTripHeader`, `TripFeed`, `GolfTripChat`, `TripTips` and `loadTripPageData`) — APPROVED by Cade 2026-11-24; implementation in progress
**Side:** App + Server + shared `lib/` where needed. Implementation is incomplete; deployment and phone verification are outstanding.

**Codex's call:** Until the later native destinations exist, retain their entry points without suggesting they already work. Keep first-visit tips on the device per account, matching the existing seen rule. The owner has approved building subsequent parts without a separate approval pause for this push.

**Handoff to Cam — 2026-11-24 (partial implementation, not phone-checked or deployed).** The native trip page loads saved trips, displays Home tabs, destination and dates, Momentum events or the shared countdown / next-round fallback, a basic upcoming-plan selector, Live and player-invite links, draft summary, roster / teams and competition summary. Settings and later tabs are still placeholders. `TripTips.tsx` is drafted but is not mounted. Home is not complete: the live score Big Board, complete carousel / flight states, draft interactions, tips, feed, chat and visual parity still need work. No checklist item is marked complete solely from this partial work. 2b still needs Cade's phone check.

**Open the trip + header**
- [ ] Tap an upcoming or past trip, or finish creating / joining one → its saved trip page; back returns to Golf Trips. Load the signed-in member's real data from `GET /api/app/golf-trips/<id>`; show loading, signed-out, not found / no access, and server / connection error with retry. Refresh when returning to the page so changes from other members can appear.
- [ ] Trip name, Feed, Chat and Settings gear; Home / Golf / Venue / Itinerary tabs with the selected tab clear and accessible. Settings is organizer-aware. Golf and scoring arrive in 2d, draft rooms in 2e, Venue / Itinerary / Flights in 2f, Settings and imported-trip page in 2g: preserve the entry points and use the existing coming-later destination until each exists. Imported trips must not be presented as ordinary live trips.
- [ ] First-visit tips, once per account, with organizer and member stops, next / back / close and reduced-motion support; Settings' show-again action arrives with 2g.

**Home: overview + Big Board**
- [ ] “Your trip to” shortened destination (or “Your trip”), trip dates when known, and weather only when a real weather source is available: loading / unavailable / condition, temperature, high / low and rain chance. The current saved-trip route supplies no weather; decide and wire a real phone-compatible source before claiming live weather, without invented forecasts.
- [ ] Gold-outlined Big Board: live or completed competition score when available (team, individual, or both, including the viewer's position); otherwise Momentum highlights, or the existing arrival / next-round / plans reminder and empty states. Load member-only Momentum from `GET /api/golf-trips/<id>/momentum`, refresh while visible, retain the last good data on a temporary failure, and handle signed-out / access loss.
- [ ] Upcoming plans carousel: current golf round marked LIVE, other current plans NOW, then NEXT / UPCOMING; swipe and arrows / dots, with date, time, kind and details. Only accepted plans appear; rounds without a tee time still appear as TBD. Open Itinerary (2f); show “Nothing else coming up” when appropriate, or the viewer's flight summary / add-flights state when there is no itinerary (Flights in 2f).

**Players, sharing + competition**
- [ ] The Maroon Live: view in browser, copy and native share the real public watch link; unavailable code disables actions; show copy / share failures. Respect the trip's existing watch visibility rules.
- [ ] Draft widget when competition calls for it: team draft and match-selection status, schedule, format, roster, organizer-only edit, readiness / blocked / no upcoming drafts and round-robin states. Entering the actual draft / match room is part 2e; Settings and Golf destinations are 2g / 2d. Do not claim a draft was completed before its room exists.
- [ ] Players roster sorted using shared rules, numbered with gold-ring avatar, name and username; joined / allotted count and empty state. Once assigned, show named Teams and members using saved team assignments; refresh after assignments change.
- [ ] Invite card when the shared roster-full rule permits: real 30-minute join link from `GET /api/golf-trips/<id>/join-link`, loading, disabled / unavailable and error states, copy feedback and failure. Refresh a nearly expired link before copying; don't expose organizer-only reset to members.
- [ ] Competition summary from saved settings: none / not configured, team and individual type, your team / teammates or not assigned, days, rounds, round-robin standings, each round's format and course with unset states, total points and points to win when applicable. Use the same shared calculations as the website.

**Header sheets + remaining Home details**
- [ ] Feed: open / close; upload pictures or make a post, compose text (2,000 characters) and up to six JPG / PNG / WebP pictures (10 MB each), validate, cancel, post and delete own post. The existing feed is local to the open screen: posts and pictures are not uploaded or shared and disappear when it is discarded. Document this limitation in the workflow guide; do not suggest delivery to other people.
- [ ] Chat: open / close, pinned Trip Chat, search group members, start a direct conversation, back to inbox, empty / no-match states, message draft and send (4,000 characters), dates and times. The existing chat is memory-only: messages are not delivered or saved and disappear when the screen is discarded. Document this limitation in the workflow guide.
- [ ] Verify the Golf / The Trip / Travelers / Logistics expandable sections against the actual saved-trip screen before adding them: `HomeSections` currently contains sample flight, dinner, lodging and transportation details and is not rendered by `InfoAccount`. Do not show those samples as real trip data; real Venue, travel and itinerary editing belong to 2f.
- [ ] Account for the real trip's after-visit place-rating prompt and its empty / eligible states; connect it when the real Venue and itinerary data and actions are available in 2f, rather than losing the entry point.

**Shared behavior + checks**
- [ ] Move any needed rules that currently exist only in a website screen into plain shared `lib/`, and make the website use the same rules; use the existing shared trip data and calculations. Use `apiJson` / `apiRaw` and the `https://www.themaroon.site` server, existing native building blocks, theme colors and fonts. Never commit `mobile/.env`.
- [ ] Update `docs/app-workflow.md` and its generated HTML for actual behavior and limitations, including the flowchart / mapping if affected; perform the mandatory material-feature compliance review and record unresolved issues as `review_required`.
- [ ] Exercise loading, empty, error, access, organizer / member, full / incomplete roster, competition / no competition, pre-trip / live / after-trip, draft and invite states, plus relevant `/dev` simulator Conditionals on equivalent data; check the real app beside the current app on Cade's iPhone. Run mobile `npm test`, `npx tsc --noEmit`, and `npx expo export --platform ios`, plus website tests for changed shared files. Commit only this work after implementation.

**Questions for Cade:** The current saved-trip page does not show the four expandable sections and has no weather source; feed and chat do not actually send or save anything. Is the proposed treatment above OK for 2c?

### Part 2d checklist — Golf tab + trip scoring (from `GolfSlides`, `GolfDayBoard`, `GolfTripMatch`, `GolfTripCompetitionMatchPreview`, `GolfTripGames`, `GolfTripStats`, `GolfTripPredict`, `GolfTripScoring`, `SavedGolfTripHome`, and shared `lib/platform` scoring / leaderboard code) — CADE REQUESTED BUILD 2026-11-24; APPROVED by Cam 2026-11-25 (Cade not on 2d; scoring sheet stays two across; Predict moves to the account: see "Predict follows the account" below, its own approval). Built in slices: 1a Golf tab views BUILT 2026-11-25, awaiting phone check (golf-day board with collapse remembered, Board · Games · Stats · Predict pill, Team / Indi, round pills + course / format, standings-after notice, leaderboard with Gross / Net + skins, tee sheet, team points + TO WIN, the round's matches with status; shared rules in lib/platform/golfTab.ts, used by the website too; Games / Stats / Predict show a next-step note); 1b BUILT 2026-11-25, awaiting phone check: match detail (status, hole-by-hole match scorecard, chance to win after each hole as bars, stats when on), player card from the leaderboard (photo, POS / TOT / THRU, this round's card; the website's round-by-round history and trip stats come with Stats in slice 2), team points box opens points by player (shared playerPoints); 2 BUILT 2026-11-25, awaiting phone check: Games (my group's games saved on the trip, organizer games made once, new game, team setup, hole picks, standings, Active / Settled; refreshes every 15s and on return), Stats (same views as the website; live trips show the same "once players record rounds" note as the website, since only imported trips have recorded stats — imported trips are 2g), Predict (same odds model and seed, all bet kinds, buy / sell, wallet on the account; the organizer's on / off and bet switches read from the trip's saved settings); the player card's round history waits on recorded stats like the website; 3 BUILT 2026-11-25, awaiting phone check: Player & Attest scoring mounted on the trip page for a member seated in today's round (Cade's queue / transport / storage scaffolding, reviewed), two across, par reference only, status line (Saved locally · Pending sync / Synced / Verified / Conflict / Submitted), hole-by-hole check against my attester (must match) and my attestee's own card (shown only), conflicts keep mine / use saved, locked-card refusals shown, Submit & Save enabled only when complete + synced + attester agrees (server rechecks), notes when pars aren't confirmed or there's no attestee; par 3s need no fairway (shared submit rule + `supabase/golf_trip_par3_fairway.sql`, owner runs it — before it, any card with a par 3 was refused on the website too); 4 BUILT 2026-11-25, awaiting phone check: corrections on the scoring sheet's Card — Request a correction (holes + reason) on my submitted card, its status and the organizer's decision / note, the organizer's pending requests with Approve / Deny (note required to deny), submission history; an approved correction reopens only its holes (other holes refuse on the phone and in the database), the attester's re-entry carries the request id, Submit & Save resubmits with those holes; refreshed every 15s, on return and after each action; Trip Settings → Corrections (any day) stays part 2g
**Side:** App + Server + shared `lib/` where needed. Cade requested starting 2d now; 2c remains incomplete and both parts still need phone checks.

**Codex's call:** Keep the existing two-across scoring layout for now. Keep Predict's existing device-local behavior, subject to its outstanding compliance review, and do not expose unfinished scoring as complete.

**Handoff to Cam — 2026-11-24 (partial implementation, not phone-checked or deployed).** `TripGolf.tsx` is mounted from the Golf tab: it has basic section / round selectors and reads the selected round; it uses the native Play leaderboard only when 18 confirmed pars and scoring are available. Match, games, stats, Predict and complete leaderboard behavior are not implemented. `TripScoringSheet.tsx`, `useTripScoring.ts`, and `tripScoring{Card,Engine,Storage,Submit,Transport}.ts` are scaffolding with unit tests; the scoring sheet is **not mounted**, submission is disabled in its UI, and corrections are not implemented. Do not enable it without reviewing account / lifecycle races, offline persistence, conflict and locked-score handling, correction permissions and fresh attestations, verification, submit checks, par-3 statistics, and two-device behavior. The current round loader and data / section / empty states also need parity review. The shared native Play sheet has optional reference-par behavior for this future trip mode; its existing Play defaults remain. 2c and 2d remain unfinished; no real-phone parity check or release verification has been done. Compliance review: `docs/expo-golf-trips-2d-review.md` remains `review_required`.

**Golf tab and round navigation**
- [ ] Open Golf from a trip and return to Home; keep the trip header and tabs. Load the signed-in member's saved trip, setup, rounds and available scoring from `GET /api/app/golf-trips/<id>`; handle loading, signed-out, no access / missing trip, offline and retry without inventing scores or players.
- [ ] Golf-day board: dates, selected day, course / tee times and players, current / upcoming / past states, no course / tee time / players, and the existing play / sit-out display and rules. Round pills select a round and show its course and format, with unset states; keep the selected round visible.
- [ ] Match the current site's section selection for no competition, individual, team, and both: Overview / Board, Match or Matches, Games, Stats when applicable, and Predict only when enabled and applicable. For both team and individual show Team / Indi; preserve the selected view and accessible navigation. Use shared `golfSections` and the same setup rules.
- [ ] Overview / Board: tee sheet or individual leaderboard as appropriate, player names / avatars, rank, scores, through, round and total, ties, gross / net and format-specific order; empty / not-started states. Respect scoring and stats settings. Preserve shared-ball standings-after-round notice and the current prior-round behavior.
- [ ] Team board: tournament summary, team colors and points, selected round, matchups, status and hole-by-hole match details; no matches / unassigned / upcoming / live / final states. Use shared scoring and match rules, not sample results.

**Games, Stats and Predict**
- [ ] Games: show the trip's existing organizer-selected and personal games, rounds and group; create / join / manage the choices and results available in the current screen, using shared game calculations and the saved-trip games route. Handle loading, unavailable, errors, permissions and empty states; do not imply a device-only game is shared.
- [ ] Stats: show the available round / trip statistics and organizer score-change history, including missing-data and disabled states. Use recorded data only; do not fill gaps with fixtures.
- [ ] Predict: preserve the organizer-enabled visibility, available markets, odds, selections and existing play-only coin behavior and states; current website's book is device-local, not a shared account or cash. Review applicable legal, platform and product restrictions before enabling; keep unresolved items `review_required`, and do not imply real money or shared persistence. Leaderboard win chances must use the same shared model as Predict.

**Player & Attest scoring**
- [ ] Show the reusable tuck-in scoring sheet only for a round and member with an eligible scoring seat; hide it before / between rounds or when no seat exists. Restore saved progress and the correct player and attester / attestee, course and confirmed pars. Par is reference only: an untouched hole remains unentered.
- [ ] Scoring, GPS and Card views; hole selector / navigation, strokes for me and the player I attest, putts and enabled fairway / green / penalty stats, par-3 rules, totals and all existing empty / incomplete / locked states. Reuse Play's native scoring building blocks and the shared trip rules. Confirm with Cade whether players remain two across or change to one per row.
- [ ] Compare each person's score with the other phone's attestation; show matched / mismatched only when verified and current, identify disagreements, and allow correction before submission. Show pending / synced / conflict status; never show unsent or disconnected entries as verified.
- [ ] Store unsent changes on the device scoped to account, trip and round; sync idempotently through existing scoring operations and versions. On reconnect / return refresh both sides, retain offline edits, prevent another account from sending them, resolve conflicts by choosing mine or saved, and handle server refusal / locked holes without pretending they saved.
- [ ] Submit & Save only after all required holes, stats and attestations match and changes are synced; server rechecks. Show each refusal or connection error, success, submitted locked card and its saved details. Never submit a different golfer's card.
- [ ] Submitted-card corrections: member requests selected holes with a reason; organizer sees pending requests and approves / denies with optional note; show request status and decision, reopen only approved holes, require fresh attestation and resubmit. Show unavailable / offline / permission and server errors; Settings' separate correction tools remain part 2g.

**Data, safety and finish**
- [ ] Use the existing shared scoring, leaderboard, game, handicap, format, correction and synchronization logic; move screen-only rules to plain `lib/` and make the website use them too. Use `apiJson` / `apiRaw`, the www server and authenticated app routes as required by app-first; extend app routes where needed. No direct private database access from the phone.
- [ ] Record the material-feature compliance review for scores, player data, offline storage, retention / deletion, visibility, games, Predict / coin rules, providers, platform rules and professional review; unresolved issues remain `review_required`. Update the workflow guide, flowchart and generated HTML to match actual behavior.
- [ ] Test shared calculations and both phones: no competition / each competition type, no seat, before / during / after a round, each simulator conditional, mismatches, offline edits, reconnect, stale versions, conflicts, wrong account, submission, corrections and denied access. Check every line on Cade's iPhone alongside the current app; run mobile `npm test`, `npx tsc --noEmit`, `npx expo export --platform ios`, relevant website tests and workflow checks. Commit only our files; never commit `mobile/.env`.

**Questions for Cade:** Should the scoring sheet keep two players across, or put one player on each row? The current website's Predict book is device-only; this checklist retains that behavior subject to review. OK?

### Part 2e checklist — Draft rooms (from `TripDraftRoom`, `TripMatchDraftRoom`, `TripRoundRobin`, `DraftPlayerProfile`, `DraftResetConfirm`, `MatchDraftStatus`; shared `lib/platform/teamDraft`, `teamDraftPicks`, `matchDraft`, `matchDraftSession`, `matchSelection`, `roundRobin`, `draftSchedule`; routes `/api/golf-trips/<id>/team-draft`, `/match-selection`, `/setup`) — APPROVED 2026-11-25; BUILT 2026-11-25, awaiting phone check on two phones: Team Draft room (`TripDraftRoom.tsx`, room rules now shared as `teamDraftRoomState` in teamDraftPicks.ts and used by the website), Match Selection room (`TripSelectionRoom.tsx`), Round robin (`TripRoundRobin.tsx`, saves `roundRobinResults` by reading the latest settings and saving with their revision); Home's shared draft rules now also give the selection rounds, the next round's key and the round-robin lineup key (same key as the website). Rooms refresh every 10s, on return to the app and when a turn timer runs out; closing a room reloads the trip so Home shows Matches Selected / Teams straight away. Player stats in the rooms show "—" (saved trips have none yet, same as the website).
**Side:** App (+ shared `lib/` where a screen-only rule is still inside a website component). No new tables, no new SQL, no new server routes: the app uses the same routes as the website, with the app login.

**What it is.** Today the app's Home → Drafts cards open a "coming in part 2e" placeholder. 2e builds the three rooms they open, so a trip's teams and matches can be picked on the phone.

**1. Team Draft room** (Home → Team Draft card → Enter Draft Room)
- [ ] Header "Draft Room", the countdown to the draft time and the day / time in the corner; organizer sees **Start Draft Now** until it starts, everyone else **Waiting To Start** once the time passes.
- [ ] Team boxes two across: 2 Teams = two tall boxes; Pairs / 3-Ball / 4-Ball = one box per team (captain in spot 1). Snake or Straight order across every team, skipping full teams, stopping when all are full. Whose turn it is.
- [ ] Players pull-up at the bottom (rests partway, tap to raise): the players still available with their stats (HCP, AVG, ADJ, PPG, FWY%, GIR%, BPR; "—" when missing). Tap a player to see their mini profile; **Draft** sends the pick.
- [ ] Only the captain on the clock (or the organizer) can pick; the server decides, and a drafted player stays on that team for good. Organizer: **Reset** (with a confirm) and **Confirm teams** once every spot is full.
- [ ] Stays current: refresh every 10s and when the app comes back (the website also uses live updates). Loading, offline, refused pick, not set up / wrong number of players, and done states.

**2. Match Selection room** (Home → Match Selection card → Enter Selection Room)
- [ ] Same header / countdown / Start Draft Now rules. The VS board: one row per match, [Team A] VS [Team B], each match's tee time from Settings → Golf; a slim bar with the round, whose turn, and the buttons.
- [ ] Tap a box you may fill → the Players pull-up lists that team's players → place. After a placement it moves to the next empty spot. Remove, Submit, Lock, Randomize, Reset and Confirm exactly as the website offers them to captains / the organizer.
- [ ] Round picker when several rounds need matches. Refresh every 10s and on return. After Confirm, Home shows Matches Selected straight away (closes the 2c difference where it waited for a reload), with a "Go to matches" link to the Golf tab.

**3. Round robin results** (Home → round robin card)
- [ ] The standings table (side, W / L / T, PCT; byes don't count) and each pairing with its result; the organizer enters or changes results, saved to the trip's settings exactly like the website (same saved field, same revision check so two phones can't overwrite each other); everyone else sees them read only.

**Same brain / data**
- [ ] Draft and selection rules come from the shared lib files above; any rule still only inside a website component moves to `lib/` and the website uses it too. The app talks only to the existing routes (`apiRaw` with the app login); nothing reads the database directly.

**Not in 2e (my calls, correct me)**
- Live push updates (the website's Supabase Realtime) — the app refreshes every 10s instead; real-time can come with notifications later.
- The simulator's mock drafts / sample players — website only.
- Editing draft date / time / type and captains stays in Trip Settings (part 2g); the rooms link there.

**Done when:** a draft started on the website can be finished on the phone (and the reverse) with the same picks; a phone that isn't on the clock can't pick; match selection confirmed on the phone shows on both; round-robin results entered on one phone show on the other; app tests, type checks, iPhone build and website tests pass. Phone check on two phones.

### Part 2f checklist — Venue, Itinerary and Flights (from `VenuePlaces`, the Itinerary tab in `GolfTripHome` (`ItineraryList`), `ItineraryDetailSheet`, `GolfTripMyTravel` (`GolfTripAddTravel`, `GolfTripAddPlace`, invite people), `GolfTripFlights`; shared `lib/platform/tripTravel`, `golfTripItinerary`, `venuePlaces`, `golfTripFlights`, `roundRsvp`; routes `/plans`, `/places`, `/places/<id>`, `/flights`) — APPROVED 2026-11-25 (Cam: "start 2f and approve"); BUILT 2026-11-25, awaiting phone check: Itinerary tab (`TripItinerary.tsx`: day view, Play / Sit out on this phone, invites, plan sheet with Open in Maps / Edit / Delete, + Add with the same form and checks, Save & Invite), Venue tab (`TripVenue.tsx`: places, categories, filters, hearts, Add to itinerary, Open in Maps), Flights (`TripFlights.tsx`) with the new members-only `GET /api/golf-trips/<id>/flights`; plans save through `useTripPlans` (one save at a time with the revision; stops and says so on a conflict or failure; picks up the saved plans on reload); plan labels now shared in tripTravel.ts. The app's server helper (`apiRaw`) can now send DELETE.
**Side:** App + Server (one small addition) + shared `lib/`. No new tables, no new SQL.

**What it is.** The app's Venue and Itinerary tabs and Home's Flights link still show "coming in part 2f". 2f builds them.

**1. Itinerary tab**
- [ ] One day at a time: < weekday / date >, opening on today when today is a trip day; that day's plans in time order, grouped by type, each a box with the time, title and details. "Nothing planned for today" / "Nothing on the itinerary yet".
- [ ] Golf rounds: Play / Sit out (Sit out asks first), locked once the tee time (or the day) has started; Live / Playing tag. Kept on this device, exactly as the website does today (`roundRsvp`, device only).
- [ ] Invites from other members: Accept / Decline (Decline asks first), "Invited by …", Going.
- [ ] Tap a plan → its detail sheet (type, title, when, where, who's going, Open in Maps when it has a place; Delete for my own plans, asks first).
- [ ] **+ Add**: Flight / Ride or rental car / Lodging / Other plans → the same form and checks as the website (`checkTravelInput`, `cleanDetails`); Save, or Save & Invite → pick members. Edit my own plans.
- [ ] Saved to my account through `/api/golf-trips/<id>/plans` with the revision check (one save at a time; "changed on another device" reloads instead of overwriting). Offline / not installed / refused states shown, never pretending it saved.

**2. Venue tab** (members of a saved trip)
- [ ] Search pill with the destination, category circles (Food, Bars & Breweries, Golf, Coffee, To Do), filters (distance, category, minimum Maroon Rating, saved by our group, sort), place cards (category art, distance, heart, name, address, detail, badge, Maroon Rating stars), **Add to itinerary** (opens the Other plans form with the place filled in) and **Open in Maps** (Apple Maps on iPhone). Credit line.
- [ ] Loading, no destination, "Places are coming soon" (not installed), "Finding places", no results and error states. Heart answers at once and flips back if saving fails.

**3. Flights** (Home → Flights)
- [ ] My own flights grouped Getting There / Heading Home: airline, flight number, route, departs / arrives (local times), confirmation and notes; add, edit, delete (asks first) with the same checks as the server. "Only you can see your flights."
- [ ] **Server addition:** `GET /api/golf-trips/<id>/flights` (members only, my own flights; the website page loads them on the server, the app needs a route). Not installed → "Saving flights isn't switched on yet."

**Same brain:** the plan labels (`whenLabel`, `rowLabel`, `placeLabel`) move from `GolfTripMyTravel` into `lib/platform/tripTravel.ts` and the website uses them from there.

**Not in 2f (my calls):** the website's old Venue summary page (only spectators / non-saved trips see it); the photo hero (no real photos yet); live flight status (no flight provider yet).

**Done when:** a plan added on the phone shows on the website's Itinerary (and the reverse); invites and Play / Sit out work; places load, hearts save and Add to itinerary puts the place on the itinerary; flights add / edit / delete; app tests, type checks, iPhone build and website tests pass.

### Part 2g checklist — Trip Settings + imported trips (from `SavedTripSettingsWorkspace`, `GolfTripSettingsPreview`, `GolfTripMembers`, `TripLiveSettings`, `GolfTripCorrections`, `GolfTripPredictSettings`, `TripRoundPars`, `RoundCompetitionSettings`, `GolfGameScoringSettings`, the delete page, `ImportedGolfTripHome`, `PastTripImport`, `GolfTripHistory`; shared `lib/platform/tripSettingsSections`, `savedTripSetup`, `liveVisibility`, `golfTripMembers`, `tripCorrections`, `predictBets`, `importedTripPresentation`; routes `/setup`, `/members`, `/live`, `/leave`, `/invite-code`, `/scoring/corrections`, `/round-pars`, `DELETE /api/golf-trips/<id>`) — APPROVED 2026-11-25 (Cam: "start and approve 2g"); slice 1 BUILT 2026-11-25, awaiting phone check (`TripSettings.tsx` opened from the trip's gear; settings saved by `useTripSetup`, which re-reads the latest settings and saves with their revision). Deny on a correction uses the iPhone text prompt (Android comes with the Android build). The app's `apiRaw` can now send PATCH. Slice 2 BUILT 2026-11-25, awaiting phone check (`TripSetupEditors.tsx`: Golf Schedule — golf on arrival / departure, rounds per day, course names, tee times; Games per round; Individual / Team Competition — type, competition rounds, each round's format, team names, Manual / Draft / Random with draft order, type, day, time and captains, manual teams; Skins — on, scoring, rounds and players; Match Selection — all rounds or per round, method, selection type, day and time; General Settings editing — name / destination (trip details route), arrival, length, player amount). Schedule rules shared as `lib/platform/tripScheduleView.ts`, tested against the server's setupPlan. Rounds lock once their day has come (the website locks once play starts). Course changes are typed names (no course search in the app's schedule yet), so a changed round has no course link until it's picked on the website. Slice 3 BUILT 2026-11-25, awaiting phone check: the imported past trip page (`ImportedTrip.tsx`: Past trip, headline, the Golf tab read only with Stats) and Import past trip (`app/trips/import.tsx`: the website's 7-step walkthrough with the same shared checks; the spreadsheet upload stays on the website); Settings → History lists the saved past trips (remove; adding rounds and scores there stays on the website).
**Side:** App + shared `lib/` where a screen-only rule is still inside a website component. No new tables or SQL expected.

**What it is.** The trip's gear icon and the imported past trips still open "coming in part 2g". 2g builds Trip Settings (the same General / Organizer card grid as the website) and the imported trip page. Built in three slices:

**Slice 1 — Settings home and the everyday sections**
- [ ] Settings home: General (everyone) and Organizer (organizer only) card grids, same cards and order as the website (`tripSettingsSections`).
- [ ] **Players:** The Maroon Live (organizer picks who can watch / players can share; the link for those allowed), the trip's invite code, members with Organizer / Member / Invited / Declined badges, organizer: invite someone (name + optional email → invite link to copy), new invite link, cancel invite, remove member (asks first); members: Leave trip (asks first).
- [ ] **General Settings:** trip name, destination, dates, player amount and golf schedule shown; editing them is slice 2 (with the other setup editors).
- [ ] **Notifications** and **Scorecard View:** what the app does today (scoring opens from the bottom sheet; push notifications aren't in the app yet) — no fake switches.
- [ ] **Show tips again** (the first-visit tips come back on the trip page).
- [ ] **Player Scoring** (organizer): Player Stats on / off and the fields players enter, saved to the trip's settings; the trip's corrections list on any day with Approve / Deny where allowed.
- [ ] **Predict** (organizer): Predict on / off and each bet on / off, saved to the trip's settings (same as the website).
- [ ] **Delete Trip** (organizer): explains what's lost, asks twice, then deletes and goes back to Golf Trips.
- [ ] Settings save through `/api/golf-trips/<id>/setup` by reading the latest settings and saving them back with their revision (never overwriting a change made on another device); players see everything read only.

**Slice 2 — Setup editors:** Golf Schedule (courses, dates, tee times, pars), Games, Individual / Team Competition (formats, teams, captains, draft settings), Skins, Match Selection, and editing General Settings.

**Slice 3 — Imported trips:** the imported past trip page (results, leaderboard, stats) and Import past trip / History.

**Done when (slice 1):** each section above works on the phone and matches the website; a setting changed on the phone shows on the website; players can't change organizer settings; app tests, type checks, iPhone build and website tests pass.

### Balata Live stays in the app (owner request 2026-11-25) — AWAITING APPROVAL
**Side:** App. No new tables, SQL or server routes (the app uses the website's existing `/api/live` and `/api/watch/<code>` with the app login). The website is unchanged: on the website, Balata Live keeps opening the website's pages.

**What changes and why.** In the app, two places still send people to the website:
- Golf Trips tab → **Balata Live** ("Check out other trips happening now") opens the website's directory.
- Watching a trip / tournament / league you aren't on (from the directory) only exists on the website.
(A trip's own Home → Balata Live → View already stays in the app: it opens that trip's Golf tab.)

**What gets built in the app**
- [ ] **Balata Live directory** (from the Golf Trips tab): search, then Live / Upcoming / Past sections, each event with its kind (trip, tournament, league), name, dates, course or place and player count — the same list as the website (`/api/live`, shared `liveDirectory` rules).
- [ ] **Watching an event** (tap a row), read only, refreshing on its own:
  - a **trip** → the same Golf tab read-only view as imported trips (leaderboard, matches, stats), built from `/api/watch/<code>` with the shared trip rules;
  - a **tournament** → the app's existing spectator tournament view (`TournamentDetail` with `spectator`);
  - a **league** → stays on the website for now (the app has no read-only league view yet) — opens in the phone's browser, said plainly.
- [ ] Share / Copy on Balata Live keep sending the web link (people without the app need it).

**Not in this (my calls):** the website's scrolling "TV mode"; opening a Balata Live link someone texts you straight into the app (needs "universal links" set up in a proper app build — can come later); a league watch view.

**Done when:** from the app, Balata Live → any trip or tournament opens inside the app; the website behaves exactly as before; app tests, type checks and the iPhone build pass.

### Predict follows the account (owner request 2026-11-25) — APPROVED 2026-11-25 — BUILT 2026-11-25 (2d slice 2): shared maths `lib/platform/predictBook.ts`, loader `predictWalletClient.ts`, server `predictBookServer.ts`, route `/api/golf-trips/<id>/predict-book`, table `supabase/golf_trip_predict_books.sql` (owner runs it; until then Predict stays on the device). Organizer switches were already saved in the trip's settings on the website.

**Side:** Server + App + Website (+ one new Supabase table the owner runs).

**What changes and why.** Today Predict (play-only Maroon Coins, never real money) is kept only on the device:
- **The coin wallet** (`golfTripPredictBook`) is one per phone or browser, shared by every trip.
- **The organizer's Predict on / off and bet switches** (`golfTripPredict`) are also one per device. Another phone always sees the default (on).

The owner wants Predict to follow the account. Sign in anywhere, see the same coins and picks.

**How (my calls, correct me).**
- **One wallet per player per trip**, starting at 1,000 coins. Each trip starts fresh, so coins from one trip don't carry into the next.
- **New table `golf_trip_predict_books`.** It holds: trip, player, balance, positions (what you bought: market, outcome, shares, coins paid) and a version number.
  - **Who can see it:** only the player themselves. The server reads and writes it.
  - **Delete:** removing a trip or a player removes their wallet.
  - **SQL file:** `supabase/golf_trip_predict_books.sql`. The owner runs it in Supabase. Its comments explain what it does.
- **Server route `/api/golf-trips/<id>/predict-book`:**
  - **GET** gives back your wallet, or a fresh 1,000-coin one.
  - **PUT** saves a buy or sell.
  - **Members only.** It works with the website login and the app login.
  - **Two phones can't overwrite each other.** Each save says which version it started from. If the other phone saved in between, the server answers "changed elsewhere" and the screen reloads your wallet.
  - **The server checks the maths:** never spending more coins than you have, and only selling what you own.
- **The organizer's Predict on / off and bet switches** move into the trip's saved settings (Trip Settings). Every member and every device then sees the same thing. Editing them stays in Settings (part 2g on the app; the website's existing Settings screen saves there too).
- **Moving over:** if the database table isn't installed yet, Predict keeps working on the device exactly as today and says nothing. Once the table is there, the first time you open Predict, any coins on this device for this trip are copied to your account once, then the account copy is used.
- **Same brain:** the buy / sell maths moves into shared `lib/` code, so the website and the app give the same results.
- **Still play-only:** no money, no prizes, no cash-out. The wallet says "Maroon Coins — play only".

**Done when:**
- Buying on the website, then opening the same trip on the phone, shows the same coins and positions, and the reverse.
- Two phones buying at once never lose a trade.
- The organizer turning Predict off hides it for everyone.
- Tests cover the maths, the version conflict, members-only access and not installed / offline.
- Website tests, app tests and type checks pass.
## Feature: Expo app Step 3 — Profile (owner request 2026-11-25) — FAST MODE (owner: build without stopping; checklists are the record; look fixed later with screenshots)

**Side:** App (`mobile/`). Server unchanged (every route already takes the app login). Cam builds Golf Trips in parallel: this step stays out of `mobile/src/app/trips/`, `mobile/src/components/trips/`, `mobile/src/lib/trip*`.

**Parts (each committed on its own):** 3a My profile · 3b Edit profile + photo · 3c Friends, Find golfers, someone else's profile, their friends, Compare · 3d Settings, Delete account, Content team.

### 3a checklist — My profile (from `ProfileView`, `ProfileHistory`, `PlayerRoundsList`, `ProfileRoundSheet`, `ProfileStats`; data `GET /api/app/profile`) — BUILT 2026-11-25, committed, not phone-checked
- [ ] Maroon top: pencil (Edit, top left, when allowed), search with the friend-request badge, gear (Settings); photo or gold-ring initials; name, @username; Friends (tap → Friends) · Rounds · Handicap; bio; up to 4 socials (2 × 2, open in the browser).
- [ ] Tabs Overview · Rounds · Stats on the cream body.
- [ ] Overview: Tournaments (year · name, team, Captain; legacy years) and Golf trips (name, destination · dates · Past), each with its empty / can't-load line.
- [ ] Rounds: newest first; the P / T / L / C letter; course; date (+ the trip / league / tourney name); score; the differential, "9+9", "Waiting for 9" or "Not counted" (shared `nineHolePairs`). Tap → the round sheet: scorecard (OUT / IN / TOT, birdie circles, bogey boxes), Round to par, Score, Handicap differential.
- [ ] Stats (shared `roundStats`): Handicap · Scoring Avg. · Low Score; Scoring by par; Tee to green meters (Fairways, GIR, Scrambling), putting; Most played. Empty: "Stats will show here once you finish rounds."
- [ ] Codex/Claude's calls: the old Maroon handicap history (legacy `HandicapHome`) and the dev-only "sample stats" stay website-only; Compare comes with 3c.

### 3b checklist — Edit profile + photo (from `EditProfileScreen`; data `GET /api/app/profile?view=edit`) — BUILT 2026-11-25, committed, not phone-checked
- [ ] Back (asks "Discard changes?" when something changed) · Edit profile · Save (dim until something changes; saves Name / Username / Bio / Gender together with `PATCH /api/account/profile`, rules from the shared `profileEdit.ts`).
- [ ] Photo + gold-ring avatar side by side; "Edit picture or avatar" → Change / Add a photo (the iPhone photo picker with its square crop, under 3 MB, `POST /api/account/photo`) or Remove photo; "Profile photos are coming soon" when not switched on.
- [ ] Name, Username (shows the username rule once changed), Bio (150 max, count), Socials "N of 4" → list, remove, + Add social → pick an app → type → Save (shared `socialFromInput`, `PUT /api/account/links`), Gender → Man / Woman / Prefer not to say (private; saves with Save).
- [ ] Private profile switch with the shared explanation (`lib/profile/privacyExplain.ts`, moved out of the website's PrivacySetting), saves at once (`PUT /api/account/privacy`), goes back on failure.
- [ ] Claude's calls: the website's move-and-scale cropper → the iPhone's own square crop.

## Feature: Expo Tourneys migration (2026-11-25, in progress)
**Side:** App + Server

Owner requested a faster area-by-area native migration while Profile is being built separately. Reuse existing app APIs, business rules and components; build functional slices before visual polish. The first slice lists the signed-in player's current code tournaments and past code and platform tournaments using `/api/app/tourneys?view=join`, with loading, empty, error and refresh states. Rows are currently read-only. No data mutation is introduced.

Nothing-missing checklist (in progress; compare website and simulator before completing):
- [x] Native Tourneys landing and account-scoped current / past list, loading, error, empty and refresh.
- [ ] Create a tournament and organizer access, including all setup and error states.
- [ ] Join by code and invitations, including invalid, ended, existing-member and signed-out states.
- [ ] Search public events and Live / Upcoming / Past, and open eligible events.
- [ ] Open current and historic tournaments, My Tournaments and organizer Studio; preserve permissions.
- [ ] Player scoring, attestation, leaderboard and tournament-specific settings and states.
- [ ] Inventory all existing buttons, screens, simulator conditionals and permissions; verify parity and side-by-side on a real phone.

Codex's call: the first list remains read-only until native detail screens exist; do not route private tournament links through a browser session that may not be signed in. All later items and real-phone verification remain outstanding. Compliance review: `docs/expo-tourneys-review.md`; review_required.

### 3c checklist — Friends, Find golfers, someone's profile, their friends, Compare (from `ProfileSearch`, `FriendToggle`, `UserFriendsList`, `CompareRings`) — BUILT 2026-11-25, committed, not phone-checked
- [ ] Search golfers: Search · Friends · Suggested tabs; Search = friend requests (Accept / ✕) + Recent (on the phone, Clear all, ✕) before typing, results after 2+ letters (🔒 on Private); Friends = mine, typing narrows, "N friends"; Suggested = mutual friends / "Suggested for you"; typing there jumps to Search. Row buttons: ✓ Friends · Requested · Accept · Add.
- [ ] Someone's profile (`?view=user`): Back, @username (lock when Private), Rounds · Friends · Handicap, name, bio, socials, Add friend toggle (Friends · Trip can't switch off), Compare (→ my Stats with them picked); Private = top only + "Private Profile"; my own username → my profile; not found.
- [ ] Their friends (`?view=user-friends`): search, "N friends", You / Friends / Requested / Accept / Add; Private → "Their friends list is hidden."
- [ ] Compare (my Stats): pick a friend / someone I've played with, or search every player; the 8 shared stats (`lib/profile/compareMetrics.ts`, moved out of the website's CompareRings), lower-is-better marked, numbers always written; private / not found / error. Claude's call: two bars per stat instead of rings for now.
### 3d checklist — Settings + Delete account (from `SettingsView`, `ChangePasswordSetting`, `DevicesSetting`, `PreferenceSettings`, `OrganizerOffers`, `DeleteAccountFlow`; data `GET /api/app/profile?view=settings` / `?view=delete`) — BUILT 2026-11-25, committed, not phone-checked
- [ ] Account: email; Change password (current, new, again, the shared password rule, "Forgot it?" opens the website reset page; the phone keeps the fresh login the server hands back); Devices: Sign out of other devices (phone keeps its new login) / Sign out everywhere (this phone goes back to Sign in), both need the password; Delete account row.
- [ ] Notifications: Push + Email switch for every type in the shared master list; each change saves straight away, a failed save puts the switch back. Golf preferences: Distance, Usual tees (incl. Not set), Score entry. Not set up on the server yet → "coming soon".
- [ ] Organizer: intro line; Organizer offers (Accept / Decline, "You accepted" / "You declined") or "No offers right now"; Content team (admins only) opens the website. Claude's call: Content team stays on the website (desktop admin tool).
- [ ] Tutorials: Golf Trips → replays the Trip Builder Learn + tour. Help & legal: Contact us (website), Terms + Privacy "Coming soon", App version. Sign out.
- [ ] Delete account: Deleted / Kept-without-your-name lists (shared `lib/account/deletionCopy.ts`), each trip you organize (outcome text, ask a member to take over, Withdraw request), password + type DELETE; "closed" vs "deleted" result from the server, then Done signs this phone out.
- Claude's call: Appearance (dark mode) left out until the screenshot look pass.

**2026-11-25 Tourneys continuation (App + Server):** Native Join with code uses the existing lookup and join handlers via `/api/app/code-tournaments/*`, accepts a net handicap and opens a member-only overview; current and ended code rows open the same overview. Existing members and ended events follow the existing handler behavior. Platform-history detail, creation, search, full event controls, scoring, complete parity inventory and phone checks remain outstanding. App routes require deployment. Review: `docs/expo-tourneys-review.md`, review_required.

**2026-11-25 Tourneys leaderboard continuation ? Side: App:** Code tournament details now use the shared leaderboard ranking, net/gross and tee-sheet rules, round selection, cut summary and manual refresh. The event page, score entry, automatic updates, full parity and phone checks remain outstanding; `docs/expo-tourneys-review.md` remains review_required.

**2026-11-25 Tourneys public discovery continuation**
**Side:** App + Server
Native Tourneys searches public events by name/location and optional date, groups Live, Upcoming and Past with shared rules and opens the sanitized spectator leaderboard. Spectators do not see member tee sheets. Existing public access rules remain in force. App endpoints require deployment; phone verification, creation, scoring and remaining parity are outstanding. Review: `docs/expo-tourneys-review.md`, review_required.

**2026-11-25 Expo tournament creation continuation**
**Side:** App + Server
Native creation uses existing tournament and course handlers for name, gross/net, organizer participation, handicap, one or more courses, tees and dates. It offers copy/share of the join code and an entry to the member overview. Course/provider attribution is displayed. Organizer settings, invitations, scoring, full parity inventory and phone checks remain outstanding. New app endpoints require server deployment. Review: docs/expo-tourneys-review.md, review_required.

**2026-11-25 Expo tournament scoring continuation**
**Side:** App + Server
Eligible code tournament members can enter or clear a hole, attest the assigned player and submit a completed matching card using existing shared rules and server handlers. Entries await acknowledgement and are not queued offline. Full scoring UX, tournament organizer settings, invitations, platform tournament history, parity and phone checks remain outstanding. App route changes require server deployment. Review: docs/expo-tourneys-review.md, review_required.

**2026-11-25 Expo organizer controls continuation**
**Side:** App + Server
Code tournament organizers can copy/share the code, change spectator visibility and player link sharing, set or remove a cut and confirm ending the event using existing server rules. Tee-sheet editing, adding rounds, PDFs, deletion, invitations, platform tournament paths, full parity and phone checks remain outstanding. Review: docs/expo-tourneys-review.md, review_required; deployment unverified.

**2026-11-25 Expo tournament tee-sheet continuation**
**Side:** App + Server
Organizers select a round, move players, edit tee times and starting holes, and save through existing server authorization. Automatic grouping/timing presets, further organizer settings, invitations, historical platform tournament paths, scoring parity and phone checks remain outstanding. Review: docs/expo-tourneys-review.md, review_required. Deployment unverified.

**2026-11-25 Expo tournament invitation and document continuation**
**Side:** App + Server
Signed-in players can paste first-party tournament invitation links, inspect the existing preview and join with a handicap when required; members can open the existing Info PDF and viewers can open an available round pin sheet. Automatic app links, organizer document uploads/removals, remaining event paths and parity and real-phone checks remain outstanding. Existing public storage behavior is unchanged. Review: docs/expo-tourneys-review.md, review_required. New app invitation endpoint requires deployment.

## Feature: Expo app Step 4 — Sign up + onboarding (owner request 2026-11-25) — FAST MODE

**Side:** App (uses the existing website routes; no new server routes, no SQL). The live flow is V2 (MAROON_V2_ONBOARDING=on in production): email → code → password → name → birthday → photo → Last step → Profile Created.

### Checklist (from `components/onboarding/*`, `lib/account/onboardingRoutes.ts`, `lib/account/onboardingClient.ts`) — BUILT 2026-11-25, committed, not phone-checked
- [ ] The app follows the server's step (`GET /api/account/onboarding`): signed out → Welcome / Sign up / Log in; signed in but not finished → the first unfinished step; Active → the tabs. Asked once per account (a login refresh doesn't ask again); a failed check → "We couldn't check your account" + Try again + Sign out, never the tabs.
- [ ] Welcome: the M, Sign up, Log in (+ the under-13 message after a Birthday that closed the account).
- [ ] Sign up: email → `POST /api/auth/signup` → Email Verification; an email that already has an account → the message and Log in (email filled in). "By continuing, you agree…". No Google / Apple on Sign up (beta decision 2026-10-30).
- [ ] Email Verification / Enter Code To Reset: 6 boxes (paste / auto-fill works, verifies on the 6th digit), Resend code, help email. `POST /api/auth/verify-code` with `client: "app"`: sign-up keeps the login on the phone; reset only holds it in memory for the next screen.
- [ ] Log in: email or username + password (eye) through `POST /api/auth/login` (`client: "app"`); not verified → a fresh code + the code screen; "Password saved" notice after a reset; Forgot password?.
- [ ] Forgot password → code → Set a new password (same password rules) → every device signed out → Log in.
- [ ] Create a password (right after the code, `POST /api/auth/create-password`, "already set" carries on) and the Terms / Privacy versions recorded then (not fatal).
- [ ] What's your name? (first, last, username filled from the name until edited; `suggestUsername` moved to `lib/profile/profileEdit.ts`, shared) → `POST /api/account/profile`.
- [ ] What's your birthday? (date wheel, saved once) → 13+ → Photo, or Play for an older account that only needed it; under 13 → the server closes it, the phone signs out, Welcome says why.
- [ ] Add a profile image (optional, square crop) → `POST /api/account/photo`; Skip for now.
- [ ] Last step!: Public profile (off = Private), Notifications (shown, nothing to save yet, like the website), Terms line when still needed → privacy, terms, `POST /api/account/finish`; failures say which step is missing; one Finish at a time.
- [ ] Profile Created!: the M grows in with buzzes, then Let's go → Play.
- [ ] Blocked accounts (under 13 / being reviewed / closed) → their message + Sign out.
- Claude's calls: Set a new password uses the reset code's login directly on the phone (the website's `/api/auth/reset-password` only reads website cookies), same steps: set the password, clear the "no password yet" flag via Create a password when needed, sign every device out. No separate "Email confirmed" screen: the code goes straight to Create a password. Profile Created's M grows in instead of the hand-drawn line (screenshot pass). Google / Apple on Log in wait until they're switched on and checked for the app.

**2026-11-25 Expo tournament PDF management continuation**
**Side:** App + Server
Organizers select, upload, replace or remove Info and round pin-sheet PDFs via the existing server-authorized handler and existing public storage. Device picker, MIME/size limits, storage and authorization need real-phone verification. New app endpoint requires deployment; remaining tournament parity is outstanding. Review: docs/expo-tourneys-review.md, review_required.

**2026-11-25 Expo tournament add-round continuation**
**Side:** App + Server
Organizers of a live code tournament can search existing course sources, choose a scorecard and tee and add a dated round after the last existing round, up to the existing limit of ten. Uses existing app course and tournament handlers. Full parity, deployment and phone checks remain outstanding. Review: docs/expo-tourneys-review.md, review_required.

**2026-11-25 Expo platform tournament overview continuation**
**Side:** App + Server
Active and past platform and legacy tournament rows open read-only native summaries using existing roster-checked play and public-site data routes. Overview, standings, matches, players and schedule show available data; detailed event actions and parity remain outstanding. No new API routes. Device checks and deployment verification remain outstanding. Review: docs/expo-tourneys-review.md, review_required.

**2026-11-25 Expo tournament scorecard comparison continuation**
**Side:** App
The code tournament scoring view shows saved player and attester entries for each hole, highlights missing/mismatched scores and supports tapping a hole to edit. Existing server rules and online-only saves are unchanged. Full scoring parity, deployment and real-phone verification remain outstanding. Review: docs/expo-tourneys-review.md, review_required.

**2026-11-25 Expo tournament leaderboard scorecard continuation**
**Side:** App
Selecting a player in the code-tournament leaderboard displays the selected round?s saved strokes and pars and shared gross/net summary. Uses existing member or sanitized public data; no new writes. Player profile parity, device checks and deployment verification remain outstanding. Review: docs/expo-tourneys-review.md, review_required.

**2026-11-25 Expo tournament golfer profile link continuation**
**Side:** App
A code-tournament member or signed-in public spectator can open a golfer?s native profile from the scorecard when a username is available; existing profile privacy checks apply. The tournament sheet closes before navigating. Modal, back behavior and privacy require phone verification; complete tournament parity remains outstanding. Review: docs/expo-tourneys-review.md, review_required.

**2026-11-25 Expo tournament live refresh continuation**
**Side:** App
Open code-tournament member and public views refresh through existing endpoints every five seconds while the app is active and on foreground return; network errors preserve last data, explicit access loss removes it. Manual refresh and server-acknowledged scoring remain. Concurrent edits, visibility changes, lifecycle and real-phone verification remain outstanding. Review: docs/expo-tourneys-review.md, review_required.

## Feature: Expo app Step 5 — Leagues (owner request 2026-11-25) — FAST MODE

**Side:** App (uses the existing `/api/leagues*` routes, which accept the app's Bearer login; shared rules stay in `lib/platform/leagues.ts`; no SQL).

**Parts (each committed on its own):** 5a Leagues tab, Create, Join, the league (Leaderboard · Skins · Pairs · Group · Tee Times) + the scorer's group card · 5b League Settings (organizer).

### 5a checklist (from `components/platform/Leagues.tsx` + `LeagueHome.tsx`)
- [ ] Leagues tab: Create a league, Join with a code (the same code card as Play / Golf Trips), my leagues under Live · Upcoming · Past (name, course · day · N players); empty "No leagues yet…"; loading / error; pull to refresh.
- [ ] Create a league: course search (the Play course search) → tees → date; 18-hole courses only; name, Leaderboard Gross / Net, I'm playing (+ handicap index, -10 to 54) → `POST /api/leagues` → League created: the invite code card (Copy, Share) → Open league.
- [ ] Join (`/leagues/join?code=`): lookup (name, course · day · organizer · players), already in → Open league, ended → says so, no league → "No league has the code…", handicap (optional) → Join league → the league.
- [ ] The league: name, course, the problem line, tabs Leaderboard · Skins (when on) · Pairs (when on) · Group (when I'm in one) · Tee Times; refreshes every 5 seconds while open; a change shows at once and is sent in order (a refresh never undoes it).
- [ ] Leaderboard: Pos (T2 ties) · Player · To par · Thru (F) · Gross/Net total; my row marked.
- [ ] Skins: totals, then each hole (winner / Tie / ×value); the organizer's Carryover switch.
- [ ] Pairs: not drawn yet message; format · Net/Gross · winners; each segment's standings (points or to par), Final + winners.
- [ ] Group: my group's game (the scorer picks it with the Play game picker; teams, Net, Birdies double; "needs N players"); everyone sees the standings; no game → "{scorer} can pick one."
- [ ] Tee Times: each group (time or TBD, hole, Card in / Not started / Thru N / Finished), players + handicaps, Scorer tag, not-in-a-group list; none yet message.
- [ ] Scorer: the Play tuck-in scoring sheet for the whole group (par is reference only), group game taps per hole, Submit card (then locked); everyone else: "{scorer} keeps your group's card."
- Claude's calls: the Tap-in invite card and TV link stay on the website for now (The Maroon Live is a website screen); the sample league preview isn't in the app.

### 5b checklist — League Settings (organizer, gear on the league)
- [ ] The invite code (Copy, Share). Who can watch (Public / Link only / Private + players can share), saved straight away.
- [ ] Tee Times editor: first time, every N min, Off 1 / 1 & 10 / Shotgun → Make / Re-make (asks first); each group's time, hole, scorer; move a player to another group or a new one; add someone who joined later.
- [ ] Leaderboard Gross / Net. Skins on/off, Gross/Net, ties carry over / no skin.
- [ ] Pairs: on/off, format (+ blurb), Gross/Net, winners segments, how pairs are drawn (+ blurb), Draw / Re-draw, Lock, Unlock to re-draw (before scores), the pairs list, late-joiner note.
- [ ] Copy this league (new date) → opens the copy; End league (asks; scores lock); Delete league (asks) → back to Leagues.
- Claude's call: emailing the code stays on the website (Share covers the phone).

**2026-11-25 Expo tournament player invitations continuation**
**Side:** App + Server
Organizers can enter and validate player names, emails and net handicaps, then explicitly send individual invitations through the existing organizer-authorized service. The screen reports email delivery and permits copying or sharing returned individual links. CSV/Excel import, provider configuration, deployment and real-phone verification remain outstanding. Review: docs/expo-tourneys-review.md, review_required.

**2026-11-25 Expo tournament invitation file preview continuation**
**Side:** App + Server
Organizers can choose a CSV or Excel file up to 5 MB, send it to an organizer-authorized in-memory preview using existing spreadsheet and invitation validation, review row problems and add valid rows to the invitation list. Sending remains a separate action; the preview intentionally stores no file. Server deployment, file-picker and privacy checks on a phone and full tournament parity remain outstanding. Review: docs/expo-tourneys-review.md, review_required.

**2026-11-25 Expo tournament tee-sheet presets continuation**
**Side:** App
Organizers can apply first tee/interval and start patterns, randomize or pair by prior scores using existing shared rules. These are drafts until saved; changed player lists block saving until the round is reopened. Existing attestation assignments follow tee groups. Concurrent-edit handling and real-phone verification remain outstanding. Review: docs/expo-tourneys-review.md, review_required.

**2026-11-25 Expo tournament deletion continuation**
**Side:** App + Server
Organizers can confirm deletion of a code tournament via the existing organizer-authorized handler; related database records are removed and existing server code attempts PDF cleanup. Accounts remain. PDF cleanup failures, phone confirmation and deployment remain unverified. No tournament was deleted in testing. Review: docs/expo-tourneys-review.md, review_required.

**2026-11-25 Expo tournament live and TV sharing continuation**
**Side:** App
Organizer settings show permitted existing live and TV links for public or link-only code tournaments, with open/copy/share and TV board selection. Private events do not show links; server visibility enforcement remains authoritative. Deployment, device checks, automatic app links and full tournament parity remain outstanding. Review: docs/expo-tourneys-review.md, review_required.

**2026-11-25 Expo tournament scoring refresh safeguards**
**Side:** App
Bind unsaved scores to tournament, round, hole and player; reject a draft after a refreshed assignment changes. Block tee-sheet drafts when a refreshed saved sheet changed and require reopening. These checks are not atomic server-side concurrency protection; verify on a phone with simultaneous edits. No API or database changes. Review: docs/expo-tourneys-review.md, review_required.

**2026-11-25 Expo tournament score save recovery**
**Side:** App
After an uncertain score write or failed follow-up read, scoring writes are blocked until an explicit successful refresh; the uncertain entry remains visible for review. A confirmed write clears the entry. Online-only, server-side atomic conflict handling and real-phone checks remain outstanding. Review: docs/expo-tourneys-review.md, review_required.

**2026-11-25 Expo tournament tee-sheet save recovery**
**Side:** App
An uncertain tee-sheet write or failed follow-up read blocks further saves until a successful refresh and explicit round selection; the draft remains visible until that selection. This does not provide atomic server-side conflict protection. Deployment and phone verification remain outstanding. Review: docs/expo-tourneys-review.md, review_required.

**2026-11-25 Expo tournament add-round recovery**
**Side:** App
An uncertain round write or failed follow-up read blocks another add until a successful refresh and explicit review of the current rounds; the draft remains visible. There is no automatic retry or atomic server idempotency. Deployment and phone verification remain outstanding. Review: docs/expo-tourneys-review.md, review_required.

**2026-11-25 Expo tournament organizer settings recovery**
**Side:** App
Uncertain settings or deletion responses and unsuccessful post-save reads require refresh before further settings changes; live links are hidden until refresh succeeds. Changed or uncertain cut drafts require loading the saved cut. This is not atomic server conflict protection. Deployment and phone verification remain outstanding. Review: docs/expo-tourneys-review.md, review_required.

## Feature: Expo app Step 6 — Phone notifications (owner request 2026-11-25) — FAST MODE

**Side:** App + Server. Real lock-screen notifications for the iPhone / Android app through Expo's free push service, built on the existing master list (`lib/notifications/catalog.ts`: types, approved V1–V3 wording, Settings switches).

### 6a checklist — the foundation + the first real notification — BUILT 2026-11-25, committed, NOT live yet
- [ ] Database: `supabase/push_devices.sql` (NOT run): `push_devices` (Expo push address, whose phone, ios/android; one account per phone) + `notification_wording_last` (never the same wording twice in a row); both removed when an account is closed; service role only.
- [ ] Server: `lib/notifications/expoPush.ts` (pure, tested: message, batches of 100, Expo's answers; a removed phone is forgotten) + `lib/notifications/pushServer.ts` (`sendPush`: Settings → Notifications → Push switch per type, picks a wording, sends to every phone the person signed up). Nothing is sent before the SQL is run.
- [ ] Routes: `POST / DELETE /api/app/push-devices` (turn this phone on / off), `POST /api/app/push-test` (send myself a test); both in `lib/account/accessPolicy.ts`.
- [ ] First real type: **Friend request** (sent when someone sends you one), next to the existing email.
- [ ] App: `expo-notifications` + `expo-device`; the "Allow notifications?" prompt right after Finish when the Last step's Notifications switch is on; Settings → Notifications → Phone notifications (On / Off / Off in iPhone Settings / Not on this device / Coming soon) + Send a test notification; Sign out stops this phone's notifications first; tapping a notification opens the matching screen (`mobile/src/lib/pushRoutes.ts`, tested); a notification that arrives while the app is open shows as a banner.
- **Cade's steps before it works (no code):** 1. run `supabase/push_devices.sql`; 2. `cd mobile` → `npx eas init` (makes the app's Expo project id in app.json); 3. an EAS development build on the iPhone (Expo Go can't receive real notifications on Android, and Apple needs the push key, which EAS sets up from the Apple Developer account); 4. deploy + promote the website.
- Claude's calls: Expo's push service (free, one API for iPhone + Android) instead of Apple / Firebase directly; Highlights-sheet types (big moments, travel, announcements) aren't sent from here yet; the Live Activity and home-screen widget stay later (native Swift).

### 6b checklist — the trip notifications that have something to hook into — BUILT 2026-11-26, committed, not phone-checked
- [ ] **Trip invite** (`inviteGolfTripMember`): when the invited email belongs to a Maroon account, they get "You're invited to {Trip}"; tapping opens the invite's Accept / Decline screen (`/golf-trips/invite/<token>` → app `/trips/invite`).
- [ ] **Your turn to pick** (Team Draft start + every pick): the captain now on the clock (not when they just picked themselves).
- [ ] **Opponent submitted** (Submit & Save): everyone in that group who hasn't submitted yet.
- [ ] **Round final**: when the last card of the round is submitted, everyone on the trip.
- [ ] **Card mismatch**: a card refused for not matching → both players hear which hole (owner decision 2026-11-26).
- All in `lib/notifications/tripPushes.ts`, sent without waiting; they never change what the screen answers.
- **Not hooked up, nothing to hook into yet:** trip join requests + accepted / declined and trip chat (no server feature yet); add past rounds (no single save point found). **Needs a timer:** tee time soon, draft starting (Vercel Hobby runs timers once a day; needs a paid plan or an outside timer). **Highlights-sheet types** (big moments, travel, announcements) bring their own wording: separate step.
### 6c checklist — timed reminders (owner choices 2026-11-26: the organizer picks the trip's time zone; Supabase Cron runs the timer) — BUILT, committed, not live yet
- [ ] `supabase/push_reminders.sql` (NOT run): `golf_trips.time_zone` + `push_reminders_sent` (each reminder sent once; rows older than 30 days removed by the timer).
- [ ] Trip Settings → General → **Time zone** (organizer, app; `mobile/src/components/trips/TripTimeZone.tsx`, list in `lib/platform/tripTimeZones.ts`; the phone's own zone suggested first). Not set = Central. `GET / PUT /api/golf-trips/<id>/time-zone`.
- [ ] Timer route `GET /api/internal/push-reminders` (`Authorization: Bearer <CRON_SECRET>`), every 5 minutes from Supabase Cron: **Tee time in 30 minutes** (sent 20–35 minutes before, to that group's players: placed in the group + the players of its matches) and **The draft starts in 15 minutes** (8–20 minutes before, to everyone joined). Rules in `lib/notifications/reminders.ts` (tested); work in `remindersServer.ts`.
- Claude's calls: the website's General Settings doesn't show Time zone yet (app first); tee-group player numbers are read as places in the trip's members in join order (the setup editors' order). If that's wrong for some trip, the reminder goes to the wrong group, so it needs a real-trip check.
- **Cade's steps:** run the SQL; Supabase → Integrations → Cron → a job every 5 minutes calling the route with the CRON_SECRET from Vercel; push + deploy.
### 6d checklist — big moments (owner pick "B", 2026-11-27) — BUILT, committed, not phone-checked
- [ ] The momentum milestones the database already records during live trip scoring (hole in one, 2 / 3 / 4 birdies in a row, a match won before 16) go to everyone else on the trip as **Big moment** notifications (Settings → Notifications → Big moments), in the owner-approved momentum words (`lib/platform/momentumCopy.ts`: "Heating Up!" · "3 birdies in a row for Cam"). Tapping opens the trip.
- [ ] Sent right after the score saves (`/api/golf-trips/<id>/scoring` → `pushMoments`), with the 5-minute timer as a backup; each moment once (`push_reminders_sent` key `moment:<id>`), only from the last 20 minutes, never a withdrawn one (score corrected).
- `sendPush` takes `words` for types whose wording isn't in the master list.
- **Not hooked up (nothing live to hook into):** the sheet-driven Highlights engine still runs in practice mode only (`lib/highlights`); travel reminders (the travel tab of the sheet isn't live) and organizer announcements (no trip announcements feature yet). When those go live, they call `sendPush` with their own `words`.
### 6e checklist — the Highlights engine goes LIVE (owner decision 2026-11-27: publish the library, switch now, no practice run) — BUILT, committed, not live until a sheet is published
- [ ] After every trip score saves, the engine looks at the whole round with the **published** sheet (`lib/notifications/highlightPushes.ts` → the H5B detectors + `runShadow`'s per-member decision). It sends each fresh moment (last 20 minutes) once (`hl:<key>`) to the members the engine says, in the approved sheet words, as a Big moment (Settings switch). Nothing published = nothing sent.
- [ ] Cutover: the old momentum alerts no longer push hole in one or birdie streaks (`ENGINE_COVERS` in `tripPushes.ts`); only "won the match early" still comes from them (the engine has no detector for it). The momentum feed on trip Home is unchanged. Birdie streaks now start at 3, per the sheet (decision #6), so a 2-birdie streak no longer notifies.
- [ ] Highlights Admin brought back at **/admin/highlights** (platform admins only; retired with /portal in 03388067): upload the sheet's .xlsx → check → save draft → publish.
- Competition for the engine comes from the trip setup's `localCompetitionType`; the engine's own preference defaults apply (Balanced, all categories on), and our Settings → Big moments switch is checked on top.
- **Built in, like Sleeper (owner decision 2026-11-27):** the approved sheet (all 75 rules, 264 wordings) is built into the code as `lib/highlights/builtInConfig.json` (`scripts/build-highlights-builtin.ts`), so every user and trip gets these notifications with nothing to publish. A version published at /admin/highlights replaces it (that's only for changing wording without a code update). To change the built-in wording: edit the sheet, download .xlsx, run the script, commit.
### 6f checklist — match-play highlights (owner pick "A", 2026-11-27) — BUILT, committed, not phone-checked
- [ ] A trip round's matches come from the setup (`lib/platform/tripRoundMatches.ts`: the round's slot → `compFormats` (Match Play only) + `teeMatches`, player numbers = members in join order). Tested.
- [ ] The match engine (`lib/highlights/detect/matchMoments.ts`, tested): attested scores only, best ball per side, playing order (shotgun too), a hole counts once everyone in the match has it, gross only (Claude's call: trips don't store handicaps yet), ends when one side is up more than holes left or after 18.
- [ ] Detectors, now in the catalog (sheet checker: 49 → 39 "no detector" warnings): HL-011 back to all square after 5+, HL-012 3 holes in a row, HL-013 comeback from 3+ down, HL-014 lead change, HL-015 dormie, HL-016 goes to the last hole (not on the same hole as dormie), HL-017 won on the last hole, HL-018 halved, HL-019 clinched, HL-021 big win (4&3 or better / by 15, instead of HL-019). "Team A" = the side the moment is about. Singles vs fourball wording picked by the engine (`format`, `sides`); new fill-in `{Opponent}`.
- [ ] Live: the same score-save hook (`highlightPushes.ts`) now passes the round's matches; a round with matches counts as match play for eligibility.
- **Waiting:** HL-020 upset (needs player rankings); net matches (need trip handicaps).
### 6g checklist — team-competition highlights (owner request 2026-11-27) — BUILT, committed, not phone-checked
- [ ] Only for trips whose setup says **2 Teams** and has two teams set (`selectionTeamsFrom`: `submittedTeams` + `teamNames`). On every trip score save, every match-play round's matches and how they stand (`matchOutcomes`; this round from the save, the others loaded as the saving golfer).
- [ ] `lib/highlights/detect/teamMoments.ts` (tested, incl. end to end with the built-in sheet): HL-022 takes / retakes the lead, HL-023 tied ({Player} won the match that tied it), HL-024 3 match wins in a row, HL-025 comeback from 3+ points (instead of "tied"), HL-026 match point, HL-027 title clinched, HL-028 the last match decides it, HL-029 session sweep, HL-030 leads every match of a round after 9. Sheet checker: 39 → 30 "no detector" warnings.
- Claude's calls: each match is worth its round's points (halved = split); Nassau rounds count the overall match only; a session = a round; the title = more than half of all points on offer.
### 6h — notification tester + individual-leaderboard highlights (owner request 2026-11-27) — BUILT, committed, not phone-checked
- [ ] **Tester:** `GET /api/app/push-test` lists every type the app sends (`lib/notifications/testMenu.ts`: the app's own by Settings switch + every highlight trigger, 88); `POST { id }` sends a test of it to your own phone, one of its wordings at random, sample names. App: `mobile/src/components/dev/NotificationTester.tsx`, shown in Building blocks → **Notifications** (the tab sits on another agent's uncommitted Building blocks tabs; goes in with their commit).
- [ ] **Individual leaderboard** (`lib/highlights/detect/leaderboardMoments.ts`, tested, incl. end to end): running score to par over every attested hole of every round with confirmed pars, in the order scores came in. HL-031 new solo leader, HL-032 ties the lead, HL-033 breakaway (3+), HL-034 shakeup (3+ within a shot), HL-035 big climb (5+ places from the round's start), HL-036 lead change on the final round's 18th (instead of HL-031), HL-038 playoff (tie when the final round is done), HL-039 champion. Sheet checker: 30 → 22 "no detector" warnings.
- The live sender loads every round once and shares it between team + leaderboard highlights.
- Claude's calls: stroke play individual competitions only; rounds without confirmed pars don't count; HL-037 (record) waits for past records.
### 6i — "You're missing the action" full-screen ask (owner request 2026-11-28, like Kalshi's) — BUILT, committed, not phone-checked
- [ ] A full-screen ask to turn phone notifications on (same look as the round recap): **Turn on notifications** (or **Open Settings** when they're off in iPhone Settings), **Not now** (again in 7 days), **No thanks, I don't want them** (never again).
- [ ] When: the first time the app opens with notifications not on (existing users who were never asked); 7 days after "Not now"; 7 days after turning them off in Settings; never on launch (4 s after the tabs open) and never during sign-up (sign-up's Last step counts as the first ask). Remembered on the phone (`lib/notificationNudge.ts`, tested). Preview: Building blocks → Notifications.
- `supabase/profile_preferences.sql` handed to Cade to run (notification switches + golf preferences + colour scheme).

**2026-11-25 Expo platform tournament overview**
**Side:** App
Display available announcements, activity, the viewer's match, courses and tournament information from the existing access-controlled tournament response. Public summaries only use the public projection. Detailed event actions, phone and access verification and deployment remain outstanding. Review: docs/expo-tourneys-review.md, review_required.

**2026-11-25 Expo platform tournament team and standings details**
**Side:** App
Show available team rosters and points, player team and explicitly public handicap, schedule courses and shared tied-place labels from existing tournament responses. Detailed actions, access and phone verification and deployment remain outstanding. Review: docs/expo-tourneys-review.md, review_required.

**2026-11-25 Expo tournament page links**
**Side:** App
Signed-in players can paste a first-party tournament page link or path and open the existing public summary without enrolling. Shared parsing rejects other origins; existing server access rules apply. Automatic app links, device and access checks, remaining parity and deployment remain outstanding. Review: docs/expo-tourneys-review.md, review_required.

## Feature: Expo app — match the TestFlight look, Golf Trip page (owner request 2026-11-26) — APPROVED 2026-11-26 (answers A–C below; owner sent Home, Golf → Board, Golf → Games, Venue, Itinerary)
**Side:** App

**Why:** the first Expo production build replaces the TestFlight (Capacitor) app (same app id `site.themaroon.app`), so every Expo screen has to look like its TestFlight screen before the swap. Behavior doesn't change, only the look. Source of truth: the owner's TestFlight screenshots, plus the website styles TestFlight shows (`GolfTripHome.module.css`, `TripTapIn.module.css`).

**Done =** Expo Home and TestFlight Home look the same side by side on the owner's iPhone, `npm test` + `npx tsc --noEmit` pass in `mobile/`. Files: `mobile/src/app/trips/[id].tsx` and `mobile/src/components/trips/` (TripHome, TripHomeDrafts, TripItinerary, TripVenue, TripGolf, TripGames) only. **Font note:** TestFlight uses Barlow (not only tiny caps) for the trip tabs, the Golf section words, round words, Add / New game / venue buttons and address lines; matching TestFlight means using Barlow in exactly those spots.

### Trip Home checklist (TestFlight → what Expo changes)
1. **Header:** ☰ menu button, feed and chat icons on the left, trip name centered (bigger, two lines max), gear on the right. The ☰ menu is always tappable and holds **Exit trip** (back to Golf Trips); the back arrow goes away (answer A).
2. **Home · Golf · Venue · Itinerary tabs:** plain words, chosen one cream with a soft glow and a gold line under it, a faint line running edge to edge under all four. Replaces the cream pill switch.
3. **"Your trip to Pinehurst, NC":** one bold heading that wraps naturally (not two fixed lines with the place cut off); dates in gold under it.
4. **Countdown:** DAYS / HRS / MIN / SEC labels **above** the numbers; the number tiles are maroon flip-clock tiles (soft gradient + thin middle line), bigger numbers.
5. **Upcoming slide:** flag icon + **TEE TIME** in small caps on the left, **NEXT** in gold caps on the right; "Tue, Dec 15 · 7:00 AM" big and bold; "Round 1" small under it; the course ("Course TBD") bold and centered on the arrow row; the arrows sit in round dark buttons.
6. **Dots under the board:** the chosen dot is a longer gold pill, others small grey dots.
7. **Live card:** title **Balata Live** (answer B) in gold (22, regular weight), **View** is a gold outlined pill button, description in cream; the link sits in a bordered box with a cream **Copy link** button and a cream square **share** button using the three-dot share icon (not the iPhone box-arrow).
8. **Team Draft / Match Selection:** big section heading, then a card with the message centered in gold ("Set up team selection", "Complete team assignments first.") and a centered gold outlined pill button ("Set up teams", "Match settings").
9. **Section headings** (Team Draft, Match Selection, Players, Competition): bigger, matching TestFlight.
10. **Players:** count (1/12) in gold on the right; invite link in a full-width bordered box with the cream Copy link button; rows = gold number, gold-ring avatar, bold name, grey @username.
11. **Competition:** no box around it. Labels in small letter-spaced caps (TYPE, TEAM FORMAT, YOUR TEAM, DAYS, ROUNDS) on the left, bold values on the right; a thin line; **FORMATS** in gold caps; ROUND 1–4 in caps with "Format not set" / "Course TBD" in grey italics on the right.
12. **Total points / To win:** two separate dark filled tiles side by side (no border), caps label on top, big number under it (To win in gold).
13. **Bottom tab bar:** keep Apple's real iOS tab bar on every tab (answer C).

### Answers (owner 2026-11-26)
- **A.** The back arrow becomes a ☰ menu button that can always be tapped; Exit lives inside that menu.
- **B.** The name is Balata now (Balata Live). Ignore "The Maroon" in the screenshots.
- **C.** Keep Apple's tab bar on every tab. A–C apply to every trip tab.

### Golf → Board checklist
1. **Section switch** (Board · Games · Stats · Predict): sits in a dark tray with rounded bottom corners that runs edge to edge; the words are Barlow; the chosen one gets a gold outlined pill (gold text), the others grey. A small handle tab hangs under the tray's middle (it still collapses / opens the golf-day board). Replaces the cream pill switch.
2. **Team board:** one box, gold border, gold glow on the left team's side and rose glow on the right; team names (Spectral bold, cream) top left and right, **TO WIN** (small caps) + 12½ (gold) in the middle, big scores (0 / 0) under the names, the win chance (50%) centered with a thin bar under it, then a line and a stats row: PPG · FWY · GIR on each side (small letter-spaced caps).
3. **Rounds:** plain words "Round 1 … Round 4" in Barlow, the chosen one gold, others grey (no pills); under them the course (Spectral, cream, centered) and the format in gold; then a thin line.
4. **No matches yet:** "No Match Draft has been set." (Spectral bold, centered) and "Ask Your Organizer" (gold, Barlow) under it.

### Golf → Games checklist
1. Same section switch as Board, with Games picked.
2. **Active / Settled:** two plain words (Barlow), chosen one gold with a soft glow, no filled tab.
3. **"Your Games"** big bold heading on the left; **+ New game** gold outlined pill on the right (not a filled gold button).
4. Empty: "No active games. Tap New game to start one." left-aligned, Barlow, cream.

### Venue checklist
1. **Search:** one rounded bar with a dark fill and gold border, magnifier icon, "Search places in <destination>" placeholder, a gold **📍 Pinehurst** chip inside the bar on the right; the filter button is a gold outlined circle beside it.
2. **Categories:** gold outlined circles (bigger, with gold icons) with cream Barlow labels under them (Food, Bars & Breweries, Golf, Coffee, Things to do); a line under the row.
3. **Place card:** picture area with a maroon-to-rust gradient and the category icon; a cream **Right here** / distance chip bottom left; heart in a cream circle top right; under it the name (big Spectral bold), a pin icon + address (Barlow), the type (Barlow); a **Balata Rating** box on the right (gold border, gold label, 5 outline stars, "?").
4. **Buttons:** **+ Add to itinerary** and **Open in Maps** (arrow icon) side by side, both outlined (gold text, Barlow), not a filled gold button; a line between places.

### Itinerary checklist
1. **Day header:** weekday big (Spectral bold) centered, the date under it in gold (Barlow); the arrow (›) on the right in cream, no left arrow on the first day; a line under it.
2. **+ Add:** gold outlined pill on the right (not a filled gold button).
3. **Groups:** the type ("Tee time") as a section heading (Spectral bold) with a line under it.
4. **Tee time box:** dark box with a light border (not cream); "Tee time TBD" bold on the left, **Sit out** (rose outline) and **Play** (green fill when picked) pills on the right; a line; "Course TBD" big bold, "Round 1" (Barlow) under it; **Playing** in green (Spectral bold) bottom right.


### Trip page: tuck-away header on scroll (owner request 2026-11-26) — BUILT 2026-11-26, not phone-checked
**Side:** App
- Scroll down on any trip tab (Home, Golf incl. Games / Stats / Predict, Venue, Itinerary): the top row (☰ · feed · chat · trip name · gear) slides up and fades away; the Home · Golf · Venue · Itinerary tabs move up right under the Dynamic Island and get slightly smaller (44 → 36 tall, words 15 → 13).
- Scroll back up (or reach the top / pull to refresh): the top row slides back down and the tabs return to full size. Switching tabs brings it back too.
- Small jitters (under 6 points) and the bounce at the bottom of a list are ignored. Reduce Motion: it snaps instead of sliding.
- Built in `mobile/src/lib/tripScroll.ts` (one shared scroll listener each tab's main list uses) + `mobile/src/app/trips/[id].tsx`.

## Feature: Announcements — scheduled full-screen messages in the house style (owner request 2026-11-28) — FAST MODE

**Side:** App + Website (admin) + Server. Owner choices: create them on a **website admin page** (A); a **"also send a lock-screen push"** checkbox per announcement.

**What it does / who uses it.** Platform admins (Cade) create announcements: a holiday message, a sale or promotion, a new feature. Players see each one as a full-screen message in Balata's style when they open the app during its window. Once each, unless it's set to come back after X days.

### Checklist
- [ ] **House style building block:** `mobile/src/components/FullScreenMoment.tsx`: maroon fade, art (icon in gold rings, or an image), gold eyebrow, big title, body, up to 3 buttons (first = outlined primary, then plain, then a small underlined "no"). "You're missing the action" moves onto it. (Round recap is another agent's untracked file: moves onto it when they commit.)
- [ ] **Database** `supabase/app_announcements.sql` (Cade runs): `app_announcements` (eyebrow, title, body, icon, image URL, buttons, starts / ends, audience = everyone, repeat after N days or once, push checkbox + push words, pushed_at, archived) + `app_announcement_views` (who saw which, when). Service role only.
- [ ] **Rules** `lib/announcements/announcements.ts` (pure, tested): checking what an admin typed (lengths, dates, button actions: close · open a link · open an app screen), which ones are showing now, and whether someone should see one again.
- [ ] **App** `GET /api/app/announcements` (what I should see now), `POST /api/app/announcements/seen` (mark it seen). The app checks when the tabs open and shows one at a time, newest first. Never on top of another full-screen message.
- [ ] **Admin** `/admin/announcements` (platform admins only, website): list (scheduled / showing / ended), create / edit / archive, a **live phone preview** in the house style, and the push checkbox with its own title and body. Routes `/api/admin/announcements` (platform admin, checked on the server).
- [ ] **Push at start:** the 5-minute Supabase Cron timer sends the lock-screen push once, when an announcement with the checkbox starts, to every phone with notifications on.
- Claude's calls: audience is everyone for v1 (groups later); buttons open https links or app screens via the same mapping as notification taps; times are typed in the admin's own time zone and stored as exact moments.

## Feature: My Trips cards, Sleeper style, with Predict odds (owner request 2026-11-28) — APPROVED 2026-11-28 (Predict-on trips only; live-fast plan below). Steps 1, 2, bridge + card screen BUILT 2026-11-28, uncommitted; golf_trip_card_odds.sql RUN in prod 2026-11-28; awaiting phone check + commit/deploy

**Side:** App + Server. Golf Trips only (Leagues / Tourneys keep their lists; this is a Golf Trips feature).

**What it does / who uses it.** On the Golf Trips tab, each trip in My Trips becomes a card laid out like the leagues list in Sleeper (owner screenshot): same spacing, the team names, and a win-chance line. Anyone on a trip sees it.

### The card (one fixed size per state, no shifting)
```
[icon]  Myrtle Beach '26                         LIVE · DAY 2
        Myrtle Beach, SC · 8 players · Ryder Cup
        Team Maroon (2-1)                (1-2) Team Cream
        5.5  ━━━━━━━━━━━━━━░░░░░  61%                  3.5
        Next match · Dunes Club · Sat 8:10
        You + Jake  58% ━━━━━━━━━░░░░  Tom + Ben
```
- **Row 1:** trip name + status pill on the right (Planning · Draft · Live · Final · Champion).
- **Row 2:** destination · players · format.
- **Team row** (once teams exist): my team on the left, the other team on the right, each with their match record and points. The line between them = **my team's chance to win the trip**.
- **Next match** (once matches are set): course, day, tee time, the two sides, and the line = **my side's chance to win that match**.
- **No teams (individual trip):** my place ("3rd / 12") and my chance to win.
- **Before teams / matches exist:** just rows 1–2 + pill (like Sleeper's PRE-DRAFT rows).
- **Predict switched off by the organizer:** the card still shows teams, records and the next match, but **no % lines**.
- **No odds yet** (owner 2026-11-28): the % line is still there, **greyed out at 50%**, never hidden: before teams / pairings exist, before the odds are first worked out, or before the SQL is run. Same size either way (fixed layout). It turns maroon and slides to the real number when odds arrive.

### Making the odds quick — live, like a betting app (just for fun, no money)
Odds move on every score, so the math has to be near instant:
1. **Exact math, not pretend rounds.** Each hole left: each player's chance of each score (their Predict profile, tilted for the course, handicap strokes for net) → each side's chance to win / halve / lose the hole (best ball for pairs). Then add up every way the match can finish, hole by hole. Team win % = every way the remaining matches can split the points. Thousandths of a second, same answer every time. (Nassau: front, back and overall worked out together.)
2. **Gets faster as play goes on.** Played holes are real scores; finished matches are certain.
3. **Once per score, not once per viewer.** The server works out the odds once when a score lands, saves them, and pushes them to every phone (Supabase live updates). Scores entered together are grouped into one update a second or two later.
4. **Slow part done once.** Player profiles (read from history) are built once per round and saved; live updates reuse them.
5. **Last number shows instantly**, the line slides to the new value. No loading flash.
- Honest catch: each match is worked out on its own (no "whole group having a bad day" link). About a point or two; fine for fun. The full pretend-rounds engine stays for the other Predict bets (birdies, putts, props), updated less often.
- Individual trips (no teams): chance to win the stroke-play total, same exact approach — follows after step 1.

### Checklist
- [x] **Step 1 — Rules** `lib/platform/tripCardOdds.ts` (pure, tested): exact match odds (live holes locked in, net strokes, best ball, Nassau), team winner from the matches, "which match is my next one"; checked against the Predict tab's numbers. BUILT: 6 tests pass (within 2 points of Predict before and mid-round); 8-player 3-round trip = 36 ms vs 4.5 s for the Predict engine.
- [x] **Step 2 (built 2026-11-28, uncommitted):** `supabase/golf_trip_card_odds.sql` (NOT run), `lib/platform/tripCard.ts` + `tripCardOddsServer.ts`, refresh after each score save + each app trip load (Next `after`, fingerprint skip), trips list returns `cardOdds` per trip from my side. **Blocker fixed (owner: "build the bridge"):** `lib/platform/predictFromSaved.ts` builds Predict's setup from the real saved trip: teams (`submittedTeams`), Match Selection pairings (`teeMatches` via tripRoundMatches, same reading as Highlights), points / Nassau / net per round, every played round's real holes (each golfer's own entries), players' **public** profile rounds only (privacy-safe, shared odds). Refresh: every score save = straight away; trip open = at most once a minute. Predict off = saved as "off" (card shows no lines); no teams / matches yet = nothing saved (card shows greyed 50%). 18 tests pass, type check clean. Not yet: the Predict tab itself still uses the old empty match data (wire it to the bridge next); scores entered together aren't grouped yet (each save re-works; fine at this speed).
- [x] **Database** `supabase/golf_trip_card_odds.sql` (RUN in prod by Cade 2026-11-28): table `golf_trip_card_odds` (trip id, fingerprint, team chances, next-match chances, saved player profiles, worked out at). Service role only.
- [ ] **Live push**: re-work + save on each score (grouped a second or two), phones get it through Supabase live updates.
- [ ] **Server**: the My Trips list (`list_my_golf_trips` → `GolfTripSummary`) gains the card data: format, team names + records + points, my team, next match, and saved odds (only when Predict is on). Re-runs and saves odds only for trips whose fingerprint changed.
- [x] **App** `mobile/src/components/trips/TripCard.tsx` used by `mobile/src/app/(tabs)/golf-trips.tsx` (list re-read every 15 s while on screen): status pill (Live / Planning / Final / Champion), where · players · format, team names + match record + points banked, team-win line, next match (round · course · format, both sides) + its line; greyed 50% with no odds; no lines with Predict off. BUILT; mobile type check clean; not phone-checked.
- [x] **States gallery:** all 5 card states in the app's Profile → Building blocks → "Trip cards (My Trips)" (`tripCardSamples.ts`).
- [ ] **Simulator**: each card state as a Conditional in /dev (planning, teams set, live with next match, individual, Predict off, final / champion).
- [ ] **Tests**: odds match the Predict tab's numbers closely; Predict off → no odds sent; unchanged trip → no re-run; missing SQL → cards still show, just no %.

**Done =** My Trips shows the new cards on the phone, odds appear only on Predict-on trips, the list opens without lag, and all tests pass.

## Feature: Our domains show the real website, not the app in a browser (owner request 2026-11-28) — APPROVED + BUILT 2026-11-28 (not deployed)
**Side:** Website

**What the owner wants:** the player pages belong to the iPhone / Android app. In a browser (phone or desktop), our domains show the **website**: the marketing site plus the signed-in **My Dashboard**, matching the app. The site stays private behind the Vercel login for now (owner 2026-11-28); turning that off is a separate step later.

**Today:** `/` shows the app's Play screen (signed-out people are sent to `/new-user`). The real website lives at `/website` (+ Features, Games, Tutorials, Help). My Dashboard is `/dashboard` (+ History, Stats). The Expo app only calls `/api`; the TestFlight app has its screens built in, so neither needs these pages.

### Changes
1. **`/` = the website** (what `/website` shows now) for everyone. Signed in, its top-right shows **My Dashboard** + Sign Out (already built); signed out, **Sign In**. `/website` keeps working (same page).
2. **Old app pages in a browser go to the website home** (a permanent redirect to `/`): `/play`, `/golf-trips` (list, trip pages, new, import, live), `/profile`, `/rounds`, `/leagues` (list, league pages, new), `/tournaments` (list, tournament pages, live, new), `/settings`, `/new-user`, `/fantasy`, `/pickems`, `/wagers`, `/my-team`, `/join-team`, `/players`, `/teams`, `/leaderboard`, `/history`, `/vault`. The website's 2 links to `/profile` change to My Dashboard.
3. **Keep working exactly as now** (the links people get sent, sign-in, and the desktop companion):
   - Website + dashboard: `/website/*`, `/dashboard/*`, `/contact`, `/sponsorship`, `/merchandise`, `/videos`, `/the-maroon`, `/schedule`
   - Sign-in and accounts: `/login*`, `/signup`, `/start`, `/onboarding`, `/forgot-password`, `/reset-password`, `/auth/*`, `/account*`
   - Links people are sent: trip invites `/golf-trips/join*` + `/golf-trips/invite*`, `/tournaments/join` + `/invite` + `/code` + `/request-access`, `/leagues/join`, Balata Live `/tap-in`, `/t/*`, `/watch`, `/watch-live`, `/broadcast`
   - Organizer / admin tools: `/admin`, `/portal`, `/tournaments/studio`, `/tournaments/create`, `/tournaments/mine`
   - Behind the scenes: `/api/*` (the app's server), `/dev*` (dev only)
4. Nothing is deleted; the old pages' code stays (app-first rule 11). One redirect list in one place (`next.config` redirects), so it's easy to change.
5. Built: `lib/website/appPageRedirects.ts` (+ test against Next's own path matcher), wired in `next.config.ts` for production only (`next dev` keeps the old pages for the /dev simulator's phone frames). My call: **temporary** redirects (307), not permanent, because browsers remember permanent ones and a later change wouldn't reach people. `app/page.tsx` re-exports `/website`.

### Done =
Visiting `/` shows the website (signed in and out); every page in list 2 lands on the website; every page in list 3 still opens; website tests + type check pass; the Expo app still loads its data.

### Open items (later, owner's call)
- Invite links (`/golf-trips/join/…`) should eventually open the app itself (app links with EAS); until then they keep their web page.
- The website still says "The Maroon"; the Balata rename of the website is separate.

## Feature: Player dashboard with a Supabase-style side menu (owner request 2026-11-28) — APPROVED + BUILT 2026-11-28 (browser-checked desktop + phone width with sample data; not deployed)
**Side:** Website

**What the owner wants:** the signed-in player dashboard (`/dashboard`) looks like Supabase's dashboard: a menu down the left side that can be opened wide or tucked in, used to get into each area of the dashboard.

**Today:** the dashboard pages (Overview, Stats, History) use the marketing website's frame (top tabs + footer). Golf trips and Tournaments are sections inside History (`/dashboard/history#trips`, `#tournaments`).

### The look
1. **Dashboard frame** (its own, not the marketing frame), Balata colors: dark maroon side menu and top bar, cream text, gold for the picked item and icons; the page area on the right.
2. **Top bar** (thin, full width): logo (goes to the website home) · your name + avatar on the right with Sign Out · **Get the app** button.
3. **Left menu**, icon + word per row, grouped with thin lines between groups (like Supabase):
   - **Overview** (today's dashboard cards)
   - **Stats** · **Round history** · **Golf trips** · **Tournaments**
   - — **Get the app** · **Back to website**
   The picked area is highlighted (gold, soft fill), like Supabase's "Project Overview".
4. **Open wide or tucked in:** a button at the bottom of the menu switches between **wide** (icons + words, about 240px) and **tucked** (icons only, about 60px). Tucked, hovering an icon shows its name in a small label (like Supabase's "Go to Project Overview" tip). The choice is remembered on that computer.
5. **Phones / small windows:** the menu hides; a ☰ in the top bar slides it in from the left over the page, tap outside or pick an area to close.

### Areas (pages)
- `/dashboard` Overview, `/dashboard/stats` Stats, `/dashboard/history` Round history: same content as now, in the new frame.
- **New:** `/dashboard/trips` Golf trips and `/dashboard/tournaments` Tournaments: the Trips and Tournaments sections that are inside History today, each on its own page (History keeps just rounds). Overview's cards link to these.
- Same data and same "signed out → Sign In" / "account not finished" behavior as now. Look-only: nothing here changes data. Full functionality stays app only ("Get the app").

### Done =
All five areas open from the menu with the right one highlighted; wide / tucked works and is remembered; tucked shows hover names; phone drawer works; website tests + type check pass; checked in the browser at desktop and phone widths.

## Feature: Round setup as one settings page + Golf Settings presets (owner request 2026-11-28) — APPROVED + BUILT 2026-11-28 (uncommitted; supabase/golf_presets.sql RUN in prod 2026-11-28 by owner; not phone-checked). Owner didn't answer the 2 questions: kept 4 stats, start hole 1 or 10
**Side:** App + Server

**What the owner wants:** after tapping Play, round setup is **one scrolling settings page** (not 4 onboarding-style screens). And a new **Golf Settings** in the ☰ menu where you save your usual choices, so every new round starts already filled in.

**Today:** `mobile/src/app/rounds/new.tsx` is a 4-page wizard (Your round · Who's playing? · The game · Ready to tee off?). Stats are one switch ("Putts, fairways, greens"). There is no starting hole. App Settings has a small "Golf preferences" card (distance, usual tees, simple/full score entry) that nothing reads yet.

### 1. Round setup = one settings page
One screen, sections stacked top to bottom (settings-row look, like App Settings), a fixed **Start round** button at the bottom:
1. **Course**: the picked course + Change (search). Same scorecard loading / "Build the scorecard as I play" as now.
2. **Tees**: pick a tee (rating/slope shown). Hand-added course → rating + slope boxes.
3. **Holes**: 18 or 9. Picking 9 shows **Front 9 / Back 9**.
4. **Starting hole**: 1 or 10 for 18 holes (shotgun-style start); scoring opens on that hole and goes around (10→18, then 1→9). For 9 holes it follows Front/Back.
5. **Competition**: Players (add friends / guests), Game (none or a game + its options: teams, $ amounts, presses, handicaps/net + allowance), Side games (greenies, longest drive, closest to the pin), Count toward handicap, Date.
6. **Stats**: one switch per stat the round tracks: **Putts · Fairways · Greens in regulation · Penalties**. All off = strokes only.
Nothing about how rounds are scored changes (same shared rules in `lib/platform/roundSetupForm.ts`). The "unfinished round" and "rejoin your round with friends" notes stay at the top.

### 2. Golf Settings (new ☰ menu item, under App Settings)
Your presets, used to fill in every new round (you can still change anything on the round itself):
- **Usual tees** (moved here from App Settings), **Holes** (18 / Front 9 / Back 9), **Starting hole** (1 / 10)
- **Competition**: usual game (or none), use handicaps (net) + allowance, side games on/off, count toward handicap
- **Stats**: the same 4 switches
- **Distance** (yards / meters) and the score-entry choice move here too, so App Settings no longer has a Golf card (nothing in two places).
Saved to your account, so they follow you to any phone.

### Server / database
- `lib/profile/preferences.ts` gets a `golf` group (the presets above) with safe defaults (18 holes, start hole 1, all 4 stats on, no game) + checking of what's saved.
- **New SQL file** `supabase/golf_presets.sql`: adds one `golf_presets` column to `profile_preferences` and lets `set_my_preference` save it. **Owner runs it in Supabase.** Until it's run, Golf Settings shows "coming soon" and rounds use the defaults.
- Round setup gains `startHole` and per-stat switches (`statsTracked`); older rounds without them work exactly as today (start on 1, all stats when stats on).

### Done =
Play → one settings page with all 6 sections; Start round works for solo and with friends; starting on 10 scores 10→9; turned-off stats don't show on the scoring screen; Golf Settings saves and the next round opens with those presets; app + website tests and type checks pass; checked in the /dev simulator. Phone check by owner.

## Plan: Marketing website + player stats dashboard — what's left (owner request 2026-11-28) — AWAITING APPROVAL
**Side:** Website

**Already built (by another agent, 2026-11-28):** `/` is the marketing site (Home, Features, Games, Tutorials, Help). Old app pages in a browser now go to it. `/dashboard` has Overview, Stats and History. Stats covers overview, scoring, driving, greens, putting, trends, courses, round types and records, with Last 10 / Last 20 / This year / All time filters. A separate spec, "Player dashboard with a Supabase-style side menu", is waiting for approval. This plan covers only what neither has.

### Marketing site
1. **Name.** The site still says "The Maroon", but the app is Balata. Rename the website text, page titles and logo to Balata. *(Owner call: when.)*
2. **Download buttons.** iOS and Android say "Coming soon" today. When the App Store / Google Play listings exist, they become the official store badges, and phones go straight to their own store. Until then, offer a "Get notified" email sign-up. *(Owner call: keep "Coming soon" or add the email sign-up.)*
3. **Open a link in the app.** On a phone with the app installed, invite links (trips, tournaments, leagues) open the app. Without the app, they show a page with the trip name and the download buttons. Needs EAS app links, the same open item as in "Our domains" above.
4. **Missing pages for the App Store:** Terms of Service and Privacy Policy (checklist #49), plus a real Support / contact section. Apple requires a privacy link before release.
5. **Fill the placeholders:** "Our story" and "Support" say "coming soon". The owner writes the story, and Claude formats it.
6. **Going public** is a separate step: turn off the Vercel login, add search titles and descriptions, and a share image.

### Player stats dashboard: new "advanced" stats (bigger-screen extras the app doesn't have)
7. **Head to head:** pick a friend and see you against them on the rounds you both played (same course and day): wins, average gap, and who's better at what. `lib/profile/compareMetrics.ts` already has the metrics. *(Friends' stats only if their profile is Public.)*
8. **Handicap detail:** the 8 of the last 20 rounds that count, highlighted; low index; how far each round is from counting.
9. **Course deep-dive:** click a course to see each hole's average, best and worst, and your scoring mix there.
10. **Trip recaps:** each past golf trip as a read-only page with the final leaderboard, matches, team result and that trip's highlights (from the Highlights engine).
11. **Export:** download my rounds as a CSV file.
12. **Admins:** an "Admin" link in the dashboard menu for `platform_role = 'admin'` accounts, which goes to `/admin`.

### Rules
- Read-only: nothing on the website changes golf data. Every action button says "Open in the app".
- Same data for the app and the website. New numbers are pure TypeScript in `lib/` (tested), so the app can show them later too.
- Fixed layout in every state: no shifting while loading or when empty.

### Suggested order (one commit each)
Admin link (12) → Terms + Privacy pages (4, the owner supplies or approves the wording) → Balata rename (1) → Handicap detail (8) → Head to head (7) → Course deep-dive (9) → Trip recaps (10) → CSV export (11) → store badges + app links (2, 3) once the apps are listed.

### Done =
Each item: website tests and type check pass, checked in the browser at desktop and phone widths, signed in and signed out.

## Feature: The rest of the golf highlights (owner request 2026-11-28) — BUILT 2026-11-28
**Side:** Server

**What:** 17 more of the sheet's highlights now go out live after a trip score saves. The detector is `lib/highlights/detect/tripMoments.ts`. It reads every round of the trip, with each round's confirmed pars.
- **Individual:**
  - HL-005: 4 bogeys or worse in a row
  - HL-006: 9 pars in a row
  - HL-007: bogey-free front or back nine
  - HL-008: bogey-free round
  - HL-010: bounce-back birdie after a double bogey or worse
- **Milestones:**
  - HL-040: trip begins
  - HL-041: first card submitted
  - HL-043: final round begins
  - HL-044: final group on its last hole
  - HL-045: trip finished
- **Fun:**
  - HL-046 / HL-047: first birdie / eagle of the trip
  - HL-048: a birdie streak of 3+ ends
  - HL-049: 3+ in one group birdie the same hole
  - HL-051: 18 pars in a row
  - HL-052: most birdies in the round
  - HL-053: 3+ from different groups birdie the same hole

**Claude's calls:**
- **HL-041** is the first card *submitted*, and HL-040 is the first score.
- **HL-044** fires when every player in the highest-numbered group has their 17th hole attested.
- **HL-045** fires when every card of the final round is submitted.
- **HL-052** needs a single leader with 2 or more birdies, once the round is done.
- **Front and back nine** go by hole number (1–9 and 10–18).
- **All-par rounds:** an all-par round sends both HL-008 and HL-051, as the sheet's note says.
- **No pars:** rounds without confirmed pars only get milestones.

**Not built:**
- HL-042 (round complete): already sent as the "Round N is final" push.
- HL-009 (personal best) and HL-050 (biggest comeback): these need stored history.
# Play home summary

**Side:** App

Show saved rounds, 18-hole average and the available handicap on Play, with a circular control that resumes an active round or starts course search. Link directly to Profile Stats and place invites and join by code above Feed. Achievements remain unavailable until an achievement data source exists.

# App navigation swipe

**Side:** App

On iOS, a rightward swipe returns from ordinary stack pages. The four main tab roots and trip, league and member tournament pages use a left-edge swipe to open the menu. Exit Trip, Exit League and Exit Tournament leave those events. Event overlays retain their own close behavior.


### Scoring reliability and player attestation — 2026-11-29

**Side:** App + Server

Owner direction: Play participants score their own cards; invitations group players without granting one host control over everyone. Attestation can be enabled before play, with automatic assignments and organizer adjustments before play. Incomplete or mismatched cards cannot submit; pending, matched and mismatched states must be truthful. Score changes survive disconnects and restart, and official Trip, League and Tourney cards must save to each player's Profile with event, type, format and available detailed stats. Trip, League and Tourney collection of putting, fairway and green data should follow Trip scoring. Verified submission and profile publication must succeed together. Existing historical rounds and scoring must be preserved.

Implementation status: the local `scoring_profile_atomic.sql` migration makes existing League and Tourney profile publication failures roll back their submission, after its prerequisite migrations are installed. It is not deployed. Play and League scoring sheets require entered scores for all displayed players; Next hole no longer fills untouched Play scores with par, and tapping a score explicitly records par. Shared Play blocks submission while score changes are in flight or awaiting refresh confirmation. The Play server also rejects missing scores and enabled required stats; this is an interim safeguard, not a durable queue or server-authoritative shared-round verification. Device-only Play round writes are serialized and storage errors are reported, but local stats storage and shared offline queues remain unfinished. A generic account/event-scoped draft engine and validated device store are tested locally but are not wired into any screen; a League score-operation migration and authenticated app endpoint now support idempotency and conflict versions locally, and the phone stores and retries scorer-entered stroke drafts with conflict resolution. Game picks remain memory-only, cold offline startup needs a connection, and real PostgreSQL concurrency and phone behavior remain unverified. Play and Tourney still need equivalent server transports. Profile rounds now display their stored type, event name and format, plus course location in the scorecard header; fixing missing or inaccurate stored metadata remains outstanding. Shared assignment functions now validate automatic and manual one-to-one pairings, but are not yet connected to round setup or persistence. Independent Play scoring, optional pre-round attestation and assignments across modes, durable queues beyond Trips, detailed League/Tourney stats, correct format metadata, reconciliation of already submitted rounds, end-to-end tests and device/deployment verification remain outstanding. Do not treat this checklist as complete.

## Feature: Simulators tab + Live Activity in the Golf tab simulator, and the plan for the real one in Swift (owner request 2026-11-29)

**Side:** App (drawing now) · App + Server (the real Swift Live Activity, later)

### Part 1 — Simulators tab + drawn Live Activity — BUILT 2026-11-29, uncommitted, not phone-checked
- [ ] Building blocks has a **Simulators** tab. The Golf tab simulator moved there from Screens.
- [ ] Every simulator uses one frame, `mobile/src/components/dev/SimulatorShell.tsx`. The screen fills the phone and looks like the real one. A small **SIM** pill top right drops the controls down (tap ✕ or outside to tuck them away), and **Exit simulator** is in the controls. New simulators: a /dev screen wrapped in `SimulatorShell` + a Section listed in `simulatorSections` in `blocks.tsx`.
- [ ] Golf tab simulator → controls → **Live Activity**: Island · Expanded · Tiny circle · Lock screen · Off. It's a **drawing** in React Native (`mobile/src/components/dev/LiveActivityPreview.tsx`), placed over the phone's real camera cutout. Tap the island to open or close the expanded view; tap the lock screen to close it.
- [ ] It follows the simulator's picks. Competition Team / Indi / Both / None sets the sections. Trip state sets the step: Pre-trip and Between rounds → popped up (13 min to tee), Live round → live, Round over → over (next tee) or final on the last round, Trip over → final. Team colors and the random trip carry through. The viewer is the sample's first golfer.
- Data: `mobile/src/lib/golfTabLiveActivity.ts` (tested) turns the sample trip into the existing `LiveRoundActivity`. The look rules are the website's tested ones (`lib/notifications/format.ts`: `pillStatus`, `liveLeaderboard`, `liveTeamText` …), so the drawing matches `/dev` → Notifications → Live Activity.
- Not real: no Apple Live Activity starts, and nothing shows on the actual lock screen. That's Part 2.

### Part 2 — the real Live Activity in Swift — APPROVED 2026-11-29. S1 + S2 BUILT on the Mac and PHONE-CHECKED 2026-11-29 (island + lock screen card show, simulator picks update it)

**S1 + S2 as written (2026-11-29):**
- [x] `mobile/targets/widgets/` (apple-targets widget extension "BalataWidgets", bundle id `<app>.widgets`, iOS 17.2): `RoundLiveActivity.swift` (lock screen card + island compact / expanded / tiny), `index.swift`, `RoundActivityAttributes.swift`.
- [x] `mobile/modules/live-activity/` (local Expo module "LiveActivity"): `isSupported`, `start`, `update`, `endAll`; its own identical copy of `RoundActivityAttributes.swift`.
- [x] `lib/notifications/liveActivityState.ts` (tested): **change from the plan above** — the data sent to Apple is ready to draw (every word, bold and color decided in TypeScript from format.ts), so Swift has no golf rules. The test checks that both Swift copies are identical and decode every field.
- [x] `mobile/src/lib/liveActivity.ts` + Golf tab simulator → SIM → **Start the real one on my phone** / **End**. While it runs, every simulator pick updates the real island. Expo Go shows "needs a Mac build".
- [x] `app.json`: `NSSupportsLiveActivities`, the `@bacons/apple-targets` plugin. `ios.appleTeamId` = `65KG99L3KN`.
- Fonts: system serif stands in for Spectral until fonts are bundled into the extension. No logo image yet (a flag symbol).
- **Mac build notes (2026-11-29):** CocoaPods via Homebrew (the Mac's own Ruby is too old). Run `sudo xcode-select -s /Applications/Xcode.app/Contents/Developer` once if Homebrew switched to Command Line Tools. The repo is in iCloud-synced Documents, so the build must NOT output inside the repo (codesign rejects iCloud file tags: "resource fork, Finder information, or similar detritus"): prebuild, then `xcodebuild -workspace ios/BalataDev.xcworkspace -scheme BalataDev -configuration Debug -destination id=<iPhone UDID> -allowProvisioningUpdates -allowProvisioningDeviceRegistration` (default DerivedData), install with `xcrun devicectl device install app`, then `npx expo start --dev-client`. Don't delete `ios/build` (pod install's generated code lives there). `mobile/.env` needs the Supabase URL with a dot (`<id>.supabase.co`).

**What it is:** Apple's real Live Activity for a trip round: the lock screen card + Dynamic Island, same look and rules as the drawing ("Live Activity — rules and the Both competition type", 2026-10-17). One per round. It pops up 60 min before tee, goes live when the organizer starts the round, is over when the group has all submitted, and goes away 60 min later or when the next round's pops up. iPhone only. Android Live Updates is a separate later step.

**How (tech):**
1. **Widget extension inside the Expo app.** Add the `@bacons/apple-targets` config plugin. The Swift lives in the repo at `mobile/targets/widgets/` (SwiftUI). EAS builds it in the cloud on Apple's tools, so **no Mac is needed to build**. A Mac only makes it faster to see changes (Xcode previews). `app.json` gets `NSSupportsLiveActivities = true`. The home screen widget (already spec'd, handoff pack in `docs/native/widget-handoff/`) goes in the same extension later.
2. **One shared Swift data shape** (`ActivityAttributes`), in a shared folder compiled into both the app and the widget. The fixed part never changes during the round: trip id/name, round, holes. The changing part (`ContentState`) holds teams + points + colors, the 3 leaderboard rows, my score / thru / match / opponent, state (pre/live/over/final), tee time, result, next course. The TypeScript side is `liveActivityContent()` in `lib/notifications/format.ts`. It grows to this full shape, stays the one source, and a test checks the Swift file's field list matches it (like the widget handoff drift test).
3. **SwiftUI views** copy the drawing: lock screen card, compact island (left: team points / my spot / logo; right: status), expanded island, tiny circle. Colors and sizes come from one design file (`lib/notifications/widgetDesign.ts` → handoff JSON). Spectral + Barlow are bundled into the extension. Course names shrink to 85% then "…" (`minimumScaleFactor(0.85)`).
4. **A small native bridge** (Expo Modules API, local module `mobile/modules/live-activity/`). It gives the app `start`, `update`, `end`, `isEnabled`, and the push tokens Apple hands out.
5. **Server updates through Apple's push (APNs) directly.** Expo's push service doesn't send Live Activity updates, so our server talks to Apple with an APNs key (`.p8`), push type `liveactivity`, topic `site.themaroon.app.push-type.liveactivity`. New table `live_activity_tokens` (who, phone, the "start" token, each running activity's update token, the round), with new SQL to run.
6. **When it moves:**
   - **Pops up:** the existing 5-minute reminder timer (`/api/internal/push-reminders`) sends a "push-to-start" 60 min before tee (iPhone iOS 17.2+). If the app is open, it starts it itself.
   - **Live:** the organizer starts the round.
   - **Updates:** each trip score save sends an update to the group's phones. Big moments go at high priority, the rest at normal priority to stay inside Apple's limit.
   - **Over:** when the group all submits.
   - **Gone:** an end date 60 min later, or when the next round's pops up.

**Steps (one at a time, phone check after each, TestFlight builds batched):**
- **S1:** extension + a still card (sample data) started by a button in Building blocks → Notifications. Proves the build works.
- **S2:** the bridge. The Golf tab simulator's **Live Activity** control gets "Start on my phone", so the real island shows the simulator's picks and updates when they change.
- **S3:** real trip rounds start it from the app (open app, round about to start or live) and update it while the app is open.
- **S4:** server push (tokens table + APNs), so it updates with the app closed, plus push-to-start at 60 min.
- **S5:** the home screen widget in the same extension (from the handoff pack).

**Cade's steps (no code):**
- Apple Developer → Keys → make an APNs key, download the `.p8`, and put its Key ID, Team ID and the key into Vercel env vars.
- Run the S4 SQL.
- Install new TestFlight builds. A Live Activity can't run in Expo Go, so every native step needs a new build.

**Cade's answers (2026-11-29):**
- A. **Wait for the Mac.** Start S1 when Cade says the Mac is here (same as the Swift widget).
- B. **Only newer iPhones: iOS 17.2+.** Push-to-start is always available; no "open the app first" fallback is needed. Older iPhones just don't get it.
- C. **Every player, driven by their own golf.** The Live Activity belongs to the player's golf: their round, their tee time, their group / match. It pops up 60 min before *their* tee time and follows *their* round. A player with no round that day gets nothing that day, because there's no golf to show.

**Done =** on a TestFlight build, a real trip round shows the Live Activity on the lock screen and island. It pops up, goes live, updates with the app closed, and ends on the rules above, looking like the simulator drawing.

#### S3 — real trip rounds start the island (app open) — APPROVED 2026-11-29 (phone check: option A, server on the Mac)

**Side:** App + Server

**What it does:** When you open Balata on a golf day, your own trip round shows on the lock screen and Dynamic Island, with no simulator. It follows your round while the app is open. Same rules as the plan: it pops up 60 min before *your* tee time, goes live when the organizer starts the round, shows "over" when your group has all submitted, then goes away 60 min later or when your next round's pops up. **With the app closed it stops updating until S4** (server push). It also only pops up if you open the app inside those 60 minutes.

**How (tech):**
1. **One rule, in `lib/`:** `lib/notifications/myLiveRound.ts` (pure, tested). From one trip's data + who I am + the trip-local clock, it returns the one `LiveRoundActivity` to show right now, or nothing. It reuses the rules we already have: tee times and groups (`lib/notifications/reminders.ts` / trip schedule), "round live" (`lib/platform/tripHome.ts`), scores / match / teams / leaderboard (the trip Home Big Board data). S4's server push will call this same function, so the phone and the push always agree.
2. **One server route:** `GET /api/app/live-activity` (Bearer login, like the other `/api/app/*` routes). It checks my trips that are on today and replies `{ activity, tripId }`, or `{ activity: null }`. If two of my trips have a round the same day, the one with the soonest tee time wins (Claude's call).
3. **The app:** `mobile/src/lib/useMyLiveActivity.ts`, run once while signed in. It asks the route when the app opens, when it comes back to the front, every 30 seconds while it's open, and right after this phone saves a score. Then it starts, updates or ends the island through the S2 bridge (`mobile/src/lib/liveActivity.ts`). Only one at a time: a new round's replaces the old one.
4. **The simulator still works:** "Start the real one on my phone" takes over the island while you use it. The real round comes back after you tap **End**.

**Cade's answers (2026-11-29):** Real trips have no organizer "Start round" button (a trip round opens for scoring on its date; `tripRoundState.ts` Start / End is only used by the dev simulator). So:
- **Goes live** at my group's tee time, or earlier if anyone in my group saves a score.
- **No tee time set for my group:** no countdown. It appears live once someone in my group saves a score.
- Claude's calls: "today" is the trip's own time zone. Over = everyone in my group has submitted, and it goes away 60 min after the last submit. A later round the same day replaces an earlier one.

**Data:** No new tables, no new SQL. It reads what trips already store.

**Third-party services:** None new (Apple's Live Activity through the bridge built in S2).

**Pages / flows:** No new screens. iPhone only, iOS 17.2+. Android, Expo Go, and iPhones with Live Activities off just skip it.

**Testing:** Unit tests for `myLiveRound` with sample trips (no round today / 70 min before / 50 min before / live / match play / teams / group submitted / 60 min after / last round final). Then a phone check on the dev app. No new phone build is needed (JavaScript only). Cade makes a test trip with a tee time about 45 minutes away, opens the app, and sees it pop up. The organizer starts the round and it goes live. Entering scores updates it. Everyone submits and it shows over.

**Question for Cade:** The dev app talks to the live server (www.themaroon.site), and the new route isn't there until it's deployed. For the phone check, either (A) run the server on this Mac and point the dev app at it (recommended: nothing goes live until it's checked), or (B) deploy a Vercel preview of the branch.

**S3 as built (2026-11-29, tests pass, NOT yet phone-checked):**
- [ ] `lib/notifications/myLiveRound.ts` (+ test, 11 cases): the rule above; `pickLiveRound` (two trips: live → pre → over, then soonest tee time).
- [ ] `lib/notifications/liveActivityFromMatch.ts`: trip scores → the Live Activity, now shared by the Golf tab simulator and real rounds (the simulator's 5 tests unchanged and passing).
- [ ] `lib/notifications/reminders.ts`: `myTripRounds` (my group's tee time from the organizer's setup, same rule as the 30-minute reminder) + `tripPlaceIds`; `dueTeeTimes` unchanged.
- [ ] `lib/platform/tripHome.ts`: `tripGolfView` split out of `tripHomeView` (no change to Home). `teamPaint` moved to `lib/platform/teamPaint.ts` (the old app file points to it).
- [ ] `lib/notifications/myLiveRoundServer.ts` + `GET /api/app/live-activity` (`{ ok, data }`, active players only in `accessPolicy.ts`). Only trips with one of my rounds today load scores.
- [ ] App: `mobile/src/lib/myLiveActivity.ts` (`useMyLiveActivity` in the root layout), `myLiveActivityRules.ts` (+ test), `liveActivityNudge.ts` (score save / submit → check now; simulator → leave the island alone until End). A round swiped away on the lock screen isn't started again.

**Done =** on the dev app, with the app open, a real trip round pops up 60 min before my tee time, goes live when the organizer starts, updates when scores are saved, shows over when the group submits, and goes away on the rules above. Tests pass and the app-first check passes.

## Start round: a group starts its round, and that locks it (owner request 2026-11-29) — APPROVED 2026-11-29 (design: claude.ai/artifact/UbAs6YhpdpzjrJPPEteBNP)

**Side:** App + Server

**What it does (Cade's words, 2026-11-29):** 5 minutes before a group's tee time, every player in that tee time gets a **Start round** screen (10:44 tee time → 10:39). When **one** player in the group presses Start, the round starts for **everyone in that group**, and that group's round locks. The organizer can also start any group manually from their phone (or all of them at once), and it begins for everyone in it and locks. The organizer can always unlock and change things (tee times, scorecards). This replaces today's rule, where a round locks as soon as its date arrives.

**Cade's answers (2026-11-29):**
- A. **One tap starts and locks it.** The other players don't have to press anything. The organizer can always unlock and fix things, so that's enough.
- B. **Each group on its own.** Group 1 starting locks group 1's things. The same happens for every group when it starts.
- C. **The Start round screen is the only way into scoring.** It shows all the round information and who you're scoring for. No other path opens the scorecard for a round that hasn't started.
- D. **Phone notification when the app is closed:** "Tee time in 5 minutes. Start your round." Tapping it opens the Start round screen.
- E. **Design the screen first** (mock-up for Cade's approval before building).

**How it works:**
1. **Groups come from tee times.** A scoring group is the players in one tee time (the organizer's tee times and who's placed in each; the same rule as the 30-minute reminder). Today scoring groups are just members in join order, in fours, which can put players from different tee times together. Trips with no tee times set keep the old join-order fours. Who keeps whose score (attesters) is worked out inside each group, same as now.
2. **The Start round screen** (app, full screen; design to approve first) shows:
   - round, course, tee time, the group's players;
   - **"You're scoring: you + Jordan"** and **"Jordan checks your card"**;
   - the format and what's on (team match / opponent, skins, games);
   - one big **Start round** button.
3. **When it appears:**
   - By itself, 5 min before my group's tee time, if the app is open.
   - By notification when it's closed.
   - Any time that day from the trip's Golf tab ("Start round" replaces the scoring button until my group has started). That's also how a group with no tee time starts.
4. **Pressing Start** (one player is enough) saves "group started" on the server (time + who). Everyone else in the group sees it within seconds: the screen changes to **"Started by Cade · Open scorecard"**, and the Golf tab button becomes **Scorecard**.
5. **The organizer's controls:** Trip Settings → a round → each group shows **Not started / Started 10:41 by Cade**, with **Start this group** (and **Start all groups**). The organizer starts it the same way a player does.
6. **What locks, and when:**
   - **When a group starts:** that group's tee time and players can't be changed.
   - **When the round's first group starts:** the round's course, format, competition and skins can't be changed (they're shared by every group in it).
   - **The organizer's override:** locked rows show **Unlock to edit**, with a warning first. The round stays unlocked until the organizer taps **Lock again** (Claude's call).
   - Scorecard changes keep using the existing corrections.
7. **The island** (Live Activity, S3) follows this: pre → **live the moment my group starts** (instead of "at the tee time or first score").
8. **The notification:** the existing 5-minute timer sends "Tee time in 5 minutes" to each group that hasn't started yet (a new 0–5 minute window, once per group). Because the timer runs every 5 minutes, it arrives 0–5 minutes before the tee time.

**Data:** New SQL to run (Cade runs it in Supabase):
- `scoring_groups` gets `started_at` + `started_by`.
- New function `start_trip_group` (a player in the group, or the organizer; idempotent: a second tap does nothing).
- `save_trip_scoring_groups` builds groups from tee times.
- Scores can only be saved for a started group.
- The unlock is saved in the trip's setup (`unlockedRounds`).

**Also fixes:** the S3 island check (`/api/app/live-activity`) only **reads** today's scoring. It never creates scoring groups by itself (it does today, which blocks changing the trip's dates).

**Not in this step:** a Start button on the lock screen card itself (more Swift; a later step).

**Testing:**
- Unit tests: tee-time groups, when the prompt is due, the lock rules, the island step.
- A database test for `start_trip_group` (only a group player or the organizer; scores refused before start).
- Phone check with 2 players: the prompt at T−5, one tap starts both phones, the settings show locked, and the organizer can unlock / start a group.

**As built (2026-11-29, tests pass, NOT yet phone-checked; `supabase/golf_trip_start_round.sql` NOT yet run):**
- [ ] SQL `supabase/golf_trip_start_round.sql`: `started_at` / `started_by` (groups with scores backfilled as started), `start_trip_group`, `start_trip_round_all`, a trigger that refuses a trip group's scores until it starts, and `save_trip_scoring_groups` frozen once any group starts. 3 real-database tests in `lib/platform/tripScoringDatabase.test.ts`.
- [ ] Server:
  - `lib/platform/tripScoring.ts`: `groupsFromTees` (scoring groups = tee times), `withTeeTimes`, `groupStarted`.
  - `lib/platform/tripScoringServer.ts`: groups from tee times, each group's start + tee time, `readLiveTripScoring` (read only), start calls.
  - `POST /api/golf-trips/<id>/scoring/start`.
  - `lib/platform/roundLocks.ts` (+ test).
  - `lib/platform/startRoundView.ts` (+ test).
  - `unlockedRounds` setting.
  - "Start your round" notification (`startRound` in the catalog; the timer sends it 0–5 min before, skipping started groups).
- [ ] App:
  - `mobile/src/components/trips/TripStartRound.tsx`: the screen (checks every 5 s, so a teammate's Start shows) + the Start round bar where the scorecard sits until my group starts.
  - The trip page opens it from the bar, `?start=1` (notification tap: `/golf-trips/<id>/start`) or the 5-minute prompt (`useMyLiveActivity`, any phone, once per round).
  - Trip Settings → Golf Schedule: the new locks, Groups today (Started / Start group / Start all groups), Unlock to edit (warning) / Lock again. Competition, Skins and Match Selection use the same lock.
- [ ] Island: live once my group starts (`startRound`); the check only reads scores now.
- **Claude's calls:**
  1. Once a round's first group starts, its groups are frozen (moving a player to another group after that isn't possible; scorecards still change through corrections).
  2. Moving the trip's dates still locks once a round's day has come (the server refuses it once scoring exists).
  3. Who's in a tee time follows the 30-minute reminder's rule (placed players + their matches).
  4. Before the SQL is run, everything works the old way (groups count as started).
- **Already like this before (not changed):** the trip page picks "today's round" by the UTC date, so late in the evening (US time) it can show the next day's round; the island check and the Start prompt use the trip's own clock.

**Done =** at 5 minutes before a tee time the players in it get the Start round screen (or the notification), one tap starts it for the whole group and locks that group's settings, the organizer can start any group and unlock anything, scoring only opens through Start round, and the island goes live on Start.

## Live Activity S4: the island updates with the app closed (owner request 2026-11-29) — APPROVED 2026-11-29

**Side:** App (Swift bridge) + Server (Apple push). Builds on S3 + Start round (both on main).

**What it does:** Your round's Live Activity keeps up even when Balata is closed and the phone is in your pocket.
- **Pops up by itself** 60 min before *your* tee time (Apple's "push-to-start", iOS 17.2+), with no need to open the app.
- **Goes live** the moment your group taps Start round, and shows up then too if it wasn't there yet.
- **Updates** when anyone on the trip saves a score that changes what your island shows (your match, team points, the leaderboard).
- **Over** when your group has all submitted; **gone** 60 min later, or when your next round's pops up.
- With the app open, S3 still works as it does now; both paths use the same rule (`loadMyLiveRound`), so they never disagree.

**How (tech):**
1. **Swift bridge** (`mobile/modules/live-activity`): `start` asks Apple for a push token (`pushType: .token`). The bridge hands the app two kinds of tokens as they arrive: the phone's **start token** (`pushToStartTokenUpdates`, one per phone) and each running activity's **update token** (`pushTokenUpdates`). It also reports activities that start by push (so the app adopts them instead of starting a second one).
2. **The app** sends the tokens to `POST /api/app/live-activity/tokens` (signed-in player only), with the round they belong to and whether it's the dev app or TestFlight.
3. **New table `live_activity_tokens`** (new SQL `supabase/live_activity_push.sql`, Cade runs it): who, token, kind (start / update), the trip + round for update tokens, sandbox or production, last seen. Server-only, like `push_devices`. Removed when an account is closed, and when Apple says a token is no longer good.
4. **Server talks to Apple directly** (`lib/notifications/apnsLiveActivity.ts`). Expo's push service can't do Live Activities. Push type `liveactivity`, topic `<bundle id>.push-type.liveactivity` (`site.themaroon.app`, dev app `site.themaroon.app.dev`). Sandbox for the dev app, production for TestFlight / App Store. Signed with an APNs key (`.p8`) from Cade's Apple Developer account. The words and colors sent are the same ready-to-draw data the app sends today (`liveActivityState`).
5. **When the server sends:**
   - **Score saved / card submitted** (`/scoring`, `/scoring/submit`, phone and website): after the save is answered, everyone on that trip round with an update token gets their own fresh island. Normal priority (Apple's limit is generous for these).
   - **Group starts** (`/scoring/start`, one group or all): that group goes live, high priority; players whose island isn't there yet get a push-to-start.
   - **The 5-minute timer** (`/api/internal/push-reminders`, already running): push-to-start for players whose 60-min window just opened; end (gone in 60 min) for rounds that are over.
   - Nothing is sent when what the island shows hasn't changed.
6. **Off switch:** without the SQL or the Apple key set, nothing is sent and everything works like S3.

**Claude's calls (change any):**
1. Score updates go to the **whole trip round**, not just the group, because team points and the leaderboard on everyone's island move with every group's scores.
2. **Swiping it away** on the lock screen means "not today": it doesn't push-to-start again for that round.
3. Tests: the pure parts (who gets what, the Apple message, Apple's answers) get unit tests; the table gets a database test; the Apple sending is checked on the phone.

**Cade's steps (no code):**
1. Apple Developer → **Certificates, IDs & Profiles → Keys → +**. Name it "Balata Live Activity", tick **Apple Push Notifications service (APNs)**, Continue → Register → **Download** the `.p8` (Apple only lets you download it once) and note the **Key ID**.
2. Give the key to the server: Vercel → project → Settings → Environment Variables: `APNS_KEY_ID`, `APNS_TEAM_ID` = `65KG99L3KN`, `APNS_KEY` = the whole `.p8` text. Same three in `.env.local` on the Mac for testing.
3. Run `supabase/live_activity_push.sql` in Supabase.
4. A new Mac build for testing, then a new TestFlight build.

**Done =** on the Mac-built dev app with the app fully closed: the island pops up by itself 60 min before a test tee time, goes live when the other phone taps Start round, updates within a few seconds of a score saved on another phone, shows over when the group submits, and goes away later; and with the SQL or key missing, nothing breaks.

**As built (2026-11-29, not phone-checked yet):**
- [x] Swift bridge: `start` takes pushes (`pushType: .token`); event `onToken` (start token, each activity's update token, with bundle id, trip and round); `list` (activities showing, so the app adopts one the server started). `RoundActivityAttributes` gains `tripId` (optional; both copies).
- [x] App (`myLiveActivity.ts`): sends tokens to `POST /api/app/live-activity/tokens`; adopts a pushed activity instead of starting a second; Settings → Log out forgets them (`DELETE`).
- [x] `supabase/live_activity_push.sql` (table + closed-account cleanup) with a database test.
- [x] `lib/notifications/apnsLiveActivity.ts` (messages, sign-in token, Apple's answers; tested), `apnsServer.ts` (HTTP/2 to Apple), `islandPushPlan.ts` (who gets what; tested), `islandPushServer.ts` (loads the trip, sends, remembers the last picture).
- [x] Sent after a score save, a card submit, Start round (one group or all), and by the 5-minute timer for trips with golf today (pop-ups, ends); update tokens unseen for 3 days are forgotten.
- [ ] Phone check (Mac dev build + sandbox key).
- **To watch on the phone:** an island the server pops up with the app closed only gets its own update address once iOS wakes the app for it. If that doesn't happen in the background, it updates from the next time the app opens.


## Live Activity S4b: tapping the island opens my round (owner request 2026-11-29) — APPROVED 2026-11-29

**Side:** App (Swift widget + app link handling).

**What it does:** Tapping the round's Live Activity (lock screen card, the island, or the expanded island) opens Balata straight to that round, not the app's front page:
- **My group has started:** the trip page with my scorecard already open.
- **Not started yet** (pre, countdown): the trip page with the Start round screen.
- **Over / final:** the trip page (Golf tab), where the after-round recap lives.

**How (tech):**
1. Swift (`mobile/targets/widgets/RoundLiveActivity.swift`): `widgetURL(themaroon://golf-trips/<tripId>/round)` on the lock screen card and the island (from `tripId` in the activity's fixed data).
2. App: `/golf-trips/<id>/round` goes through the same link rules as notification taps (`mobile/src/lib/pushRoutes.ts`, tested) → the trip page with `round=1`. The trip page then opens the scorecard if my group has started, otherwise the Start round screen (when I'm in a group today), otherwise just the page. Links from outside the app are turned into app screens in `mobile/src/app/+native-intent.tsx` (expo-router's hook for this).
3. Old activities without a `tripId` just open the app, as now.

**Claude's call:** one link for every part of the Live Activity (Apple only allows one tap target on the compact island anyway).

**Cade's steps:** none beyond a new Mac build for testing (Swift change), then the next TestFlight.

**Done =** on the phone, tapping the lock screen card or the island opens that trip round: scorecard if started, Start round screen if not; the link rule has tests; nothing else changes.

**As built (2026-11-29):**
- [x] Swift: `widgetURL` on the lock screen card and the island → `themaroon://golf-trips/<tripId>/round` (the dev app uses its own link name `site.themaroon.app.dev://`, so it never opens the TestFlight app instead).
- [x] `pushRoutes.ts`: `/golf-trips/<id>/round` → trip page `round=1`; `islandLinkPath()` for `+native-intent.tsx` (only that link is changed). Tested.
- [x] Trip page: with `round=1`, once loaded: scorecard if my group started, else the Start round screen.
- [ ] Phone check: tap on a real trip round's island.


## Swift / iPhone to-do list (written 2026-11-29, after S1–S4b) — NOT STARTED, each needs its own spec + approval

**Side:** App (Swift) unless noted. Where things stand: the Live Activity works on the Mac-built dev app (S1–S3, Start round, S4 push, S4b tap-to-open), all on main. The list below is what's still left, most useful first.

**Unfinished checks for what's already built (no new code, just testing):**
1. **Turn on the 5-minute timer (Cade, no code):** Supabase → Integrations → Cron → job `push-reminders`, every 5 min (`*/5 * * * *`), HTTP GET `https://www.themaroon.site/api/internal/push-reminders`, header `Authorization: Bearer <CRON_SECRET from Vercel>`. Until then: no island pop-up 60 min before tee, no "Tee time in 30 minutes", no 5-minute Start round notification. (Found 2026-11-29: `push_reminders_sent` had never been written.)
2. **Phone-check the score update with the app closed:** save a score, then check `live_activity_tokens.last_state` is set (Apple accepted) and the lock-screen card changed.
3. **Phone-check the background wake** (`input-push-token`, iOS 18+): an island the server pops up with the app closed should send its update address without the app being opened. Seen 2026-11-29 before this fix: the address only came when the app was opened.
4. **Phone-check tap-to-open (S4b)** on a real trip round: scorecard if started, Start round screen if not.
5. **First TestFlight build with the widget:** EAS will ask to set up signing for the widget extension (say yes); then install and repeat 2–4 on TestFlight (production Apple server).
6. **Tell testers:** iPhone Settings → Apps → Balata → **Live Activities on**, or nothing shows (found 2026-11-29).

**New things to build:**
1. **Cancel round / end my round** (owner request 2026-11-29, paused): ends the Live Activity. Open questions for Cade: A. undo an accidental start (back to countdown, scores kept), B. organizer calls the round off (islands gone for everyone, scoring closed), C. one player ends their own round. And who can do each.
2. **S5: home screen widget** (WidgetKit, same extension, handoff pack in `docs/native/widget-handoff/`): next tee time, team standings or the trip leaderboard.
3. **Lock screen card buttons** (App Intents, iOS 17+): quick links like "Open scorecard" / "Leaderboard" on the card. No score entry there.
4. **Our fonts and logo in the extension:** Spectral + Barlow bundled into the widget (it uses the system serif now), and the Balata logo instead of the flag symbol.
5. **Apple Watch app:** see the hole, my match, enter scores from the wrist. Big; a separate app target.
6. **Android Live Updates:** the same lock-screen card for Android phones (separate step, not Swift).

**Also found 2026-11-29 (website, not Swift):** the website listed a trip with a round today as "coming up" in the evening (US time) and wouldn't open it; probably the website picking "today" by the UTC date. Needs its own look.

## Feature: Pick a trip round's course with course search, in the Golf Schedule (owner request 2026-11-29) — APPROVED 2026-11-29 (pars: show them + one tap; Trip Settings uses the same picker). BUILT 2026-11-29, not phone-checked: `mobile/src/components/trips/TripCoursePicker.tsx`, used by `TripGolfSchedule.tsx` (Edit course / Pick a course, organizer, locked once a group starts) and Trip Settings → Golf (`TripSetupEditors.tsx`); `useTripSetup` write now returns whether it saved

**Side:** App (the server parts already exist)

**Why:** a round can't start until its 18 pars are set (rule added 2026-11-29). Today the app only lets the organizer type a course *name* (Trip Settings → Golf), with no lookup and no pars, so app-only organizers can never get a round ready.

**What it does (organizer only; everyone else sees the schedule as now):**
1. ☰ → **Golf Schedule**: each round card gets **Edit course** (or **Pick a course** when none is set). Locked rounds (a group has started) show it disabled with the existing lock note, unless the organizer unlocked the round.
2. Tapping it opens **course search**, in the standard search look: recent courses, results after 2 letters (GolfCourseAPI, same as Play).
3. Pick a course → pick **tees** (the course's tee sets) → the **18 pars** from that scorecard show → **Use these pars** saves the course and confirms the pars in one go. The round is now ready to start.
4. **Course not found / no scorecard:** "Enter pars by hand", 18 boxes (3–6), saved as hand-entered pars, plus the typed course name.
5. Changing a course later clears its confirmed pars (as today), so the organizer confirms the new ones in the same flow.
6. Trip Settings → Golf's course box opens the **same** picker, so there's one way to set a course.

**How (tech):** a shared app component `TripCoursePicker` (course search, tees, pars). It writes `pickedCourses[slot]` = `{ ref, name, place, par, settings: { tees } }` + `roundTees` through the existing trip setup save. Then it reads `GET /api/golf-trips/<id>/round-pars?round=N` (the course's pars for those tees) and saves with `POST … { action: "confirm", source: "course" | "manual", pars }`. No new SQL, no new server routes.

**Done =** as organizer on the app, Golf Schedule → a round → pick a course + tees → Use these pars → the Start round button becomes available for that round; hand-entered pars work too; non-organizers can't edit; locked rounds stay locked.

## Feature: Golf Schedule — Add Round + a round screen (owner request 2026-11-29) — APPROVED + BUILT 2026-11-29, not phone-checked; `supabase/golf_trip_setup_round_edits.sql` NOT yet run (replaces the "Edit course" button above)

**As built:** `mobile/src/components/trips/TripRoundScreen.tsx` (the round screen + course search), `TripGolfSchedule.tsx` (＋ Add Round pill, tappable boxes), Trip Settings → Golf opens the same screen; `useTripSetup.writeMany`; `lib/platform/tripRoundSlots.ts` (+ test: add / delete / change date); `roundStartHoles` setting (validator + applied to the round's groups in `tripScoringServer.ts`); `supabase/golf_trip_setup_round_edits.sql` (+ real-database test `lib/platform/tripSetupRoundEdits.test.ts`). `TripCoursePicker.tsx` removed. Phase 2 (9-hole rounds) not started.

**Side:** App + Server (one SQL file)

**What it does (organizer only; everyone else sees the schedule as now):**
1. ☰ **Golf Schedule** gets a **＋ Add Round** pill on the right of the "Golf Schedule" title.
2. It opens a **round screen** in Play's setup look, with these sections:
   - **Date:** the trip's days that have room (2 rounds a day at most).
   - **Course:** search.
   - **Tees.**
   - **Pars:** the scorecard's 18 pars to check; edit or type them by hand if the course isn't found.
   - **Starting hole:** Hole 1 or Hole 10.
   - **Tee times:** each one is a group; add or remove.
   - **Format:** the round's competition format, when the trip has a competition.
   - **Skins:** on or off for this round.
   Then **Save round**.
3. Each round is a **box** on the schedule (date, course, tees, tee times, format). Tapping a box opens the same screen filled in, to change anything. The "Course TBD" rounds made from the trip's dates stay as boxes too (owner answer).
4. **Delete round** at the bottom of the round screen. It asks first, and is refused once the round has started or has scores.
5. **Locks** stay as today: once a group starts, that round's course / format / skins are locked until the organizer unlocks it (Trip Settings), and its tee time and players for that group stay locked.

**The database fix (why "pick a course" didn't save):** `save_golf_trip_setup` refuses **any** change to the trip's rounds once **any** round has scoring groups (`supabase/golf_trip_setup.sql`). So after the first round opens, no course, round or date can change anywhere on the trip. New SQL `supabase/golf_trip_setup_round_edits.sql` (Cade runs it):
- only rounds that **have** scoring groups keep their round number, day and date (and can't be deleted);
- every other round can be added, changed or removed;
- a round with groups but no scores can still change its course (its pars are cleared, as today).

**How (tech):**
- New app screen `TripRoundScreen` (reuses `TripCoursePicker`'s search / tees / pars parts).
- One save writes all of the round's settings at once:
  - a new `useTripSetup.writeMany`;
  - round slot = `roundsPerDay`;
  - existing keys `pickedCourses`, `roundTees`, `teeTimes`, `compFormats`, `skinsRounds`;
  - **new key `roundStartHoles`** (server validator + applied to the round's scoring groups when they're created);
  - pars confirmed with the existing `round-pars` route.
- Delete moves the day's later round down a slot, with every per-round setting moving with it (one pure, tested function).
- `TripCoursePicker`'s Edit course buttons are removed from the Golf Schedule. Trip Settings → Golf's course row opens the round screen.

**Phase 2 (separate spec, owner asked for it): 9-hole rounds** (front or back nine). Trip scoring, pars, the leaderboard, stats, matches and the island all assume 18 holes today, so it's its own step.

**Done =** organizer: Add Round → pick date, course, tees, check pars, start hole, tee times, format, skins → Save round → a box appears; tap it → change it → saved; Delete round works on an unstarted round and is refused on a started one; courses can be set on future rounds after an earlier round has started (with the SQL run); non-organizers see the same read-only schedule.

## Feature: Trip simulator — the whole trip page on a made-up trip (owner request 2026-11-30) — APPROVED + BUILT 2026-11-30, not phone-checked

**Side:** App (dev only; nothing ships to players)

**What it does:** Building blocks → Simulators → **Trip simulator** replaces the Golf tab simulator. It opens the **real trip page** (Home · Golf · Venue · Itinerary, the ☰ menu with Golf Schedule / Comp Info / Highlights, Trip Settings, Start round, scoring) on a random made-up trip, so anything on a trip can be tested without a real one. The **SIM** pill (top right) keeps the controls:
- the Golf tab simulator's switches: competition, players, trip state, Predict, Player Stats, team colors, the Live Activity drawing, New random trip;
- **View as:** Organizer / Player, to see both sides (Golf Schedule editing vs read-only).

**How (tech):**
- A **pretend server inside the app** (`mobile/src/lib/mockTripServer.ts`). While the simulator is open, the app's calls for that trip are answered from memory instead of the website: the trip page data, trip settings (read + save), round pars, scoring, members, plans, places, flights, feed / momentum.
- The made-up trip comes from the same generator the website's /dev simulator and the Golf tab simulator use (`lib/dev/golfTripSimulatorData.ts`, `golfTabSample`), turned into the trip page's data shape.
- **Changes stay in memory:** Add Round, round settings, tee times, Start round… work and show up, but nothing is saved to the real database. New random trip (or leaving) starts fresh.
- Course search goes to the real course search (read only), so picking real courses works.
- A call the pretend server doesn't know yet answers "Not in the simulator yet", never the real server, so the simulator can't touch real trips.

**Done =** Simulators → Trip simulator opens a random trip; every tab works; ☰ Golf Schedule → Add Round → save → the round shows up; switching View as → Player shows it read only; New random trip resets; no request for the sample trip reaches the real server.

**As built:** `lib/dev/sampleTripPage.ts` (+ test: the setup passes the server's own check; the real `tripHomeView` shows the live round), `mobile/src/lib/mockTripServer.ts` (trip page, settings read / save, round pars, Start round, momentum, places; anything else for the sample trip = "Not in the simulator yet"), `lib/api.ts` asks it first, `app/trips/[id].tsx` exports `TripPage`, `app/dev/trip.tsx` replaces `app/dev/golf.tsx`. Not pretend yet: entering scores, feed / chat, flights, members, invites.

## Feature: Trip Settings — General · Competition · Scorecards, and organizer score edits (owner request 2026-11-30) — APPROVED + BUILT 2026-11-30, not phone-checked; `supabase/golf_trip_organizer_score_edits.sql` NOT yet run

**Side:** App (Part A) · App + Server (Part B, one SQL file)

**Part A — the settings layout (app only):**
- **Organizer:** three tabs, **General · Competition · Scorecards**. No "General" / "Overview" section headers. Players see **no tabs**, just the General rows.
- **General:** General Settings, Players, Notifications, Scorecard View, Watch the tour, Show tips again. Then **History** and **Delete Trip** as buttons at the bottom of the screen (players get History read-only; only the organizer sees Delete Trip).
- **Competition:** Individual Competition, Team Competition, Skins, Match Selection, Predict, **Games** (owner answer).
- **Scorecards:**
  - **Player Scoring** (who checks whose card) at the top (owner answer).
  - Then one box per round, the same boxes as ☰ Golf Schedule. Tapping a box lists that round's tee sheet: each tee time with a button for each player.
  - Tapping a player opens **their scorecard and stats** for that round.
- The website's settings lists stay as they are (the app filters the shared list).

**Part B — the organizer changes a player's card (owner answers):**
- In a player's scorecard (Scorecards → round → player), the organizer can change any hole's **strokes, putts, fairway, green, penalties**.
- **Saved right away:** the leaderboard, matches and stats update.
- **Logged:**
  - The player sees "Changed by the organizer" on that hole.
  - A history of every change is kept: who, when, before, after.
- **Any round, any time:** live rounds, submitted cards, past rounds, even after the trip ends.
- **New SQL `supabase/golf_trip_organizer_score_edits.sql`** (Cade runs it):
  - A history table: `trip_score_organizer_edits`.
  - A function `organizer_set_trip_hole`, which only the trip's organizer can call. It writes the golfer's own entry, plus the attester's entry, so the hole counts as checked. It passes the submitted-card and Start round guards for this one write only. If the card was submitted, the player's round history is updated too.
- **New route:** `POST /api/golf-trips/<id>/scoring/organizer`, plus `GET` for a player's card.
- Real-database tests.

**Order:** Part A first (no server change), then Part B.

**Done =**
- **Part A:** an organizer sees General / Competition / Scorecards with the rows above, and History / Delete Trip as bottom buttons; a player sees only General rows; Scorecards boxes match the Golf Schedule, and round → tee sheet → player opens that player's card + stats.
- **Part B:** the organizer changes a hole on any player's card (live, submitted or past), it saves, the board updates, the player sees "Changed by the organizer", the change is in the history, and a non-organizer can't do it (database test).

**As built:** Part A in `TripSettings.tsx` + `TripScorecards.tsx` (the shared settings lists stay for the website). Part B: SQL (+ real-database tests `lib/platform/tripOrganizerEditsDatabase.test.ts`: only the organizer; both entries move; logged; a submitted card gets a new revision and the player's round history updates), `lib/platform/tripOrganizerEdits.ts` (+ test), `POST / GET /api/golf-trips/<id>/scoring/organizer`, hole editor in Scorecards (gold dot = changed), "Changed by the organizer: holes …" on the player's card (`TripScoringSheet.tsx`), pretend version in the Trip simulator.

## Feature: My Trips cards show what's really happening on each trip (owner request 2026-11-30) — APPROVED 2026-11-30 (no Maroon / White default: typed names only). Step 1 BUILT 2026-11-30; Step 2 (2 Teams part) BUILT 2026-11-30; not phone-checked, uncommitted, server part NOT deployed

**Side:** App (card + Building blocks) and Server (the trips list sends each trip's real competition info)

**Problem today:** a card only gets real info when the trip has **Predict on + a 2-team competition**. Every other trip shows made-up placeholder lines ("Your team / Opponent / You / TBD" at a greyed 50%), or nothing at all when Predict is off. Unnamed teams show as "Team A / Team B".

**What it does:** every card shows what's really happening on that trip, laid out for that trip's setup. Rows 1–2 are the same on every card: flag (red live · white upcoming · gold past) · trip name · joined/total (e.g. 6/8), then where · format. What comes after depends on the setup:

| Competition | Predict ON | Predict OFF |
|---|---|---|
| **None** | nothing more (a short 2-line card) | same |
| **Individual** | my place (e.g. "3rd of 12") + the leader, then **my chance to win the trip** bar | my place + the leader, no bar |
| **Team: 2 Teams** | team names with records, points each side + **my team's chance** bar; next match ("R2 · Course · Fourball", Cade & Cam vs Mike & Jake) + **my chance** bar | team names, records, points ("5.5 – 3.5"); next match line, no bars |
| **Team: Pairs / 3-Ball / 4-Ball** | my team (teammates' last names, e.g. "Barone / Latto") + place ("2nd of 6") and points + **my team's chance** bar; my next round / match | same, no bar |
| **Both** (team + individual) | the team layout for its team format, plus my individual place added to row 2 | same, no bars |

- **Team names:** exactly the names the organizer typed in Trip Settings → Competition (e.g. Maroon / White on The Maroon Masters 2027), same as the Golf tab. No new default: untyped names stay as they are today.
- **Before teams / matches exist:** the lines still show with honest words ("Teams not picked yet", "Matches not set yet"), not made-up names. Fixed heights per layout, so nothing jumps when info arrives.

**Building blocks:** Trip cards (My Trips) gets switches for **Competition** (None / Individual / Team / Both), **Team format** (2 Teams / Pairs / 3-Ball / 4-Ball), **Predict** (On / Off), **Trip** (Upcoming / Live / Past) and **Info** (Ready / Not set yet), showing the one card for that mix. A test draws every mix so none breaks.

**How (tech):**
- Server: the saved card (`golf_trip_card_odds`, JSON, **no new SQL**) is worked out for **every** trip, not only Predict-on 2-team ones: competition types, team format, team names, points / records / standings, my next match or round, my individual place. The chance numbers are only included when Predict is on. Same refresh rules as today (after every score, at most once a minute on open).
- App: `TripCard.tsx` picks its layout from that info; samples for every mix in `tripCardSamples.ts`.

**Steps (one commit each, owner checks between):**
1. App: the new card layouts + the Building blocks switches, on sample data.
2. Server: real info for every trip (typed team names, points, matches, places).
3. Hook the real info into the Trips tab; check on real trips.

**Step 1 as built:** `lib/platform/tripCardInfo.ts` (the shared card info + `infoFromOdds` bridge so today's Predict-on 2-team odds still show), `mobile/src/lib/tripCardLayout.ts` (which lines show, + test running all 192 mixes), `TripCard.tsx` draws those lines, `tripCardSamples.ts` (`sampleTripCard`), `components/dev/TripCardSimulator.tsx` in Building blocks → Trip cards. Until Step 2, a trip without saved odds shows only its top two lines.

**Step 2 as built (owner rules 2026-11-30, 2 Teams):** no team names → the Building blocks "Teams not picked yet / Matches not set yet" card; both names typed → the names, 0 – 0, a GREY 50% line, no records yet; players on teams + matches set (Predict's saved odds) → real points / record / %; next match only once I have one. Card bar = the Golf tab's `WinBar` in the trip's team colors. Server: `cardInfoFor` (lib/platform/tripCardInfo.ts) + `readTripCardInfo` (tripCardOddsServer.ts) → `/api/golf-trips` now also sends `cardInfo` (cardOdds kept for older builds). Still to do: Individual places / leader and Pairs / 3-Ball / 4-Ball team standings (those show "No scores yet" / "Teams not picked yet" for now); Manual-pick teams don't feed Predict yet (it reads finished teams only).

**Done =** every switch mix in Building blocks shows a sensible card; on the Trips tab a Predict-off trip, an individual trip, a 2-team trip and a Pairs trip each show their real names, points and next match; typed team names (Maroon / White on The Maroon Masters 2027) show; tests + type check pass.

## Feature: Make balatagolfapp.com the main address (owner request 2026-11-30) — DRAFT, awaiting approval

**Side:** Server + App + Website (address change only; no new screens)

**What it does:** the app, the website, and every link people share use `https://www.balatagolfapp.com` instead of `https://www.themaroon.site`. Nothing else changes.

**Already true (checked 2026-11-30 on Vercel):** `balatagolfapp.com` is bought, on Vercel DNS, attached to the same project (`maroon-masters-website`) and verified; the bare domain already redirects to `www.balatagolfapp.com`. So both addresses show the same site today.

**Rule: themaroon.site keeps working (no redirect yet).** TestFlight builds already on phones call `www.themaroon.site`, and a redirect drops the app's login header, so a redirect would log those phones out of everything. Old address stays live until everyone is on a build that uses the new one; redirecting it is a later, separate step.

**Code changes (one commit):**
- App server address default → `https://www.balatagolfapp.com`: `mobile/src/lib/api.ts`, `mobile/src/components/tourneys/TournamentInvites.tsx`, `TournamentDocuments.tsx`, `mobile/.env.example`, `lib/app/appEnv.ts`.
- Tournament invite links: accept `balatagolfapp.com` / `www.balatagolfapp.com` **and** the old themaroon.site hosts (links already sent must still open) — `TournamentInvite.tsx`.
- Website links `app/watch-live/page.app.tsx`, `app/contact/page.app.tsx`, and `LiveActivity.podspec` homepage → new address.
- Tests that check the default address updated; `docs/architecture/app-first.md` rule 5 updated.
- Not changed: app bundle id `site.themaroon.app` and scheme `themaroon` (changing them would make a brand-new App Store app); old dated docs / spec history.

**Owner steps (dashboards, no code):**
1. **EAS** (expo.dev → project → Environment variables): `EXPO_PUBLIC_API_URL` = `https://www.balatagolfapp.com` before the next TestFlight build.
2. **Vercel** → project → Settings → Environment Variables: any value containing `themaroon.site` (e.g. `NEXT_PUBLIC_MAROON_API_BASE`, `SITE_URL`) → the new address, then redeploy + Promote. (Claude can't read these: permission denied.)
3. **Supabase** → Authentication → URL Configuration: Site URL = `https://www.balatagolfapp.com`; add `https://www.balatagolfapp.com/**` to Redirect URLs (keep the old ones).
4. **Google / Apple sign-in** consoles: add the new address to allowed origins / return URLs if web sign-in is used there.
5. **Supabase Cron** `push-reminders` URL → `https://www.balatagolfapp.com/api/internal/push-reminders` (old one still works meanwhile).
6. Vercel → Domains: optionally mark `www.balatagolfapp.com` as the primary production domain.

**Done =** code defaults + shared links use the new address; old invite links still open; type check + tests pass; local site runs; owner checklist above handed over.

## Feature: Leave a Tourney or League (owner request 2026-12-01) — APPROVED + BUILT 2026-12-01, uncommitted, not phone-checked; `supabase/leave_tourney.sql` + `supabase/leave_league.sql` RUN in prod 2026-12-01

**Side:** App + Server (one SQL file)

**What it does:** a player takes themselves out of a Tourney or League. It disappears from **their** app only. Everyone else sees no change. (Trips already have this: Trip Settings → Leave Trip.)

**Owner decisions (2026-12-01):**
- **Leave any time**, before, during or after play.
- **Rounds they played stay on their profile.** This already works: a submitted card is copied to Profile → Rounds (`player_rounds`) and that copy never depends on the Tourney/League.
- **Approach A, "hide it for me":** their spot is marked as left, not deleted. Deleting is ruled out because in Tourneys it also deletes their hole scores and cards, so they would vanish from everyone else's leaderboard (and `tournament_field_lock.sql` blocks it once scoring starts anyway).
- **They can join back** with the same code (or a Tourney invite link). They come back with their old scores still there.

**Approaches considered:** A (picked): a `left_at` mark on their player row. B: delete the row, ruled out because it changes the leaderboard for everyone.

**How it works:**
- **New SQL `supabase/leave_tourney.sql` + `supabase/leave_league.sql`** (Cade runs it):
  - Adds `left_at timestamptz` to `league_players` and `code_tournament_players`.
  - `league_is_member` / `code_tournament_is_member` ignore rows with `left_at` set. Those two checks gate the "my list", opening it and scoring, so a player who left loses all of that at once.
  - New `leave_league(p_profile, p_league)` / `leave_code_tournament(p_profile, p_tournament)`: set `left_at = now()`. The organizer can't leave (error: delete it instead).
  - `join_league` / `join_code_tournament` (and the Tourney invite accept) clear `left_at` on rejoin. On a rejoin they **keep their old handicap**, because the Tourney field lock refuses handicap changes once scoring has started.
  - Leaderboards, skins, pairs, groups, player counts and the 200-player limit still count the player who left, so nothing changes for anyone else.
- **New routes:** `POST /api/leagues/<id>/leave` and `POST /api/app/code-tournaments/<id>/leave`, using the same login check as the other routes beside them.
- **App:** a "Leave League" button at the bottom of League settings and "Leave Tourney" at the bottom of Tourney settings. Players only, not the organizer. It asks "Leave this league?" with: "You can rejoin with the code. Rounds you've submitted stay on your profile." On success it goes back to the Leagues / Tourneys list, and the item is gone.

**Claude's calls (change any):**
- A card they never submitted doesn't go to their profile. Only submitted rounds count.
- League: if the player who left was their group's scorer, the organizer can still keep that card (already allowed today).
- Other players see no "left" label. Their name and scores stay as they were.

**Done =**
- A player leaves a League and a Tourney from the app. It drops off their list and they can't open it.
- Another player and the organizer still see the same leaderboard.
- Their submitted rounds are still on their profile.
- They rejoin with the code and it's back, with their scores.
- The organizer has no Leave button, and the server refuses if they try.
- Real-database tests cover all of the above, including leaving after scoring starts and rejoining.
- `npm test` + `tsc` pass in `mobile/`.

## Feature: Invite friends to a Trip, Tourney or League from the app (owner request 2026-12-01) — APPROVED + BUILT 2026-12-01, not phone-checked; `supabase/event_friend_invites.sql` (+ profile_suggestions.sql) RUN in prod 2026-12-01 by owner. Built: Trip Settings → Players; Tourney + League: on the tourney page / under the league leaderboard (not in Settings, which only the organizer can open)

**Side:** App + Server (one SQL file)

**What it does:** in Trip, Tourney and League Settings, an **Invite friends** button opens the standard 85% slide-up with the standard search look, listing **my friends**. Tap **Invite** next to a friend. They get a notification and an **Accept / Decline** invite in the app. Nobody gets added without saying yes. Today Tourneys only invite by email link, Leagues only by code, and Trips only from a friend's profile (the Invite pill).

**Owner decisions (2026-12-01):**
- **Who can invite: option C.** The organizer always can. A new setting, **"Players can invite friends"**, lets the players invite too. It starts **off**, one per Trip / Tourney / League.
- **Approach 1, build on what each one already has** (see Approaches).

**Approaches considered:**
1. **(picked) Build on each one's existing pieces.** Trips reuse the friend invite the profile pill already uses (`inviteProfileToGolfTrip` → `invite_golf_trip_member` + `pushTripInviteTo`). Tourneys extend `code_tournament_invites` with a "which account" slot, so acceptance still goes through `join_code_tournament` (handicap + field-lock rules). Leagues get a small `league_invites` table. Trade-off: three slightly different invite systems, but each reuses tested rules and nothing that works today changes.
2. One shared invite system for all three. Ruled out: Trips' invites (renew link, cancel, join requests) would have to move into it, which risks breaking working code.
3. Add the friend straight away, with no invite. Ruled out: breaks "they say yes first".

**How it works**

*The friend picker (app, one shared component, `mobile/src/components/InviteFriendsSheet.tsx`):*
- It lists my friends from the existing friends list (`/api/app/profile?view=user-friends`), with a search box that filters by name. Each row has a gold-ring avatar, the name and a button: **Invite**, or greyed **Invited** / **Joined** if that's already true.
- When I have no friends yet, it shows "No friends yet. Find golfers in Profile → Search."
- **Invite** tap → the button says **Invited**. On an error, the server's message shows under the row.
- Where it shows: Trip Settings → Players (next to the email invite, which stays), Tourney Settings → Invites (next to the email / CSV invite, which stays), and League Settings (under the code card, which stays). The button only shows for the organizer, or for any player when "Players can invite friends" is on.

*The setting:* a Yes / No row, "Players can invite friends", in each Settings screen. Only the organizer can change it, and it saves straight away like the other settings.

*Receiving an invite (app):*
- **Notification** (push + bell) that opens the Invites page.
- The **Invites page** (Play home → Invites) gets one list with all my waiting invites: rounds (already there), plus Trips, Tourneys and Leagues. Each shows "{Player} invited you to {Name}" with **Accept** / **Decline**. The Play tab's red badge counts all of them.
- **Accept**: Trip → opens the trip. Tourney / League → joins and opens it. If it's a **Net** Tourney or League and the invite has no handicap, a handicap box (−10 to 54) shows first, like the email-link invite does now.
- **Decline**: the invite disappears from my list. The inviter isn't told. The organizer sees it as declined (Trips already show "Declined").

*Server + database (`supabase/event_friend_invites.sql`, Cade runs it):*
- **Setting columns:** `players_can_invite boolean not null default false` on `golf_trips`, `code_tournaments` and `leagues`, plus organizer-only ways to change it (in the existing settings routes).
- **Trips:** `invite_golf_trip_member` allows an accepted trip member to invite when `players_can_invite` is on. Only the organizer can still invite by email, renew, cancel or remove.
- **Tourneys:** `code_tournament_invites` gets `profile_id uuid`, `invited_by uuid` and `declined_at`. `email` becomes optional when `profile_id` is set. One open invite per account per tourney. New functions `invite_profile_to_code_tournament`, `accept_code_tournament_profile_invite(p_profile, p_invite, p_handicap)` (it calls `join_code_tournament` exactly as the email accept does) and `decline_code_tournament_profile_invite`.
- **Leagues:** a new table `league_invites` (league, profile, invited_by, created_at, accepted_at, declined_at; one open invite per account per league). New functions `invite_profile_to_league`, `accept_league_invite` (calls `join_league` with the league code) and `decline_league_invite`.
- Every invite function checks, inside the database: the inviter is the organizer or (setting on + a member), the person is **their friend**, the person isn't already in it or already invited, they aren't inviting themselves, and the Tourney / League hasn't ended. The invited person can only accept or decline **their own** invite.
- **Routes** (Bearer login, like the routes beside them): `POST /api/golf-trips/<id>/members/profile` (exists; adds the player rule), `POST /api/app/code-tournaments/<id>/invites/profile`, `POST /api/leagues/<id>/invites`, and `GET /api/app/invites` (all my waiting Trip / Tourney / League invites) + `POST /api/app/invites/<kind>/<id>` with `{ accept, handicap? }`.
- **Notifications:** two new catalog entries in `lib/notifications/catalog.ts`, **Tourney invite** and **League invite**, under the existing "Trip invites & requests" switch, renamed to **"Invites & requests"**. Proposed wording (needs your OK): "You're invited to {Tourney}" / "{Player} invited you. Tap to accept or decline." (same for League).

**Claude's calls (change any):**
- Only **friends** can be invited from the picker (it's a friends list). Anyone else still gets the email link or code.
- Trip invites also show on the Invites page, so all invites are in one place. The trip invite link and notification keep working as they do now.
- A player who **left** a Tourney / League (pending "Leave" spec) can be invited again. Accepting brings them back the same way rejoining with the code does.
- An invite stays open until it's accepted or declined, or the Tourney / League ends. It doesn't expire on its own.
- Turning the setting off doesn't cancel invites players already sent.

**Order (one commit each, each phone-checked):** 1. Trips (picker + setting + Invites page list). 2. Tourneys. 3. Leagues.

**Done =**
- The organizer invites a friend from each Settings screen. The friend gets a notification, sees it on Invites, accepts, and is in.
- Decline removes it from their list. The organizer sees "Declined" (Trips) or it's gone (Tourney / League).
- With the setting off, a player sees no Invite friends button and the server refuses. With it on, the player can invite.
- The server refuses: non-friends, people already in, duplicates, self, an ended Tourney / League, and accepting someone else's invite.
- Net Tourney / League asks for the handicap on accept. The field-lock rules still apply.
- Email-link, CSV and code joining still work exactly as before.
- Real-database tests cover the rules above. `npm test` + `tsc` pass in `mobile/`.

## Feature: Golf Schedule format follows the competition settings (owner request 2026-12-01) — APPROVED + BUILT 2026-12-01, uncommitted, not phone-checked (`roundFormatLine` in `lib/platform/tripTeeSheet.ts`)

**Side:** App (one shared rule in `lib/platform/tripTeeSheet.ts`, read by the app's ☰ Golf Schedule and Trip Settings → Scorecards)

**What it does:** Trip Settings → Competition is the one source of truth for how each round is played. Each round's box on the Golf Schedule shows exactly what the competition settings say, so the two can never disagree. Nothing is changed or saved from the schedule; the round screen keeps its Edit → Trip Settings button.

**Who uses it:** everyone on the trip (organizer and players see the same line).

**The format line on each round box:**
- **Team competition only:** the round's team format, e.g. "Fourball". If the organizer never set one, show the same default Trip Settings → Team Competition shows ("Singles"), not "Format not set".
- **Individual competition only:** the individual type, e.g. "Stroke Play" / "Stableford" / "Match Play".
- **Both:** both, team first, e.g. "Fourball · Stroke Play".
- **Round taken out of the competition:** "Not in the competition".
- **No competition:** no format line (same as now).

**Data:** no new data and no SQL. It reads the saved settings that already exist: `localCompetitionType` (team / individual), `compRounds` (round in or out), `compFormats` (each round's team format), and `defaultRoundComp` for the default.

**Stays the same:** tee times, groups, the Tee sheet slide-up, locks, and the website.

**Done =**
- On the Trip simulator: switch the competition between Team / Individual / Both / None and take a round out. The Golf Schedule boxes show the lines above every time, matching Trip Settings.
- A round with no saved team format shows "Singles" on both screens.
- Trip Settings → Scorecards round boxes show the same lines.
- Tests for each case in `tripTeeSheet`; `npm test` + `tsc` pass in `mobile/`.

**As built:**
- **SQL:** split 2026-12-01 into `supabase/leave_tourney.sql` (run now) and `supabase/leave_league.sql` (run after `leagues.sql`; both are pasted together in one go), with real-database tests in `lib/platform/leaveTourneyLeagueDatabase.test.ts`. The 3 tests cover: League and Tourney leave → off my list, can't open it, others' view identical, profile round kept, rejoin restores it; organizer refused; leaving twice refused; leave + rejoin after scoring starts with the field lock, old handicap kept, new players still blocked.
- **Server:** `leaveLeague` / `leaveCodeTournament` in the server libs, plus routes `POST /api/leagues/<id>/leave` and `POST /api/code-tournaments/<id>/leave` (also at `/api/app/code-tournaments/<id>/leave`).
- **App — change from the spec:** players have no settings screen in Leagues or Tourneys (only the organizer does), so the red **Leave League / Leave Tournament** button is in the ☰ menu, under Exit (new optional `leave` prop on `PlayMenu`). Not shown to the organizer. Wired in `app/leagues/[id].tsx` and `TournamentSheet.tsx`.
- **Known limits:**
  - Rejoining only works while it's live. An ended Tourney/League can't be joined by code, which is how join works today.
  - A player who left could still send scores straight to the server for their own card or group if they knew its id. The app never shows it to them.

## Feature: Team Competition rounds look like the Golf Schedule (owner request 2026-12-01) — APPROVED + BUILT 2026-12-01, uncommitted, not phone-checked (`Competition` uses `ScheduleRoundBox`)

**Side:** App (`mobile/src/components/trips/TripSetupEditors.tsx` → `Competition`)

**What it does:** Trip Settings → Team Competition stops showing all rounds inside one long "Competition rounds" box. Each round gets its own box, styled exactly like a ☰ Golf Schedule round box (same gold box, no outline, same spacing and fonts):
- **Top left:** the course name (big) and the date under it.
- **Top right:** ROUND n (small gold caps) and the round's format line under it, from `roundFormatLine` (e.g. "Fourball", "Not in the competition").
- **Under that, in the same box:** the "In the competition" on/off switch, then the format summary ("Fourball · Match Play · Gross · 1 pt ▼"). Tapping the summary opens the format sliders inside that round's box, as it does now.
- The "Team competition" type picker (None / 2 Teams / Pairs / 3-Ball / 4-Ball) stays in its own box at the top.

**Individual Competition** uses the same screen code, so its rounds get the same boxes (without the format summary, as now).

**Stays the same:** what each switch and slider saves, the "Take Round n out?" warning, round locks, and who can edit.

**Data:** none new, no SQL.

**Done =** Team Competition and Individual Competition show one box per round that looks like the Golf Schedule's boxes; switching a round out, and changing a format, still save and show on the Golf Schedule; locked rounds stay locked; `tsc` + `npm test` pass in `mobile/`; checked in Building blocks / Trip simulator.

## Feature: Round boxes in Trip Settings use the Settings fonts (owner request 2026-12-01) — APPROVED + BUILT 2026-12-01, uncommitted, not phone-checked (`ScheduleRoundBox size="settings"`)

**Side:** App (`ScheduleRoundBox` in `mobile/src/components/trips/TripGolfSchedule.tsx` gets a Settings size; used by `TripScorecards.tsx` and `Competition` in `TripSetupEditors.tsx`)

**What it does:** the round boxes inside Trip Settings (Scorecards tab, Team Competition, Individual Competition) use the same font sizes as the other Settings rows (`SettingsParts.tsx`):
- **Course name:** 22 bold → **16 semibold**, cream (same as a Settings row's label).
- **Date:** 15 → **14 regular**, muted (same as a Settings row's detail).
- **ROUND n:** stays 12 gold caps (already the same as Settings section titles).
- **Format line:** 14 semibold gold → **14 regular** gold.
- **"In the competition" switch label:** 15 → **16 semibold** (same as a Settings row's label). The format summary stays 14.

**Stays the same:** ☰ Golf Schedule keeps its bigger fonts (it's a trip page, not Settings). Box look, spacing, and what everything saves don't change.

**Data:** none, no SQL.

**Done =** the three Settings screens show round boxes whose text matches the Settings rows next to them; ☰ Golf Schedule looks unchanged; `tsc` + `npm test` pass in `mobile/`.

## Feature: Messages — one-on-one chat for everyone, with Message Requests, and invites sent as messages (owner request 2026-12-01) — APPROVED + BUILT 2026-12-01, not phone-checked; `supabase/direct_messages.sql` RUN in prod 2026-12-01 by owner

**Side:** App + Server (one SQL file) + Website (/admin Reports list only)

**What it does:** every golfer gets a real **Messages** inbox (saved on the server, delivered to the other person). One-on-one chats only. Messages from friends go straight to **Messages**; messages from anyone else go to **Message Requests**. Trip, Tourney and League friend invites (built today) arrive as a **card in the chat** with Accept / Decline, instead of on the Invites page. Today trip chat is memory-only (nothing is sent or saved), so this is the app's first real messaging.

**Owner decisions (2026-12-01):**
- **Anyone can message anyone.** Friends → Messages. Anyone else → Message Requests.
- **One-on-one only** to start. Group chats (and making Trip Chat real on the same system) come later, as their own spec.
- **New messages show up by checking every few seconds** while a chat is open (approach 1), like live scoring already does. Phone notifications still come straight away.
- Invites go through Messages **instead of** the Invites page.

**Approaches considered (how new messages appear):**
1. **(picked)** Check `/api/app/messages/...` every 3 seconds while a chat is open, and every 15 seconds on the inbox. Reuses the live-scoring pattern; the app only talks to our server (app-first rule 4). Trade-off: up to ~3 s delay.
2. Supabase Realtime: instant, but nothing in the app uses it yet, it needs live-connection login handling and new database rules. Too much new risk for v1.
3. Timer + a Realtime "something changed" ping: both systems at once; only if 3 s feels slow.

**Who counts as a friend:** `profile_friend_ids` (accepted friend requests + golfers who have been on a trip together), the same rule Friends and the invite picker use.

### What the player sees (app)

- **Profile:** a paper-plane icon at the top of my own Profile opens **Messages**, with a red count of unread chats. Someone else's profile gets a **Message** button (next to the friend and Invite buttons). It opens our chat, or starts one.
- **Messages page:** my chats, newest first: gold-ring avatar, name, last message (or "Sent you an invite"), time, bold + dot when unread. A **Requests (n)** row at the top when any are waiting. Standard search look to filter by name. Empty: "No messages yet. Message a golfer from their profile."
- **Chat screen:** my messages on the right (gold), theirs on the left. A text box + Send (up to 2,000 characters). **"Seen"** under my last message once they have opened the chat (accepted chats only). Pull to load older messages (50 at a time). While open, it checks for new messages every 3 seconds; it stops when the app is in the background.
  - ☰ menu in the chat: **View profile**, **Block**, **Report** (on a message: long-press → Report).
- **Message Requests page:** chats from people who are not my friends. Opening one shows their messages with three buttons at the bottom: **Accept** (moves to Messages; normal notifications start; they can see "Seen"), **Delete** (gone for me; they are not told), **Block**. I can't reply until I accept.
  - The sender sees their chat normally and can keep sending. They never see "Seen" until it's accepted.
  - If we become friends later, the request moves to Messages by itself.
- **Invite cards:** a Trip / Tourney / League friend invite appears in the inviter's chat with the invited friend: "Invited you to **Pinehurst** · Trip" with **Accept** / **Decline** (the same rules as today: Net asks for a handicap; Accept opens it). After answering, the card says "Accepted" / "Declined" for both people. The inviter's card shows "Waiting for an answer" until then.
- **Invites page:** keeps round invites and the Join with code box only.
- **Blocked people:** I don't see their messages or requests, they can't start a chat with me (they're told "You can't message this golfer."), and they can't invite me. Unblock in Settings → **Blocked golfers**. Blocking doesn't remove a friendship (my call: the existing Friends remove button does that).

### Server + database (`supabase/direct_messages.sql`, Cade runs it)

- `dm_threads`: one per pair of profiles (stored with the lower id first, unique), `created_at`, `last_message_at`.
- `dm_members`: per person per thread: `state` (`inbox` | `request` | `deleted`), `last_read_at`.
- `dm_messages`: `thread_id`, `sender`, `body` (1–2,000 chars) or an `invite` (kind + invite id), `created_at`.
- `profile_blocks`: `blocker`, `blocked`, `created_at`.
- `dm_reports`: `reporter`, `message_id`, `reason` (optional text), `created_at`, `resolved_at`.
- Functions (service-role only, profile id from the session, like every other file): `dm_send(me, to, body)`, `dm_list(me, box)` (`inbox` / `request`), `dm_thread(me, other, before)` (50 messages + "Seen" state), `dm_mark_read`, `dm_accept`, `dm_delete`, `dm_block` / `dm_unblock` / `dm_blocked_list`, `dm_report`, `dm_unread_count`.
  - The first message decides where it lands for the other person: friend → `inbox`, not a friend → `request`. Their state never goes back to `request` once accepted.
  - Blocks are checked inside `dm_send` and `invite_friend` (either direction).
- **Invites:** `invite_friend` (event_friend_invites.sql) also posts the invite card into the chat; `answer_event_invite` updates the card. The Invites-page list for Trip/Tourney/League (`EventInvites`) is removed from the app; the routes stay for the cards.
- **Routes** (`/api/app/messages/*`, Bearer login): list, thread, send, read, accept, delete, block, unblock, blocked list, report, unread count. Rate limit: 30 messages a minute per sender, 20 new requests a day (my call, to slow down spam).
- **Notifications:** the existing **"Chat messages"** switch. New kind `directMessage`: title "{Player}", body "{Message}" (invite cards: "Sent you an invite to {Name}"). Only for `inbox` chats; never for requests. Not in the bell (like trip chat).

### Website

- `/admin` gets a **Reports** list: the reported message, who sent it, who reported it, and **Mark resolved**. Admin only (`platform_role = 'admin'`). Nothing else on the website.

### Claude's calls (change any)

- Text only in v1: no photos, no reactions, no typing dots, no editing; a sender can't delete a sent message.
- Private profiles can still receive messages and requests (as on Instagram).
- Deleting a chat from Messages hides it for me only; a new message from them brings it back (as a request if we're not friends).
- Messages are kept until an account is deleted (account deletion removes their messages).
- The requests count shows on the Messages page and in the Profile paper-plane badge; no phone notification.
- Rate limits above (30 a minute, 20 new requests a day).

### Order (one commit each, phone-checked)

1. Database + routes (send, list, thread, read, accept, delete) with real-database tests.
2. App: Messages page, chat screen, Message button on profiles, paper-plane badge.
3. Message Requests page + push notifications for inbox chats.
4. Block + Report (app) + /admin Reports (website) + Settings → Blocked golfers.
5. Invites as chat cards; Invites page back to rounds + code.

### Done =

- Two friends message each other; it shows within ~3 s, with a phone notification and "Seen".
- A stranger's message lands in Requests with no notification; Accept moves it to Messages; Delete hides it without telling them.
- Becoming friends moves a request to Messages.
- Block stops messages, requests and invites both ways; Unblock works; Report shows up in /admin.
- A friend invite appears as a card in the chat; Accept / Decline work and the card updates for both people.
- Nobody can read a chat they're not in (tested in the database).
- Real-database tests cover the rules above; `npm test` + `tsc` pass in `mobile/`.

## Feature: Compact round rectangles in Trip Settings (owner request 2026-12-01) — APPROVED + BUILT 2026-12-01, uncommitted, not phone-checked

**Side:** App (`ScheduleRoundBox size="settings"` in `TripGolfSchedule.tsx`; `Competition` in `TripSetupEditors.tsx`; `TripScorecards.tsx`)

**What it does:** the round boxes inside Trip Settings become short rectangles: less padding, smaller corner rounding, tight line spacing.
- **Left, top to bottom:** ROUND n (small gold caps) → course name (16 semibold) → date (14 grey).
- **Right, top to bottom:** COMP (small gold caps) → "Team · Fourball" if there's a team competition → "Indi · Stroke Play" if there's an individual one. A round taken out shows "Not in comp". No competition = right side empty.
- **Team / Individual Competition:** the "In the competition" words and the format summary line ("Fourball · Match Play · Gross · 1 pt") are removed. A small switch with no words sits on the right next to COMP (same in / out behaviour and "Take Round n out?" warning). **Tapping the box** opens that round's format sliders inside the box (Team Competition only, round in the comp, not locked); tap again to close.
- **Scorecards tab:** the same compact layout, keeps its Scorecards pill.

**Stays the same:** ☰ Golf Schedule's boxes, what everything saves, locks.

**Data:** none, no SQL.

**Owner tweaks (2026-12-01, built):** a bit taller (12pt top/bottom padding); ROUND 8 and date 10 (4px smaller); course 14 (2px smaller), up to 2 lines; COMP 10 and Team / Indi lines 12 (2px smaller); in/out switch 4px smaller; a thin gold vertical line between the course and the comp side, the same as the profile's bio / socials divider. Then: left = "ROUND n  date" on one line (ROUND 10, date 12) with the course under it; the line sits 35% in from the box's right side; right of it the switch at the top, then Team / Indi (cream, left against the line) with the format (gold, right against the box edge), centered between the switch and the bottom; no COMP word; 16pt top/bottom padding. Format sliders (opened by tapping a Team Competition round): Format / Match type / Scoring sliders smaller (12pt text) and shorter (30pt); "Nassau" with an ⓘ that explains it in a pop-up (no long label); smaller − / + on Points per match. Then: the in/out switch is removed from the round boxes; the Format slider starts with **None** (left of Singles) = round out of the competition (other rows hide); a **Save** under Nassau saves only that round (built from the latest saved settings, so other unsaved Settings changes are untouched; "None" asks "Take this round out?" first); the ⓘ's "i" is centered. Then: ROUND n + date tucked further into the top-left corner, course a little lower; a course name that needs more than 2 lines shows the automatic short name (`courseShortName`) instead. Then: "Round n" + date line up with the course's left edge; "Round n" in Spectral semibold 12 gold (was Barlow caps), same size as the date. Then: the Team competition type picker (None / 2 Teams / Pairs / 3-Ball / 4-Ball) is the same compact slider as the round formats (Individual keeps its chips); still saved with the top-right Save.

**Done =** Team Competition, Individual Competition and Scorecards show the compact rectangles as above; switch and tap-to-open sliders work and save; ☰ Golf Schedule unchanged; `tsc` + `npm test` pass in `mobile/`.

## Feature: Team slots ready to go — Home Teams + the Selection Room (owner request 2026-12-01) — APPROVED + BUILT 2026-12-01, uncommitted, not phone-checked; server part NOT deployed (tests: `lib/platform/teamSlots.test.ts`)

**Side:** App (`TripHome.tsx` Roster, `TripSelectionRoom.tsx`) + Server (`app/api/golf-trips/[tripId]/match-selection/route.ts`, shared libs `lib/platform/tripHome.ts`, `matchDraft.ts`, `tripHomeDrafts.ts`, `matchSelectionSetup.ts`)

**What it does:** the teams and matches show at their full size as soon as the trip has a Team Competition, before anyone is on a team.
- **Size comes from Player amount** (Trip Settings → General), not who has joined yet. 2 Teams + 12 players = 6 slots per team.
- **Home → Teams:** both teams always show under their names (e.g. Maroon / White), each with all its slots. Players on the team fill slots from the top (same order as now); the rest are grey **Open** placeholders. A trip with no Team Competition keeps the plain Players list.
- **Selection Room board:** the number of matches follows the round's format and Player amount: **Singles** (1 v 1) → 12 players = **6 matches**; pair formats (**Fourball, Alternate Shot, Chapman, Scramble, Shamble**: 2 v 2) → **3 matches**, each side showing 2 boxes together. Every box starts as an empty placeholder.
- **Before the teams are set,** the room still opens and shows the full empty board with your team names, plus the message "Set the teams first (Settings → Teams)". Start now / Randomize stay greyed out until both teams are full. (Today the room shows an error and no board.)
- **Players pull-up:** shows that team's players once they're on it; empty with "No one on this team yet" before then.

**Stays the same:** how a selection runs (turns, ranks, submit, confirm), who can do what, the Team Draft, saved data.

**Data:** none, no SQL. **The Selection Room part needs the server change deployed** (Expo dev talks to the live site), so: build → test locally → you push/promote → check on phone.

**Claude's calls (change any):** a round's own saved player count (Team Competition format sliders) is replaced by Player amount when Player amount is set, so the match count always follows the trip; an odd leftover (can't happen with 2 Teams' even rule) sits out.

**Done =** 12-player 2 Teams trip: Home shows 6 + 6 slots; Singles round board = 6 matches, Fourball round = 3 matches of 2 v 2; room opens with no teams set and shows the empty board + message; with teams set everything works as before; `tsc` + `npm test` pass (root and `mobile/`).

## Feature: Competition On / Off slider + Restore to default in Trip Settings (owner request 2026-12-01) — APPROVED + BUILT 2026-12-01, uncommitted, not phone-checked; server rule needs a website deploy before Off can save (`lib/platform/competitionToggle.ts`)

**Side:** App (`mobile/src/components/trips/TripSettings.tsx`, Competition tab) + Server rule (`lib/platform/savedTripSetup.ts`: one new allowed setting)

**What it does:** the top of Trip Settings → Competition gets a compact slider (same as the format sliders) with **Off / On**.
- **On:** everything shows as now: Overview (Individual Comp + Team Comp boxes) and Specific (Teams, Match Selection, Skins, Predict, Games), plus a **Restore to default** button at the bottom.
- **Off:** none of those show — just the slider.

**Off keeps everything, but it's no longer part of the trip (owner 2026-12-01):**
- Sliding to Off copies the current competition switches into a new saved setting, `competitionParked`: Team / Individual type (`localCompetitionType`), Skins on (`skinsOn`), Games per round (`gameRounds`) and Predict (`predictSettings`). Then those are switched off for the trip (types None, Skins off, no Games, Predict off), so the whole app treats the trip as having no competition (Golf Schedule format lines, Comp Info, Scorecards, Predict).
- Everything else stays saved untouched (round formats, teams, team names, match selection, skins rounds, game settings).
- Sliding back to On puts the parked switches back exactly as they were and clears `competitionParked`.
- Asks first when turning Off: "Turn off competition? Your settings are kept and come back if you turn it on again." Saved with the top-right Save, like the other settings.
- With nothing parked and no competition set, On just shows the settings to fill in.

**Restore to default (bottom of the Competition tab, when On):** asks "Restore competition to default settings?" then sets the competition settings to the new defaults (one shared `DEFAULT_COMPETITION` in `lib/platform/`), saved with the top-right Save. **Proposed defaults (owner to confirm):**
- Team Comp: **2 Teams** · Individual Comp: **None**
- Every round in the competition, each round's format back to the standard **Singles · Match Play · Gross · 1 pt · no Nassau** (clears saved round formats and in/out choices)
- Skins **off** · Predict **off** · Games **none**
- **Not touched:** teams, team names, captains, draft settings and match selection results (so a finished draft isn't wiped).

**Data:** one new allowed setting `competitionParked` (an object holding the parked switches; checked like the fields it holds). No SQL.

**Done =** Off hides everything and the trip shows no competition anywhere after Save; On brings back exactly what was set before; Restore to default sets the defaults above; the server accepts `competitionParked` and refuses a bad one; tests for park / unpark / defaults; `tsc` + `npm test` pass.


## Feature: "Golf Schedule and Competition" — one organizer page; ☰ Golf Schedule becomes view-only (owner request 2026-12-01) — APPROVED + BUILT 2026-12-02, uncommitted, not phone-checked (full spec in `docs/superpowers/specs/2026-12-01-golf-schedule-and-competition-design.md`)

**Side:** App (`mobile/src/components/trips/TripSettings.tsx`, `TripSetupEditors.tsx`, `TripGolfSchedule.tsx`, `TripGolf.tsx`). No server change, no SQL.

**1. Trip Settings → Competition → Overview**
- The two boxes go away. Overview becomes two normal Settings lines (owner 2026-12-01): **Golf Schedule and Competition** (where TEAM COMP was), then **Individual Competition** (opens today's Individual Competition page, unchanged).
- Tapping it opens today's Team Competition page: the Team competition slider + one compact round box per round.
- New on that page:
  - **＋ Add Round** (top of the page) → the same round screen ☰ Golf Schedule uses today (date, course, tees, pars, tee times).
  - **Tee times inside each round box**: tap a round box → it opens to show the format sliders (as now) **plus** that round's tee times (change, remove, ＋ Add tee time). Locked rounds stay locked.
- Only the organizer sees this (it's in the organizer's Settings tabs).
- **Competition Off (owner 2026-12-01):** a **Golf Schedule** line shows in the **General** tab instead. Same page, same Add Round + tee times, but no Team slider and no format sliders (plain round boxes).

**2. ☰ Golf Schedule (everyone, organizer included)**
- **View only** for everybody: no ＋ Add Round, tapping a round no longer edits it. It just shows what's in Golf Schedule and Competition.
- **Competition On:** the round boxes look exactly like the Golf Schedule and Competition boxes (compact: ROUND n + date, course, gold line, Team / Indi formats on the right), plus the Tee sheet pill.
- **Competition Off:** the boxes stay as they are now (big course name, Tee sheet pill).

**3. Golf tab (the "Comp" / Board area)**
- Each round's format there now comes from Golf Schedule and Competition (the same `roundFormatLine` the Golf Schedule uses) instead of the old trip-builder format field, so Team rounds read e.g. "Fourball · Match Play", "Singles", or "Not in the competition".

**Done =** the line opens the page; Add Round and tee times work from it and save; ☰ Golf Schedule is view-only for everyone and matches the settings boxes when competition is On; the Golf tab shows the same formats; `tsc` + `npm test` pass.

## Feature: "Allow sitting out" setting in General (owner request 2026-12-01) — APPROVED + BUILT 2026-12-01, uncommitted, not phone-checked; server part NOT deployed

**Side:** App (`GeneralEditor` in `mobile/src/components/trips/TripSetupEditors.tsx`) + Server (`lib/platform/savedTripSetup.ts` accepts the new setting)

**What it does:** Trip Settings → General gets one full-width line, **Allow sitting out**, for the organizer.
- Tapping the line opens it and shows an **Off | On** slider (same look as the other sliders). Off by default. Tap the line again to close it.
- Saved with the Save button like the rest of General. Non-organizers see the line read-only (Off / On).

**Data:** new saved setting `allowSittingOut` (true / false), no SQL. The server must learn the name, so it needs a deploy (push + promote) before saving works from Expo dev.

**What it changes elsewhere:** nothing yet — it's only the switch, saved. What "sitting out" does (e.g. players left out of a round's matches) is a separate spec.

**Done =** the line shows in General, opens to the Off / On slider, saves and comes back the same after reopening Settings; `tsc` + tests pass.

## Feature: "All cards" switch on the round leaderboard (owner request 2026-12-02) — APPROVED + BUILT 2026-12-02, uncommitted, not phone-checked; server part NOT deployed

**Side:** App (`mobile/src/components/round/Leaderboard.tsx`; used by `mobile/src/app/rounds/[id].tsx`) + Server (shared course loader `lib/platform/personalRound.ts`, for yards). No SQL.

**What it does:** on the Play round screen, a small **All cards** switch sits on the right of the board's top line ("Hole 8 · thru 7 · Skins").
- **Off** (default): same as today. Tap a name to open that player's scorecard.
- **On:** every player's scorecard (or every team's, on the Team board) is open under their row. Tap a name to close just that card.
- **Remembered on the phone** for every round until you turn it off (saved on the device, like "My stats").
- Only on the Play round screen. The Golf Trip leaderboard is a different screen and doesn't change.

**Yards row (owner 2026-12-02):** every scorecard on that board gets a **Yards** row under **Par**: each hole's yardage, and the nine's total in the Tot column.
- Yards come from the tee that player plays (tees per player); no tee of their own = the host's tee. Team cards use the host's tee.
- Where it comes from: the course library already stores each tee's yardage per hole. The course loader (`scoringCourse` in `lib/platform/personalRound.ts`, used by `/api/rounds/course/[ref]`) adds them to each tee as `holeYards` (18 numbers, empty where unknown).
- No row when there's no yardage: courses with no scorecard on file (pars set while playing), tees without hole yardages, and rounds started before this change.
- **Server part needs a deploy** (push + promote) before yards show in the app; until then the row just doesn't appear.

**Done =** the switch shows, On opens every card, it's still On after leaving and reopening a round, Off goes back to tap-to-open; a new round on a library course shows a Yards row with the right tee's numbers and nine totals; no row on a custom course; a test for `holeYards`; `tsc` + `npm test` pass.

## Feature: Wallet: a money tab for games and challenges (owner request 2026-12-05) — APPROVED 2026-12-05, not built
**Side:** App + Server

Full design: `docs/superpowers/specs/2026-12-05-wallet-design.md` (Part A = build now; Part B = the plan for upgrading to real money + escrow).
- **Launch (A):** a running, netted tab between each pair of friends, built from finished Play rounds, challenges and trip games with money on them. Settle up through Venmo / Cash App links, then "I paid" → "Got it". The app never holds money.
- Bet section gets **Pot / Per unit** for Skins (new: $ per skin) and Match Play (new: $ per hole).
- **Challenges:** 1v1 and 2v2 Play rounds with money: All in, Nassau or Per hole. 3v3 / 4v4 come in the next update (needs two-group Play rounds).
- **Ledger** table `wallet_entries` (`supabase/wallet_ledger.sql`, NOT run): frozen lines per game, corrections added and never edited, payments confirmed by the receiver.
- Wallet row in the ☰ menu + a "You're up $X" box on Play home.
- Predict never touches the Wallet.

**Done =** see section 6.11 of the design doc.

## Match Selection boxes (owner 2026-12-05) — APPROVED; BUILT 2026-12-05 (uncommitted); `golf_trip_match_selection_boxes.sql` NOT run
**Side:** App + Server. Design: `docs/superpowers/specs/2026-12-05-match-selection-boxes-design.md`. Plan: `docs/superpowers/plans/2026-12-05-match-selection-boxes.md`.
- Settings → Match Selection = **Create Match Selection** on top, the boxes, then **Not assigned yet**. Each box = one method (Match Selection / Manual / Round Robin), one pick type, its rounds; one selection session for all of them.
- A player can be placed once per round. Response turns alternate straight through the box; the organizer picks who goes first. Manual: organizer places, then Confirm.
- Setting `matchSelectionBoxes` (read through `roundMatchChoice`, old keys still work); server writes `startedMatchBoxes`. Route `/api/golf-trips/<id>/match-selection/box?box=`.
- **Order:** run the SQL → deploy the website/server → then the app build.
