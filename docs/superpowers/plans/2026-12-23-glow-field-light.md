# Glow Field Light Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the living light's three sliding ovals with one flowing, shapeless field of gold, ivory and green drawn by a Skia shader, in every place the living light shows today.

**Architecture:** Pure maths (colour-point paths, glint strength, the shader source text) lives in a new `mobile/src/lib/glowField.ts` with node tests. One Skia component, `GlowField`, paints the shader and is loaded only when the Skia and Reanimated native pieces are in the running app. `LivingLight` and `EdgeGlow` render `GlowField` when it is available and today's ovals when it is not (web simulator, older dev builds).

**Tech Stack:** Expo SDK 58, React Native 0.88, `@shopify/react-native-skia` 2.14.0, `react-native-reanimated` 4.7.1, `react-native-worklets` 0.13.0 (the versions Expo 58 pins in `node_modules/expo/bundledNativeModules.json`), node test runner via `tsx`.

**Spec:** `docs/superpowers/specs/2026-12-23-glow-field-light-design.md`. Reference look: `.superpowers/brainstorm/1967-1798056741/content/lava-light.html` (mode 3) and `glow-reach.html` (option 1).

## Global Constraints

- All work is in `mobile/`. Run commands from `mobile/`.
- Install packages only with `npx expo install` so versions match Expo SDK 58.
- Do not `git stash`, checkout or reset: another agent may share this working tree. Do not commit unless the owner asks; the "commit" step in each task is skipped by default.
- No visible circles or ovals when Skia is on. No new places get the light.
- Tabs reach: fade from 170 to 300 design points (320-wide design). Profile Created! keeps 230 to 420.
- Bending uses smooth sine waves only, never lattice noise (lattice noise showed square seams on a real graphics chip).
- Reduce Motion on: the field is still but glowing. The loop has no seam. The light is in the same spot on every page (read from the clock time).
- The shader stops drawing when its page is not on screen and when the app is in the background.
- Comments and any owner-facing words: plain English, no "·" separators, never the word "crew".
- Before using any Skia or Reanimated API, check the installed package's types in `node_modules` (`Canvas`, `Fill`, `Shader`, `Skia.RuntimeEffect.Make`, `useSharedValue`, `useDerivedValue`, `useFrameCallback`). Do not trust memory for these.

## Review Focus

1. The running app has no Skia inside it (web simulator, a dev build made before this change): every living-light place must show today's ovals and nothing may crash on import. Pinned in Task 3 (availability guard) and checked in Task 5 (web run).
2. Reduce Motion on: one still frame, no frame callback running. Pinned in Task 2 (`glowPhase` test) and Task 3.
3. Band or page measured at width 0 on the first layout pass: draw nothing, no divide by zero in the shader. Pinned in Task 3.
4. The loop's end meets its start for every colour point and for the bend. Pinned in Task 2.
5. A slide-up or trip passes its own two colours (Maroon Masters, Predict): the band uses them, not the default gold and cream. Pinned in Task 2 (`hexToVec3`) and Task 4.

---

### Task 1: Add Skia and Reanimated

**Files:**
- Modify: `mobile/package.json`, `mobile/package-lock.json` (through the install command only)

**Interfaces:**
- Produces: importable `@shopify/react-native-skia`, `react-native-reanimated`, `react-native-worklets`.

- [ ] **Step 1:** Run `npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets`. Expected in `package.json`: skia `2.14.0`, reanimated `4.7.1` (or `~4.7.1`), worklets `0.13.0`.
- [ ] **Step 2:** Read the installed Reanimated's setup notes (`node_modules/react-native-reanimated/README.md` and its docs link) for Expo. There is no `babel.config.js` in `mobile/`; `babel-preset-expo` adds the worklets plugin by itself when the package is present. Only add a Babel file if the installed docs say Expo 58 needs one.
- [ ] **Step 3:** Run `npx expo-doctor`. Expected: no new failures about these three packages.
- [ ] **Step 4:** Run `npm run typecheck` and `npm test`. Expected: both pass exactly as before the install.
- [ ] **Step 5:** Run `npx expo export --platform ios --output-dir ../.superpowers/export-check` then delete that folder. Expected: the bundle builds with no error (proves the Babel worklets step works).

### Task 2: The maths and the shader text

**Files:**
- Create: `mobile/src/lib/glowField.ts`
- Test: `mobile/src/lib/glowField.test.ts`
- Modify: `mobile/src/lib/livingLight.ts` (`LOOP_SECONDS` 84 to 420), `mobile/src/lib/livingLight.test.ts` (the `loopPhase` numbers)

**Interfaces:**
- Consumes: `LOOP_SECONDS`, `SAMPLES`, `loopPhase` from `livingLight.ts`.
- Produces (all exported from `glowField.ts`):
  - `type GlowReach = { start: number; end: number }`, `GLOW_REACH_TABS = { start: 170, end: 300 }`, `GLOW_REACH_FULL = { start: 230, end: 420 }`
  - `type GlowPoint = { key: "gold" | "ivory" | "green" | "dark" | "page"; nx: number; ny: number; px: number; py: number }`
  - `GLOW_POINTS: GlowPoint[]`: five points in this order, point `i` has `nx = 3 + i`, `ny = 2 + i`, `px = i * 2.1`, `py = i * 1.3`
  - `glowPointCenter(point: GlowPoint, phase: number, width: number, reach: GlowReach): { x: number; y: number }` in screen points. `x = width * (0.5 + 0.5 * sin(2π * nx * phase + px))`, `y = width * (reach.end / 420) * (0.5 + 0.5 * sin(2π * ny * phase + py))`
  - `glowGlintStrength(point: { x: number; y: number }, width: number, reach: GlowReach): number[]`: one value per sample (`SAMPLES` long), same rule as `glintStrength` in `livingLight.ts` (reach 170 design points, squared falloff, gold weight 1, ivory weight 0.85, rounded to 3 places) but using the gold and ivory glow points
  - `glowPhase(nowMs: number, reduceMotion: boolean): number`: `0` when `reduceMotion`, else `loopPhase(nowMs)`
  - `hexToVec3(hex: string): [number, number, number]`: `"#c9a86e"` to 0 to 1 floats; accepts 3 or 6 digit hex with or without `#`; anything else returns the gold `[0.788, 0.659, 0.431]` rounded as computed from `#c9a86e`
  - `GLOW_SKSL: string`: the shader source, built from `GLOW_POINTS` so the shader and the glints share the numbers

**The shader (SkSL), decisions the builder cannot guess:**

Uniforms: `float2 uSize` (canvas size in points), `float uPhase` (0 to 1), `float2 uFade` (start, end, in design points; page mode only), `float uMode` (0 = page: fades out downward; 1 = band lit from its bottom edge; 2 = band lit from its top edge), `float uStrength`, `float3 uGold`, `float3 uIvory`, `float3 uGreen`, `float4 uDarkA`, `float4 uDarkB` (premultiplied colours of points 4 and 5).

Per pixel, with `T = 6.2832 * uPhase`:
1. `P = fragCoord / uSize.x` (x 0 to 1, y downward). In band modes, `d` = distance from the lit edge divided by `uSize.y` (0 at the edge, 1 at the far side) and `P = float2(fragCoord.x / uSize.x, d * 0.5)`.
2. Smooth pattern: `n(p) = 0.5 + 0.25 * (sin(p.x*3.1 + 1.3*sin(p.y*2.3 + 0.7)) + sin(p.y*2.7 + 1.7*sin(p.x*1.9 + 2.1)))`; `fbm` = 4 octaves, amplitude halves, each octave `p = mat2(0.8, -0.6, 0.6, 0.8) * p * 2.03 + 17`.
3. Bend: `w = P + 0.2 * 2 * (float2(fbm(P*1.3 + 1.1*float2(cos(3*T), sin(3*T))), fbm(P*1.3 + 9 + 1.3*float2(cos(2*T), -sin(2*T)))) - 0.5)`. Time enters only as whole turns of `T`, which is what makes the loop seamless.
4. Points: centre `c_i = float2(0.5 + 0.5*sin(nx_i*T + px_i), yScale * (0.5 + 0.5*sin(ny_i*T + py_i)))`, `yScale = uFade.y / 420` in page mode and `0.5` in band modes. Weight `1 / pow(dot(w - c_i, w - c_i) + 0.03, 1.6)`.
5. Colour: weighted mean of premultiplied colours (gold, ivory, green at alpha 1; `uDarkA`, `uDarkB` as given).
6. Fade: page mode `1 - smoothstep(uFade.x/320, uFade.y/320, P.y)`; band modes `(1 - d) * (1 - d)`.
7. Output premultiplied `mean * uStrength * fade`, plus grain `(hash(fragCoord) - 0.5) * 0.022 * alpha` on the colour only. If `uSize.x <= 0` return transparent.

Callers pass: page mode `uStrength = 0.62`, `uDarkA` = page green times 0.7 at alpha 1, `uDarkB` = page green at alpha 1. Band modes `uStrength = 0.7`, both darks `float4(0)` (see-through, so the band works over any box colour).

- [ ] **Step 1: Write the failing tests** in `glowField.test.ts`:

```ts
test("the loop is 7 minutes and every old path still divides it", () => {
  assert.equal(LOOP_SECONDS, 420);
  for (const l of LIGHTS) { assert.equal(420 % l.px, 0); assert.equal(420 % l.py, 0); }
  for (const g of EDGE_GLOWS) assert.equal(420 % g.period, 0);
});
test("every colour point ends the loop where it started", () => {
  for (const p of GLOW_POINTS) {
    const a = glowPointCenter(p, 0, 390, GLOW_REACH_TABS), b = glowPointCenter(p, 1, 390, GLOW_REACH_TABS);
    assert.ok(Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6, p.key);
  }
});
test("points stay on the screen and above the reach", () => {
  for (const p of GLOW_POINTS) for (let i = 0; i <= 200; i++) {
    const c = glowPointCenter(p, i / 200, 390, GLOW_REACH_TABS);
    assert.ok(c.x >= 0 && c.x <= 390);
    assert.ok(c.y >= 0 && c.y <= 390 * (300 / 420) + 1e-9);
  }
});
test("the tabs reach is shorter than the full reach", () => {
  assert.deepEqual(GLOW_REACH_TABS, { start: 170, end: 300 });
  assert.deepEqual(GLOW_REACH_FULL, { start: 230, end: 420 });
});
test("an edge glints fully under the gold point and not at all far away", () => {
  const gold = glowPointCenter(GLOW_POINTS[0], 0, 320, GLOW_REACH_TABS);
  const s = glowGlintStrength(gold, 320, GLOW_REACH_TABS);
  assert.equal(s.length, SAMPLES);
  assert.equal(s[0], 1);
  assert.ok(glowGlintStrength({ x: 2000, y: 2000 }, 320, GLOW_REACH_TABS).every((v) => v === 0));
  assert.ok(s.every((v) => v >= 0 && v <= 1));
});
test("Reduce Motion holds the light still", () => {
  assert.equal(glowPhase(123_456_789, true), 0);
  assert.equal(glowPhase(210_000, false), 0.5);
});
test("colours turn into shader numbers, and a bad colour falls back to gold", () => {
  assert.deepEqual(hexToVec3("#ffffff"), [1, 1, 1]);
  assert.deepEqual(hexToVec3("000"), [0, 0, 0]);
  assert.deepEqual(hexToVec3("not a colour"), hexToVec3("#c9a86e"));
});
test("the shader is built from the same point numbers and has no lattice noise", () => {
  for (const u of ["uSize", "uPhase", "uFade", "uMode", "uStrength", "uGold", "uIvory", "uGreen", "uDarkA", "uDarkB"]) assert.ok(GLOW_SKSL.includes(u), u);
  assert.ok(!GLOW_SKSL.includes("floor("));
  for (const p of GLOW_POINTS) assert.ok(GLOW_SKSL.includes(p.px.toFixed(4)) && GLOW_SKSL.includes(p.py.toFixed(4)), p.key);
});
```

Also change the `loopPhase` test in `livingLight.test.ts` to the 420 second loop: `loopPhase(210_000) === 0.5`, `loopPhase(420_000) === 0`, `loopPhase(420_000 * 1000 + 105_000) === 0.25`.

- [ ] **Step 2:** Run `npm test`. Expected: the new tests fail (module not found) and the changed `loopPhase` test fails.
- [ ] **Step 3:** Set `LOOP_SECONDS = 420` in `livingLight.ts` (update its comment: 7 minute loop) and write `glowField.ts` to the Interfaces above. Keep it free of React and React Native imports.
- [ ] **Step 4:** Run `npm test` and `npm run typecheck`. Expected: all pass.

### Task 3: The `GlowField` component and its guard

**Files:**
- Create: `mobile/src/components/GlowFieldCanvas.tsx` (imports Skia and Reanimated; never imported directly by screens)
- Create: `mobile/src/components/GlowField.tsx` (the guard; safe to import anywhere)

**Interfaces:**
- Consumes: `GLOW_SKSL`, `glowPhase`, `hexToVec3`, `GlowReach` from Task 2; `useReduceMotion`, `useScreenFocused` from `~/lib/motion.ts`; `LOOP_SECONDS`.
- Produces from `GlowField.tsx`:
  - `GLOW_FIELD_AVAILABLE: boolean`: `false` on web; on native `true` only when both the Skia and the Worklets native modules are in the running app. Find the real module names by searching the installed packages for `TurboModuleRegistry` (expected `RNSkiaModule` and the worklets module) and check with `TurboModuleRegistry.get(name) != null`.
  - `GlowField(props: { mode: "page" | "bottom" | "top"; reach?: GlowReach; gold: string; ivory: string; green: string; page: string })`: fills its parent (`StyleSheet.absoluteFill`, `pointerEvents="none"`). Returns `null` when `!GLOW_FIELD_AVAILABLE`. Loads `GlowFieldCanvas` with `require` inside the available branch so a build without Skia never evaluates it.

**Behaviour of `GlowFieldCanvas`:**
- Compile the shader once at module level with `Skia.RuntimeEffect.Make(GLOW_SKSL)`; if it returns null, render nothing.
- Measure its own size with `onLayout`; render the canvas only when width > 0.
- Time: a shared value `phase`. A frame callback sets `phase.value = (Date.now() % (LOOP_SECONDS * 1000)) / (LOOP_SECONDS * 1000)`. The callback is active only while the screen is focused, the app state is `active`, and Reduce Motion is off. With Reduce Motion on, `phase.value = 0` and no callback runs. Uniforms are a derived value so the canvas redraws on the UI thread with no React re-render.
- Uniform values per mode are the ones listed at the end of Task 2's shader section.

- [ ] **Step 1:** Write both files to the Interfaces above.
- [ ] **Step 2:** Run `npm run typecheck`. Expected: pass.
- [ ] **Step 3:** Run `npx expo export --platform web --output-dir ../.superpowers/export-check`, then delete the folder. Expected: the web bundle builds (proves the guard keeps Skia out of the web path, or at least that importing it does not break the bundle).

### Task 4: Use it in `LivingLight`, `LitEdges` and `EdgeGlow`

**Files:**
- Modify: `mobile/src/components/LivingLight.tsx`
- Modify: `mobile/src/app/(tabs)/golf-trips.tsx`, `mobile/src/app/(tabs)/tourneys.tsx`, `mobile/src/app/(tabs)/leagues.tsx` (pass the tabs reach)

**Interfaces:**
- Consumes: `GlowField`, `GLOW_FIELD_AVAILABLE` (Task 3); `GLOW_REACH_TABS`, `GLOW_REACH_FULL`, `glowGlintStrength`, `GlowReach` (Task 2).
- Produces: `LivingLight` gains `reach?: GlowReach` (default `GLOW_REACH_FULL`, so `CreatedView` is unchanged). `EdgeGlow` and `LitEdges` keep their props.

**Changes:**
- `LivingLight`: the layer's height and its bottom fade use `reach` (replacing the fixed `FADE_START` / `FADE_END`). When `GLOW_FIELD_AVAILABLE`, the layer holds one `<GlowField mode="page" reach={reach} gold={colors.gold} ivory={colors.cream} green="#2f7a57" page={colors.darkBackground} />` and no ovals and no `LinearGradient` (the shader fades itself). Otherwise today's ovals and gradient.
- The context gains `glint: (point: { x: number; y: number }) => number[]`: `glowGlintStrength(point, width, reach)` when the field is on, today's `glintStrength(point, width)` when it is off. `LitEdges` calls `light.glint(...)`.
- The three tab pages pass `reach={GLOW_REACH_TABS}`.
- `EdgeGlow`: when `GLOW_FIELD_AVAILABLE`, the band holds `<GlowField mode={top ? "top" : "bottom"} gold={gold} ivory={ivory} green={gold} page={colors.darkBackground} />` (green is set to the gold colour so a band only ever shows the caller's two colours). Otherwise today's two `EdgeLight` ovals.
- `useLoopClock` stays for the glints and the fallback ovals.

- [ ] **Step 1:** Make the changes above.
- [ ] **Step 2:** Run `npm run typecheck` and `npm test`. Expected: pass.
- [ ] **Step 3:** Search for every use of `LivingLight`, `EdgeGlow` and `LitEdges` (`golf-trips`, `tourneys`, `leagues`, `CreatedView`, `ActionBox`, `SlideUp`, `TripMyPerformance`) and confirm each still type-checks and none passes a removed prop.

### Task 5: Prove it runs, and hand over

**Files:**
- Modify: `project_specs.md` (status line of the "Glow field" entry), `docs/launch-checklist-2026-12.md` only if it lists native packages or build steps

- [ ] **Step 1:** Run `npm run typecheck`, `npm test`, and `npx expo export --platform ios --output-dir ../.superpowers/export-check` (delete the folder after). Expected: all succeed.
- [ ] **Step 2:** Start the web app (`npx expo start --web` on a free port) and open Golf Trips, Tourneys, Leagues and a trip's My Performance. Expected: today's ovals show (the fallback), the tabs' light now ends just under Create / Join, no red error screen, no console errors.
- [ ] **Step 3:** Tell the owner the exact steps for a new development build (`eas build --profile development --platform ios`), since Skia cannot be checked on a phone without one, and that TestFlight needs a new production build too.
- [ ] **Step 4:** Update the `project_specs.md` entry's status to say what was built and what is not yet phone-checked.
