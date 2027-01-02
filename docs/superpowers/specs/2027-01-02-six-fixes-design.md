**Side:** App + Server (+ 2 SQL files the owner runs)

# Six fixes before the Maroon Masters (2027-01-02, DRAFT, waiting on approval)

Owner asked (2027-01-02): GPS per round, fix the tie breaker, where is the old Golf Schedule page, Big Moments +
notifications for shared-ball rounds, Submit for them / Withdraw, co-organizers can do everything organizers can.

Hands off (another session): `mobile/src/components/trips/TripGolf.tsx`, `lib/platform/tripResults/`.

---

## 1. GPS Scoring per round

**Today:** one switch for the whole trip (`gpsScoring`). The Scoring Type drop-down in Trip Control writes
`requireGpsScoring`, which nothing reads, so picking "GPS Scoring" there does nothing. (My bug.)

**Build:**
- New setting `gpsOnRounds: { "<day>-<slot>": true }`. A round has GPS only when it is in that list.
- The Scoring Type drop-down on each round writes it. "GPS Scoring" = GPS on, no attesting. "GPS Scoring w/
  Attesting" = GPS on + attesting. The other three turn GPS off for that round only.
- The GPS options only show for a round on a course with a finished 3D model and everyone playing their own ball
  (3D shots can't work with one shared ball). Otherwise they're left out of the drop-down.
- The trip-wide `gpsScoring` stays as "some round has GPS" (pin setters and Balata Live read it). It is set for you.
- Old trips: if `gpsScoring` is on and `gpsOnRounds` was never saved, every 3D round counts as on (nothing changes).
- `requireGpsScoring` is dropped. The per-round "Require GPS" switch on the GPS page stays.

## 2. Tie breaker

**Today:** the setting saves, but nothing uses it. A tied trip always says "Tied", and Predict pays the "Tie" bettors.

**Build (owner answers 2027-01-02):** two choices only, Retain or Manual. Playoff and Scorecard are gone.
- **Retain:** after picking Retain, the organizer picks which team retains (a second row under it, listing the teams).
  It is saved by the team's place, not its name, so renaming Maroon to Green keeps Green as the one retaining.
  If the trip ends tied, that team wins. Trip final, Trip Archive card and Home show "Retained by <team>".
- **Manual:** when the organizer presses End Trip Comp and the teams are tied, a pop-up says "The teams are tied.
  Which team won?" and they pick. They settle the tie any way they like (playoff, cards, coin flip). The pop-up also
  has "It's a tie, nobody won" (owner 2027-01-02): then the trip shows Tied and nobody gets the cup.
- Old trips that saved Playoff, Scorecard or Tied read as Manual.
- **Predict (owner 2027-01-02):** no change. "Tie" in Predict means the scores ended tied, and it pays then, in all
  three cases: nobody won, a team retains (a retain win IS the tie), or the organizer picks a winner. The tie breaker
  only decides who gets the cup.

## 3. The old Golf Schedule page

It's old code in `TripSetupEditors.tsx` (`GolfSchedule`) that nothing opens anymore, so it never shows. Nothing to fix.
I'll delete the dead code only if you say so.

## 4. Big Moments + notifications for shared-ball rounds (Alternate Shot, Scramble, Chapman)

**Today:** a birdie, eagle or ace in a shared-ball round sends no notification, and the feed shows it twice (one per
partner). Two other pushes are also missing on shared-ball rounds: "a player you follow made a big play" and "your
friend finished a round".

**Build:**
- The moment is credited to the pair: one notification, one feed line, "Cade & Sam birdie the 7th".
- Send the three missing pushes for shared-ball scores.
- The "X posted a score" line shows once per pair, not once per partner.
- Confirming: see question D.

## 5. Player who never submits: Withdraw / Submit for them

**Withdraw:** already built (WD; their match is either forfeited or doesn't count). I'll add it to the who-is-where
pop-up in Trip Control so it's one tap away.

**Submit for them (new):** in the who-is-where pop-up, tap a LIVE player → "Submit card for <name>".
- Only when every hole has a score (missing holes: fix them first with the organizer score edit, or Withdraw).
- "Are you sure?" first. The player gets a push "Your card was submitted by the organizer". Logged like other
  organizer edits.
- In an attesting round it counts as attested by the organizer.

## 6. Co-organizers can do everything the organizer can

Giving and taking away the role already works (Trip Settings → Players → a player → Co-organizer). Most things
already let co-organizers through. The gaps:

- Change trip name / destination / flight plan (the database refuses them)
- Who can watch on Balata Live
- Reset a Match Selection box
- Edition name ("2027")
- Edit results of an imported trip
- See invitees' emails when managing invites
- Running an imported trip's lobby, claim codes, spot invites and score appeals (today only the person who imported it)
- Match-selection and open-spots reminders go to co-organizers too

**Stays organizer-only:** delete the trip, hand the trip off, add/remove co-organizers, the Penalty Area page.
No one can withdraw or remove the organizer.

**SQL:** one new file `supabase/golf_trip_co_organizer_powers_2.sql` the owner runs once. It must run LAST, because
re-running any older file puts the organizer-only check back.

---

## Questions for the owner

A. Answered: the organizer picks who retains; it follows the team through a rename.
B. Answered: only Retain or Manual.
E. Answered: Manual. At End Trip Comp, if players are tied for first, the organizer picks the winner. On the
   leaderboard the winner is first with "1" and a small * at the top right of their name; the others on that score
   are "2", or "T2" when more than one; everyone below keeps normal golf places (e.g. two at T2, next is 4).
   The pop-up also has "It's a tie, nobody won" (co-champions, as today) (owner 2027-01-02).
   The leaderboard is drawn in lib/platform/tripResults/ and TripGolf.tsx (the other session's files), so this
   part waits until that session is done with them.
C. Answered: Predict keeps "Tie" = the scores tied. No refunds, no Predict change.
D. Answered: in rounds without attesting, the moment sends as soon as the score goes in (own-ball rounds too).

## Order (freeze is end of 2027-01-03)

1. GPS per round (small, my bug). 2. Co-organizers. 3. Submit for them + Withdraw in the pop-up.
4. Shared-ball moments. 5. Tie breaker (biggest; touches trip final + Predict).

## Done looks like

Each part tested (unit tests + type check), the two SQL files ready with plain instructions, nothing in TripGolf.tsx
or lib/platform/tripResults/ changed, committed when you say so.

---

## As built (2027-01-02)

1. **GPS per round:** `gpsOnRounds` (lib/platform/tripGpsRounds.ts `gpsRoundOn`, `gpsRoundValues`). Trip Control →
   a round → Tee Times → Scoring Type writes it; GPS choices only show on a round GPS can cover. The GPS Settings page's
   "Require GPS" lists only rounds that have GPS. `requireGpsScoring` is no longer written.
2. **Co-organizers:** supabase/golf_trip_co_organizer_powers.sql now also covers set_trip_edition_name,
   update_imported_trip_results and an imported trip's lobby / claim code / player links. Server: invite emails
   (golfTripMembers.ts), imported results, edition name, match-selection + open-spots reminders. Score appeals on an
   imported trip still go to the importer.
3. **Submit for them + Withdraw:** supabase/golf_trip_organizer_submit.sql, POST
   /api/golf-trips/<id>/scoring/organizer-submit, push `cardSubmittedForYou`. Trip Control → the people icon → "Submit a
   Card" (LIVE players) / "Withdraw a Player". Not for an ended round (reopen first). A shared-ball partner is submitted
   one player at a time.
4. **Shared-ball + non-attesting moments:** lib/highlights/detect/scoreMoments.ts (`ballSides`, attestationRequired
   false = own score counts), scorekeeping route sends Big Moments, followers' alerts and friends' "finished" for ball
   rounds; feed: supabase/golf_trip_momentum_all_rounds.sql + lib/platform/momentumMerge.ts (one line per pair).
5. **Tie breaker:** `teamTieBreaker` retain / manual (+ `teamRetains` by place), `teamTieWinner`, `indiTieWinner`
   (lib/platform/tripFinal.ts `teamTieResult`, `tieQuestions`). End Trip Comp asks when it's level (competition route
   409 code "tied" / "tied-individual"); Reopen clears the answers. Trip Archive card words say "retained by" / "won the
   tie"; a retained cup counts as a tie in the series record. Predict unchanged (Tie = the scores tied).
   **Not built (other session's files):** the leaderboard's "1*" / "T2" for the picked individual winner
   (lib/platform/tripResults/, TripGolf.tsx), and "Retained by" on the Golf tab's share sticker.

**SQL for the owner to run, in this order (Supabase → SQL Editor):**
1. supabase/golf_trip_organizer_submit.sql
2. supabase/golf_trip_momentum_all_rounds.sql
3. supabase/golf_trip_co_organizer_powers.sql (LAST, and again after any other SQL file)
