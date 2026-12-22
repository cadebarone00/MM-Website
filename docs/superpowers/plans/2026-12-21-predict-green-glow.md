# Predict Green Glow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give Predict the reference "analytics" look: green glow from the bottom of each bet box, slide-ups that fade into green with frosted tiles, a gold chart line with green fill, and green/red volume bars under the candles.

**Architecture:** One pure helper file (colors + volume bar math, unit tested) and one component file (`GlowBackdrop`, `GlassTile`, `PredictCard`) reused by the Predict page, `SlideUp`, and the three Predict sheets. Still gradients only (`expo-linear-gradient`, `react-native-svg`, both installed). No server, API or database change.

**Tech Stack:** Expo / React Native, TypeScript, `node:test` via `tsx --test` (`npm test` in `mobile/`).

**Spec:** `docs/superpowers/specs/2026-12-21-predict-green-glow-design.md`

## Global Constraints

- **Side:** App only (`mobile/`).
- Glow green `#2f7a57` on the default (Balata) palette; Maroon Masters (`useTripColors() !== defaultColors`) glows maroon `#7a1f2b`.
- Chart line gold `#c9a86e` (single-line charts only; match charts keep team colors).
- Volume bars: up `#7fd39a` (existing `UP`), down `#ff9a9a` (existing `DOWN`), no bet = no bar. Height = coins bet ÷ tallest bar in view.
- No new animation; no per-frame JS. Fonts: Spectral only (`fonts.*`, never `caps*`).
- Unchanged: Team / Individual / Props switch, Trip / Day / Round switch, bets, odds, buttons, % / ×, parlay bar, ticker, keypad sheet, player sheet.
- Do not commit; the owner commits.

## Review Focus

- A candle range where nobody bet (all `v` = 0): no bars at all, no divide-by-zero, candles keep their height.
- A flat candle (open = close) with coins bet: bar uses the flat grey (`FLAT`), not green or red.
- Maroon Masters trip: every glow is maroon, never green.
- Text on the glow (box contents, sheet rows) stays readable: glow strength capped so cream text keeps contrast.
- Android / pre-iOS-26 (no Liquid Glass): sheet still shows the green fade (it is drawn by us, not by the glass).

---

### Task 1: Glow colors + volume bar math

**Files:**
- Create: `mobile/src/lib/predictGlow.ts`
- Test: `mobile/src/lib/predictGlow.test.ts`

**Interfaces:**
- Produces: `glowColor(mod: boolean): string`, `GOLD_LINE = "#c9a86e"`, `volumeBar(bar: { o: number; c: number; v: number }, topV: number): { share: number; color: string } | null`, and color consts `VOL_UP`, `VOL_DOWN`, `VOL_FLAT`.

- [ ] **Step 1: Write the failing tests** (`node:test` + `assert/strict`, same style as `livingLight.test.ts`)
  - `glowColor(false) === "#2f7a57"`, `glowColor(true) === "#7a1f2b"`.
  - `volumeBar({ o: .4, c: .5, v: 10 }, 20)` → `{ share: 0.5, color: VOL_UP }`.
  - `volumeBar({ o: .5, c: .4, v: 20 }, 20)` → `{ share: 1, color: VOL_DOWN }`.
  - `volumeBar({ o: .5, c: .5, v: 5 }, 10)` → color `VOL_FLAT` (flat = `|c - o| < 0.0005`).
  - `volumeBar({ o: .4, c: .5, v: 0 }, 20)` → `null`; `volumeBar({ o: .4, c: .5, v: 3 }, 0)` → `null` (no divide by zero).
- [ ] **Step 2: Run** `cd mobile && npx tsx --test src/lib/predictGlow.test.ts` — expect FAIL (module missing).
- [ ] **Step 3: Implement** in `predictGlow.ts`. `VOL_UP = "#7fd39a"`, `VOL_DOWN = "#ff9a9a"`, `VOL_FLAT = "rgba(255,255,255,0.4)"`; share clamped to 0..1.
- [ ] **Step 4: Run** the same command — expect PASS.

### Task 2: Glow pieces + Predict bet boxes

**Files:**
- Create: `mobile/src/components/PredictGlow.tsx`
- Modify: `mobile/src/components/trips/TripPredict.tsx` (MarketCard's `<GoldBox style={styles.card}>` at ~line 1102; `card` style ~line 1219)

**Interfaces:**
- Consumes: `glowColor` from Task 1; `useTripColors`, `defaultColors` (`~/lib/theme.ts`).
- Produces:
  - `GlowBackdrop({ mode, strength? }: { mode: "box" | "sheet"; strength?: number })` — absolute-fill, `pointerEvents="none"`. `"box"`: transparent top 45% → glow color at the bottom (opacity `strength`, default 0.55). `"sheet"`: transparent at top → glow color by the bottom (default 0.7), starting about a third down.
  - `GlassTile({ style, children })` — `View` with `backgroundColor: rgba(255,255,255,0.07)`, hairline border `rgba(255,255,255,0.16)`, radius 16, `overflow: "hidden"`.
  - `PredictCard({ style, children, accessibilityLabel })` — dark glass box (`rgba(0,0,0,0.28)` fill, hairline `rgba(255,255,255,0.14)` border, radius 18, `overflow: "hidden"`) with `<GlowBackdrop mode="box" />` first, then children. Same outer/inner style handling as `GoldBox` (margins on the box, padding/gap inside).

- [ ] **Step 1:** Build `PredictGlow.tsx` with the three exports above (`LinearGradient` from `expo-linear-gradient`).
- [ ] **Step 2:** In `MarketCard`, swap `GoldBox` for `PredictCard` (keep `style={styles.card}` and the label). Leave other `GoldBox` users in the app alone.
- [ ] **Step 3: Verify** `cd mobile && npx tsc --noEmit -p .` — no output.

### Task 3: Slide-ups fade into green, frosted tiles

**Files:**
- Modify: `mobile/src/components/SlideUp.tsx` (add `glow?: boolean`)
- Modify: `mobile/src/components/trips/PredictBetSheet.tsx`, `PredictSlipsSheet.tsx`, `PredictLeaderboardSheet.tsx`

**Interfaces:**
- Consumes: `GlowBackdrop`, `GlassTile` from Task 2.
- Produces: `SlideUp` prop `glow?: boolean` — when true, renders `<GlowBackdrop mode="sheet" />` right after the glass backing and before the top light (`light`), so the top light still sits over it.

- [ ] **Step 1:** Add `glow` to `SlideUp`; the three Predict sheets pass `glass light glow`.
- [ ] **Step 2:** Wrap in `GlassTile`: the bet sheet's option list (`styles.list` block), each slip card in `PredictSlipsSheet`, and the leaderboard's list block. Drop their own hairline top borders where the tile now gives the edge.
- [ ] **Step 3: Verify** `npx tsc --noEmit -p .` — no output.

### Task 4: Chart: gold line, green fill, colored volume bars

**Files:**
- Modify: `mobile/src/components/trips/PredictBetSheet.tsx` (chart block ~lines 225–315)

**Interfaces:**
- Consumes: `GOLD_LINE`, `glowColor`, `volumeBar` from Task 1.

- [ ] **Step 1: Line mode.** Single-line charts (`!matchWin`) draw in `GOLD_LINE` (line and end dot). Behind the segments, one `react-native-svg` `<Path>` closing the line down to the chart bottom (`H`), filled with a vertical `LinearGradient` from `glowColor(mod)` at 0.55 opacity to 0 at the bottom. Match charts keep team colors and get no fill.
- [ ] **Step 2: Candle mode.** Behind the candles, a `LinearGradient` band from mid-chart down to the bottom of the volume row: transparent → `glowColor(mod)` at 0.35, so the glow runs into the bars.
- [ ] **Step 3: Volume row.** `VOL` 24 → 30. Replace the grey `white(0.22)` bars (candle mode and line mode) with `volumeBar(bar, topV)`: skip when `null`, else height `share * (VOL - 4)` and the returned color. Line mode uses the summed `v` and `topVol` it already computes, colored by the first series' candle at that index.
- [ ] **Step 4: Verify** `cd mobile && npx tsc --noEmit -p . && npm test` — no type errors; all tests pass (including Task 1's).
- [ ] **Step 5:** Update `project_specs.md` "Predict green glow" entry to `BUILT 2026-12-21 (uncommitted)`.
