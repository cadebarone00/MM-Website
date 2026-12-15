# Trip Home "My Day" Snapshot Implementation Plan

> Executed inline (owner approved the spec 2026-12-14). Spec: `project_specs.md` → "Trip Home — My Day snapshot at the top" (DRAFT v2, approved).

**Goal:** the top of trip Home shows *my* day (my match, or my name + course + Thru + score to par, or my tee time, or my result); the team score leaves Home; every tap goes straight to what it shows.

**Architecture:** pure `mySnapshot()` (`lib/platform/mySnapshot.ts`) picks the state from data `tripHomeView` already has and adds `mine` to the view; `BigBoard` draws it in the hero's place (same fixed height); `TripHome` opens the existing `TripMatchDetail` / `HomePlayerCard` / Start round / scoring from the taps.

## Global Constraints
- Fixed hero height in every state (`BOARD_TOP + 18`); Spectral text, Barlow only for tiny caps labels; E not 0; Maroon Masters look via `useTripColors`; 16px gutter.
- Team score is NOT on Home any more (Golf tab only). Glow follows MY team's color. One rotating highlight line under the snapshot.
- Reuse the Golf tab's match slide-up (`TripMatchDetail`); no second copy.

## Tasks
1. **Pure picker** — `lib/platform/mySnapshot.ts` + `mySnapshot.test.ts`: states match / individual × before / live / final, pick order live → next → last, names, "2 UP / 2 DOWN / ALL SQUARE / WON / LOST / HALVED", tee time, null when not playing.
2. **Into the view** — `tripHomeView` returns `mine` (today + my tee times from `tripTeeSheet`); test on the sample trip.
3. **Home UI + taps** — `BigBoard` draws `MyDay`; `TripHome` opens match sheet / my card / Start round / scoring; `[id].tsx` passes `onStartRound`, `onOpenScoring`; `strokes` / team-score code leaves Home.
4. **Walk all 22 stops** — snapshot test in `lib/dev/simTimelineWalk.test.ts`.
5. **Spec status + merge.**
