---
name: Balata
description: The private clubhouse for your golf trip. Deep green, ivory and gold, set in Spectral.
colors:
  clubhouse-green: "#123c2d"
  lifted-green-top: "#205440"
  lifted-green-base: "#174330"
  board-green-top: "#194b38"
  board-green-base: "#0d3023"
  raised-green: "#174d39"
  fairway-control: "#33745a"
  evergreen-ink: "#102a20"
  moss-muted: "#596a60"
  ivory: "#fbf8f1"
  linen: "#f4efe6"
  card-white: "#ffffff"
  linen-line: "#e6ddd0"
  brass-gold: "#c9a86e"
  brass-bright: "#e3c27f"
  error-red: "#a3261c"
  error-on-green: "#f2a9a0"
  live-red: "#d32f2f"
  live-text: "#ff5a5a"
  score-under: "#ef4444"
  mod-maroon: "#3a0b11"
typography:
  display:
    fontFamily: "Spectral, Georgia, serif"
    fontSize: "34px"
    fontWeight: 700
    lineHeight: "40px"
  headline:
    fontFamily: "Spectral, Georgia, serif"
    fontSize: "22px"
    fontWeight: 700
  title:
    fontFamily: "Spectral, Georgia, serif"
    fontSize: "17px"
    fontWeight: 600
  body:
    fontFamily: "Spectral, Georgia, serif"
    fontSize: "16px"
    fontWeight: 400
  label:
    fontFamily: "Spectral, Georgia, serif"
    fontSize: "14px"
    fontWeight: 600
  score:
    fontFamily: "Spectral, Georgia, serif"
    fontSize: "38px"
    fontWeight: 700
    fontFeature: "tnum"
  caps-label:
    fontFamily: "Spectral, Georgia, serif"
    fontSize: "10px"
    fontWeight: 600
    letterSpacing: "1px"
rounded:
  close: "10px"
  control: "12px"
  card: "16px"
  match-glass: "22px"
  sheet: "24px"
  glass-sheet: "34px"
  pill: "999px"
spacing:
  xs: "8px"
  sm: "12px"
  gutter: "16px"
  lg: "24px"
components:
  button-glass:
    backgroundColor: "rgba(251,248,241,0.12)"
    textColor: "{colors.ivory}"
    typography: "{typography.title}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "52px"
  button-glass-light:
    backgroundColor: "rgba(18,60,45,0.06)"
    textColor: "{colors.clubhouse-green}"
    typography: "{typography.title}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "52px"
  button-danger:
    backgroundColor: "{colors.error-red}"
    textColor: "{colors.card-white}"
    typography: "{typography.title}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "52px"
  card-light:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.card}"
    padding: "16px"
  lifted-box:
    backgroundColor: "{colors.lifted-green-base}"
    rounded: "{rounded.card}"
    padding: "16px"
  select-field:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.evergreen-ink}"
    typography: "{typography.title}"
    rounded: "{rounded.control}"
    padding: "8px 14px"
    height: "56px"
  select-field-dark:
    backgroundColor: "rgba(251,248,241,0.08)"
    textColor: "{colors.ivory}"
    typography: "{typography.title}"
    rounded: "{rounded.control}"
    padding: "8px 14px"
    height: "56px"
  search-field:
    backgroundColor: "rgba(244,239,230,0.1)"
    textColor: "{colors.linen}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "12px"
    height: "40px"
  slide-up-sheet:
    backgroundColor: "{colors.clubhouse-green}"
    rounded: "{rounded.sheet}"
  toast:
    backgroundColor: "{colors.raised-green}"
    textColor: "{colors.ivory}"
    typography: "{typography.label}"
    rounded: "14px"
    height: "44px"
  rank-chip:
    backgroundColor: "{colors.ivory}"
    textColor: "{colors.clubhouse-green}"
    rounded: "8px"
    size: "30px"
---

# Design System: Balata

This file records the design system **as it exists in the code today** (2026-12-22). The phone app (`mobile/`) is the source of truth; its tokens live in `mobile/src/lib/theme.ts`. The website is covered under Layout and Components. Places where the code disagrees with itself are listed separately in `docs/design-inconsistencies.md`.

## Overview

**Creative North Star: "The Private Clubhouse"**

Balata should feel like walking into a members' club at dusk: deep green walls, ivory linen, brass and gold catching the light. The luxury is quiet. Nothing shouts, and nothing is cheap. Depth comes from boxes that sit just off the page with a fine gold edge, like brass inlay on a dark wood bar. A few chosen spots get real Apple Liquid Glass or a slow drifting light. Everything is set in one serif, Spectral, which reads like an engraved member's card rather than an app.

When play is live, the clubhouse becomes the tournament room. LIVE turns red, the leading team's corner glows in its colour, scores tick in big tabular numbers. That energy stays inside the room's palette: the gold and green never change, the glow is soft, and red is kept for "live right now" and "under par".

Balata rejects three looks outright. It is not a **generic sports app** (bright blues, neon greens, busy stat walls like 18Birdies or Golfshot). It is not **flat and plain** (the look before the quiet luxury pass). It is not a **casino or betting app**, even though Predict shows odds: no flashy money colours, no loud odds boards. Seasonal looks (Christmas only) are allowed but must feel expensive and tasteful, never novelty.

**Key Characteristics:**
- Deep clubhouse green page, ivory text, brass gold accents.
- One font, Spectral, for everything, tiny all-caps labels included.
- Lifted gold-edged boxes as the standard surface; Liquid Glass and glow only in a few hero spots.
- Long, fully rounded 52pt pill buttons.
- Everything 16pt from the phone's edge; tap targets at least 44pt.
- Native iOS behaviour: native tab bar, SF Symbols, context menus, share sheet, haptics.

## Colors

A three-part palette: deep greens, warm ivories and brass golds, with red held back for live play and errors.

### Primary
- **Clubhouse Green** (#123c2d): the page. Every dark screen, sheet and tab top bar sits on it. (Token name in code: `darkBackground` / `page`.)
- **Lifted Green** (#205440 top, #174330 base): the face of a lifted box, lighter at the top and darker at the base so it looks lit from above.
- **Board Green** (#194b38 top, #0d3023 base): leaderboards, scoring sheet headers and hole cards.
- **Raised Green** (#174d39): selected tab tint, toasts, the accent on light screens. (`raised`.)
- **Fairway Control** (#33745a): the − / + score buttons, putts / fairway / green buttons, scorecard hole cells. (`control`.)
- **Evergreen Ink** (#102a20): text on ivory and white, and the website's footer and HQ sidebar.

### Secondary
- **Brass Gold** (#c9a86e): the main accent. Gold box edges (at 70% as `rgba(220,196,149,0.7)`), selected states, filled hole chips, toggles that are on.
- **Slip Paper** (#f6f1e4) with **Slip Ink** (#2a1d17): Predict's betting slips only (`paper` in theme.ts). Predict's boxes are not paper: they are the match boxes' glass with a moving corner glow (`GlassGlowBox`: top right corner, bright trip colour or Bright Brass alternating box to box; the light slides along the top edge and down the side, drawn by Skia; still with Reduce Motion on, and the match boxes' still corner glow where Skia isn't in the build).
- **Bright Brass** (#e3c27f): FINAL badges, links and actions on dark (AddDateTime, checkmarks, notices), the Daily Leaderboard score column.
- Avatar initials and rings (ring at 50%, fill at 12%), even-par scores and the sheet close ring use Brass Gold too (`avatarGold` = brass since 2026-12-22).

### Neutral
- **Ivory** (#fbf8f1): text on green, the cream page on light screens, see-through fills (`rgba(251,248,241,…)` at 0.05 to 0.35).
- **Linen** (#f4efe6): search text on green, alternate section background on the website.
- **Card White** (#ffffff) with **Linen Line** (#e6ddd0): light cards on the cream page.
- **Moss Muted** (#596a60): secondary text on light surfaces.

### Signal
- **Score Under** (#ef4444): every under-par score, everywhere (`colors.scoreUnder`). Even par is Brass Gold (`scoreEven`), over par is white (`scoreOver`).
- **Live Text** (#ff5a5a): LIVE words and dots on a dark page (`colors.liveText`).
- **Live Red** (#d32f2f): filled LIVE badges and the red ring round a profile photo.
- **Error Red** (#a3261c) and **Error on Green** (#f2a9a0): danger buttons; error text on dark screens.

### The Maroon Masters mod
- **Mod Maroon** (#3a0b11) replaces the greens **only** inside the Maroon Masters trip (`maroonMastersColors` / `maroonMastersLift`, switched by `useMaroonMastersMod()`). Same layout, same gold and ivory.

### Named Rules
**The Brass Inlay Rule.** Gold is an edge and an accent, never a background. It outlines boxes, marks what's selected and highlights the one number that matters. If gold fills more than a chip, it's too much.

**The Shared Brass Rule.** Gold and ivory are the same in every palette, and there are only two golds: Brass Gold for edges and labels, Bright Brass for the one key number or action. A palette (the green app, the Maroon Masters mod, future team palettes) only swaps its base colours. Gold that changes with the palette is a bug.

**The Maroon Is a Mod Rule.** Maroon appears only inside the Maroon Masters trip. Any maroon on a default Balata screen is a bug.

**The Red Means Now Rule.** Red is for LIVE, under par and errors. Nothing decorative is red.

## Typography

**Brand font:** Spectral (`Spectral_400Regular`, `_600SemiBold`, `_700Bold`, `_500Medium_Italic` in the app; `--font-spectral` on the website), fallback Georgia. It reads like an engraved member's card and carries names, scores, headings, buttons and body text alike.
**Caps labels:** Spectral too (owner 2026-12-22: Barlow retired in the app and on the website). Tiny all-caps labels such as TOT, THRU, TO WIN and LIVE use `fonts.semibold` / `fonts.bold` with a little letter-spacing.

### Hierarchy
- **Display** (700, 34/40): the hole number on the scoring sheet. The auth step titles use 600 at 30.
- **Score** (700, 38, tabular digits): team totals in the team box. Live round score boxes use 700 24 tabular, to-par 28/34.
- **Headline** (700, 22): page titles in PageHeader and sheet titles.
- **Title** (600, 17): button labels, field values, list row primaries.
- **Body** (400, 16): search text, empty and error messages, readable paragraphs.
- **Label** (600, 14 to 15): leaderboard names, secondary rows, toast text.
- **Caps label** (Spectral 600, 11 minimum, tracking 0.4 to 1.5): column headers and badges only, always uppercase.

### Named Rules
**The One Voice Rule.** Readable text is Spectral, with no exceptions for "UI" text. Never set system fonts or a font weight without the Spectral family.

**The E Rule.** Even par reads `E`, never `0`. Under par uses a true minus sign (`−2`, as in `formatToPar`).

## Layout

- **Phone gutter:** everything sits 16pt from the screen edges (`gutter`). The website mirrors it with `--page-gutter: 16px`.
- **Tap targets:** at least 44pt (`minTap`), even when the drawn shape is smaller (40pt circles inside 44pt tap areas).
- **Text size:** nothing under 11pt. Larger Text (Dynamic Type) grows text up to 1.4× through the app's own `Text` (`mobile/src/components/Text.tsx`); boxes that hold text use `minHeight`, not a fixed height.
- **Faded text:** small text is at least 62% ivory on the page and 70% on lifted or glass boxes, so it reads in sun.
- **Orientation:** phone, portrait only; no tablet layout (`supportsTablet: false`). Only the toast (420) and side menu (400) cap their widths.
- **Fixed layouts:** boards and boxes keep one size (`Card height`, `StateSlot` fixed height) so screens don't jump while loading.
- **Headers:** PageHeader rows are 52pt; tab tops (TabTopBar / AppHeader) are 64pt.
- **Safe areas:** screens use `SafeAreaView` from `react-native-safe-area-context`, usually top edge only, with the tab bar handling the bottom. Full-screen pages pad the top by the inset (at least 20pt). A box that runs up behind the clock is `LiftedBox flushTop` with paddingTop set to the inset.
- **Keyboard:** `KeyboardAvoidingView` with `padding` on iOS, and `keyboardShouldPersistTaps` on forms.
- **Website:** the main breakpoint is 760px (`max-width:760px` / `min-width:761px`). Containers are 960 / 1200 / 1360. Desktop marketing header from 1201px.

## Elevation & Depth

Balata is **lifted**. Boxes sit a few points off the page with two shadows and a fine gold edge. Glass and glow are for a few hero spots.

**Shadow Vocabulary**
- **Lifted wide** (`shadowColor #000, opacity 0.4, radius 14, offset 0/10, elevation 8`): the soft pool under every LiftedBox.
- **Lifted tight** (`#000, 0.5, radius 2.5, offset 0/2`): the crisp contact shadow right under it.
- **Section** (`#240001, 0.18, radius 5, offset 0/3`): full-width Play and Profile sections.
- **Toast** (`radius 12, opacity 0.35`).

**Light inside the box:** the face runs Lifted Green top to base, with an inner highlight `rgba(255,240,215,0.06)`. Outline-less boxes get a lit top hairline `rgba(255,236,205,0.16)`.

**Leader glow:** the leading team's top corner is outlined in its team colour (solid for the first 45%, then fading), with a soft glow spreading from that corner (alpha `d9` to `55`).

**Glass:** Apple Liquid Glass (`expo-glass-effect`, iOS 26+ only) behind glass buttons, the back button, match boxes and glass sheets. Without it, a see-through fill stands in: `rgba(251,248,241,0.12)` on buttons, `rgba(255,255,255,0.07)` on match boxes.

### Named Rules
**The Few Spots Rule.** Glass, glow and living light go on only a few hero spots: buttons, match boxes, Predict, sign-in, and the top of Trips / Tourneys / Leagues. Everything else is a lifted box.

## Shapes

- **Cards and lifted boxes:** 16pt corners (`radius.card`). Squarer variants pass `corner` (8 for RoundBox).
- **Controls and fields:** 12pt (`radius.control`).
- **Close and hole chips:** 10pt (`radius.close`).
- **Match glass boxes:** 22pt. **Sheets:** 24pt top corners; glass sheets 34pt.
- **Buttons and toggles:** fully round pills (`radius.pill`, buttons are 52 tall with 26 corners).
- **Avatars:** circles with a thin brass ring.
- **Edges:** hairlines (`StyleSheet.hairlineWidth`) or 0.5 to 1pt lines. Thick borders appear only on selected chips (2pt gold).

## Components

### Buttons
*Long, fully rounded pills that feel like polished stone.* `components/Button.tsx` is the one button.
- **Glass** (on dark): 52pt pill, Liquid Glass where available, otherwise `rgba(251,248,241,0.12)` with a hairline `rgba(251,248,241,0.35)` edge; ivory Spectral 600 17. The older names `primary` and `secondaryOnDark` map here.
- **Glass light** (on ivory or white): the same pill in Clubhouse Green at 6% with a 28% hairline; green text. `dark` and `secondary` map here.
- **Danger:** a solid Error Red pill with white text.
- **States:** pressed = opacity 0.85 and scale 0.98 with a light haptic; disabled = 0.5; loading swaps the label for a spinner at the same size. An optional SF Symbol icon (18) sits left of the label.

### Cards and boxes
- **Light card** (`Card`): white, 1pt Linen Line edge, 16pt corners, 16pt padding.
- **Lifted box** (`LiftedBox`, `GoldBox`): the standard dark surface. Outline `gold` (0.5pt gold line) or `none` (lit top hairline), with optional leader `glow`, a `glass` face and `flushTop`.
- **Predict card** (`PredictGlow`): `rgba(0,0,0,0.28)`, 18pt corners, hairline `rgba(255,255,255,0.14)`; a green glow (#2f7a57) rises from the bottom.

### Inputs
- **SelectField / DateField:** 56pt box, 12pt corners, 14pt side padding. On light screens it's white with a 1pt Linen Line edge. On dark screens it's `rgba(251,248,241,0.08)` with a 35% gold edge (`wizardFill` / `wizardLine`). Both have a label 13, value Spectral 600 17, `chevron.up.chevron.down`. SelectField opens a page sheet of 52pt options with a Bright Brass check. Dates use the native iOS compact picker.
- **Search:** a 40pt field, 12pt corners, `rgba(244,239,230,0.1)` fill, magnifying glass 16. Result rows are 64pt (56 compact) with 48pt avatars. The Cancel button turns into a gold-tinted pill on glass.
- **Toggle** (`PillToggle`): a 48×28 track with a 22pt knob, Brass Gold when on; selection haptic.
- **Stepper** (`AppleStepper`): a 94×32 iOS-style stepper.
- **Sign-in fields** (`AuthFrame`): 54pt, 16pt corners, a hairline ivory edge over a coastal photo strip.

### Navigation
- **Tab bar:** the native iOS tab bar (`expo-router/native-tabs`) with SF Symbols: Play `flag`, Golf Trips `airplane`, Tourneys `trophy`, Leagues `person.3`. Raised Green tint.
- **Tab top** (`AppHeader`): 64pt row. A ☰ menu in a 40pt see-through circle, the Balata logo (115×45), a Balata Live pill and a Friends / Profile split pill.
- **Page header** (`PageHeader`): 52pt row, Spectral 700 22 centred title, 60pt side slots.
- **Back button:** a 40pt Liquid Glass circle with `chevron.left`, its centre 16pt from the edge.
- **Side menu** (`PlayMenu`): opened by a swipe from the left edge (within 24pt). It slides in over 250ms, is 87% of the width (at most 400), and sits on Clubhouse Green.
- **Long-press menus:** native SwiftUI context menus (`HoldMenu`).

### Bottom sheets
*Most things open in a slide-up that covers 85% of the screen.*
- **SlideUp / AppModal pageSheet:** 85% height, 24pt top corners (34 with glass), Clubhouse Green, backdrop `rgba(20,4,6,0.55)` that fades with the drag.
- **Grabber:** a 36×4 line. Drag it down past 12% of the height, or flick faster than 0.35, to close. It snaps back with a spring (`damping 22, stiffness 240`) and closes over 200 to 220ms. Tapping the line also closes it.
- **Close:** 85% sheets close only by dragging or tapping the grabber, with no X. Shorter sheets may also close on an outside tap and use the 36pt `SheetClose` X at the bottom right.

### Scorecards and leaderboards
*One scorecard everywhere; leaderboards read like a tournament board.*
- **ScoringSheet** (`components/round/ScoringSheet.tsx`):
  - Hole header: 94pt card on Board Green with the hole number (Display) and a "PAR 4 | 412 YDS" line. A right column shows to-par and THRU.
  - Hole chips: 42×42 at 10pt corners, gold when filled.
  - Player rows: 40pt − / + buttons in Fairway Control with a 44×40 score box. An empty hole shows par at 35% opacity.
- **Score marks** (`ScoreMark`): thin 0.75pt outlines around the number. Birdie is a circle, eagle two circles, albatross or better a filled circle. Bogey is a square, double two squares, triple or worse a filled square.
- **Round leaderboard:** rows with 12pt top and bottom padding and 8% white dividers. Rank sits in a 30pt ivory chip with 8pt corners; names are Spectral 600 15.
- **Trip Golf leaderboard:** 14pt row padding with no dividers, a gold rank number and Spectral 700 16 names.
- **Team box:** team name 700 18, the team score in Score type, "TO WIN" in Brass Gold and a 5pt win bar. Team colours come from `lib/platform/teamPaint.ts`.
- **Match boxes:** LiftedBox glass with 22pt corners. The leader's corner glows in its team colour.
- **Play board:** an LED-style video board. LIVE is a 6pt pulsing red dot (700ms) with red Spectral caps; FINAL is in Bright Brass.
- **Profile LIVE badge:** a Live Red pill, 24pt tall, with a 3pt Live Red ring around the photo.

### Icons and motion
- **Icons:** SF Symbols (`expo-symbols`), sizes 13 to 21, tinted with theme colours. Custom drawings use `react-native-svg`.
- **Motion:** RN `Animated` with the native driver, no Reanimated.
  - Standard spring `damping 22, stiffness 240`; quick fades of 180 to 250ms.
  - Ambient: `LivingLight` drifts gold and ivory light in a wall-clock loop so every tab moves together. `FairwayBackground` loops a muted fairway video and pauses off screen.
  - Reduce Motion: `useReduceMotion` in `lib/motion.ts`.
- **Haptics:** `selectionAsync` for toggles and steppers, a light impact for buttons, a success notification for completed actions.

### Loading, empty and error states
- **Launch / loading:** `LoadingScreen` shows a green gradient (#205440 → Clubhouse Green → #0e3023) with the logo (280×94) shimmering on a 2.2s ease-in-out loop. The Christmas variant appears when the build's theme is `christmas-1`.
- **In-box states** (`StateSlot`): a fixed-height slot. Loading is a spinner (Bright Brass on dark); empty and error are Spectral 16 centred text, with a "Try again" link in 600 16.
- **Toast:** drops in from the top (inset + 6pt) with a spring, Raised Green, 14pt corners and a gold hairline; it hides after 3s.
- **Coming soon:** an ivory page with a 700 28 title and 17pt body.

### Website
- **Marketing / coming-soon** (`components/marketing/MarketingWebsite.module.css`):
  - Fixed green / ivory / gold: `#123c2d`, `#fbf8f1`, `#c9a86e`.
  - Spectral throughout (body 16/1.65, labels too; Barlow retired 2026-12-22). The hero h1 is `clamp(46px,5vw,76px)`.
  - Square-cornered buttons (gold fill or gold outline) with a 3pt gold focus ring.
- **Player dashboard / Clubhouse:**
  - The coastal links photo under a green scrim.
  - Glass nav pill with 23pt corners and `blur(24px)`. Glass cards with 22pt corners and `blur(25px)`.
  - Falls back to a solid `#233d31` under `prefers-reduced-transparency`.
- **HQ / admin** (`components/admin/hq/hq.module.css`):
  - `--hq-green #102a20`, `--hq-ivory #fbf8f1`, `--hq-gold #c4a465` on a light `#f7f8f4` page.
  - A 226px green sidebar, 34pt buttons with 5pt corners, and panels with 6pt corners.
  - Loading skeletons and an `EmptyState` with "Try again".

## Do's and Don'ts

### Do:
- **Do** take every colour, radius, font and gutter from `mobile/src/lib/theme.ts` (`colors`, `lift`, `radius`, `textSize`, `motion`, `fonts`, `gutter`, `minTap`), and use `withAlpha(colors.x, a)` instead of typing `rgba()`.
- **Do** keep 16pt from the screen edges and at least 44pt tap targets.
- **Do** use `Button` for every button: a 52pt pill in `glass` on dark or `glassLight` on light, and `danger` only for delete and leave.
- **Do** build dark surfaces as `LiftedBox` with the 0.5pt gold edge, and keep glass and glow to the few hero spots.
- **Do** keep the leader corner glow on match boxes exactly as it is; the owner likes it, so treat it as a signature piece, not something to tidy.
- **Do** set every piece of text in Spectral, tiny uppercase labels included (Barlow was retired 2026-12-22).
- **Do** show even par as `E` and under par with a true minus (`−2`).
- **Do** use the one ScoringSheet and the outline `ScoreMark` for scores.
- **Do** open things in an 85% SlideUp that closes by drag or a grabber tap.
- **Do** use SF Symbols and native iOS pieces (tab bar, context menus, share sheet, date picker) with haptics.
- **Do** read `useMaroonMastersMod()` so the Maroon Masters trip gets its maroon mod with the same layout.
- **Do** make Christmas looks expensive and tasteful: restrained gold, ivory and green touches, private-clubhouse luxury.

### Don't:
- **Don't** hard-code hex or rgba colours in screens.
- **Don't** use maroon anywhere outside the Maroon Masters trip.
- **Don't** look like a generic sports app: no bright blues, neon greens or busy stat walls.
- **Don't** look flat and plain: dark surfaces get lift, edge and light.
- **Don't** look like a casino: no flashy money colours or loud odds boards in Predict.
- **Don't** use red for decoration; it means LIVE, under par or an error.
- **Don't** put an X on an 85% sheet.
- **Don't** use system fonts, or a font weight without the Spectral family.
- **Don't** use the `·` dot separator, or the word "crew".
- **Don't** add Halloween or other novelty holiday themes; Christmas is the only seasonal look.
- **Don't** let layouts shift while loading; keep fixed heights.
