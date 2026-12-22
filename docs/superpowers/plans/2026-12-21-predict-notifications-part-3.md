# Predict Notifications, Part 3 (results) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The notifications about how picks turned out: #10 Bet Settled (grouped), #11 Bad Beat, #12 Biggest Winner of the Day, #13 Leaderboard Change, #18 Hot Hand, #19 Called It.

**Architecture:** Payouts happen on each person's phone when they open Predict (mobile TripPredict.tsx settle effect), so the server can't wait for that. Instead the server spots a bet being decided itself: whenever the odds are worked out again (`refreshPredictOdds`, `!reuse`), any pool that is now `done` and wasn't before is claimed once (`predict-decided:<trip>:<key>` in `push_reminders_sent`; its `sent_at` doubles as "when it was decided"). Every open single on a newly decided pool gets its result with the same won/lost/push rule the phone uses. Results rules are pure in a new `lib/platform/predictResults.ts`. Biggest Winner of the Day runs on the existing 5-minute timer. Payouts themselves are NOT changed. No SQL, no app build.

**Tech Stack:** Next.js server code, TypeScript, Supabase service role, Expo push via `sendPush`, `tsx --test`.

**Spec:** project_specs.md → "Predict notifications, round 2" (APPROVED 2026-12-21), rows #10–#13, #18, #19. Parts 1 and 2 are built (docs/superpowers/plans/2026-12-21-predict-notifications-part-1.md, -part-2.md).

## Global Constraints

- Coins only, never money/betting words.
- Bet Settled and Bad Beat do NOT count toward the 3-an-hour cap (spec); the others go through `underCap`.
- Each send claimed once in `push_reminders_sent` (key ≤ 200 chars).
- Recipients = trip members (Part 2's `sendPredict` filter).
- Server time: per odds recompute at most ONE read of the decided claims, ONE wallet read, ONE candle read (only when something was newly decided). Nothing runs when no pool was newly decided, except Leaderboard Change (pure maths on wallets already read — see Task 3).
- "Day" = the trip's own day (`tripToday`), as Part 2's fix.
- Won / lost / push = the phone's rule exactly: pool `done`; the outcome's chance > 1 − 1e-9 → won, < 1e-9 → lost, else push. `|no:` keys through `poolByKey`.
- Numbers: Bad Beat = lost AND the outcome's price was ≥ 0.90 at some point in the last 12 hours. Called It = bought at ≤ 0.10 (`paid / shares`) AND won AND profit (`shares − paid`) ≥ 300. Hot Hand = 5 decided wins in a row, then again at 10 (pushes don't break or add). Leaderboard Change = top 3 only, max 2 per person per day. Biggest Winner = 9 PM trip time.

**Calls I made (owner can change):**
- Singles only. Parlays and sold bets get no Bet Settled / Bad Beat / Called It and don't count in Hot Hand.
- A stats bet cancelled because stats were switched off for its round gets no notification (the phone still refunds it).
- One Bet Settled message per person per recompute: "Won! +240 on Pete under 75.5" for one, "3 bets settled: +180" for several. A Bad Beat is sent as its own message and left out of that person's Bet Settled.
- Leaderboard Change compares the Predict board (same PnL as the leaderboard page) on the old odds vs the new odds, so it catches passes caused by scores, not by someone placing a bet.
- Biggest Winner of the Day: "Cade won +840 today" (coins won minus coins lost on bets decided today), not the spec's "turned 500 into 1,340": wallets don't keep a start-of-day balance. "Today" = decided in the last 21 hours at 9 PM (= since midnight). Nobody won → nothing sent.

## Review Focus

1. Two servers recompute at once → each decided pool is claimed by only one, so nobody gets two Bet Settled for the same bet (Task 3: claim before reading wallets).
2. A pool that flips back from done to not done (a score corrected) → no second notification when it's decided again (the claim stays; test `newlyDecided` with a known key).
3. A person with only pushes → "Push: 100 back on …", never "+0" (Task 1 test).
4. A trip with no bets on the decided pools → no wallet notifications, nothing crashes (Task 1 `decidedFor` empty test).
5. Hot Hand already sent at 5, the streak breaks and comes back to 5 → not sent again (claim key has no date; test `hotHandLevel(4, 5)` and the claim key in Task 3).

---

### Task 1: The rules (pure)

**Files:**
- Create: `lib/platform/predictResults.ts`
- Test: `lib/platform/predictResults.test.ts`

**Interfaces:**
- Consumes: `Pool`, `poolByKey` (predictPools.ts), `Book`, `Position` (predictBook.ts).
- Produces:
  - `type Result = "won" | "lost" | "push"`
  - `resultOf(pools: Map<string, Pool>, key: string, outcome: number): Result | null`
  - `newlyDecided(pools: Pool[], known: Set<string>): string[]` — keys of `done` pools not in `known`.
  - `decidedFor(book: Book, decided: Set<string>, pools: Map<string, Pool>): { position: Position; result: Result; profit: number; price: number }[]` — open singles (no `legs`, not `settled.sold`) whose key, or whose `splitNoKey(key).base`, is in `decided`; profit = won `shares − paid`, lost `−paid`, push `0`; price = `paid / shares`.
  - `settledMessage(items: { pick: string; result: Result; profit: number; paid: number }[]): { title: string; body: string }` — exact words:
    - one won: `{ title: "Won! +240", body: "Pete under 75.5" }`
    - one lost: `{ title: "Lost 100", body: "Pete under 75.5" }`
    - one push: `{ title: "Push: 100 back", body: "Pete under 75.5" }`
    - several: `{ title: "3 bets settled: +180", body: "Pete under 75.5, Team A to win, Cam over 72.5 +1 more" }` (net profit with its sign; "−60" when down; "E" never used here)
  - `badBeat(result: Result, dayHigh: number | null): boolean` — `result === "lost" && dayHigh !== null && dayHigh >= 0.9`.
  - `calledIt(price: number, result: Result, profit: number): boolean`
  - `winStreak(results: { result: Result; at: number }[]): number` — newest first by `at`, count wins until a loss, pushes skipped.
  - `hotHandLevel(before: number, after: number): 5 | 10 | null` — the highest of 5 / 10 with `before < level <= after`.
  - `passes(before: { id: string; pnl: number }[], after: { id: string; pnl: number }[]): { passed: string; by: string; rank: number }[]` — rank = place by pnl, high first (ties keep `before` order). For each person ranked 1–3 in `before` whose rank is worse in `after`, `by` = the nearest person above them now who was below them before; skip if none.
  - `dayWinner(rows: { profileId: string; profit: number }[]): { profileId: string; profit: number } | null` — biggest profit, only if > 0.

- [ ] **Step 1: Failing tests** — one test per function covering the bullets above and Review Focus 2–5, for example:

```ts
const pool = (key: string, chances: number[], done = true) => ({ key, title: key, outcomes: chances.map((_, i) => `o${i}`), chances, done });
test("resultOf follows the phone: 1 won, 0 lost, else push; not done = null", () => {
  const m = new Map([["a", pool("a", [1, 0])], ["b", pool("b", [0.5, 0.5])], ["c", pool("c", [0.7, 0.3], false)]]);
  assert.equal(resultOf(m, "a", 0), "won"); assert.equal(resultOf(m, "a", 1), "lost");
  assert.equal(resultOf(m, "b", 0), "push"); assert.equal(resultOf(m, "c", 0), null);
});
test("newlyDecided skips known and open pools", () => {
  assert.deepEqual(newlyDecided([pool("a", [1, 0]), pool("b", [1, 0]), pool("c", [0.5, 0.5], false)], new Set(["a"])), ["b"]);
});
test("settledMessage words", () => {
  assert.deepEqual(settledMessage([{ pick: "Pete under 75.5", result: "won", profit: 240, paid: 100 }]), { title: "Won! +240", body: "Pete under 75.5" });
  assert.deepEqual(settledMessage([{ pick: "X", result: "push", profit: 0, paid: 100 }]), { title: "Push: 100 back", body: "X" });
  assert.equal(settledMessage([{ pick: "A", result: "won", profit: 200, paid: 50 }, { pick: "B", result: "lost", profit: -20, paid: 20 }]).title, "2 bets settled: +180");
});
test("hot hand: 5 then 10, once each", () => {
  assert.equal(hotHandLevel(4, 5), 5); assert.equal(hotHandLevel(5, 6), null); assert.equal(hotHandLevel(9, 11), 10);
  assert.equal(winStreak([{ result: "won", at: 3 }, { result: "push", at: 2 }, { result: "won", at: 1 }, { result: "lost", at: 0 }]), 2);
});
test("passes: top 3 only, the one who went above", () => {
  const before = [{ id: "a", pnl: 300 }, { id: "b", pnl: 200 }, { id: "c", pnl: 100 }, { id: "d", pnl: 50 }];
  assert.deepEqual(passes(before, [{ id: "a", pnl: 300 }, { id: "b", pnl: 200 }, { id: "c", pnl: 100 }, { id: "d", pnl: 250 }]),
    [{ passed: "b", by: "d", rank: 3 }, { passed: "c", by: "d", rank: 4 }]);
});
```

- [ ] **Step 2: Run** `npx tsx --test lib/platform/predictResults.test.ts` → FAIL (module missing).
- [ ] **Step 3: Implement** `lib/platform/predictResults.ts` (pure, no server imports).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `git commit -m "Predict notifications part 3: the results rules"`

### Task 2: Catalog entries + uncapped sends

**Files:**
- Modify: `lib/notifications/catalog.ts` (Predict section)
- Modify: `lib/notifications/predictPushes.ts` (`sendPredict` gains `capped?: boolean`, default true)
- Test: `lib/notifications/catalog.test.ts`, `lib/notifications/testMenu.test.ts`

**Interfaces:**
- Produces kinds (all `switch: "predict"`, surfaces `["phone", "banner"]`, `approved: true`, three wordings each; builder writes V2/V3 and any new sample values):
  - `predictSettled` — `{Title}` / `{Body}` (from `settledMessage`); link `${TRIP}/predict/{Bet}/{Outcome}` (the newest decided bet).
  - `predictBadBeat` — `Lost on {Pick} 😬` / `It was {High} today.`; bet link.
  - `predictCalledIt` — `{Player} called it 🎯` / `{Pick} at {Chance}: +{Profit}`; bet link.
  - `predictHotHand` — `{Player} has won {Count} in a row 🔥` / `{Trip}`; link `${TRIP}`.
  - `predictPassed` — `{Player} passed you` / `You're #{Rank} on the Predict board.`; link `${TRIP}`.
  - `predictDayWinner` — `🏆 {Player} won +{Profit} today` / `Biggest winner on {Trip}.`; link `${TRIP}`.
- `sendPredict({ ..., capped: false })` skips `underCap` (Bet Settled, Bad Beat).
- [ ] **Step 1:** Add the entries and the flag; run `npx tsx --test lib/notifications/catalog.test.ts lib/notifications/testMenu.test.ts` → PASS; `npx tsc --noEmit -p .` → only the known `laz-perf` error.
- [ ] **Step 2: Commit** `git commit -m "Predict notifications part 3: catalog entries, uncapped results"`

### Task 3: After the odds are worked out again

**Files:**
- Create: `lib/notifications/predictResultsServer.ts`
- Modify: `lib/platform/predictOddsServer.ts` (in `refreshPredictOdds`, when `!reuse`, next to the Part 2 `pushPredictMoves` call)

**Interfaces:**
- Consumes: Task 1 rules; Task 2 kinds; `sendPredict`, `claim`, `pickWords`, `labels` (predictPushes.ts); `tripWallets`, `recentCandles` (predictBookServer.ts); `walletPnl` (predictLeaderboard.ts:13); `tripToday`.
- Produces: `pushPredictResults(input: { trip: SavedGolfTrip; oldPools: Pool[] | null; pools: Pool[]; flow: Record<string, number[]>; b: number }): void` — `inBackground`, never throws. `oldPools` = `kept ? kept.markets.flatMap(poolsFor) : null`.

- [ ] **Step 1: Wire it** — call `pushPredictResults` whenever the odds were newly worked out (`!reuse`), whether or not prices changed. Not on the model-update branch.
- [ ] **Step 2: Decided pools** — one read: `push_reminders_sent` keys `like 'predict-decided:<trip>:%'` → `known`. `fresh = newlyDecided(pools, known)`; claim each (`claim('predict-decided:<trip>:<key>')`); keep only the ones this server won. If none, skip to Step 6.
- [ ] **Step 3: Per holder** — `tripWallets(tripId)` once; for each wallet `decidedFor(book, won, poolMap)`. One `recentCandles(tripId, keys of lost items, now − 12h)` for day highs (max of open/close per key+outcome).
  - Bad Beat for each lost item with `badBeat` → that holder, `capped: false`, claim `predict-badbeat:<trip>:<profile>:<key>:<outcome>:<at>`.
  - Bet Settled for the rest, one message per holder (`settledMessage`), `capped: false`, claim `predict-settled:<trip>:<profile>:<newest key>:<newest at>`.
- [ ] **Step 4: Called It** — each won item with `calledIt` → everyone but the holder, `Player` (holder's trip name), `Pick`, `Chance` (`pct(price)`), `Profit`; claim `predict-calledit:<trip>:<profile>:<key>:<at>`.
- [ ] **Step 5: Hot Hand** — per holder with a newly decided item: results of ALL their singles on done pools (`decidedFor` with every done key), `at` = `settled?.at ?? now`; `before` = streak without this recompute's items, `after` = with; `hotHandLevel` → everyone, claim `predict-hot:<trip>:<profile>:<level>` (no date: once per trip per level).
- [ ] **Step 6: Leaderboard Change** — needs `oldPools` (skip when null) and wallets (read once if Step 3 didn't). Board = `walletPnl(book, poolMap, flow, b, granted).pnl` per wallet, old pools vs new pools; `passes(before, after)` → the passed person, `Player` = `by`'s trip name, `Rank`; claim one of `predict-passed:<trip>:<profile>:<day>:1|2` (max 2 a day) → `capped` as normal.
- [ ] **Step 7:** `npx tsc --noEmit -p .` → only `laz-perf`; `npx tsx --test lib/platform/predictResults.test.ts lib/platform/predictMomentum.test.ts lib/platform/predictBetPushes.test.ts` → PASS.
- [ ] **Step 8: Commit** `git commit -m "Predict notifications: Bet Settled, Bad Beat, Called It, Hot Hand and Leaderboard Change when bets are decided"`

### Task 4: Biggest Winner of the Day (5-minute timer)

**Files:**
- Create: `lib/notifications/predictDayWinnerServer.ts`
- Modify: `lib/notifications/remindersServer.ts` (next to both `sendAgainstSummaries` calls)

**Interfaces:**
- Consumes: Task 1 `decidedFor`, `dayWinner`; `localNow`, `isTimeZone`, `DEFAULT_TRIP_TIME_ZONE` (reminders.ts); `loadOddsSnapshot`; `tripWallets`; `sendPush`; `claim`.
- Produces: `sendDayWinners(now: Date): Promise<number>` — never throws; 0 when nothing to do.

- [ ] **Step 1:** One read: `push_reminders_sent` rows with key `like 'predict-decided:%'` and `sent_at >= now − 21h` → trip ids and their decided keys. None → return 0.
- [ ] **Step 2:** Per trip: `golf_trips` name + time zone; skip unless `localNow(zone, now)` is between `21:00` and `21:14`; claim `predict-daywinner:<trip>:<local date>`.
- [ ] **Step 3:** `loadOddsSnapshot` → pools; `tripWallets` → per wallet, sum `profit` of `decidedFor(book, those keys, pools)`; `dayWinner`; if a winner: names and recipients from `golf_trip_members` (`profile_id`, `display_name`, accepted or organizer) → `sendPush` to everyone, `predictDayWinner`, `Player`, `Profit`, `Trip`, `Trip ID`, through `underCap`.
- [ ] **Step 4:** `npm test` (only the 21 known failures: tripScoringWriteApi 8, golfTripReadApi 7, tripScoringReadApi 2, mockMatchSelection 2, loadMapLibre 1, accessPolicy 1) and `npx tsc --noEmit -p .` (only `laz-perf`).
- [ ] **Step 5: Commit** `git commit -m "Predict notifications: Biggest Winner of the Day at 9 PM trip time"`

### Task 5: Hand-off

- [ ] **Step 1:** `node scripts/check-app-first.mjs` → passes.
- [ ] **Step 2:** Owner test after deploy (no SQL, no app build): on the test trip, hold a pick on a round line, finish the round → one Bet Settled; hold 2 picks decided by the same card → one "2 bets settled" message; a pick that was 90%+ and lost → Bad Beat; at 9 PM trip time → Biggest Winner of the Day.
