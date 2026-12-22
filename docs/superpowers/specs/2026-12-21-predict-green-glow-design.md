**Side:** App

# Predict green glow (owner 2026-12-21)

## Why

The owner shared a reference ("analytics" app, three phones, dark with a green glow rising from the bottom, the chart
color filling under the line and flowing down the screen, frosted glass tiles sitting in the glow). They want Predict to
feel like that: light, glassy, and high class, with the chart color flowing through the whole sheet instead of sitting on a
flat background.

## What changes

1. **Main Predict page, the bet boxes** (`ScoringCard` / `MarketCard` in `mobile/src/components/trips/TripPredict.tsx`):
   look like the reference's right phone's big box. Each box is dark glass with a soft Balata green glow rising from its
   bottom edge, fading out before the middle. Contents (names, odds, buttons) stay exactly as they are.
2. **Predict slide-ups** (`PredictBetSheet`, `PredictSlipsSheet`, `PredictLeaderboardSheet`): look like the reference's left
   two phones. The sheet background fades from dark at the top into Balata green at the bottom, so green flows all the way
   down. Boxes inside the sheets become frosted glass tiles sitting in that glow (light see-through fill, hairline light
   border). The moving gold/ivory light at the top of the sheets (built earlier today) stays.
3. **The chart in the bet slide-up**:
   - The chart line is gold. Under the line, a green fill fades downward and runs into the sheet's glow (line mode).
   - Candle mode: the same green glow sits under the candles and fades down into a new **volume bar row** along the
     bottom of the chart.
   - **Volume bars** (new): one thin bar under each candle. Height = coins bet in that candle's time slot (the candles'
     existing `v`), scaled to the tallest bar in view. Green when the candle closed up, red when it closed down. Slots with
     no bets have no bar. About the bottom 18% of the chart's height; the candles move up to make room.

## Unchanged

- The Team / Individual / Props switch and the Trip / Day / Round switch.
- All bets, odds, prices, buttons, flows, the % / × choice, the parlay bar, the ticker.
- Keypad sheet and player sheet (not in this pass).

## Colors

- Glow: Balata green (`colors.darkBackground` family, the same green as the Trips page light, `#2f7a57` at its brightest).
- Chart line: gold (`#c9a86e`). Up bars: green; down bars: the existing red (`#ff4d4d`).
- Maroon Masters (trip mod): the glow is maroon instead of green, same shapes (`useTripColors`).

## Approaches considered

1. **One shared glow piece + one frosted tile, used everywhere** — CHOSEN by the owner. Same glow on every box and sheet;
   one place to tune it.
2. Restyle each box and sheet on its own — quicker first look, but the glows drift apart and every tweak touches many files.
3. Use the moving Trips light as the glow — dozens of moving lights on the main page would cost battery and speed, and the
   reference is a still glow.

## How it's built

- New `mobile/src/components/PredictGlow.tsx`: `GlowBackdrop` (a still gradient: dark to green, from the bottom of a box or
  the whole height of a sheet; `expo-linear-gradient`, already installed) and `GlassTile` (frosted see-through tile).
- Still glow only; no new animation, no JS per frame.
- Chart fill and volume bars drawn in the bet sheet's existing SVG chart. Volume comes from data already loaded; no server,
  API or database change.

## Builder's calls (owner can correct)

- Volume bar height = coins bet (the standard on stock charts), not the size of the price move; the candle itself already
  shows the move.
- Exact glow strength and how far up it reaches: tuned on the phone after the first look.

## Done when

- The three slide-ups and the main page bet boxes have the glow; the chart has the gold line, green fill and volume bars.
- Types and app tests pass. Owner checks it on the phone.

## Owner changes after the first look (2026-12-21)

- Bet slide-up: solid ivory from the very top of the sheet down to the chart line; under the line the dark green (maroon
  on Maroon Masters) with the glow, carrying on to the bottom of the sheet behind everything under the chart.
- Chart runs edge to edge (no side margins); the line reaches both screen edges.
- Text on the ivory is dark green (maroon on Maroon Masters). The top light is gold + green (maroon + cream on Maroon Masters).
- Slips and Leaderboard keep the dark sheet with the green fade.
