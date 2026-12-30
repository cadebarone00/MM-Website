# Round State Truth, Part 2a (the "Round is final" push) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The pushes sent when a card is submitted ("{Player} submitted", "Your group is done", "Round N is final", "The trip is final") decide "is the group / round done?" by asking `lib/platform/roundState`, not by their own rule.

**Architecture:** One small pure function, `cardSubmitNews`, turns the round's seat rows plus the trip's withdrawals into "who is still waited on in my group, is my group done, is the round done", using `roundFinished` / `waitingOn` from `lib/platform/roundState/state.ts`. `pushCardSubmitted` in `lib/notifications/tripPushes.ts` reads the withdrawals (one extra query) and uses it; its own `every(submitted_at)` rule is deleted.

**Tech Stack:** TypeScript, `node:test`, `tsx --test`. Server only.

**Spec:** `docs/superpowers/specs/2026-12-30-round-state-truth-design.md` section 5, caller 1.

**What changes for players:** today the rule is "every seat row is submitted", so a player who withdrew in the round and left their card unsubmitted blocks "Your group is done" and "Round N is final" forever, and the others keep hearing nothing. After this, a withdrawn player is never waited on (the scoring tab's Submit already ignores them). Nothing else changes: same wording, same once-only guards, "The trip is final" still sends on the trip's last round (that moves to End Competition in Part 4).

**Not in this plan (Part 2b, own plan, needs an app build):** "today" and "past" in the trip's own time zone. The past / upcoming split is one Central date shared by the phone (`mobile/src/app/(tabs)/golf-trips.tsx:62`), `lib/platform/tripFolders.ts` and three server files; the trips list does not carry a time zone, so it needs the list to carry each trip's own "past" and the phone to read it. Predict's switch (callers 3) is Part 2c.

## Global Constraints

- Edit only `lib/notifications/tripPushes.ts`; create only `lib/notifications/cardSubmitNews.ts` and its test. No SQL. No app change.
- A database without `golf_trip_withdrawals` (older) must behave as "nobody withdrew", never fail the push.
- Push wording, `claimOnce` keys and recipients are unchanged.
- Do not commit; the owner commits.

## Review Focus

1. The withdrawals read fails (table missing, network): pushes still go, as if nobody withdrew. (Task 2 reads `error` and falls back to `{}`.)
2. The submitting golfer is themselves withdrawn (they keep playing and submit a card): they must not be told to wait, and their card must not flip the round to "final" twice. (Task 1 test.)
3. A group whose every player is withdrawn: not "done" by the rule, so no "Your group is done" push to an empty list. (Task 1 test.)
4. A withdrawal dated in a LATER round than this one: the player is still waited on in this round. (Task 1 test.)
5. `pushRoundEndedEarly` goes through `pushCardSubmitted` after the cards are saved as submitted; that path must still send "Round N is final" once. (Unchanged code path; Task 2 keeps the `claimOnce` guards.)

---

### Task 1: The rule (`cardSubmitNews`)

**Files:**
- Create: `lib/notifications/cardSubmitNews.ts`
- Test: `lib/notifications/cardSubmitNews.test.ts`

**Interfaces:**
- Consumes: `roundFinished`, `waitingOn`, `type TripFacts` from `lib/platform/roundState/state.ts`.
- Produces:

```ts
export interface SeatRow { group_id: string; profile_id: string; submitted_at: string | null }
/** `withdrawn`: player id → the round they left the competition in. */
export function cardSubmitNews(rows: SeatRow[], withdrawn: Record<string, number>, roundNumber: number, groupId: string, golferId: string):
  { waiting: string[]; groupDone: boolean; roundDone: boolean };
```
`waiting` = players in `groupId` still waited on, minus `golferId`. `groupDone` / `roundDone` = `roundFinished` over that group's seats / all seats.

- [ ] **Step 1: Write the failing tests** (rows helper `row(group, id, submitted)`; `S = "2027-01-06T20:00:00Z"`):

```ts
// everyone in: group and round done, nobody waiting
// one card out in my group: waiting = [them], groupDone false, roundDone false
// one card out in ANOTHER group: my group done, round not done
// a player who withdrew in THIS round with their card out: not waited on; group done, round done   (old rule `rows.every(submitted)` is false here: assert that too)
// a player who withdrew in an EARLIER round, seated, card out: same
// a withdrawal in a LATER round (withdrawn: { b: 3 }, roundNumber 2): b is still waited on
// the submitting golfer is withdrawn: waiting excludes them, round done when the others are in
// a group whose every player is withdrawn: groupDone false
// no rows: groupDone false, roundDone false
```

- [ ] **Step 2: Run to verify they fail.** `npx tsx --test lib/notifications/cardSubmitNews.test.ts` → cannot find module.
- [ ] **Step 3: Implement `cardSubmitNews`** by building a one-round `TripFacts` (`date: null`, `startedAt: null`, `competitionEndedAt: null`, `endDate: null`) and calling the roundState functions. No rule of its own.
- [ ] **Step 4: Run to verify they pass.**

### Task 2: Use it in `pushCardSubmitted`

**Files:**
- Modify: `lib/notifications/tripPushes.ts` (`pushCardSubmitted`, about lines 143-175)

**Interfaces:**
- Consumes: `cardSubmitNews` (Task 1).

- [ ] **Step 1:** In `pushCardSubmitted`, after the players read, read `golf_trip_withdrawals` (`profile_id, round_number` where `golf_trip_id = round.tripId`); on `error` use no rows. Build `withdrawn`.
- [ ] **Step 2:** Replace the three inline rules (`waiting`, the group `every`, `roundDone`) with the one `cardSubmitNews(...)` call. "Your group is done" goes to the group's players who are not withdrawn. Delete the old expressions. Add a comment pointing at `lib/platform/roundState`.
- [ ] **Step 3: Verify.** `npx tsx --test lib/notifications/*.test.ts lib/platform/roundState/*.test.ts` all pass; `npx tsc --noEmit` shows no error in `lib/notifications/` or `lib/platform/roundState/`.
