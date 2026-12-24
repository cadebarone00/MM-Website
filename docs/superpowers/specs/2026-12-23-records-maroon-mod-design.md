# Records page in the Maroon Masters mod (2026-12-23) — APPROVED by owner

**Side:** App (mobile/) + one small Server change (the records reply)

## Why
First step of the owner's Records redesign: the Maroon Masters records page should wear the Maroon Masters mod (maroon),
like every other Maroon Masters screen. Other trips stay Balata green.

## What changes
- The Records page (both ways in: Trip Settings inside the trip, and Trips tab → Trip Archive → folder → Records) is maroon
  when its folder holds the Maroon Masters trip (the trip ID in lib/platform/tripMods.ts).
- Only the base colors swap (the page color); gold, ivory, layout and words stay the same, like every mod.

## Approaches
- **Chosen:** the records reply says `mod: "maroon-masters"` for the folder (server looks up the folder's trip IDs), and inside
  a trip the page also uses the trip's own mod. No SQL.
- **Not chosen:** add trip IDs to the trips list (list_my_golf_trips). Needs an SQL run.

## My calls
- From the Trip Archive the page can't know before the reply comes back, so the few loading moments are green, then maroon.
  Inside the trip it is maroon from the first frame.

## Done =
Maroon Masters records are maroon from both ways in, other trips green, typecheck + tests pass. Needs the next TestFlight build.
