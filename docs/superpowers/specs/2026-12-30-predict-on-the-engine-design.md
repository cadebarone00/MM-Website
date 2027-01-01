# Predict on the results engine

**Side:** Server (shared `lib/` code) + a small App change at the end (the win-chance graph). One SQL file in step 4.
**Status:** APPROVED by the owner 2026-12-30: the recommended answer on all four decisions in section 8, and the safer order in section 9. Nothing is built yet.
**Lane:** 2, item 3 in `docs/architecture/truths-work-split-2026-12-30.md`. Findings O1 to O13 and R7 in `docs/architecture/truths-audit-2026-12-30.md` section 3.
**Builds on:** `docs/superpowers/specs/2026-12-30-results-truth-design.md` (Part A is built: the engine's hole-by-hole results, player points, ranking and the roster of who played each round) and `2026-12-30-round-state-truth-design.md` (one answer for "is it finished").

## 1. Why

The owner's rule: scores produce the truths (results, stats, odds); odds are built **from** results and stats. Today Predict is its own island. It never asks the results engine or a stats module. It has its own match rules, points, handicap strokes, individual standings and stat counting, and **every bet is graded by Predict's own tally**. So a bet can pay differently from what the Golf tab shows. From the audit (reasoned from the code, each to be proven with a test before it is fixed):

- A stroke-play match round has no matches at all in Predict (O1).
- A Press match is graded by holes won, not by its press points (O2).
- A round with a sit-out, a withdrawn player, or one the organizer ended early never settles (O3). (The model invents any hole that is missing, so it cannot simply be told "done": proven by running it on 2026-12-30.)
- On a net trip the Individual Winner bet ranks net; the Golf tab's champion is by gross (O4).
- Handicap strokes use today's handicap, not the one frozen for the round (O5).
- Shared-ball matches are treated as best ball; the start hole is ignored; Nassau closes out early (O6).
- A tied trip pays "Tie" even when the tie-break names a winner (O7).
- Predict counts birdies, greens, fairways and putts itself (O8).
- Four places work out a win chance on their own, outside Predict's saved odds: the match page's graph, My Trips cards, the matchup screen, a website hook (O10 to O13).

## 2. Two different jobs

Predict does two things, and they need different treatment:

1. **Pricing** (odds while golf is still to be played). This is a forecast: the model plays out the holes that are left, many times. It needs the rules, but it is an estimate by nature.
2. **Deciding** (what a bet pays once its golf is finished). This is not a forecast. It is a fact, and the fact already exists in the truths.

Today both jobs go through the same simulation, which is why a wrong rule in the forecast becomes a wrong payout. The heart of this design: **deciding stops going through the simulation.** A finished bet reads its answer from the results engine and the stats truth.

## 3. Goals, non-goals, anti-goals

**Goals**
- A finished bet pays exactly what the Golf tab and the stats show, in every format.
- Bets settle when a round has a sit-out, a withdrawal or an early end.
- The forecast follows the same rules as the engine, so the odds move the way the real standing moves.
- Every win chance shown anywhere is Predict's saved number; nothing works one out on its own.
- The win-chance graph works in every format (owner 2026-12-30).

**Non-goals**
- Changing the model's golf forecasting (how it guesses a player's next hole).
- New bets, new screens, the Predict look.
- Predict for Tourneys or Leagues.
- Real money.

**Anti-goals**
- A bet paid from a simulated hole. Ever.
- A bet that pays one way while the Golf tab shows the other.
- More server time per refresh than today (owner's Vercel limit: the server runs 1,000 simulations per refresh for that reason).
- Open bets being re-graded differently after the switch-over without the owner knowing (section 7).

## 4. Constraints

- Coins only move on the server (`predictBookServer.ts` `upToDate`), from the saved odds snapshot. That stays.
- Round and day bets pay when the round's or day's cards are in; whole-trip bets pay when the organizer ends the competition (owner 2026-12-30). End Competition is not built yet (round-state spec Part 4); until it is, whole-trip bets pay when every competition round is finished. (Today they wait for every round, practice rounds included; that changes.)
- Pool keys and saved picks name players by their display name today (`roundScore:0:Cam:72.5`), and the engine uses profile ids. The keys do not change, so no open bet is orphaned: the settler and the forecast translate between the two through the trip's member list, and a match is found by its players, not by its position in a list.
- Predict off for a trip = no win chances anywhere (owner 2026-12-14).
- Stats come from Lane 3's stats truth (`lib/platform/stats/`, `statsFor`), on the trip's submitted cards. The owner's stat rules stand: "birdies" = birdie or better; the ticked box decides a green.
- Scaling: heavy math once per change, not per viewer.

## 5. Approaches

**A. Run every simulation through the whole engine.** Each of the 1,000 runs fills in the missing holes and calls `tripResults`.
- For: one rule set by construction.
- Against: the engine builds full scorecards and results for the whole trip each time; 1,000 times per refresh is far beyond the server budget.

**B. The truths decide; the model only prices (picked, as step 2).** A new "settler" reads each finished market's answer from the engine and the stats truth. The simulation is no longer trusted for anything that has happened.
- For: fixes the real harm (wrong payouts, bets that never settle) without touching the forecast; small and testable: on an ordinary trip the settler and today's grading must agree bet for bet.
- Against: until step 3, odds before a round ends can still drift from the engine's rules.

**C. The forecast uses the engine's rule functions (picked, as step 3).** Inside each run, a match is walked with the engine's `walkHoles` and paid with its points rule, standings use its ranking, strokes come from the engine's inputs. Predict's own copies are deleted.
- For: the forecast follows the engine's rules at the cost of a function call, not a whole engine run.
- Against: it touches the model's inner loop, so it must be proven not to move odds on formats that were already right.

**Picked: B then C** (builder's call), with the roster first and the win chances last.

## 6. What gets built, in four steps

### Step 1: Predict knows who played (server only)

The engine's roster (who is playing, sitting out or withdrawn in each round) is passed to the model. A player not playing a round is taken out of that round's pricing: out of its matches, low and high round, standings and stat lists. Their own lines for that round (their score, their birdies) are marked **off**. This removes the "invented golfer" problem at its source, and is what lets a round with a sit-out be decided.

### Step 2: the settler (server only)

`lib/platform/predictSettle/`: for a market whose golf is finished, the outcome comes from the truths, never from a simulation. Each bet family has one small function and its own tests:

| Bets | Decided by |
|---|---|
| Team Winner, Team Spread, their Day and Round versions | The engine's team score (points by round, or team strokes) |
| Matches, Largest Match Margin, match "ends by" lines | The engine's match results (lead, result, how it was decided) |
| Highest / Lowest Point Earner, Player Points | The engine's points per player |
| Individual Winner, Winning Margin, Top 3, Last Place, Lowest / Highest Total | The engine's individual board (section 8, decision 1) |
| Head To Head, Low / High Round, Player Score, Front 9, Back 9, round and trip score lines | Each player's submitted card for the round (the stats truth's card) |
| Birdies, Doubles, Greens, Fairways, Putts, 3-Putts, Everyone's Birdies / Doubles | The stats truth (`statsFor`) on the submitted cards |
| Hole Bets, Hole In One | The submitted scorecard, as today |

Rules the settler follows:
- **Finished** is `lib/platform/roundState`'s answer; whole-trip bets wait for the competition to be final.
- **A player who did not play the round** (sat out, withdrawn, no show): bets on that player for that round are refunded. Bets about the field (Low Round, Most Birdies) are decided among the players who played.
- **Whole-trip and Day numbers follow the same idea** (section 8, decision 3): the trip's rounds for these bets are the rounds the engine's individual board counts. A player who missed one of them, or withdrew, is "not in contention" on the engine's board: bets on that player's own whole-trip numbers (their trip score, their trip birdies, a Head To Head they are in) are refunded, and bets about the field (Individual Winner, Lowest Total, Top 3, Last Place, Most Birdies) are decided among the players still in contention. Points bets (Player Points, Point Earner) are simply the points the engine gave: a missed match earned none.
- **Trips with no Individual competition** still get the individual-score bets, as today. Their board is the engine's own board function run as gross stroke play over the own-ball competition rounds, so there is still exactly one ranking rule. On a Stableford trip, Individual Winner, Top 3 and Last Place follow the Stableford board; bets in strokes (Lowest Total, score lines) use strokes from the cards; Winning Margin is not offered (open ones refund). A Day version uses the same board function over that day's rounds.
- **Match side-bets** (Margin, Ends By, Largest Match Margin) only make sense where a match can be closed out: plain match play. They are not offered on Nassau, stroke-play or Press matches; any open ones refund. "Ends by hole 16" means the 16th hole played. Front 9 and Back 9 are the card's holes 1 to 9 and 10 to 18 wherever the round started. A match's team-score lines are the sum of each side's counted scores from the engine's hole list when all 18 counted, else they refund. A forfeit pays the winner bet to the side the engine awards and refunds its Margin and Ends By bets.
- **A round ended early:** match bets follow the engine (the match counts where it stands, as the Golf tab shows). Bets on an 18-hole number (a player's score, birdies, Front 9 if not completed) are refunded, because the 18 holes were not played.
- **A forfeit or nullified match:** a nullified match refunds its bets; a forfeit pays the side the engine awards it to.
- **A tie** splits or refunds exactly as each bet does today.
- If the settler cannot read something it needs (the engine's answer is not whole, a card is missing), the bet stays open. It never guesses.

**Switch-over safety.** Before the settler pays anything:
- A new fixture trip, built through the same path production uses and with stats entered, is graded by both the old code and the settler, market by market. On its ordinary rounds they must agree; on its deliberate odd cases (a sit-out, a withdrawal, a forfeit, an ended-early round, a stroke-play match round, a Press round, a net scramble, a back-nine start) each difference must be one of the audit's findings. (`tripEndToEnd.test.ts` alone is not enough: it has no stats, no odd cases and only checks team and match winners. Imported past trips have never had bets, so replaying them proves nothing here.)
- For trips with open bets in production, a read-only script lists every open bet whose grading would change, for the owner to see first. It only runs with the owner's OK to read production, as the stats replay did.

### Step 3: the forecast uses the engine's rules (server only)

Inside `priceTrip`: matches are walked with `walkHoles` in the order played, with the engine's side-score rule (best ball needs every partner; shared ball is one ball with side strokes), Nassau without an early close-out, stroke-play matches priced as matches, Press by press points, points from the engine's points rule, standings from `rankIndividual`, and handicap strokes taken from the same inputs the engine uses (frozen at the round's date). Predict's own `matchState`, close-out test, stroke allocation and standings code are deleted. Predict's setup is built from the engine's input (`resultsInputFromTrip`), not from the screen preview, which closes R7 and the "made-up earlier round totals" in O9.

A test pins the odds: on trips whose formats were already right (gross singles and fourball from hole 1), every market's chances are unchanged to within simulation noise before and after.

### Step 4: one win chance everywhere (server + app, one SQL file)

- Each time the odds are worked out, the server saves each live match's chances (side a, tie, side b) with how many holes the match has played. One small table. No extra simulations: it keeps what the run already produces.
- **The win-chance graph** on the match page draws those points and joins them. It works in every match format because it is Predict's own number for that match. `matchCenter.ts` `winCurve` and its simulation are deleted (O11).
- **Honest limits:** the odds are worked out at most about once a minute per trip, and scorers often enter two or three holes at once, so the graph has a point per refresh, not always one per hole. Matches played before this ships have no saved history. A competition with no Predict matches (Pairs) has no graph.
- My Trips cards and the matchup screen read Predict's saved odds only; `tripCardOdds.ts`'s own match calculation and the on-phone matchup calculation are deleted (O10, O12). The website hook that runs the model in the browser is removed if nothing uses it (O13).
- With Predict off for a trip, none of these show a chance (the existing rule).
- The match page part needs the next app build; the server parts do not.

## 7. What players will see change

| Today | After |
|---|---|
| A round with a sit-out, a withdrawal or an early end never settles | It settles; bets on a player who did not play are refunded |
| A stroke-play match round has no match bets | It has them, and they pay by the engine's result |
| A Press match bet pays by holes won | Pays by press points, like the Golf tab |
| A net scramble or alt shot match can be graded as best ball | Graded as the engine grades it |
| Odds on a back-nine start show "not started" until hole 1 | Follow the match from its first hole played |
| Handicap changes mid-trip can flip a net bet | The handicap frozen for the round is used |
| The win-chance graph can disagree with the match's real standing outside best-ball match play | It is Predict's number for that match, in every format; hidden when Predict is off |
| My Trips cards can show a chance Predict never made | Predict's number or none |
| A match bet pays the moment the match is clinched | It pays when the round's cards are in (section 8, decision 4) |
| Whole-trip bets wait for every round, practice rounds too | They wait for the competition's rounds (and for End Competition once that button exists) |
| Margin and Ends By bets are offered on every match | Only on plain match play; not on Nassau, stroke-play or Press matches |
| A player who missed a round is still priced for the whole trip | Bets on that player's whole-trip numbers are refunded; field bets are decided among players who played every round |

**Open bets at the switch-over.** Some bets placed before the change could be graded differently afterwards (they are the wrong-payout cases this fixes). The switch-over test lists them for the live trips. Builder's call unless the owner says otherwise: the new, correct grading applies to every open bet; nothing already paid is taken back.

## 8. Four decisions for the owner

1. **Who wins the Individual Winner bet on a net trip?** Today Predict's main Individual Winner bet ranks by net on a net trip (with a "gross" version beside it), while the Golf tab's individual champion is by gross.
   - *Recommended: the main bet pays whoever the Golf tab's individual board crowns.* The other-way version stays as its own clearly labelled bet ("Net" or "Gross").
   - *Other choice:* keep net as the main bet on net trips, and change the Golf tab's board to rank net there too. That is a results decision, not a Predict one, and would change the trophy.
2. **A tied trip with a "retain" tie-break.** The Team Winner bet has a "Tie" pick.
   - *Recommended: "Tie" pays.* The score was tied; who keeps the trophy is a separate matter. This is today's behaviour.
   - *Other choice:* the retaining team's backers are paid.
3. **A number that was not fully played.** A round the organizer ended early; a player who sat out a round, withdrew or was a no show.
   - *Recommended: refund any bet on a number that was not fully played.* That covers a player's score or birdies in a round cut short or not played, and that player's whole-trip numbers if they missed a round. Bets about the field (Low Round, Individual Winner, Most Birdies) are decided among the players who played all of it. Match bets follow the engine's result, as the Golf tab shows it.
   - *Other choice:* grade on whatever was played. An "over 78.5" bet would then lose on a 9-hole 41, and a player who skipped a round would "win" Lowest Total.
4. **When do bets pay during a round?** You said Predict's sign-off is the players submitting their cards. Today three kinds of bet pay earlier than that: a Hole Bet pays when the hole's score is typed in, Hole In One at the first typed 1, and a match bet the moment the match is clinched.
   - *Recommended: a bet on one hole pays when that hole turns green* (saved, and the other phone has the same number: the scoring tab's new hole status), *and everything else pays when the round's cards are in.* Hole Bets stay quick but can't be paid from a typo; a match bet waits for the cards.
   - *Other choice A:* everything waits for the cards. Simplest and safest, but Hole Bets pay hours later.
   - *Other choice B:* keep today's timing. Fastest, but a bet can be paid from a number that is later corrected.

## 9. Build order and done

Each step is its own plan, reviewed by a fresh reviewer, with the tests named above.

**Order (owner 2026-12-30, "safer order"):** steps 1 and 2 first: they fix wrong payouts and stuck bets without changing how live odds move on ordinary rounds. **Step 3 waits until after the Maroon Masters** (Jan 6, 2027), so live odds behave exactly as they do now through the trip. Step 4 goes with the next app build. Nothing about how phones get odds, when the server is asked, the charts, Biggest Movers, bet placing, wallets or pushes changes in any step.

**Done when**
- The switch-over test shows no difference on ordinary rounds, and every listed difference is an audit finding the owner has seen.
- A test trip with a sit-out, a withdrawal, a forfeit, an ended-early round, a stroke-play match round, a Press round, a net scramble and a back-nine start settles every bet, and each payout equals the Golf tab's result or the stats truth's count.
- No bet in any test is decided from a simulated hole (a test fails if a decided market's inputs contain one).
- A refresh takes no more server time than today (measured before and after on the reference trip).
- A search of `lib/` and `mobile/src/` finds no code working out a win chance outside Predict's server run.
