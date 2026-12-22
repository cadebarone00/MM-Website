# Living Light Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Drifting gold/ivory/green light behind the top of Golf Trips, Tourneys and Leagues, with Create / Join gold edges that brighten where the light passes.

**Architecture:** Pure math in `mobile/src/lib/livingLight.ts` (light paths, sampled into interpolate tables, plus glint strength tables). `LivingLight.tsx` owns one looping `Animated.Value` (0→1 over `LOOP_SECONDS`, native driver), draws the lights, and shares the clock and its own window position through context. `ActionBox` reads the context (absent elsewhere = unchanged) and draws `LitEdges`: a dim base hairline and fixed glints whose opacity is interpolated from the same clock. The JS thread does no work per frame.

**Tech Stack:** React Native `Animated`, `react-native-svg`, `expo-linear-gradient`, `node:test` via `tsx --test`.

**Spec:** `docs/superpowers/specs/2026-12-21-living-light-design.md`

## Global Constraints
- No new packages and no native changes.
- Colors: gold `#c9a86e` at 0.55, ivory `#fbf8f1` at 0.35, green `#2f7a57` at 0.6. Edge gold `rgba(241,231,168,·)`, base edge `rgba(201,168,110,0.2)`, hairline about 1.2pt.
- Layout must not change and nothing may shift. The cards stay untouched.
- Reduce Motion means the lights are still (clock held at 0). Off-tab means paused.
- Spectral font and existing theme tokens; no dot separators in any text.

## Review Focus
- Reduce Motion turned on while the page is open → the loop stops and the lights stay put (the listener on `reduceMotionChanged` covers this).
- Rotating or different phone widths → the paths scale by `width / 320`. Test: positions stay inside `[-width, 2*width]`.
- Returning to the tab → the loop restarts from where it stopped and doesn't jump back to 0.
- Pull-to-refresh / scrolling → the lights are fixed to the screen and the glints are computed at the scroll-0 position (accepted; the light fades by about 420pt).
- ActionBox used outside a LivingLight page → it renders exactly as before (no context, no LitEdges).

---

### Task 1: Light math

**Files:** Create `mobile/src/lib/livingLight.ts`, Test `mobile/src/lib/livingLight.test.ts`

**Interfaces (Produces):**
- `LOOP_SECONDS = 84`, `SAMPLES = 169` (one every 0.5 s, inclusive ends)
- `type LightSpec = { key: "gold" | "ivory" | "green"; color: string; opacity: number; w: number; h: number; cx: number; cy: number; ax: number; ay: number; px: number; py: number; phase: number }`, `LIGHTS: LightSpec[]`. Values (320-wide design units, periods dividing 84): gold cx150 cy90 ax150 ay70 px14 py21 ph0 w260 h200; ivory cx190 cy120 ax150 ay80 px12 py28 ph2.1 w240 h180; green cx160 cy160 ax90 ay60 px21 py12 ph4 w220 h200.
- `lightCenter(light, seconds, width): { x: number; y: number }`. x = (cx + ax·sin(2πs/px + ph))·k, y = (cy + ay·sin(2πs/py + 1.7ph))·k, k = width/320.
- `sampleInput(): number[]` (0..1, SAMPLES points); `sampleCenters(light, width): { xs: number[]; ys: number[] }`
- `glintStrength(point: {x;y}, width): number[]` = per sample, max over gold (weight 1) and ivory (weight 0.85) of `weight · max(0, 1 − d/(170·k))²`, rounded to 3 decimals.

- [ ] Step 1: tests. `lightCenter` at s=0 for gold, width 320 → `{x:150, y:90}`. Value at s=84 equals s=0 for every light (loops cleanly). `sampleInput()` length 169, first 0, last 1. `glintStrength` is 1 where the point equals the gold center at sample 0 and 0 when the point is 1000pt away. Width 640 doubles the coordinates.
- [ ] Step 2: run `npx tsx --test src/lib/livingLight.test.ts` → FAIL (module missing).
- [ ] Step 3: implement.
- [ ] Step 4: run → PASS.

### Task 2: LivingLight backdrop + LitEdges + wire-up

**Files:** Create `mobile/src/components/LivingLight.tsx`; Modify `mobile/src/components/ActionBox.tsx`, `mobile/src/components/TabTopBar.tsx` (add `clear?: boolean` → transparent background), `mobile/src/app/(tabs)/golf-trips.tsx`, `tourneys.tsx`, `leagues.tsx`.

**Interfaces:**
- `LivingLight({ children }: { children: ReactNode })` = a View (flex 1, page green) holding an absolute light layer (pointerEvents none, top 0, height 420) and then the children. Context `LivingLightContext = { clock: Animated.Value; origin: { x: number; y: number } | null; width: number } | null`.
- Each light = an `Animated.View` translated by `clock.interpolate({ inputRange: sampleInput(), outputRange: xs/ys minus half size })`, containing an SVG ellipse filled with a radial gradient (color at full opacity in the middle → 0 at the edge, overall `opacity`). Below them a `LinearGradient` from transparent (230pt) to `colors.darkBackground` (420pt).
- Loop: `Animated.loop(Animated.timing(clock, { toValue: 1, duration: LOOP_SECONDS*1000, easing: Easing.linear, useNativeDriver: true }))`, started in `useFocusEffect` and stopped on blur (`clock.stopAnimation`; resuming continues from the current value by timing the rest first). Reduce Motion (the `AccessibilityInfo` pattern from FairwayBackground.tsx) → not started.
- `LitEdges({ width, height, radius })` inside ActionBox: measures `measureInWindow` minus `origin`; draws a base 1.2pt rounded-rect stroke at 0.2 gold, then 6 glints (4 corners, mid-top, mid-bottom). Each glint = an SVG with that rounded-rect stroked by a radial gradient centered on the glint point (r≈70, `rgba(241,231,168,1)`→0) plus a face fill with the same gradient at 0.10, wrapped in an `Animated.View` whose opacity = `clock.interpolate({ inputRange: sampleInput(), outputRange: glintStrength(windowPoint − origin, width) })`.
- Pages: wrap the page in `<LivingLight>`; `TabTopBar clear`; page and ScrollView stay transparent above the light.

- [ ] Step 1: build. Run `npm run typecheck` → no errors.
- [ ] Step 2: `npm test` → all pass.
- [ ] Step 3: check it in the Expo web/simulator: the three pages show drifting light and Create / Join edges brightening where it passes; the other tabs and the cards look unchanged.
- [ ] Step 4: update the project_specs.md entry to BUILT (uncommitted) and the memory.
