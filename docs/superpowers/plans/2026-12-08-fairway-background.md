**Side:** App

# Fairway Background Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A reusable, slow, pre-blurred, green-tinted fairway video background for Expo app pages, first used behind a centered card on the Friends page.

**Architecture:** ffmpeg turns the 380 MB source into a ~3 MB tall, blurred, seamless loop plus a poster JPG (both bundled assets). `FairwayBackground` plays the loop with `expo-video` behind its children, with a tint layer on top. It shows the poster when the native video module is missing or Reduce Motion is on, and pauses when the screen loses focus or the app goes to the background. Friends wraps its existing content in a fixed-size card on top.

**Tech Stack:** Expo SDK 58, expo-router, `expo-video`, React Native, node:test via `tsx --test`, ffmpeg 8.

**Spec:** `docs/superpowers/specs/2026-12-08-fairway-background-design.md`

## Global Constraints

- App only (`mobile/`). No website changes.
- Source `Video Scroll.MP4` (repo root) is never committed. Add it to `.gitignore`.
- App video: 9:16, 720×1280, ~0.6× speed, Gaussian blur, ~2 s end→start cross-fade, H.264, **no audio track**, **≤ 3 MB**.
- Poster = first frame of the app video, same size.
- Friends behavior (search, tabs, polling, requests, LiveRoundSheet) is unchanged. Only the layout moves into the card.
- Side gutters use the `gutter` token from `~/lib/theme.ts` (16 px). Never hard-code them.
- Fixed layout: the card is the same size in loading, empty and full states. No flash while the video loads (poster first).
- Never use git stash, checkout or reset. Another agent shares this tree. Stage only the files listed in each task.

## Review Focus

1. **Reduce Motion on** → poster only, no playback (Task 2 test `chooseFairwayMode`).
2. **Native module missing** (old build, Expo Go without expo-video) → poster, no crash (Task 2 test plus the guarded lazy require).
3. **Leaving Friends or backgrounding the app** → video pauses, and resumes on return (Task 2 manual check in Task 3's simulator page).
4. **Keyboard open on the Friends search** → the card doesn't jump or resize oddly, and the list stays usable (Task 4 manual check).
5. **Text readability over the brightest video frames** → tint default keeps text legible (Task 4 manual check across the full loop).

---

### Task 1: Make the app video + poster

**Files:**
- Create: `scripts/make-fairway-video.sh`
- Create: `mobile/assets/video/fairway-loop.mp4`, `mobile/assets/video/fairway-loop.jpg`
- Modify: `.gitignore` (add `/Video Scroll.MP4`)

- [ ] **Step 1:** Write `scripts/make-fairway-video.sh <input> <outDir>`. In one ffmpeg run: crop the center to 9:16, scale to 720:1280, `setpts=PTS/0.6`, `gblur=sigma=14`, cross-fade the last 2 s of the slowed clip over its first 2 s (split → trim head/tail → `xfade=fade` → concat the middle) so frame N leads straight into frame 0, `-an`, `libx264 -crf 30 -preset slow -pix_fmt yuv420p -movflags +faststart`. Raise CRF if the file is over 3 MB. Then grab frame 0 as `fairway-loop.jpg` (`-q:v 4`).
- [ ] **Step 2:** Run `bash scripts/make-fairway-video.sh "Video Scroll.MP4" mobile/assets/video`.
- [ ] **Step 3:** Verify with `ffprobe -v error -show_entries format=duration,size:stream=codec_type,width,height -of compact mobile/assets/video/fairway-loop.mp4`. Expected: one `video` stream only (no `audio`), 720×1280, duration ≈ 50–54 s, size ≤ 3145728.
- [ ] **Step 4:** Look at the poster and at frames near the end and near 0 s (read the extracted JPGs). The loop seam must look continuous and the blur soft but still clearly a fairway.
- [ ] **Step 5:** Add `/Video Scroll.MP4` to `.gitignore`. Commit: the script, both assets and `.gitignore`. Message `App: fairway loop video + poster for FairwayBackground`.

### Task 2: `FairwayBackground` component

**Files:**
- Modify: `mobile/package.json` (via `npx expo install expo-video`), `mobile/app.json` (only if the install adds the plugin)
- Create: `mobile/src/lib/fairwayBackground.ts`, `mobile/src/lib/fairwayBackground.test.ts`
- Create: `mobile/src/components/FairwayBackground.tsx`

**Interfaces:**
- Produces: `chooseFairwayMode(o: { videoAvailable: boolean; reduceMotion: boolean }): "video" | "poster"`. `clampTint(t: number | undefined): number` (undefined → `DEFAULT_FAIRWAY_TINT = 0.45`, clamped 0–1, NaN → default). Component `FairwayBackground({ tint?: number; children?: ReactNode; style?: StyleProp<ViewStyle> })`, which fills its parent (`flex: 1`) and renders children above the video and tint.

- [ ] **Step 1: Failing tests** in `fairwayBackground.test.ts`:
  - `chooseFairwayMode({videoAvailable:true, reduceMotion:false}) === "video"`
  - `chooseFairwayMode({videoAvailable:true, reduceMotion:true}) === "poster"`
  - `chooseFairwayMode({videoAvailable:false, reduceMotion:false}) === "poster"`
  - `clampTint(undefined) === 0.45`, `clampTint(2) === 1`, `clampTint(-1) === 0`, `clampTint(NaN) === 0.45`, `clampTint(0.2) === 0.2`
- [ ] **Step 2:** `cd mobile && npx tsx --test src/lib/fairwayBackground.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3:** Implement `mobile/src/lib/fairwayBackground.ts`.
- [ ] **Step 4:** Rerun. Expected: all PASS.
- [ ] **Step 5:** `npx expo install expo-video`.
- [ ] **Step 6:** Implement `FairwayBackground.tsx`:
  - `videoAvailable = requireOptionalNativeModule("ExpoVideo") != null` (pattern: `src/lib/liveActivity.ts`). Only then lazily `require("expo-video")` inside the video child, so a missing module never crashes.
  - Reduce Motion: same `AccessibilityInfo` pattern as `src/components/dev/ChristmasLanding.tsx:23-24`.
  - The poster `Image` (`require("../../assets/video/fairway-loop.jpg")`) is always rendered under the `VideoView` (`contentFit="cover"`, `nativeControls={false}`, `pointerEvents="none"`), so there is no flash before the first frame. Player: `loop = true`, `muted = true`.
  - Pause/play: `useFocusEffect` (play on focus, pause on blur) plus an `AppState` listener (pause when not `active`).
  - Tint: `absoluteFill` view, `backgroundColor: colors.maroon900`, `opacity: clampTint(tint)`.
- [ ] **Step 7:** `npm run typecheck && npm test`. Expected: no errors, all tests pass.
- [ ] **Step 8:** Commit `package.json`, the lockfile, `app.json` if changed, and the three new files. Message `App: FairwayBackground (expo-video, poster fallback, tint, pause off-screen)`.

### Task 3: Building blocks preview

**Files:**
- Create: `mobile/src/app/dev/fairway-background.tsx` (full-screen `FairwayBackground` with a sample centered card and tint buttons 0.25 / 0.45 / 0.65)
- Modify: `mobile/src/app/dev/blocks.tsx` (new `<Section title="Fairway Background">` with a row that opens `/dev/fairway-background`, following the existing simulator sections near line 81)

- [ ] **Step 1:** Build both. Typecheck passes.
- [ ] **Step 2:** Run the app (`npm run start`, iOS simulator or a dev build). Open Profile → Building blocks → Fairway Background. Check that the video moves, the loop seam is invisible, the tint buttons change darkness, navigating back and returning pauses and resumes, and with Reduce Motion on (simulator Accessibility setting) only the still image shows.
- [ ] **Step 3:** Commit both files. Message `App: Building blocks → Fairway Background preview`.

### Task 4: Friends page on the fairway

**Files:**
- Modify: `mobile/src/app/profile/friends.tsx` (render/styles only, lines ~106–187)

- [ ] **Step 1:** Wrap the page: `FairwayBackground` is the outer view, then the `SafeAreaView` (transparent background) with `PageHeader` on top, unchanged. Below it, one card `View`: `marginHorizontal: gutter`, `flex: 1` with a fixed `marginBottom` (so its size never depends on content), `borderRadius: radius.card`, `backgroundColor` = `colors.maroon900` at ~0.88 opacity, a 1 px `colors.tripBorder` border, `overflow: "hidden"`. The search bar, tabs and the existing `ScrollView` (with its RefreshControl) move inside the card unchanged. Inner padding replaces `top`/`content` gutters. `LiveRoundSheet` stays outside the card.
- [ ] **Step 2:** `npm run typecheck && npm test`. Expected: clean.
- [ ] **Step 3:** In the running app, open Friends. Check all three tabs, loading/empty/full states (the card stays the same size), the search keyboard open (Review Focus 4), pull-to-refresh on Playing, opening a live round sheet, and readability across a full ~54 s loop (Review Focus 5; adjust the default tint or card opacity if needed).
- [ ] **Step 4:** Commit `friends.tsx`. Message `App: Friends page on FairwayBackground with centered card`.
- [ ] **Step 5:** Note in memory and in the TestFlight batch list that `expo-video` needs the next native build.
