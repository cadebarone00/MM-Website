**Side:** Website (HQ Courses 3D tab + dev route); the app comes later and is separately scoped

# Course kit brief (for Codex Astra)

**Owner:** Cade. **Date:** 2026-12-17. **Status:** owner asked for this; build Phase 1, then stop for review.
**Read first:** `CLAUDE.md`, `docs/architecture/app-first.md`, `docs/superpowers/specs/2026-12-17-golf-gps-design.md` (sections 5, 12, 14), and your own `components/dev/pebble-style/`.

## What the owner wants

Your Pebble 18 style study (`/dev/hole-style`) is the look he wants. Now turn it from one hand-shaped hole into a **kit of parts** that draws **any mapped hole** with no hand work. Mapping decides where things go; the kit decides what they look like.

First course: **Mission Hills CC, Pete Dye Challenge** (Rancho Mirage, California, low desert). The owner's group plays there January 6–9, 2027.

Order the owner set:
1. **Phase 1: trees and vegetation** for Mission Hills, drawn on real mapped holes.
2. **Phase 2: bunkering.**
Stop after Phase 1 and show him before starting Phase 2.

## The data you draw from (already built; do not change it)

One object, `CourseView`, is the contract. Types:
- `lib/platform/golfGps/courseMap/courseView.ts` → `CourseView`, `HoleView`
- `lib/platform/golfGps/courseMap/features.ts` → `CourseMapFeature`, `MapFeatureKind`, `MapGeometry`

Fixture with real data: **`lib/dev/peteDyeCourseView.json`** (all 18 Pete Dye holes, snapshot of 2026-12-17). Live data comes from `GET /api/admin/course-library/<courseId>` → `{ course: CourseView }` (admin session).

What matters in it:
- `view.holes[n].features`: the shapes for that hole. Each has `kind`, `geometry` (GeoJSON-style, positions are `[lng, lat]`, WGS84, polygon rings closed), and `holes` (hole numbers; empty = whole course).
- Kinds: `tee`, `green`, `hole_line` (tee → bends → green center, in playing order), `fairway`, `bunker`, `water`, `penalty_area`, `trees` (an outline around a group of trees), `tree` (one point), `cart_path`, `course_boundary`, `out_of_bounds`.
- To draw the holes next door too (the owner wants neighbors clearly visible, not faded), take the union of every hole's features, de-duplicated by `id`.
- Shapes may overlap. Draw order, bottom to top: rough/ground, water, trees floor, fairway, tee, green (+ fringe), bunker. A green often sits on top of a fairway.
- Hole 1 is fully hand-mapped by the owner (tee boxes, green, fairway, 2 bunkers, pond, a tree area, 5 single trees). Hole 2 is hand-refined. Holes 3–18 are rough drafts (generic ovals and strips) that he is reshaping right now, so expect the data to change; never hard-code positions.
- **Tree type is not in the data yet.** Accept an optional `treeType` on `trees` and `tree` features (`"fan_palm" | "date_palm" | "pine" | "olive" | "eucalyptus" | "mesquite" | "shrub"`); when it is missing, use a sensible default mix for the course. Claude will add the field to the mapping tool once you confirm the list.

Real hills (optional in Phase 1; flat is acceptable if it costs you the phase): free elevation tiles `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png` (zoom ≤ 15, CORS open). Height in meters = `R * 256 + G + B / 256 − 32768`. `components/admin/hq/courses/Hole3dPreview.tsx` uses them through MapLibre if you want a reference. Do not invent terrain for real courses the way the Pebble study did; flat is honest, made-up hills are not.

## Phase 1: trees and vegetation

Build the tree and plant parts a Coachella Valley desert course needs, as original procedural meshes in the style of your cypress:
- **California fan palm** (tall thin trunk, skirt of dead fronds, round crown) and **date palm** (thicker trunk, wider arching crown). These carry the look of the place; spend the effort here.
- **Olive / mesquite / palo verde** style low, wide, airy desert trees.
- **Pine** (Aleppo/stone pine type) and **eucalyptus** (tall, sparse).
- **Shrubs / oleander hedge** and low **desert scrub** for waste areas.
- Each type: 3+ shape variations, random size and turn, so a row never looks cloned. Real shadows. Leaves you can see between, like the Tour reference images the owner likes.

Placement, from the data only:
- `tree` point → one tree at that spot.
- `trees` outline → fill it with trees at a believable spacing for the type (palms in loose rows or clumps, not a forest grid), the same result every time for the same outline (seeded).
- Dark ground under tree areas (shade / mulch / pine straw), as in the reference images.
- Use instancing so a hole with several hundred trees still runs smoothly in a desktop browser.

Also in Phase 1, the minimum ground so trees have something to stand on: fairway, tee, green with fringe, water, rough, drawn from the mapped shapes with your existing materials. Bunkers can be plain flat sand until Phase 2.

## Phase 2: bunkering (after the owner signs off Phase 1)

From each `bunker` outline: a sculpted sand floor below the surrounding ground, a raised grass lip/face, a clean sand edge, sand texture, soft shadowing inside. It must work for any outline, including long waste bunkers and small pot bunkers, and for a bunker that touches a green or a fairway.

## Where your code goes, and what not to touch

- New code: `components/courseKit/` (rendering) and `lib/courseKit/` (pure helpers: placement, seeded random, geometry). Reuse from `components/dev/pebble-style/` freely.
- Export one component: `<CourseScene view={CourseView} hole={number} />` (client component, loads Three.js lazily, disposes GPU resources on unmount, shows a plain message if WebGL is unavailable). Camera presets like your study: tee view, green, overhead, orbit.
- Demo route: `/dev/course-kit` rendering Pete Dye from the fixture, with a hole picker.
- **Do not edit** `components/admin/hq/courses/*`, `lib/platform/golfGps/courseMap/*`, `supabase/*`, or `components/dev/Hole3dProof*`. Claude owns those and the owner is using them live. When `<CourseScene>` is ready, Claude mounts it in the HQ 3D tab in place of the temporary `Hole3dPreview`.
- No commits unless the owner asks. Another agent and the owner are working in this tree; check `git status` before you start and leave their changes alone.

## Rules

- All meshes, textures and materials are original procedural work or properly licensed (record the license). No assets, shapes or screenshots taken from PGA Tour, USGA, Google, Apple or any other product; the Tour images are a style reference only.
- No satellite imagery in this view.
- Scale is real: 1 unit = 1 meter. Section 14 ("card fit") of the GPS design describes a small per-hole stretch along the hole line; leave a single `scaleAlongLine` hook for it, default 1, and do not implement it yet.
- Keep `/dev/hole-style` working.

## Done for Phase 1 when

- `/dev/course-kit` shows Pete Dye hole 1 and hole 2 from the fixture with palms and the other tree types standing where the mapping says, with shadows, and the neighboring holes visible.
- Changing the fixture's outlines changes the scene with no code change.
- You report: what you built, what you checked in a real browser (desktop and a phone-sized window), frame rate on a hole with a few hundred trees, anything you could not verify, and your proposed final `treeType` list.
