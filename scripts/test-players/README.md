# Test players

Eleven pretend golfers (Test 1 … Test 11, @test01 … @test11) for testing a full trip with only two real people.
They are real Balata accounts on the live site, so everything (boards, matches, Predict, notifications to you) works.

1. **Once:** `npx tsx scripts/test-players/setup.ts` makes them (already done 2026-12-15). Logins stay in
   `accounts.local.json` on this Mac only.
2. **Each test:** `npx tsx scripts/test-players/server.ts`, then open the link it prints.
3. Build a trip in the app and add `test01` … `test11` by username. On the page: **Accept All Invites**.
4. During a round: paste the trip link, pick the round, **Load Round**. Tap a box to type a score, or use **Fill Hole** /
   **Fill Up To That Hole**. **Attest (Agree)** then **Submit Cards** at the end.
5. **Predict:** Load Bets → pick a bet, an outcome, a test player, an amount → Place Bet.
6. **Past rounds (for Predict):** `npx tsx scripts/test-players/rounds.ts` gives each test player without rounds 10 made-up
   ones on "Test Course", played to their handicap. Take them away: add `--delete`.
7. **Cleanup:** Take Test Players Off This Trip. Delete the accounts for good: `npx tsx scripts/test-players/setup.ts --delete`.
