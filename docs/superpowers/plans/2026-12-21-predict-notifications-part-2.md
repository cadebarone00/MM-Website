# Predict Notifications, Part 2 (price moves) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The notifications set off when a price moves: #1 Heating Up, #2 Crowd Pile-On, #3 Fading Fast, #5 Your Price Moved, #8 Swing Alert, #9 Cash Out Window, #14 Upset Watch. Plus Part 1's leftover: Copycat stops reading every wallet a second time.

**Architecture:** All thresholds are pure functions in a new `lib/platform/predictMomentum.ts` (tested). Two server entry points send them: (a) after a bet, inside Part 1's `pushPredictBet` (#1, #2, #9 for that pool); (b) after the odds are worked out again from a score, a new `pushPredictMoves` called at the end of `refreshPredictOdds` only when prices changed (#3, #5, #8, #9, #14). Price history comes from the existing 1-minute candles, read only for the keys that just changed and only for the last 12 hours. No new tables, no SQL.

**Tech Stack:** Next.js server code, TypeScript, Supabase service role, Expo push via `sendPush`, `tsx --test`.

**Spec:** project_specs.md → "Predict notifications, round 2" (APPROVED 2026-12-21), rows #1, #2, #3, #5, #8, #9, #14 and "Rules for all of them". Part 1 plan: docs/superpowers/plans/2026-12-21-predict-notifications-part-1.md (built, merged 44b6b4fe).

## Global Constraints

- Coins only, never money/betting words.
- Never about your own pick to yourself, except your own results (#8, #9 are about your own bets, so they go to you).
- Every send goes through Part 1's cap (`underCap`, max 3 Predict notifications per person per clock hour, extras dropped).
- Each notification is claimed once in `push_reminders_sent` (key ≤ 200 chars) before sending.
- Recipients = trip members with a profile id who are accepted or organizer, matched by trip display name (same as Part 1).
- Server time is scarce: at most ONE wallet read and ONE candle read per bet and per odds refresh; candle reads only for keys that changed, last 12 hours only. Skip all of it when nothing changed.
- Prices are 0–1; "points" in the spec = 0.01. Numbers: Heating Up = up 0.15+ within 1 hour with 3+ different bettors on that side in that hour. Pile-On = 5+ bets on one side from 3+ people within 20 minutes. Fading Fast = down 0.15+ within 1 hour. Your Price Moved = 0.20+ from the day's first price. Swing Alert = 0.30+ from the price you bought at. Cash Out = selling now pays ≥ 1.5 × what you paid AND ≥ 50 coins profit. Upset Watch = 0.20 or less at the day's first price.
- "Day" in claim keys = the UTC date, as Part 1's challenge does.
- Test players / archived trips: there is no such flag on golf trips today (checked 2026-12-21), so nothing extra is filtered. Don't invent one.

**Calls I made (owner can change):**
- Heating Up only comes from bets (it needs 3 bettors); Fading Fast only from score changes and only for a side that was 40%+ (a favourite fading), so one move never sends both "up" and "down" for the same pool.
- Your Price Moved: only the player's "win the trip" (`individualWinner`) and "low round today" (`lowRoundToday`) prices, gross and net. "Max 2 a day" = the first at a 20-point move from the day's first price, the second at 40 points.
- "Day's first price" (Your Price Moved, Upset Watch) = the earliest saved price in the last 12 hours.
- Upset Watch uses prices, not the scorecard: an underdog match side (≤ 20% at the day's first price) that is now the favourite (≥ 50%). Words: "Team B was 15% before the round, now 55%". The spec's "is 2 UP" needs the live match standing, which the odds code doesn't expose.
- Swing Alert: once per bet per ROUND (owner 2026-12-21: trips can have several rounds a day). Claim key ends `:r<round>` (the round being scored at the refresh); falls back to the UTC day only when the round can't be told.
- Crowd Pile-On goes to everyone except the people in the pile.

## Review Focus

1. A pool with 3 outcomes (match: left / Halved / right) where one side jumps → only the sides that meet the rule send, never "Halved" for Upset Watch (Task 1 test).
2. A bet that is settled, sold or a parlay → never gets Swing or Cash Out (Task 1 `openSingles` test).
3. Odds refresh with no changed prices → no wallet or candle read at all (Task 4: early return, assert by test on `movesWorthChecking([])`).
4. A price with no candles in the last 12 hours (first-ever price) → no "day's first price", nothing sent, no crash (Task 1 `dayStart` null test).
5. Same price move seen by two servers at once → one send (claim keys in Tasks 3 and 4).

---

### Task 1: The rules (pure)

**Files:**
- Create: `lib/platform/predictMomentum.ts`
- Test: `lib/platform/predictMomentum.test.ts`

**Interfaces:**
- Consumes: `CandleRow` (lib/platform/predictMovers.ts), `Position` (lib/platform/predictBook.ts).
- Produces:
  - `HOUR = 3_600_000`, `DAY_WINDOW = 12 * HOUR`, `PILE_MS = 20 * 60_000`
  - `moveSince(rows: CandleRow[], key: string, outcome: number, since: number): { from: number; to: number } | null` — from = open of the first candle at/after `since` with volume > 0, to = close of the newest; null when none.
  - `dayStart(rows: CandleRow[], key: string, outcome: number, now: number): number | null` — open of the earliest candle in the last `DAY_WINDOW`.
  - `heatingUp(move: { from: number; to: number } | null, bettorsLastHour: number): boolean` — `to - from >= 0.15 && bettorsLastHour >= 3`.
  - `fadingFast(move): boolean` — `from >= 0.4 && from - to >= 0.15`.
  - `pileOn(bets: { profileId: string; at: number }[], now: number): string[] | null` — bets on one side; in the last `PILE_MS`: ≥ 5 bets from ≥ 3 people → the people, else null.
  - `yourPriceStep(start: number | null, now: number): 20 | 40 | null` — `|now - start| >= 0.4` → 40, `>= 0.2` → 20.
  - `swingDue(boughtAt: number, now: number): boolean` — `|now - boughtAt| >= 0.3`.
  - `cashOutDue(paid: number, value: number): boolean` — `value >= 1.5 * paid && value - paid >= 50`.
  - `upsetDue(start: number | null, now: number, outcomeLabel: string): boolean` — not "Halved", `start <= 0.2`, `now >= 0.5`.
  - `openSingles(positions: Position[]): Position[]` — no `legs`, no `settled`, has `at`.
  - `pct(p: number): string` — `"38%"`.

- [ ] **Step 1: Failing tests** — one test per function with the edges above, e.g.:

```ts
const c = (bucket: string, open: number, close: number, volume = 1e-6) => ({ bet_key: "k", outcome: 0, bucket, open, close, volume });
test("moveSince: first real candle's open to the newest close", () => {
  const rows = [c("2026-12-21T10:00:00Z", 0.3, 0.32), c("2026-12-21T10:30:00Z", 0.32, 0.5, 0), c("2026-12-21T10:40:00Z", 0.5, 0.55)];
  assert.deepEqual(moveSince(rows, "k", 0, Date.parse("2026-12-21T09:50:00Z")), { from: 0.3, to: 0.55 });
  assert.equal(moveSince(rows, "k", 1, 0), null);
});
test("heatingUp needs 15 points AND 3 bettors", () => {
  assert.equal(heatingUp({ from: 0.38, to: 0.55 }, 3), true);
  assert.equal(heatingUp({ from: 0.38, to: 0.55 }, 2), false);
  assert.equal(heatingUp({ from: 0.38, to: 0.52 }, 5), false);
});
test("fadingFast only for a 40%+ side falling 15+", () => {
  assert.equal(fadingFast({ from: 0.6, to: 0.35 }), true);
  assert.equal(fadingFast({ from: 0.35, to: 0.1 }), false);
});
test("pileOn: 5 bets, 3 people, 20 minutes", () => {
  const now = 10_000_000, b = (p: string, ago: number) => ({ profileId: p, at: now - ago });
  assert.deepEqual(pileOn([b("a", 1), b("a", 2), b("b", 3), b("c", 4), b("c", 5)], now)?.sort(), ["a", "b", "c"]);
  assert.equal(pileOn([b("a", 1), b("a", 2), b("b", 3), b("b", 4), b("b", 5)], now), null, "2 people");
  assert.equal(pileOn([b("a", 1), b("b", 2), b("c", 3), b("d", 4), b("e", 21 * 60_000)], now), null, "one too old");
});
test("yourPriceStep / swingDue / cashOutDue / upsetDue edges", () => {
  assert.equal(yourPriceStep(0.2, 0.45), 20); assert.equal(yourPriceStep(0.2, 0.61), 40); assert.equal(yourPriceStep(null, 0.9), null);
  assert.equal(swingDue(0.3, 0.7), true); assert.equal(swingDue(0.3, 0.59), false);
  assert.equal(cashOutDue(100, 150), true); assert.equal(cashOutDue(60, 95), false, "only 35 profit");
  assert.equal(upsetDue(0.15, 0.55, "Team B"), true); assert.equal(upsetDue(0.15, 0.55, "Halved"), false); assert.equal(upsetDue(0.25, 0.6, "Team B"), false);
});
test("openSingles drops parlays, settled and undated bets", () => { /* one of each + one open single → only the open single */ });
```

- [ ] **Step 2: Run** `npx tsx --test lib/platform/predictMomentum.test.ts` → FAIL (module missing).
- [ ] **Step 3: Implement** `lib/platform/predictMomentum.ts` (pure, no server imports).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `git commit -m "Predict notifications part 2: the price-move rules"`

### Task 2: Catalog entries + a shared send helper + a small candle read

**Files:**
- Modify: `lib/notifications/catalog.ts` (Predict section)
- Modify: `lib/notifications/predictPushes.ts` (export the send helper Part 1 has inline)
- Modify: `lib/platform/predictBookServer.ts` (add `recentCandles`)
- Test: `lib/notifications/catalog.test.ts`, `lib/notifications/testMenu.test.ts` (existing checks)

**Interfaces:**
- Produces:
  - Kinds `predictHeatingUp`, `predictPileOn`, `predictFading`, `predictYourPrice`, `predictSwing`, `predictCashOut`, `predictUpset`: `switch: "predict"`, surfaces `["phone", "banner"]`, `approved: true`, link `${TRIP}/predict/{Bet}/{Outcome}`, three wordings each. V1 (builder writes V2/V3 in the same tone, plus sample values for any new blank):
    - Heating Up: `📈 {Pick} is heating up` / `{From} → {To} this hour`
    - Pile-On: `{Count} bets on {Pick} in 20 min` / `The crowd is piling on.`
    - Fading Fast: `📉 {Pick} is fading` / `{From} → {To}`
    - Your Price Moved: `Your odds {What}` / `{From} → {To}`  (What = "to win the trip" / "to shoot the low round")
    - Swing Alert: `Your bet swung` / `{Pick}: {From} → {To}`
    - Cash Out: `Up {Profit} coins on {Pick}` / `Sell now for {Value}?`
    - Upset Watch: `Upset watch 👀` / `{Pick} was {From} before the round, now {To}`
  - `sendPredict(input: { trip: SavedGolfTrip; to: (string | null)[]; kind: NotificationKind; values: Record<string, string | number>; except?: string[] }): Promise<void>` in predictPushes.ts — filters to trip members, drops `except` ids, runs `underCap`, then `sendPush` with `"Trip ID"`, `Trip`, `groupId`. Part 1's inline `send` is rewritten to call it (behaviour unchanged).
  - `recentCandles(tripId: string, keys: string[], sinceMs: number): Promise<CandleRow[]>` — one query on `golf_trip_predict_candles` filtered by trip, `bet_key in keys`, `bucket >= since`, oldest first, through the existing `allRows` pager (max 5 pages). Empty on error.
- [ ] **Step 1:** Add the catalog entries; run `npx tsx --test lib/notifications/catalog.test.ts lib/notifications/testMenu.test.ts` → PASS.
- [ ] **Step 2:** Extract `sendPredict` and add `recentCandles`; run `npx tsx --test lib/platform/predictBetPushes.test.ts lib/notifications/predictCap.test.ts` (Part 1 still green) and `npx tsc --noEmit -p .` (only the known `laz-perf` error).
- [ ] **Step 3: Commit** `git commit -m "Predict notifications part 2: catalog entries, shared send, recent candles"`

### Task 3: After a bet (#1, #2, #9) + Copycat's wallet read

**Files:**
- Modify: `lib/notifications/predictPushes.ts` (`pushPredictBet`)
- Modify: `app/api/golf-trips/[tripId]/predict-book/route.ts` (pass the pool's chances, flow and liquidity after the trade)

**Interfaces:**
- Consumes: Task 1 `moveSince`, `heatingUp`, `pileOn`, `cashOutDue`, `openSingles`, `pct`; Task 2 `sendPredict`, `recentCandles`; `tripWallets` (predictBookServer.ts:227), `sellValue`, `poolChances` (predictMarket.ts).
- Produces: `pushPredictBet` input gains `chances: number[] | null` (the pool's model chances the phone sent; `poolChances(trade.chance, trade.outcome, trade.chances)`) and `market: { sold: number[]; b: number }` (`traded.flow[key] ?? []`, `traded.liquidity`).

- [ ] **Step 1:** Read the wallets once with `tripWallets(tripId)` and build this pool's bet log from them (same shape as `tripBetLog`: single, dated positions on `key`). Copycat uses this list instead of calling `tripBetLog` (removes Part 1's second wallet read).
- [ ] **Step 2: Heating Up** — `recentCandles(tripId, [key], now - HOUR)`, `moveSince(..., key, outcome, now - HOUR)`, bettors = distinct `profileId` on this outcome in the last hour; if `heatingUp` and claim `predict-heat:<trip>:<key>:<outcome>:<day>` → `sendPredict` to everyone, values `Pick`, `From`, `To` (`pct`), `Bet`, `Outcome`.
- [ ] **Step 3: Pile-On** — `pileOn(bets on this outcome, now)`; if people and claim `predict-pile:<trip>:<key>:<outcome>:<day>` → everyone `except` those people, values `Count` (bets in the 20 min), `Pick`.
- [ ] **Step 4: Cash Out** — when `chances` is known: for every other wallet's `openSingles` on this key, `value = sellValue(chances, market.sold, market.b, p.outcome, p.shares)`; if `cashOutDue(p.paid, value)` and claim `predict-cashout:<trip>:<profile>:<key>:<outcome>:<p.at>` → that holder, values `Profit`, `Value`, `Pick`.
- [ ] **Step 5:** `npx tsc --noEmit -p .` → only the known error; `npx tsx --test lib/platform/predictBetPushes.test.ts lib/platform/predictMomentum.test.ts` → PASS.
- [ ] **Step 6: Commit** `git commit -m "Predict notifications: Heating Up, Crowd Pile-On and Cash Out after a bet; Copycat reads the wallets once"`

### Task 4: After a score (#3, #5, #8, #9, #14)

**Files:**
- Create: `lib/notifications/predictMovesServer.ts`
- Modify: `lib/platform/predictOddsServer.ts` (end of `refreshPredictOdds`, after the changed prices are recorded, ~line 151)
- Test: `lib/platform/predictMomentum.test.ts` (add `movesWorthChecking`)

**Interfaces:**
- Consumes: Task 1 rules; Task 2 `sendPredict`, `recentCandles`; `tripWallets`; `sellValue`; `poolsFor` (predictPools.ts).
- Produces:
  - Pure `movesWorthChecking(changed: { key: string; outcome: number; price: number }[]): string[]` in predictMomentum.ts — the distinct keys; `[]` when nothing changed (test it: `[]` → `[]`).
  - `pushPredictMoves(input: { trip: SavedGolfTrip; pools: Pool[]; flow: Record<string, number[]>; b: number; changed: { key: string; outcome: number; price: number }[] }): void` — runs in `inBackground`, never throws.
- [ ] **Step 1:** In `refreshPredictOdds`, after `after` is recorded: `if (changed.length) pushPredictMoves({ trip: view.trip, pools: markets.flatMap(poolsFor), flow, b, changed })`. Not on the model-update branch (that's a one-time shift, not a move).
- [ ] **Step 2:** In `pushPredictMoves`: `keys = movesWorthChecking(changed)`; return if empty. ONE `recentCandles(tripId, keys, now - DAY_WINDOW)` and ONE `tripWallets(tripId)`.
- [ ] **Step 3: Fading Fast** — for each changed key+outcome, `fadingFast(moveSince(rows, key, outcome, now - HOUR))`; claim `predict-fade:<trip>:<key>:<outcome>:<day>` → everyone, `Pick`, `From`, `To`.
- [ ] **Step 4: Your Price Moved** — changed keys whose bet (before `@`/`:`) is `individualWinner` or `lowRoundToday` (no `|no:` keys): the outcome label is a player name → that member. `step = yourPriceStep(dayStart(rows, key, outcome, now), price)`; if step, claim `predict-yourprice:<trip>:<profile>:<key>:<day>:<step>` AND one of `predict-yourprice-day:<trip>:<profile>:<day>:1|2` → the player, `What`, `From`, `To`.
- [ ] **Step 5: Swing + Cash Out** — every wallet's `openSingles` whose key changed: bought = `paid / shares`, now = the changed price for that outcome. `swingDue` + claim `predict-swing:<trip>:<profile>:<key>:<outcome>:<at>:<day>` → holder, `Pick`, `From`, `To`. Cash Out as Task 3 Step 4 with the pool's chances from `pools` and `flow[key]`, `b` (same claim key, so it's never sent twice).
- [ ] **Step 6: Upset Watch** — changed keys matching `todayMatches:<round>:<i>` exactly (the match winner pool; outcomes `[left, "Halved", right]`): `upsetDue(dayStart(...), price, label)`; claim `predict-upset:<trip>:<key>:<outcome>:<day>` → everyone, `Pick` (the side's name), `From`, `To`.
- [ ] **Step 7:** `npm test` (expect only the 21 known failures listed in the Part 1 report: tripScoringWriteApi, golfTripReadApi, tripScoringReadApi, mockMatchSelection, loadMapLibre, accessPolicy) and `npx tsc --noEmit -p .` (only `laz-perf`).
- [ ] **Step 8: Commit** `git commit -m "Predict notifications: Fading Fast, Your Price Moved, Swing Alert, Cash Out and Upset Watch after a score"`

### Task 5: Hand-off

- [ ] **Step 1:** `node scripts/check-app-first.mjs` → passes.
- [ ] **Step 2:** In project_specs.md "Predict notifications, round 2", mark #1, #2, #3, #5, #8, #9, #14 "BUILT, Part 2" and list the "Calls I made" above under the table.
- [ ] **Step 3:** Owner test on the test trip after deploy (no SQL, no app build): 3 people bet the same side so it rises 15+ points in an hour (Heating Up); 5 bets from 3 people in 20 minutes (Pile-On); enter scores that drop a 40%+ favourite 15+ points (Fading Fast); hold a bet, then enter scores that swing it 30+ points (Swing Alert).
