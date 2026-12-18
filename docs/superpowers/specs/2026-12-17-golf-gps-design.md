# Balata Course Library + GPS + Round Wrapped (design)

**Side:** Website (HQ Courses dashboard + mapping tool) + Server (`/api/app/courses/*`) + App (GPS screen)
**Status:** DRAFT 2026-12-17, revised the same day after Codex Astra's review (section 11). Waiting for owner's final approval. Nothing built yet.
**Repo rules that apply:** `CLAUDE.md`, `docs/architecture/app-first.md` (player screens in `mobile/`, logic in `lib/`, app talks only to `/api/app/*` with a Bearer token), owner runs all SQL, one step at a time, no commits unless the owner asks.

---

## 1. Why

- GPS is the one feature the owner envies in The Grint (reference screenshot: Google satellite, hole turned so the tee is at the bottom and the green at the top, one draggable target with two yardage bubbles, a front/center/back box, and a hole header with ‹ › arrows).
- The owner wants Balata to **own every course three ways**: (1) scorecard data, (2) mapped shapes, (3) the Round Wrapped course picture. One mapping effort feeds all three.
- Later levels must run on the same data with **no re-mapping**: a Balata-style drawn map, a shot tracker, a 3D hole (real hills, 3D trees, ball tracer, spin-around camera), and ball flight from club data.
- First real use: the Maroon trip at **Mission Hills CC, January 6–9, 2027**, starting with the **Pete Dye** course. OpenStreetMap (OSM) maps only hole 6 there, so the owner will hand-map it.

## 2. Goals, non-goals, anti-goals

**Goals**
1. An HQ "Courses" dashboard on the website that shows every layer of a course, with the not-yet-built layers shown as "coming soon".
2. **Prototype 1:** one hole, **Pebble Beach #18**, done all the way through: scorecard, map shapes, GPS preview, Wrapped preview.
3. **Prototype 2:** a course the owner maps by hand (Mission Hills Pete Dye).
4. A Grint-quality GPS screen in the Expo app on Google satellite photos.

**Non-goals (for now)**
- Building the shot tracker, 3D view, Balata-style map, or ball flight. Their data must be designed now (section 5), but they aren't built.
- Paid course-data providers. Apple Watch GPS.
- Mapping Mission Hills courses that aren't played.

**Anti-goals**
- **Never trace, copy or derive shapes from Google imagery.** Google's Maps terms forbid it. Mapping happens only on **USGS** aerial photos (public domain) or comes from OSM. Google photos are for display in the app only.
- Never hide or cover the Google logo on the app map.
- Never hand-map anything that can be measured automatically (heights, slopes, tree heights).
- Never mix Balata-drawn shapes into OSM rows (see section 6, licensing).

## 3. Approaches considered

- **A. Desktop mapping tool in HQ + app GPS screen (PICKED).** Map with a mouse on desktop over USGS photos; players see Google photos in the app. The only option ready before January.
- B. Walk-the-course tap mapping in the app. Most accurate, but needs someone on site. A later add-on for fixes.
- C. Map on the phone. Tracing greens with a finger is slow and imprecise.

## 4. The Balata Course Library: one course record, three layers

Built on the existing tables in `supabase/golf_course_data.sql` (`golf_courses`, `golf_tee_sets`, `golf_holes`, `golf_hole_tees`, `golf_hole_features`, `golf_green_targets`) and the code in `lib/platform/golfGps/` (domain types, providers for GolfCourseAPI + OSM, repository, `targets/deriveGreenTargets`, `holeView.ts` camera math, `gpsProvisioning.ts`, `usgsImagery.ts`, `loadMapLibre.ts`).

| Layer | Contents | Seeded from | Then |
|---|---|---|---|
| **1. Scorecard** | Tee sets, par, yardage, rating/slope, stroke index | GolfCourseAPI (`GOLF_COURSE_API_KEY`, free plan = 35 requests/day) the first time a course is used | Ours, editable in HQ |
| **2. Map** | Shapes (section 5) | OSM, if it has them | Finished by hand in HQ |
| **3. Wrapped** | Cam's whole-course sketch | Built from layer 2 | Turns on when 9+ holes are drawn |

- **The app reads only our library** through `/api/app/courses/*`. That's Balata's own "course API". GolfCourseAPI is only the starter for a brand-new course.
- Every course a player uses is added to the library automatically, so it grows on its own.

## 5. Capture once, reuse, refine: what gets captured
(Was "map once, never again". Course renovations and better photos will still need updates, but work is never thrown away: every version is kept.)

**What the owner draws (one pass per hole, shown as a checklist in the tool):**

| Shape | How it's drawn | Used by | Needed for GPS? |
|---|---|---|---|
| Tee boxes | Click the middle, a box appears; drag/turn to fit. One box can belong to several tee sets. | GPS yardages, 3D tee | ✅ |
| Green | Trace outline | GPS front/center/back, Wrapped, 3D | ✅ |
| Hole line | Auto tee→green center; add bend points on doglegs | GPS default target, Wrapped, shot tracker | ✅ (auto) |
| Fairway | Trace outline | Wrapped, styled map, 3D | — |
| Bunkers | Trace outline | Hazard yardages, styled map, 3D | — |
| Water (what you see) | Trace outline | Styled map, 3D | — |
| Penalty areas (official red/yellow line) | Trace outline, pick red or yellow; can differ from the water's edge | Hazard yardages, rules | — |
| Tree areas | Trace around groups of trees | Styled map, 3D trees | — |
| Single big trees | One click | 3D trees | — |
| Cart paths | Line | Styled map, 3D | — |
| Course boundary | Trace once per course | Wrapped outline | — |
| Out of bounds | Line or area, only where the course says OB (separate from the boundary) | Rules, GPS warnings | — |

The owner can stop after the ✅ rows and come back later. Adding shapes later never redoes earlier ones.

**Not hand-mapped. Tried automatically later, quality checked per course:**
- Hills and general terrain: USGS 3DEP elevation (free). Accuracy varies by place and ground cover, so **green contours are not promised**. Each course's elevation data gets inspected before anything is built on it.
- Tree heights: only where the local lidar has usable above-ground returns. Otherwise a stylized default height.
- Terrain is stored separately from shapes, with its coordinate system, height reference, date and accuracy.
- Rough: "everything inside the boundary that isn't another shape" is a **drawing fallback only**, never official lie data.

**Storage rules:**
- Full-precision lat/lng in GeoJSON-style geometry, named with OSM's tag words (`golf=tee`, `golf=green`, `golf=fairway`, `golf=bunker`, `natural=water`, `natural=wood`, `natural=tree`, `highway=path` for cart paths, `golf=hole` for hole lines), so OSM shapes and ours read the same way.
- The raw drawing is never changed. Simplified copies for Wrapped and the phone are made from it and can be rebuilt at any time.
- Every shape records: source (`balata` | `osm`), who drew it, when, the USGS photo product + date it was drawn on, and (for OSM) the OSM way/relation id.
- **Edit history:** every save makes a new revision; old revisions are kept and can be restored.
- Shapes may have holes (an island green's water ring) and several parts.
- **Shapes belong to the course, linked to one or more holes** (shared fairways, double greens, a pond between two holes).
- OSM refreshes write only OSM rows and never touch Balata shapes. Every saved course has a version number so the app knows when its saved copy is stale.
- **Reserved for the shot tracker (format only, not built):** units and coordinate conventions written down (WGS84 lat/lng, meters, degrees, rpm); launch point + elevation; landing point AND final resting point (separate); club, lie; optional ball speed, vertical launch angle, horizontal direction, spin rate, spin axis (with signs documented); wind + temperature/altitude; each value marked `measured` or `estimated`, plus the flight-model version. A tracer drawn from start/end points alone is a picture, not a real flight.

## 6. Licensing (must hold)

- **OSM data is ODbL (share-alike).** OSM shapes, **and any edit of an OSM shape**, stay ODbL and are credited "© OpenStreetMap contributors" wherever they're shown.
- **Balata shapes are saved in their own table (`course_map_features`)**, separate from OSM rows. That protects hand work from OSM refreshes. **A separate table doesn't settle licensing by itself.**
- **No mixing within a layer (per course, per shape kind).** Following OSMF's Collective Database guideline, each course picks ONE source per shape kind: e.g. Pete Dye greens = all Balata, Pebble greens = all OSM. Switching a layer to Balata is an explicit "replace this layer" action for the whole course, never a single shape swapped in among OSM ones.
- **Independent drawing:** while the owner draws a Balata layer, the OSM shapes of that kind are hidden. The owner draws only from the USGS photo, and the tool records that.
- **Status: `review_required`.** The merge and how shapes are shown to players get a licensing check before Step 2 goes to players, not only before data is ever sold.
- **Google:** display only, logo always visible. No caching or pre-downloading Google imagery.
- **USGS (NAIP photos, 3DEP elevation):** public domain. Confirm the exact photo product used by `usgsImagery.ts`.
- **GolfCourseAPI:** check their terms on storing and reusing scorecard data before the library treats that data as "ours". Until then it's stored as GolfCourseAPI-sourced, with its provider/license columns.

## 7. One set of shapes for GPS and Round Wrapped

- Cam's Round Wrapped course card (branch `cam/explore-content`, not merged: `lib/platform/courseSketch.ts`, `lib/platform/courseSketchServer.ts`, `supabase/golf_course_sketches.sql`) looks up a course's OSM shapes itself, simplifies them, saves them to `golf_course_sketches`, and the phone draws the whole course top-down in a hand-sketched style. Pebble Beach works because OSM maps it fully. The card needs 9+ drawn holes.
- **Rule:** both GPS and Wrapped read the **same merged shapes** through one shared reader (per course + shape kind: the Balata layer if the course has one, else OSM; see section 6). Cam's sketch builder switches its input from its own OSM lookup to the library's merged shapes. `golf_course_sketches` becomes a rebuildable cache. **This hand-off needs to be agreed with Cam before either branch merges into main.**

## 8. Build order

### Step 1: HQ Courses dashboard + Pebble Beach #18 prototype (website, admin-only)

Route `/admin/hq/courses` (add "Courses" to `HQ_MODULES`; follows the existing HQ shell/styles in `components/admin/hq/`).

```
HQ › Courses
┌──────────────────────────────────────────────────────────┐
│ Coverage board                         [+ Add course]    │
│ Course            Rounds  Scorecard  Map     Wrapped  3D │
│ Pebble Beach        0       ✓        17/18    ✓      soon│
│ Tobacco Road        0       ✓        18/18    ✓      soon│
│ MH Pete Dye         0       ✓         1/18    ✗      soon│
└──────────────────────────────────────────────────────────┘
Pebble Beach › Hole 18
 [Scorecard] [Map] [GPS preview] [Wrapped] [Balata style] [3D] [Shots]
  live        live    live         live      coming soon  soon  soon
┌──────────── Map ─────────────┬── Checklist ─────────────┐
│  USGS photo, turned tee→green│ ✓ Tee boxes   (OSM)      │
│  every shape drawn on top    │ ✓ Green       (OSM)      │
│                              │ ✓ Hole line   (auto)     │
│                              │ ✓ Fairway  ✓ Bunkers     │
│                              │ ✗ Tree areas  ✗ Paths    │
└──────────────────────────────┴──────────────────────────┘
```

- **Coverage board:** library courses with layer marks, sorted by number of Balata rounds played there.
- **Hole page tabs:**
  - **Scorecard:** per-tee yardage, par, stroke index for the hole (editable).
  - **Map:** USGS photo (MapLibre, already set up), turned tee→green, all shapes drawn with source colors (OSM vs Balata). The drawing tools for the section 5 shapes live here. For the prototype, the owner hand-adds tree areas on #18 to test the drawing tools.
  - **GPS preview:** the app's GPS look rebuilt on the web for checking (target circle, two yardage bubbles, front/center/back box). Uses USGS here, since the website doesn't use Google.
  - **Wrapped:** this hole drawn in Cam's sketch style. Depends on the section 7 hand-off; until then, a simple top-down drawing from the same shapes. This HQ preview ignores the 9-hole rule. The player's Wrapped card still needs 9+ drawn holes.
  - **Balata style / 3D / Shots:** "coming soon" tiles that each say in one line what they'll do.
- Drawing tools: **Terra Draw** with its MapLibre adapter (first candidate). Prove polygon draw/edit, lines, selection, a turned map, and save/reload on one shape before building the rest. Tee-box rotation and the checklist are custom.
- **SQL (owner runs):** `course_map_features` (Balata shapes, revisions, provenance, course-level with hole links), per-course layer source choice, and the new shape kinds. Admin-only (service role behind HQ's existing admin check).
- **Done when:** Pebble #18 shows all four live tabs from real data. A tree area drawn by the owner saves, reloads, shows in the Map, GPS preview and Wrapped tabs, and has a revision history. Tee→green-center yardage matches the scorecard within ~5 yards (a real-world check, not just our own math agreeing with itself).

### Step 2: App GPS screen (Expo)
- Server: `GET /api/app/courses/<ref>/gps` (Bearer). Returns merged shapes + scorecard + front/center/back per hole, with `source` per shape. Provisions through `gpsProvisioning.ts` if the course isn't in the library.
- **2a, compatibility check first:** a bare dev build with `react-native-maps` + Google satellite + a turned camera on Expo 58 / React Native 0.88.1, on a real iPhone, before the full screen gets built.
- App: `react-native-maps` with the Google provider, `mapType="satellite"` (needs a dev build, not Expo Go). Hole view turned tee→green using `holeView.ts`. Pinch/twist/drag, a re-center button, and ‹ › hole skip that lands on the tee-up view. Hole header (par, yards for the player's tee, stroke index). One draggable target, default ~250 yds from the tee (green on par 3s), with yardage bubbles player→target and target→green center. Front/center/back box bottom-left. **Front/back are measured from the player:** where the line from the player's spot to the green center enters and leaves the green outline (like The Grint), not fixed points.
- **Player's spot:** live GPS within ~600 yds of the hole. Otherwise the tee, **clearly labeled "From tee"**, never shown as the player's location. A GPS accuracy indicator is shown. Stale location (no fix for ~15 s) shows a warning. Location permission denied → tee mode + a one-line explanation. The player's location stays on the phone and is never sent to the server for GPS.
- OSM credit only on holes using OSM shapes.
- Offline: the course's hole data is saved on the phone when GPS opens, so yardages work with no signal. Google photos can't be pre-downloaded.
- Lives first at app `/dev/gps` (simulator mock-location controls), then as a GPS button in a Play round.
- Owner setup: Google Cloud "Maps SDK for iOS" + "Maps SDK for Android", one key restricted to the Balata app, added to EAS. Confirm native mobile map pricing on Google's price page before enabling. New dev build + TestFlight.
- **Done when:** Pebble Beach and Tobacco Road (all OSM-mapped holes) show correctly on a real phone, yardages match Step 1 within 2 yards, and the permission-denied / stale / tee-mode states all behave as written. Real-world accuracy is checked on course at Mission Hills (Step 3) against known markers such as 150-yard posts and sprinkler heads.

### Step 3: Prototype 2, the hand-mapped course
- Owner maps Mission Hills Pete Dye in HQ: ✅ rows first (about 35 min), the rest later (about 1.5–2 hrs for the full pass).
- **Done when:** all 18 holes work in the app GPS before January 6, 2027.

### Step 4: Wrapped hand-off with Cam (section 7)

### Later (separate specs, each needs approval)
Balata-style drawn map, then shot tracking, then automatic USGS elevation and tree heights, then the 3D hole (hills, 3D trees, tracer, orbit camera), then ball flight from club data.

### Optional, any time: one-hole 3D proof
A throwaway 3D view of Pebble #18 (USGS terrain + stylized trees + a drawn tracer, spin-around camera) to see the look before committing to 3D. Not required for Steps 1–4. Owner decides.

## 9. Calls made (owner can change)
- Prototype hole = Pebble Beach #18 (OSM-mapped; Pebble #7 is not, which makes it a good hand-mapping test later).
- App map kit = `react-native-maps` (Google on iPhone and Android, so they look the same).
- Default target = about 250 yds from the tee, or the green on par 3s.
- OSM fixes = replace that whole layer for the course with an independent Balata drawing; never edit OSM in place or mix within a layer (licensing).
- Front/back = measured from the player's position (Grint-style).

## 10. Open questions for the reviewer (answered by Codex Astra 2026-12-17, see section 11)
1. Is `react-native-maps` with the Google provider still the best choice on Expo SDK 58 / new architecture (vs `expo-maps`, which uses Apple Maps on iOS)?
2. Keep Balata shapes in a separate `course_map_features` table, or extend `golf_hole_features` with a `source` column? Section 6 prefers separate, for licensing.
3. Is there a better drawing library for the HQ map tool on MapLibre (e.g. terra-draw or maplibre-gl-draw)?
4. Is the shot format in section 5 enough for a future ball-flight model?
5. Anything in sections 5–6 that would force re-mapping later?

## 11. Codex Astra review (2026-12-17): what changed
Accepted and applied: provisional `react-native-maps` + a compatibility build first (2a); separate Balata table + one shared reader; Terra Draw as the first drawing candidate; the full shot format; "capture once, reuse, refine" with revisions, multi-part shapes, shapes shared between holes, terrain stored separately; licensing kept `review_required`, with no mixing within a layer and independent drawing; whole-layer replacement instead of "Balata wins per hole + kind" (that would have hidden good OSM bunkers); real-world accuracy checks + location states + "From tee" label + location privacy; front/back measured from the player; boundary ≠ OB and water ≠ penalty area; rough as a visual fallback only; GolfCourseAPI terms to check; HQ Wrapped preview vs the 9-hole rule clarified; elevation/tree-height promises softened; optional one-hole 3D proof.
Not adopted: nothing rejected. The review's comments on an outside "10–25 prompts / $2–6" estimate weren't about this plan.

## 12. Who builds (owner 2026-12-17)
Claude (Fable, owner's larger allowance) is the main builder. Codex Astra reviews at milestones (end of each Step), takes hard geometry/physics questions, and checks changes before merge. Never both editing the same files at once. Spec, decisions and test results live in this file + project_specs.md so either can pick up.

## 13. Still open (owner decides)
1. One-hole 3D proof now, or later?
2. Pete Dye before January: ✅ rows only (~35 min), or the full pass (~1.5–2 hrs)?
3. Cam hand-off (section 7): owner to tell Cam before either branch merges.
4. GolfCourseAPI storage/reuse terms: Claude reads them in Step 1 and reports.
5. Licensing check on the merged data: who signs it off (owner reading OSMF guidance, or a lawyer) before Step 2 reaches players.

## 14. Card fit (owner decision 2026-12-17)
The drawn model of a hole (3D view, Balata style, Wrapped, shot replay) must play the scorecard's yardage. When the marked hole line (measured along its bends, back tee to green center) differs from the card, the MODEL is stretched or shrunk evenly along the hole line by `card yards / line yards` (a few percent; Pete Dye's worst is about 6%). Rules:
- The stored shapes and marks are never changed: they stay at their true photo positions. The stretch is a per-hole number worked out when the hole file is built.
- Live GPS distances always use the true positions, never the stretched model.
- A real position (a GPS shot, the player) is placed in the model by its distance along the hole line times the same factor, so it lands in the right spot relative to the fairway, bunkers and green.
- The hole's label always shows the card yardage.
- A hole whose line is more than about 10% off the card is flagged for a re-mark instead of being stretched.
