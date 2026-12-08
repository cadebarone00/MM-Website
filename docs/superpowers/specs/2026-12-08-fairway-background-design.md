**Side:** App

# Fairway Background (moving video behind pages) — design

## Why
Pages like Friends feel flat. The owner wants the "golf essence" behind them: a slow, blurred, green-tinted drone shot of a fairway drifting behind the content (inspired by the slow animated backdrop behind pop-ups in mobile games). It must be **one reusable piece** so it can go behind many pages later.

## Goals
- One reusable `FairwayBackground` component in the Expo app.
- First use: the Friends page, with the existing Friends content inside a centered card on top of the moving fairway.

## Non-goals
- No website version.
- No new Friends features. Search, Friends, Playing and Suggested work exactly as they do today.
- No per-page blur amounts (blur is baked into the file; see Approaches).

## Anti-goals (a failure even if it "works")
- The video pulls attention from the content, or the text on top is hard to read.
- The phone gets warm or the battery drains.
- The app size jumps noticeably.
- The page jumps or flashes while the video loads (fixed-layout rule).

## Approaches
- **A. Blur baked into the video file (CHOSEN by owner).** Pre-blur, crop and shrink once with ffmpeg; the app just plays a soft video. Tint is a see-through layer in code so each page can set its strength. Cheapest on battery, tiny file, the same on iOS and Android. Trade-off: one blur level everywhere.
- B. Live blur on the phone (expo-blur over a sharp video). Per-page blur, but heavier on battery, weaker on Android, and a bigger file.
- C. Still photo. Smallest, but no motion, which defeats the point.

## Decided
- **Source:** `Video Scroll.MP4` (repo root, 4K landscape, 32.6 s, no audio, 380 MB). The original is never committed. Add it to `.gitignore`.
- **App file:** `mobile/assets/video/fairway-loop.mp4`, made with ffmpeg:
  - center-cropped to tall phone shape (9:16), 720×1280
  - slowed to 0.25× speed with motion-interpolated in-between frames, 30 fps (about 128 s per loop; owner 2026-12-08: "smooth and slow")
  - blurred (Gaussian, enough that trees and fairway read as soft shapes)
  - the last ~2 s cross-fade into the first ~2 s so the loop has no visible jump
  - H.264, no audio track, target ≤ 3 MB
- **Poster image:** `mobile/assets/video/fairway-loop.jpg`, the first frame of the same file. It shows instantly while the video loads (no flash) and is what users with Reduce Motion turned on see.
- **Component:** `mobile/src/components/FairwayBackground.tsx`
  - fills the screen behind its children; uses `expo-video` (muted, looping, no controls, not interactive)
  - green tint layer on top; prop `tint` (0–1, sensible default)
  - pauses when the screen isn't focused or the app is in the background, and resumes after
- **Friends page** (`mobile/src/app/profile/friends.tsx`): `FairwayBackground` fills the screen and the header sits on top of it. All current Friends content moves into one centered rounded card, fixed in size with 16 px side gutters, that scrolls inside itself. Card colors follow the app's maroon/cream theme so text stays readable.
- **Simulator:** add a Fairway Background entry under Building blocks in `/dev` so it can be checked without real data.
- **Shipping:** `expo-video` is new native code, so the effect appears only in the **next TestFlight build** (batch with the other pending fixes). Old builds must not crash. If the native module isn't there, show the poster image instead.

## Left to the builder
- Exact blur strength, tint color and opacity, and card corner radius/opacity, tuned on the phone simulator for readability.
- The card's exact height (it must stay fixed across loading, empty and full states).
