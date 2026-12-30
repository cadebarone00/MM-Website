# Scoring Part 5a: a Play round never loses a score (2026-12-30)

**Side:** App. No server change, no SQL.

**Status:** DRAFT, waiting for owner approval. Nothing built.

Parent spec: `docs/superpowers/specs/2026-12-30-scoring-one-system-design.md` (Part 5). Part 5 is three separate pieces, built in this order, each with its own spec:

- **5a (this one): Play rounds keep every score on the phone until the server has it.**
- 5b: Tourneys move onto the round sheet (they use an older screen with a number pad today) and get the same saving.
- 5c: Scorekeeper on trips (one person scores the whole group). Needs owner answers first: who submits each card, and is there any attesting in a scorekeeper round.

## Why

In a Play round with friends, each score is sent to the server the moment it is entered (`mobile/src/lib/useRoundScoring.ts:59-77`). If that send fails (no signal), the score is **taken off the screen** and the player is told "A change didn't send. Re-enter it when you're back online." Nothing is kept on the phone, so closing the app loses it too. Trips do not have this problem: they save on the phone first and resend. The top complaint about the model app (Clippd Scoreboard) is "doesn't work half the time"; never losing a score is how we beat it.

## Goal

In a Play round, a score, an attest copy, a stat or a game pick entered with no signal:

1. stays on the screen,
2. is saved on the phone, so it survives closing the app,
3. is sent by itself when signal returns, in the order it was entered,
4. shows as grey ("not sent yet") on the hole slider and Round Summary until the server has it (that colour already exists from Parts 1 to 4),
5. keeps Submit Round locked until everything is sent (already the rule).

## Non-goals

- No change to the server or to how a Play round is stored.
- No change to trips or leagues: they already save this way.
- Tourneys (5b) and Scorekeeper on trips (5c).
- No conflict screens for Play. A Play score has exactly one person who can enter it (yourself, or the scorekeeper), so two phones never fight over it.

## Approaches

- **A (picked): one small shared "outbox" used by Play now and Tourneys next.** A pure, tested helper that holds the latest unsent change per score, saves it to the phone, and resends it. Play's existing send goes through it.
- **B: run Play through the trip engine itself** (`lib/platform/scoringQueue.ts` / `scoringSync.ts`). After reading it: that engine is built around trip groups, an attester per player, and version numbers the trip database hands back so two phones cannot overwrite each other. Play's server has none of that, so this needs new database work on Play rounds for a problem Play does not have. Rejected for now.
- **C: patch `useRoundScoring` in place with no shared helper.** Fastest, but Tourneys would then need the same code written again.

For the player, A is still one system: the same round sheet, the same "saved on the phone first, sent when it can", the same grey / green / red. Trips keep their extra layer (versions and "Keep mine / Use saved") because trips are the one place two phones write about the same player.

## Design

### The outbox (new, pure): `lib/platform/scoreOutbox.ts`

- An entry: `{ key, value, body, at }`. `key` is what Play already uses: `p:<profile>:<hole>` (a player's strokes), `g:<guest>:<hole>`, `pick:<hole>`, plus two it does not queue today: `a:<partner>:<hole>` (my attest copy) and `stats:<hole>` (my live stats). `body` is the exact request the server already accepts.
- One entry per key: a newer change to the same score replaces the older one (last one wins). Order of first entry is kept.
- Functions: add or replace an entry; mark one sent (removes it only if it is still the same change); drop one the server refused; list what is waiting, oldest first.
- Tests for each, including: a change made while the older one is being sent is not lost.

### Saving on the phone: `mobile/src/lib/scoreOutboxStorage.ts`

- AsyncStorage, one record per **account and round** (`balata.playOutbox.v1:<profileId>:<roundId>`), written before anything is sent. Another account on the same phone never loads or sends it (same rule as `tripScoringStorage.ts`).
- Removed when the round is submitted, deleted or left, and when the outbox empties.

### `useRoundScoring` changes

- On opening a round: load the outbox; everything in it shows on screen as pending and is sent.
- A failed send is sorted into two kinds:
  - **No answer or a server error** (no connection, timeout, 5xx): the change **stays on screen and in the outbox**. No "re-enter it" message. One quiet line instead: "Saved on this phone. Sending when you're back online."
  - **The server said no** (a 4xx with its own message, e.g. the round ended or you may not score that player): the change comes off the screen and out of the outbox, with the server's words, as today.
- Resend: after any send succeeds, when the app comes back to the front, and every 10 seconds while something is waiting (the trip timer's number).
- Sends stay one at a time, in order (already true through `sendTail`).
- A change is "confirmed" exactly as today: when a refresh of the round shows that value.
- `hasPending` stays true while anything is in the outbox, so Submit Round stays locked and the existing notice shows.

### The two sends that bypass the queue today

- **My attest copy** (`setCopy` in `mobile/src/app/rounds/[id].tsx:184-189`) posts directly and keeps its own local state. It moves onto the outbox (`a:<partner>:<hole>`), so a copy entered with no signal is kept and resent like a score. The "not sent" grey for the attest row then comes from the outbox instead of comparing with the server.
- **My live stats** (`useLiveStats`, `sendStats`) go through the same send, so they are queued too.

### Simulator

The Play simulator's Save control gets a third state: **Works / Fails (server says no) / No signal**. In No signal, scores stay on screen, show grey, and go through when it is switched back to Works. This is the state the owner should check on the phone.

## Edge cases decided here

- **Round ended or submitted while changes were waiting:** the server refuses them; they come off with its message. Nothing is silently dropped: the message says which hole.
- **Signed out, or a different account signs in:** the outbox is not loaded or sent for the other account; it is still there if the first account returns.
- **Two changes to one hole while offline:** only the last is sent.
- **App closed with changes waiting, opened days later on a round that no longer exists:** the server answers "not found"; the outbox for that round is cleared.

## Done means

- Unit tests for the outbox rules and for the storage scope (another account never loads it).
- A test of `useRoundScoring`'s send sorting: no-connection keeps the change, a refusal drops it. (Pull that decision into a pure function so it can be tested.)
- Mobile tests and type check clean; the Play simulator shows the No signal state working end to end against the pretend server.
- Not phone-checked until the owner runs it; say so in the hand-over.

## Left to the builder

File and function names beyond those above, the exact wording of the quiet line, and how the simulator's pretend server fakes "no signal".
