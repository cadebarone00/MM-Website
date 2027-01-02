# A withdrawal takes one player out of the math

**Status:** APPROVED 2027-01-02. BUILT, uncommitted, not phone-checked. See "As built" at the end.
**Side:** App + Server.

## Why

The owner's rule (2027-01-02): a withdrawal only takes that player out of the calculation from that moment on. Everything before it stays (matches, points, strokes, their played scores). The organizer then runs the rest of the trip with the odd number of players. Nothing about a withdrawal may leave a competition that can't finish, or a finish that isn't fair.

The full-trip rehearsal (2027-01-01, `out/full-trip-rehearsal-practice-2027-01-02-00-11.md`) showed the boards already do this: after a mid-round withdrawal in Round 4, team points, match results and the individual board stayed right through Round 8. Predict did not: no trip-long pick (Team Winner) ever paid, because Predict waits for every player's holes in every round, and a withdrawn player never plays again.

## The rules

### Match play (unchanged)

The match the player is in when they withdraw: the organizer picks **Forfeit** (the other side wins it) or **Nullify** (it doesn't count), as today. Withdrawing between rounds touches no match.

### Counting Scores (each team counts its best N scores in a round)

- **Between rounds:** nothing is voided. "Count one less?" is offered for the rounds still to play, as today.
- **During a round, the team still has enough players to count:** nothing is asked; the round goes on without them.
- **During a round, the team is now short** (fewer players than the round counts): the organizer must pick one, no way to skip it:
  1. **Count one less for both teams this round** (first choice). The round goes on.
  2. **Restart the round.**
  3. **Don't count this round.**

  Then "Count one less?" for the rounds still to play, as today.
- There is no "keep as is": a short team can't post the scores the round counts, so the result can't be fair (owner 2027-01-02).

### Team won on total strokes

Both teams always count one fewer player when the teams become uneven. There is one fair answer, so nothing is asked. That is how it works today.

### Individual stroke play

The player drops to the bottom of the board as WD with their scores kept. Nobody else is affected. As today.

### The Withdraw warning

It also says the teams are now uneven: "Teams are now 6 v 5. In the rounds still to play, one player sits out or there is one fewer match. Check Match Selection for those rounds." (The builder checks how later rounds really handle an odd number first, so the words are true.)

### Predict

- A withdrawn player is out of every round from the one they withdrew in. Predict no longer waits for their holes.
- A round the organizer has ended counts as done for Predict even if some cards have holes missing. Picks on a player with holes missing in that round (the withdrawn player, or their partner in a shared-ball format whose card stopped with theirs) are **voided**: the coins go back. Everything else pays.
- Picks on the withdrawn player for the rest of the trip (their Individual Winner, their later rounds) are voided.
- So Team Winner and every other trip-long pick pays at End Trip Comp.
- Also in this plan (already built 2027-01-01, needs the rehearsal to prove it): when the server can't read which rounds are ended, Predict keeps its saved odds instead of paying from the holes alone. That was the likely cause of one pick paying before End Round 7 in the rehearsal.

## Approaches

1. **Predict reads the withdrawals it already has access to (picked).** The server already loads the trip's withdrawals for the boards (`trip.withdrawals`). Predict gets the same list and applies the rules above. One source of truth, no new saved data.
2. **Predict works from the results engine's board instead of its own hole count.** Cleaner long term ("Lane 2 item 3"), but a much bigger change to every Predict bet. Not now.
3. **Leave Predict waiting and let the organizer settle picks by hand.** Rejected: it leaves coins stuck.

## What the builder has to find out first

- How a Counting Scores round in progress can take "count one less" and "don't count" today: the competition lock (Round Moments Step 5d) refuses format changes on a started round. These two changes must be allowed there, and only as part of a withdrawal.
- How Predict voids a pick today (if it can), so "voided" returns the coins the same way everywhere.
- How later rounds handle an odd number of players (sit-outs, one fewer match), for the warning's words.

## Done looks like

Tests for: Predict pays Team Winner at End Trip Comp on a trip with a mid-round withdrawal; picks on the withdrawn player void; a shared-ball partner's round picks void; everyone else's pay. Counting Scores: a short team must pick one of the three choices; a team that isn't short is not asked. Total strokes: both teams count one fewer. The full-trip practice rehearsal reaches the end with no failures about Predict.

## As built (2027-01-02)

- **Predict** (`lib/platform/predictBets.ts`): `outOfRounds` says who is out of each round (withdrawn in it or earlier, or a blank card in a round the organizer ended). `roundsDone` no longer waits for them. In the simulation they carry no golf (so every "who wins" count leaves them out), they are left out of strokes and Counting Scores team totals, and a forfeited match (`TripMatch.fixed`) goes to the other side. Picks on them show 0% while the bet is open and 50% once it is decided, which gives the coins back (the existing "push"). A trip with no one out prices exactly as before.
- **Forfeit / Nullify into Predict** (`predictFromSaved.ts` `savedTripMatchesByName`): Forfeit fixes that match for the other side, Nullify takes it out; a withdrawn player is in no later pairing. The server and the phone both pass `trip.withdrawals`.
- **Strokes team score** (`tripResults/teamScore.ts`): from the withdrawal round on, both teams count what the smaller team can post, and the withdrawn player's partial round never counts. (Today's code did not do this: "count all" trips would have compared 6 scores with 5.)
- **Counting Scores round being played, team left short** (`mobile/src/lib/tripWithdraw.ts` `shortRoundChoice`): a pop-up that can't be skipped: Count N for both teams, Restart Round N, or Don't count Round N. The server lets that round drop its count only to that number (`competitionLockError` `shortened`, worked out in the setup route from the trip's withdrawals). No Forfeit / Nullify question for a Counting Scores round.
- **Withdraw warning**: when the teams become uneven it adds "Teams are now 6 v 5. In the rounds still to play, one player sits out or there is one fewer match. Check Match Selection for those rounds."
- **Tests:** `predictBets.test.ts` (2), `predictFromSaved.test.ts` (1), `competitionLock.test.ts` (1), `tripResults/teamScore.test.ts` (1).
- **Not yet proven:** the full-trip practice rehearsal rerun (started 2027-01-02).

