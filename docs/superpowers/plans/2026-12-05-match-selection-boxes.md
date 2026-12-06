# Match Selection Boxes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the organizer group trip rounds into Match Selection "boxes" (one pick type, one session, many rounds) in the Expo app, with Manual boxes too.

**Architecture:** A new setting `matchSelectionBoxes` is read through one shared reader, `roundMatchChoice`, which falls back to the old keys. A new pure engine (`matchSelectionBox.ts`) runs a box over several rounds, and one pure runner (`runBoxRequest`) is shared by the real route and the app's simulator server. A new SQL table stores one row per box. The app room reuses today's board by viewing one round of the box at a time.

**Tech Stack:** TypeScript, Next.js route handlers, Supabase SQL (plpgsql), Expo React Native, `tsx --test`.

**Spec:** `docs/superpowers/specs/2026-12-05-match-selection-boxes-design.md`

## Global Constraints

- Side: App + Server. No new website screens. The website's old room keeps working through `?round=`.
- Box = exactly one method, and for Match Selection exactly one type (Response / Ranks / Randomized). Manual is a new session type.
- A player can be placed once **per round**, never twice in one round.
- Response turn order alternates straight through every round in the box. The organizer picks `firstTeam` (default 0).
- After a box starts, only date/time and timers can be edited. Rounds, method and type lock, and a box can't be deleted once started.
- Old trips (no `matchSelectionBoxes`) behave exactly as before. Old per-round rows are never rewritten.
- Order: SQL → website/server deploy → app build. The SQL is additive only.
- Copy: "Match Selection", "Create Match Selection", "Not assigned yet", "All remaining rounds".

## Review Focus

1. Organizer edits a box's rounds after it started → refused (setting validation can't see starts, so the app hides it and the route refuses a start if the saved box rounds no longer match the row's `round_keys`). Test: route-level runner refuses with "This box changed after it started".
2. Two boxes claim the same round (e.g. two phones saving) → setup validation rejects. Test in `matchSelectionBoxes.test.ts`.
3. Response box where Round 2 has a different players-per-side → turns and fill-at-random still use each round's own size. Test in `matchSelectionBox.test.ts`.
4. Ranks lock while one round is still empty → refused ("Rank every spot first"). Test.
5. Captain viewing a box: hidden spots in other rounds stay hidden in every round view. Test on `boxRoundView`.

---

### Task 1: Box setting + shared reader

**Files:**
- Create: `lib/platform/matchSelectionBoxes.ts`, `lib/platform/matchSelectionBoxes.test.ts`
- Modify: `lib/platform/savedTripSetup.ts` (add `matchSelectionBoxes` to `fields` + `nestedChecks`)

**Interfaces — Produces:**
- `type MatchSelectionBox = { id: string; method: "Manual" | "Match Draft" | "Round Robin"; draftType: "Response" | "Ranks" | "Randomized" | null; firstTeam?: 0 | 1; rounds: string[]; date: string; time: string; rankMinutes?: number; putForwardMinutes?: number; responseMinutes?: number }`
- `validBoxes(value: unknown): boolean`: an array of ≤32 boxes, unique ids (1–40 chars), round keys `^[0-9]{1,2}-[0-9]$`, each key in at most one box, ≥1 round per box, a valid method, `draftType` non-null only for Match Draft, `firstTeam` 0/1/undefined, timers 1–120.
- `savedBoxes(setup): MatchSelectionBox[] | null`: null when the setting is absent.
- `type RoundChoice = { method: string | null; draftType: string | null; date: string; time: string; rankMinutes?: number; putForwardMinutes?: number; responseMinutes?: number; box: string | null; firstTeam: 0 | 1 }`
- `roundMatchChoice(setup, key): RoundChoice`: when boxes exist, from the box holding the key (else method null). Otherwise legacy: `choice = matchPerRound ? matchSelections[key] : allRoundsMatch`, `date = own?.date || choice?.date`, same for time.
- `anyMatchChoice(setup): boolean`
- `boxesFromLegacy(setup, keys: string[]): MatchSelectionBox[]`: all-rounds → one box with every key that has a method; per-round → one box per key with a method.

- [ ] Tests: validation (duplicate round across boxes rejected; Manual with draftType rejected), legacy reader parity (per-round date fallback), box reader, `boxesFromLegacy` both modes.
- [ ] Implement, add to `savedTripSetup` field list + `nestedChecks.matchSelectionBoxes = validBoxes`.
- [ ] `npx tsx --test lib/platform/matchSelectionBoxes.test.ts lib/platform/savedTripSetup.test.ts` passes.

### Task 2: Switch every reader to `roundMatchChoice`

**Files:** `lib/platform/matchDraft.ts`, `homeDraft.ts`, `matchDraftStatus.ts`, `draftSchedule.ts`, `tripHomeDrafts.ts`, `components/platform/TripMomentum.tsx`

- `MatchDraftRound` gains `box?: string | null; firstTeam?: 0 | 1`. With boxes, a Manual box's rounds are included with `type: "Manual"`. Without boxes, Manual stays excluded as today.
- `draftScheduleError`: when boxes exist, check every Match Draft box's date/time. Otherwise, the old code unchanged.
- `configuredChoice` in tripHomeDrafts/TripMomentum → `anyMatchChoice(setup)`.

- [ ] Add tests to `matchDraft.test.ts` (box rounds carry box id + type; Manual included only with boxes) and `draftSchedule.test.ts` (box date too close to the team draft → error).
- [ ] `npm test` passes (all existing legacy tests unchanged).

### Task 3: Box engine

**Files:** Create `lib/platform/matchSelectionBox.ts`, `lib/platform/matchSelectionBox.test.ts`

**Interfaces — Produces:**
- `type BoxType = "Response" | "Ranks" | "Randomized" | "Manual"`
- `type BoxSession = { id: string; type: BoxType; firstTeam: Side; rounds: SelectionRound[] /* sorted by number */; rankMinutes: number; putForwardMinutes: number; responseMinutes: number }`
- `type BoxSpot = SelectionSpot & { round: string }`
- `type BoxState = { startedAt; layouts: Record<string, { matches; perSide; format }>; deadline; locked; completedAt; confirmedAt; spots: BoxSpot[] }`
- `boxTurn(session, spots): { round: string; match: number; team: Side; opening: boolean } | null`. Global match index `g` over rounds in order; the opener is `firstTeam` when `g` is even, otherwise the other team.
- `boxStartError(session, rosters, captains)`: per-round size check; captains not required for Manual.
- `catchUpBox(session, rosters, state, now, random)` and `applyBox(session, rosters, state, viewer, input, now, random, captains)`. Same actions as `applySelection`; `place`/`remove` carry `round`. Manual: organizer only, no start needed (place on null state starts it), spots saved `submitted: true`, remove allowed until confirmed, `completedAt` set when every spot is filled and cleared when one is removed.
- `boxResults(session, state): Record<roundKey, { a: string[]; b: string[] }[]>`
- `type BoxResponse = { box: { id; type; firstTeam }; rounds: SelectionRound[]; members; rosters; captains; teamNames; started; completed; confirmed; deadline; locked; spots: (VisibleSpot & { round: string })[]; turn: ReturnType<typeof boxTurn>; viewer; startError; now }`
- `boxResponse(input)`, `boxRoundView(response, roundKey): MatchSelectionResponse` (spots filtered to that round, `turn` only if in that round, `round.type` = box type), `boxStateFromJson(value)`, `manualPrefill(session, teeMatches, memberIds, now): BoxState | null`.

- [ ] Tests (each with exact assertions): turn order across 2 rounds × 2 matches with firstTeam 1 → B,A | A,B … sequence `[1,0,1,0]` for openers; same player in R1 and R2 allowed, twice in R1 refused ("already in a match in this round"); Ranks lock refused until both rounds full, reveal both on second lock; timeout fill per round; Randomized fills each round; Manual place/remove/confirm, non-organizer refused; mixed perSide rounds; `boxRoundView` keeps the other team's pending picks hidden.
- [ ] Implement, `npx tsx --test lib/platform/matchSelectionBox.test.ts` passes.

### Task 4: Shared request runner + route + SQL

**Files:**
- Create: `lib/platform/matchSelectionBoxRun.ts` (+ test), `app/api/golf-trips/[tripId]/match-selection/box/route.ts`, `supabase/golf_trip_match_selection_boxes.sql`

**Interfaces — Produces:**
- `boxSessionFrom(setup, draftRounds: MatchDraftRound[], boxId): BoxSession | null`
- `runBoxRequest({ session, savedRounds: string[] | null, rosters, captains, teamNames, members, memberIds, viewer, state, teeMatches, action: SelectionBoxAction | null, now, random }): { status: number; error?: string; state: BoxState | null; changed: boolean; results: Record<string, {a:number[];b:number[]}[]> | null; body?: BoxResponse }`. `action` null = GET (catch up only). Refuses a started box whose saved `round_keys` differ from the session's.
- Route: `GET ?box=<id>`, `POST { box, action, round?, match?, team?, slot?, player? }`. RPCs `get_golf_trip_match_selection_box(p_profile, p_trip, p_box)` → `{version, state, roundKeys, completedAt}` and `save_golf_trip_match_selection_box(p_profile, p_trip, p_box, p_version, p_type, p_rounds text[], p_state, p_results jsonb /* {roundKey: [...]} */)`.
- SQL: same security model as `golf_trip_match_selection.sql`. Uniqueness is per (round, profileId). Every spot's round is in `p_rounds`. A round with a row in the old table can't be in a box. On results, merge each round into `matchSelectionResults`, `completedMatchDrafts` and `teeMatches`.

- [ ] Runner tests: GET catch-up, changed-rounds refusal, results as positions per round on confirm.
- [ ] `npm test` passes; `npx tsc --noEmit -p .` shows no new errors in touched files.

### Task 5: App — hook, simulator server, room

**Files:** `mobile/src/lib/useAppMatchSelection.ts`, `mobile/src/lib/mockTripServer.ts`, `mobile/src/components/trips/TripSelectionRoom.tsx`, `mobile/src/app/trips/[id].tsx`

- Hook: `useAppMatchSelection(tripId, round, box?: string | null)`. With a box it GETs `/match-selection/box?box=` and posts `{ box, ... }`, and also returns `boxData: BoxResponse | null`.
- Mock server: handles `/match-selection/box` with `runBoxRequest` (state in memory per box).
- Room: when the current round has `box`, the arrows step through that box's rounds only, `data = boxRoundView(boxData, roundKey)`, place/remove send `round`, the view jumps to the turn's round, Ranks "Submit" needs every round full, Manual lets the organizer tap any spot with no Start button, and each picker row shows per-round marks (`R1 ✓ R2 ·`).
- [ ] `cd mobile && npm test && npx tsc --noEmit` passes.

### Task 6: App — boxes Settings screen + Home

**Files:** `mobile/src/components/trips/TripSetupEditors.tsx` (`MatchSelection`), `mobile/src/components/trips/TripHomeDrafts.tsx`, `mobile/src/components/trips/MatchSelectionBoard.tsx`

- Settings: Create button → 85% sheet (method, type, who goes first, day/time, timers, round checklist with All remaining rounds), box cards with Edit, Not assigned yet list. Old settings show via `boxesFromLegacy` until the first save. Started boxes (from `completedMatchDrafts` / played) lock rounds, method and type. A Manual save opens the room (`onOpenRoom(roundKey)`).
- Home: one card per box (`MatchSelectionBoard` gets optional `title`, e.g. "Rounds 1 & 2").
- [ ] Mobile tests + typecheck pass; simulator: create a 2-round Response box and a Manual box and run both.
