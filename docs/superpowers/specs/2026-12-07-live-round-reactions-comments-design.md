# Live round reactions + comments

**Side:** App (+ Server + one SQL file)
**Status:** APPROVED 2026-12-07; BUILT 2026-12-07 (uncommitted, not phone-checked); `supabase/live_round_engagement.sql` RUN in prod 2026-12-07.
**Not built yet:** §5's saved-round page (showing the comments + reactions from the profile's Rounds after the round). The
data already stays attached to the round key; showing it on a saved round needs that page to know its live round key.
**Builds on:** `2026-12-07-live-round-profile-and-app-balata-live-design.md` (the live round sheet), friends live rounds.

## 1. What and why

People watching a live round can react with emojis (like Sleeper) and leave comments. Reactions sit on the scorecard and on
each stat row; comments get their own short box. They stay attached to the round afterwards. The golfer isn't interrupted
on the course: they get a bundled summary at natural moments, never a push per comment.

## 2. Who can react / comment (owner 2026-12-07)

Profiles keep their two levels. A new per-player setting: **Live reactions & comments**.

| Profile | Starts as | Can switch to |
|---|---|---|
| Public | Everyone (anyone who may watch the round) | Friends only, Off |
| Private (friends can watch) | Friends only | Off (never Everyone) |

Off = the comments box and every reaction spot are gone from the sheet. Only people who may watch the round at all can
see or add reactions / comments. Blocked people never can (either direction). The golfer always sees their own.

## 3. On the live round sheet (top to bottom)

1. Top profile snapshot (unchanged).
2. **Comments box (new, short):** the newest 1–2 comments (name, text, time) and a "Say something…" line. Tap → the full
   thread in a slide-up (newest at the bottom, 280 characters max, the golfer can delete any comment, everyone can delete
   their own, report like Messages).
3. **Scorecard (a little taller):** bottom right, under holes 15–TOT, the round's reaction spot.
4. **Each stat row** (Play "{Name}'s Stats" and the event stats): a small reaction spot between the stat name and Overall.

**A reaction spot** shows the top emojis + total count; tap → the row of 6: **🔥 👏 🤩 😭 😰 😬**. One reaction per person per
spot (tap another to change it, tap the same to remove it). Updates with the sheet's few-second refresh.

## 4. The golfer's bundled summary (push)

Never a push per reaction or comment. A summary goes out when:
- there's new activity since the last summary (at least 1 comment or 3 reactions), **and**
- it's gone quiet: no new activity for ~10 minutes (a burst after a birdie becomes one push), **and**
- at least 45 minutes since their last summary, at most 3 during the round.
- **Final wrap-up** after they submit, with anything not yet summarized: "12 reactions and 4 comments on your round".

Words (3 versions, owner can change): "Your round is getting love 🔥" / "{Count} reactions and {Comments} comments · tap to
see"… Under a new Settings → Notifications switch **Reactions & comments**. The 5-minute timer checks the rules.
Tap → their own live round sheet (or the saved round after it's over).

## 5. After the round

Reactions and comments stay attached to the round: visible on the live sheet while it shows Final, and later from the
profile's Rounds (the saved round's page gets the same comments box + reaction spots, read only for reactions once the
round is saved, comments still open to the same people). Deleting the round deletes them.

## 5b. Round posts: the live page IS the round page (owner 2026-12-07, approved in chat)

- Tapping any round in anyone's profile → Rounds opens the live round sheet (trip-card look, scorecard, stats, comments,
  reactions), marked FINAL with its date. It **replaces** the old plain round pop-up. Like an Instagram post.
- **Every** round gets it (owner): imported / older rounds start with no comments; rounds that were live keep everything
  people added while they played (saved Tourney / League rounds share the live id; Trip rounds match by round number;
  Play rounds by the round id inside the saved id; anything else gets its own `saved:<round id>` key).
- **On / off:** Golf Settings default (on) → Start Round switch for that round; afterwards the owner can flip it on the
  round page. **Who:** Edit profile (Everyone / Friends only; Private profile = Friends only).
- **Private round** (owner): only the owner sees it (and its comments); it still counts for their stats and handicap.
- Owner controls on their own round page: Private round, Comments & reactions; moderation as before (delete / report).
- Data: `supabase/round_posts.sql` adds `player_rounds.round_private` and `player_rounds.engagement_off` (NOT run yet).
- BUILT 2026-12-07: `lib/platform/roundPostsServer.ts`, `GET/PATCH /api/app/rounds/<id>/post`, SavedRoundSheet (Profile → Rounds),
  Golf Settings "Comments & reactions" + Start Round switch (`engagement` on the round setup). Still on the old pop-up: the Activity screen's round.

## 6. Data (one new SQL file, owner runs it in Supabase)

- `live_round_reactions`: round key (kind + source id + player), target (`card` or `stat:<id>`), reactor, emoji (one of the
  6), time. One row per round + target + reactor.
- `live_round_comments`: round key, author, text (1–280), time, deleted flag.
- `live_round_engagement_pushes`: what the summary already covered (dedupe + "at most 3").
- Profile setting column `live_engagement` (`everyone` / `friends` / `off`, defaults by profile level).
- Functions that check who may read / write (same watch rules + blocks + the setting), service role only.
- Saved rounds link back to their live round key so the comments follow the round.

## 7. Server / App

- `GET/POST /api/app/live-rounds/<profileId>/engagement`: read reactions + comments; react / unreact / comment / delete /
  report. The live round reply says whether engagement is on and visible to this viewer.
- Settings → Privacy: "Live reactions & comments" (Everyone / Friends only / Off; Everyone hidden for Private profiles).
- Sheet pieces: CommentsBox, ReactionSpot, comment thread slide-up.

## 8. Simulators (real screens, full screen)

Live round simulator: Engagement Everyone / Friends / Off, sample comments + reactions, tap to react / comment (pretend
server keeps them in memory), golfer's own view (delete), and a pretend summary push preview.

## 9. Must never happen

- Someone who can't watch the round (or is blocked) sees or adds reactions / comments.
- A Private profile's round open to Everyone.
- The golfer gets a push for every reaction or comment.

## 10. Done

SQL file written (owner runs it), endpoints + rules with tests (each row of §2, blocks, Off), sheet pieces on the real
screens, summary timing tested (quiet gap, 45 min, max 3, final), simulator shows every state, both type checks clean.
