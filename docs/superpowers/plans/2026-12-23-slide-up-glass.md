# Slide-up Calm Glass Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the app's 85% slide-ups read as a separate glass layer over the page (calm, dark on dark), first on Round Settings, then everywhere after the owner OKs it on the phone.

**Architecture:** A pure `sheetLook(palette)` function decides the colors (gradient, top line, backdrop, grab line) so they can be tested. `SlideUp` gets a `calm` switch that draws glass + that gradient + top line + upward shadow; `SheetGrabber` takes a brighter line when calm. Task 3 flips `calm` on by default for every sheet that doesn't ask for its own look.

**Tech Stack:** Expo / React Native, `expo-linear-gradient`, `GlassBacking` (Liquid Glass, `~/components/Glass.tsx`), node `tsx --test`.

**Spec:** `docs/superpowers/specs/2026-12-23-slide-up-glass-design.md`

## Global Constraints

- Side: App only (`mobile/`).
- No ivory sheet surfaces; ivory only as a thin top line and the grab line.
- No motion added (no drifting light) on everyday sheets.
- Don't touch drag / open / close behavior (`dragToClose.ts`) or any sheet's content.
- Leave sheets with `glass`, `glow`, `light` or `surface` exactly as they are.
- Maroon Masters mod: same look from `useTripColors()` (maroon `page` #3a0b11 / `raised` #500001 instead of green #123c2d / #174d39).
- Commit only when the owner asks (project rule).

## Review Focus

- Phone without Liquid Glass (older iOS, Android): sheet must show the solid gradient, never a see-through/empty sheet. Test: `sheetLook` returns an opaque bottom stop; manual check in Task 2.
- `flushTop` sheets (round sheet, player card): their top box still covers the top, the top line still draws above it, the grabber still works. Manual check in Task 3 on LiveRoundSheet.
- Sheet inside a sheet (Round Settings opens inside the round sheet): the darker backdrop must not stack into near-black. Manual check in Task 2.
- Maroon Masters trip: maroon gradient, not green. Test: `sheetLook(maroonMastersColors)` top stop is the maroon `raised`.
- Reduce Motion: still fades, look unchanged. Manual check in Task 2.

---

### Task 1: `sheetLook` colors

**Files:**
- Create: `mobile/src/lib/sheetLook.ts`
- Test: `mobile/src/lib/sheetLook.test.ts`

**Interfaces:**
- Produces: `sheetLook(palette: { page: string; raised: string; cream: string }): SheetLook` where
  `type SheetLook = { gradient: [string, string]; gradientStops: [number, number]; topLine: string; backdrop: string; grabber: string; glassTint: string }`.
  `export const CALM_BACKDROP_OPACITY = 0.65`.

- [ ] **Step 1: Write the failing tests** (`sheetLook.test.ts`, import from `./sheetLook.ts` and `./theme.ts`)
  - `gradient runs from raised at the top into page`: `sheetLook(colors).gradient` equals `[colors.raised, colors.page]`; `gradientStops` equals `[0, 0.35]`.
  - `Maroon Masters uses its own colors`: `sheetLook(maroonMastersColors).gradient[0] === maroonMastersColors.raised`.
  - `top line and grab line are partial ivory`: `topLine === withAlpha(colors.cream, 0.28)`, `grabber === withAlpha(colors.cream, 0.55)`.
  - `backdrop is darker than today`: `backdrop === withAlpha("#000000", CALM_BACKDROP_OPACITY)` and `CALM_BACKDROP_OPACITY > 0.55`.
  - `glass tint is the page at partial strength`: `glassTint === withAlpha(colors.page, 0.6)`.
- [ ] **Step 2: Run** `cd mobile && npx tsx --test src/lib/sheetLook.test.ts` — expect FAIL (module not found).
- [ ] **Step 3: Implement `sheetLook`** in `sheetLook.ts` with the exact values above (import `withAlpha` from `./theme.ts`; theme.ts must stay importable under node, check it is).
- [ ] **Step 4: Run** the same command — expect `pass 5, fail 0`.

### Task 2: `calm` look on `SlideUp`, turned on for Round Settings

**Files:**
- Modify: `mobile/src/components/SlideUp.tsx`
- Modify: `mobile/src/components/SheetGrabber.tsx`
- Modify: `mobile/src/components/friends/RoundSettings.tsx:29`

**Interfaces:**
- Consumes: `sheetLook`, `CALM_BACKDROP_OPACITY` (Task 1).
- Produces: `SlideUp` prop `calm?: boolean` (default `false` in this task); `SheetGrabber` prop `color?: string` (line color; default unchanged `tripColors.wizardMuted`).

- [ ] **Step 1: `SheetGrabber`**: add `color?: string`; when given, the line uses it and is `width: 40, height: 5, borderRadius: 2.5` (was 36×4).
- [ ] **Step 2: `SlideUp`**: add `calm?: boolean`. `const calmOn = calm && !wantGlass && !glow && !light && !surface`. When `calmOn`:
  - sheet `backgroundColor`: `"transparent"` if `useGlass()`, else `look.gradient[1]`; corners `radius.glassSheet`; `borderTopWidth: StyleSheet.hairlineWidth`, `borderColor: look.topLine`.
  - inside the sheet, first child `<GlassBacking radius={radius.glassSheet} tint={look.glassTint} />`, then a `LinearGradient` (absolute fill, `pointerEvents="none"`) with `colors={look.gradient}` `locations={look.gradientStops}`; on glass phones the gradient's colors are each at `0.85` alpha so the glass shows through; without glass they're opaque.
  - upward shadow on the sheet's outer view: `shadowColor: "#000"`, `shadowOpacity: 0.45`, `shadowRadius: 24`, `shadowOffset: { width: 0, height: -6 }` (needs a non-clipping wrapper view around the clipping sheet; the sheet keeps `overflow: "hidden"`).
  - backdrop view `backgroundColor: look.backdrop`.
  - `<SheetGrabber drag={drag} color={look.grabber} />`.
  - `look = sheetLook(useTripColors())`.
- [ ] **Step 3: Round Settings**: `RoundSettings.tsx:29` `<SlideUp calm onClose=…>`.
- [ ] **Step 4: Verify**: `cd mobile && npx tsc --noEmit -p .` exits 0; `npm test` all pass; fetch `http://localhost:8083/src/components/friends/RoundSettings.bundle?platform=ios&dev=true&modulesOnly=true&runModule=false` and find `glassSheet`/`calm` code in it.
- [ ] **Step 5: Owner phone check**: open a live round → gear (Round Settings). Check the review-focus items: glass + lighter top + ivory top line + shadow; sheet-in-sheet backdrop not near-black; Reduce Motion fade. Tune Task 1 numbers with the owner. **Stop here until the owner OKs the look.**

### Task 3: Calm by default everywhere

**Files:**
- Modify: `mobile/src/components/SlideUp.tsx` (default `calm = true`)
- Modify: `mobile/src/components/friends/RoundSettings.tsx:29` (drop the now-redundant `calm`)
- Modify: `docs/superpowers/specs/2026-12-23-slide-up-glass-design.md` (note "default since <date>")

**Interfaces:**
- Consumes: `SlideUp` `calm` (Task 2). Sheets passing `glass`/`glow`/`light`/`surface` already skip it via `calmOn`.

- [ ] **Step 1:** default `calm = true`; update the `SlideUp` doc comment to describe the calm glass look as the standard.
- [ ] **Step 2: Verify**: `tsc` exit 0, `npm test` all pass.
- [ ] **Step 3: Owner phone check** on: the live round sheet (`flushTop`), a player card (`TripPlayerCard`), Followers, Invite, and a Predict sheet (must look unchanged), plus one Maroon Masters trip sheet (maroon).
