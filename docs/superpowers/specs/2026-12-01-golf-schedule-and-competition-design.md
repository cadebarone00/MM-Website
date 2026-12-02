# Golf Schedule and Competition: one organizer page; ☰ Golf Schedule becomes view-only

**Side:** App (Expo, `mobile/`). No server change, no SQL, no new saved settings.
**Status:** APPROVED by owner 2026-12-01. Build it as written. Ask the owner before changing the design.
**Summary in:** `project_specs.md`, section "Golf Schedule and Competition" (bottom of the file).

Read `CLAUDE.md` and `docs/architecture/app-first.md` first. The owner runs Claude terminals and Codex on the same tree:
never `git stash`, `checkout`, or `reset`, and don't revert changes you didn't make.

---

## Why

Today the organizer edits rounds in **two** places: ☰ Golf Schedule (Add Round, tap a round to edit it, tee times) and
Trip Settings → Competition → Team Comp (each round's format). The owner wants **one** place to edit: an organizer-only
settings page. ☰ Golf Schedule becomes a read-only mirror of that page that everyone sees, the organizer included.

---

## 1. Trip Settings → Competition tab → Overview (organizer only)

File: `mobile/src/components/trips/TripSettings.tsx` (~lines 163-170, the `compOn` block).

- Remove both `CompBox` boxes (INDIVIDUAL COMP and TEAM COMP). Overview becomes two normal `SettingsRow` lines, in this order:
  1. **Golf Schedule and Competition**: opens a new page with that title (see 1a).
  2. **Individual Competition**: opens the existing `"Individual Competition"` page (`<Competition kind="individual" />`), unchanged.
- `CompBox` and its styles (`compBoxes`, `compBox`, `compInside`, `compTitle`, `compValue`, `compOff`) become unused. Delete them.
- Rename the page: add `"Golf Schedule and Competition"` to the `Page` type and the `card()` page list. Replace the
  `"Team Competition"` page with it, and keep `startPage` working:
  - `startPage` / `onEditCompetition("team")` in `mobile/src/app/trips/[id].tsx` (~line 216) should open `"Golf Schedule and Competition"`.
  - `TripRoundScreen`'s `onEditCompetition` still uses the "team" | "individual" kinds. Just map "team" to the new page.
- `EDITORS` (line 41): replace `"Team Competition"` with `"Golf Schedule and Competition"`. Leave the `SPECIFIC_CARDS` list unchanged.

### 1a. The "Golf Schedule and Competition" page

This is today's Team Competition page, `Competition` with `kind="team"` in `mobile/src/components/trips/TripSetupEditors.tsx`
(~lines 154-195): the Team competition `FormatSlider` plus one compact `ScheduleRoundBox size="settings"` per round. Keep all of that and add:

**a) ＋ Add Round** at the top of the page (above or next to the Team slider; the gold pill style from `TripGolfSchedule.tsx`
`styles.add` is a good match).
- Show it only when the organizer can add: `daysWithRoom(values, basis).length > 0` (from `@/lib/platform/tripRoundSlots`), not read-only.
- It opens the existing `TripRoundScreen` with `slot={null}`, exactly as ☰ Golf Schedule does today (`TripGolfSchedule.tsx` ~line 66).
- **Save behavior (watch this):** Trip Settings uses `useTripSetup(..., { manualSave: true })`, so `setup.writeMany`
  only stages changes until the top-right Save. `TripRoundScreen` expects its Save round button to really save
  (it also confirms pars right after). Pass it a writer that saves **now**, built on `saveWith`:
  `writeMany={(patch) => saveWith((_latest) => patch)}`. Check how `TripRoundScreen` builds its patch: if it merges
  maps like `teeTimes` / `pickedCourses` from the `values` it was given, make sure it merges onto the latest saved settings,
  not the staged ones, so it doesn't overwrite or lose anything. After it saves, call `onReload`.
- Tapping a round's course/name area to open `TripRoundScreen` for that slot is optional. If it's easy, add a small
  "Edit round" text button inside the opened box (course, tees, pars). Don't remove anything `TripRoundScreen` does today.

**b) Tee times inside each round box.**
- Today tapping a round box's head toggles `open` and shows `RoundFormat` (format sliders + that round's own Save).
- When open, also show that round's **tee times** under the format rows: the same rows `GolfSchedule()` in the same file
  draws (~lines 78-86): `TimeField` per group, Remove, ＋ Add tee time (default next time = `bump(last)` or 08:00, max 16),
  lock reason, `RoundUnlock`.
- Respect the locks exactly as `GolfSchedule()` does (`locksOf(slot, values, scoring)`: `locks.round`, `locks.tee(i)`).
- Saving: tee times go to the `teeTimes` setting (keyed by `slot.key`). Use the round's own Save in `RoundFormat`
  (which saves now via `saveWith`), and include `teeTimes` in that patch, merging onto `latest.teeTimes`. Simplest: lift
  the tee-time draft into `RoundFormat` (rename it e.g. `RoundEditor`) so one Save button saves format and tee times
  together, and so `changed` covers both.
- The box should open even for a round **out of** the competition (format "None"), so tee times can still be set.

**c) Show the page when competition is Off (owner 2026-12-01).**
- When the Competition slider is **Off**, a **Golf Schedule** line shows in the **General** tab (organizer only).
- It opens the same page with no Team slider and no format rows. The round boxes show without the comp side
  (`comp={null}`), and tapping a box opens just the tee times (+ Save). ＋ Add Round is still there.
- Implementation idea: give the page component a `competition: boolean` prop (`competitionIsOn(values)` from
  `@/lib/platform/competitionToggle`). Add a `"Golf Schedule"` page that renders it with `competition={false}`.
- The General list comes from `GENERAL_CARDS` (`@/lib/platform/tripSettingsSections`, shared with the website), and
  `card()` currently **hides** `"Golf Schedule"` (TripSettings.tsx ~line 87). Change that one line so the app shows
  "Golf Schedule" only when `organizer && !compOn`. Don't change the shared list.
- Players (non-organizers) never see either line.

---

## 2. ☰ Golf Schedule: view-only for everyone

File: `mobile/src/components/trips/TripGolfSchedule.tsx`.

- Remove editing for everyone: no ＋ Add Round pill, round boxes aren't pressable, no `TripRoundScreen`, no `useTripSetup`.
  It just shows `values` as passed in.
- Clean up props that are no longer used (`organizer`, `scoring`, `onChanged`, `onEditCompetition`, maybe `tripId`) and
  the call site in `mobile/src/app/trips/[id].tsx` (~lines 215-216). Also check `mobile/src/app/dev/trip.tsx` and
  `mobile/src/app/dev/blocks.tsx`, which also render it.
- Empty state for everyone: "No golf rounds scheduled yet." (no "Tap Add Round").
- **Competition On** (`competitive` prop true): every round uses the compact settings look, exactly like the
  Golf Schedule and Competition page: `<ScheduleRoundBox round={…} competitive size="settings" comp={roundCompParts(values, round.key)} onTeeSheet={…} />`
  (`roundCompParts` from `@/lib/platform/tripTeeSheet`). Keep the Tee sheet pill and the 85% `TeeSheet` slide-up.
- **Competition Off:** keep today's big boxes (`size="page"`) with the Tee sheet pill.
- Update the file's header comment to match.

---

## 3. Golf tab: formats come from the competition settings

File: `mobile/src/components/trips/TripGolf.tsx`.

- Today round formats there come from the old trip-builder draft fields: `schedule[\`round${n}Format\`]` (lines ~130,
  ~136, ~180, and `DayBoard` ~225). Those don't change when the organizer edits Golf Schedule and Competition.
- Change them to read from the saved settings, using the same helper the Golf Schedule uses:
  `roundFormatLine(setup, slotKey)` from `@/lib/platform/tripTeeSheet` (gives "Fourball · Match Play", "Singles",
  "Not in the competition", or null when there's no competition).
- You need round number → slot key: `tripSchedule(setup, basis).slots` (`@/lib/platform/tripScheduleView`) has `number`
  and `key`. `TripGolf` already gets `setup` (the saved values). It will also need `basis`: pass
  `live.setupSnapshot.basis` from `mobile/src/app/trips/[id].tsx` (~line 198).
- Fallback: when `setup`/`basis` is missing (imported past trips in `ImportedTrip.tsx`, the Building blocks sample)
  or `roundFormatLine` returns null, keep today's `schedule[...]` value, then "Format not set". Imported trips must look the same as now.
- `lib/platform/golfDay.ts:67` also reads `round${n}Format`. Only change it if the Golf tab's day board goes through it;
  keep shared `lib/` changes small, and add a test if you touch it.

---

## Rules (from the owner, keep them)

- Fixed layout, no shifting: boxes keep one size in every state. 16px side gutter (`gutter` token). Spectral font.
- Round box look = `ScheduleRoundBox size="settings"` as it is today. Don't restyle it.
- Nothing in Trip Settings saves until the top-right Save, **except** a round's own Save button and Add Round's Save round,
  which save right away (as the round's Save already does).
- Locked (started) rounds stay locked; the organizer unlocks with Unlock to edit.

## Done =

1. Competition tab Overview = two lines (Golf Schedule and Competition, Individual Competition); no boxes.
2. Golf Schedule and Competition: Team slider + round boxes; ＋ Add Round adds a round and it shows up; opening a box
   shows format + tee times; one Save saves both; locks respected.
3. Competition Off: General tab shows a Golf Schedule line (organizer only) with Add Round + tee times, no formats.
4. ☰ Golf Schedule: nobody can edit; with competition On the boxes match the settings boxes; Tee sheet still opens.
5. Golf tab round formats match what's set in Golf Schedule and Competition; imported trips unchanged.
6. `npx tsc --noEmit` in `mobile/` and the root `npm test` pass; `node scripts/check-app-first.mjs` passes.
7. Update `project_specs.md` (mark the section BUILT, uncommitted, not phone-checked). Don't commit unless the owner asks.
