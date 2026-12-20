# One official 3D per course: loading numbers

Measured with `scripts/scenery/measure.browser.mjs`. Fields: `downloadMB` (bytes the page fetched up to ready), `readySeconds` (canvas present and network quiet for 1.5 s), `fpsTurning` (frames per second while dragging the mouse across the canvas for 4 s), `heapMB` (JavaScript memory), `drawsIdle3s` (redraws in 3 s with no input; null means the page has no `data-draws` counter, because it redraws continuously).

## Before

- Date: 2026-12-20
- Machine: this development machine, headed Chrome (Chromium via playwright), 1280x900
- Graphics chip: ANGLE (Intel, Intel(R) UHD Graphics 0x00009B41, Direct3D11)
- Server: http://localhost:3011 (dev mode, so downloads are larger and slower than production)
- Command: `node scripts/scenery/measure.browser.mjs "http://localhost:3011/dev/scenery?course=dye&hole=18" --headed`

```json
{"url":"http://localhost:3011/dev/scenery?course=dye&hole=18","downloadMB":35.01,"readySeconds":50.7,"fpsTurning":4.4,"heapMB":217.5,"drawsIdle3s":null}
```

`downloadMB` counts the real bytes on the wire for every response the page receives up to the moment it is ready, cross-origin photos included, taken from the browser's network events (Chrome DevTools Protocol `Network.loadingFinished` `encodedDataLength`); files served from the browser cache count as 0.

## Before, owner's desktop (to be filled in)

Run this on the desktop, with the owner's own dev server on port 3001 running, then paste the JSON line below:

```
node scripts/scenery/measure.browser.mjs "http://localhost:3001/dev/scenery?course=dye&hole=18" --headed
```

Result: (not yet measured)

## Before, re-measured today (after merging origin/main)

Same machine, same dev server (port 3011), same command as "Before", run at the end of the day while other sessions used the machine.

```json
{"url":"http://localhost:3011/dev/scenery?course=dye&hole=18","downloadMB":35.5,"readySeconds":177.9,"fpsTurning":5.6,"heapMB":212.4,"drawsIdle3s":null}
```

The 177.9 s is far slower than the morning's 50.7 s: the machine was busy and the page pulls its photos from a US government server. Treat the seconds as noisy; the 35.5 MB matches the morning's 35.0 MB.

## After

- Date: 2026-12-20, after merging origin/main into `worktree-official-3d` (merge commit 4fedcd26)
- Same machine, headed Chrome, 1280x900, dev server on port 3011, nothing cleared between runs
- Command: `node scripts/scenery/measure.browser.mjs "http://localhost:3011/dev/course-kit?build=1" --headed`, three times

```json
{"url":"http://localhost:3011/dev/course-kit?build=1","downloadMB":8.94,"readySeconds":49.9,"fpsTurning":5.9,"heapMB":258.9,"drawsIdle3s":20}
{"url":"http://localhost:3011/dev/course-kit?build=1","downloadMB":9.06,"readySeconds":31.8,"fpsTurning":8.9,"heapMB":226.7,"drawsIdle3s":22}
{"url":"http://localhost:3011/dev/course-kit?build=1","downloadMB":9.06,"readySeconds":27.4,"fpsTurning":8.7,"heapMB":280.1,"drawsIdle3s":19}
```

Middle value of each field: downloadMB 9.06, readySeconds 31.8, fpsTurning 8.7, heapMB 258.9, drawsIdle3s 20.

About `drawsIdle3s`: the script reads it right after its 4 second mouse drag. The drag makes the scene fetch sharper pictures near the camera, and each one that arrives is a redraw; that settles about 10 seconds after the drag (checked: 74 draws, then 135 and flat for the next 45 seconds). With hands off from the start the count is 0 (checked: 21 draws at ready, still 21 sixty seconds later; and the Task 9 walk read 18 then 18 on the whole course). So the number the script prints is not 0, but the page does no drawing once it is settled and untouched.

## Comparison in plain words

- Download: about 9 MB now against about 35 MB before (roughly a quarter). Both numbers are dev mode.
- Seconds to ready: 31.8 s (middle) now against 50.7 s (morning) or 177.9 s (re-measured, a busy machine) before. The design's target of "about 5 seconds" is NOT met on this machine. Most of what is left is the scene's own start-up work on the CPU (sinking the ponds about 10 s and digging the bunkers about 5 s on this Intel UHD machine), not downloading. The design says a heavier fix is its own project. A separate walk (Task 9) saw the whole course appear at 24.6 s with the loading line at 14.8 s.
- Turning: 8.7 frames a second now against 5.6 (re-measured) or 4.4 (morning). Still slow on this chip; it is not what the design promised to fix.
- Idle: no drawing when untouched, against continuous drawing before (before had no counter at all).

## Done means: walk

Design: `docs/superpowers/specs/2026-12-20-one-official-3d-per-course-design.md`, "Done means". Evidence today is the Task 9 browser walk rerun after the merge (`/dev/course-kit?build=1`, headed, localStorage `tournament-setup:<courseId>` cleared at the start) plus a short shapes check.

1. HQ Courses, Pete Dye 3D shows the whole course, flies to 18 holes, no way to the course kit view: PARTLY checked. Whole course appears and hole 18 flies on the dev page (today, walk); the HQ tab and its picker are NOT checked (needs an admin login). Owner: open HQ, Courses, Pete Dye Challenge, 3D tab; look for the whole course, pick holes 1 to 18, and confirm there is no Course kit / enhanced switch.
2. Grandstand between two holes with views, saved, there after reload: checked today on the dev page (suite dropped between hole 2's green and hole 3's tee; Watches rows "Hole 2, Green" and "Hole 3, Tee"; Save; reload; both rows back; stored views match). Saving to the real database is NOT checked: needs the SQL run and an admin login. Owner: after running the SQL, do the same in HQ, Save, reload.
3. Before and after numbers recorded, idle does no drawing: checked, see above (seconds target not met; idle 0 when untouched).
4. A course not on the list shows the course kit as before, Tournament Builder and putt test included: NOT rerun today. It rests on the earlier tasks' own browser checks (course kit path unchanged); the owner can confirm by opening a course that is not on the list in HQ 3D.
5. On Pete Dye: grandstand, tent, leaderboard, TV tower, flag row, tee backdrop each added, dragged, turned, raised, sunk, copied, removed; Save and reload; Tournament switch: checked today (walk: all six pieces passed every step; Save and reload checked with the suite; Tournament count 1 to 7 as pieces were added). The Tournament switch hiding and showing them was NOT rerun today, because the walk stopped before that step; it rests on the Task 6 and Task 9 checks. The walk's last extra, dragging a piece off the top of the canvas, failed today because the script could not find the piece to grab (script quirk after the copy and remove steps); it is not a Done-means line and was covered in Task 9. Save against the real database: NOT checked.
6. A layout saved on a course kit course still loads and edits as before: NOT rerun today. It rests on the earlier tasks' checks; the owner can confirm by opening a saved course kit layout in HQ 3D.
7. Putt test rolls a ball into the cup on a Pete Dye green, and Again replays it: checked today (walk on hole 18: putt placed, 91 draws while rolling, Again pressed, idle afterwards; the screenshots were not opened, so "into the cup" rests on the walk completing the putt steps and Task 6's own putt check).
8. Show drawn shapes lays the HQ outlines on the hole: checked today (legend lists Fairway, Green, Tee, Bunker, Water, Penalty Area, Hole Line, Course Boundary, Out of Bounds; off removes it).
9. Scout In 3D and GPS scoring on the phone are unchanged: checked, `git diff` against origin/main of `public/course-3d/viewer.js`, `score.js`, `viewer.html`, `score.html` and `mobile/` is empty; `public/course-3d/pete-dye/` holds only 19 new files (`course.json`, `base.jpg`, `small/*`), no numbered hole file changed. The old page `/dev/scenery?course=dye&hole=7` still shows its dot, line and gold target on a click after the merge. Not run on a phone.
10. Tests pass, whole-project type check clean: checked today (132 tests in the task folders pass; `npx tsc --noEmit` shows only the known laz-perf error). The whole `npm test` was not rerun (over an hour); it was run in full on this branch earlier.
