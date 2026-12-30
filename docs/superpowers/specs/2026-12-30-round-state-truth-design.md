# Round state truth: one answer for "is it finished?"

**Side:** Server (the shared answers) + App (two organizer buttons: No Show and End Competition) + one SQL file
**Status:** APPROVED by the owner 2026-12-30, with the answers in sections 6 and 7. Nothing is built yet.
**Lane:** 2, item 1 in `docs/architecture/truths-work-split-2026-12-30.md`. Findings: section 4 "Round state" of `docs/architecture/truths-audit-2026-12-30.md`.

## 1. Why

The audit found six different answers to "is the round finished?", four to "has it started?", three to "is the trip over?", and five different clocks for "what day is it?". Results, stats, odds, pushes and the tabled Day Wrapped all lean on these answers, so they disagree with each other even when each one's own math is right. Examples from the code (reasoned, not yet run):

- One player sits out a round. Predict waits for that player's 18 holes forever, so the day's bets never settle, while the Golf tab says the round is finished.
- Every hole is in but cards are not submitted. Predict settles bets; the "Round is final" push and Records still wait.
- A Pacific trip at 9 PM: Records and the Archive (fixed to Central) say it is tomorrow; the trip page says today.

## 2. Goal and non-goals

**Goal:** one small module that every other piece asks. It only answers yes / no / when. It works out no scores.

**Two levels (owner 2026-12-30).** Some things are true by the math alone, and the app acts on them automatically. Others need a person's sign-off before they count:

| Level | What it means | Who signs off |
|---|---|---|
| **Complete** (math) | Every number is in. Worked out fresh, never stored. | Nobody. A round's sign-off is already inside it: each player submitting their card. |
| **Ended** (confirmed) | A person has said "this is done". Stored. | The organizer, for the trip's competition: the End Competition button. |

So a round is complete when its cards are submitted, and that is enough for round and day results, pushes and Predict. A trip's **competition** is only final when the organizer ends it, so adding a round after the last one is played never closes it by accident. Owner 2026-12-30: it is the competition that ends, not the trip. The trip itself (itinerary, chat, photos, travel) is not ended by anyone; it just becomes a past trip when its dates pass.

**Not in this:** who is winning (Lane 2 item 2); anything about entering or submitting a card (Lane 1, the scoring tab); Play, League and Tourney rounds (they have one truth each today; they can join later through the same shape); new screens.

## 3. The definitions

All of them are facts from saved data. No timers.

| Question | The one answer |
|---|---|
| **A player is in a round** | They have a seat in one of that round's playing groups and are not withdrawn from the competition (a No Show is a withdrawal). No seat = sitting out. A withdrawn player may still play and keep a card in later rounds; that card is never waited on and never counts in the competition. |
| **A player started** | They pressed Start, or their card is submitted. (Today's `playerStarted`.) |
| **A player is done** | Their card is submitted. (The scoring tab's rule: Submit needs both rows green.) |
| **A round has started** | At least one player in it has started. |
| **A round is finished** | The round has at least one player in it, and every player in it is done; **or** the organizer ended the round early. A player with a seat who never starts **is waited on** until the organizer marks them No Show (owner 2026-12-30). Sit-outs, withdrawn players and no-shows are never waited on. A deleted round is skipped by everything. |
| **A day is finished** | The day has at least one round, and every round dated that day is finished. |
| **The trip's rounds are complete** | Every round of the trip (not deleted) is finished. Math only; flips back if a round is added. |
| **The competition's rounds are complete** | Every round that counts in the competition is finished. A practice round switched out of the competition never holds it up. This is what End Competition waits for (builder's call 2026-12-30, from the owner's "it is the comp that ends"). |
| **The competition is final** | The organizer pressed End Competition (and has not reopened it). Never by date, never automatically. One press covers the trip's team and individual competitions together. |
| **The trip is past** | Its end date has passed, in the trip's own time zone. Only decides upcoming / past lists and the Archive. Says nothing about results. |
| **The live round right now** | For one player: the first of today's rounds they are in and not done with (today's `myRoundToday` rule). For the trip: the lowest-numbered round that has started and is not finished. |
| **Today** | The date in the trip's own time zone (Trip Settings, General; Central when not set). Never the server's UTC date, never fixed Central, never the phone's own date. |

"A match is finished" stays in the results engine (it can be clinched on the 15th green before any card is in). This module never answers it.

## 4. Approaches

**A. One pure module, callers moved one at a time (picked).** `lib/platform/roundState/`: plain functions over plain facts (rounds with their date, deleted and ended-early flags, and each seat's started / submitted / withdrawn), plus one server reader that loads those facts for a trip. Each of today's callers is then switched to it in its own small change, with a test first showing the old and new answers on the disagreeing case.
- For: nothing changes until a caller is switched; each switch is small and reversible; no SQL.

**B. A database view or SQL function** that returns each round's state.
- For: the server and SQL triggers would share it.
- Against: the phone works out results itself (owner decision 2026-12-14), so it needs the same rule in TypeScript anyway; two copies again. Needs SQL in production during launch week.

**C. Store a "finished at" stamp on the round** when the last card comes in.
- Against: a stamp goes stale when the organizer reopens a card, withdraws a player or restarts the round. The owner's rule for records is "worked out fresh, never stored".

**Picked: A** (builder's call; the owner left the how to the builder).

## 5. How it is built

- `lib/platform/roundState/state.ts`: the definitions above as pure functions, with tests for: a sit-out, a withdrawn player, a no-show (decision 1), ended early, a deleted round, two rounds in a day with one finished, a Shotgun start, a round with no groups yet.
- `lib/platform/roundState/today.ts`: "today" from a time zone and a clock. One server helper wraps it with the trip's saved zone (today's `tripToday` moves here once Lane 1 releases `tripScoringServer.ts`; until then this module calls it).
- `lib/platform/roundState/server.ts`: reads the facts for one trip in one go.
- Then one change per caller, each starting with a failing test:
  1. `lib/notifications/tripPushes.ts` "Round is final" / "Trip is final".
  2. `tripRecordsServer.ts`, `tripFinalServer.ts`, `tripFoldersServer.ts`: "over" and "today" (fixed Central today).
  3. Predict: `roundsDone` and `daySettled` (`predictBets.ts`, `predictResults.ts`, `predictOddsServer.ts`) and its two UTC+14 "today" spots (`predictBook.ts`, `predictProfilesServer.ts`). **This changes behaviour:** bets settle when the round is finished (cards submitted), not when the last hole is typed in; and a sit-out no longer blocks settling.
  4. The plain-UTC "today" spots: `tripCardOddsServer.ts`, `liveRoundsServer.ts`, `cardRemindersServer.ts`, `myLiveRoundServer.ts`.
  5. `roundMoments.ts` (`finalAt`, post-trip) and `tripRoundState.ts`.
  6. Last, after Lane 1 is done: `tripScoring.ts` `myRoundState`.
- When a caller is switched, its old rule is deleted in the same change.
- The shared module needs no SQL. No Show and End Competition (6a, 6b) need one SQL file and their two small organizer screens, built as their own steps after the module: first the SQL and server routes, then the app buttons with a simulator sample for each state.

**Launch timing (builder's call, owner can overrule):** the module and its tests can be written now; they change nothing by themselves. Switching callers changes when pushes send and when bets settle, and No Show and End Competition need SQL plus a new app build, so those go in the first build after launch, except any the owner wants sooner. Until End Competition ships, champions and titles keep today's date rule.

## 6. Decided by the owner (2026-12-30)

1. **The no-show: wait for them, and give the organizer a No Show button.** "Then they get basically withdrawn, same difference."
2. **Trip over: when all rounds are complete AND the organizer presses a button that finishes the trip.** The math can be done automatically; the trip being over needs the organizer's sign-off, "so that if rounds want to get added after, it doesn't end it automatically". Predict's sign-off is the cards being submitted by the players.

### 6a. No Show (new, App + Server + a small SQL change)

Owner 2026-12-30: "If you don't play a round in a comp, that withdraws you. So same works for no show." No Show is **a withdrawal with a different reason**, not a new kind of thing. It matters most for Tourneys; the competition engine is meant to serve trips, leagues and tourneys, so the rule is the same in all three (this spec builds it for trips; the others get it when they move onto the engine).

- **What it does:** the organizer marks a player No Show in a round. That withdraws them from the competition from that round on, exactly like Withdraw: the round stops waiting for them, and if they are in a match that round the organizer picks Forfeit or Nullify.
- **On a trip they can keep playing.** They stay on the trip and can play and score later rounds; those rounds don't count in the competition any more (the engine already sets a withdrawn player aside from the individual board and the matches).
- **Where:** the same two places as Withdraw: press and hold a player, and Live Round settings under the golf box. Organizer and co-organizers only (the existing "runs rounds" check). The menu reads "No Show" beside "Withdraw".
- **Undo:** the existing "undo withdrawal" (pressed by accident).
- **Data (builder's call):** reuse `golf_trip_withdrawals` and its functions, with one new column `reason` ('withdrew' or 'no_show') so screens can show "NS" or "WD". No new table. One short SQL file the owner runs.
- **Results engine:** no rule change; it already handles a withdrawn player. It carries the reason through for display only.

### 6b. End Competition (new, App + Server + SQL)

Owner 2026-12-30, changed from "End Trip": "not the organizer ending the trip, but the organizer ending the comp in the trip... it's not ending the trip itself, just the scoring engine that decides things."

- **Where (builder's call):** Trip Settings, in the competition's section. Organizer and co-organizers only. Shown once the trip's rounds are complete; before that it reads "End Competition (2 rounds still open)" and is greyed out. Ending is only allowed when the rounds are complete; an unplayed round is deleted first, an unfinished one is ended early first. Both tools exist. A trip with no competition has no button.
- **The nudge:** when the last round finishes, the organizer gets a push and a prompt in the app: "All rounds are in. End the competition?" Everyone else gets the normal "Round N is final" push. (How the prompt looks is shown to the owner in a mockup first; Trip Home's layout does not change.)
- **What ending does:** the competition is final. The final push goes to everyone at that moment (today "The trip is final" sends on the last card). Champions and titles count in Records, Trip Home shows the champions box, whole-trip Predict bets pay, and the Trip Wrapped (tabled) becomes ready.
- **What it does not do:** it does not end, lock or archive the trip. Chat, photos, itinerary and money games carry on. The trip moves to the Archive by its dates, as today (in the trip's own time zone instead of fixed Central).
- **Reopen:** the organizer can Reopen Competition from the same place (to add a round or fix a card). Ending again sends no second push.
- **Old trips (builder's call):** the SQL file marks the competition of every trip whose end date has already passed as ended, one time, so no past trip loses its champion. Imported past trips count as ended.
- **No competition (builder's call):** on a trip with no competition, whole-trip records count once its rounds are complete and the trip is past.
- **Predict (owner 2026-12-30):** bets on the whole trip (Team Winner, Individual Winner and the other trip-long bets) pay when the organizer ends the competition. Round and day bets pay when that round's or day's cards are in.
- **Data:** `golf_trips.competition_ended_at` and `competition_ended_by`, and two functions (end, reopen), in the same SQL file as No Show.

## 7. Follow-ups, answered by the owner (2026-12-30)

1. **Can a no-show play the next round?** Yes, on a trip, "just they don't count in the comp any more". A no-show is a withdrawal from the competition (6a).
2. **When do whole-trip Predict bets pay?** When the organizer ends the competition (6b).
3. **End Trip or End Competition?** End Competition. The trip itself is never ended.

## 8. Done when

- Every definition in section 3 has tests, including the three disagreeing cases in section 1, a no-show round, and a round added after the last one finished (rounds complete flips back, the competition is not final).
- An organizer can mark and clear a No Show and can End and Reopen the competition on a phone; a player who is not an organizer cannot.
- Each switched caller has a test that failed on the old rule and passes on the new one.
- A search of `lib/` and `app/api/` finds no other code deciding round finished, day finished, trip over or today for a trip.
- Root tests and `npx tsc --noEmit` pass; `mobile/` tests and type check pass.
