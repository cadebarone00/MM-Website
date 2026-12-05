# Wallet (Part A: money tab) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A running, netted money tab between friends, built from finished Play rounds, 1v1/2v2 challenges and trip games, settled outside the app (Venmo / Cash App) with "I paid" → "Got it".

**Architecture:** The existing game engine (`lib/platform/roundGames.ts`) already produces each player's $. New pure `lib/wallet/*` code turns one game's result into who-owes-whom pairs, diffs them for corrections, and adds lines into tabs. One server-only Supabase table `wallet_entries` stores frozen lines. The server writes game lines at Play round end (next to `saveRoundMoney`) and syncs trip games when someone opens the Wallet. The Expo app reads it all through `/api/app/wallet*`.

**Tech Stack:** TypeScript, Next.js API routes, Supabase (Postgres RPCs, service role), Expo / React Native, `tsx --test` (node:test + assert/strict), PGlite for SQL tests.

**Spec:** `docs/superpowers/specs/2026-12-05-wallet-design.md` (Part A, sections 1–8). Read it before any task.

## Global Constraints

- App-first: screens in `mobile/`, logic in `lib/` as plain TypeScript (no window/document/Next imports), app data only through `/api/app/*` with `Authorization: Bearer`, server base `https://www.themaroon.site`.
- Same brain: every $ comes from `scoreGame` / `roundGameView`. The wallet never re-does game math.
- Amounts are integer **cents** in `lib/wallet`, SQL and the API. Convert from engine dollars exactly once (`Math.round(x * 100)`).
- Lines are never edited or deleted. Only a payment's `status` changes (`pending` → `confirmed` | `declined`).
- Guests and trip names with no linked profile are skipped, never written.
- Predict code (`lib/platform/predict*`) is never imported by wallet code, and the reverse.
- Copy: say "owes", "you owe", "settle up", "Paid". Never "balance", "deposit", "withdraw" or "bet slip".
- Look: maroon / cream / gold, Spectral (Barlow only for tiny ALL-CAPS labels), `--page-gutter` 16px, gold-ring `Avatar`, standard `SlideUp` + `SheetClose`, `LiftedBox`, fixed layout with no shifting between loading / empty / full.
- SQL files are server-only (no RLS policies, `service_role` grants only, like `supabase/round_game_money.sql`), safe to run more than once, with a header comment (purpose, prerequisites, undo). The owner runs them by hand.
- Several agents share this working tree: commit only your own files, and never stash, reset or check out.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Tests: root `npm test`, `mobile/` `npm test` + `npx tsc --noEmit`, `node scripts/check-app-first.mjs`.

## Review Focus

1. **Uneven pot splits:** a $20 three-way skins pot gives amounts like $6.67, and the cents must still add up exactly. Pairs must never invent or lose a cent (test in Task 3).
2. **Double taps and retries:** "I paid" tapped twice, or round end firing twice, must give one pending payment and one set of game lines (tests in Tasks 5 and 6).
3. **A payment bigger than what's owed, or the wrong person confirming:** the server refuses both. The payer can't confirm their own payment (test in Task 5).
4. **Deleted accounts:** a profile delete cascades its lines away and the other person's tab just drops that friend, with no crash (test in Task 5).
5. **Old app builds / server not deployed yet:** the Wallet shows a calm "Wallet isn't switched on yet" (503 `not_installed`) instead of an error, and the Play home box stays hidden (test in Task 8).

---

### Task 1: Engine: Per skin and Per hole money

**Files:**
- Modify: `lib/platform/roundGames.ts` (`GameConfig`, `stakeUnit`, skins case ~L386, match case ~L297)
- Modify: `lib/platform/tripGamesRows.ts` (`gameConfigFromJson`) and the Play setup's game-config parser (find where `matchPay` is read in `lib/platform/personalRound.ts` / `roundSetupForm.ts`; add the new values right next to it)
- Test: `lib/platform/roundGamesStakes.test.ts`, `lib/platform/tripGamesRows.test.ts`

**Interfaces:**
- Produces: `GameConfig.skinsPay?: "skin"` (missing = pot); `GameConfig.matchPay?: "stroke" | "hole"`; `stakeUnit("skins")` returns `"skin"` when `skinsPay === "skin"` (add an optional `config` argument: `stakeUnit(id: GameId, config?: Pick<GameConfig, "skinsPay" | "matchPay">)`).

- [ ] **Step 1: Write failing tests** in `roundGamesStakes.test.ts`:
  - `test("per skin: each skin collects the stake from every other player")`: 3 players, `skinsPay: "skin"`, `stake: 5`, P0 wins 2 skins, P1 wins 1 → playerMoney `[15, 0, -15]` (P0: 2×$5×2 others = 20, minus P1's skin 5 = 15; P1: 5×2 − 2×5 = 0; P2: −10 − 5 = −15). Sum = 0.
  - `test("per hole 1v1: holes up × stake")`: Match Play, `matchPay: "hole"`, `stake: 5`, P0 finishes 3 UP → `[15, -15]`.
  - `test("per hole 2v2: each winner gets holes up × stake from one loser")`: 4 players, teams `[0,0,1,1]`, team 0 finishes 2 UP, `stake: 10`, plus a `teamBet: { kind: "total", amount: 50 }` that must be ignored → `[20, 20, -20, -20]`.
  - `test("all square per hole pays nothing")` → all 0.
  - `test("skins pot unchanged")`: same card as the per-skin test with no `skinsPay` keeps today's numbers (copy an existing pot assertion).
  - In `tripGamesRows.test.ts`: `gameConfigFromJson({ id: "skins", skinsPay: "skin", ... })` keeps `skinsPay`; `matchPay: "hole"` kept; `skinsPay: "nonsense"` dropped.
- [ ] **Step 2: Run** `npx tsx --test lib/platform/roundGamesStakes.test.ts lib/platform/tripGamesRows.test.ts`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** Skins per skin: reuse `pairwiseMoney(skins, stake)`. Per hole: in the `"match"` branch, `matchPay === "hole"` → each winner `+abs(up) × stake`, each loser `−abs(up) × stake`, checked before the `teamBet` handling, the same way `"stroke"` is. Update the doc comments on the fields with "(owner 2026-12-05, Wallet)".
- [ ] **Step 4: Run** the same command, then `npm test`. Expected: PASS, nothing else broken.
- [ ] **Step 5: Commit** `feat(wallet): per-skin and per-hole money in the game engine`.

### Task 2: Per-game money for a finished Play round

**Files:**
- Modify: `lib/platform/roundBoard.ts` (next to `roundMoneyByPlayer` ~L205)
- Test: `lib/platform/roundBoard.test.ts` (or the file that already tests `roundMoneyByPlayer`; find it with grep)

**Interfaces:**
- Produces:
```ts
export interface RoundGameMoney {
  gameIndex: number;            // 0 = main game, then side games, then earlier games, in a stable order
  game: string;                 // display name, e.g. "Skins", "Nassau", "Snake"
  /** Match / Nassau / team-bet games only: the two sides as profile ids (guests left out), in playing order. */
  sides: [string[], string[]] | null;
  money: { profileId: string; cents: number }[];  // joined players only, non-zero or zero
}
export function roundMoneyByGame(round: Pick<SharedRound, "host" | "players" | "holes" | "guestHoles" | "setup" | "picks">): RoundGameMoney[]
```
- `[]` when nothing had money. Reads the same `roundGameView` that `roundMoneyByPlayer` uses (main `result.playerMoney`, `sideMoney`, earlier games).

- [ ] **Step 1: Write failing tests:**
  - `test("per-game money adds up to roundMoneyByPlayer")`: build a round with a main Skins game + one side game (copy a fixture from the existing `roundMoneyByPlayer` test). For each player, the sum of `cents` across games equals `Math.round(money × 100)` from `roundMoneyByPlayer`.
  - `test("match game reports its sides")`: a 2v2 Match Play round → `sides` holds the two teams' profile ids.
  - `test("guest left out")`: a round with a guest → the guest's id never appears.
  - `test("no money → empty list")`.
- [ ] **Step 2: Run** `npx tsx --test lib/platform/roundBoard.test.ts`. Expected: FAIL (not exported).
- [ ] **Step 3: Implement `roundMoneyByGame`.** If `sideMoney` doesn't keep per-game totals today, extend what `roundGameView` returns (add the per-game arrays it already adds up into `total`). Don't change `roundMoneyByPlayer`'s output.
- [ ] **Step 4: Run** the test file + `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(wallet): per-game money for a finished Play round`.

### Task 3: Pure wallet logic: pairs and corrections

**Files:**
- Create: `lib/wallet/pairs.ts`, `lib/wallet/corrections.ts`
- Test: `lib/wallet/pairs.test.ts`, `lib/wallet/corrections.test.ts`

**Interfaces:**
- Produces:
```ts
export interface Pair { debtorId: string; creditorId: string; cents: number }   // cents > 0, debtor !== creditor
export function gamePairs(money: { profileId: string; cents: number }[], sides: [string[], string[]] | null): Pair[]
export interface CorrectionLine { debtorId: string; creditorId: string; cents: number }
/** Net per unordered pair: new minus already written. Only pairs whose net changed. */
export function correctionLines(written: Pair[], fresh: Pair[]): CorrectionLine[]
```

- [ ] **Step 1: Write failing tests** (`pairs.test.ts`):
  - `test("sides: each loser pays the winner in the same position")`: sides `[[a,b],[c,d]]`, cents a+2000 b+2000 c−2000 d−2000 → `[{c→a 2000},{d→b 2000}]`.
  - `test("1v1 sides")` → one pair.
  - `test("no sides: biggest loser pays biggest winner, deterministic")`: skins pot `{a:+3000, b:+1000, c:−2000, d:−2000}` → `[{c→a 2000},{d→a 1000},{d→b 1000}]`. Ties broken by profileId ascending. Same input in shuffled order → same output.
  - `test("uneven cents still add up")`: `{a:+1333, b:+667, c:−2000}` → pairs total exactly 2000 and each creditor gets exactly their amount.
  - `test("money not adding to zero (a guest was left out) pays out only what matches")`: `{a:+2000, b:−1500}` → `[{b→a 1500}]`.
  - `test("all zero → no pairs")`.
  - `corrections.test.ts`: written `[{c→a 2000}]`, fresh `[{c→a 1500}]` → `[{a→c 500}]`; fresh flips direction `[{a→c 1000}]` → `[{a→c 3000}]`; identical → `[]`; a new pair appears → it's a correction line too.
- [ ] **Step 2: Run** `npx tsx --test lib/wallet/pairs.test.ts lib/wallet/corrections.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** `gamePairs` with sides: pair by index; if the losing side has a member with no matching winner (guest left out), fall back to the greedy rule for the leftovers. Greedy rule: sort creditors and debtors by amount desc, then profileId asc; pay `min(owed, due)`, repeat.
- [ ] **Step 4: Run** the tests. Expected: PASS.
- [ ] **Step 5: Commit** `feat(wallet): who-owes-whom pairs and corrections`.

### Task 4: Pure wallet logic: tabs and pay links

**Files:**
- Create: `lib/wallet/tab.ts`, `lib/wallet/payLinks.ts`
- Test: `lib/wallet/tab.test.ts`, `lib/wallet/payLinks.test.ts`

**Interfaces:**
- Produces:
```ts
export type EntryKind = "game" | "correction" | "payment";
export type EntryStatus = "final" | "pending" | "confirmed" | "declined";
export interface WalletEntry { id: string; debtorId: string; creditorId: string; cents: number; kind: EntryKind; status: EntryStatus;
  label: string; datePlayed: string | null; sourceKey: string; createdAt: string; createdBy: string }
/** + = they owe me, − = I owe them. Counts final game/correction lines and confirmed payments only. */
export function netCents(me: string, other: string, entries: WalletEntry[]): number
export interface TabRow { otherId: string; cents: number; lastAt: string; pending: boolean }
export function tabRows(me: string, entries: WalletEntry[]): { open: TabRow[]; settled: TabRow[]; totalCents: number }
export function formatCents(cents: number): string   // 2500 → "$25", 2550 → "$25.50", −2000 → "$20" (sign shown by the words, not here)
export const USERNAME_RULES: { venmo: RegExp; cashapp: RegExp }   // venmo /^[A-Za-z0-9_-]{5,30}$/, cashapp /^[A-Za-z][A-Za-z0-9]{0,19}$/ (no $)
export function venmoLink(username: string, cents: number, note: string): string | null
export function cashAppLink(username: string, cents: number): string | null
```

- [ ] **Step 1: Write failing tests:** net with game + correction + confirmed payment; pending and declined payments ignored; `open` sorted by `abs(cents)` desc; zero-net friends go to `settled`; `pending` true when a pending payment exists between the two; `totalCents` = sum of open; `formatCents` cases above; bad usernames → `null`; link tests assert the exact strings: `venmoLink("cam-b", 2500, "Balata: settle up")` → `"https://venmo.com/cam-b?txn=pay&amount=25.00&note=Balata%3A%20settle%20up"`, `cashAppLink("camb", 2500)` → `"https://cash.app/$camb/25.00"`. **Before writing these two expected strings, check the current public Venmo / Cash App link formats** (spec section 7) and use whatever they are today.
- [ ] **Step 2: Run** `npx tsx --test lib/wallet/tab.test.ts lib/wallet/payLinks.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS. Also confirm `mobile/` can import `@/lib/wallet/tab` (it already imports `@/lib/platform/*`; `npx tsc --noEmit` in `mobile/`).
- [ ] **Step 5: Commit** `feat(wallet): tab totals and Venmo / Cash App links`.

### Task 5: Database: `supabase/wallet_ledger.sql`

**Files:**
- Create: `supabase/wallet_ledger.sql`
- Test: `lib/wallet/walletDatabase.test.ts` (PGlite, same setup style as `lib/platform/tripScoringDatabase.test.ts` / `lib/profile/roundGameMoneyDatabase.test.ts`)

**Interfaces (SQL, all `security definer`, `set search_path = public`, execute granted to `service_role` only):**
- Table `wallet_entries` exactly as spec 6.8, plus `check (debtor_id <> creditor_id)`, `check (amount_cents > 0)`, FKs `on delete cascade`, partial unique index on `(source_key, debtor_id, creditor_id)` where `kind = 'game'`, and a partial unique index on `(least(debtor_id, creditor_id), greatest(debtor_id, creditor_id))` where `kind = 'payment' and status = 'pending'` (one pending payment per pair).
- `profiles` + `venmo_username text`, `cashapp_username text` (nullable, checked with the same patterns as `USERNAME_RULES`).
- `wallet_write_lines(p_source text, p_kind text, p_label text, p_date date, p_lines jsonb) returns integer`: inserts `[{debtor, creditor, cents}]`. For `game`, conflicts do nothing. Returns the rows inserted.
- `wallet_game_lines(p_source text) returns jsonb`: every game + correction line already written for that source (used to diff).
- `list_my_wallet(p_profile uuid) returns jsonb`: every entry where I'm debtor or creditor, plus `{id, name, username, photo_url}` for each other person.
- `get_wallet_tab(p_profile uuid, p_other uuid) returns jsonb`: that pair's entries + the other's venmo/cashapp usernames (only when the two share at least one entry).
- `wallet_add_payment(p_profile uuid, p_other uuid, p_cents integer) returns uuid`: if `p_profile` currently owes `p_other` → a `pending` payment (debtor = me). If `p_other` owes `p_profile` (the receiver marking paid) → a `confirmed` payment (debtor = other). Refuses (`raise exception` with a readable message): cents ≤ 0, cents > what's owed, net = 0, a second pending.
- `wallet_answer_payment(p_profile uuid, p_payment uuid, p_answer text) returns void`: only the creditor, only on `pending`; sets `confirmed` (+ `confirmed_at`) or `declined`.
- `set_my_pay_usernames(p_profile uuid, p_venmo text, p_cashapp text) returns void`.

- [ ] **Step 1: Write failing database tests:** write game lines twice → second insert count 0; correction lines insert every time; list only returns my entries; payer pending → receiver confirms → net drops; payer can't confirm own; stranger can't answer; over-payment refused; second pending refused; receiver "mark paid" = confirmed at once; declined payment doesn't count; deleting a profile removes its lines; bad Venmo username refused; usernames hidden in `get_wallet_tab` for two people with no shared entries.
- [ ] **Step 2: Run** `npx tsx --test lib/wallet/walletDatabase.test.ts`. Expected: FAIL (file missing).
- [ ] **Step 3: Write the SQL file.** Net in SQL must match `netCents` (final game/correction + confirmed payments).
- [ ] **Step 4: Run** the tests + `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(wallet): wallet_ledger.sql (not run in prod)`.

### Task 6: Server: write lines at Play round end, plus notifications

**Files:**
- Create: `lib/wallet/walletServer.ts` (`import "server-only"`)
- Modify: `lib/platform/sharedRoundSave.ts` (call next to `saveRoundMoney`, ~L40, and wherever else `saveRoundMoney` is called, e.g. `/api/rounds/personal`; find with grep)
- Modify: `lib/notifications/catalog.ts` (+ its test's expectations)
- Test: `lib/wallet/walletServer.test.ts` (inject a fake db, like other `*Server` tests do)

**Interfaces:**
- Consumes: `roundMoneyByGame` (Task 2), `gamePairs` / `correctionLines` (Task 3), the SQL functions (Task 5), `sendPush` from `lib/notifications/pushServer.ts`.
- Produces:
```ts
export async function recordGameLines(input: { sourceKey: string; label: string; datePlayed: string; pairs: Pair[] }): Promise<"written" | "corrected" | "unchanged" | "not_installed" | "failed">
export async function recordPlayRound(shared: SharedRound): Promise<void>   // never throws; only when shared.status === "ended"
```
- Source keys: `play:<roundId>:<gameIndex>`. Label: `"<game> · <course name>"`.
- Catalog entries (`approved: false` until the owner signs off the wording): `wallet_new_money` ("You won $25 from Cam" / "You owe Cam $25", link `/wallet`), `wallet_payment_sent` ("Cam says he paid you $25. Tap to confirm."), `wallet_payment_answered` ("Cade confirmed your $25"), `wallet_correction` ("Scores changed: +$5 with Cam"). Switch: reuse the closest existing switch in `NOTIFICATION_SWITCHES` (rounds / results); don't add a new one.

- [ ] **Step 1: Write failing tests:** first call writes game lines → `"written"` and sends `wallet_new_money` to each person in a pair (one push per person per round, adding that round's games together); same pairs again → `"unchanged"` and nothing inserted; different pairs → correction lines via `correctionLines` → `"corrected"`, plus a `wallet_correction` push to both people; a round not `ended` writes nothing; missing table (`42P01` / `42883`) → `"not_installed"`, no throw; a round with no money → no calls.
- [ ] **Step 2: Run** `npx tsx --test lib/wallet/walletServer.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement**, and hook `recordPlayRound` in after every `saveRoundMoney` call.
- [ ] **Step 4: Run** the tests + `npm test` (catalog test included). Expected: PASS.
- [ ] **Step 5: Commit** `feat(wallet): record Play round money on the tab`.

### Task 7: Server: trip games sync

**Files:**
- Modify: `lib/wallet/walletServer.ts`
- Test: `lib/wallet/walletServerTrips.test.ts`

**Interfaces:**
- Consumes: `loadPlayedTripRound` (`lib/platform/tripScoringServer.ts`), saved trip games (`get_trip_games` / `tripGameFromSaved`), `tripGameSettled` + `tripGameResult` (`lib/platform/tripGames.ts`), `recordGameLines`.
- Produces: `export async function syncMyTripGames(profileId: string, now?: Date): Promise<void>`. Never throws. Called by `GET /api/app/wallet` before reading.

**Decision (replaces the spec's "when the organizer closes the round", which has no server action today):** a trip game's money becomes final once **its round's date is before the trip's today** (`tripToday`) **and** `tripGameSettled` is true. Run it on Wallet open, only for trips whose last round was in the past 60 days. Same source key → write-once; organizer score edits later produce correction lines through `recordGameLines`.

- [ ] **Step 1: Find how the app builds the `match` it passes to `<TripGames match={source}>`** in `mobile/src/components/trips/TripGolf.tsx`, and build the same `GolfMatchPreview` on the server from `loadPlayedTripRound`. Map each game player's name → profile id through the trip roster. Names with no profile are dropped (spec 6.3). Write a short note in the file of which function did it.
- [ ] **Step 2: Write failing tests** (fake loaders): settled game on a past day → lines written with key `trip:<tripId>:<gameKey>`; same-day game → nothing; unsettled game → nothing; unlinked name skipped; changed scores → correction; a trip outside 60 days skipped.
- [ ] **Step 3: Run** `npx tsx --test lib/wallet/walletServerTrips.test.ts`. Expected: FAIL.
- [ ] **Step 4: Implement `syncMyTripGames`.**
- [ ] **Step 5: Run** the tests + `npm test`. Expected: PASS.
- [ ] **Step 6: Commit** `feat(wallet): trip games land on the tab`.

### Task 8: API routes

**Files:**
- Create: `app/api/app/wallet/route.ts`, `app/api/app/wallet/[profileId]/route.ts`, `app/api/app/wallet/[profileId]/payment/route.ts`, `app/api/app/wallet/payment/[id]/route.ts`, `app/api/app/wallet/pay-names/route.ts`
- Modify: `lib/wallet/walletServer.ts` (readers: `myWallet`, `walletTab`, `addPayment`, `answerPayment`, `setPayNames`, returning the `Result<T>` shape from `lib/platform/eventInvitesServer.ts`)
- Test: `lib/wallet/walletApi.test.mts` (same style as `lib/platform/tripScoringReadApi.test.mts`)

**Interfaces (reply bodies; all use `signedInProfile` / `reply` / `json` from `lib/platform/eventInvitesRequest.ts`, `Cache-Control: private, no-store`):**
- `GET /api/app/wallet` → `{ ok, rows: TabRow & { name, username, photoUrl }[], settled: same[], totalCents, payNames: { venmo, cashapp } }` (runs `syncMyTripGames` first)
- `GET /api/app/wallet/<profileId>` → `{ ok, other: { id, name, username, photoUrl, venmo, cashapp }, netCents, entries: WalletEntry[] }`
- `POST /api/app/wallet/<profileId>/payment` `{ cents }` → `{ ok, id }`; sends `wallet_payment_sent` when pending
- `POST /api/app/wallet/payment/<id>` `{ answer: "confirm" | "decline" }` → `{ ok }`; sends `wallet_payment_answered`
- `POST /api/app/wallet/pay-names` `{ venmo, cashapp }` → `{ ok }`
- Missing table → 503 `{ ok: false, error: "Wallet isn't switched on yet." }` (override the default `reply` wording).

- [ ] **Step 1: Write failing API tests:** signed out → 401; bad body (`cents` missing, not an integer, ≤ 0; `answer` other) → 400; refused by the database → 400 with its message; not installed → 503 with the wallet wording; happy paths return the shapes above.
- [ ] **Step 2: Run** `npx tsx --test lib/wallet/walletApi.test.mts`. Expected: FAIL.
- [ ] **Step 3: Implement** the routes + readers.
- [ ] **Step 4: Run** the tests + `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(wallet): /api/app/wallet routes`.

### Task 9: App: Wallet screens, ☰ row, Play home box, pay usernames

**Files:**
- Create: `mobile/src/lib/walletApi.ts`, `mobile/src/app/wallet.tsx`, `mobile/src/components/wallet/FriendTab.tsx`, `mobile/src/components/wallet/WalletHomeBox.tsx`, `mobile/src/lib/walletUi.ts`
- Modify: `mobile/src/components/play/PlayMenu.tsx` (`items`: add `{ label: "Wallet", icon: "wallet-outline", action: () => open("/wallet") }` after "Your Activity"), `mobile/src/app/(tabs)/index.tsx` (Play home: `WalletHomeBox`), `mobile/src/components/settings/AccountParts.tsx` (Venmo + Cash App username fields)
- Test: `mobile/src/lib/walletUi.test.ts`

**Interfaces:**
- Consumes: `apiGet` / `apiJson` (`mobile/src/lib/api.ts`), `tabRows` / `formatCents` / `venmoLink` / `cashAppLink` (`@/lib/wallet/*`).
- Produces (`walletUi.ts`, pure):
```ts
export function rowWords(cents: number): { verb: "owes you" | "you owe"; amount: string }
export function homeBoxWords(totalCents: number, hasHistory: boolean): string | null  // "You're up $45" / "You owe $20" / "You're even" / null (no history: hidden)
export function friendTabActions(netCents: number, pending: { mine: boolean } | null, other: { venmo: string | null; cashapp: string | null }):
  { pay: ("venmo" | "cashapp" | "ask")[]; markPaid: boolean; answer: boolean; waiting: boolean }
```

- [ ] **Step 1: Write failing tests** for `walletUi.ts`: positive/negative/zero words; hidden box without history; when I owe → pay buttons (or `"ask"` when the other has no usernames), no Mark as paid; when I'm owed → Mark as paid, no pay buttons; a pending payment I sent → `waiting`; a pending payment to me → `answer`.
- [ ] **Step 2: Run** `cd mobile && npx tsx --test src/lib/walletUi.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `walletUi.ts`, then the screens** following the spec 6.7 sketches: Wallet list (total, open rows with avatars, Settled row, fixed-size empty state "No money games yet. Add a bet in your next round."), FriendTab slide-up (header amount, actions, pending block, history lines; a round line opens its recap where a recap route exists), the home box (a `LiftedBox` that takes no space when hidden), the pay-username fields with `USERNAME_RULES` checks. The pay buttons use `Linking.openURL` with the link from `payLinks`; "I paid $X" opens an amount field prefilled with the full amount (partial allowed). A 503 shows "Wallet isn't switched on yet." and hides the home box.
- [ ] **Step 4: Run** `cd mobile && npm test && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Check in the iOS simulator / Expo Go** against the local server: list, empty, owed, owing, pending, Venmo link opens. Note anything not checked.
- [ ] **Step 6: Commit** `feat(wallet): Wallet screens in the app`.

### Task 10: App: Pot / Per switch and Challenges

**Files:**
- Modify: `mobile/src/components/setup/GameOptionsForm.tsx` (Bet section), `lib/platform/personalRound.ts` (`PersonalRoundSetup.challenge?: true` + its parser), the Play setup screen `mobile/src/app/rounds/new.tsx`, `mobile/src/components/play/RoundInvites.tsx` (+ the `/invites` screen row)
- Create: `lib/platform/challenge.ts`
- Test: `lib/platform/challenge.test.ts`, `lib/platform/roundSetupForm.test.ts`

**Interfaces:**
- Produces (`challenge.ts`):
```ts
export type ChallengeWay = "allIn" | "nassau" | "perHole";
/** The config a challenge starts with: Match Play (allIn / perHole) or Nassau, stake per person. */
export function challengeConfig(way: ChallengeWay, players: 2 | 4, amount: number, teams?: number[]): GameConfig
/** "Challenge: $20 All in, 2v2" / "Challenge: $5 Nassau, 1v1" / "Challenge: $2 Per hole, 2v2"; null when the setup isn't a challenge. */
export function challengeLabel(setup: PersonalRoundSetup): string | null
```
- 2v2 All in = `teamBet: { kind: "total", amount }`; 1v1 All in = `stake` with no `matchPay`; Per hole = `matchPay: "hole"`; Nassau = `nassauStakes: [a, a, a]` (2v2: `teamBet: { kind: "nassau", ... }`).

- [ ] **Step 1: Write failing tests:** each way × 1v1 / 2v2 gives the configs above; `challengeLabel` strings above; the setup parser keeps `challenge: true` and drops other values; `scoreGame` on a `challengeConfig("allIn", 4, 20, [0,0,1,1])` result where team 0 wins → `[20, 20, -20, -20]`.
- [ ] **Step 2: Run** `npx tsx --test lib/platform/challenge.test.ts lib/platform/roundSetupForm.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `challenge.ts`; the **Pot / Per skin** and **Per match / Per hole** pill switch in the Bet section (only for Skins and Match Play, `PillToggle`); a **Challenge** button on Play (put it beside the existing start-a-round entry; show the owner a screenshot before committing the spot) that opens round setup with `challenge: true`, 2 or 4 players only, a 3-way choice (All in / Nassau / Per hole) + amount first; invites show `challengeLabel` in place of the normal line.
- [ ] **Step 4: Run** root `npm test`, then `cd mobile && npm test && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(wallet): pot or per-unit money and 1v1 / 2v2 challenges`.

### Task 11: /dev simulator Conditionals + finish

**Files:**
- Modify: the Expo simulator's Building blocks / Simulators area (`mobile/src/app/dev/blocks.tsx` and its sim registry; follow how existing screens add Conditionals) and the website `/dev` simulator under Play → Main (see memory "Simulator feature groups")
- Modify: `project_specs.md` (Wallet section status line), `docs/superpowers/specs/2026-12-05-wallet-design.md` (Status line)

- [ ] **Step 1: Add Wallet Conditionals** with fake data (no server): Loading, Empty, Owed, Owing, Pending (sent), Pending (to me), Correction line, Not switched on.
- [ ] **Step 2: Run** root `npm test`, `cd mobile && npm test && npx tsc --noEmit`, `node scripts/check-app-first.mjs`. Expected: all pass / clean.
- [ ] **Step 3: Update the status lines** to "BUILT <date>, not phone-checked; `supabase/wallet_ledger.sql` NOT run; needs website deploy before the app build".
- [ ] **Step 4: Commit** `feat(wallet): simulator states + status`.
- [ ] **Step 5: Hand-off list for the owner:** run `supabase/round_game_money.sql` (if not yet) and `supabase/wallet_ledger.sql` in Supabase → push + promote the website → phone-check every line of spec 6.11.
