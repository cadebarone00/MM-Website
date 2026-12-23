**Side:** App (Expo `mobile/`) + Server (website API routes, push senders, one SQL file)

# Round sheet: Share, Follow Round, Like, and round alerts (2026-12-23) — APPROVED 2026-12-23

## Why

The owner wants a round to feel social, Instagram-style but Balata's own flair. Anyone looking at a round can share it,
like it, and (while it's being played) follow it to get play-by-play alerts. The golfer sees who's following and who
liked it, and gets grouped updates about that attention. Special rounds (59 Watch, PR Watch) should reach everyone who
cares: friends, trip / tourney / league mates, and followers.

## Goals

1. A top bar on every round sheet (live and saved) with Like, Follow / Followers / Followed, Share, and (own round) the gear.
2. Follow Round: watchers follow a live or pre-round round and get follower alerts; it ends when the card is submitted.
3. Like: anyone can like any round, live or saved; count + who liked.
4. Round alerts: 59 Watch and PR Watch to everyone, plus follower-only play-by-play.
5. The golfer gets grouped alerts about new followers and likes.

## Non-goals

- No change to emoji reactions or comments (they stay as they are; Like is separate).
- No change to the existing "teed off" / "carded a 76" friend alerts' wording or audience.
- No website version of the top bar (app-first). The share link opens what already exists.

## Anti-goals (would be a failure even if it works)

- A follower's phone buzzing every hole for an ordinary round.
- Sending anything about a Private round.
- The same person getting the same alert two or three times because they're a friend AND a follower AND a trip mate.
- The golfer getting one push per like or per follower.
- Layout shifting when buttons appear or disappear (fixed layout rule).

## Part 1: The top bar

### What each person sees (owner's layout)

```
Player's own round, live or pre-round:
  [♥ 12]              [Followers 8] [Share] [⚙]

Player's own round, after submit:
  [♥ 12]               [Followed 8] [Share] [⚙]

Watcher, live or pre-round:
  [♥ 12]           [Follow Round 8] [Share]

Watcher, after submit:
  [♥ 12]               [Followed 8] [Share]
```

- **Like (♥):** left side, everyone (including the player; the player can't like their own round, they see the count).
  Tap = like / unlike, the heart fills with color. Tap the number = "Liked by" list. Likes stay on the round forever
  (live round's likes carry to its saved round, the same way comments do: same round key).
- **Follow Round:** watchers only, only while the round is pre-round or live. Tap = follow; tap again = unfollow
  (button shows "Following"). The number = how many follow; tap the number = "Followers" list.
- **Followers N (player, live):** the count + list, no button.
- **Followed N (everyone, after submit):** the list stays on the round for good. A person who followed can open it and
  remove themselves. Nobody can follow after submit. Each person in the list shown with the standard avatar
  (gold-ring initials / photo) + name.
- **Share:** everyone, always. Uses the existing `shareLink` + `SHARE_ICON` (one Apple Share button, no Copy). Live
  round link = `/profile/<username>/live`; saved round link = whatever the saved round page uses today (builder: check
  the saved round has a shareable link; if not, the player's profile link).
- **Gear:** player only, same gear as today, rightmost.
- When the slim scrolled bar shows (owner 2026-12-19: gear hides when compact), the whole top bar hides the same way.
- "Pre-round" = the round exists and is visible to watchers but no hole has a score yet (the Start Round page / a
  scheduled round for today). Builder: use whatever state the live round read already has for "started, no scores";
  if watchers can't see a round before hole 1 today, Follow simply appears from the first score.
- Private round: watchers can't see it, so no bar. The player still sees their own bar.
- Followers / likes lists are slide-ups opened INSIDE the round sheet (iOS can't show a second pop-up beside one).
- Lists follow blocks: blocked people don't appear and can't like / follow.

### Data (one new SQL file, `supabase/round_follows_likes.sql`, owner runs it)

- A Follow and a Like are for ONE golfer's round, never the whole group (my call: the sheet is one person's round).
  `roundKey` (`kind:sourceId`) can be shared by every golfer in a trip / league round, so every key below is
  (round key, golfer profile id).
- `round_follows`: round key, golfer profile id, follower profile id, created_at, `ended_at` (set on submit).
  Unique (round key, golfer, follower). Removing yourself after = delete the row.
- `round_likes`: round key, golfer profile id, liker profile id, created_at. Unique (round key, golfer, liker).
- Account required for both (like Balata Live Follow). Signed out → "Create an account to follow" / "...to like".
- RLS on, all access through API routes with the service role (same pattern as live_follows).

## Part 2: Round alerts

All alerts are checked right after each hole's score is saved, using the same "after the reply" + once-only claim
pattern as the existing friend-round pushes (`lib/notifications/friendRoundPushes.ts`). Those today only fire on
start and submit, so this needs a NEW per-hole hook in every route that saves a hole score (Play, Trip incl. a
scorekeeper scoring a group, Tourney, League). A timer sweep was rejected: up to 5 minutes late is bad for "he just eagled".

- Editing a past hole (e.g. trips `scoring/corrections`) never sends alerts (my call: stale corrections shouldn't buzz people).
- Several holes saved at once (a scorekeeper catching up 1 to 9): ONE check after the batch, newest news only (owner
  2026-12-23). Watches, the turn, hot / struggling judge the card as it now stands; big plays (streak, eagle, ace) only
  count if they're on the newest hole saved. No burst of stale alerts.

### Finished alert, one per person (my call)

- A follower (friend or not) gets the follower version (with the scoring-average line) under "Rounds I follow".
- A friend who isn't following gets the existing friend alert, unchanged, under "Friends' rounds".
- Never both.

Applies to every round kind that already sends friend-round alerts (Play, Trip, Tourney, League). 18-hole rounds only
for 59 / PR Watch, hot / struggling and the turn. Private round = nothing to anyone.

### Who gets what

| Alert | Followers | Friends | Trip / Tourney / League mates |
|---|---|---|---|
| 59 Watch, PR Watch (start, last-5 updates, close call) | ✅ | ✅ | ✅ |
| Birdie streak, eagle, ace / albatross | ✅ | | |
| The turn | ✅ | | |
| Running hot, struggling | ✅ | | |
| Finished (existing friend alert, plus average line) | ✅ (new) | ✅ (existing) | (existing trip alerts unchanged) |

- One copy per person per moment, even if they're in several groups.
- The golfer never gets alerts about their own round.
- Switches: friends → existing "Friends' rounds"; event mates → the existing event golf switch ("Round updates",
  `scoresPosted`); followers → a new "Rounds I follow" switch (my call: following is opt-in, but they still need an off).

### The pace formula (59 Watch, PR Watch)

`on pace for = course par + round((to-par so far ÷ holes played) × 18)`

Owner's example on a par 72: thru 7 at −5 → pace 59 (on). Par on 8 → thru 8 at −5 → 61 (off). Three birdies → thru
11 at −8 → 59 (on).

- Starts only after 6 holes played (12 or fewer left).
- **59 Watch:** on pace for 59 or better.
- **PR Watch:** on pace to BEAT their personal best 18-hole score, in STROKES (owner 2026-12-23: best of 71 = beat 71,
  whatever today's par). Uses `best` in `lib/insights/stats.ts`. Needs at least 5 saved 18-hole rounds.
- Both true → only 59 Watch sends.

### When they send (owner)

- **Holes 6 to 13:** one alert when they first get on watch. Dropping off and back on in this stretch = silent.
- **Holes 14 to 18:** first getting on watch here sends the start alert; every hole they're still on watch sends an
  update; dropping off sends one "close call" alert, then that watch is done for the round.
- Dropping off before 14 = silent (not "close").
- Making it shows in the finish alert.

### Wording (owner style: 38 (+2); "scoring average", never "usually shoots")

Drafts; the owner approves final wording in `lib/notifications/catalog.ts` (`approved: false` until then).

- 59 Watch start: "59 WATCH" / "Cam is −8 thru 11"
- 59 Watch update: "Still on 59 Watch" / "Cam is −10 thru 15"
- 59 close call: "So close" / "A bogey on 17 ends Cam's 59 Watch at −11"
- PR Watch start: "PR WATCH" / "Cam is on pace to beat his best of 71"
- PR update / close call: same shape as 59
- Birdie streak: "Back-to-back birdies" / "Cam birdies 6 and 7" (then "Three straight" etc., one per extra birdie)
- Eagle: "EAGLE" / "Cam makes 3 on the par-5 12th"
- Ace / albatross: "HOLE IN ONE" / "Cam aces the 8th" (always sends)
- Turn: "Cam makes the turn at 38 (+2)"
- Hot: "Cam is −1 thru 10" / "His scoring average is 79"
- Struggling: "Cam is +5 thru 7" / "His scoring average is 75"
- Finished (followers + added average line): "Cam signs for 74 (+2)" / "His scoring average is 75";
  59: "Cam shoots 59 (−13)"; PR: "New PR. Cam shoots 70, beating his best of 71"

Pronouns: wording must not guess he/she. Use the name again or "their" (e.g. "Cam is on pace to beat their best of 71"
or "on pace for a new best (71)"). Owner picks.

### Hot / struggling (follower-only)

- Compare TO PAR (my call, so a par 70 doesn't fake "hot"): their average score to par (from their saved 18-hole
  rounds' own pars) ÷ 18 × holes played, against today's to-par so far. Builder: stats.ts only has raw totals, so add an
  average-to-par next to it. The alert still shows the raw number ("His scoring average is 75").
- Hot = 3+ shots better than that pace; struggling = 3+ shots worse. Each at most once per round.
- Struggling never sends on holes 16 to 18.
- Needs a scoring average (at least 5 saved 18-hole rounds, my call, same bar as PR Watch).
- **Player switch:** "Struggling alerts" in the round gear, default ON (owner OK'd send + switch).

### Pacing

- Each follower-only type at most once per round, except birdie streak (one per extra birdie in the streak), eagle and
  ace (every time).
- Turn, hot and struggling: if one would send within 2 holes of another follower alert, it waits for the next hole
  (my call: roughly no more than 1 every 3 holes outside big plays and watches).

### Where scores come from

- Scoring average and personal best: the same numbers the profile shows (`lib/insights/stats.ts` `scoringAverage`
  and `best`, 18-hole rounds), plus the new average-to-par above.
- Pre-round: the live read only has "live" and "final" today, so Follow appears from the first score saved.
- Course par per hole: the round's pars (already on the live round read).

## Part 3: The golfer's grouped alerts

- Like the existing reactions/comments summary (`engagementSummary`): sent after it's gone quiet, not per event.
- "8 people are following your round" (while live), "Your round got 12 likes" (live or saved).
- During the round: folded into the existing summary timing (45+ min apart, at most 3). After: likes on a saved round
  grouped at most once a day (my call).
- Switch: existing "Reactions & comments" (`liveEngagement`).
- Tap opens their own round.

## Simulator

Every new state gets a sim control (owner rule): Building blocks → Friends' live rounds → add top bar states (own live,
own saved, watcher live / pre-round / saved, following, not following, liked, lists open, signed out), and a
notifications sim that plays a scripted 18 holes and shows which alerts fire on which hole (59 Watch example from this
spec).

## Done looks like

- The top bar shows exactly the layouts above on live and saved round sheets, in the app, with no layout shifting.
- Follow / unfollow / remove-yourself-after and like / unlike work and survive closing the app.
- The owner's 59 Watch example (7 / 8 / 11) produces on / off / on in a test of the pace formula.
- A scripted round in the sim fires the right alerts on the right holes, once each, one copy per person.
- Private rounds send nothing. Struggling switch off = no struggling alert.
- Tests pass (`npm test` for the pace + alert rules), app type-checks.

## Approaches considered

- **Check after each save (picked):** instant, reuses the existing once-only claim. Costs a little work per save;
  keep it cheap by doing nothing when the round has no friends, followers or event mates.
- **5-minute timer sweep:** cheaper per save, but alerts land up to 5 minutes late. Rejected.

## Left to the builder

- Exact button sizes / spacing (match the existing gear and Balata Live Follow pill; Spectral; 16px gutter).
- Whether "Followers" / "Followed" are one pill with the count or a label + count.
- Exact claim table shape for the new alert dedupe (extend `claim_friend_round_push` events or a new table).

## Order to build

Part 1 → Part 2 → Part 3, each one its own plan and owner check.
