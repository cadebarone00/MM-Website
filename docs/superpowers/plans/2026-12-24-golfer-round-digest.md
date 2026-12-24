# Golfer Round Digest (Part 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** The golfer's grouped updates about attention on their round now count new followers, likes and in-app sends
alongside reactions and comments, plus one grouped update a day after the round for new likes / sends.

**Architecture:** Extend the existing reactions & comments summary (`summaryDue` + `activityLine` in
`lib/platform/liveRoundEngagement.ts`, `sendEngagementSummaries` in `liveRoundEngagementServer.ts`, run by the 5-minute
reminders timer). No new timer, no new switch (Reactions & comments / the app's one On/Off).

**Spec:** `docs/superpowers/specs/2026-12-23-round-sheet-share-follow-like-design.md` Part 3.

## Global Constraints
- Counts never include the golfer's own actions (own likes impossible; own sends / reactions / comments left out).
- During the round: same timing as today (activity since the last update, 10 min quiet, 45+ min apart, at most 3).
  Enough to send = 1+ comment, 3+ reactions, 1+ new follower, 3+ likes, or 1+ send.
- After the round: today's one wrap-up covers everything. Then a new "later" update at most once a day (24 h since the
  last one, 10 min quiet) when new likes, sends or comments came in.
- An upcoming trip round (followed before it starts) sends nothing until it's live.
- Line style: "8 new followers, 12 likes, 4 comments and sent to 3 people" (no "·", 1 → singular).
- Before the follows / likes / sends SQL is run: those sources count as 0 (reactions / comments still work).

## Tasks
1. **SQL** `supabase/round_digest.sql`: `live_round_engagement_pushes.kind` check → `('during', 'final', 'later')`
   (drop the auto-named `live_round_engagement_pushes_kind_check`, add the new one). Owner runs it.
2. **Rules** (`liveRoundEngagement.ts` + test): `SummaryFacts` gains `newLikes`, `newFollows`, `newSends`, `upcoming`;
   `summaryDue` returns `"during" | "final" | "later" | null` per the constraints; `activityLine(counts: { follows, likes,
   comments, reactions, sends })`. Tests: each new source alone triggers (or not, below threshold); later = 24 h gap +
   quiet; upcoming → null; line wording incl. singulars and the 5-part list.
3. **Server** (`sendEngagementSummaries`): also read `round_follows`, `round_likes`, `round_sends` (36 h window, golfer
   left out, missing table → none), group by golfer + round key, upcoming = no live match and no saved round. Kind
   `later` → new catalog type `engagementLater`.
4. **Catalog** `engagementLater` (switch `liveEngagement`, link to their own round, 3 wordings below, `approved` per owner).
5. **Checks:** root tests for the touched files, both type-checks.

## Draft wording for `engagementLater` (needs the owner's OK)
- "Your round is still getting love 🔥" / "{Activity} since your last update"
- "People are still on your round" / "{Activity}. Tap to see"
- "More love for your round" / "{Activity} since your last update"
