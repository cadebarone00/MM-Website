# Imported trip round settings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** The importer can change an imported trip's per-round format (same kind), points per match and Nassau split in the app, and new imports can set them.

**Architecture:** Two optional fields on `PastRound` drive every points calculation through one helper. `applyResultChanges` gains `rounds` changes and Nassau match parts; the imported-results route gets a GET for the app; one SQL file makes round changes organizer-only. A new app screen `/trips/edit-results` sends the changes.

**Tech Stack:** TypeScript, node:test via tsx, Next.js route, Supabase SQL (PGlite tests), Expo Router.

**Spec:** docs/superpowers/specs/2026-12-24-imported-trip-round-settings-design.md

## Global Constraints
- Points per match 0.5 to 10 in half steps; each Nassau part 0 to 10 in half steps, total above 0; default split [p/2, p/2, p].
- Counting Scores = 1 point always; Stroke Play / Stableford have no points.
- Format switches: same players per side only; refused if the switch would drop any saved score or match.
- A 9-hole round can't be Nassau. Older trips (no new fields) score exactly as before.
- Only the trip's own organizer (isOwner) may change rounds. Spectral font, 16px gutter, no "·" in new UI.

## Review Focus
- Saving any change must not lose a forfeit, a hole-by-hole result text, or teamHandicaps off (applyResultChanges round-trip).
- Turning Nassau on for a "who won the matches" trip needs each match's Front/Back/Overall before save.
- Fractional team totals (2.5) still read right.
- A co-organizer or player sending `rounds` is refused by both the route and SQL.
- A "only who won" trip has no rounds; the screen says so.

---

### Task 1: Points values in the model
**Files:** lib/platform/pastMatchPlay.ts, lib/platform/pastTripModel.ts, tests in pastMatchPlay.test.ts / pastTripModel.test.ts
- Produces: `roundPointValues(r): { perMatch: number; nassau: [number, number, number] | null }`; `matchPoints(m, nassauRound?, values?)`; `PastRound.pointsPerMatch?`, `PastRound.nassauPoints?` (same on TripDraft rounds).
- [ ] RED: matchPoints with values {perMatch 2} → win [2,0], halved [1,1]; Nassau values [1,1,2] forfeit → [4,0]; pastTripResults on a round with pointsPerMatch 2 → doubled totals; checkDraft rejects 0.3 / 11 and keeps 2; draftFromJson accepts the fields.
- [ ] GREEN, run `npx tsx --test lib/platform/pastMatchPlay.test.ts lib/platform/pastTripModel.test.ts`, commit.

### Task 2: Edits on the server
**Files:** lib/platform/pastTripModel.ts, app/api/golf-trips/[tripId]/imported-results/route.ts, supabase/golf_trip_import_round_edits.sql, lib/platform/pastTripImportDatabase.test.ts
- Produces: `RoundChange { round; format?; pointsPerMatch?; nassau?: boolean; nassauPoints?: [n,n,n] | null }`, `ResultChanges.rounds?`, `MatchChange.nassau?`, `sameKindFormats(format)`, GET → `{ ok, trip, revision, canEdit }`.
- [ ] RED: round-trip keeps forfeit + result text + teamHandicaps false; owner changes points/Nassau/format; player refused; Singles→Fourball refused; 9-hole Nassau refused; Nassau on without parts refused, with parts OK; DB: member sending rounds refused.
- [ ] GREEN, run the model + DB tests, commit.

### Task 3: Presentation uses the values
**Files:** lib/platform/importedTripPresentation.ts (+ test)
- [ ] RED: a round with pointsPerMatch 2 → match points 2 and pointsAvailable count*2; Nassau [1,1,2] → available count*4.
- [ ] GREEN, run test, commit.

### Task 4: App Edit results screen
**Files:** mobile/src/app/trips/edit-results.tsx (new), mobile/src/app/trips/[id].tsx (menu entry for the importer)
- [ ] Per round: format chips (same kind), points stepper, Nassau switch + three steppers, match winner picks (Front/Back/Overall when Nassau on). Save PATCHes only what changed; errors shown. Run mobile typecheck + tests, commit.

### Task 5: Import form fields
**Files:** mobile/src/app/trips/import.tsx
- [ ] Match rounds get Points per match; Nassau rounds get Front/Back/Overall; the form's own totals use roundPointValues. Typecheck + mobile tests, commit.
