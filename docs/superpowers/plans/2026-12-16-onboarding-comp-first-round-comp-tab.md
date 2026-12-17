# Onboarding: Competition first + round Comp tab edits comp — Implementation Plan

**Goal:** Competition step before Golf Schedule in Create a Trip; the round setup's Comp tab edits that round's team comp (saved with the round's Save).
**Spec:** project_specs.md "Change: Trip onboarding asks Competition before Golf Schedule, and each round's Comp tab changes that round's comp".

## Tasks
1. `TripOnboarding.tsx`: ONBOARDING_STEPS = basics, timeline, competition, rounds, flights, hotel, car, invite; TIMELINE swaps Golf Schedule / Competition.
2. `TripSetupEditors.tsx`: export `RoundFormat`; new optional props `onChange?(draft, on)` (called on every edit) and `hideSave?` (no Save button). Nothing else changes.
3. `TripSetupEditors.tsx` `ScheduleCompetition`: pass the real `competitive` (localCompetitionType has team or individual) to TripRoundScreen.
4. `TripRoundScreen.tsx`: state `compDraft` (saved compFormats[key] ?? defaultRoundComp(players)) + `compOn` (compRounds[key] !== false). Comp tab with Team comp on → `<RoundFormat hideSave liquidGlassSelectors hideHeadings dense nassauFirst formats={Pairs ? 2-player : all} onChange>`; dirty check includes both; save writes compFormats[target] (deleted when off) + compRounds[target]. Indi-only trips keep today's save. Locked → disabled.
5. Verify: `npx tsc --noEmit` in mobile/, mobile tests, onboarding simulator check.
