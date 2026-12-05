# Wallet: money tab for games and challenges (A), with the real-money escrow upgrade plan (B)

**Side:** App + Server (Part A). Part B adds outside partners (payments, ID/location checks) and a legal opinion.
**Status:** APPROVED by the owner 2026-12-05. Not built yet.
**Owner decisions in this doc:** ledger approach, Pot + Per unit, challenges 1v1/2v2 first, Wallet in ☰ menu + Play home box, launch = A, B = written upgrade plan.

---

## 1. Why

Friends already play skins, Nassau, wolf and matches for money in the app. The app works out each player's +$ / −$, but then the job ends. Nobody knows the running total with each friend, and settling up happens from memory. The owner wants the app to **hold the money side of the game**: one pot, automatic results, a clear "who owes whom". The long-term goal is real escrow, where money is put in before the round and paid out automatically, as a feature that **sets Balata apart**.

Launch with **A (ledger)**: the app records and settles the math, and people pay each other outside the app (Venmo / Cash App). **B (real wallet + escrow)** is the planned upgrade. Section 9 of this doc is the full plan, so "what do we need to do to upgrade our escrow system?" has a ready answer.

A competitor, LoopGolf, already has a real-money wallet for friend games. What sets us apart is that the money is **built into everything we already have** (Play rounds, Trips, live scoring, Live sites), not the wallet by itself.

## 2. Goals, non-goals, anti-goals

**Goals (A)**
- A running, netted **tab between each pair of friends**, built from finished rounds with money on them (Play rounds, challenges, trip games).
- **Settle up**: Venmo / Cash App buttons with the amount filled in; "I paid" by the payer, "Got it" by the receiver.
- **Pot or Per unit** money for games where both make sense.
- **Challenges**: 1v1 and 2v2 matches with money on them, played three ways: All in, Nassau, Per hole.
- A history that is never edited, only added to, so B can build on it.

**Non-goals (A)**
- The app never holds, moves or touches real money. There is no card entry, bank linking or payout.
- No 3v3 / 4v4 (needs Play rounds with two groups; next update, section 8).
- No forcing anyone to pay. An unpaid debt just stays on the tab.
- Guests (people without an account) are not on anyone's tab.

**Anti-goals (a failure even if it works)**
- Amounts changing after someone has paid, with nobody told.
- The tab disagreeing with the money shown on the round's leaderboard (rule 13, same brain, same results).
- **Predict touching the Wallet in any way.** Predict prices other people's results. Linking it to money (real or tracked) turns it into a sportsbook. The Wallet is only for games where the people with money in are the ones playing.
- Any wording that makes the app look like it holds money in A. Say "owes" and "settle up", never "balance", "deposit" or "withdraw".

## 3. Constraints

- **App-first** (`docs/architecture/app-first.md`): screens in `mobile/`, logic in `lib/` (plain TypeScript), data through `/api/app/*` with a Bearer token, server address `https://www.themaroon.site`.
- **Same brain:** all $ comes from the existing game engine (`lib/platform/roundGames.ts` → `scoreGame`, `playerMoney`) and `roundMoneyByPlayer` (`lib/platform/roundBoard.ts`). The Wallet never re-does game math.
- **Database:** Supabase, server-only tables (service role, no RLS policies), like `round_game_money.sql`. The owner runs the SQL file by hand in Supabase.
- **Look:** maroon/cream/gold, Spectral, 16px gutter, gold-ring avatars, standard 85% slide-up with the maroon X, lifted boxes, fixed layout with no shifting between loading, empty and full states.
- **Apple:** a ledger that shows who owes whom is allowed (scorekeeping apps that settle through Venmo are on the App Store today). No in-app purchase is involved.

## 4. Approaches considered

1. **Work out the tab fresh each time** from saved rounds; save only the settle-up taps. Simple, but amounts silently change if a score is edited after payment, and it leaves nothing for B. *Rejected.*
2. **Ledger (picked by the owner, 2026-12-05).** When a round's money is final, the server writes frozen lines ("Cam owes Cade $20, Round at Balata, Dec 5"). Payments and corrections are lines too. The tab is the sum of the lines. This stops "but I already paid" arguments, gives every dollar a history, and is the base B needs: escrow just adds money-in / money-out lines.
3. *(Not offered: a third-party ledger service. That's overkill for tracked amounts and adds a vendor before we need one.)*

## 5. What already exists (build on it, don't redo it)

| Piece | Where | Note |
|---|---|---|
| All 17 games' money (+$/−$ per player, zero-sum) | `lib/platform/roundGames.ts` `scoreGame` → `GameResult.playerMoney` | The comment says "Money is only shown; nothing is paid in the app." |
| Skins **is already a pot** | `roundGames.ts` skins case: `stake` = each person's buy-in, pot split across skins won | No skins won → everyone gets their buy-in back (money all 0) |
| Match Play "per match" = **All in** | `config.stake` with no `matchPay`: each winner gets the stake, each loser pays it | 1v1 and 2v2 |
| 2v2 team bets | `config.teamBet` (`total` = All in, `nassau` = front/back/overall per player) | |
| Nassau with presses | `nassauStakes`, `autoPress` | |
| Per-round final $ per player, saved at round end | `saveRoundMoney` in `lib/platform/sharedRoundSave.ts` → `round_game_money` table | Net per player only, not who-owes-whom. **SQL not yet run in prod.** |
| Round invites (accept / decline) | `lib/platform/sharedRoundsServer.ts`, `/invites` screen | Used for challenges |
| Trip games with stakes | `lib/platform/tripGames.ts` (`myTripMoney`, `tripGameSettled`) | "Settled" there means "scores complete", not paid |
| ☰ menu | `mobile/src/components/play/PlayMenu.tsx` | Wallet row goes here |

## 6. Part A design

### 6.1 Money styles (Pot / Per unit)

The game form's **Bet** section (`mobile/src/components/setup/GameOptionsForm.tsx`) gets a **Pot / Per …** switch only where both make sense:

| Game | Pot (default) | Per unit |
|---|---|---|
| Skins | Already built: buy-in, split across skins won | **New:** `$ per skin`. Each skin won collects the stake from every other player (zero-sum). New config field `skinsPay?: "skin"` (missing = pot) |
| Match Play | Already built: All in, per person | **New:** `$ per hole`. Holes-up at the end × stake, each winner from one loser. New `matchPay` value `"hole"`. *(My call: it works for 2v2 too. Sides are the two teams, and each player on the winning side gets holes-up × stake from one loser. For team games it wins over `teamBet`, the same way `matchPay: "stroke"` does today.)* |
| Everything else | No change. Points / strokes games stay per unit, as today | |

Defaults: skins and challenges start as Pot / All in. Points games stay per unit. New fields go through `gameConfigFromJson` (`lib/platform/tripGamesRows.ts`) and the Play setup save, with tests like `roundGamesStakes.test.ts`.

### 6.2 Challenges (1v1, 2v2)

A challenge **is a Play round**. There's no new round type.
- Entry point: a **Challenge** button on Play (exact spot: owner reviews the mockup). It opens the normal round setup with **Match Play preselected**, players limited to 2 or 4, and the Bet section first.
- Three ways: **All in** (Match Play per match, or the 2v2 `teamBet total`), **Nassau** (existing), **Per hole** (new `matchPay: "hole"`). Amounts are **per person**: in a $20 2v2, each loser owes one winner $20.
- Invited friends get the normal round invite, labeled **"Challenge: $20 All in, 2v2"**. Accepting = joining the round.
- Handicaps: the game's existing Net / allowance settings.
- When the round ends, its money goes to the ledger like any other round.

### 6.3 When money becomes final (the moment lines are written)

- **Play rounds / challenges:** the same moment `saveRoundMoney` runs today (scorekeeper submit, last card in, or Finish round), but **only once the shared round's status is `ended`**. `saveRoundMoney` can be called more than once (the host save path in `sharedRoundSave.ts` and `/api/rounds/personal`). The first call on an ended round writes the lines. A later call with *different* numbers writes correction lines (6.5) instead of overwriting. Same numbers = nothing happens.
- **Trip games:** when the organizer **closes that trip round** (`TripRoundState.state = "closed"`), for each trip game that `tripGameSettled` says is complete. A game with missing scores writes nothing, and the Wallet shows "waiting on scores" for it. *(Builder's call how to hook the close action; it must run once per game, see 6.4.)*
- **Trip players → accounts:** trip games list players by name. The server maps each name to a profile through the trip's roster (the same lookup `meOn` relies on). A name with no linked account (an unclaimed historical participant, or a name not on the roster) is treated **exactly like a guest**: skipped. *(My call.)*
- Rounds with no money, a stake of 0, or guests only write nothing. Lines for a guest's share are skipped. *(My call: a guest's +$/−$ is simply left out. Because games are zero-sum, the account holders' lines may not add to zero when a guest played. That's fine: the tab only tracks what accounts owe each other.)*

### 6.4 Turning a round's result into "who owes whom"

The engine gives each player a net amount. The ledger needs pairs.
- **Match / Nassau / team bets:** pair each loser with the winner they played against. In 2v2, the losing side's first player pays the winning side's first player, second pays second, in playing order.
- **Everything else (skins pot, points games):** a simple, deterministic **settle-up pairing**. Sort by amount, then the biggest loser pays the biggest winner as much as they can, repeat. The same input always gives the same pairs. This is a pure `lib/` function with tests.
- **One set of lines per game, not per round** *(my call)*. A Play round with a main game plus side games (or earlier games after a "Next hole" switch) writes each game's pairs separately, labeled by game ("Skins · Balata", "Snake · Balata"). Each game's lines then match that game's $ on the leaderboard. This needs a per-game version of `roundMoneyByPlayer` (`lib/platform/roundBoard.ts`), which today only returns one net per player. Its total must still equal the existing net, and a test checks that.
- **Nassau = one line per pair for the whole game** *(my call)*: front, back, overall and presses are added up into one amount per pair, with a label like "Nassau · Memorial (front won, back lost, overall push)". A pair who come out even on the Nassau gets no line.
- Amounts are stored in **whole cents** (integers), never decimals in code.
- **Write once:** each line carries a source key that includes the game (`play:<roundId>:<gameIndex>` or `trip:<tripId>:<gameKey>`). Writing the same source twice does nothing (unique key). That's what makes a retry or a double-tap safe.

### 6.5 Corrections (a score fixed after money is final)

If a final game's money is recalculated later, the server compares the new pairs with the lines already written and adds **correction lines** for the difference ("+$5 correction: scores changed, Round at Balata"). It never edits old lines. Both people get a notification.

Where this can happen today:
- **Trip games:** organizer score edits (`golf_trip_organizer_score_edits`) after the round is closed. This is the main case.
- **Play rounds:** a repeat `saveRoundMoney` with different numbers (6.3). A player editing a submitted Play round only changes **their own copy** and never the group's money (`player_round_owner_edits.sql`, owner decision "own copy only after submit"). So Play money is final at submit, and there is **no new group score-edit feature** in this work.

### 6.6 Settle up

- On a friend's tab, if the net isn't $0: **Pay with Venmo** / **Pay with Cash App** (only the payer sees these) open the app with the amount and a note ("Balata: settle up") using each service's public payment link. If the other person hasn't saved their Venmo or Cash App username, the buttons show "Ask Cam to add Venmo".
- Venmo / Cash App usernames are new **optional fields in Settings → Account** (shown only to people you have a tab with).
- **"I paid $25"** (payer) writes a pending payment line. **"Got it"** (receiver) confirms it, and the tab drops by that amount. The receiver can also tap **"Mark as paid"** directly (cash on the course). The receiver can **decline** a pending "I paid" ("Didn't get it"), which removes it.
- Partial payments are allowed: any amount up to the owed amount.
- Notifications (through the existing catalog `lib/notifications/catalog.ts`): new money on your tab after a round; "Cam says he paid you $25"; correction added.

### 6.7 Screens (app)

**Wallet** (opened from the ☰ menu row "Wallet" and from the Play home box):
```
 Wallet
 ─────────────────────────
 You're up        +$45
 ─────────────────────────
 Cam B.     owes you  $25  ›
 Mike T.    owes you  $40  ›
 Jake R.    you owe   $20  ›
 ─────────────────────────
 Settled (3)              ›
```
- Rows sorted by size of the amount, with gold-ring avatars. Friends you're even with sit under **Settled**.
- Empty state (same size, no shifting): "No money games yet. Add a bet in your next round."

**A friend's tab** (85% slide-up):
```
 Cam B.          owes you $25
 [Pay with Venmo] [Cash App]      ← payer only
 [Mark as paid]                   ← receiver only
 ─────────────────────────────────
 Dec 5  Skins · Balata      +$30
 Dec 5  Correction (hole 7)  −$5
 Dec 2  Paid (confirmed)    −$20
 Nov 30 Nassau · Memorial   +$20
```
- Each round line opens that round's recap.
- A pending "I paid" shows at the top with **Got it / Didn't get it** (receiver) or "Waiting for Cam" (payer).

**Play home box:** a small lifted box "You're up $45 ›" / "You owe $20 ›" / hidden when everything is $0 and there's no history *(my call: hidden rather than "$0" to avoid clutter; it reserves no space, so it can't shift the screen)*. **Owner to confirm the spot on Play home in the mockup review.**

All Wallet states (loading, empty, owed, owing, pending payment, correction) go in as Conditionals in the /dev simulator (approved pattern).

### 6.8 Data (one new SQL file: `supabase/wallet_ledger.sql`)

Server-only, like `round_game_money.sql`.

`wallet_entries`, one row per line, never updated except a pending payment's status:
- `id` uuid
- `debtor_id`, `creditor_id` → `profiles.id` (never equal)
- `amount_cents` integer > 0
- `kind`: `game` | `correction` | `payment`
- `source_key` text (for example `play:<roundId>`, `trip:<tripId>:<gameKey>`; for payments, a new id)
- `label` text (for example "Skins · Balata"), `date_played` date
- `status`: `final` for game/correction; `pending` | `confirmed` | `declined` for payment
- `created_by`, `created_at`, `confirmed_at`
- unique (`source_key`, `debtor_id`, `creditor_id`, `kind`) where kind = 'game', so each game writes once

Net tab between two people = sum of their final game/correction lines one way, minus the other way, minus confirmed payments. One RPC or SQL view returns all of a person's tabs, and one returns one tab's lines.

`profiles` (or the existing preferences table): `venmo_username`, `cashapp_username`, both optional and checked for valid characters.

### 6.9 Server routes (`/api/app/wallet`, Bearer token)

- `GET /api/app/wallet`: my tabs (each friend, net cents, last activity) + my total.
- `GET /api/app/wallet/<profileId>`: one tab's lines + the other person's payment usernames.
- `POST /api/app/wallet/<profileId>/payment`: `{ amountCents }`. The payer says "I paid", or the receiver marks paid (confirmed straight away).
- `POST /api/app/wallet/payment/<id>`: `{ answer: "confirm" | "decline" }`, receiver only.
- Writes of game lines happen inside the existing round-end and trip-close server code, never from the app.

Permission rules: you only ever see lines where you are the debtor or creditor; only the receiver can confirm, decline or mark paid; amounts can't exceed what's owed; every amount is checked on the server.

### 6.10 Logic in `lib/` (pure, tested)

- `lib/wallet/pairs.ts`: net amounts + game sides → who-owes-whom pairs (6.4).
- `lib/wallet/tab.ts`: lines → net per friend, totals, sorted rows, Settled list.
- `lib/wallet/corrections.ts`: old pairs vs new pairs → correction lines.
- `lib/wallet/payLinks.ts`: Venmo / Cash App link builders with username checks.
- Tests: zero-sum checks, write-once, guest left out, rounding to cents, corrections, partial payments, declined payments.

### 6.11 What "done" looks like (A)

- Every line in 6.1–6.9 works on a real phone in Expo Go: a skins pot round, a per-skin round, a 1v1 All in challenge, a 2v2 Nassau challenge, a trip game, a score correction, a Venmo settle-up with "I paid" → "Got it", and a "Mark as paid".
- The amount on the Wallet matches the round leaderboard's $ for the same round.
- `npm test` + `npx tsc --noEmit` pass in `mobile/` and at the root; `scripts/check-app-first.mjs` is clean.
- `wallet_ledger.sql` (and `round_game_money.sql`, which this builds on) run in prod by the owner; the server is deployed before the app build that uses it.

## 7. What's left to the builder

Exact component split, the hook points for trip-round close and score edits (6.3, 6.5), the RPC-vs-view choice, Venmo/Cash App link formats (verify the current public link format), and notification copy. Anything that changes what players see goes back to the owner.

## 8. Next update after launch: 3v3 and 4v4 challenges

Needs Play rounds with **two groups** (Play holds 5 players today, `MAX_ROUND_PLAYERS` in `lib/platform/roundSetupForm.ts`). The design will follow how Trips handle groups: one match, two foursomes, both groups' scores feeding one team result, money to the ledger when both groups finish. That gets its own brainstorm and spec.

---

## 9. Part B: upgrade plan to a real wallet + escrow

**Answer to "what do we need to do to upgrade our escrow system?"** Work through these in order. Nothing in B gets built until steps 1–3 are done.

### 9.1 Legal (first, and it gates everything)

Hire a gaming lawyer (search "skill gaming attorney"; firms such as Ifrah Law publish on exactly this). Give them: "Friends put money into a pot, play their own golf round with handicaps, and the app pays the winners from the scores." Get a written opinion on:
1. **Skill vs chance:** does our setup pass each state's test (most use "does skill mostly decide the winner")? Do handicaps, random team picks (Vegas each hole, Sixes rotations) or carryovers hurt that?
2. **Which states to block.** Research flags Montana and South Carolina as banned and Arkansas, Tennessee, Louisiana and others as risky; the lawyer makes the final list. LoopGolf claimed about 43 states at launch.
3. **Our fee:** can we take a cut per pot or charge for instant cash-out (LoopGolf charges 1.75% for instant cash-out)? A cut changes the answer in some states.
4. **Money transmitter:** confirm that a licensed partner holding the funds (9.2) means we don't need our own state licenses.
5. Minimum age (18 or 21), tax forms for winners (1099 thresholds), terms of service, responsible-play rules, what to do with disputes.
6. Which games qualify. Some games (Wolf, Vegas per-hole teams) may need to be excluded from real money.

### 9.2 Partners

- **Payments partner that allows skill gaming** and holds funds in its own bank account on our behalf ("for benefit of" account), not ours. Candidates to contact: BankCard Services (LoopGolf's processor), Sightline, Trustly; also ask Paysafe and Nuvei. Regular Stripe won't accept this. Ask each: skill-gaming approval, deposit methods (bank, debit card), payout speed, fees, chargebacks, which states, KYC included or not.
- **ID + location checks:** GeoComply (IDComply for ID/age, geolocation for state) or whatever the payments partner bundles. Must run before deposits and before joining a real-money pot.

### 9.3 Apple and Google

- Apple Guideline 5.3: real-money gaming apps must be **free**; **no in-app purchase** for deposits; must have licensing/permission where used and be **geo-restricted** to those places. Apple has rejected skill-money apps for missing this.
- Before submitting, request a **one-on-one App Review consultation** (Apple Developer account → contact App Review).
- Check Google Play's real-money gaming policy (not yet researched).
- Real money stays **off** for anyone outside an allowed state; they keep A's ledger.

### 9.4 What we build in the app (on top of A's ledger)

The ledger already exists from A. B adds:
1. **Wallet balance:** new ledger kinds `deposit`, `withdrawal`, `hold`, `release`, `payout`, `fee`, mirrored from the partner's records (the partner is the source of truth for real money; we reconcile daily).
2. **Account checks:** ID/age + state check (9.2) the first time someone turns on real money; a "Real money" badge on their profile.
3. **Escrow pot:** when a real-money round or challenge starts, each player's buy-in moves from balance to a **hold**. Nobody can start the round until every player's hold succeeds.
4. **Automatic payout:** when the round's money becomes final (6.3), the same pairs logic (6.4) releases holds to the winners. For disputes, a short window (proposal: 15 minutes after the last card) where any player can flag "scores are wrong", which pauses payout until the group fixes the scores or an admin decides.
5. **Corrections after payout:** only inside the dispute window; after it closes, real-money results are final (unlike A).
6. **Add money / cash out** screens through the partner (bank or debit card), with instant cash-out fee if the lawyer approves it.
7. **Limits:** per-pot and per-day caps, self-exclusion and cool-off (responsible-play rules from 9.1).
8. **Admin:** an `/admin` page for disputes, refunds and reconciliation (website, desktop companion).
9. **Predict stays out.** Real money is only for games the depositing players play themselves.

### 9.5 Order of work for B

1. Lawyer opinion (9.1) → 2. Partner signed + sandbox keys (9.2) → 3. Apple consultation (9.3) → 4. Build 9.4 against the partner's sandbox, behind a switch only developer accounts can see (`APP_DEVELOPER_EMAILS`) → 5. Test with real small amounts among the team in an allowed state → 6. App Store submission with the geo-restriction → 7. Turn on state by state.

### 9.6 Sources (from research on 2026-12-05)

- Apple guideline 5.3 discussions: https://developer.apple.com/forums/thread/95279, https://developer.apple.com/forums/thread/825845, guidelines https://developer.apple.com/appstore/resources/approval/guidelines.html
- LoopGolf: https://apps.apple.com/us/app/loopgolf-club/id1616033105, https://golf.com/lifestyle/loopgolf-computing-paying-golf-bets/?amp=1, https://sbcamericas.com/2022/09/22/loopgolf-cashless-gaming-bankcard/
- Skill-gaming state law: https://www.firstamendment.com/skill-gaming-states/, https://www.ifrahlaw.com/ifrah-on-igaming/gambling-on-skill-enforcement-of-gambling-laws-against-skill-games-in-outlier-states/paged-3/5/
- GeoComply / Sightline: https://www.geocomply.com/industries/gaming, https://sightlinepayments.com/news/sightline-selects-geocomply-for-identity-and-geolocation-compliance-services
- Research is not legal advice; the lawyer's opinion replaces anything here that conflicts.
