# Scoring Part 5c: Scorekeeper everywhere, and accepting a round (2026-12-30)

**Side:** App + Server. New SQL files the owner runs (one per step).

**Status:** DRAFT, waiting for owner approval. Nothing built.

Terms: `docs/architecture/scoring-modes.md`. The owner's definition of Scorekeeper: one person enters everyone's scores and submits; their card is final; no attesting; after they submit, the round shows up in each player's rounds as something to **accept**.

## Where things stand (fact-find, 2026-12-30)

| | Scorekeeper today | What happens to the other players' rounds |
|---|---|---|
| Play | Yes: the host (`setup.scoring === "keeper"`). | Saved straight to each player's profile as a final round that counts for handicap (`saveMembersRounds`, `lib/platform/sharedRoundSave.ts:25-46`). No accept. |
| Leagues | Yes: `league_groups.scorer`, set by the organizer, first player by default. | Same: straight to each profile on submit (`league_groups_to_profile` trigger, `supabase/rounds_everywhere.sql:106-119`). No accept. |
| Trips | No. The database only lets me write my own score and the one player I attest (`save_hole_score_ops`, `supabase/golf_trip_scoring_corrections.sql:535-619`). A card can only be submitted by its own player and needs full stats (`submit_trip_scorecard`). | |
| Tourneys | No. `set_code_tournament_strokes` writes my own card only. | |

There is no accept, pending or decline step anywhere in the code.

## Owner decision (2026-12-30, after the first draft)

"I like the straight into profile, but the accepting thing. Kind of like we do for imported trips." So:

- **A round a scorekeeper submitted goes straight into each player's profile**, as Play and Leagues do today. It counts at once. There is no holding area and no "To accept" list. (The first draft's holding table is dropped.)
- **The accepting part works like imported trips** (`supabase/imported_round_appeals.sql`, `mobile/src/components/friends/RoundAppeal.tsx`): on a round someone else scored for me, an **Appeal** button sits on the round's card in Profile, Rounds. I enter the correct score and Send. The scorekeeper gets a notification and a message card with **Accept** / **Decline**. While the appeal is open the round says "Under appeal" and does not count. Accept puts the corrected score in and it counts again; Decline keeps the original and it counts again. I am told either way.

## Goal

1. Trips and Tourneys can use Scorekeeper, on the same round sheet, with the other players as rows beside the scorekeeper's row.
2. All three modes are picked the same way everywhere: **Scorekeeper / Individual / Attesting**.
3. A player can appeal a round a scorekeeper submitted for them, the way an imported round can be appealed today.

## Build order (changed)

The appeal step no longer has to come first, because rounds keep going straight to the profile:

1. **Scorekeeper on Trips** (was step 2).
2. **Scorekeeper on Tourneys** (was step 3).
3. **Appeal a scorekeeper's round** (Play, Leagues, Trips, Tourneys).

## Build 3: appeal a scorekeeper's round

- `player_rounds` gets `scored_by uuid` (who entered the round when it was not the player; null on every existing round and on rounds the player scored). Set when a scorekeeper's submit saves the other players' rounds: Play (`saveMembersRounds`), Leagues (`league_groups_to_profile`), Trips and Tourneys (builds 1 and 2).
- The appeal functions and table are widened from "imported trip rounds only" to "imported trip rounds, or any round with `scored_by` set": the person who answers is the importer for an imported trip and the scorekeeper otherwise. Same table, same message card, same notifications, same screen; the words say "scorekeeper" where they said "the person who imported this trip".
- Accepting a correction changes the player's own round (score, and whether it counts). It does not re-run the event: a trip match, a Tourney board or a league's standings stay as the scorekeeper submitted them, exactly as an imported trip's saved match results do not change today. The organizer's score tools remain the way to change an event result.
- New SQL file for the owner, safe when not run (the Appeal button simply does not show on those rounds).

## Build 1: Scorekeeper on Trips

### Choosing the mode

- `golf_trip_rounds` gets `scoring_mode text` (`'scorekeeper' | 'individual' | 'attesting'`). Existing rounds read as today: `attestation_required = true` is Attesting, `false` is Individual. The old boolean keeps working for older app builds.
- Trip Settings → Player Scoring: the On / Off attesting control (`TripAttesterSettings.tsx:50-77`) becomes three choices with a one-line explanation each. It locks once the round has started, as today.
- The unconnected "Attesting" toggle further down that page (`scoringFieldsOff` "Opponent's score", read by nothing) is removed.

### Who the scorekeeper is

- One per playing group: `scoring_groups.scorekeeper_profile_id`. By default the first player in the group; the organizer can change it in the same place attesters are assigned today, until the group starts. (The league model.)

### Writing and submitting (new file `supabase/golf_trip_scorekeeper.sql`)

- `save_scorekeeper_hole_ops`: the group's scorekeeper writes a hole for any player in the group. It writes each player's **own** entry (`scored = entered_by = that player`), the way the organizer's score edit already does, so every leaderboard, match, the results engine and Predict read it exactly as they read any other score. Same op ids, versions and conflict answers as `save_hole_score_ops`, so the phone's trip queue works unchanged. It records who really typed it in an audit table.
- Stats: the scorekeeper's own putts, fairways and greens go with their own entry; the other players' entries are strokes only.
- `submit_scorekeeper_group`: scorekeeper only. Needs a score on every hole for every player in the group (and the scorekeeper's own stats when the round tracks them; putts lower than the score). Then, in one transaction, closes every card in the group (`scorecard_submissions` with `submitted_by = scorekeeper`, the pattern `end_trip_round_early` uses) and, for each player: every player's round is published to their profile straight away (the others' rows carry `scored_by` once build 3's file is run).
- In a Scorekeeper round nobody else can write scores or submit (the existing functions refuse), and no attest entries exist.
- The organizer's tools (End Round Early, organizer score edit, corrections) keep working. A correction request in a Scorekeeper round reopens the hole for the scorekeeper.

### The app

- The scorekeeper's round sheet shows every player in the group as a row beside theirs (`TripScoringSheet` passes all of them as `people`; today it passes me plus the one I attest). Green means saved, grey means not saved yet, never red.
- Submit Round submits the whole group; the confirmation says so: "This submits the round for Cam, Jake and Mike too."
- Everyone else in the group sees the trip page as today with "Cam is keeping score for your group." and the live sheet, no scorecard of their own.
- Start Round page: "Scorekeeper: Cam" instead of the "You're scoring for" attest box.

## Build 2: Scorekeeper on Tourneys

- `code_tournament_rounds.scoring_mode`, the same three values, with `attestation_required` kept in step for older builds. The per-round switch in `TournamentSettings.tsx:84` becomes the three choices.
- The scorekeeper of a group is the first player in the tee sheet group; the organizer can change it on the tee sheet.
- New SQL (`supabase/tournament_scorekeeper.sql`): `set_code_tournament_strokes_for` (scorekeeper writes any player in their group; strokes only, as Tourneys store) and `submit_code_tournament_group` (inserts a card for each player; the existing trigger publishes each card to its player's profile, as it does today).
- App: `TournamentScoring` passes the whole group as rows when I am the scorekeeper; others see "Cam is keeping score for your group."

## Order and size

Three separate builds, each with its own SQL file for the owner to run and its own test on the phone. Build 1 is the largest: it adds new functions beside the ones every trip score goes through. A trip round in Individual or Attesting mode runs the exact functions it runs today (the scorekeeper path is new functions, not edits to the old ones), and each build is safe when its SQL has not been run.

Launch is 2026-01-03/04 and the freeze was 2026-12-27.

## Non-goals

- Guests in trip or Tourney groups.
- Stats for anyone but the scorekeeper in a Scorekeeper round.
- A scorekeeper who is not playing in the group (a walking scorer). The scorekeeper is one of the group's players.
- Changing what an organizer edit does (the old "accept an organizer's edit" idea in `project_specs.md` stays unbuilt).

## Edge cases decided here

- The scorekeeper fixes a score after submitting (an organizer-approved correction): the player's saved round is updated in place, as any resubmitted trip card is today.
- An appeal is open when the scorekeeper leaves the event or deletes their account: the round counts again with its original score.
- A Play round where a player's card is incomplete: as today, nothing is saved for that player.
- A scorekeeper's phone dies mid-round: the organizer can change the group's scorekeeper (trips, Tourneys); scores already saved stay.
- Older app builds: they keep working in Individual and Attesting. A round set to Scorekeeper shows them "Update the app to score this round" instead of a scorecard, because they cannot write to it.

## Done means (each step)

- Database tests on the practice database (PGlite, the repo's existing way) for every new function: who may call it, the happy path, running the file twice, and the file not being run.
- Unit tests for the pure rules (mode from the old boolean, who the scorekeeper is, what the sheet shows).
- Mobile and root tests and type checks clean; a simulator state for each new screen state.
- Not phone-checked until the owner runs it; say so in the hand-over.

## Left to the builder

Table and function names beyond those given, the audit table's shape, and push wording within the owner's rules (full sentences, no dot separators).
