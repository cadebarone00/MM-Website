# Website trip dashboard, part 1: the HQ look + Golf Schedule and round setup

**Side:** Website + Server (desktop companion for trip organizers and players). One small tidy-up in the app with no change to what it does (its "new round" defaults move into shared code). No new server routes; one existing route gains an error code. No new database tables.

**Status:** draft for the owner's approval, 2026-12-19. Nothing built.

## Why

The owner wants the desktop website to be the organizer's bigger management area for a Golf Trip. The app and the desktop show and save the same trip: a tee box changed in the app shows on the desktop, and the other way round. Today `/dashboard/trips/<id>` is small and view-only, and every change has to be made on the phone.

This is the first of about ten parts (Golf Schedule and round setup, Competition, Teams and Draft, Players and invites, Flights, Itinerary, Venue, Feed, Highlights, General settings). The owner chose to start here because a round's course and tee box are also what the 3D course will later read to dress itself (tee markers and yardage signs on the tee being played; see the parked `2026-12-19-maroon-masters-kit-design.md`).

The owner also asked for the trip dashboard to use the HQ interface they love, and corrected the colors: Balata's main colors are green, cream and gold, exactly as HQ uses them. Maroon is only the Maroon Masters trip's own mod.

## Goals

- The trip page looks and feels like an HQ page: same layout, panels, tables, tabs, buttons, tags, compact text and green, ivory and gold.
- An organizer or co-organizer can, on the desktop: add a round, pick or change its course, pick its tee box from that course's real tees, set its day, tee times and starting hole, and remove it.
- Every change saves through the same shared save the app uses, so app and desktop always agree.
- A player who is not an organizer sees the same schedule, view-only.

## Not in this work

- The other nine parts. Competition, Players and Organizer tabs keep what they show today, moved into the new look.
- Changing a round's game format, skins, long drive or closest to the pin. They are shown on the schedule and edited in the Competition part.
- Per-hole or per-player tee boxes. A round has one tee box, as in the app.
- 9-hole rounds (the app says "Coming soon").
- Typing pars by hand for a course we have no scorecard for. The desktop says to do that in the app.
- Restyling the rest of the website dashboard (trip list, stats, history, account). Only the single-trip page changes.
- Anything in 3D.
- Live updating while someone else types. The page re-reads the trip on a timer and when the window is looked at again.

## Would make it a failure

- The desktop and the app disagreeing about a round, or one overwriting the other's change without saying so.
- A second copy of the schedule rules written for the website. The rules live in `lib/` and are used by both.
- Being able to change, on the desktop, a round the app treats as locked (already started or played).
- Losing an edit by leaving the page while it is still saving.
- Looking like a different product from HQ.

## Approaches considered

1. **Rebuild the single-trip page with HQ's pieces, saving through the app's shared save (picked).** HQ's styles are plain style files with no admin lock in them, and the app's save already accepts a website login. Same look as HQ, same data path as the app.
2. Keep the current maroon trip page and add editing to it. Less work, but it keeps the dark hero, heavy rounded cards and large serif text, which is not the HQ look, and the owner has said maroon is not Balata's color.
3. Put trips inside HQ itself. HQ is for platform admins only; organizers are ordinary accounts.

The owner handed over the how ("start with that and run through it") and chose HQ's layout with HQ's own colors.

## What the owner sees

`/dashboard/trips/<id>`, inside the website dashboard's existing menu:

```
Golf trips  /  Spring Trip 2027
Spring Trip 2027                                  [Open in the app]
Palm Springs   Feb 4 – Feb 7, 2027   12 players   [Organizer]

 Golf Schedule      Competition      Players      Organizer
 4 rounds           Live board       12 joined
 ─────────────
┌───────────────────────────────────────────────┬───────────────────────┐
│ Golf Schedule                   [+ Add round] │ Round 3               │
│                                               │ All changes saved     │
│ THU FEB 4                                     │                       │
│  1  Pete Dye Challenge   ● White  6,037  72   │ Course                │
│     8:00  8:10  8:20     Best Ball   [Played] │ Indian Wells Players  │
│ FRI FEB 5                                     │ [Change course]       │
│  2  Course not picked yet          [Needs a   │                       │
│                                     course]   │ Tee box               │
│  3  Indian Wells Players ● Blue   6,480  72   │   Tee    Yards  Rating│
│     1:00  1:10           Scramble             │ ○ Black  7,376  75.2  │
│ SAT FEB 6                                     │ ● Blue   6,480  71.0  │
│  4  ...                                       │ ○ White  5,918  68.4  │
│                                               │                       │
│                                               │ Day        [Fri Feb 5]│
│                                               │ Tee times  1:00  1:10 │
│                                               │            [+ Add]    │
│                                               │ Starts on  (1) (10)   │
│                                               │                       │
│                                               │ [Remove round]        │
└───────────────────────────────────────────────┴───────────────────────┘
```

- **Top:** HQ's breadcrumb, Spectral page title, one line of facts, an Organizer / Co-organizer / Player tag, and "Open in the app".
- **Tabs:** HQ's tabs, each with a small status line under its name, gold underline on the open one. The open tab and the picked round are kept in the web address, so a reload or a shared link lands in the same place.
- **Left, the schedule:** one HQ table grouped by day. Each round shows its number, course (short course name rule), tee box with its color dot, total yards, par, tee times, game format, and a tag.
- **Right, the round panel:** appears when a round is clicked. View-only for players (no buttons, no fields).

Tags on a round: **Needs a course**, **Needs a tee box**, **Ready** (a course and a tee box are picked; nothing more is checked), **Live**, **Played**, and **Locked** with a short reason on hover ("This round has started").

### Editing a round (organizer and co-organizer)

- **Add round:** opens the panel on a new round for the first day that has room. Hidden when every day already has two rounds (the app's limit).
- **Course:** a search box (HQ's Add course pattern: type, press Search, pick from the list of name and place). Picking a course fills its par and loads its tee boxes. "Change course" reopens the search.
- **Tee box:** a table of that course's tee sets with color dot, total yards, rating and slope; click one to pick it. Changing the course clears the tee box unless the new course has a tee with the same name.
- **Day:** a dropdown of the trip's days that have room.
- **Tee times:** a list of times, each one a group of up to four players; add or remove, at most 16 (the app's limit).
- **Starts on:** hole 1 or hole 10.
- **Remove round:** asks first ("Remove Round 3? Later rounds that day move up."). Not shown for a locked round.
- **Saving:** a round saves as one unit, the way the app does it. Edits in the panel are a draft; the panel shows "Unsaved changes" with **Save round** and **Throw away changes**. Save round needs a course picked (the app's rule). After saving, HQ's saved line reads "All changes saved". Clicking another round, or leaving the page, with unsaved changes asks first. *(My call, changed after review: saving each field by itself would create half-made rounds the app never produces, such as a round with no course.)*
- **A brand-new round gets the app's starting settings** for game format, team competition, skins, long drive and closest to the pin, exactly as if it had been added in the app. The desktop shows them and does not edit them yet.
- **Unlock to edit:** a locked round shows the app's **Unlock to edit** switch for organizers and co-organizers, and **Lock again** once unlocked. A round unlocked in the app is editable on the desktop and the other way round. *(My call: the desktop gives an organizer the same powers as the app, no more and no fewer.)*

### When something is in the way

- **Locked round:** its fields are greyed out with the reason, until unlocked (above). The lock rules are the app's (`roundLocks`): a past round; on the day, a group's tee time once that group starts; the course once the first group starts.
- **Changed somewhere else:** if the app (or another browser) saved since this page loaded, the next save is refused. The page shows "This trip was changed on another device." with a **Reload** button, and stops saving until reloaded. Nothing is overwritten.
- **The server says no** for another reason (teams locked, match selections made, and so on): the server's own sentence is shown in HQ's notice box, the draft stays in the panel so nothing typed is lost, and saving carries on working.
- **The round saved but its pars could not be confirmed** (for example scoring has already started on it): the round's other changes stand, and a notice says so in the server's words. Same as the app.
- **A course with no scorecard** (typed by hand in the app): shown as it is; the tee box area says "Set this round's pars in the app."
- **Not set up:** if the trip's settings can't be saved on this database yet, the page is view-only with one line saying so.
- **Empty trip:** "No rounds yet." with Add round for organizers.
- **Loading and errors:** HQ's skeleton and HQ's empty-state box with "Try again".

### Staying in step with the app

The page re-reads the trip every 60 seconds while it is on screen and whenever the window is looked at again, unless a save is in flight. No faster (scaling rule).

## Colors

HQ exactly: dark green, ivory, gold, white panels, Barlow for body text, Spectral for the page title. No maroon.

**The Maroon Masters mod:** when the trip is a Maroon Masters trip, the same page swaps HQ's green for maroon (`#500001`) and keeps everything else. It uses whatever rule the app already uses to decide a trip gets the Maroon Masters look. *(My call: the owner said maroon is "just mods for the Maroon Masters trip", and the app already gives that trip its own colors. It costs a few color variables.)*

The website dashboard's maroon side menu stays as it is in this work; only the content area of the single-trip page changes. *(My call, to keep this part small. Moving the whole dashboard to green is its own piece of work.)*

## How it works underneath

- **Read:** the page still loads the trip on the server with the app's own loader, and now also the trip's settings (`GET /api/golf-trips/<id>/setup`: values and revision) and each round's lock state.
- **Write:** every edit builds a new settings object with the shared functions the app uses (`addRoundSlot`, `removeRoundSlot`, `moveRoundSlot`, `withRoundSettings` in `lib/platform/tripRoundSlots.ts`) and sends it with `PUT /api/golf-trips/<id>/setup` (`{ values, revision, writeId }`). The page gets its own small save hook for this (`useTripSetupSave`): send, track the revision, and tell a conflict from a refusal. The older website helper `SavedTripSetupProvider` is left alone (16 files use it, it stops all saving after any failure, and it draws its own maroon bar).
- **Telling "changed elsewhere" from "not allowed":** today the save route answers both with the same status and only a sentence. It gains a short `code` in its answer (`"conflict"` for an out-of-date revision, `"locked"` for a lock refusal). Existing callers ignore the new field, so the app and the old website screens are unaffected.
- **New-round defaults:** the app builds a new round's starting settings inside its round screen (`mobile/src/components/trips/TripRoundScreen.tsx`, `save()`). That logic moves into `lib/platform/` as one tested function used by both the app and the desktop, with no change to what the app does.
- **Pars:** after a course is picked for a round, the page confirms the course's pars for that round with `POST /api/golf-trips/<id>/round-pars` (`action: "confirm", source: "course"`), exactly as the app does.
- **Course search and tees:** `GET /api/courses/search?q=`, `GET /api/courses/<ref>` (tee sets with yards, scorecard) and `GET /api/rounds/course/<ref>` (rating and slope), as the app does.
- **What is stored for a round** is unchanged: `pickedCourses[key]`, `roundTees[key] = { tee, perHole: false, holeTees: {}, rating?, slope? }`, `teeTimes[key]`, `roundStartHoles[key]`, keyed by `"<day>-<slot>"`.
- **Who can edit:** the server decides (organizer or co-organizer). The page only hides controls; it never grants anything.

## Database files the owner may still need to run

Nothing new. But two existing files are marked "not run yet" in `project_specs.md`, and they change what this page can do:

- `supabase/golf_trip_setup_round_edits.sql`: lets a round with no scores yet be changed after another round has opened. Without it, edits made once the trip is under way are refused.
- `supabase/golf_trip_co_organizer_schedule.sql`: lets co-organizers save the schedule. Without it, only the organizer can.

The page works without them (the server's refusal is shown as a notice). The builder confirms with the owner whether each has been run, and explains each in plain words before the owner runs it.

## Code shape

- `components/admin/hq/hq.module.css` and `courses/coursePage.module.css`: HQ's color variables and resets are tied to HQ's outer shell today. They are made usable from the trip page (a small shared "HQ look" wrapper class that carries the variables), without changing how HQ itself looks.
- `components/website/WebsiteTripDashboard.tsx` and `TripDashboard.module.css`: rebuilt on HQ's pieces (`PageHeader`, `Panel`, `Badge`, `EmptyState`, `.tabs`, `.table`, `.workspace`, `.savedLine`, `.notice`, `.confirm`).
- `components/website/trip/TripScheduleTab.tsx` (new): the schedule table.
- `components/website/trip/TripRoundPanel.tsx` (new): the round panel, with the course search and tee box table.
- `lib/website/tripSchedule.ts` (new, pure, tested): turns the trip's settings into the rows the table shows (course, tee, yards, par, tee times, format line, tag), and the small edits (pick course, pick tee, set times, set start hole) as functions from settings to settings. Uses `tripSchedule`, `roundLocks`, `roundFormatLine` and `courseDisplayName` from `lib/platform/`.
- `lib/website/tripDashboard.ts`: also loads the settings snapshot and lock inputs.
- `lib/website/useTripSetupSave.ts` (new): the page's save hook.
- `app/api/golf-trips/[tripId]/setup/route.ts`: adds the `code` field to its refusals. Tested.
- `lib/platform/` (new function) and `mobile/src/components/trips/TripRoundScreen.tsx`: the shared new-round defaults. The app's tests and type check must still pass.
- `app/dashboard/trips/[tripId]/page.tsx`: reads the tab and round from the web address.
- `?sample=1` keeps working locally with the sample trip, editing in memory only.

## Left to the builder

- Exact column widths, wording of tags and notices (plain words, no dot separators, even par is "E").
- How the tee time field takes a time (HQ has no time field yet).
- Narrow screens: the round panel drops under the table, as HQ's workspace does.
- Whether the Competition tab's live board keeps its dark TV frame inside the light page (it is the Balata Live board; leave it as is unless it looks wrong).

## Done looks like

- On a real trip, as organizer on the desktop: add a round on day 2, search and pick a course, pick the White tee box, add two tee times, start on hole 10. Open the same trip in the app: the round is there with the same course, tee box, times and start hole.
- Change that round's tee box to Blue in the app. Within a minute, or on clicking back into the browser, the desktop shows Blue.
- With the desktop page open, change something in the app, then edit on the desktop: the desktop says the trip changed on another device and offers Reload; nothing from the app is lost.
- A round that has started shows Locked and cannot be edited or removed on the desktop until an organizer presses Unlock to edit. Unlocking it in the app unlocks it on the desktop too.
- A round added on the desktop has the same game format and side games in the app as one added in the app.
- Signed in as a player who is not an organizer: same schedule, no editing controls.
- The page sits next to an HQ course page and reads as the same product: same panels, tabs, table, tags and green. On a Maroon Masters trip the green is maroon and nothing else differs.
- Tests for the schedule rows and edit functions pass; type check and lint stay clean; a browser run of the sample trip shows no console errors.
