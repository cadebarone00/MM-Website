# Review hand-off: Lane 1, Scoring (2026-12-30)

**Side:** App + Server

Written by the scoring tab for the central review tab. This is everything Lane 1 built, the rules it was built to, what to read, what is proven and what is not. Lane 2 (round state, results, Predict) and Lane 3 (stats, handicap, pars) will hand over their own.

---

## 0. Read this first: the checkout is in the middle of a merge

`main` and `origin/main` have diverged (3 local commits, 5 remote), and a merge of `a2d0bcae` is unfinished. Nothing can be built, tested or audited until it is resolved. Files with conflict markers:

| File | Whose | What is colliding |
|---|---|---|
| `mobile/src/lib/useTripScorekeeping.ts` | Lane 1 + shared ball | **The hard one.** Our side: the mode is kept on the phone, ranked none / fallback / kept / server, and asked again until the server answers. Their side: adds `ball` (the sides that share one score) with a simpler "loaded" flag. The right answer keeps BOTH: our ranking, cache and retry, with `ball` carried in the same state and the same cache. Taking either side whole breaks something: theirs loses the dead-zone behaviour, ours loses shared ball. |
| `mobile/src/components/trips/TripScoringSheet.tsx` (line 105) | Lane 1 + shared ball | Ours: a Scorekeeper round has no attesting (`keeping.keeping?.mode !== "scorekeeper"`). Theirs: the shared-ball side check (`ballSide`). Keep both conditions. |
| `mobile/src/lib/tripScoringTransport.ts` (line 30) | Lane 1 + shared ball | Theirs adds "a 403 on a keeper or ball score = locked, keep on the phone, do not resend". Check it against how our keeper branch already handles a refusal before taking it. |
| `project_specs.md` | Everyone | Both sides appended. Keep both blocks. Never read this file whole (about 1.5MB), work on the tail. |
| `lib/profile/roundStats.ts`, `lib/profile/roundTrend.ts` | Lane 3 | Marked unmerged but no markers left; they only need `git add` once Lane 3 confirms. |

After resolving: run the Lane 1 tests in section 6 before anything else.

---

## 1. The owner's rules (fixed, do not re-ask)

1. **One scoring system.** The round sheet (`ScoringSheet`) is THE scorecard for Play, games, trips, Tourneys. Model: Scoreboard by Clippd.
2. **Hole colours.** Green = complete and the other phone has the same number. Red = the two phones disagree. Grey = not finished.
3. **Both rows green to submit.** Your score row and your attest row. A partner who never finishes or never fixes a red hole means you cannot submit. That is the integrity of the app. The only way out is the organizer's tools.
4. **One card, not two.** The score you attest sits right under your own score.
5. **Every hole needs a score.** No max score, no pick-up.
6. **Starting hole** = 1, 10 or Shotgun (any hole 1 to 18).
7. **The public watch page has no clock.** It is driven by scores.
8. **Three scoring modes** (`docs/architecture/scoring-modes.md`):
   - **Scorekeeper:** one person scores for everyone and submits. Rounds go straight into each player's profile. A player who disagrees can Appeal (League and Tourney), edit their own copy (Play), or go through Corrections (trip).
   - **Individual:** everyone scores their own card on their own phone.
   - **Attesting:** Individual, plus you are assigned one other person to score (score only, no stats).
9. **Schedule.** Code changes are allowed through January 3. January 4 is a no-code day. The Maroon Masters starts January 5 2027 in Palm Springs. Late work is UI only, nothing that changes outcomes. Do not propose an earlier freeze.

---

## 2. What to read, in order

1. `docs/architecture/scoring-modes.md` (the three modes and how the mode is decided)
2. `docs/architecture/truths-work-split-2026-12-30.md`, including the **Claims** log at the bottom (every cross-lane touch is logged there)
3. `docs/architecture/truths-audit-2026-12-30.md`
4. `docs/superpowers/specs/2026-12-30-scoring-one-system-design.md` (Parts 1 to 4)
5. `docs/superpowers/specs/2026-12-30-scoring-part-5a-play-never-loses-a-score-design.md`
6. `docs/superpowers/specs/2026-12-30-scoring-part-5b-tourneys-on-the-round-sheet-design.md`
7. `docs/superpowers/specs/2026-12-30-scoring-part-5c-scorekeeper-and-accept-design.md`
8. `docs/superpowers/plans/2026-12-30-scoring-one-system-parts-1-4.md`
9. The tail of `project_specs.md` (search for "2026-12-30")

---

## 3. What was built

| Part | What it does | State |
|---|---|---|
| 1 to 4 | Round sheet shows saved / not saved per hole, green / red / grey, one card with the attest row under your row, Round Summary button on every hole, 1 / 10 / Shotgun start, watch page without a clock | Built, committed |
| 5a | A Play round never loses a score: every change is kept on the phone and resent until the server has it | Built, committed |
| 5b | Tourneys scored on the same round sheet (the old Tourney card is deleted) | Built, committed |
| 5c build 1 | Scorekeeper mode on trips | Built, committed, SQL run |
| 5c build 2 | Scorekeeper mode on Tourneys | Built, committed, SQL run |
| 5c build 3 | Appeal a scorekeeper's round (League + Tourney) | Built, committed, SQL run |
| Server rule | The trip server refuses a submit unless both rows agree | Built, committed, SQL run |

Each build had a fresh reviewer pass afterwards (five or more passes in total) and every finding was fixed.

---

## 4. Where the code lives

**The scorecard (app)**
- `mobile/src/components/round/ScoringSheet.tsx`: the one scorecard (rows, locked people, hole chips)
- `mobile/src/components/round/RoundSummaryPage.tsx`: one card plus a status line per row
- `mobile/src/components/trips/TripPlayerCard.tsx`: the shared `Scorecard` grid
- `mobile/src/components/trips/TripScoringSheet.tsx`: the trip's use of it (attest rows, scorekeeper rows, submit locks)
- `mobile/src/components/tourneys/TournamentScoring.tsx`: the Tourney's use of it
- `mobile/src/app/rounds/[id].tsx`, `rounds/new.tsx`: Play

**Hole status (shared)**
- `lib/platform/holeStatus.ts`: agreed / mismatch / open, and the row status line. The one place colours are decided.

**Saving**
- Trips: `lib/platform/scoringQueue.ts`, `scoringSync.ts`, `mobile/src/lib/useTripScoring.ts`, `tripScoringTransport.ts`
- Play + Tourneys: `lib/platform/scoreOutbox.ts`, `mobile/src/lib/scoreOutboxStorage.ts`, `useScoreOutbox.ts`, with `useRoundScoring.ts` and `useTourneyScoring.ts` on top
- Leagues: still on their own older save path (see gaps)

**Scorekeeper**
- Trips: `lib/platform/tripScorekeeping.ts`, `tripScorekeepingServer.ts`, `app/api/app/golf-trips/[tripId]/scorekeeping/route.ts`, `mobile/src/lib/useTripScorekeeping.ts`, `TripAttesterSettings.tsx`
- Tourneys: `lib/platform/codeTournaments.ts`, `codeTournamentsServer.ts`, `app/api/code-tournaments/[id]/route.ts`, `TournamentSettings.tsx`

**Appeal**
- `lib/platform/roundAppeals.ts`, `app/api/app/rounds/[roundId]/appeal/route.ts`, `mobile/src/components/round/RoundAppeal.tsx`

**Start hole**
- `playOrder`, `validStartHole` in `lib/platform/personalRound.ts`; `mobile/src/lib/startHoleChoice.ts`; `ShotgunHolePicker.tsx`

**Simulators (app, Building blocks)**
- `dev/scorecard`, `dev/play-round`, `dev/tourney-round`, `dev/trip` (Scorekeeper control)

---

## 5. SQL, all four run in production by the owner (2026-12-30 / 31)

| File | What it does |
|---|---|
| `supabase/golf_trip_submit_both_green.sql` | Trip submit is refused unless the attest row matches; a stats-off round needs scores only; putts cannot be as many as strokes |
| `supabase/golf_trip_scorekeeper.sql` | Scorekeeper mode for trip rounds: who the scorekeeper is, saving for the group, submitting for the group, an audit trail |
| `supabase/tournament_scorekeeper.sql` | Scorekeeper mode for Tourney rounds, groups of up to 50 |
| `supabase/scored_round_appeals.sql` | Appeal for League and Tourney rounds a scorekeeper entered; also replaces three imported-trip appeal functions with a no-trip branch |

Worth auditing: `scored_round_appeals.sql` replaces functions that imported trips use. The imported appeal tests still pass with it loaded.

---

## 6. Tests

Run with `npx tsx --test <file>`. Passing when last run, before the merge:

- `lib/platform/tripSubmitBothGreenDatabase.test.ts` (7)
- `lib/platform/tripScorekeeperDatabase.test.ts` (7)
- `lib/platform/tournamentScorekeeperDatabase.test.ts` (3)
- `lib/platform/scoredRoundAppealsDatabase.test.ts` (3)
- `lib/platform/holeStatus`, `scoreOutbox`, `scoringQueue`, `tripScorekeeping`, `codeTournaments`, `personalRound` unit tests
- `tripScoringWriteApi`, `ReadApi`, `SubmitApi` (`.test.mts`)

**None of these have been re-run since the merge started.** Treat every "passing" above as unproven until they are.

Failing and not Lane 1's: `golfTripReadApi.test.mts` (7, older), the `accessPolicy` coverage test (`/api/app/gps-sim` routes), `mockMatchSelection`, `sampleNotificationTypes`, and type errors in `importedTripPresentation.ts`, `tripResults/matches.test.ts`, `liveActivityFromMatch.test.ts`.

Never stage or edit `lib/platform/tripRoundSave.test.ts` (not ours).

---

## 7. What is NOT proven

- **Nothing has been tested on a phone.** All of it is proven by tests and simulators only. The two-phone test (two people attesting each other, one disagreement, fix it, both submit) is the single most important thing left.
- No TestFlight build contains this work yet.
- Scorekeeper mode has never been used on a real trip round.

---

## 8. Known gaps

| Gap | Risk for the Maroon Masters |
|---|---|
| Leagues are behind: no colours, no stats, no other modes, their own save path | None (the trip is not a League) |
| Tourney both-green is checked on the phone only, not the server | None for the trip |
| Play: Finish Round drops players whose cards are incomplete (wording fixed, behaviour not) | Low |
| Reopening the app with no signal cannot open a Play round | Low (trip rounds use the trip engine, which can) |
| Four different "is this card complete" helpers exist | Medium: they could disagree. Lane 2 owns "is the round done / started"; do not add a fifth |
| A Tourney scorekeeper sends one request per player | None for the trip |
| Players kept by a Tourney scorekeeper get no recap | None for the trip |
| Shared ball (Alternate Shot) arrived from another tab and meets our scorekeeper code in the three conflicted files | **High: the trip has 2 alternate-shot rounds.** This is why section 0 matters |

Passed to other lanes through the Claims log: live round hole order and attester fallback (`liveRoundSources`), a Tourney showing "F" before submit, `matchCenter` scoring from hole 1 on a shotgun start, the green check staying on when a round has a reference par.

---

## 9. Decisions still open with the owner

1. Which scoring mode do the Maroon Masters competition rounds use (Attesting or Scorekeeper)?
2. Will any trip round start on Hole 10 or as a Shotgun?
3. Should Play's Finish Round behave like a trip's End Round Early?

---

## 10. What the audit should check first

1. Resolve the merge (section 0), then run section 6.
2. Trace one alternate-shot trip round end to end in each mode: enter, attest, disagree, fix, submit, result. Shared ball and Scorekeeper were built in different tabs and have never run together.
3. Confirm the three "card complete" answers agree for a trip round: the phone (`tripCardCheck`), the server (`submit_trip_scorecard`), and Lane 2's round-state truth.
4. Confirm a shotgun or Hole 10 start reads correctly in results, live, and Predict (Lane 2).
5. Two-phone test on a real build.
