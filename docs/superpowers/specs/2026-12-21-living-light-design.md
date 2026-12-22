# Living light on the Trips, Tourneys and Leagues pages (design, approved 2026-12-21)

**Side:** App

## Why
The owner feels the app "looks a little flat" and "so classic". The goal is the Kalshi feel of a screen that is alive, combined with the Rolex mix of dark green, gold and ivory. We are trying it first at the top of the three event list pages, where the player picks which trip, tourney or league to open.

## What (approved from the browser mockup "glow-a-plus-edges")
- **Living light:** three soft, blurred lights drift slowly behind the top of the page, under the top bar and the Create / Join row, on slow looping paths (one loop takes about 14 to 23 seconds). The gold one is about 55% strength, the ivory one about 35% and the lighter green one about 60%. They fade into the normal page green (`colors.darkBackground`) by about 230 to 420pt down.
- **Create / Join edges:** a thin gold hairline (about 1.2pt). It is dim gold at all times (about 20%) and brightens where the gold or ivory light is passing, plus a faint gold sheen on the box face beneath the light.
- Pages: Golf Trips, Tourneys, Leagues (`mobile/src/app/(tabs)/golf-trips.tsx`, `tourneys.tsx`, `leagues.tsx`).

## Not changing
- The top bar, the trip, tourney and league cards, the layout, the colors and the text. The cards do NOT catch the light (the owner said "the buttons").
- Nothing moves position, so the layout stays fixed. Only light changes.
- Maroon Masters keeps its own mod look. These pages use the Balata green.

## Calls (owner OK'd 2026-12-21)
- When iOS Reduce Motion is on, the lights stay still in their starting spots and still glow.
- ~~The animation pauses while the tab is not focused.~~ Changed by the owner 2026-12-21: the light keeps running on all three tabs (native side only) and every page starts at the clock-time spot in the loop, so switching tabs is seamless.
- No new packages and no new native build: React Native `Animated` (native driver) + `react-native-svg` + `expo-linear-gradient`, all already installed.

## Approaches considered
1. **Existing tools (picked):** one looping `Animated.Value` drives everything on the native driver. The light paths are sampled into `interpolate` tables for translate. For the edges, a few fixed "glint" overlays sit around each button's border (SVG radial-gradient strokes), and their opacity follows how close the light is, from the same sampled table. The JS thread does no work per frame.
2. **Skia shader:** the most accurate edge lighting, but it needs a new native package and a new TestFlight build, and it would look the same. Rejected.
3. **JS-driven SVG gradient centers:** simple, but it re-renders every frame on the JS thread, which is bad for CPU and battery. Rejected.

## Left to the builder
- The exact number and placement of the glint overlays, as long as the brightening reads as following the light.
- The blur method for the lights in React Native (an SVG radial gradient with transparent edges is enough).

## Done =
Types are clean, the app tests pass, and the three pages show the drifting light and the reacting edges in the Expo simulator. Then the owner checks it on the phone.
