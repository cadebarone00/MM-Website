**Side:** App (Expo `mobile/`) + Server (website API + one SQL file)

# Send a round in the app (paper plane) (2026-12-24) — APPROVED 2026-12-24

Part of the round sheet top bar (docs/superpowers/specs/2026-12-23-round-sheet-share-follow-like-design.md).

## Why

Share (Apple share sheet) sends a round OUTSIDE Balata. The owner wants an Instagram-style "send" for INSIDE Balata:
send a round to people in Messages, and show how many people it's been sent to.

## Owner decisions (2026-12-24)

- Row order on the Comments line: `Comments N ........ Follow N   ♥ N   ✈ N   [Share]` (owner: outside Share to the RIGHT of the plane). Share = outside the app; the
  paper plane (SF Symbol `paperplane`) = Messages, with its count, same number style as the others (0 shows as 0).
- Send to **anyone you have a chat with, plus your friends**.
- **Everyone** who can see the round sees the send count (like likes).
- The golfer's "your round was sent" notification waits for Part 3 (grouped updates). Nothing pushes in this part.

## How it works

1. Tap the plane → an 85% slide-up opened inside the round sheet: search box on top (standard search look), then
   "Recent" (my chats, newest first) and "Friends" (friends not already in Recent), one row each: avatar, name,
   @username, a round check circle. Pick one or more, tap **Send** (bottom, disabled until someone is picked).
2. Each person gets a **round card** in our chat: the golfer's photo + name, course (short name), score + to par
   (`38 (+2)` style, "thru 9" while live), LIVE (red) or FINAL (gold). Tapping it opens that round sheet
   (live → `/profile/<username>/live`, saved → the saved round). Same card look/size as the invite card.
3. The count = how many **different people** the round has been sent to (sending it to Cam twice counts once).
   Counted per golfer's round (same round key rules as likes).
4. After sending: light haptic, toast "Sent", the count goes up.

## Rules

- Same access as likes: you can only send a round you're allowed to see; Private round → no plane.
- **Each person you send to must be allowed to see the round too.** If not (Private profile, not their friend, or
  blocked), they're left out and the toast says so ("Sent to 2. Cam's rounds are private to 1 person"). The card holds
  a snapshot (name, course, score), so it must never reach someone who can't watch.
- Sending to someone who isn't a friend follows the normal Messages rule (it lands in their Requests).
- Blocked either way → not in the picker.
- Account required. Max 20 people per send (anti-spam, my call).
- The golfer CAN send their own round (count includes it). My call: it's how people show off a round.

## Data (one SQL file, owner runs it)

- `dm_messages` gets `round_player uuid`, `round_key text`, `round_card jsonb` (the snapshot), and the "exactly one of
  body / invite / round" check is updated.
- `round_sends (round_key, player, sender, recipient, created_at)`, unique (round_key, player, recipient), for the count.
- A `dm_post_round` function like `dm_post_invite` (finds or makes the thread, posts the card, records the send).

## Done looks like

- Plane + count on the row; picker sends to several people; each sees the round card in the chat; tap opens the round.
- Count = distinct people; a Private round can't be sent; a recipient who can't watch is left out.
- Simulator: plane states (0 / some sends, picker with recent + friends, sent toast, someone left out).
- Tests for the send rules (who's allowed, distinct count, max 20) pass; app type-checks.
