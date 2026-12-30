# Scoring modes: the three ways to score (owner, 2026-12-30)

This is the definition. Every event type (Play, Trips, Tourneys, Leagues) offers these same three ways to score, on the same round sheet. Use these three names, and only these, in the app, in specs and in code comments.

| Mode | Who enters scores | Stats | Who submits | What makes a card final |
|---|---|---|---|---|
| **Scorekeeper** | One person enters everyone's scores. | The scorekeeper's own only. | The scorekeeper submits the round. | The scorekeeper's card is final. There is no attesting. After the scorekeeper submits, the round goes **straight into each player's profile** and counts. A player who disagrees has a way to fix their round, by event type: **League and Tourney** rounds can be **appealed**, the way an imported trip's round is (they send the correct score, the scorekeeper Accepts or Declines, the round does not count while the appeal is open, and they can take the appeal back); a **Play** round they can edit themselves on their own saved copy; a **trip** round goes through Corrections (the organizer approves, the scorekeeper fixes it, the trip's result changes with it). |
| **Individual** | Everyone has their own card on their own phone and enters only their own score. | Each player's own. | Each player submits their own card. | The player's own submit. |
| **Attesting** | The same as Individual, and each player is also assigned **one other player** to keep score for. That second score is the score only, no stats. In a group of 3 or 5 the assignments go round in a loop. | Each player's own. | Each player submits their own card. | Both rows green: my card matches what my attester wrote for me, AND the card I keep matches that player's own card. If either is red or grey there is no submit. The organizer's End Round Early and organizer score edit are the only way round it. |

The point of offering three: the group picks how strict it wants to be. Attesting exists so everyone is honest and fills the card in correctly.

## What these are called in the code today

| Mode | Play rounds | Trip rounds | Tourneys | Leagues |
|---|---|---|---|---|
| Scorekeeper | `setup.scoring === "keeper"` (the host) | not built (Part 5c) | not on the round sheet yet (Part 5b) | the scorer keeps the group |
| Individual | `setup.scoring === "everyone"`, no `attestPairs` | `attestationRequired === false` | | |
| Attesting | `setup.scoring === "everyone"` with `attestPairs` | `attestationRequired !== false` (attester per player) | has a per-hole match check on its old screen | none |

## Not built yet, known gaps

- **Scorekeeper on trips** (Part 5c).
- **Appeal a scorekeeper's round** (Leagues and Tourneys): built 2026-12-30, `supabase/scored_round_appeals.sql`.
- **Tourneys on the round sheet** with these three modes (Part 5b).
- **Leagues** offer only Scorekeeper today.

Related: `docs/superpowers/specs/2026-12-30-scoring-one-system-design.md`, `lib/platform/holeStatus.ts` (green / red / grey), `lib/platform/tripScoring.ts` `tripCardCheck`, `lib/platform/playAttest.ts`.
