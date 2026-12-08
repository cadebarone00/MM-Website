**Side:** App (plus small Server pieces: friend QR token API, website link pages, app-link files)

# QR Invites (Join / Add Friends / Camera on Friends) — design

## Why
In-person invites. On the first tee or in the clubhouse, nobody wants to type codes or search names. You hold up your phone, your buddy scans it, and they're in your round, trip, tourney or league, or they're your friend. It should also bring in golfers who don't have Balata yet.

## Goals
- Three buttons sit **on top of the Friends card** (the card fills the middle 60% of the screen over the [Fairway Background]): **Join**, **Add Friends**, **Camera**.
- **Join** opens a second card, the same size, place and look as the Friends card, with 4 tabs: **Play, Trip, Tourney, League**. Each tab lists the events I'm part of. Tap one to show that event's QR code full-size in the card.
- **Add Friends** goes straight to **my friend QR code**.
- **Camera** opens an in-app QR scanner. The phone's normal Camera app must work for every code too.
- Scanning a **friend code** shows a card (photo, name, @username, **Add friend**). One tap makes us **friends instantly**, with no request step, because showing the code is the consent.
- Scanning an **event code** opens that event's existing join screen.
- Someone without the app who scans with the normal camera lands on a website page for that code with a **Get Balata** button.

## Non-goals
- No per-person invite permissions (owner: "all or nothing").
- No co-organizer for Tourneys or Leagues (owner approved: organizer-only for now; the rule picks them up automatically if added later).
- No new join systems. Event QR codes reuse the existing join codes and links.
- No changes to how joining works after the join screen opens (spots, teams, handicap prompts all unchanged).

## Anti-goals
- A screenshot of my friend code passed around later still adds people as my friend.
- Someone without permission can show a working event QR.
- The normal camera opens a dead end (blank page, error) for someone with or without the app.
- The Join and Friends cards jump or change size between tabs or loading states (fixed-layout rule).

## Who can show an event QR (owner-decided)
| Who | Can show it? |
|---|---|
| Play round | Anyone in the round |
| Organizer (Trip/Tourney/League) | Always |
| Trip co-organizer (one person) | Always |
| Everyone else | Only when the event's existing **"Players can invite friends"** switch (`players_can_invite`) is on |
| Anyone | Never once scoring has started or the event has ended |

- Every event I'm in **always appears** in its tab. If I can't invite, the row is **greyed out** and tapping it says why ("Only the organizer can invite to this trip", "Scoring has started", "This league has ended").
- This is the **same rule** as friend invites. `event_can_invite` (supabase/event_friend_invites.sql) is extended so the Trip co-organizer always counts. Friend invites and QR codes always agree.

## Approaches (owner chose A)
- **A. Website link that opens the app (CHOSEN).** The QR holds an `https://www.themaroon.site/...` link. iOS Universal Links and Android App Links open Balata straight to the right screen. Without the app, the website page shows the event or person and a Get Balata button. Works with both cameras and with new golfers. Cost: a website setup file + an app setting, shipped in the next native build.
- B. App-only link (`themaroon://...`). No website work, but a dead end without the app, and uneven across phones.
- C. Raw code + in-app scanner only. Simplest, but the normal camera doesn't work, which breaks a stated goal.

## Decided
- **Links in the QR codes:**
  - Trip: the existing Trip link, `/golf-trips/join/<TRIPID>-<key>`. The Trip link key is organizer-owned today; a permitted player's QR uses the same current link.
  - League: `/leagues/join?code=<code>` (existing page).
  - Tourney: the existing code-tournament join link (builder: use whatever the Tourneys tab's code card shares today).
  - Play round: a new web path for the round's existing join code, opening `rounds/join?code=<code>` in the app.
  - Friend: `/f/<token>` (new; see below).
- **Friend QR token:** short-lived and signed by the server (no new table needed): it says "profile X, expires at T", lasting **5 minutes**. The QR screen fetches a fresh one before expiry and redraws (so the code visibly changes). Scanning an expired token says "This code expired. Ask them to show it again." Adding yourself does nothing ("That's your own code").
- **Instant friends:** a new server action "accept friend QR" checks the token and makes the two profiles friends immediately. It respects blocks (no friendship if either blocked the other) and is a no-op if already friends.
- **App links setup:** `/.well-known/apple-app-site-association` and `/.well-known/assetlinks.json` served by the website for these paths. `associatedDomains` (iOS) and `intentFilters` (Android) go in the app config. `+native-intent.tsx` maps each web path to its app screen.
- **Website pages for people without the app:** each link path shows a simple page with what it is (event name, or person's name and photo) + Get Balata. Trip and League reuse their existing join pages, adding the Get Balata button where missing.
- **New app libraries (native → next TestFlight build):** `expo-camera` (scanner) and a QR drawing library (`react-native-qrcode-svg` + `react-native-svg`). Old builds without the camera module show the Camera button disabled with "Update the app to scan".
- **Scanner:** full-screen camera, scans QR only. Our own link → handle in-app. Anything else → "That isn't a Balata code." Camera permission text: "Balata uses the camera to scan invite QR codes."
- **Look:** Join card = same position, size (24 px sides, middle 60%) and style as the Friends card, tabs styled like the Friends tabs. QR shown dark on cream, big enough to scan from arm's length, with the event or my name under it. Buttons sit just above the card, in the space between the header and the card.

## Left to the builder
- Exact button look and the QR size within the card.
- Where each tab's list comes from (existing endpoints for my rounds, trips, tourneys, leagues; add one combined "my invitable events" endpoint if cleaner). Which Play rounds count as "ones I'm in" (builder's call: rounds not yet finished).
- Website copy and the Get Balata link targets (App Store / TestFlight link the owner provides).
- Simulator: a Building blocks entry showing Join (all tabs, allowed and greyed rows), my friend QR, and the scan-result card with mock data.
