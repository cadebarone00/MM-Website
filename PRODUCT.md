# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

The phone app (Expo / React Native, `mobile/`) is the product: iPhone first, Android next. The website (Next.js, `app/` + `components/`) is the desktop companion. An Apple Watch companion is planned later.

## Users

**Primary: golf trip groups.** A group of friends on a recurring golf trip (often yearly). One organizer (plus co-organizers and team captains) sets the trip up: dates, courses, teams, matches, games. Everyone in the group scores their rounds live on their phones, follows the leaderboards and matches, and makes picks in Predict. The owner's own group trip, The Maroon Masters, is the reference trip.

**Secondary:** golfers playing everyday rounds with friends (Play), and people in Tourneys and Leagues. Spectators follow events on Balata Live. Admins run the platform from the website's `/admin`.

## Product Purpose

Balata turns a friends' golf trip into a real tournament, and gives golfers one free app for scoring, stats and playing with friends. Success means trip groups run their whole trip in Balata (setup, scoring, matches, results, history), come back for next year's trip, and use it for everyday rounds in between.

The website has three jobs: (1) marketing that sends people to download the iOS / Android app, (2) a signed-in dashboard with advanced stats and history on a bigger screen, including a desktop trip dashboard (`/dashboard/trips/<id>`), (3) the admin dashboard at `/admin`. Trips, scoring, live rounds and notifications are app-only; the website never rebuilds them (see `docs/architecture/app-first.md`).

## Positioning

**Your trip feels like a tour event.** Other golf apps (18Birdies, TheGrint, Golfshot) are built around one golfer's scorecard and stats. Balata is built around the group trip: Ryder Cup-style teams and match play, live leaderboards and match boxes, Balata Live pages people can follow, Predict odds on the matches, and records and history across every year of the trip.

Secondary claim: the core app is free. Balata+ (planned, undecided) adds extra visuals and no ads at a lower price than competitors' ~$80-100/yr subscriptions.

## Operating Context

- Used on the course, on a phone, mid-round: scoring hole by hole, often outdoors in bright sun, between shots, with a group waiting.
- Used around the trip: in the planning weeks (itinerary, flights, lodging, teams, drafts), at night during the trip (results, Predict, feed, comments), and after (records, archive, history).
- Organizers also work on a computer: the website trip dashboard and stats.
- Live sharing: Balata Live pages, Instagram stickers, share links and QR invites at balatagolfapp.com.

## Capabilities and Constraints

- **Golf Trips:** Trip Builder, itinerary, flights, lodging, weather, teams, captains, Team Draft and Match Selection, Golf Schedule, competition formats (Pairs, Singles, Best Ball, stroke total), tie-break settings, Predict (play-money odds on matches; real-money Wagers are retired), trip feed, Trip Archive and Records.
- **Play:** live rounds with friends, GPS scoring (drop your shots on a 3D hole), drills, round comments, edit stats after submit.
- **Tourneys and Leagues**, friends, DMs, notifications, QR invites, profiles with career stats.
- **One scorecard everywhere** (the same scoring sheet in Play, trips and imports).
- **Server:** one shared backend (Next.js `/api` + Supabase). The app talks only to `/api/app/*` with bearer tokens. Shared logic lives in `lib/` as plain TypeScript.
- **App-first rule:** new player-facing features go in `mobile/`. Every spec starts with a `**Side:** App / Website / Server` line. CI runs `scripts/check-app-first.mjs`.
- **Terminology:** "Golf Trip", "Tourney", "League", "Play", "Predict", "Balata Live", "organizer", "captain". Golf scores show `E` for even, never `0`. Short course names. Never say "crew".
- **Undecided:** Balata+ features, price and launch date. Apple / Google sign-in timing for the first App Store release (target early January 2027).

## Brand Commitments

- **Name:** the public brand is **Balata** (app, website, marketing, emails). "The Maroon" / "Maroon Masters" means only the owner's own group trip, a private trip inside Balata.
- **Colors (binding):** Balata is dark green, cream/ivory and gold. Maroon is only the Maroon Masters trip's own "mod" look, never the default.
- **Font (binding):** Spectral (serif) is the brand font for readable text and labels. Barlow is legacy, only for tiny all-caps labels where already used; Predict is Spectral only.
- **Feel the owner has asked for:** "quiet luxury" (owner's words: Rolex dark green + gold + ivory, modern, "wow"), Apple-native iOS behaviour (Liquid Glass, SF Symbols, the Apple share sheet).
- **Layout rules:** 16px side gutter on mobile; fixed layouts that don't shift; no `·` dot separators.
- **Voice:** plain, friendly, full sentences. Reports and emails read like a person wrote them.
- **Assets:** app icon `mobile/assets/icon-green.png` (cream Balata mark on green; seasonal Christmas variants), logos in `mobile/assets/brand/` (`balata.png`, `balata-3d.png`), coastal links photo `public/images/clubhouse/coastal-morning.webp` (also `mobile/assets/images/coastal-morning.webp`).

## Evidence on Hand

- Real trip history: Maroon Masters spreadsheets in the repo root (2026, 2027, Danzante, Pinehurst) and the Highlights workbook; imported into Trip Archive / Records.
- Real course data from GolfCourseAPI; real survey/lidar ground for the 3D course kit.
- Photos and video: coastal links photo, `hero-video.mp4`, the Maroon Masters 2024 hype video.
- **No real testimonials, user counts, reviews or press yet.** Marketing must not invent them; any placeholder quote must be clearly tagged EXAMPLE until the owner collects real tester quotes with permission.

## Product Principles

1. **The group comes first.** Design for the trip and the friends in it, not only one golfer's scorecard.
2. **Make it feel like the tour.** Leaderboards, matches, odds and records should give an amateur trip real event weight.
3. **The app is the product.** Full functionality lives in the phone app; the website supports it and never duplicates it.
4. **One truth everywhere.** One scorecard, one results engine, shared `lib/` logic, so the app, website and live pages always agree.
5. **Usable mid-round.** Fast, steady screens that work with one hand in the sun while the group waits.
