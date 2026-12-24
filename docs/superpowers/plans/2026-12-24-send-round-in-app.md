# Send a Round in the App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A paper-plane button on the round sheet's Comments row sends the round to people in Messages as a round card, with a count of how many different people it's been sent to.

**Architecture:** One SQL file adds round cards to `dm_messages`, a `round_sends` table for the count, and `dm_post_round` (modeled on `dm_send` + `dm_post_invite`). The round rules live next to likes/follows (`roundSocialCore.ts` gains `send` and a `sends` count). The app adds the plane + count to `RoundTopBar.tsx`, a multi-select `SendRoundSheet`, and a `RoundCard` in `ChatView`.

**Tech Stack:** Supabase SQL (plpgsql, service role), Next.js API route, Expo / React Native, `tsx --test`.

**Spec:** `docs/superpowers/specs/2026-12-24-send-round-in-app-design.md` (+ the Part 1 spec it extends: `docs/superpowers/specs/2026-12-23-round-sheet-share-follow-like-design.md`).

## Global Constraints

- Row order: `Comments N ........ Follow N   ♥ N   ✈ N   [Share]` — plane (SF Symbol `paperplane`) left of the outside Share; its count uses `styles.count`, 0 shows "0".
- Send to anyone I have a chat with plus my friends; blocked either way never listed or sent.
- Each recipient must be allowed to see the round (`canWatch` for THEM + round not Private); others are left out and the toast says how many.
- Count = distinct recipients per (round key, golfer). Everyone who can see the round sees it.
- Max 20 people per send. The golfer may send their own round.
- No push notifications in this part.
- Non-friends follow the Messages request rule (lands in their Requests), same as `dm_send`.
- Spectral, 16px gutter, no "·", fixed layout, toasts not alerts, light haptic on Send.

## Review Focus

1. **Recipient who can't watch** (Private profile, not their friend): never gets a card; toast "Sent to N. 1 couldn't see this round." Test in Task 2.
2. **Same person twice:** count stays the same; they still get the second card. Test in Task 2 (distinct count) + SQL unique index.
3. **Saved round after the day:** card shows FINAL with the saved total. Test in Task 2 (`roundCardFrom` saved).
4. **Chat list preview** for a round message isn't "Sent you an invite": `dm_list` says "Sent you a round" / "You sent a round". SQL in Task 1.
5. **Old app builds** get a message with `text: null` and no invite: ChatView must not crash; new field is optional. Task 4 renders nothing extra when `round` is missing.

---

### Task 1: SQL

**Files:** Create `supabase/send_round_in_app.sql` (header: NOT run, safe twice, prerequisites `direct_messages.sql`, `invites_cleanup.sql`, `round_follows_likes.sql`; undo block).

- [ ] **Step 1: Write it:**
  - `alter table dm_messages add column if not exists round_player uuid references profiles(id) on delete cascade, add column if not exists round_key text check (round_key is null or char_length(round_key) between 3 and 200), add column if not exists round_card jsonb;`
  - Replace the body-xor-invite check: `alter table dm_messages drop constraint if exists dm_messages_check; alter table dm_messages drop constraint if exists dm_messages_one_kind; alter table dm_messages add constraint dm_messages_one_kind check (num_nonnulls(body, invite_kind, round_key) = 1);` (comment: the unnamed check from direct_messages.sql is `dm_messages_check`).
  - `round_sends (round_key text, player uuid → profiles, sender uuid → profiles, recipient uuid → profiles, created_at)`, unique `(round_key, player, recipient)`, RLS on, revoke from anon/authenticated.
  - `dm_post_round(p_me uuid, p_to uuid, p_player uuid, p_key text, p_card jsonb) returns void`: same guards as `dm_send` (not me, `dm_profile_ok` both, `profile_blocked_either`, I'm not in an un-accepted request with them, 30/min rate limit, 20/day new-request limit), then the same thread + member-state updates as `dm_send`, insert `(thread_id, sender, round_player, round_key, round_card)`, bump `last_message_at`, `insert into round_sends ... on conflict do nothing`.
  - Redefine `dm_message_json` = the `invites_cleanup.sql` version + `'round', m.round_card`.
  - Redefine `dm_list` = the `direct_messages.sql` version with `lastText` = `coalesce(last.body, case when last.round_key is not null then (case when last.sender = p_me then 'You sent a round' else 'Sent you a round' end) when last.sender = p_me then 'You sent an invite' else 'Sent you an invite' end)`.
  - Revoke/grant block for `dm_post_round(uuid, uuid, uuid, text, jsonb)`, `dm_message_json(uuid, dm_messages)`, `dm_list(uuid, text)` (service_role only).
- [ ] **Step 2:** Re-read both redefined functions against their latest versions (`grep -n "create or replace function public.dm_list\|dm_message_json" supabase/*.sql`) — nothing dropped.

### Task 2: Send rules (server)

**Files:**
- Create `lib/platform/roundSend.ts` + `roundSend.test.ts`
- Modify `lib/platform/roundSocial.ts` (add `sends: number` to `RoundSocial` and `SIGNED_OUT_SOCIAL`), `lib/platform/roundSocialCore.ts`, `lib/platform/roundSocialServer.ts`, `lib/platform/roundSocialServer.test.ts`, `app/api/app/live-rounds/[profileId]/social/route.ts`, `lib/platform/directMessages.ts`

**Interfaces:**
- Produces (`roundSend.ts`):
  - `type DmRoundCard = { key: string; player: { id: string; name: string; username: string | null; photoUrl: string | null }; course: string; total: number | null; toPar: number | null; thru: number; status: "live" | "final" }`
  - `SEND_MAX = 20`
  - `parseRecipients(value: unknown, me: string): string[] | null` — array of UUIDs, de-duplicated, me removed, 1..20 after that, else null.
  - `roundCardFrom(input: { key: string; player: DmRoundCard["player"]; live: { course: string; holes: { strokes: number | null; par: number | null }[]; status: "live" | "final" } | null; saved: { course_name: string; total: number; holes: { par?: number | null }[] } | null }): DmRoundCard | null` — live wins; total = sum of played strokes, toPar = total − par of played holes (null if any played hole has no par), thru = holes with strokes; saved → status final, thru 18 or holes length, toPar = total − sum(par) when all pars known. Course name through the existing short-course-name helper the round sheet uses (builder: `grep -rn "shortCourse" lib/platform | head -1`).
  - `sentToast(sent: number, leftOut: number): string` → "Sent" / "Sent to 3" / "Sent to 2. 1 couldn't see this round." / "They can't see this round."
- `directMessages.ts`: `DmMessage` gains `round?: DmRoundCard | null`.
- `roundSocialCore.ts`: deps gain `postRound(sender, to, player, key, card): Promise<"ok" | "refused" | "failed">` and `roundCard(playerId, canonicalKey): Promise<DmRoundCard | null>`; store gains `"sends"` in `count` (table `round_sends`, person column `recipient`). New `send(viewerId, playerId, key, to: string[]): Promise<SocialResult<{ sent: number; leftOut: number; social: RoundSocial }>>`: `access()` as today (sender must see it; golfer allowed), then each recipient: skip if `!canWatch(await canWatchFacts(recipient, playerId))` (golfer as recipient is fine) → leftOut; else `postRound` ("refused" also counts as leftOut). `state()` adds `sends`.
- Route: POST `{ key, action: "send", to: string[] }` → `{ ok, data: { sent, leftOut, social } }`; `parseSocialAction` stays for the other four; "send" handled before it. 400 when `parseRecipients` is null.

- [ ] **Step 1: Failing tests** — `roundSend.test.ts`: `parseRecipients` (dupes removed, me removed, 21 → null, non-UUID → null, empty → null); `roundCardFrom` live (strokes 4,5,3 on pars 4,4,3 → total 12, toPar +1, thru 3, live), saved (total 76 with 18 pars summing 72 → +4, final, thru 18), live beats saved; `sentToast` four cases. `roundSocialServer.test.ts`: "send skips people who can't watch" (one Private-not-friend recipient → sent 1, leftOut 1, that person got no `postRound` call); "sending twice to the same person counts once" (sends stays 1); "a Private round can't be sent" (refused); "signed out can't send".
- [ ] **Step 2:** `npx tsx --test lib/platform/roundSend.test.ts lib/platform/roundSocialServer.test.ts` → FAIL.
- [ ] **Step 3:** Implement. `roundSocialServer.ts`: `postRound` = `rpc("dm_post_round", ...)` mapping `42501`/`22023` → "refused"; `roundCard` = live round from `loadPlayerLiveRound` when its key matches, else the `player_rounds` row (`course_name, total, holes`) from `savedRoundForKey(...).id`, plus the golfer's profile (same columns as `store.people`).
- [ ] **Step 4:** Same tests → PASS; `npm test` (root) → no new failures vs before (list the known unrelated ones by name); `npx tsc --noEmit` root → no errors in touched files.

### Task 3: App send + count

**Files:** Modify `mobile/src/lib/useRoundSocial.ts` (add `send(to: string[]): Promise<boolean>` — POST action "send", on ok set `social` from reply + light haptic + `showToast(sentToast(...))`; on fail toast server error), `mobile/src/lib/mockLiveRoundServer.ts` (+ test: "sim social: send counts distinct people").

- [ ] **Step 1:** Failing mock test: POST send to `[a, b]` → sends +2, again to `[a]` → unchanged.
- [ ] **Step 2:** Run → FAIL. **Step 3:** implement mock + hook. **Step 4:** `cd mobile && npx tsx --test src/lib/mockLiveRoundServer.test.ts` → PASS; typecheck clean for touched files.

### Task 4: UI — plane, picker, round card

**Files:**
- Create `mobile/src/components/friends/SendRoundSheet.tsx`, `mobile/src/components/messages/RoundCard.tsx`
- Modify `mobile/src/components/friends/RoundTopBar.tsx`, `mobile/src/components/messages/ChatView.tsx`

- `RoundTopBar`: after `like`, a `pair` with `paperplane` (21pt, white) + `count(ready.sends)`; tap opens `SendRoundSheet` as the inner sheet (same `open` state, new value `{ list: "send" }`); Share stays last. Plane hidden when `social` is "off" (same as like).
- `SendRoundSheet({ onSend, onClose })`: SlideUp; standard search look on top; loads `/api/app/messages?box=inbox` (Recent = `threads[].other`) and `/api/app/profile?view=friends` (Friends minus anyone in Recent); filter both by name/@username; rows = 40px Avatar, name, @username, a check circle; tap toggles (max 20 → toast "Up to 20 at a time"); Send button bottom, full width, disabled with none picked, shows "Send" / "Send to 3"; busy while sending; closes on success.
- `RoundCard({ card, fromMe })`: same size/radius as the invite card bubble; avatar + name, short course, `38 (+2)` or `38 (+2) thru 9` (use the app's to-par label helper so E shows as E), LIVE red / FINAL gold tag. Tap: live → `/profile/<username>/live`; final → `/profile/<username>` (Ruling: no saved-round deep link exists; one extra tap). No username → not pressable.
- `ChatView`: `m.round ? <RoundCard ...> : m.invite && renderInvite ? ... : bubble`. Report long-press on others' round cards same as text.

- [ ] **Step 1:** Build. **Step 2:** `cd mobile && npm run typecheck` → no errors in touched files; `npm test` → PASS.

### Task 5: Simulator

**Files:** Modify `mobile/src/app/dev/live-round.tsx`, `mobile/src/lib/mockLiveRoundServer.ts`.

- [ ] Add "Sends" control (0 / 3 / 1.2K) feeding `social.sends`; mock answers `/api/app/messages?box=inbox` + `/api/app/profile?view=friends` with 3 made-up chats + 5 friends ONLY while the sim is open (else null as today); one made-up friend is "can't see" so the left-out toast shows. Typecheck + `npm test` PASS.

### Owner steps after this plan
1. Run `supabase/send_round_in_app.sql` in Supabase → SQL Editor.
2. Deploy the website, then a TestFlight build.
