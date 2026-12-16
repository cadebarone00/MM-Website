# Trip Home Golf Box Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the top of Trip Home ("My Day" / trip flip-clock / travel notes) with one glass golf box showing my round's course, tee time + countdown, one section per competition I'm in, and the Start Round button.

**Architecture:** A pure helper `golfBox()` in `lib/platform/golfBox.ts` turns the data Trip Home already has (the trip board, schedule, setup, my tee times) into a `GolfBox` view; `tripHomeView` adds it as `view.golf`. A new component `TripGolfBox` draws it with the Golf tab match box's styling (`LiftedBox glass`, corner 22, the match box's stacked names) and is placed in the Big Board hero spot.

**Tech Stack:** TypeScript, Expo / React Native (mobile/), node:test via `tsx --test`.

**Spec:** `project_specs.md` → "## Feature: Trip Home — the golf box at the top (owner request 2026-12-16)".

## Global Constraints

- **Side:** App (mobile/). Shared logic in lib/platform. No SQL, no server change.
- Never join pieces of info with "·" anywhere the player sees (owner rule 2026-12-16).
- Look = the Golf tab match boxes: `LiftedBox glass corner={22}` (MATCH_GLASS_CORNER), names per side stacked one on top of the other (as `MatchCardHalf` draws them), no "&".
- Individual line text exactly: `Round {n}/{N} of {indi type} Comp` (e.g. "Round 2/4 of Stroke Play Comp", "Round 1/3 of Stableford Comp").
- Countdown sits right under the tee time (top right), not as big centered tiles.
- Maroon Masters gets the same box via `useTripColors()` / `defaultStyles` vs `modStyles` (existing pattern).
- Golf terms: even par is "E".
- No commits: the owner commits in batches. Leave changes uncommitted.

## Review Focus

- Two competitions in one round (Fourball match + Stroke Play indi, same tee time) → both sections show, one tee time, one countdown.
- Rounds taken out of the competition (`compRounds[key] === false`) → no comp sections for that round, and they don't count in N.
- Player not on today's tee sheet but playing tomorrow → box shows tomorrow's round with a days countdown, no Start Round button.
- Tee time not set → "TEE TIME" shows "TBD" and no countdown (never a countdown to midnight).
- Countdown hits zero before the organizer starts → shows "Teeing off" (never negative), button still "Waiting for the organizer to start".

---

### Task 1: `golfBox()` pure helper

**Files:**
- Create: `lib/platform/golfBox.ts`
- Test: `lib/platform/golfBox.test.ts`

**Interfaces:**
- Consumes: `MySnapshotInput` (lib/platform/mySnapshot.ts), `roundCompParts(values, key)` (lib/platform/tripTeeSheet.ts), `tripSchedule(values, basis).slots` (`{ number, key }`, lib/platform/tripScheduleView.ts), `normalizeCompetitor`, `matchScoring` (golfTripPreviewFixture.ts), `pairingStatus` logic as used in `matchSnapshot` (mySnapshot.ts; reuse, do not copy — export what you need from mySnapshot.ts).
- Produces:

```ts
export type GolfBoxSection =
  | { kind: "match"; title: string; mine: string[]; theirs: string[]; main: string; sub: string; lead: "me" | "them" | null; mySide: 0 | 1; matchIndex: number }
  | { kind: "team"; title: string; team: string }
  | { kind: "indi"; line: string; main: string; sub: string };
export type GolfBox = {
  state: "today" | "next" | "none";
  round: number | null; course: string;
  /** "YYYY-MM-DD" of the round. */ date: string | null;
  /** "HH:mm" or null (TBD). */ teeTime: string | null;
  phase: "before" | "live" | "final";
  sections: GolfBoxSection[];
};
export type GolfBoxInput = MySnapshotInput & { values: Record<string, unknown>; basis: SetupBasis };
export function golfBox(input: GolfBoxInput): GolfBox;
```

Rules (from the spec): pick today's round I'm in (live first, else before, else today's final — finals stay until midnight because "today" is the date); else the next round after today I'm on the tee sheet for or have a match in (`state: "next"`); else `{ state: "none", sections: [] }`. Sections in order: match (or team when the team comp is on but I have no pairing: `title` = team format upper-cased + no "MATCH", `team` = my team name), then indi. Match `title` = `${team format} MATCH` upper-cased (e.g. "FOURBALL MATCH"); `mine`/`theirs` = full player names, one per entry. `main`/`sub` = the same values `matchSnapshot` gives today (tee time text before, "2 UP"/"THRU 11" live, "WON"/"3&2" final). Indi section only when `roundCompParts(...).indi` is set and the round isn't out; `n` = this round's place among in-comp slots, `N` = count of in-comp slots; `main`/`sub` = my score to par / "THRU n" or "FINAL" (blank before).

- [ ] **Step 1: Write the failing tests** in `lib/platform/golfBox.test.ts` (build inputs from `GOLF_MATCH_PREVIEW_SINGLES` + a small `values` object with `localCompetitionType`, `compFormats`, `compRounds`, like tripHome.test.ts does):
  - `"two comps same round: match then indi, one tee time"` → `box.state === "today"`, `box.sections.map(s => s.kind)` deep-equals `["match", "indi"]`, `sections[0].title === "FOURBALL MATCH"`, `sections[1].line === "Round 2/4 of Stroke Play Comp"`, `box.teeTime === "15:30"`.
  - `"stableford indi names itself"` → line `"Round 1/3 of Stableford Comp"`.
  - `"round taken out of the competition: no sections, not counted"` → with round 2 out, today's round 3 line is `"Round 2/3 of …"` and round 2's box has `sections` `[]`.
  - `"not playing today: next round"` → `state === "next"`, `round` = tomorrow's round.
  - `"nothing left"` → `state === "none"`.
  - `"tee time not set"` → `teeTime === null`.
  - `"no dots"` → `JSON.stringify(box)` does not include `"·"`.
- [ ] **Step 2: Run** `npx tsx --test lib/platform/golfBox.test.ts` → FAIL (module not found).
- [ ] **Step 3: Implement `golfBox` in `lib/platform/golfBox.ts`.**
- [ ] **Step 4: Run** `npx tsx --test lib/platform/golfBox.test.ts lib/platform/mySnapshot.test.ts` → all PASS.

### Task 2: Put it on the Home view

**Files:**
- Modify: `lib/platform/tripHome.ts` (TripHomeView type ~line 124 `mine`, builder ~line 270)
- Test: `lib/platform/tripHome.test.ts`

**Interfaces:**
- Consumes: `golfBox(input: GolfBoxInput): GolfBox` (Task 1).
- Produces: `TripHomeView.golf: GolfBox`. Keep `mine` (the match slide-up still uses it).

- [ ] **Step 1: Failing test** in tripHome.test.ts: `"Home view carries the golf box"` → `tripHomeView(...)` (reuse the file's existing fixture call) has `view.golf.state` in `["today", "next", "none"]` and `Array.isArray(view.golf.sections)`.
- [ ] **Step 2: Run** `npx tsx --test lib/platform/tripHome.test.ts` → FAIL.
- [ ] **Step 3: Add `golf: golfBox({ ...the same input mySnapshot gets, values: setup, basis: data.setupSnapshot.basis })`** next to `mine`.
- [ ] **Step 4: Run** `npm test` → PASS (no new failures vs before; note any pre-existing failures in the report).

### Task 3: `TripGolfBox` component + Trip Home wiring

**Files:**
- Create: `mobile/src/components/trips/TripGolfBox.tsx`
- Modify: `mobile/src/components/trips/TripGolf.tsx` (export `MatchCardHalf` and `MATCH_GLASS_CORNER`)
- Modify: `mobile/src/components/trips/TripHome.tsx` (BigBoard hero, ~line 186; `matchOpen` state ~line 68)

**Interfaces:**
- Consumes: `GolfBox` (Task 1), `view.golf` (Task 2), `LiftedBox` (`glass`, `corner`, `glow`), `MatchCardHalf`, `countdownParts(target, now)` (momNotifications.ts), `teeTimeLabel` (golfTab.ts), `myGlow`-style glow: my team's color, left corner.
- Produces:

```tsx
export function TripGolfBox({ box, paint, startRound, startReady, onStartRound, scoringRound, onOpenScoring, onOpenMatch }: {
  box: GolfBox; paint?: [TeamPaint, TeamPaint];
  startRound: number | null; startReady: boolean; onStartRound?: () => void;
  scoringRound: number | null; onOpenScoring?: () => void;
  onOpenMatch: (round: number, matchIndex: number) => void;
}): JSX.Element
```

Layout top to bottom: header row — left `ROUND n` (caps label) over the course (Spectral bold); right `TEE TIME` over the time (or "TBD"), countdown right under it ("2d 4h" when ≥1 day, else "2:14:33", "Teeing off" at/after zero, nothing when TBD or not `before`; ticks every second). Then each section with a hairline above it: match = title caps label, then a row of `MatchCardHalf` mine (left), status `main`/`sub` in the middle, `MatchCardHalf` theirs (right), tap → `onOpenMatch`; team = title + team name; indi = the `line` + `main`/`sub` on the right. Then the button row, `state === "today"` only: `scoringRound === box.round` → "Open Scorecard"; `startReady && startRound === box.round` → gold "Start Round" (`onStartRound`); `phase === "before"` → grey disabled "Start Round" + "Waiting for the organizer to start" under it; live/final without scoring → no button. `state === "none"` → the same box with "No rounds scheduled yet". No "·" anywhere.

- [ ] **Step 1: Build `TripGolfBox.tsx`** with styles via `createStyles(colors)` + `defaultStyles` / `modStyles` like TripHome.tsx.
- [ ] **Step 2: Wire it in TripHome.** BigBoard gets a `golf?: React.ReactNode` prop; when given, the hero renders it with auto height instead of `MomSection`/`MyDay` (dev/depth keeps the old path). TripHome passes `<TripGolfBox box={view.golf} … startReady={startRoundReady} …/>`; `matchOpen` becomes `{ round, matchIndex } | null` and the MatchSheet uses it instead of `mine.round`/`mine.matchIndex`.
- [ ] **Step 3: Run** `cd mobile && npx tsc --noEmit` → no errors in files this plan touched (report any others as pre-existing).
- [ ] **Step 4: Build the screen file:** `curl -s -o "$TEMP/th.js" -w "%{http_code}" "http://localhost:8081/src/components/trips/TripHome.bundle?platform=ios&dev=true&minify=false"` → `200`, and `grep -c "Waiting for the organizer to start" "$TEMP/th.js"` ≥ 1.
- [ ] **Step 5: Check in the Trip simulator (/dev/trip) on the phone (owner):** When/Round/Moment controls show before → ready → live → final; a non-golf day shows the next round; Look = Maroon Masters shows the same box. Record "not phone-checked" if the owner hasn't.
- [ ] **Step 6: Update the spec heading** in project_specs.md to "BUILT 2026-12-16 uncommitted, not phone-checked".
