# Balata launch checklist (Dec 2026)

Goal: App Store live by **Jan 3–4, 2027**, before the Maroon Masters in Palm Springs (Jan 5).
Feature freeze **Dec 27**. Submit to Apple **Dec 28**. Palm Springs is safe either way (TestFlight).

Source: owner's phone notes (2026-12-21) + launch blockers found in the repo.
`*` = owner starred it. "Partly built" = code already exists, needs finishing or a check.

---

## A. Must ship before the Dec 27 freeze

### A1. Apple requirements (the app gets rejected without these)
- [x] **Privacy Policy + Terms + Community Guidelines** built 2026-12-21 at /privacy, /terms, /guidelines and linked in Settings. Left: fill the mailing address + "Last Updated" date, deploy, lawyer review
- [ ] **Mailing address (DO LATER, owner 2026-12-21)**: a P.O. box or registered-agent address for Barone Latto LLC. Goes in /privacy + /terms (now a blank) and the welcome emails (they stay paused without it). Must be in before the App Store submission
- [ ] **Sign-up switched to "open"** (needs Terms first)
- [x] **Message word filter**: DMs, round comments, names, usernames, bios (choice A: trash talk OK, slurs/threats/sexual blocked). Built 2026-12-21
- [x] **Blocking + reporting**: DMs + round comments already had Report; trip chat isn't real yet. Report now emails the team (Vercel `REPORT_ALERT_EMAILS`)
- [x] **Dev banning** 1 / 7 / 30 days or for good, on /admin/message-reports with a 24-hour clock per report. Owner runs `supabase/account_bans.sql`
- [ ] **Different levels of deletion** so deleting one thing doesn't wipe everything
- [ ] Sign-in at launch = **email + Apple + Google** (owner 2026-12-21): built, owner setup in docs/apple-google-sign-in-setup.md, SQL supabase/signup_gate_apple_google.sql, new TestFlight build

### A2. Starred fixes
- [x] Balata Live finish * (2026-12-23: in-app watch screen built (Golf tab Board + Stats + 16:9 TV), SQL run by the owner, Vercel SPECTATORS_PUBLIC=on set + redeployed; watch link WC4ZGX opens signed out; directory stays signed-in until launch)
- [ ] Predict notifications * (round 2 approved 2026-12-21, not built)
- [x] Pairs leaderboard * (checked 2026-12-21): leaderboard (Match play PTS + W-L-H, or Total strokes TOT/THRU/TDY), Matches under it, Matchups in Settings → Match Selection, server standings, all built + tested. Fixed today: Settings → Competition → Scoring now really switches a Pairs trip between match play and score (the leaderboard was reading an old setting), and "Scores that count" is hidden for Pairs. Needs a phone check (testing list)
- [ ] Fix trip onboarding *
- [ ] Glow field light (2026-12-23): built with Skia + Reanimated (new native packages). Needs a new dev build to check on a phone, then goes out in the next TestFlight build

### A3. Bugs
- [ ] Singles not showing in settings → owner: YES, Pairs trips get Singles (2 one-on-one matches, 2 points). Part of the **Pairs competition** project below; adding it alone would score wrong (Pairs matches are best ball today)
- [x] 2 teams not available with two players (fixed 2026-12-21, needs phone check)
- [x] Live sheet only slides down when you hold the top (fixed 2026-12-21, needs phone check)
- [x] On Play, swiping left opens the scorecard → change it back to the menu (fixed 2026-12-21, needs phone check)
- [~] Fix golf preset settings → moved to B: presets get What's in the Bag (your clubs) + optional stock yardages, used by GPS scoring
- [x] Fix invitations to trips to friends: owner 2026-12-21 says done (copy link + in-app resend already work)
- [~] Fix the invite UI: owner doing a UI pass in another session
- [x] "Turn on notifications" goes to iPhone Settings: smarter turned-off check + new "Turn on notifications" button type for HQ announcements (2026-12-21, needs phone check)

### A4. Needed for Palm Springs
- [x] Landing page when you go into the Maroon Masters: owner 2026-12-22 = just the curtain with "The Maroon Masters 2027", then the trip loads (The Arrival page removed)
- [x] Reminders + "not set up right" warning (2026-12-21): starting-soon reminders already existed; NEW "Round not set up" push to organizer + co-organizers the night before (6–8 PM) and ~1 hour before the first tee time when the course, tee times, groups or teams are missing (matches / invites already have their own reminders). Needs website deploy
- [x] Spectator `/balata-live` links open to the public: code fixed 2026-12-21 (old lock now obeys it); owner sets Vercel `SPECTATORS_PUBLIC=on` + deploys, then opens a watch link signed out
- [ ] Test the live round stuff (two phones)
- [ ] Notification run-through (every type, on a real phone)
- [ ] Penalty Area + trip hand-off (built 2026-12-24, docs/superpowers/specs/2026-12-24-penalty-area-handoff-design.md). `supabase/trip_handoff.sql` is live in prod (confirmed 2026-12-24). It lets the organizer hand a trip to a joined player, and stops Delete on a trip others have joined. Needs website deploy + a new app build.
- [ ] Trip folders (built 2026-12-23, docs/superpowers/specs/2026-12-23-trip-folders-editions-design.md). Owner: run `supabase/trip_folders.sql` once in the Supabase SQL editor. It puts every trip in its own folder, makes Delete keep the trip read-only in everyone's Archive instead of erasing it, and adds Trip History. Then in the app: open Maroon Masters 2027 → Trip Settings → General, rename it "The Maroon Masters"; Trip Settings → History → Edition name "2027" → Save; History → Choose from your Trip Archive → add 2024, then 2026. Needs website deploy + a new app build.

### A5. Release machinery
- [x] **Release notes, automatic** (2026-12-21): every Expo build lands in HQ → Releases with its changes since the last build; tick up to 5 lines for players' one-time What's new. Owner setup: run `supabase/app_releases.sql`, Vercel `EAS_WEBHOOK_SECRET` + `GITHUB_RELEASES_TOKEN`, then `eas webhook:create` (see project_specs.md "Releases")
- [x] Run the waiting SQL files in prod (2026-12-24: Batches 1-4 run + confirmed by the install check; see docs/prod-sql-status-2026-12-23.md. 2026-12-24 third check (out/sql-install-check-3.sql): trip_handoff, round_follows_likes, send_round_in_app, round_alerts, round_digest, live_round_comment_moments, golf_trip_import_round_edits, color_scheme_balata_default, the Predict files, the course / GPS / Tournament Builder / sponsor files and co-organizer powers are all live. Only signup_gate_apple_google is left, due right before the Apple/Google build. The welcome-email timer balata-hq-schedule is already on; it sends nothing until the mailing address is in)
- [ ] Deploy the website, then one TestFlight build, then a two-phone test
- [ ] App Store Connect listing: screenshots, description, privacy answers, demo login for Apple's reviewer, support URL (owner + Cam; Claude walks you through it)

---

## B. Right after launch (January, v1.1)
- [ ] Scorecard for input rounds; one scorecard look everywhere; see scorecards in Play + Import setup
- [ ] Better way to look through people's stats and rounds (so you can talk more trash)
- [ ] System messages from the Balata team in chat/DMs
- [ ] What's in the Bag overview (ProfileBag partly built)
- [ ] UI in Predict
- [ ] Feed = friends + Balata activity, we can post pictures
- [ ] Universal settings style
- [ ] Trip / Play / League / Tourney invite acceptance pages (Join pages partly built)
- [ ] Invites land in Messages + Live Activity + inside each feature
- [ ] "Your round report is ready" / "Your trip report is ready"
- [ ] Tutorials for every function in trips and the rest
- [ ] Trip Builder on the Trips home page
- [ ] Live Activity during drills
- [ ] "You're invited to be a Balata member" card when you open the website

- [ ] **Golf presets + What's in the Bag**: all your clubs in presets, optional stock yardages per club, GPS scoring knows each player's bag (owner 2026-12-21)
- [ ] **Pairs competition, full version** (owner 2026-12-21; spec to write): team side = stroke total across rounds (any format, shared-ball rounds count for the pair) AND/OR match play round robin (W-L-H, 1 / ½ / 0, a mini season); both at once allowed; plus a per-player individual comp (own-ball formats only: Fourball, Singles); Singles round = two 1v1 matches per pair matchup (2 points); points editable or Nassau; shared-ball scores never go to handicaps. Builds on the existing Pairs standings (match / score modes, Dec 16)

## C. New ways to play (February+)
- [ ] Play against yourself
- [ ] Mini games to improve your game
- [ ] Achievements
- [ ] Play against friends' rounds (ghost)
- [ ] Beat the Odds: play against what the odds say you'll shoot (match play or full score)
- [ ] Stat: how much you've improved against your odds
- [ ] Little game badges people recognize (ghost = past/friend round, challenge = match, golfer = individual)

## D. After launch: sign-in
- [ ] Sign in with Apple + Google in the app (website part already built)

## E. Making money (business plan, not code yet)
- [ ] Store commission: "Go buy" links from the app to golf stores, ~10% per sale (affiliate)
- [ ] Sponsor spots in the Feed for clubs and brands (not only resorts)
- [ ] Trip Builder: enter a location → recommendations → paid placements
- [ ] Trip Builder on the website, downloadable; tease the map version
- [ ] Live map Trip Builder on the dashboard (globe partly built)
- [ ] Get paid to run charity events
- [ ] Sell to country clubs to run member-guests and leagues
- [ ] Track clicks out of the app ("see what drives clicks")
- [ ] Positioning: people want to know they're getting the most for their money
