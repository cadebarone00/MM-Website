# Predict Notifications, Part 1 (pick-triggered) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The notifications that a single pick sets off: #4 Bets Against You (grouped, 15 min), #6 Underdog Love, #17 Copycat, #20 Big Pick, #21 Bold / Join Pick, plus the 3-an-hour cap. Tail is retired (Big Pick replaces it).

**Architecture:** Who gets what is a pure, tested function in `lib/platform/predictBetPushes.ts` (it already plans whale / challenge / tail). The predict-book route passes the bought price, payout and coins before the pick into `pushPredictBet` (lib/notifications/predictPushes.ts), which sends after the reply. "Bets against you" are not sent at once: each one is added to an open 15-minute window row (new table, one atomic RPC), and the existing 5-minute reminders timer claims closed windows and sends one message each.

**Tech Stack:** Next.js route handlers, TypeScript, Supabase (service role + SQL file run by hand), Expo push via `sendPush`, `tsx --test`.

**Spec:** project_specs.md → "Predict notifications, round 2" (APPROVED 2026-12-21), rows #4, #6, #17, #20, #21 and "Rules for all of them".

**Not in this plan (later parts):** price-move types (#1, #2, #3, #5, #8, #9, #14), results types (#10, #11, #12, #13, #18, #19), timed types (#15, #16).

## Global Constraints

- Coins only, never money/betting words (memory: Predict is not betting).
- Never sent to the bettor about their own pick.
- Max 3 Predict notifications per person per hour; extras are dropped, not queued. A grouped Bets Against You counts as 1.
- Each send goes out once (claim in `push_reminders_sent`, key ≤ 200 chars) so two servers can't both send it.
- Parlays and sells send nothing (unchanged).
- Recipients = trip members with a profile id who are accepted or organizer (same filter as today's `pushPredictBet`), matched by trip display name.
- Server time is scarce (Vercel CPU went over 2026-12-16): no reading every wallet on the 5-minute timer; per-pick work stays one or two small queries.
- Numbers: Big Pick = spend ≥ 25% of `STARTING_COINS` (1,000 → 250) AND ≥ 25% of the bettor's free coins right before the pick. Bold Pick = spend ≥ 50 at a bought price ≤ 0.15. Bets Against You = spend ≥ 50. Underdog = spend ≥ 50 at price ≤ 0.20. Copycat = 3 other people take the same side within 1 hour after the first. Whale stays 200+.
- Big and Bold on one pick → only Bold. Whale and Underdog on one pick → only Whale.

## Review Focus

1. Two picks against the same player land at the same instant → still one window, one message (Task 3 SQL test, Task 4 assertion on the RPC call).
2. A pick lands after the window's 15 minutes but before the timer runs → it joins that window, not lost and not a second message (Task 3 SQL: the open row is any unsent row).
3. A rich bettor (4,000 coins) betting 300 → no Big Pick; a poor bettor (300 coins) betting 249 → no Big Pick (Task 1 tests).
4. The player a pick is about isn't on the trip by that name (renamed, missing odds snapshot) → nothing sent for that player, nothing crashes (Task 1 `about` null case, Task 4 `idOf` null).
5. A person already at 3 this hour → the 4th is dropped and not sent later (Task 2 test).

---

### Task 1: The rules (pure)

**Files:**
- Modify: `lib/platform/predictBetPushes.ts`
- Test: `lib/platform/predictBetPushes.test.ts`

**Interfaces:**
- Consumes: `betAbout`, `worseForMe` (lib/platform/predictSelf.ts), `STARTING_COINS` (lib/platform/predictBook.ts).
- Produces:
  - `plannedBetPushes(input: { key; outcome; spend; bettor; outcomes?; baseOutcomes?; price: number; payout: number; coinsBefore: number }): PlannedBetPushes`
  - `PlannedBetPushes = { whale?; challenge?; bigPick?: { skip: string[] }; boldPick?: { payout: number }; against?: { to: string; words: string }; underdog?: { to: string; pick: string } }` (`tail` removed; `skip` = names that must not get it besides the bettor).
  - `againstSummary(picks: { bettor: string; words: string; coins: number }[]): { title: string; body: string }`
  - `copycatOf(log: { profileId: string; at: number }[], now: number): { profileId: string; at: number } | null` — `log` = bets on one key + outcome.
  - Constants `BIG_SHARE = 0.25`, `BOLD_PRICE = 0.15`, `BOLD_COINS = 50`, `AGAINST_COINS = 50`, `UNDERDOG_PRICE = 0.2`, `COPYCAT_PEOPLE = 3`, `COPYCAT_MS = 3_600_000`.

- [ ] **Step 1: Write the failing tests** (add to the test file; keep the existing whale/challenge tests, delete the two tail assertions)

```ts
const base = { key: "roundScore:1:Pete:79.5", outcome: 0, bettor: "Cam", outcomes: ["Pete over 79.5", "Pete under 79.5"] };
test("Big Pick: 25% of starting coins AND 25% of the bettor's coins before the pick", () => {
  assert.ok(plannedBetPushes({ ...base, spend: 250, price: 0.5, payout: 500, coinsBefore: 1000 }).bigPick);
  assert.equal(plannedBetPushes({ ...base, spend: 249, price: 0.5, payout: 498, coinsBefore: 300 }).bigPick, undefined, "under 250");
  assert.equal(plannedBetPushes({ ...base, spend: 300, price: 0.5, payout: 600, coinsBefore: 4000 }).bigPick, undefined, "rich: needs 1,000");
  assert.deepEqual(plannedBetPushes({ ...base, spend: 1000, price: 0.5, payout: 2000, coinsBefore: 4000 }).bigPick, { skip: ["Pete"] });
});
test("Bold Pick: 50+ at 15% or less, beats Big", () => {
  const p = plannedBetPushes({ ...base, spend: 300, price: 0.08, payout: 3750, coinsBefore: 1000 });
  assert.deepEqual(p.boldPick, { payout: 3750 }); assert.equal(p.bigPick, undefined);
  assert.equal(plannedBetPushes({ ...base, spend: 49, price: 0.08, payout: 612, coinsBefore: 1000 }).boldPick, undefined);
  assert.equal(plannedBetPushes({ ...base, spend: 100, price: 0.16, payout: 625, coinsBefore: 1000 }).boldPick, undefined);
});
test("Against: 50+ on a player's worse side, words for the summary", () => {
  assert.deepEqual(plannedBetPushes({ ...base, spend: 50, price: 0.4, payout: 125, coinsBefore: 1000 }).against, { to: "Pete", words: "to shoot over 79.5" });
  assert.equal(plannedBetPushes({ ...base, outcome: 1, spend: 50, price: 0.6, payout: 83, coinsBefore: 1000 }).against, undefined, "on him, not against");
  assert.deepEqual(plannedBetPushes({ key: "headToHead:today:Ace:Bo:0.5", outcome: 0, bettor: "Cam", spend: 60, price: 0.5, payout: 120, coinsBefore: 1000 }).against, { to: "Bo", words: "Ace to beat you" });
});
test("Underdog: 50+ on a player at 20% or less, not with a whale", () => {
  assert.equal(plannedBetPushes({ ...base, outcome: 1, spend: 100, price: 0.18, payout: 555, coinsBefore: 1000 }).underdog?.to, "Pete");
  assert.equal(plannedBetPushes({ ...base, outcome: 1, spend: 200, price: 0.18, payout: 1111, coinsBefore: 1000 }).underdog, undefined, "whale instead");
});
test("againstSummary: one pick names the bettor; several list up to 3 then +N more", () => {
  assert.deepEqual(againstSummary([{ bettor: "Cade", words: "to shoot over 78.5", coins: 150 }]), { title: "Cade bet against you", body: "150 coins on you to shoot over 78.5" });
  assert.equal(againstSummary(Array.from({ length: 5 }, (_, i) => ({ bettor: "X", words: `w${i}`, coins: 50 }))).body, "w0, w1, w2 +2 more");
  assert.equal(againstSummary(Array.from({ length: 5 }, () => ({ bettor: "X", words: "w", coins: 50 }))).title, "5 picks against you");
});
test("copycatOf: the first bettor once 3 others follow within the hour", () => {
  const t = 1_000_000;
  assert.deepEqual(copycatOf([{ profileId: "a", at: t }, { profileId: "b", at: t + 1 }, { profileId: "c", at: t + 2 }, { profileId: "d", at: t + 3 }], t + 3), { profileId: "a", at: t });
  assert.equal(copycatOf([{ profileId: "a", at: t }, { profileId: "b", at: t + 1 }, { profileId: "b", at: t + 2 }, { profileId: "c", at: t + 3 }], t + 3), null, "b twice counts once");
  assert.equal(copycatOf([{ profileId: "a", at: t }, { profileId: "b", at: t + 1 }, { profileId: "c", at: t + 2 }, { profileId: "d", at: t + 3_600_001 }], t + 3_600_001), null, "late");
});
```

- [ ] **Step 2: Run and see them fail**

Run: `npx tsx --test lib/platform/predictBetPushes.test.ts`
Expected: FAIL (`againstSummary` / `copycatOf` not exported, `bigPick` undefined).

- [ ] **Step 3: Implement in `lib/platform/predictBetPushes.ts`**

- `against`: the player whose worse side this is — for Head To Head between two others, `other` (words `"<picked> to beat you"`); otherwise `betAbout(...)?.player` when `worseForMe(key, outcome, player, outcomes, baseOutcomes)`; words = `betAbout(...).pick` with the leading `"on you "` removed. Never when that player is the bettor (a Head To Head on yourself stays a challenge only).
- `underdog`: same `about` player, not worse for them, `spend >= 50`, `price <= 0.2`, and no `whale`.
- `bigPick.skip` = the `about` player (or both Head To Head players) when there is one, else `[]`.
- The words in `againstSummary` are exactly the ones in the tests (owner can change them in the catalog later; the catalog wording in Task 5 uses `{Title}`/`{Body}` style blanks only if needed, see Task 5).

- [ ] **Step 4: Run and see them pass**

Run: `npx tsx --test lib/platform/predictBetPushes.test.ts`
Expected: PASS, all tests.

- [ ] **Step 5: Commit**

```bash
git add lib/platform/predictBetPushes.ts lib/platform/predictBetPushes.test.ts
git commit -m "Predict notifications part 1: the rules for Big Pick, Bold Pick, Bets Against You, Underdog and Copycat"
```

### Task 2: The 3-an-hour cap

**Files:**
- Create: `lib/notifications/predictCap.ts`
- Test: `lib/notifications/predictCap.test.ts`

**Interfaces:**
- Produces: `capKeys(profileId: string, now: Date): string[]` (pure: the 3 claim keys `predict-cap:<profile>:<YYYY-MM-DDTHH>:<1..3>`, UTC clock hour — my call, simpler than a rolling hour) and `underCap(profileIds: string[], claim: (key: string) => Promise<boolean>, now = new Date()): Promise<string[]>` (each person is kept if any of their 3 keys claims; tries them in order).

- [ ] **Step 1: Failing test** — `capKeys("p", new Date("2026-12-21T15:42:00Z"))` deep-equals `["predict-cap:p:2026-12-21T15:1", "…:2", "…:3"]`; with a fake `claim` backed by a `Set`, calling `underCap(["p"], claim)` four times returns `["p"]`, `["p"]`, `["p"]`, `[]`.
- [ ] **Step 2: Run** `npx tsx --test lib/notifications/predictCap.test.ts` → FAIL (module missing).
- [ ] **Step 3: Implement** (no `server-only` import, so the test can load it; the server passes its real `claim`).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `git commit -m "Predict notifications: at most 3 an hour per person"`

### Task 3: The against-you windows (SQL)

**Files:**
- Create: `supabase/golf_trip_predict_against_windows.sql`

**Interfaces:**
- Produces table `golf_trip_predict_against_windows (id uuid pk default gen_random_uuid(), golf_trip_id uuid not null references golf_trips(id) on delete cascade, profile_id uuid not null, trip_name text not null, picks jsonb not null default '[]', opened_at timestamptz not null default now(), sent_at timestamptz)` with `unique index … (golf_trip_id, profile_id) where sent_at is null`; RLS on, no policies (service role only).
- Produces RPC `add_predict_against_pick(p_trip uuid, p_profile uuid, p_trip_name text, p_pick jsonb) returns void`: `insert … values (…, jsonb_build_array(p_pick)) on conflict (golf_trip_id, profile_id) where sent_at is null do update set picks = (golf_trip_predict_against_windows.picks || excluded.picks)` — the open row is ANY unsent row, so a pick after 15 minutes but before the timer joins it (Review Focus 2). Cap `picks` at 50 entries.
- Produces RPC `claim_predict_against_windows(p_older_than interval default '15 minutes') returns setof golf_trip_predict_against_windows`: `update … set sent_at = now() where sent_at is null and opened_at <= now() - p_older_than returning *` (atomic claim; two timers can't both get a row).
- Both functions `security definer`, `revoke all … from public, anon, authenticated`.

- [ ] **Step 1: Write the file** with a header comment (what it is, safe to re-run: `create … if not exists`, `create or replace function`).
- [ ] **Step 2: Check it on a scratch database or the Supabase SQL editor's "Run" on a branch** — after two `add_predict_against_pick` calls for the same trip+profile, `select jsonb_array_length(picks)` = 2 and there is 1 row; `claim_predict_against_windows('0 seconds')` returns it once, a second call returns nothing. If no scratch database is available, say so in the hand-back; the owner runs it.
- [ ] **Step 3: Commit** `git commit -m "SQL: Predict against-you 15-minute windows (not run yet)"`

### Task 4: Sending after a pick

**Files:**
- Modify: `lib/notifications/predictPushes.ts` (`pushPredictBet`)
- Modify: `app/api/golf-trips/[tripId]/predict-book/route.ts:64`

**Interfaces:**
- Consumes: Task 1 `plannedBetPushes`, `copycatOf`; Task 2 `underCap`; Task 3 RPC `add_predict_against_pick`; `tripBetLog` (lib/platform/predictBookServer.ts:246).
- Produces: `pushPredictBet(input: { trip; bettorId; key; outcome; spend; price: number; payout: number; coinsBefore: number })`.

- [ ] **Step 1: Route** — after a successful buy, read the new position (last in `traded.result.wallet.book.positions`): `price = paid / shares`, `payout = shares`; `coinsBefore = traded.result.wallet.book.balance + trade.spend`. Pass them in.
- [ ] **Step 2: `pushPredictBet`** sends, each through `underCap` first (whale and challenge too — the cap is for all Predict types):
  - `bigPick` → everyone but the bettor and `skip`, kind `predictBigPick`, values `Coins`, `Pick` (`betAbout` words with the player's name, e.g. "Pete under 75.5"; fall back to the outcome label).
  - `boldPick` → everyone but the bettor, kind `predictBoldPick`, values `Player` (bettor), `Coins`, `Payout` (rounded, `en-US`), `Pick`, plus `Bet`/`Outcome` so the tap opens that bet on the same side.
  - `underdog` → that player, kind `predictUnderdog`, values `Coins`, `Chance` (`Math.round(price * 100) + "%"`), `Bet`/`Outcome`. Anonymous.
  - `against` → no send; `rpc("add_predict_against_pick", { p_trip, p_profile: idOf(to), p_trip_name, p_pick: { bettor, words, coins, at } })`. Skip when `idOf(to)` is null.
  - Copycat: `tripBetLog(tripId, [key])` filtered to this `outcome`, `copycatOf(log, Date.now())`; if a first bettor comes back and isn't this bettor, claim `predict-copycat:<trip>:<key>:<outcome>:<at>` then send kind `predictCopycat` to them with `Count` = 3 and `Pick`.
  - Remove the tail send.
- [ ] **Step 3: Type check** — `npx tsc --noEmit -p .` → no errors.
- [ ] **Step 4: Commit** `git commit -m "Predict notifications: send Big Pick, Bold Pick, Underdog, Copycat and open against-you windows after a pick"`

### Task 5: Catalog entries + the timer's grouped send

**Files:**
- Modify: `lib/notifications/catalog.ts` (Predict section, ~line 478)
- Create: `lib/notifications/predictAgainstServer.ts`
- Modify: `lib/notifications/remindersServer.ts` (next to both `sendEngagementSummaries` calls, lines ~116 and ~257)
- Test: `lib/notifications/catalog.test.ts` (existing checks must still pass)

**Interfaces:**
- Consumes: Task 1 `againstSummary`; Task 2 `underCap`; Task 3 `claim_predict_against_windows`.
- Produces: `sendAgainstSummaries(now: Date): Promise<number>` (count sent; never throws; 0 when the table isn't there).

- [ ] **Step 1: Catalog** — add `predictBigPick`, `predictBoldPick`, `predictUnderdog`, `predictCopycat`, `predictAgainst`, all `switch: "predict"`, surfaces `["phone", "banner"]`, `approved: true`, three wordings each. Bold/Big/Underdog/Copycat link `${TRIP}/predict/{Bet}/{Outcome}`; Against links the trip's Predict (same path the whale uses without `{Bet}`, or `${TRIP}` if there's no Predict path — check what the app opens). Wording V1 from the spec:
  - Big Pick: `🐋 Big pick` / `Someone put {Coins} on {Pick}`
  - Bold Pick: `{Player} just took {Coins} → {Payout}` / `{Pick}. Tap to see the pick.`
  - Underdog: `🐶 Underdog love` / `Someone bet {Coins} on you at {Chance}`
  - Copycat: `🦜 {Count} people copied your pick` / `{Pick}`
  - Against: `{Title}` / `{Body}` (filled from `againstSummary`)
  Mark `predictTail` with `note: "Retired 2026-12-21: replaced by Big Pick."` (kept so older phones still read the kind).
- [ ] **Step 2: Run** `npx tsx --test lib/notifications/catalog.test.ts lib/notifications/testMenu.test.ts` → PASS.
- [ ] **Step 3: `sendAgainstSummaries`** — claim closed windows (RPC), for each: `underCap([profile_id])`, then `sendPush({ to: [profile_id], kind: "predictAgainst", values: { ...againstSummary(picks) as Title/Body, Trip: trip_name, "Trip ID": golf_trip_id }, groupId: golf_trip_id })`. Call it from both places in `runReminders` with `.catch(() => 0)`.
- [ ] **Step 4: Run all tests + types** — `npm test` and `npx tsc --noEmit -p .` → both clean.
- [ ] **Step 5: Spec + commit** — in project_specs.md mark #4, #6, #17, #20, #21 "BUILT 2026-12-21, SQL not run". `git commit -m "Predict notifications: catalog entries and the grouped Bets Against You on the 5-minute timer"`

### Task 6: Hand-off check

- [ ] **Step 1:** `npm test`, `npx tsc --noEmit -p .`, `node scripts/check-app-first.mjs` → all pass.
- [ ] **Step 2:** Tell the owner the order: run `supabase/golf_trip_predict_against_windows.sql` in Supabase → push/deploy the website → on the test trip, place a 300-coin pick at 8% (Bold), a 300 pick at 50% with 1,000 coins (Big), two 50-coin picks against one player (one grouped message 15–20 min later). No new app build needed (links use existing paths).
