# Trip Settings edition line + Archive page redo (2026-12-23) — APPROVED by owner

**Side:** App (mobile/) + one small Server change (the import route)

## Why
Trip folders (2026-12-23-trip-folders-editions-design.md) made a yearly trip one folder of editions. The owner wants the
edition to read naturally with the trip name, and the Archive page to be a clean list of the trip's years with the two
things an organizer does there: make next year's trip, or bring an old one in. Cam already imports old trips with the
in-app Import past trip form; doing it from a trip should drop it straight into that trip's history.

## What changes (owner decisions)
1. **Trip Settings top:** trip name, then the edition (for example "2027") under it, then location, then dates.
   No edition saved = no line.
2. **Edit pop-up:** Name, Edition, Location, then Arrival / Departure. Edition saves with the top-right Save like the
   rest (PATCH /api/golf-trips/<id>/folder { editionName }). Only the trip's own organizer can type in it (the server rule, set_trip_edition_name; co-organizers can't).
3. **Archive page (Trip Settings → Archive):** the folder name centered at the top, under the "Archive" header. Then one
   box per edition the viewer played, newest first: edition name (or year) big, location and dates small, "Current" on
   the front edition and "Deleted" on a retired one. Tap a box = open that year's trip.
4. **Two fixed buttons at the bottom, organizer only:** **Create Future Trip** (top) = today's Create next edition;
   **Import Old Trip** (below) opens a small menu:
   - **Import with scores** = Cam's Import past trip form (/trips/import), opened for this folder; on save the server
     moves the new trip into the folder.
   - **Already in the app** = pick from my Trip Archive (today's Choose from your Trip Archive).
5. **Goes away:** the separate Edition name box, the small Remove buttons, and the old "past trips" (pastTrips) list.

## My calls (owner OK'd)
- Long-press a box (organizer, not the front edition) = Remove from history, with the same confirm as today.
- Players who aren't the folder organizer see the boxes only, no bottom buttons.

## Approaches
- **Chosen:** the import route takes an optional `folderId`; after `import_golf_trip` saves, it calls the existing
  `move_trip_into_folder` (it already checks the folder is the importer's and the trip is past and theirs). No new SQL.
  Rare half-failure (saved, not moved) shows: "Saved, but not added to this trip. Add it with Already in the app."
- **Not chosen:** a new SQL function that imports into the folder in one step. Can't half-fail, but needs another SQL
  run for the owner.

## Non-goals
No change to Records, the Trips tab Trip Archive, the import form's steps, or any SQL.

## Done =
Phone shows the edition under the name and in the pop-up; Archive page matches the layout above; Import with scores
lands the trip in the folder; typecheck + the relevant tests pass. Needs the next TestFlight build to reach phones.
