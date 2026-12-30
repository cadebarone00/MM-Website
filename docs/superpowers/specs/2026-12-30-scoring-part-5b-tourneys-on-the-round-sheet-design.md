# Scoring Part 5b: Tourneys on the round sheet (2026-12-30)

**Side:** App. No server change, no SQL in this step.

**Status:** DRAFT, waiting for owner approval. Nothing built.

Terms: `docs/architecture/scoring-modes.md` (Scorekeeper, Individual, Attesting). Parent: `docs/superpowers/specs/2026-12-30-scoring-one-system-design.md`. Builds on Part 5a (the score outbox).

## Why

Tourneys are the one event type that does not use the round sheet. `mobile/src/components/tourneys/TournamentScoring.tsx` is an older screen: type a number on a keypad, press "Save score", wait for the server, press "Next", one hole at a time. It has "My card" and "Attest" as two separate modes, a list of 18 text boxes, no par default, no Submit Hole, no Round Summary, no hole colours. If a save fails it says the save "may have reached the server" and blocks all entry until a refresh. The owner's rule is one scorecard everywhere.

## Goal

A Tourney round is scored on the same round sheet as every other round, in the two modes Tourneys have today:

- **Individual** (the round's attesting switch is off): my own card.
- **Attesting** (the switch is on): my card, with the player I keep score for right beside mine, both green to submit.

And it saves the 5a way: on the phone first, sent when it can, grey until the server has it.

## Non-goals

- **Scorekeeper for Tourneys.** Arrives with Part 5c, where Scorekeeper and the "accept" step are built once for trips and Tourneys.
- **Stats in Tourneys.** The Tourney server stores a score per hole and nothing else. The round sheet shows with stats off. Adding stats is its own project (server and SQL).
- **Starting hole / Shotgun for Tourneys.** A Tourney round has no starting-hole setting today; the sheet plays 1 to 18 (or 1 to 9).
- Any change to the Tourney leaderboard, cut, tee sheet or the organizer's tools.
- Server enforcement of "both green" for Tourneys. The server already requires my card to match my attester (`supabase/tournament_atomic_submission.sql`). The second half (the card I keep must match my player's) is enforced on the phone in this step; the SQL follows as its own small step, like the trip one.

## Approaches

- **A (picked): keep the Tourney server as it is; put the round sheet on top with a small adapter, and send through the 5a outbox.** The server already accepts exactly what the sheet produces: `strokes` (round, hole, strokes), `attest` (round, hole, player, strokes), `submit` (round).
- **B: move Tourneys onto the trip scoring tables.** One store for everything, but it rewrites saved tournament data days before launch. Rejected.
- **C: restyle the old screen.** Leaves a second scorecard to drift. Rejected (one scorecard rule).

## Design

### One shared sending hook

Part 5a put the outbox inside `useRoundScoring` (Play). Pull the generic part out into `mobile/src/lib/useScoreOutbox.ts`: given where to post, who I am, a storage id, and a way to tell whether the refreshed data now has a value, it gives back `send`, the pending values, `unsent`, `waitingToSend`, `hasPending`, `problem`. `useRoundScoring` becomes a thin user of it (behaviour unchanged, its tests still pass). A new `mobile/src/lib/useTourneyScoring.ts` is the second user:

- Post to `/api/app/code-tournaments/<id>` (the route the old screen uses).
- Keys: `p:<me>:<hole>` (my score, body `{ action: "strokes", round, hole, strokes }`) and `a:<player>:<hole>` (the score I keep, body `{ action: "attest", round, hole, player, strokes }`).
- Storage id: tournament id plus round number, per account.
- Confirmed when the reloaded tournament has that number (`cardFor` / `attestCard` in `lib/platform/codeTournaments.ts`).
- After a send works, reload the tournament (the old screen did this through `reload`), no more than one reload in flight.

### The screen

`TournamentScoring` keeps its name and its place in `TournamentSheet`, and keeps its gates exactly (signed in, tournament live, I am a player, a round exists, I have not missed the cut). Its body becomes the round sheet, the way `TripScoringSheet` does it:

- `people`: me, plus the player I keep score for when the round has attesting and I have one (`attestPairs(...).attesteeOf(me)`).
- Par and hole count from the round's course; 9-hole courses give a 9-hole range.
- Stats off. No game picks.
- `onSubmitHole`: my score, and the score I keep, through the hook.
- `rows` (the green / red / grey): my row = my score against what my attester wrote for me; the row I keep = what I wrote against that player's own card. Same rule and helpers as trips and Play (`attestStatus`, `rowStatus` in `lib/platform/holeStatus.ts`). Put the pure Tourney version next to `attestAgrees` in `codeTournaments.ts`, with tests. Attesting off: my row is green once saved, no second row.
- `canSubmit`: every row green and nothing waiting to send.
- Submit Round posts `{ action: "submit", round }` (not through the outbox: it needs the server's answer there and then), then opens the after-round recap as today.
- A submitted card: the sheet is locked and shows the Round Summary, as trips do.
- The LIVE button on the sheet shows my live round, replacing the old "Live sheet" button and its page.
- The sheet opens as the tuck-away sheet from the tournament page, as it does on trips. If the tournament page cannot host the tuck-away sheet cleanly, open it as a full page from a "Scorecard" button instead; builder's call, say which.

### What goes away

The keypad entry, "Save score" / "Next" / "Previous", the "My card" / "Attest" mode buttons, the 18 text boxes, "Refresh scores", and `saveTournamentScore` with its "may have reached the server" message (the outbox replaces it). Delete `mobile/src/lib/tournamentScoreSave.ts` and its test only if nothing else uses them; `tournamentCard.ts` helpers go too if they end up unused.

### Simulator

Tourneys have no scoring simulator. Add one to Building blocks (the Play simulator's pattern, against a pretend tournament): Individual / Attesting, partner's copy Matches / Hole 4 off / Not in yet, Save Works / Fails / No signal. Every screen state gets a control (owner rule).

## Edge cases decided here

- My attesting assignment changes mid-round (the organizer edits the tee sheet): the row I keep switches to the new player; anything waiting to send for the old player is sent as it was entered (the server decides), and the sheet shows the new player's saved numbers.
- I have no attester in an Attesting round (odd one out, or a group of one): my row can never go green; the sheet says "An attester is required to submit. Contact your organizer." as the old screen did.
- The round changes while the sheet is open (today's date rolls, or I submitted and the next round opened): the sheet is rebuilt for the new round (key it by round), never mixing two rounds' numbers.
- A new build scoring a round that an old build is also scoring: both write the same server rows through the same route; nothing special needed.

## Done means

- Unit tests: the Tourney row statuses and submit rule (matching, one hole off, partner not in, attesting off, no attester); `useScoreOutbox`'s pure pieces stay covered by the 5a tests.
- Mobile tests and type check clean; Play's simulator still works after the hook is pulled out.
- The new Tourney simulator shows each state.
- Not phone-checked until the owner runs it; say so in the hand-over.

## Left to the builder

Names beyond those given, the tuck-away versus full-page choice above, and the simulator's pretend tournament.
