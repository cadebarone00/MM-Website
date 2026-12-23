# Trip folders and editions (design)

**Side:** App + Server (Expo `mobile/`, `app/api/app/*`, `lib/`, `supabase/`). The website trip dashboard follows later, not in this project.
**Status:** draft for owner approval, 2026-12-23. All owner questions answered.

## Why

A golf trip that happens every year (The Maroon Masters 2024, 2026, 2027) is really one trip with several **editions**, the way a fantasy dynasty league has seasons. Organizers want every year in one place so history, records and odds read across all of them. Today the app guesses which past trips belong together by matching names (`lib/platform/tripSeries.ts`). That fails as soon as a year is named differently, and nobody can fix it by hand. The live or upcoming trip also has no idea it has a history.

The first real use: The Maroon Masters. The trip created as "Maroon Masters 2027" becomes the folder "The Maroon Masters", edition "2027", with 2024 and 2026 moved into its Trip History.

## Words

- **Folder**: the overarching trip ("The Maroon Masters"). It is what shows on the Trips page.
- **Edition**: one year's trip inside a folder (2024, 2026, 2027). Every existing trip is an edition. A trip on its own is a folder with one edition.
- **Front edition**: the edition the folder shows on its face.
- **Trip History**: the folder's other editions, behind the front one.

## Goals

1. **The Trips page shows folders, not single trips, with no new look.** The card looks exactly like today's trip card. It shows the front edition's name, dates, teams, points, odds and Final.
2. **Choosing the front edition.** For each person, the front is the newest edition they are a member of, picked in this order: live, then upcoming, then the most recent Final.
3. **A Final front edition stays on the Trips page** until a newer edition that person is in exists. Then that newer edition takes the front, and the finished one moves into Trip History.
4. **Default switch-over: the moment the next edition is created.** A setting for switch-over timing comes later. Leave room for it, but don't build it.
5. **Only the folder's organizer can create the next edition** inside the folder (for example, create 2028 inside The Maroon Masters).
6. **The organizer can add any trip from their own Trip Archive to the Trip History of a folder they organize, and move it back out.** The owner accepts that an organizer could add a trip that isn't really the same event.
7. **You only see the editions you played.** A member sees the folder and only the editions they are a member of. Jake played 2024 but not 2026 or 2027, so he sees 2024 only. Adding 2024 to the folder never shows him the other years.
8. **Jake's card after the next edition (owner chose B).** Jake played 2027 and is not in 2028. His card stays on his Trips page showing 2027 as Final, because 2027 is the newest edition he is in.
9. **Settings.** Trip Settings → General: **Trip name** becomes the folder's name, shared by every edition. A new **Edition name** setting belongs to that one edition. It defaults to the edition's start year.
10. **The Trip Archive keeps every edition you played**, forever. As editions move into Trip History, they also show in your Archive. Archive folders group by real folder, not by name matching.
11. **Records and history read across the folder's editions that you played.** This covers today's Archive Records (`TripRecords.tsx`, "Records belong to the folder") and the trip's own records and odds.
12. **Delete becomes Retire (owner chose A).** When the organizer deletes a trip, it leaves every member's Trips page, the organizer's included. It stays read-only in every member's Trip Archive with all scores and stats. Nobody can edit it again. Nothing is erased. Today `delete_golf_trip` (`supabase/golf_trips.sql:236`) hard-deletes the trip and cascades all rounds. That must change, and it should be built first because folders depend on the history surviving.
13. **Deleting one edition retires only that edition (owner chose A, 2026-12-23).** If the organizer deletes 2027 inside The Maroon Masters, only 2027 retires. The folder card falls back to the next front edition (2026, Final). 2027 stays read-only in Trip History and in every member's Archive. If every edition in a folder is retired, the folder leaves the Trips page.
14. **Every folder stays on the Trips page until it is retired (owner chose A, 2026-12-23).** This includes one-edition trips like a single bachelor weekend, which stay showing Final. It replaces the 2026-12-19 rule that finished trips move to the Archive. The Archive becomes the place for every edition you played (goal 10) and for retired trips. It is no longer where finished trips go to leave the Trips page.
15. **Maroon Masters 2024 and 2026 are already trips in the live app (owner, 2026-12-23).** No import step is needed. The organizer moves them into the folder with goal 6.

## Non-goals (this project)

- The switch-over timing setting (goal 4 only leaves room for it).
- Un-retiring a trip.
- The website trip dashboard showing folders.
- Merging two folders that each have several editions. You move editions one at a time.
- Any new look for the Trips page card.

## Anti-goals (a failure even if it works)

- A member seeing an edition, its people or its scores when they weren't in it.
- Any organizer action erasing a player's scores or stats.
- The Trips page card looking different from today.
- Two kinds of trips in the code (a "folder trip" and a "plain trip"). Every trip is an edition in a folder.

## Approaches considered

1. **A folder record above trips (picked).** A new `trip_folders` table (id, name, organizer). Each `golf_trips` row gets `folder_id` and `edition_name`. The front edition is worked out when it's read, so creating 2028 needs no other change. Trade-off: one new table, so there's owner SQL to run.
2. **The newest trip is the parent.** Older years point at it. It's simpler today, but every year all old editions must be re-parented under the new one, and forgetting once breaks the history.
3. **Each edition points at the previous one (Sleeper-style chain).** It's clean when years happen in order, but adding a random old trip or removing a middle year breaks the chain, which fights goal 6.

The owner picked 1 and refined it: the Trips page card *is* the folder, and the front edition shows through it.

## What's decided about the how

- **Data.**
  - New `trip_folders` table: `id`, `name`, `created_by`, timestamps.
  - New `golf_trips` columns: `folder_id` (not null once backfilled), `edition_name` (text) and `retired_at` (timestamptz, null).
  - **Backfill:** every existing trip gets its own folder, named after the trip, with `edition_name` set to the start year.
  - The SQL goes in a new `supabase/trip_folders.sql`, written to run safely more than once. The owner runs it.
- **Who is the folder's organizer.** The `created_by` person, who is the organizer of the trip it was made from. My call: it's that person, not every organizer of every edition.
- **Adding to Trip History.** The organizer may move in any trip they are a member of whose end date has passed or that is retired, which is everything in their Archive. Moving it in sets its `folder_id` to this folder. Moving it out gives it a new folder of its own, named after it.
- **Creating the next edition.** It's the normal Create Trip flow started from inside the folder, with the new trip's `folder_id` set. Only the folder organizer sees the entry point.
- **Reading.** `list_my_golf_trips` (and `/api/golf-trips`) return one entry per folder for the Trips page, with the front edition chosen for that person, plus the editions for the Archive. Retired editions are never the front edition. A folder whose editions are all retired is left off the Trips page.
- **Retire.** `delete_golf_trip` sets `retired_at` instead of deleting. Every write route for a trip refuses when `retired_at` is set.

## Calls made after the builder check (owner can overrule)

- **Names.** `golf_trips.name` stays as the edition's own full name ("Maroon Masters 2027"), so moving a trip out of a folder can name its new folder after it. Cards and headers show the **folder name** with the **edition name** beside it ("The Maroon Masters", "2027"). Push wording, share links and Balata Live use the same pair. Trip Settings → Trip name edits the folder name.
- **Odds.** Predict odds stay per edition, one shared market, exactly as today. Only records and history read across the folder (per viewer). Folder-wide odds are out of this project.
- **Who is "in" an edition.** Accepted members only. A pending invite never moves your front edition or shows you an edition.
- **Retiring an unplayed trip** is still a retire, not a true delete. It shows in Archive with no scores. One rule, nothing ever erased.
- **Retired means frozen for everyone**, organizer and players: no score or stat edits, comments, Predict, or leaving. The owner chose "nobody can edit it again".
- **Imported trips** (`golf_trip_import.sql`, `imported` trips) are ordinary `golf_trips` rows. They sit in the Archive and can be moved into a folder like any other trip.

## Left to the builder

- Where inside the trip the **Trip History** list and the organizer's add, remove and "Create next edition" controls live. My call: Trip Settings gets a Trip History section for the organizer. Members reach history from the trip menu, reusing the Archive's year rows.
- Exact API shapes and route names under `app/api/app/*`.
- Whether the Archive keeps name matching as a fallback for old one-edition folders. My call: no. Backfill gives each trip its own folder, and organizers group them by hand.
- Tests: SQL tests in the style of the existing `*Database.test.ts` files, plus `lib/` unit tests for choosing the front edition.

## Update (owner, 2026-12-23, after first look)

- Trips that finished before trip folders came in (before 2026-12-23: Maroon Masters 2024 and 2026, old one-off trips) are NOT on the Trips page. They live in the Trip Archive, and in a folder's Archive once moved in.
- The Trips card wears the edition only while it's live or upcoming ("The Maroon Masters 2027"). Once Final, the card says just the folder name ("The Maroon Masters") and still shows that edition's final result; it opens that edition. When the next edition is created, the card becomes "The Maroon Masters 2028".
- Trip Settings: Delete Trip moved into the General list (owner only). The two bottom buttons are now **Archive** (the old History page: every year, Edition name, Add a past trip, Create next edition) and **Records** (the folder's records).
