# One official 3D model per course (design)

**Side:** Website (HQ admin tool, `/admin`) + Server (one SQL file that is already written, not yet run). No app change.

**Status:** BUILT 2026-12-20 on branch `worktree-official-3d`, not merged, waiting on the owner's HQ check and on the owner running `supabase/course_tournament_setups.sql`.

**This is project 1 of 2.** Project 2 is the Shot Tracer sim (phone plots shots with club, shape and flight; the desktop flies them on the 3D hole in Player, Free roam, Green and Fan views). Fan view sits the camera in a grandstand, so it needs the grandstands this project lets the owner place. Project 2 gets its own design.

## Why

Today Pete Dye Challenge has two 3D versions that know nothing about each other:

- **The course kit** (`components/courseKit/`, `lib/courseKit/`): what the HQ 3D tab draws. Built from the shapes drawn in the HQ map tab, on lidar ground. The Tournament Builder (grandstands, tents, leaderboards, TV towers, flag rows, tee backdrops) and the putt test live here.
- **Cam's 3D** (`components/dev/scenery/`, built into `public/course-3d/`): the top-tier look. Lidar ground, real trees and buildings, dug bunkers, enhanced ground pictures. It is what players see on the phone (Scout In 3D and GPS scoring). It is not in HQ, and it has no grandstands and no putt test.

The owner's rule (2026-12-20): **each course has exactly one official 3D model, the best version we have of it, and everything we have built works on it.** The owner thought the HQ 3D tab already was Cam's version. It should be.

The course tiers, as the owner described them:

| Tier | What the course has |
|---|---|
| Bottom | A free overhead photo. GPS to look at only. |
| Middle | An enhanced top-down picture, and for some courses the course kit 3D. |
| Top | Cam's 3D. Pete Dye Challenge at Mission Hills is the showpiece. |

## Goals

1. The HQ 3D tab shows Cam's 3D for a course that has it (today: Pete Dye Challenge), and the course kit for every other course. One model per course, never a choice between two.
2. The Tournament Builder works on the official model of either tier: same pieces, same panel, same one saved layout per course.
3. The putt test works on the official model of either tier.
4. The owner can see that the shapes drawn in HQ (which all recognition reads) line up with what Cam's 3D paints.

## Not in this project

- The phone showing grandstands or other tournament pieces.
- Making Cam's painted shapes and the HQ drawn shapes one source of data.
- HQ building Cam-quality 3D by itself from the map drawings. Cam's files stay hand-built on his computer; the "New 3D" button cannot rebuild them. The owner has accepted this limit.
- The camera sitting in a grandstand (Fan view). This project only saves which holes each grandstand watches and what it looks at; Project 2 uses it.
- Changing what the phone loads. The phone keeps its one-hole files; rebuilding the phone's 3D pages is a later step (owner 2026-12-20).
- Rope lines, more than one layout per course, a second top-tier course.
- Moving or renaming Cam's folder (`components/dev/scenery/`). It says "dev" but is now the official model. Renaming it while Cam is working in it would collide with his work; do it later with him.

## What must never happen

- Two different 3D models reachable for the same course in HQ.
- Recognition (fairway, green, bunker, water, out of bounds, the lie of a shot) changing in any way. It reads the shapes drawn in the HQ map tab and nothing in this project touches it.
- A change that alters how Cam's 3D looks or behaves on the phone (Scout In 3D, GPS scoring). Everything added to his scene is additive and off unless asked for.
- A saved layout being lost or shifted when a course moves from the course kit to Cam's 3D.

## Approaches considered

**A. The 3D tab reads the existing "has top-tier 3D" list and swaps the stage (chosen).** `public/course-3d/courses.json` already maps an HQ course id to its 3D folder (`"8d216375-…": "pete-dye"`); the phone uses it. The HQ 3D tab reads the same list. On the list: Cam's 3D. Not on it: the course kit. The Tournament Builder panel and the putt test are kept as they are and pointed at whichever stage is showing. Small, uses what exists, and a course promoted to the top tier later needs only a line in the list.

**B. Teach HQ to generate Cam-quality 3D from the map drawings.** The real long-term answer for every course, and it would also make the shapes one source. Too big for now, and Cam is still refining the recipe on Pete Dye. Not chosen; nothing here blocks it later.

**C. Leave HQ alone and build a second placing tool on a separate page for Cam's 3D.** Fast, but it is exactly the "two versions" confusion the owner wants gone, and it means two tools to keep in step. Not chosen.

The owner picked A on 2026-12-20.

## The design

### 1. Which model is official

One small shared helper answers "what is this course's official 3D?": `scenery` with its folder name when the course id is in `public/course-3d/courses.json`, otherwise `kit`. HQ uses it. (The phone already makes the same decision from the same file; pointing the phone at the shared helper is welcome but not required.)

If Cam's files for the course fail to load in HQ, the tab says so plainly ("The enhanced 3D for this course could not be loaded") with a Try Again button. It does not quietly fall back to the course kit, because that would show a second model for the course.

### 2. Which of Cam's files HQ shows

Cam's 3D exists in two forms: one whole-course build used only by the desktop test page (`/dev/scenery?course=dye`), and 18 one-hole files (`public/course-3d/pete-dye/<n>.json` + `<n>.jpg`) that the phone uses.

**HQ shows the whole course (owner 2026-12-20).** The owner wants the whole-course fly-over: it is what "free roam" is, and it is the base for imagery later. The tab opens on the whole course seen from above; picking a hole flies down to it, as the test page does today. Drag turns, scroll zooms, panning is allowed. Shadows are on.

The phone keeps the one-hole files. Both are cut from the same course build (same height grid, same trees and buildings, same enhanced pictures), so they are one model in two sizes, not two models.

The whole-course build is loaded today by code that names Pete Dye directly (`lib/dev/sceneryDye.json`, `lib/dev/sceneryDyeShapes.json`, pictures named `pete-dye-…` in `public/dev/gemini/`). HQ must not name a course in code: it finds a course's whole-course files through the same list and folder the one-hole files use. Where those files sit and how the list names them is left to the builder, without moving Cam's source files out from under him.

**The phone's GPS extras are off in HQ** (owner agreed): no blue "you" dot, no white shot line, and a click on the ground does not drop the gold yardage target (that click is needed for placing pieces and for the putt test).

**Where pieces can go (owner 2026-12-20): anywhere inside the course**, not only beside one hole, because a grandstand can sit between two holes. "Inside the course" means on the course's 3D ground. *(Claude's call: Pete Dye has no course boundary drawn in HQ right now, since its partial one was removed for GPS scoring. When a course does have a boundary drawn, a piece dropped outside it gets a plain warning, "This piece is outside the course boundary", and is still allowed.)* Every piece of the layout is drawn, whichever hole is picked.

### 3. The 3D tab on a top-tier course

Toolbar, left to right: **Putt test**, **Show drawn shapes**, **Back to the map**. Not shown on a top-tier course: "Real ground" (it is always real), "Old view", and "New 3D" (it cannot rebuild Cam's files). The hint line says: "This course uses the enhanced 3D, the same one players see in the app. It is rebuilt by hand, not by this page."

Below it, the Tournament Builder exactly as today: the **Tournament On/Off** switch, **Build**, the status line, and the Build panel (Add a piece, the picked piece's sliders, This layout, Save, Throw away changes).

On every other course the tab is unchanged from today.

### 4. The Tournament Builder on either model

The panel (`components/courseKit/TournamentStudio.tsx`) already talks to the 3D view through a small set of calls: build mode on/off with three things it hears back (a piece was clicked, bare ground was clicked with which way to face, a piece was dragged), pick a piece, preview a change cheaply, rebuild a piece on the ground, remove a piece, and set the whole layout. Today only the course kit's renderer answers those calls.

- The panel is changed to take **a stage** that answers those calls, instead of always creating the course kit's view.
- **A second stage is built on Cam's scene.** It reuses the course kit's piece builder (`components/courseKit/tournamentRenderer.ts` `createTournament`, the grandstand kit, the tents and other parts) unchanged; that builder only needs two things from a 3D view, both of which Cam's scene has: "where is this lng-lat in the scene" and "how high is the ground here".
- Cam's `startScenery` gets a small additive handle for tools, off unless asked for: add or remove objects, lng-lat to scene position and back, ground height at a spot, "what ground spot is under this mouse position", a per-frame tick for pieces that move (flags), a way to say "draw again", and a way to pause the look-around controls while a piece is dragged. The phone pages do not ask for it, so they are unchanged.
- A piece dropped on bare ground on Cam's 3D turns to face the nearest hole's tee or green, whichever is closer (the same spot its suggested view looks at). On the course kit it keeps facing the green of the hole being looked at, as today.
- The gold ring on the picked piece, dragging it along the ground, the 0.22 s settle before a piece is rebuilt on the ground, the 200-piece limit and every message stay as they are.

**Which holes a grandstand watches (owner 2026-12-20).** A grandstand (bleacher, pavilion or suite) can be given one or more **views**. Each view is a hole and what the stand looks at on that hole: **Tee**, **Fairway** or **Green**. One view per hole at most.

The owner's example: a suite between Pete Dye's 2nd green and 3rd tee gets two views, "Hole 2, Green" and "Hole 3, Tee". In Project 2's Fan view, opening that stand from hole 2 starts the camera looking at the 2nd green; opening the same stand from hole 3 starts it looking at the 3rd tee. From there the viewer looks around by hand.

In the Build panel, a picked grandstand gets a **Watches** section: its views listed as rows ("Hole 2, Green") each with a Remove button, and **Add a hole** (pick the hole number, then Tee, Fairway or Green). A newly dropped grandstand starts with one suggested view: the nearest hole, looking at whichever of its tee or green is closer. The owner can change or remove it. A grandstand with no views is allowed; it is scenery only and Fan view skips it.

*(Claude's calls: views are for grandstands only, not tents, leaderboards or towers. "Fairway" is saved as a choice here; the exact spot it aims at is decided in Project 2. Views are available on course kit courses too, since the panel is shared.)*

**Saved layouts.** Same table, same API (`PUT /api/.../<courseId>/tournament`). Each piece is still a lng-lat, a turn, a lift measured from where it settles on the ground, and its own settings; a grandstand may now also carry its list of views. The pieces are stored as one list, so this needs no change to the SQL file; the server's check of what is sent (`lib/courseKit/tournamentSetup.ts` `parseSetupInput`) must accept and tidy the views (a real hole number of the course, one of the three choices, no hole twice) and a layout saved without views must keep loading. Because nothing in a piece depends on which model drew it, a layout made on the course kit carries over when the course is promoted to Cam's 3D, and each piece re-settles on the new ground.

`supabase/course_tournament_setups.sql` (already written, one row per course) must be run by the owner before a layout can be saved. Until then the tab shows its existing "Run supabase/course_tournament_setups.sql before a layout can be saved" line.

### 5. The putt test on either model

The putt math (`lib/courseKit/putt.ts` `solvePutt`) only needs the ground height at any spot, the start and the cup. The ball-and-line drawing (`components/courseKit/puttView.ts`) is a self-contained 3D object. Both are reused on Cam's scene through the same tool handle: with Putt test on, a click on the green rolls a ball from there into the cup; **Again** replays it. Putt test is off while building, as today.

The cup is chosen the way the course kit chooses it today: the middle of each green drawn in the HQ map tab, the nearest one within 45 m of the click. So it follows the HQ shapes, not Cam's picture.

**The course kit's cup and flagstick are drawn on Cam's green in HQ while Putt test is on** *(Claude's call)*. Cam's scene has no cup, only a white marker ball, and the putt's drop into the hole needs the cup opening from `components/courseKit/pins.ts`, which in turn needs the renderer to be created with a stencil buffer. That is one more additive option on Cam's scene, asked for by HQ only and never by the phone pages.

Known limit: Cam's ground heights are sampled every few meters, so small breaks on a green are smoothed. Good enough to see the putt test work; finer green data is a later job.

### 6. Show drawn shapes

A switch on top-tier courses, off by default. On: the shapes drawn in the HQ map tab for the whole course (fairway, green, tee, bunker, water and other penalty areas, the hole line, the course boundary) are laid on Cam's ground as colored outlines, one color per kind, with a small legend. The outlines are read from the live HQ course (the same `CourseView` the map tab edits), never from Cam's hole files, which hold only his own snapshot of some kinds. This is the owner's eyes-on check that recognition and the picture agree. Nothing is compared or fixed automatically.

### 7. Loading it without cooking the device

The owner's rule (2026-12-20): find the most efficient way to load Cam's model on different devices, so it does not waste computing or storage or make computers and phones hot, slow or crash.

What the model weighs today (Pete Dye, measured in the repo):

| | Whole course (desktop) | One hole (phone) |
|---|---|---|
| Ground, trees, buildings | 1.3 MB; 440 x 357 height points, 6,738 trees, 652 buildings, 1,760 m x 1,430 m | about 90 KB |
| Pictures | 17 enhanced pictures, 24 MB in all, plus one 3,600 px aerial photo fetched from USGS on every load | one joined picture, 0.6 to 0.8 MB |

The split itself is the main answer and stays: **a phone only ever loads one hole; the whole course is for desktop.** On top of that, this project applies these rules to the whole-course view in HQ:

1. **Measure first.** Before changing anything, record on the owner's desktop (Intel UHD graphics): download size, seconds until the course can be looked at, frames per second while turning, and memory. Record them again at the end. The numbers go in the plan and in the hand-back to the owner.
2. **Draw only when something changes.** The phone view already does this. The desktop view must too: with nothing moving, the graphics chip does no work.
3. **Show the course first, sharpen it after.** The ground, trees and buildings appear as soon as they are ready. Enhanced pictures load afterward, the picked hole's first, then the rest nearest-first. Looking around never waits on a picture.
4. **Pictures no bigger than the screen can show.** The 24 MB of enhanced pictures are served at a size fit for the view (smaller files for the whole-course view, the full ones only for the hole being looked at closely). The base aerial photo is saved once with the course instead of being fetched from USGS on every load.
5. **One copy of everything.** Leaving the tab, or switching courses, frees the model (the existing `dispose`), so nothing piles up in memory.

Targets, to be confirmed by step 1: the course can be looked at within about 5 seconds on the owner's desktop on a normal connection, turning stays smooth, and an idle tab uses no graphics time.

Not in this project: a detail-by-distance system for trees, streaming the course in tiles, or any change to what the phone loads. If the measurements show the rules above are not enough, that becomes its own project with its own design.

## Left to the builder

- How the stage interface is typed and where the shared "official model" helper lives.
- The exact shape of the tool handle added to Cam's scene, and how his scene's axes map to the course kit's (his ground height takes north as positive; the kit's takes z).
- How the top-tier stage is tested without an HQ login. Today `/dev/course-kit?build=1` does this for the course kit with browser-only saving, using the Pete Dye fixture, whose id is the one on the list. So that page will switch to Cam's 3D by itself; it needs a dev-only override (for example `?model=kit`) so the course kit path stays testable. The override exists on the dev page only, never in HQ.
- Outline colors and legend layout for Show drawn shapes, in the existing HQ toolbar style.
- Loading and error states inside the stage, in the tab's existing style.

## Constraints

- Cam is actively changing `components/dev/scenery/scene.ts`. Build on a branch from current `main`, keep the change to that file small and additive, and merge his newest work in before finishing. **Do not rebuild or touch the phone bundles** `public/course-3d/viewer.js` and `score.js` in this project *(Claude's call)*. HQ loads `scene.ts` directly through the website build, so it does not need them. Leaving them alone guarantees the phone is unchanged and avoids shipping whatever Cam has in progress. Every new option must default to off, so that the next time Cam rebuilds the bundles the phone pages behave exactly as before.
- `Kit3dTab` is the only place in HQ that uses the Tournament Builder panel and the "Old view", so hiding "Old view" there on a top-tier course closes the last way to a second model.
- The owner's desktop has weak graphics. The biggest grandstand is about 40,000 triangles; do not add per-frame work when nothing is moving.
- Other sessions have uncommitted work in this folder. Commit only this project's files.

## Done means

- HQ → Courses → Pete Dye Challenge → 3D shows Cam's whole course, flies to each of the 18 holes from the hole picker, and there is no way to reach the course kit view for that course.
- A grandstand can be dropped between two holes and given views (for example "Hole 2, Green" and "Hole 3, Tee"); the views are saved and are there after a reload.
- The before and after loading numbers from section 7 are recorded, and an idle 3D tab does no drawing.
- A course not on the list shows the course kit exactly as before, Tournament Builder and putt test included.
- On Pete Dye: a grandstand, a tent, a leaderboard, a TV tower, a flag row and a tee backdrop can each be added, dragged, turned, raised and sunk, copied and removed; Save works (after the SQL is run) and the layout is there after a reload; the Tournament switch hides and shows it.
- A layout saved on a course kit course still loads and edits as before.
- Putt test rolls a ball into the cup on a Pete Dye green, and Again replays it.
- Show drawn shapes lays the HQ outlines on the hole.
- Scout In 3D and GPS scoring on the phone are unchanged.
- Tests pass for the new helper and the stage's math; whole-project type check is clean.
