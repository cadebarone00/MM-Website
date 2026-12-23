# Glow field: the living light, redone with Skia

**Side:** App
**Date:** 2026-12-23
**Status:** owner picked the look (C) and the reach (1) on 2026-12-23; building
**Replaces the look of:** `docs/superpowers/specs/2026-12-21-living-light-design.md` (same places, same rules, new picture)

## Why

The owner (2026-12-23): the living light "seems a little bit too circular". You can see three ovals sliding back and forth. They want what modern apps have: a light with a pattern you can sense but no shapes you can point at, a "really natural continuous flow" with "a lot of depth and personality" that "feels alive".

In browser mockups (Today, A Lava, B Silk, C Glow field) the owner picked **C, Glow field**: the whole top is one soft wash of gold, ivory and green that slowly shifts.

## Goals

- No visible circles or ovals anywhere the living light shows.
- One continuous field of colour that flows, never a shape that travels.
- Same brand feel as before: green page, gold and ivory light, quiet luxury.
- On Golf Trips, Tourneys and Leagues the light stays up by the title and Create / Join. It must not reach far down into the cards (owner 2026-12-23).

## Not doing

- No new places get the light. Same spots as today.
- No change to layout, cards, text or colours of anything else.
- The trip cards still do not catch the light.

## Would be a failure

- It reads as blobs, circles or a lava lamp with hard shapes.
- It is loud or fast enough to pull the eye off the content.
- It reaches down over the trip cards.
- It makes scrolling stutter or drains the battery.

## Approaches

1. **Skia shader (picked).** Add `@shopify/react-native-skia` and paint the light per pixel on the graphics chip. The only way to get a true flowing field. Costs: two new native packages, so a new dev build and a new TestFlight build, a little app size, and some risk four days before the Dec 27 freeze. The owner chose this on 2026-12-23 knowing that.
2. **Keep the current tools.** More ovals on uneven paths that stretch and overlap. No new build, but it is still shapes moving, so it only gets part of the way. Not picked.
3. **A looping video of the light.** Looks right, but it can't use each trip's colours, can't light the Create / Join edges in step, and adds a big file. Not picked.

## The design

### The picture

Five slow colour points (gold, ivory, green, and two in the page green so the light has dark gaps) drift over the area. Each pixel takes a blend of the points, weighted by how near they are. Before blending, the pixel's position is bent by a slow wave pattern, which is what removes any round shape. A very fine grain sits on top so the colour never bands. The mockup shader in `.superpowers/brainstorm/1967-1798056741/content/lava-light.html` (mode 3) is the reference look. Use smooth sine waves for the bending, not lattice noise: lattice noise showed square seams on a real graphics chip in the mockup.

**How active (owner 2026-12-23, after the first build):** "a little bit more active" but "still calming". The points now swing about 1.7 times as often (one swing takes 35 to 105 seconds) and the bend turns 5 and 4 times per loop. Mockup: `.superpowers/brainstorm/2902-1798058920/content/glow-activity.html` (option 2 is what the app has).

### Where it shows

| Place | Today | After |
|---|---|---|
| Top of Golf Trips, Tourneys, Leagues (`LivingLight`) | three ovals, fades out 230 to 420 design points down | glow field, fades out higher: **170 to 300 design points** (owner picked "1. Just past Create / Join", 2026-12-23): gone a little below the two buttons, first card stays plain. The colour points' up-and-down travel is squeezed by the same share (300 / 420), as in `glow-reach.html` |
| Profile Created! (`CreatedView`, also `LivingLight`) | same ovals | glow field, keeps today's taller reach (no Create / Join there) |
| My Performance bottom edge (`EdgeGlow`, 56pt band) | two ovals sliding side to side | the same field in a band, brightest at the edge, gone before the tee times |
| Slide-ups top edge (`EdgeGlow edge="top"`, 110pt band) | two ovals | the same field in a band, shining down over the sheet's title |

`EdgeGlow` keeps its `gold` and `ivory` colour props, so Maroon Masters and Predict slide-ups keep their own colours.

### Create / Join edges

`LitEdges` stays. Today each glint brightens when a gold or ivory oval is near. After: it brightens when the gold or ivory colour point is near. The maths for where those two points are lives in `mobile/src/lib/livingLight.ts`, shared by the shader and the glints, so the edge lights up where the field is actually bright.

### Rules that carry over

- One loop for the whole app, read from the clock time, so the light is in the same spot on all three tabs and never restarts when you switch.
- Reduce Motion on: the field is still but glowing.
- The loop has no seam.

### New rules

- The shader stops drawing when its page is not on screen and when the app is in the background.
- Where Skia can't run (the web preview), show today's ovals so nothing breaks.

## Left to the builder

- Exact package versions: use `npx expo install` so they match Expo SDK 58. Skia needs Reanimated to drive the time value, and Reanimated needs its worklets package and Babel setup. Check the current Skia and Reanimated docs before wiring it.
- Whether to draw the shader at a lower resolution and scale up (the picture is soft, so it likely can).
- The loop length, as long as every wave period divides it.
- Tuning of strength and speed on a real phone, starting from the mockup's numbers.

## Done looks like

- Types and app tests pass, with tests for the new point paths, the seamless loop and the glint strength.
- A dev build runs it on an iPhone with smooth scrolling on Golf Trips, Tourneys and Leagues.
- The owner checks all four places on their phone and says it no longer looks circular.
