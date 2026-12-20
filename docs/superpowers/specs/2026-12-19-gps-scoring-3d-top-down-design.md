# GPS scoring on the 3D hole, seen from straight above (design)

**Side:** App (Expo, `mobile/`) + the 3D hole page our website serves (`public/course-3d/`). No SQL. No new native library (react-native-webview is already in the app for Scout In 3D).

**Status:** BUILT, merged and pushed 2026-12-20 (main `2165ca56`). The owner has seen it on Pete Dye Challenge and approved the direction ("it looks very good now"). Refinement comes next.

**This replaces** the "flat drawn map" choice in `2026-12-18-gps-scoring-design.md` (section 3) and the "drag and release saves" interaction in its section 5.4. Everything else in that spec still stands: tees and pins, lies, penalties (its section 5.5 as rewritten 2026-12-19), the green, the rundown, what gets saved, server load.

## What the owner decided (2026-12-19)

- Shots are plotted on Cam's 3D hole "turned into a 2D thing": the same 3D scene with the camera locked straight down, like Upgame's overhead GPS rendering. Not flat colored shapes.
- Because every shot is saved as a real-world spot (latitude, longitude), the same dots drop straight into the 3D view later for tracers, shot shaping, graphs and "watch myself play a hole".
- The map is **full screen**. The header, questions, buttons and the rundown float over it as overlays.
- One finger scrolls the map, pinching zooms. **No magnifier.**
- A little **pin** (a triangle-like marker; simple gold art for now, the real design comes later) sits ready above the bottom buttons. You grab it and drag it to where the ball stopped. **Letting go does not save**: you can scroll, pinch and re-grab until it is exact.
- **Submit Shot** saves it (reads **Submit Drop** while placing a penalty drop). Then a fresh pin renders in for the next shot.
- A **Green** button jumps to a preset close-up of the green; **Whole Hole** goes back. After "Putting? Yes" the view goes to the green by itself.
- Course tiers: most courses get an enhanced top-down picture for GPS to look at, with no GPS scoring. The best tier is enhanced and drawn and 3D: GPS scoring on it, feeding the 3D replay. Cam is making the live 3D lighter for phones.

## Two halves and the wire between them

**The page** `/course-3d/score.html?course=<folder>&hole=<n>` (source: `components/dev/scenery/phone/score.ts` and `score.html`; pure math in `components/dev/scenery/topDown.ts`; a small additive `topDown` option in Cam's `components/dev/scenery/scene.ts`; built into `public/course-3d/score.html` and `score.js`). It draws the hole from above and everything that must move with the map: the pin, dropped dots joined by lines, the tee marker, the flag, the blue "me" dot, the pin's label. It knows nothing about golf scoring.

**The app** (`mobile/src/lib/scoreView.ts`, `mobile/src/components/gps/Hole3dView.tsx`, `GpsHoleScreen.tsx` and its 3D layout). It keeps the flow reducer (`lib/platform/golfGps/shots/flow.ts`), lie reading, distances, questions, buttons and saving, and shows the page in a web window.

### Page → app (`window.ReactNativeWebView.postMessage(JSON.stringify(m))`)
- `{ t: "state", state: "loading" | "ready" | "failed", hole: number }`
- `{ t: "pin", lng, lat, moving: boolean }` the point (tip) of the placing pin. `moving: true` while dragged (at most one per frame), `moving: false` once when the finger lifts, and only if the pin actually moved.
- `{ t: "dot", key, lng, lat, moving }` an already-dropped dot being dragged (only when `canMoveDots`).
- `{ t: "flag" }` the flag was tapped (starts and ends within 22 px of it, moved less than 8 px).

### App → page (`window.scoreSet(state)`, the whole state every time)
```ts
type LngLat = [number, number];
interface ScoreState {
  tee: LngLat | null;
  flag: LngLat | null;
  dots: { key: number; lng: number; lat: number; label: string }[];
  pin: {
    show: boolean;
    kind: "shot" | "drop" | "tee" | "flag";
    /** When this number changes (or on the page's first state) the pin goes to `at`, else to its home spot. Otherwise the page keeps the pin where the player left it. */
    reset: number;
    at: LngLat | null;
    label: string | null; // e.g. "88 yd"
  };
  view: "hole" | "green";
  viewReset: number;   // re-apply the preset when this changes
  canMoveDots: boolean;
  me: LngLat | null;
  inset: { top: number; bottom: number }; // px covered by the app's overlays
}
```
The page uses `[lng, lat]`; the app uses `{ lat, lng }`. The conversion lives in `scoreView.ts`.

### The view
- Orthographic camera straight down, turned so the tee is at the bottom and the green at the top.
- Pan is clamped so the hole can always reach the uncovered band; zoom runs from "whole hole fits" to about 12 meters across.
- The pin's home is the bottom middle, 28 px above the bottom overlay. While dragged, its tip sits 56 px above the finger.
- If a placed pin ends up hidden (under the buttons or off screen), a small gold "Pin" chip appears at the edge; tapping it brings the pin into view. The pin itself never moves on its own.

## App behavior
- 3D is used when the course has a 3D folder (`/course-3d/courses.json`) and the page reports ready. Otherwise (no folder, no signal, page failed, not ready in 20 seconds) that hole uses the flat `HoleMap` and keeps the dots. The choice is made once when a hole opens; the layout never switches mid-hole except to fall back.
- While "Penalty Area", "Out of Bounds" or "Putting?" is open, the pin stays on the spot being asked about. Cancel leaves it there, placed, so the player can adjust and submit again.
- If the phone restarts the 3D page (it does this when the app sits in a pocket), the pin comes back where the player left it.
- The simulator (Building blocks → Simulators → GPS Scoring simulator) has Course: Sample or Pete Dye Challenge, and Map: 3D or Flat.

## Known limits and what comes next
- The 3D page needs signal the first time a hole loads.
- Two copies of the course shapes: the page draws from the scenery files (`lib/dev/sceneryDye*.json`), the app reads the lie from what is drawn in HQ. Make them one source.
- The pin's label uses the phone's standard font, not Spectral. The pin art is a placeholder.
- `scripts/scenery/courseHoles.ts viewer` fails on Windows (esbuild path); `score.js` was built by running the same esbuild command by hand.
- With no signal a tee or flag cannot be saved yet, so that hole cannot be GPS scored until signal returns.
- Not built yet: trip rounds, pin setters in the app, Require GPS scoring (Plan 4 of the original spec).
- Next, per the owner: refine the elements of this screen; then connect the saved shots to the live 3D view to show hole data, shot shaping, and a replay of a hole.
