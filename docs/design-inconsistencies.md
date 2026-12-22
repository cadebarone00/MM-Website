# Design inconsistencies (found 2026-12-22)

## Status after the 2026-12-22 clean-up (owner approved all 4 phases)

**Fixed:**
- 1: one under-par red (`colors.scoreUnder` `#ef4444`) and one LIVE red (`colors.liveText` `#ff5a5a`).
- 2: one score mark, the thin-outline `ScoreMark`, everywhere.
- 3: the Trip Golf rows now match the Round leaderboard; the Daily LED board keeps its look on purpose.
- 4: real minus on screen (the data keeps its hyphen); `parColor` reads both.
- 6: the maroon leaks in the green app are fixed, and the sheet backdrop is green-black.
- 7: X removed from the one 85% sheet that had it (Join "Who's In"); the full-height CompetitionRundown now uses AppModal.
- 9: exact-match colours now use tokens (about 200 files).
- 12: exact-match corners now use `radius.*`.
- 16: Ionicons replaced by SF Symbols.
- 17: Reduce Motion is respected by sheets, toast, side menu and loading, through one shared hook.
- Website 19-25: one shared `--balata-*` token set; the Stats / History / account pages are green; one focus ring; 16px gutters; the marketing CSS layers are merged; labels are at least 11px.

**Partly done, on purpose:**
- 5 (Maroon Masters mod): every screen inside a trip now follows it. Team Drag and the Match Selection slide bar were fixed 2026-12-22. Since gold and ivory are shared, only base colours differ. TripRecords, TripArchive, TripOnboarding, BuilderFields, TripInviteCard, ImportHandEntry and ImportScorecard show before or outside a trip, so green is correct there.
- 8 (errors): fixed 2026-12-22. The banner (toast) now shows on top of open sheets: every SlideUp and AppModal has its own host, and only the top one draws. 20 raw Modals now go through AppModal. About 75 error pop-ups are banners now. Pop-ups stay only for choices, long lists, an OK that does something, and text longer than 2 lines.
- 10 (type scale): `textSize` exists for new work. The owner-tuned in-between sizes stay.
- 11 (Barlow): fixed 2026-12-22. The owner chose Spectral everywhere; Barlow is retired in the app and no longer loaded.
- 18 (website default scheme): fixed 2026-12-22. A new "Balata" scheme is the default; "The Maroon" is now an explicit scheme. /broadcast, the Maroon Balata Live pages and /tap-in keep maroon through KeepMaroon. The owner still runs supabase/color_scheme_balata_default.sql; existing saved rows stay as they are.

- Website gold: fixed 2026-12-22. One brass gold on the site, emails, notifications and the lock-screen widget, same as the app.

**Closed 2026-12-22 (second pass):**
- 14: the cream sheet tokens are in use now (ScoringSheet's Balata Press panel).
- 15: `GoldBox` stays on purpose. It does real work (splits outer spacing from inner layout, 48 files) and isn't a duplicate. `HangingPanel` stays saved (owner).
- The disabled Finish button is no longer grey; it's the same button at half strength, like every disabled button.
- The TripVenue picture tiles and the TripStats box are green in the app and keep their exact maroon on Maroon Masters.
- TripStats' scoring-mix chart colours (eagle / birdie / bogey / double) are a deliberate data palette and stay.

---

These are places where the code disagrees with itself or with `DESIGN.md`. The list below is the original finding. They're ordered by how much a player would notice. Paths are relative to `mobile/src/` unless they start with `app/`, `components/` or `lib/` at the repo root.

## Players would notice

1. **Under par is four different reds.**
   - `#ef4444` in `components/round/Leaderboard.tsx`, `trips/TripGolf.tsx` and `TripCard.tsx`.
   - `#d32f2f` (liveRed) in the friend cards and import screens.
   - The Daily Leaderboard (`play/BoardPages.tsx`) shows every score in gold.
   - There's no theme token for under, even or over par.
   - LIVE also uses five reds: `#ff3b3b`, `#ff4d4d`, `#ff5a5a`, `#ff6b6b` and `#d32f2f`.

2. **Five different score-mark drawings.**
   - The scoring sheet uses thin outline circles and squares (`round/Leaderboard.tsx` `ScoreMark`).
   - The card view (`round/ScorecardSummary.tsx`) on the same sheet uses filled gold circles and filled green squares.
   - `TripMatchDetail.tsx`, `profile/ProfileTabs.tsx` and `play/BoardPages.tsx` each draw their own versions.

3. **Three leaderboard row styles.**
   - Round leaderboard: 12pt padding, ivory rank chip, Spectral 600 15 names.
   - Trip Golf tab: 14pt padding, gold rank number, 700 16 names.
   - Daily board: an LED look.
   - The column widths differ too (number columns 34, 38 and 40; position 26 and 30).

4. **The to-par minus sign differs.** `TripGolf.tsx` (around lines 369 and 401) prints "-2" with a hyphen. `formatToPar` prints "−2" with a true minus.

5. **The Maroon Masters mod only partly applies.**
   - `Leaderboard.tsx` and `BoardPages.tsx` always use the green colours.
   - `ScorecardSummary.tsx` mixes trip colours and fixed colours.
   - So some parts of the Maroon trip show green.

6. **Maroon-gold leaks into the green app.**
   - `#c9a86e` and `rgba(201,168,110,…)` (the maroon mod's gold) are hard-coded in TripGolf, the Leaderboard tabs, the SlideUp edge glow and the Search glass Cancel.
   - The Toast border is hard-coded to the maroon pale gold.
   - The BackButton's light fallback is a maroon tint (`rgba(36,0,1,…)`).
   - `#2d0a09` appears on the TripGolf match card.
   - `#7a1f2b` is in `lib/predictGlow.ts`.
   - The dark backdrop behind every sheet (`sheetBackdrop`) is a maroon-tinted black, `rgba(20,4,6,0.55)`, even in the green app.

7. **Sheets close in different ways.**
   - Twelve files still show the X (`SheetClose`), though the rule is no X on 85% sheets.
   - Sheets come from four sources: SlideUp, AppModal, native `formSheet` and about 29 files using raw RN `Modal`.

8. **Errors show four ways.** `Alert.alert` (168 calls), StateSlot (18 files), inline red text and Toast (8 calls).

## Mostly under the hood

9. **506 hard-coded hex colours in 95 files, plus about 607 `rgba()` values.**
   - The worst files are `play/BoardPages.tsx`, `play/GrassLeaderboard.tsx`, `round/ScoringSheet.tsx` and `trips/TripPredict.tsx`.
   - The ivory see-through fills are repeated by hand: `rgba(251,248,241,0.1/0.12/0.18/0.35/0.6/0.7)`.

10. **No type scale.**
    - 33 different font sizes, including 8, 9, 12.5, 19, 21, 23 and 25.
    - A font weight is set without the Spectral family 19 times.
    - `fontFamily: "System"` is used in `profile/TrendCard.tsx` and `RoundRecap.tsx`.

11. **Barlow is used widely.**
    - 267 Barlow uses in 102 files. Not all are tiny caps.
    - Meanwhile some caps labels ("MATCH n", Trip Golf headers) are Spectral.
    - The rule needs one clear answer.

12. **Corner sizes are outside the scale.**
    - Tokens cover 16, 12, 10 and pill, but raw values are common: 10 (76 times), 999 (61, instead of `radius.pill`), 12, 16, 8, 14, 18, 20, 22, 24 and 34.
    - Sign-in fields use 16 while other fields use 12.

13. **Token names still say "maroon".** In the default theme, `maroon900`, `maroon700` and `maroon500` hold the greens, and code comments still say "dark maroon app". This is confusing but harmless.

14. **The cream scoring-sheet tokens are unused.** `sheetTop` and `sheetBottom` (cream) in the theme are overridden to green inside ScoringSheet. Cream panels are hard-coded there instead.

15. **Duplicate pieces.**
    - `GoldBox` just wraps `LiftedBox`.
    - The pill switch is built three ways.
    - `HangingPanel` is unused.
    - `Button` is used in 47 files, but 197 files build buttons from raw `Pressable`.

16. **Icons.** SF Symbols is the standard, but Ionicons is still used in 8 files, including the side menu (`play/PlayMenu.tsx`).

17. **Motion.**
    - Durations and springs are scattered (200, 220, 250, 260, 380, 450, 700…; six spring settings).
    - Reduce Motion is checked in only 15 files. Sheets, toast, menu and the loading shimmer ignore it.
    - `LivingLight` and `FairwayBackground` each keep their own copy of `useReduceMotion`.

## Website

18. **No shared Balata tokens.**
    - `app/globals.css` is still the old maroon system ("Maroon anchors everything"), with maroon-tinted shadows.
    - `lib/theme/colorSchemes.ts` defaults to `maroon`.
    - The real green, ivory and gold exist only as values written straight into each area's CSS.

19. **Four greens and four golds.**
    - Greens: `#123c2d`, `#102a20`, `#263e32`, and fairway `#1e4d3a` / `#143527`.
    - Golds: `#e2d795` (marketing), `#e4d4a8` / `#e3d3a4` (dashboard), `#c4a465` (HQ), `#b8945a` / `#c9a86e` (old tokens).
    - The marketing green is named `--wine`.

20. **Maroon is still in dashboard pages.** `components/website/Insights.module.css` (Stats, History, account pages) uses `#500001` 20 times. `HoleReplay.module.css` and `WebsitePlayerDashboard.module.css` also use maroon.

21. **Fonts differ by area.**
    - Marketing body text is Spectral, but dashboard and HQ body text is Barlow.
    - `globals.css` forces h1/h2 to Spectral 700 with `!important`, which fights the lighter headings.

22. **Corners and buttons differ by area.**
    - Marketing buttons are square (0 corners), the dashboard uses 5 to 23, and HQ uses 4 to 6.
    - There are three button systems and three different gold focus rings (3pt `#e2d795`, 2pt `#f3de9c`, 2pt `#9b782d`).

23. **Mobile gutters differ.** The token is 16px. Marketing sections use 6% and the dashboard shell uses 12px.

24. **Stacked override layers in the marketing CSS.** The header, hero and hero overlay are each defined two or three times in `MarketingWebsite.module.css`, so the last rule wins.

25. **Label sizes below the scale.** Marketing labels go down to 7 to 10px, under the site's own 11px minimum.
