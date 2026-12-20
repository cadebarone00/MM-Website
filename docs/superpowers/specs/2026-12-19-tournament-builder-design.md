# Tournament Builder (3D course kit) design

**Side:** Website (HQ admin tool, 3D tab). Nothing for players yet.

**Status:** approved by the owner 2026-12-19 and built. Try it without signing in at `/dev/course-kit?build=1` (saves in the browser only). The database column for "show by default" is `show_by_default`.

## Why

The owner approved the look of the grandstands (`/dev/grandstands`). Now they want to dress a real course by hand: put stands where they belong, turn them, push them up or down until they sit flush in the ground, save the result as the course's official Maroon Masters setup, and switch the whole thing on or off.

## Goals

- Place a piece on the real 3D course by clicking the ground.
- Move it, turn it, raise or lower it, and reshape it, seeing the result live on real measured ground.
- Save the whole layout for the course, under a name and a look (Maroon Masters or Balata), marked official.
- One switch that shows or hides the saved layout.

## Not in this work

- Players seeing it (the 3D course is HQ and dev only today). The saved on/off flag is what the app will obey later.
- Rope lines (they need a line-drawing tool).
- More than one saved layout per course.
- A tag on the Courses board list.
- Undo history. There is "Throw away changes" back to the last save.

## Would make it a failure

- Slow or jumpy on the owner's PC (Intel UHD graphics).
- A stand that floats above a slope or shows a gap under its skirt.
- Losing a layout by accident (leaving with unsaved changes must warn).

## Approaches considered

1. **Build inside the HQ 3D tab, on the real ground (picked).** You see exactly what you get, including how flush a stand sits on a slope. Costs more work in the 3D renderer.
2. Place on the flat Map tab, view in 3D. Easy clicking, but you cannot judge height or flushness while placing, which is the main ask.
3. A separate dev page. Same work as 1 but away from where courses are built.

## How it works for the owner

HQ, a course, 3D tab:

- **Tournament on / off** switch in the toolbar. Shows the saved layout. Starts in the saved position.
- **Build** button opens a panel beside the 3D view.
  - **Pieces**: the 8 ready-made stands (small, medium and large bleacher, horseshoe, two pavilions, suite, corner suite), plus hospitality tent, leaderboard, TV tower, flag row, tee backdrop.
  - Click a piece, then click the ground: it drops there facing that hole's green.
  - Click a placed piece to pick it (gold ring on the ground under it). Drag it along the ground to move it. Dragging empty ground still looks around.
  - For the picked piece: **Turn** (slider, plus 15 degree buttons), **Up / down** (slider, 4 m down to 4 m up, 5 cm steps), nudge arrows (half a meter), **Copy**, **Remove**.
  - A picked grandstand also gets the look-test controls: length, rows, bend, whole size, crowd, logos, wall color, roof, flags, stairs.
  - **Name** (starts as "Maroon Masters"), **Look** (Maroon Masters or Balata), **Official course** checkbox, **Show by default** checkbox.
  - **Save** and **Throw away changes**. "Unsaved changes" shows until saved. Leaving the page with unsaved changes asks first.
- Before the SQL file is run, Build still works but Save says which file to run.

## Rules

- A stand stays level. Its floor is auto-set just above the highest ground under it (existing `groundFit`). **Up / down** moves the whole stand from there; the skirt always still reaches below the lowest ground, so there is never a gap.
- Hand-placed pieces are never hidden by the "is this spot clear" check that the automatic suggestions use. The owner decides.
- Only pieces near the hole being looked at are drawn (within 300 m of that hole's line), to stay fast. Real ground exists only around that hole, so that is also where flushness can be judged.
- At most 200 pieces per course.
- When a saved layout exists, Tournament mode shows it. The old automatic suggestions stay only on `/dev/course-kit`.

## Data

New file `supabase/course_tournament_setups.sql` (owner runs it once). One row per course:

| Column | What it holds |
|---|---|
| `course_id` | the course (primary key) |
| `name` | e.g. "Maroon Masters", 1 to 60 letters |
| `theme` | `maroonMasters` or `balata` |
| `official` | true/false |
| `show` | true/false: on by default |
| `pieces` | JSON list of placed pieces |
| `version` | goes up on each save; a save from an out-of-date page is refused with "This layout changed. Reload." |
| `updated_by`, `updated_at` | who and when |

Same access rule as the other course tables: no browser access, service-role functions only (`get_course_tournament_setup`, `save_course_tournament_setup`), behind the HQ admin check.

A piece: `{ id, kind, position: [lng, lat], rotationDeg, lift, stand?, size?, lengthM? }`. `kind` is `grandstand`, `hospitality_tent`, `leaderboard`, `tv_tower`, `flags` or `tee_backdrop`. `lift` is meters, -4 to 4. `stand` is the grandstand settings (`GrandstandSpec` fields), clamped on the server with the same limits as `grandstandSpec`.

API, added to the existing `/api/admin/course-library`: `GET /<id>` also returns `tournament` (null when none or not set up); `PUT /<id>/tournament` saves the whole layout.

## Code shape

- `lib/courseKit/tournamentSetup.ts`: the saved layout's types, parsing and clamping, "which pieces are near this hole", and turning pieces into the renderer's `Structure` list. Pure, tested.
- `lib/courseKit/tournament.ts`: `Structure` gains optional `id`, `lift`, `stand`, `placed`.
- `lib/courseKit/grandstands.ts` / `components/courseKit/grandstands.ts`: `lift` support in `placeGrandstand` and the skirt.
- `components/courseKit/tournamentRenderer.ts`: keeps parts by id; can move, re-ground or rebuild one piece without rebuilding the rest; skips the clear check for placed pieces; applies `lift`.
- `components/courseKit/renderer.ts`: an edit mode (pick a piece, find the ground point under the pointer, drag, selection ring), and re-grounding the layout when the hole changes.
- `components/courseKit/CourseScene.tsx`: passes edit events up and down.
- `components/admin/hq/courses/TournamentBuilder.tsx` (new) and `Kit3dTab.tsx`: the panel, switch, save.
- `lib/platform/golfGps/courseMap/` store, admin API and server wiring: load and save.

`renderer.ts`, `CourseScene.tsx` and `Kit3dTab.tsx` are shared with the other 3D session; this work goes in a worktree and merges carefully.

## Left to the builder

Panel layout and wording details (keep HQ's existing toolbar and button styles, Spectral, maroon and cream, no dot separators), debounce timings, the selection ring's exact look.

## Done looks like

- On Pete Dye hole 18 in HQ: place a large bleacher behind the green, turn it to face the green, lower it until it sits flush on the slope, bend it, save, reload the page, and it is exactly where it was.
- Tournament off hides everything; on brings it back.
- Changing holes shows only that hole's pieces, standing on that hole's real ground.
- Tests for the layout rules, the API and the SQL pass; type check and lint stay clean; a browser run shows no console errors.
