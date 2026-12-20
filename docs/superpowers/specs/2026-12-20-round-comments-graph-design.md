# Round comments: the round graph, drag line and hole tags

**Side:** App (+ Server + one SQL file)
**Status:** APPROVED by the owner 2026-12-20 ("work through the whole build").
**Builds on:** `docs/superpowers/specs/2026-12-07-live-round-reactions-comments-design.md`

## Why

Comments on a round are a flat list today. The owner wants them to replay with the round, the way SoundCloud shows
comments at the moment of the song they were written on. A comment like "Stuffed it" means much more when you can see
it was written on hole 7, right where the line dips.

## What the owner decided

1. **A stock-style line graph of the round** (running score to par, hole by hole), in the app's own style.
   - **Good is down.** A birdie takes the line down, a bogey takes it up. Golf is like that.
   - Line color: **red** under par, **gold** at even, **white** over par.
2. **A vertical line, bottom to top of the graph, that you drag.** Dragging to a hole shows **every comment from the
   start through that hole** (not just that hole's). Drag right, more appear; drag left, they go away.
3. **Small photo dots on the line** at the holes where people commented.
4. **Tabs in the full-screen comments page:** `Round` (opens first) · `Pre-round` · `Post-round` · `All`.
5. **Hole tags next to people's names** in `All` and in the small 4-comment box on the round page.
6. **The hole rule:** the tag is the hole being played when the comment is sent. Hole 3 entered, then a comment = a
   hole 4 comment. Starting the round = hole 1.
7. **Pre-round** = before the round starts. It can only happen when a tee time was set for the future. A Play round
   that is set up and started right away simply has no pre-round. That is fine.
8. **Post-round** = after the last hole is entered, for as long as the round keeps getting comments (days later too).
9. **Pre-round commenting is a later, separate job.** This build makes the Pre-round tab and tag ready, but nobody can
   write a pre-round comment yet, so the tab stays hidden.
10. **The server stamps the hole when the comment is sent** and it never changes afterwards.
11. **Finished trip rounds: tags now, graph later.** A trip round that is not being played right now (yesterday's, or
    another round on the Round 1 / 2 switch) has comments but no hole-by-hole scores loaded in the player card. It
    opens on `All` with tags and no Round tab. Loading those scores so the graph shows is a follow-up job.

## Goals

- The full-screen comments page opens on the Round tab: graph, drag line, comments underneath.
- Every new comment carries its tag for good.
- Works the same everywhere a round has comments: Play, Trip, Tourney, League; live and saved.

## Not in this build

- Writing comments on a round that has not started (upcoming tee times). Separate job.
- Guessing hole tags for comments written before this ships.
- The website. Reactions. Notifications. The match-box comments row on the trip Golf tab.

## What would make this a failure

- The round page or the 4-comment box changing size or shifting (owner rule: fixed layout).
- A tag that changes after the fact because a score was edited.
- An old app build, or a server whose SQL has not been run yet, losing the ability to read or send comments.

## Approaches considered (how a comment gets its tag)

| | How | Verdict |
|---|---|---|
| **1. Server stamps it at send time** | On Send, the server reads the round as it is right now and saves the tag with the comment. | **Picked by the owner.** Permanent, cannot be faked, cannot be stale. Costs one SQL file. |
| 2. Work it out from the clock | Compare the comment's time to when each score was entered. | Dropped. Score entry times are not saved reliably, and editing a score would reshuffle tags. |
| 3. The phone sends the hole | The app includes the hole in the request. | Dropped. A stale screen tags the wrong hole. |

## Design

### 1. Data (SQL file `supabase/live_round_comment_moments.sql`, owner runs it)

Add two columns to `public.live_round_comments`:

- `phase text` — `'pre'`, `'round'`, `'post'`, or null. Null = an old comment from before this shipped.
- `hole smallint` — the real hole number (1–18), set only when `phase = 'round'`.

A check keeps them consistent (`hole` is set exactly when `phase = 'round'`). Safe to run more than once. Same access
rules as the table has today (service role only). No backfill.

### 2. Server (`lib/platform/liveRoundEngagement.ts` + `liveRoundEngagementServer.ts`)

**A pure function decides the stamp** (shared file, unit-tested):

`commentMoment(round)` →
- the round is live → `{ phase: 'round', hole: <the hole after the LAST scored hole, in play order> }`; nothing scored
  yet = the first hole in play order. So a round that starts on hole 10 tags hole 10 first, and "hole 3 entered" gives
  hole 4. **Not** `round.currentHole` (the first unscored hole): a picked-up hole 5 would freeze every later tag at H5.
- the round is live but the last hole in play order is scored, or its status is final → `{ phase: 'post' }`
- there is no live round for this key but it is one of their saved rounds → `{ phase: 'post' }`

`'pre'` is defined in the type and the database but nothing writes it in this build.

**`comment()`** already loads the player's live round inside `checkWrite`. Reuse that one load (no second database
read) to get the stamp, and save `phase` + `hole` with the comment.

**`loadEngagement()`** also selects `phase, hole`. `LiveComment` gains two optional fields: `phase?: 'pre' | 'round' |
'post' | null` and `hole?: number | null`. Additive, so older app builds are unaffected.

**SQL not run yet:** if the database says the columns do not exist, the insert is retried without them and the select
falls back to the old columns. Comments keep working, just untagged. (Builder's call on the exact detection, following
how `failed()` / `not_installed` is handled in this file today.)

### 3. App: the comments page (`mobile/src/components/friends/LiveEngagement.tsx`, `useEngagementUi.tsx`)

`useEngagementUi` is given the round's holes in play order (`hole`, `par`, `strokes`) and whether the round is final,
from both callers (`LiveRoundSheet.tsx`, `TripPlayerCard.tsx`). If a caller has no holes to give, the page opens on
`All` with no Round tab.

```
 Comments                                  Done
  Round   Post-round   All
 ┌────────────────────────────────────────────┐
 │ +2            ╭─╮                    white │
 │  E ●──╮   ╭───╯ │ ╭──                gold  │
 │ -1    ╰─●─╯     ╰●╯                  red   │
 │    1  2  3  4  5  6 │7  8  9 ...           │
 └─────────────────────│──────────────────────┘
                       ↑ drag
 Sam   H3   Great birdie
 Jake  H6   He's heating up
 Sam   H7   Stuffed it
 ┌────────────────────────────┐
 │ Say something?             │ Send
 └────────────────────────────┘
```

**Tabs** (same segmented look the app already uses; Spectral; no dot separators):
- `Round` — graph + drag line + comments up to the line. Opens first.
- `Pre-round` — comments with `phase = 'pre'`. **Hidden when there are none** (always, in this build).
- `Post-round` — comments with `phase = 'post'`. Always shown; says "No comments yet." when empty.
- `All` — every comment in time order, each with its tag. Old untagged comments show here with no tag.

**The graph** (drawn with `react-native-svg`, already installed; nothing new):
- Fixed height, full width inside the 16px gutter. It sits above the list and does not scroll with it.
- Left to right = holes in **play order**. The line starts at E before the first hole, then one point per scored hole
  at the running score to par. Under par is drawn **below** the E line, over par above.
- Color by where the line is: below E red, on E gold, above E white. A stretch that crosses E changes color at the
  crossing. A faint E guide line runs across. Left axis labels use golf terms: `E`, `+2`, `-1` (never `0`).
- Colors come from the theme (the app's existing under-par red, `avatarGold`, `cream`) and follow the Maroon Masters
  mod like the rest of this file does.
- Live round: the line stops at the last scored hole; the rest of the width stays empty so the graph never resizes.
- A hole with no score in the middle (skipped) simply has no point; the line connects the scored ones.
- **Photo dots:** at each hole that has comments, one small avatar (the newest commenter there) sits on the line at
  that hole, with a small count when more than one comment. For the hole being played (no point yet) it sits at the
  line's last height.

**The drag line:**
- One vertical line, full graph height, with a grab handle. Drag anywhere on the graph; it **snaps to stops**.
- Stops, left to right: `Pre` (only if pre-round comments exist) · each hole played or being played · `Post` (only once
  the round is final).
- The list shows comments at or before the stop: pre-round ones, then every `round` comment whose hole comes at or
  before that hole **in play order**, then post-round ones when on the `Post` stop.
- **Starts at the far right**, so opening the page shows everything, newest at the bottom, like today.
- While live and parked at the far right, it follows the round: new holes and new comments keep appearing.
- Old untagged comments are not on the graph and not in the Round list; they are in `All` only.
- A small label by the line says where it is: `Hole 7`, `Pre-round`, `Post-round`.

**Writing:** the write bar is on every tab and works as today. Sending while the line is dragged back jumps the line to
the far right so you see your comment. The tag is whatever the server stamps, never what tab you are on.

**Tags:** a small fixed-width chip after the name: `PRE`, `H4`, `POST`. Nothing for old comments (the space is kept so
names line up).

### 4. App: the 4-comment box on the round page (`CommentsBox`)

Each of the 4 lines becomes `Name  H4  comment…`, with the same chip. The box keeps its exact size.

### 5. Simulator + mocks

- `mobile/src/lib/mockLiveRoundServer.ts` (and `mockTripServer.ts` where it makes comments): mock comments get stamped
  with the same `commentMoment` rule, and sample comments are spread across holes.
- Building blocks simulators (`LiveRoundSimulator`, `dev/player-live-round`, `dev/trip`) get controls for the states:
  under par / over par / crossing even; live mid-round / finished; no comments; old untagged comments; pre-round
  comments present (mock only, to see the hidden tab).

## Testing

- Unit tests (pure functions): `commentMoment` (first hole, mid-round, start on hole 10, all scored, final, saved);
  graph points and the color split at even; which comments show at each stop; which stops exist.
- `npm run typecheck` and `npm test` in `mobile/`; the website's own type-check and tests for the server change.
- Server with the SQL not run: comments still load and send.
- Not phone-checked until the owner checks it in TestFlight.

## Order to ship

1. Owner runs the SQL file in Supabase.
2. Website deploy (server stamps and returns the tags).
3. App build to TestFlight.

Steps 1 and 2 can go in either order because the server tolerates the missing columns.

## Builder's calls (not the owner's; flag if wrong)

- Two columns (`phase` + `hole`) rather than one packed text value.
- The tag is the real hole number; graph position is play order.
- One avatar + count per hole on the line.
- The tag is the hole after the last scored hole in play order (a skipped hole does not freeze the tags).
- Pars not known (`parsKnown === false`): no Round tab, the page opens on `All`; tags still show.
- The `Post` stop shows when the round is final **or** any post-round comment exists.
- Post-round tab always visible; Pre-round hidden when empty.
- Sending a comment jumps the drag line to the far right.
- The match-box "N COMMENTS" row on the trip Golf tab is untouched.

## Follow-up job (not this build)

Comments on upcoming tee times (scheduled Play rounds, trip rounds): where the box goes, who may comment before the
start, and stamping `'pre'`. When that ships, the Pre-round tab appears with no further work here.
