# Edit an imported trip's rounds: format + points (2026-12-24) — DRAFT, waiting for owner approval

**Side:** App (mobile/) + Server (pastTripModel + the imported-results route) + one SQL file

## Why
An imported trip's point structure is fixed at import: Regular (1 a match) or Nassau (½ / ½ / 1). If it was entered
wrong, the team totals and champion are wrong and the only fix is deleting and re-importing. App-built trips already
let each round have points per match, Nassau on/off and a custom Nassau split. The owner wants the same on imported
trips, editable afterwards, plus the format.

## What changes (owner decisions)
1. **Edit results screen in the app** for an imported trip (today the app is view only; fixing exists only on the
   website). Only the trip's own organizer (the importer) can open it. Per round:
   - **Format**, switchable only within the same kind (owner picked A, 2026-12-24).
   - **Points per match** (match rounds).
   - **Nassau** on/off, and when on, **Front / Back / Overall** points.
   - What can already be fixed today: match winners, scores, hole pars.
2. **Save** works out team totals, standings and the champion again, and records every change with its before
   (golf_trip_imported_edits, as today).
3. **Import past trip form** gets the same Points per match + Nassau split fields, so a new import can be right
   from the start.

## Rules (my calls, owner to check)
- "Same kind" means formats whose matches have the same players per side: Fourball / Alternate Shot / Chapman /
  Scramble / Shamble switch among themselves (2 v 2); Singles stays Singles (1 v 1). Stroke Play, Stableford and
  Counting Scores can't change format. The saved matches and scores stay exactly as they are.
- Points per match: 0.5 to 10 in half steps. Nassau points: each 0 to 10 in half steps. Default Nassau split =
  half / half / full of the points per match (the live-trip rule, nassauPointsOf), each half rounded up to a half point (1½ a match = 1 / 1 / 1½).
- Counting Scores rounds stay worth exactly 1 point (live-trip rule); Stroke Play and Stableford rounds have no
  points fields.
- A forfeit gives the winner the match's full value: points per match, or the sum of the three Nassau points.
- Older imported trips with no saved points read as today: Regular = 1, "nassau" = ½ / ½ / 1. Nothing changes until
  someone saves.
- Most match points (individual): a round with its own points counts them; older rounds stay 1 a match.
- Built: scores and hole pars are still fixed on the website; the app screen does rounds + match winners (my call).
- Two phones editing at once: the existing revision check refuses the second save ("Someone else just changed these
  results").

## Approaches
- **Chosen:** add a `rounds` list to the existing change request ({ round, format?, pointsPerMatch?, nassau?,
  nassauPoints? }), handled in applyResultChanges next to scores / matches / pars. The SQL function
  update_imported_trip_results gets one more line so only the organizer may send round changes. One SQL file to run.
- **Not chosen:** a separate "round settings" endpoint and table. Splits one trip's results into two places that
  can disagree.

## Non-goals
No change to live (app-built) trips, the trip's teams or pairings, how the team winner is decided, courses or dates.
No switching a round to a different kind (re-import for that). The website editor is left as is.

## Done =
Organizer opens an imported trip in the app → Edit results → changes a round's points / Nassau split / format →
Save → the Golf tab, standings and champion show the new totals; a non-organizer can't (app hides it, server refuses);
the import form saves the new fields; typecheck + tests pass; owner runs the SQL; next TestFlight build to reach phones.
