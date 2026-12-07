# Live round profile + Balata Live in the app

**Side:** App (+ Server: one read endpoint)
**Status:** Draft for owner approval (2026-12-07)
**Builds on:** `2026-12-06-friends-live-rounds-design.md`, project_specs.md "Live round sheet" and "Feature: The Maroon Live".

## 1. What and why

Tapping a friend's live round should feel like looking into the event, not a lonely scorecard. The live round sheet takes
the **Trip player card look** (big photo + name, Handicap · Sc. Avg. · Career Low, scorecard box, Round / Overall snapshot,
Their game stats). If the round is part of a Trip, Tourney or League the viewer may see, the sheet is **that event's player
profile** (every round, overall position, event stats) with an **Open Balata Live** button that opens the event's live board
**in the app**. The app gets the Balata Live event page it's missing today (the app's Balata Live list currently can't be
tapped). Website and app read the same live data and follow the same visibility rules.

## 2. Who sees what

| Round is in | Sheet shows | Balata Live button |
|---|---|---|
| Play | Trip-card look for this one round: top numbers, scorecard, Round snapshot (+/−, Thru), Their game | none |
| Trip / Tourney / League the viewer may see: they're in it, or its Balata Live is Public (Link only counts as private here — see note) | The event's player profile: a pill per round, scorecard per round, Round + Overall snapshot (position from the event leaderboard), the trip's stats when Player Stats are on, Their game | **Open Balata Live** → the app's event page |
| Private event the viewer isn't in (owner 2026-12-07) | The Play version for this round, event name only | none |

Unchanged: who may watch the round at all (Public profile = anyone, Private = friends; blocks). The live dot, LIVE / FINAL,
pace and "Now on" stay on the sheet (under the name) so it still reads as live.

**Note (2026-12-07, built):** "Link only" means only people holding the link may watch. Opening the event from a friend's
live round would let anyone who can watch that friend in without the link, so Link only events are treated like Private
here (the rule the live rounds feature already used: member or Public). Owner to confirm.

**Phase 1 BUILT 2026-12-07 (uncommitted):** `lib/platform/liveRoundProfile.ts` (+ tests), `loadEventView` in watchServer,
`GET /api/app/live-events/<kind>/<id>`, `open` on the live round reply, TripPlayerCardBody (solo / liveLine / footer),
LiveRoundSheet on the trip card, simulator Event access row. Trip rows with no running total get one from their holes.

**Play stats (owner 2026-12-07, built):** on a Play round's sheet "This trip" becomes **"{Name}'s Stats"**: the 5 boxes
(Rounds · Avg · Putts · FWY · GIR) from their saved rounds, then every stat in columns **Overall** (saved rounds) · **Today**
(this round so far, a number from the first hole) · **effect** (▼ / ▲ and how much; green = better than their average,
red = worse). Par 3s / 4s / 5s show in strokes (4.87). `compareStats` in lib/platform/liveRoundProfile.ts.

## 3. Pieces

### 3a. Live round profile sheet (App)
- Make the Trip player card body reusable (the top, the scorecard box with round pills, the snapshot, Their game) and use it
  for the live sheet. Same 85% slide-up, same tuck-away top on scroll.
- Play / private: one round, no pills, no Overall column.
- Event: data from the event view (3c) through the shared `previewFromWatch` (lib/platform/liveTvFromWatch.ts, already used by
  the website's Balata Live for exactly this card), so the numbers match the website.
- Refreshes every few seconds like today.

### 3b. Balata Live event page (App)
- New app screen, the website's `/balata-live/<code>` for iPhone / Android: top bar (event name, place, red Live), then the
  board: Trip = Leaderboard · Matches · Stats (the app's existing Golf tab pieces, read only); Tourney = leaderboard by round;
  League = leaderboard (+ skins / pairs when on). Tap a name → that player's profile sheet (3a). Refreshes every few seconds.
- TV mode stays website-only (it's for TVs and desktops).
- The app's Balata Live list (Public events) becomes tappable and opens this page.
- Open from: the live sheet's button, the Balata Live list, and the trip page's Balata Live card "View" stays the trip's own
  Golf tab for members.

### 3c. Server: event view for the app
- `GET /api/app/live-events/<kind>/<id>`: the same stripped `WatchView` the website's `/api/watch/<code>` returns, but by
  event id for a signed-in viewer: allowed when the event is Public / Link only, or the viewer is a member; otherwise
  "not allowed" (Private, not a member). No watch code goes to the phone. Uses the existing `loadWatch` stripping.
- The live round reply tells the app whether the viewer may open the event (so the sheet knows which version to show).

## 4. Phases (each one tested and shown before the next)
1. **3c + 3a**: the live sheet becomes the player profile (Play / event / private), event view endpoint. Simulator updated.
2. **3b**: the app Balata Live event page + tappable Balata Live list + the sheet's button. Simulator for the page.

## 5. Simulators (owner rule: real screens, full screen)
- Live round simulator: add Event access (member / Public / Link only / Private-not-member) and multi-round events, so each
  sheet version shows on the real profile.
- New full-screen Balata Live simulator: the real app event page on a made-up trip / tourney / league, with Before / Live /
  Final and the access cases. The pretend server answers only its calls.

## 6. Must never happen
- A non-member sees inside a Private event (other players, leaderboard, matches, other rounds, position).
- A watch code is sent to someone who isn't allowed to share it.
- A blocked person sees the round or the event through this path.

## 7. Done
Both phases built, tests for the access rules (each table row) and the endpoint, simulators show every version on the real
screens, app type check clean, owner checked on the phone.
