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

# Full-trip rehearsal

Twelve brand-new testers play the whole Maroon Masters by themselves: sign up, create the trip, join, set the matches,
play all 8 rounds, finish, and check every result against answers worked out beforehand. Nothing is tapped on a phone:
the script uses the same server doors the app uses. Spec: `project_specs.md` "Full-trip rehearsal".

**On this computer (safe, repeatable, about 40 minutes):**

1. `npx tsx scripts/test-players/practice.ts` and leave that window open. It builds a practice database from every file
   in `supabase/` and starts the website against it. Nothing reaches the live site.
2. In a second window: `npx tsx scripts/test-players/full-trip.ts --practice`
   (add `--clean` to play it with nobody misbehaving).
3. Each step prints as it happens. The report is saved in `out/` and its name is printed at the end.

**On the live site (only when the owner says go):**

1. `npx tsx scripts/test-players/full-trip.ts --live` and type YES. It makes 12 tester accounts and one private trip
   called "ZZ Rehearsal (test)". The real Maroon Masters trip is never touched.
2. Look at the finished trip on a phone if you like.
3. `npx tsx scripts/test-players/full-trip.ts --live --cleanup` removes the trip and the 12 accounts.

**The files:** `full-trip.ts` (the run), `fullTripPlan.ts` (the fixed scores and the right answers),
`maroonMastersSetup.ts` (the real trip's settings, with no people in it), `practice.ts` + `practiceChain.ts` (the
practice copy), `liveSite.ts` (the live site).
