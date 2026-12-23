**Side:** App

# Slide-ups: calm glass look (2026-12-23)

## Why
The 85% slide-ups are the same green as the page behind them (`colors.page` #123c2d), so an open sheet doesn't read
as a sheet. The owner wants it to look like a professional app: still dark on dark, but with a glassy, noticeable
change, so you can tell "that slid up, and I can slide it back down." No ivory sheets (too harsh against the green).

## Goals
- An open slide-up is clearly a separate layer over the page.
- Classy and calm: glass, no motion.
- Obvious that it slides back down.

## Non-goals / anti-goals
- Not ivory.
- No drifting gold light on everyday sheets (that stays Predict's).
- Don't change how sheets open, close or drag (`dragToClose`), or any sheet's content.

## Approaches
- **A. Calm glass sheet (picked).** Dark green Liquid Glass, a little lighter at the top fading into page green, thin
  ivory top line, soft upward shadow, slightly darker backdrop, slightly bolder grab line. Solid gradient fallback on
  phones without Liquid Glass. Trade-off: Predict keeps its own flashier look, so there are two styles.
- B. Predict's look everywhere (glass + glow + drifting light). Most noticeable, but busy, and Predict loses its feel.
- C. Solid lighter green + gold top line, no glass. Same on every phone, but not glassy, which the owner asked for.

## Design (approach A)
All in `mobile/src/components/SlideUp.tsx` (+ `SheetGrabber.tsx`); about 20 sheets use it, so they all change.
- **Surface:** Liquid Glass tinted dark green (`GlassBacking`, dark tone), with a top-to-bottom gradient laid over
  it: a touch lighter green at the top (around `raised` #174d39) fading into the page green by about a third of the way down.
- **Top edge:** rounder glass corners (`radius.glassSheet`) and a thin ivory hairline along the top (low opacity, like the
  existing `glassSheet` style), plus a soft shadow cast upward onto the dimmed page.
- **Backdrop:** a little darker than today's 55% (around 65%), so the sheet pops.
- **Grab line:** a bit wider and brighter (ivory at partial opacity instead of muted green).
- **No Liquid Glass (older iOS / Android):** the same gradient as a solid fill, same top line and shadow.
- **Left alone:** sheets that already ask for their own look (`glass`/`glow`/`light` Predict sheets, `surface` ivory
  bet sheet). `flushTop` sheets keep their top box; the top line still shows above it.
- **Maroon Masters mod:** the same build using the mod's colors (`useTripColors`), maroon instead of green.

## Rollout
1. Build the look behind a switch and turn it on for one sheet (Round Settings) so the owner sees it on the phone.
2. After the owner OKs it, make it the default for every slide-up.

## Left to the builder
Exact opacities, gradient stops, shadow size and grab-line size, tuned on the phone with the owner.
