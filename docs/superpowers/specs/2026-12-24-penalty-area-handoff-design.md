# Penalty Area: hand off a trip, never strand players (2026-12-24) — APPROVED by owner 2026-12-24, BUILT (uncommitted; owner runs supabase/trip_handoff.sql)

**Side:** App (mobile/) + Server (one route) + one SQL file the owner runs in Supabase (supabase/trip_handoff.sql).

## Why
Owner 2026-12-24: "we just want to make sure that trips don't just get deleted and people are standing there like what the
heck and there is no way to recover." Delete Trip moves into a new Trip Settings tab called **Penalty Area** (a golf joke: red
stakes, like the red Delete button). A trip that other players have joined can't be deleted; the organizer hands it off
instead, so the trip keeps going.

## Who sees it
Only the trip's true organizer (not co-organizers, not players). A new last row in the General list: **Penalty Area**, with a
small red line under the title on its page: "Can't be undone."

## Inside the Penalty Area
Owner 2026-12-24 (after the build): three buttons near the top (Hand Off Trip, Hand Off and Leave, Delete Trip in red).
A hand-off button pulls up a slide-up of the joined players (photo or initials + name); tap one, confirm, and the request
is sent. A waiting request shows under the buttons with Withdraw, and both hand-off buttons wait until it's answered.

Original layout (replaced):
```
 PENALTY AREA
 Can't be undone.

 Hand Off Trip
   Make another player the organizer. You stay on the trip as a player.
   [ Choose a player ]

 Hand Off and Leave
   Make another player the organizer, then leave the trip.
   [ Choose a player ]

 Delete Trip                                    (red)
   Only when nobody else has joined.
```
- **Choose a player** lists everyone who has joined (accepted) the trip. Pick one, confirm ("Ask Sam to take over The Maroon
  Masters?"). While waiting the row shows "Waiting for Sam" with **Withdraw**.
- **Sam gets a push notification** ("Cade wants you to run The Maroon Masters") and a box at the top of that trip's Home:
  "Cade asked you to take over this trip. Accept / Decline". The box stays until Sam answers or Cade withdraws.
- **Sam accepts:** Sam becomes the organizer right away; Cade becomes a player (or leaves, if he picked Hand Off and Leave).
  Cade gets a push: "Sam is now running The Maroon Masters." Co-organizers stay co-organizers. Teams, captains, scores and
  everything else stay as they are.
- **Sam declines:** Cade gets a push and can ask someone else.
- **Delete Trip** works only when nobody else has joined (invites nobody accepted don't count; they're cancelled). If
  anyone else has joined, the button is off and says: "Players are on this trip. Hand it off to keep it going." The server
  checks this too, so the website can't delete it either.
- One request at a time per trip. Asking someone new replaces the old request.

## Rules
- The database does the hand-off in one step (new organizer, old one player or gone), and checks who is asking (the true
  organizer), who is asked (a joined player), and that the request is still open.
- The existing "if I delete my account, who takes over" pick (Delete Account screen) is unchanged and separate.
- Maroon Masters: the Penalty Area looks the same in the maroon mod.

## Approaches
- **Chosen:** a new small table for live hand-offs plus three database functions (ask / answer / withdraw), and
  delete_golf_trip refusing a trip others have joined. Clear, checked on the server, separate from account deletion.
- **Not chosen:** reuse the account-deletion hand-off table. It means "takes over when I delete my account", so mixing the
  two would change what an accepted pick means there.

## Done =
The organizer can hand off (stay or leave) and the new organizer can accept or decline from the trip; a joined trip can't be
deleted from the app or the website; a solo trip still can. Tests for the rules; app typecheck; the owner runs
supabase/trip_handoff.sql; next TestFlight build.
