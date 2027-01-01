# Trip flow: the organizer starts and ends each day; the board follows the player

**Status:** APPROVED by the owner 2027-01-01 ("approved, lets build out this whole thing"). The rules and the server are BUILT (uncommitted, not deployed, never run against a live trip); the Trip Control screen and the leaderboard row are NOT built. See "As built" at the end. The sections are in the order the decisions were made; the "third pass" section is the latest and wins.
**Side:** App + Server.
**Builds on:** `project_specs.md` "Organizer finishes the round, the day and the trip" (2026-12-31, built): Start Trip Comp, Turn On Round n, End Round n, End Trip Comp, Reopen Round.

## Why

The owner wants the order of a trip to be deliberate and easy to read. The organizer decides when the trip, each day and each round begin and end. A player decides when their own round begins (Start Round) and ends (Submit). Nothing switches by the clock or the calendar, so the board never looks wrong at midnight or between two rounds in one day.

## Who presses what

| Who | Button | When it is allowed |
|---|---|---|
| Organizer or co-organizer | Start Trip Comp | Built. Once, before any round is turned on. |
| Organizer or co-organizer | **Start Day n** (new) | After Start Trip Comp, and only when the day before is ended. |
| Organizer or co-organizer | Turn On Round n | Built. New rule: only inside a day that is started. |
| Player | Start Round | Built. The round is turned on AND the player's previous round is submitted. |
| Player | Submit | Built. Ends the player's round. |
| Organizer or co-organizer | End Round n | Built. |
| Organizer or co-organizer | **End Day n** (new) | Only when every player's card for every round that day is in. |
| Organizer or co-organizer | End Trip Comp | Built. New rule: only when every day is ended. |

### Start Day pop-up (owner 2027-01-01)

Tapping Start Day asks once, with three choices:

- **Start Day only**
- **Start Day and Round n** (the day's first round; also turns it on)
- **Cancel**

Start Day does not turn a round on unless the second choice is picked.

### The order can never break

- A day cannot start until the day before is ended. If the organizer forgot last night, they end yesterday and start today, one after the other, in the morning. Nothing is lost.
- Fully manual. No automatic switch at midnight.
- Reminders to the organizer and co-organizers: "Every card is in. End Day n?" once all the day's cards are submitted, and "Start Day n" on the morning of a golf day that is not started (before its first tee time).

### End Day needs every card

End Day is refused while any player has not submitted. The refusal names who is still out.

**To confirm with the owner:** End Round n with a card still out stays allowed, with its warning (the 2026-12-31 decision): that card closes as it stands and then counts as in. This is the one way to unstick a day when a player never submits. Without it, one missing player blocks End Day, the next day and the trip.

### What changes from what was built on 2026-12-31

- The one button whose label grew ("Finish Round", "Finish Round and Day", "Finish Round, Day and Trip") splits into separate steps: End Round n, then End Day n, then End Trip Comp.
- A day is official when the organizer ends it, not by itself when its last round is official. Day picks in Predict and the Day Winner push move to End Day.

## Where it lives: Trip Settings → Trip Control

Checked 2027-01-01 against the other session's uncommitted work (`project_specs.md` "Trip Settings: Scorecards becomes Trip Control" and "Trip Control: a round's page with five tabs"; `mobile/src/components/trips/TripScorecards.tsx`). Trip Control is the organizer's and co-organizers' page for running the trip, so this plan's buttons and lists go there, not in a new place.

**Already in Trip Control (nothing to add):**
- Start Trip Comp / End Trip Comp / Reopen / Undo Start, each with its warning.
- A row per round with where it stands (Not turned on, Live with N cards still out, All cards are in, Ended) and Turn On / End Round. End Round's warning names who is still out.
- A round's page: Round (status, Turn On, End, Reopen, delays, Restart) · Tee Times · Comp · Matches · Scorecards.
- Co-organizers are let in (`canEditTripSetup`).

**Missing from Trip Control for this plan (the gaps):**
1. **No days.** The rounds are one flat list. The page needs a header per golf day with that day's state and its Start Day / End Day button, with the day's rounds under it.
2. **No Start Day pop-up** (Start Day only / Start Day and Round n / Cancel).
3. **No who-is-where list.** A round row gives a count of cards still out and the round page names them, but nothing splits Live from Not started, and nothing lists who has submitted with their score. The server knows each player's start and submit time (`playerStarted`, `playerDone` in `lib/platform/roundState/state.ts`); the list the page reads (`GET scoring/round-control`, `FinishItem`) only carries `waiting` names. It needs each player's state, holes through, and round score.
4. **Turn On is not held by the day.** Its only gate is "Start the Trip Comp first". It needs "Start Day n first".
5. **End Trip Comp is held by rounds, not days** (`competitionOfficial`). It needs "end every day first".

**Missing underneath (the plumbing):**
6. **No day marks.** A day is worked out from its rounds today (`dayFinished`, and the "day" step of `finishStep`). Nothing is saved when a day starts or ends. New: `daysStarted` / `daysEnded` in Trip Settings, both added to the server's list of allowed settings (`lib/platform/savedTripSetup.ts`), or the save is refused the way `groupSizes` was on 2026-12-31.
7. **No server actions for a day.** `POST /competition` takes start / end / reopen for the trip only. New: `startDay` (optionally turning on round n in the same step), `endDay`, and reopening a day.
8. **End Round still speaks for the day.** `finishStep` returns round / day / trip and the warning and button words follow it ("and Day", "and Trip"). With End Day its own step, End Round says round only.
9. **Predict and the Day Winner push key off the day's last round.** They move to the day's mark.
10. **Reminders.** There is "All cards are in for Round N" plus one reminder 30 minutes later. New: "Every card is in. End Day n?" and the morning "Start Day n".
11. **Home's golf box.** Its one-tap button for the next step knows Start Trip Comp, Turn On Round, End Round, End Trip Comp. It needs Start Day and End Day in that order too, or the organizer is sent to Trip Control for those two.
12. **Old trips.** Days whose rounds were official before this ships count as started and ended.

**Not part of Trip Control at all:** the Individual leaderboard row below. It lives on the Golf tab's board and needs its own change. Where that row is worked out has not been traced yet; that is the first job of its build.

**One tab builds it.** `TripScorecards.tsx` and `TripSettings.tsx` are being changed by the other session right now. The day steps should be built by that session, or after its work is committed, never beside it.

## Owner decisions, 2027-01-01 (second pass)

**Trip Control's main page is a timeline, top to bottom:**

```
[ Start Trip Comp ]

Thu, Jan 7
────────────────────────
[ Start Day 1 ]
  Round 1   Pinehurst No. 2     [ Turn On ]
  Round 2   Tobacco Road        [ Turn On ]
[ End Day 1 ]

Fri, Jan 8
────────────────────────
[ Start Day 2 ]
  Round 3   Mid Pines           [ Turn On ]
[ End Day 2 ]

[ End Trip Comp ]
```

- **It ladders.** Each step waits for the one above it: Start Day 1 waits for Start Trip Comp; a day's rounds wait for that day's Start Day; Start Day 2 waits for End Day 1. A step that is not ready yet is grey, and a tap says what to press first.
- **End Trip Comp is at the bottom and can be pressed at any time,** behind a major warning: it ends the trip competition as it stands right now. (This replaces "greyed until every competition round is ended".)
- **Starting and ending a day is the organizer's own flip,** saved when pressed, never worked out from the first round starting or the last round ending. The leaderboard and the other visuals read that flip.
- **The manual presses trigger everything else:** notifications, Predict payouts, Final marks, Balata Live.
- **Notifications to everyone on the trip:** trip comp started, trip comp ended (both exist), **day started** and **day ended** (new), plus the round ones that exist. Timed reminders to the organizer stay (end the round, end the day, start the day).
- **Predict's day picks and the Day Winner push move to End Day.**
- **Home's golf box:** the organizer's one-tap "next step" button goes away. In its place, one button that jumps to Trip Control. The box keeps what every player has (Start Round, scorecard), so the organizer uses those as a player.
- **Old trips:** no special handling needed beyond not breaking them. Imported trips are history only; the Maroon Masters has not started its trip comp.
- **The server must be airtight:** every rule above is checked on the server, not only greyed out on the phone. An old app build, or two organizers pressing at once, gets the same refusal with the reason.

**Still open with the owner:** what the who-is-where list shows and where; whether End Round with a card still out stays allowed; what End Trip Comp "as is" does to days, rounds and cards still open; which session builds it.

## Owner decisions, 2027-01-01 (third pass). Where these differ from anything above, THESE WIN.

- **Who-is-where:** a button on each round row opens a pop-up with that round's players in three groups: Submitted (with the round score), Live (with the hole they are through), Not started.
- **End Round needs every card.** The organizer can end a round only when every player in it has submitted. Ending a round with a card still out (the 2026-12-31 warning that closed cards as they stand) is REMOVED.
- **Rounds in the same day do not wait for each other.** Round 2 can be turned on while Round 1 is still being played, as long as both are in the started day. A round in Day 3 cannot be turned on until Day 2 is ended (the day ladder).
- **End Trip Comp waits for everything:** every round turned on and ended, every day started and ended. It is NOT pressable at any time (this reverses the second pass). After it is pressed, the trip comp can be reopened from the same spot (Reopen Trip Comp, already built), so a mistake is never final.
- **End Day needs every round that day ended** (which already means every card is in).

**The full ladder, as the server checks it:**

| Step | Allowed when |
|---|---|
| Start Trip Comp | the trip has a competition and it is not started |
| Start Day n | the trip comp is started, and Day n-1 is ended (Day 1: nothing before it) |
| Turn On Round r | its day is started and not ended |
| Player: Start Round r | the round is turned on, and the player's previous round is submitted |
| End Round r | the round is turned on, and every player in it has submitted |
| End Day n | the day is started, and every round in it is ended |
| End Trip Comp | every day is ended |
| Reopen Trip Comp | the trip comp is ended |

**Open, and it matters:** with End Round needing every card, a player who never submits (went home, phone died) stops the round, the day and the trip. The plan needs one deliberate way out per player, in the who-is-where pop-up. Proposed: **Withdraw** (already exists for a player who stops playing; a round never waits for a withdrawn player) and **Submit for them** (the organizer submits that one player's card as it stands, with a confirm that names the player). Waiting for the owner's yes or no.

## Two sessions, one build

The Trip Control screen is being changed by another session. To work in tandem without overwriting each other:

1. **The Trip Control session commits its current work first** (so both start from the same files).
2. **This session builds the rules and the server, and touches no Trip Control screen file:** the day marks in Trip Settings, the ladder above as shared rules with tests (`lib/platform/tripCompetition.ts`, `lib/platform/roundState`), the server steps (start day, end day, reopen day, the stricter End Round and End Trip Comp), the day notifications and reminders, Predict's day picks on End Day, and the list the screen reads.
3. **The Trip Control session builds the screen on top:** the timeline, the Start Day pop-up, the who-is-where pop-up, the grey "press X first" states, Home's golf box button. It reads one reply from the server and draws it; it decides no rule itself.
4. **The hand-off between them is the reply the screen reads** (`GET scoring/round-control`), agreed before either starts. Proposed shape, all worked out on the server:
   - `comp`: started, ended, and for each of its buttons `{ allowed, why }` (`why` = the "press X first" words).
   - `days[]`: day number, date, started, ended, `start: { allowed, why }`, `end: { allowed, why }`, and its `rounds[]`.
   - `rounds[]`: number, slot key, course, turned on, ended, `turnOn: { allowed, why }`, `end: { allowed, why }`, and `players[]` with name, state (submitted / live / not started), holes through, round score.
5. **`lib/notifications/catalog.ts` and `eventPushes.ts`** have the other session's uncommitted changes today; the new day notifications are added after step 1.

## The Individual leaderboard row (TOT / THRU / TDY)

TDY means the round being played, or the last one played. It is never the calendar day, so it stays right with two rounds in one day.

| Moment | TOT | THRU | TDY |
|---|---|---|---|
| Before their first round, no tee time set | E | -:-- | E |
| Before their first round, tee time set | E | 7:49 AM | E |
| Hole 1 submitted, then each hole | live total | 1, 2, 3… | this round so far |
| Card submitted | +32 | 76 (the round score, not "F") | +4 |
| Organizer turns on the next round, player has not started | +32 | 76 | +4 |
| Player presses Start on the next round | +32 | that round's tee time, or -:-- | E |
| Hole 1 of the next round submitted | live total | 1 | this round so far |

- THRU is never blank.
- The tee time is always on one line ("7:49 AM"), never wrapped onto two.
- Two players can be on different rounds on the same board at the same time.
- The row follows the PLAYER's own Start and Submit. The organizer turning a round on, or starting or ending a day, does not change a player's row.

## Goals, non-goals, anti-goals

- **Goal:** the board and the trip's state only move when a person presses something.
- **Goal:** a forgotten step is always recoverable the next morning.
- **Non-goal:** changing how scores, matches or Predict odds are worked out.
- **Non-goal:** the Pairs leaderboard and Balata Live's own layout (they read the same row rule later; not in this plan).
- **Anti-goal:** a trip that gets stuck because one person did not press a button and nobody can fix it.

## Approaches

1. **Day marks in Trip Settings (picked).** Two new saved records, `daysStarted` and `daysEnded`, by golf day, next to `roundsFinal`, `compStarted` and `compEnded`. Saved through the normal settings save; rules in `lib/platform/tripCompetition.ts` and `lib/platform/roundState`. No SQL for the owner to run, same pattern as everything built on 2026-12-31, and adding or removing a round mid-trip keeps working.
2. **Keep deriving the day from its rounds (today).** No new buttons. Rejected by the owner: the day must be the organizer's own step.
3. **Day stamps in database tables** (who, when), with database functions. A better audit trail, but it needs SQL run in production and a second source of truth beside Trip Settings. Not worth it for this.

## What gets built

- **Shared rules (`lib/`):** `dayStep` (which of Start Day / End Day is next, and why it is refused); Turn On Round refused outside a started day; End Trip Comp refused until every day is ended; the leaderboard row rule above as one function, with tests.
- **Server:** the competition route takes `startDay` (with "and turn on round n") and `endDay`; End Day refuses with the names still out; Predict day picks and the Day Winner push key off `daysEnded`; two reminder kinds on the 5-minute timer.
- **App (`mobile/`):** in Trip Control, a header per day with Start Day / End Day and the day's rounds under it; the Start Day pop-up; the Submitted / Live / Not started list; Start Day and End Day in Home's golf box next-step button; the Individual leaderboard row on the Golf tab.
- **Old trips:** a trip with rounds already official before this ships counts those days as started and ended, so nothing reopens.

## Left to the builder

Button wording and placement inside the organizer's row; the reminder wording; how the three lists look.

## Risks

- It changes when Predict pays day picks (End Day instead of the day's last End Round).
- The app and the website must ship together: an older app build has no Start Day button, so on it no round could be turned on.
- It touches the trip's flow, so it should not ship right before a real trip. Plan: build after the Maroon Masters (Jan 4 2027) unless the owner says sooner.

## Done looks like

Tests for: the day order (cannot start day 2 before day 1 is ended; forgot last night, end then start works); Turn On Round refused outside a started day; End Day refused with a card out, naming who; End Round with a card out then End Day works; End Trip Comp refused with a day open; every row of the leaderboard table above, including two rounds in one day and two players on different rounds; old trips unchanged. App and server type checks clean. A two-phone run on a test trip covering two days with two rounds on one of them.

## As built, 2027-01-01 (the rules and the server; this session)

**The rules, with tests**
- `lib/platform/tripFlow.ts`: the whole ladder as one pure function, `tripFlow(facts)`. Every step answers `{ allowed, why }`. `why` is the sentence to show ("End Day 1 first.", "Still out: Cam and Pat. Every card has to be in before Round 1 can end."). Also `settingsKeepFlow` (below). Tests: `tripFlow.test.ts`.
- `lib/platform/roundState/flow.ts`: turns a saved trip into the ladder's facts (days, rounds, players with submitted / live / not started, holes through, score). Tests: `flow.test.ts`.
- One rule added beyond the plan: rounds are turned on in order (Round 2 needs Round 1 ON, not finished). The database already enforces this (`turn_on_trip_round`), so the ladder says it too.

**Saved marks (no SQL to run)**
- Two new Trip Settings records, `daysStarted` and `daysEnded`, by golf day. The server's allowed-settings list knows them (`savedTripSetup.ts`).
- A day with a round already on counts as started (a trip under way before this existed). A day is ended only by the flip.

**Server steps (each checks the ladder and refuses with the reason)**
- `POST /api/golf-trips/<id>/competition`: new `{ action: "startDay" | "endDay" | "reopenDay", day }` (`day` = the day's `key`). `end` (End Trip Comp) now waits for every day.
- `POST .../scoring/round-control`: new `{ roundNumber, action: "end" }` and `"reopen"`. The server saves the round's mark itself. `"finish"` (old app builds) is the same as `"end"`. `"endEarly"` is refused.
- `POST .../scoring/start`: turning a round on is refused outside a started day, whichever way it is asked (Turn On, the old "start everyone", or the organizer pressing their own Start).
- `PUT .../setup` (the ordinary settings save): refuses any change to the trip comp, day or round marks (`settingsKeepFlow`). They only move through the steps above.
- `GET .../scoring/round-control`: now also answers `flow`, the whole timeline. The older `rounds` and `comp` are still there.

**Notifications**
- Everyone on the trip: "Day n is on" (`dayStarted`), "Day n is final" (`dayEnded`). Once per day.
- Organizer and co-organizers: `startDayReminder` (golf day not started, from an hour before the first tee time, 7 AM with none) and `endDayReminder` (every round ended, day still open at 8 PM or the next morning). Rules in `lib/notifications/dayReminders.ts`, tested. Wording is in `lib/notifications/catalog.ts` and is the owner's to change.

**Predict**
- Day bets and Biggest Winner of the Day wait for End Day on a trip that ends on or after 2027-01-01 (`daysFinal` in `predictBets.ts`, passed by `predictOddsServer.ts`). Older trips are unchanged. Tested.

**App helpers (no screen), `mobile/src/lib/finishRound.ts`**
- `loadTripFlow`, `useFinishQueue(...).flow`, `startDay(tripId, dayKey, roundNumber?)`, `tripDayAction(tripId, "startDay" | "endDay" | "reopenDay", dayKey)`, `turnOnRound`, `finishRound` (now one server call), `reopenRound` (takes a round number or its slot key).

**The reply the screen draws (`flow`)**

```
flow.comp            { has, started, ended, start, end, reopen }         each step = { allowed, why }
flow.days[]          { key, number, date, started, ended, start, end, reopen, rounds[] }
flow.days[].rounds[] { number, slotKey, course, turnedOn, ended, turnOn, end, reopen, players[] }
...players[]         { id, name, state: "submitted" | "live" | "notStarted", thru, score }
```

A step with `allowed: false` and `why: null` is not there to press (already done, or not applicable). With a `why`, draw it grey and show `why` on a tap. `thru` and `score` are filled for the rounds being played in an open day; elsewhere they are null and only `state` is known.

## NOT built yet

1. **The Trip Control screen** (the other session): the timeline, the Start Day pop-up (Start Day only / Start Day and Round n / Cancel, via `startDay`), the who-is-where pop-up from `players[]`, grey steps with `why`.
2. **Screens that still offer what the server now refuses:** `LiveRoundSettings.tsx` "End Round Early / Count it as is" (`endEarly`), and the End Round warning that offers to close cards still out (`TripScorecards.tsx`, `TripFinishBox.tsx`, `finishWarning`). They get the server's sentence instead of working. They need to go, or show the step's `why`.
3. **Home's golf box:** replace the organizer's next-step button with one button to Trip Control.
4. **The Individual leaderboard row** (TOT / THRU / TDY). Not traced, not started.
5. **`scripts/test-players/full-trip.ts`** (the full-trip rehearsal): it ends rounds the old way and does not start or end days, so it will fail against this server until it is taught the ladder. It had another session's uncommitted changes on 2027-01-01.
6. **A run against a real test trip.** Everything above is proven by unit tests and type checks only. Nothing has been pressed on a phone or sent to the live server.

## Shipping

- The website (server) and a new app build go out together. With this server, an app build from before 2027-01-01 cannot end a round by itself when a card is out, cannot end a round early, and has no Start Day button, so on a trip with a competition it cannot turn a round on once the day gate applies.
- Nothing here is committed or deployed. Deploying it before the Trip Control screen is in a build would stop organizers from running a trip.

## Built by the Trip Control session, 2027-01-01 (items 1, 2 and 3 of "NOT built yet")

Uncommitted, app type check clean for these files, not pressed on a phone.

1. **The Trip Control screen** (`mobile/src/components/trips/TripScorecards.tsx`): drawn from `flow` alone. Top to bottom: Start Trip Comp; per day its date, Start Day n, its rounds (status, who-is-where button, Turn On / End Round), End Day n, and "Day n is ended" with Reopen Day n; then End Trip Comp, and Reopen Trip Comp once ended. A step with `allowed: false` and a `why` is grey and a tap shows `why` as a toast; with no `why` it is not drawn.
   - **Start Day pop-up:** Start Day only / Start Day and Round n (the day's first round) / Cancel, through `startDay`.
   - **Who-is-where pop-up:** the round's `players[]` as SUBMITTED (with the score), LIVE (thru n) and NOT STARTED.
   - **A round's own page** (`RoundControlPage`) takes its Turn On / End Round / Reopen Round button from the same `flow` round, grey with `why` the same way.
2. **Removed what the server refuses:** `LiveRoundSettings.tsx` is now only delays and Restart Round (no End Round Early, no Count it as is, no Don't count it, no Turn On); End Round's confirm no longer offers to close cards still out; `TripFinishBox.tsx` no longer ends anything.
3. **Home's golf box:** the organizer's row is one button, "Trip Control", which opens Trip Settings → Trip Control. The "All cards are in for Round n" box at the top of Home now has one button, "Open Trip Control". The organizer's own Start Round waits for the round's `turnOn.allowed`.

Still not built: items 4, 5 and 6 above.
