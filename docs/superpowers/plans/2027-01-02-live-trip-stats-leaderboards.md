# Live Trip Stats + Stat Leaderboards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trip Stats count scores as they are entered (LIVE until submitted) everywhere Stats shows, with many more this-trip stats, and every stat opens a full ranked leaderboard.

**Architecture:** New counts go into the stats truth (`lib/platform/stats/`). Readers hand Stats a second, "live" set of rounds (submitted + in progress, each in-progress round flagged `live: true`) next to the untouched submitted set. `tripInsights.ts` ranks everyone (and every hole / stretch / round) from that set. A new `StatBoard` slide-up shows any ranking in the Records leaderboard look. No new requests: every screen uses the data and refresh it already has.

**Tech Stack:** TypeScript, React Native (Expo) in `mobile/`, Next.js components for website/TV, `node:test` via `tsx --test`.

**Spec:** `docs/superpowers/specs/2027-01-02-live-trip-stats-leaderboards-design.md`

## Global Constraints

- Numbers are counted ONLY in `lib/platform/stats/`; `tripInsights.ts` / `tvStatsLeaders.ts` pick, rank and round; screens only show.
- Predict, results, Records, the player card's Trip Average / Trip Low keep using submitted cards only (`TripStatsView.players`, `.trip`, `.rounds` unchanged in meaning).
- No new `fetch` / `apiRaw` / timers / intervals anywhere in this work.
- Per-round averages use real 18s only; `roundInProgress` is NOT used for trip numbers.
- Birdies = exactly birdies; "Birdies or Better" = combined; eagle keeps a birdie streak.
- No minimum plays for holes / stretches (owner 2027-01-02 "A"); every hole / stretch row shows its plays count. Existing per-player minimums in `playerStats` stay.
- UI rules: Spectral (`fonts.*`), 16px gutter (`gutter`), "E" for even (`toPar` helpers), no dot separators, short course names (`courseDisplayName`), Sheet close = X (`SlideUp`), fixed layout (placeholders "—" before numbers).
- LIVE tag red = `colors.tripLive`. Maroon mod: every new style goes through `useTripColors()` like `TripStats.tsx` (`defaultStyles` / `modStyles`).
- Shared-ball rounds never make cards (existing `ownBall`).
- No commits: the owner asks for commits (many other sessions' changes are uncommitted in this tree). Leave work uncommitted.
- Don't touch scoring-engine files or `mobile/src/app/trips/[id].tsx` outside the `tripStats` memo (another session edits them).

## Review Focus

- A full 18 that nobody submitted: counts in live Stats with LIVE, but must NOT set Trip Low on the player card → Task 3 test `liveTripStats keeps the submitted set unchanged`.
- A card with holes 1–5 scored and the rest blank (mid-round): streaks stop at the blank, no per-round average, front 9 not set → Task 1 tests.
- Shotgun start (group starts on hole 10): streaks follow play order (card order), front/back 9 go by hole number → Task 1 test `front and back nine go by hole number on a shotgun card`.
- Everyone tied (e.g. 0 eagles each): board shows "T1" for all, no crash; a stat with no players yet shows "—" rows → Task 4 test + Task 5 empty state.
- Round with no pars yet (course not set): left out, not counted against par 0 → existing statsFor rule; Task 3 test `live rounds skip a round with no pars`.

---

### Task 1: New counts in the stats truth

**Files:**
- Modify: `lib/platform/stats/count.ts` (the `Stats` interface + `statsFor`)
- Modify: `lib/platform/stats/definitions.ts` (labels + meanings)
- Test: `lib/platform/stats/stats.test.ts`

**Interfaces:**
- Produces on `Stats`:
  - `parStreak: number` — longest run in one card (play order) of holes par or better; a blank hole ends it.
  - `onePuttStreak: number` — longest run in one card of holes with exactly 1 putt; a hole with no putts ends it.
  - `bests: { high18: number | null; front9: number | null; back9: number | null; birdiesInRound: number | null; fewestPutts: number | null; fairwaysInRound: number | null; greensInRound: number | null }`
    - `high18`: highest total over real 18s (low stays `low18`).
    - `front9` / `back9`: lowest strokes over holes numbered 1–9 / 10–18 of an 18-hole card where all nine are scored (by hole number, any play order).
    - `birdiesInRound`: most Birdies or Better on one card (any card with a scored hole).
    - `fewestPutts`: fewest total putts on a real 18 with putts on every hole.
    - `fairwaysInRound` / `greensInRound`: most `center` fairways / `gir === true` on one card.
- `STAT_DEFINITIONS` gains `parStreak` ("Par or Better Streak"), `onePuttStreak` ("One-Putt Streak"), `high18` ("High Round"), `front9` ("Best Front 9"), `back9` ("Best Back 9"), `birdiesInRound` ("Most Birdies or Better in a Round"), `fewestPutts` ("Fewest Putts in a Round"), `fairwaysInRound` ("Most Fairways in a Round"), `greensInRound` ("Most Greens in a Round"), each with a one-line meaning matching the rule above.

- [ ] **Step 1: Write failing tests** in `stats.test.ts` using the file's `hole` / `card` / `level` helpers:
  - `par streak and one-putt streak run inside one card and stop at a blank`: `level({ 5: { strokes: 5 } })` → `parStreak === 13` (holes 6–18); a card with holes 1–5 at par, 6 blank, 7–8 at par → `parStreak === 5`; `level({ 3: { putts: 1 }, 4: { putts: 1 }, 5: { putts: 1 } })` → `onePuttStreak === 3`.
  - `one-round bests`: two submitted cards, `level()` (72, 36 putts, 14 fw, 18 gir) and `level({ 1: { strokes: 3 }, 2: { strokes: 6 } })` → `bests.high18 === 73`, `low18 === 72`, `front9 === 36` (card1 front), `back9 === 36`, `birdiesInRound === 1`, `fewestPutts === 36`, `fairwaysInRound === 14`, `greensInRound === 18`.
  - `front and back nine go by hole number on a shotgun card`: a card whose `holes` array starts at n=10 (order 10..18,1..9), all par → `front9 === 36`, `back9 === 36`.
  - `a half card sets no 18-hole bests`: holes 1–5 scored only → `bests.high18 === null`, `front9 === null`, `fewestPutts === null`, `birdiesInRound` counts its holes (0 → `0`), `parStreak === 5`.
  - `nothing counted = null bests and zero streaks`: `statsFor([])` → all `bests.*` null, `parStreak === 0`, `onePuttStreak === 0`.
- [ ] **Step 2: Run, expect FAIL:** `npx tsx --test lib/platform/stats/stats.test.ts`
- [ ] **Step 3: Implement** in `statsFor` over `counted` cards, reusing `scored`, `realEighteen`, `isParOrBetter`, `isBirdieOrBetter`. Streak loops mirror the existing `birdieStreak` loop (walk `card.holes` in order; any hole failing the test, including blank, resets). Add the definitions.
- [ ] **Step 4: Run, expect PASS:** `npx tsx --test lib/platform/stats/stats.test.ts lib/platform/stats/disagreements.test.ts`

### Task 2: Hole, stretch and round tables into the truth

**Files:**
- Create: `lib/platform/stats/tables.ts`
- Modify: `lib/platform/stats/types.ts` (`StatCard` gains optional `course?: string`)
- Test: `lib/platform/stats/tables.test.ts`

**Interfaces:**
- `export interface HoleRow { course: string; hole: number; par: number; plays: number; avgToPar: number; birdies: number; bogeys: number }` — `birdies` = Birdies or Better count, `bogeys` = bogey or worse count (same as today's `HoleStat`).
- `export interface StretchRow { course: string; from: number; to: number; plays: number; avgToPar: number }` — 3 consecutive hole numbers (n, n+1, n+2) all scored on one card.
- `export function holeTable(cards: StatCard[], options?: StatsOptions): HoleRow[]` — grouped by `course` + hole number; cards without `course` or with a no-par scored hole are skipped (same `counted` rule as `statsFor`, honoring `includeInProgress`). Unsorted.
- `export function stretchTable(cards: StatCard[], options?: StatsOptions): StretchRow[]`
- `avgToPar` left unrounded here (views round).

- [ ] **Step 1: Failing tests** in `tables.test.ts`: two cards on course "Pines" (hole 1: 5 and 3 on a par 4) → hole 1 row `{ plays: 2, avgToPar: 0, birdies: 1, bogeys: 1 }`; a card with `submitted: false` is skipped without `includeInProgress` and counted with it; a card with no `course` is skipped; stretch 1–3 on `level()` cards → `avgToPar === 0, plays === 2`; a card with hole 2 blank yields no 1–3 or 2–4 stretch.
- [ ] **Step 2: Run, expect FAIL:** `npx tsx --test lib/platform/stats/tables.test.ts`
- [ ] **Step 3: Implement** (move the maps from `tripInsights.courseInsights` lines ~40–65 here, keyed by `card.course`, using hole numbers `h.n`).
- [ ] **Step 4: Run, expect PASS** (same command + `lib/platform/stats/stats.test.ts`).

### Task 3: Live rounds from the readers

**Files:**
- Modify: `lib/platform/tripInsights.ts` (`TripRound` gains `live?: true`; `statCard` passes `submitted: !round.live` and `course: round.course.name`; every `statsFor(... statCard ...)` call in this file passes `includeInProgress: true`)
- Modify: `lib/platform/tvStatsLeaders.ts:50` (same `includeInProgress: true`)
- Modify: `lib/platform/liveTripStats.ts`
- Modify: `lib/platform/tapInStats.ts`
- Modify: `components/platform/GolfTripStats.tsx:10` and `mobile/src/components/trips/TripStats.tsx:20` (`TripStatsView` type)
- Modify: `mobile/src/app/trips/[id].tsx` `tripStats` memo only (pass through; no other change)
- Test: `lib/platform/liveTripStats.test.ts`, `lib/platform/tapInStats.test.ts`

**Interfaces:**
- `TripStatsView` (both copies) gains `live?: { players: (TripStatsRow & { name: string })[]; trip: TripStatsTotals | null; rounds: TripRound[] }` — the same shape built from submitted + in-progress cards. Absent = fall back to the top-level fields.
- `liveTripStats(...)` return gains `live` (same signature otherwise). In-progress card = player in a group, not submitted, own entries with ≥1 stroke; `PlayerRound.status: "in_progress"`-style is not needed—set `live: true` on the round object. `live.players` / `live.trip` come from `tripStats(liveRoundsAll, tripId)`.
- `tapInStats(trip)` return gains `live`: for the round being watched, every member with ≥1 own stroke (partial allowed, holes with a stroke only), `live: true` when not submitted. Keep the existing top-level result exactly as today.
- `export const statsShown = (view: TripStatsView) => view.live ?? view` next to each `TripStatsView` type (mobile `TripStats.tsx`, website `GolfTripStats.tsx`).

- [ ] **Step 1: Failing tests** in `liveTripStats.test.ts` using the file's `round` / `entries` helpers:
  - `live rounds add unsubmitted cards with live: true`: Ann submitted 18, Ben open (`open: ["b"]`) 7 holes → `view.rounds` has only Ann; `view.live.rounds` has Ann (no `live`) and Ben (`live: true`, 7 holes).
  - `liveTripStats keeps the submitted set unchanged`: Ben open with a full 18 of 3s → `view.players` Ben `rounds === 0`; `view.rounds` has no Ben card (so Trip Low can't pick it); `view.live.players` Ben `scoringAvg === 54`.
  - `live rounds skip a round with no pars`: `pars: { pars: [] }` → Ben's live round absent or left out by `statsFor` (assert `view.live.players` Ben `rounds === 0`).
  - `tapInStats.test.ts`: `live stats include the watched round's partial cards`: one submitted 18 + one open 4-hole card → top-level `rounds.length === 1`, `live.rounds.length === 2`, open one `live === true`.
- [ ] **Step 2: Run, expect FAIL:** `npx tsx --test lib/platform/liveTripStats.test.ts lib/platform/tapInStats.test.ts`
- [ ] **Step 3: Implement** as above; in `[id].tsx` the memo already spreads `liveTripStats(...)`, so `live` flows with no edit unless the type needs it.
- [ ] **Step 4: Run, expect PASS:** `npm test` (whole web suite; all existing tests still pass, esp. `tripInsights.test.ts`, `tripStats.test.ts`, `tvStatsLeaders` tests).

### Task 4: Rankings for every stat

**Files:**
- Modify: `lib/platform/tripInsights.ts`
- Test: `lib/platform/tripInsights.test.ts`

**Interfaces:**
- `PlayerStat` becomes `{ id; label; detail; unit: "toPar" | "pct" | "num" | "count" | "strokes"; group: StatGroup; ranking: RankRow[] }`; `RankRow = { profileId: string; name: string; value: number; live: boolean }` (`live` = any of that player's counted rounds has `live`). `count` shows a whole number, `strokes` a whole score.
- `export type StatGroup = "Rates" | "Totals" | "Streaks" | "One Round"`; `PLAYER_STAT_DEFS` entries gain `group`. Existing 13 = `"Rates"`. New, label from `STAT_DEFINITIONS` where one exists:
  - Totals (`count`, higher better unless noted): `birdiesOrBetterTotal`, `birdiesTotal` (mix.birdies), `eaglesTotal`, `parsTotal` (mix.pars), `bogeysTotal` (lower better), `doublesTotal` (lower better), `onePuttsTotal`, `threePuttsTotal` (lower better), `fairwaysTotal`, `greensTotal`, `scramblesTotal` (scrambling.made), `holesPlayed`, `toParSoFar` (`toPar` unit, stats.toPar, lower better).
  - Streaks (`count`, higher): `birdieStreak` (birdieStreak.holes), `parStreak`, `onePuttStreak`.
  - One Round (`strokes` / `count`): `low18` (lower), `high18` (higher = "worst", still ranked high→low), `front9` (lower), `back9` (lower), `birdiesInRound`, `fewestPutts` (lower), `fairwaysInRound`, `greensInRound`.
  - A player with a null value is left off that ranking; a count of 0 stays on (ranked last / first as the direction says).
- `CourseInsights` gains `holes: HoleStat[]` (all, hardest first), `stretches: StretchStat[]` (hardest first), `rounds: RoundHighlight[]` (every full-18 player round, best first, `RoundHighlight` gains `live: boolean` and `roundNumber?: number`). `HoleStat` / `StretchStat` built from Task 2 tables, rounded with `round2`. The existing single picks (`hardestHole` etc.) read from these lists.

- [ ] **Step 1: Failing tests** in `tripInsights.test.ts`:
  - `every hole is listed hardest first with plays`: 2 players on one course → `courseInsights(...).holes.length === 18`, `holes[0].avgToPar >= holes[17].avgToPar`, `holes[0].plays === 2`.
  - `pars total ranks everyone most to fewest`: Ann 18 pars, Ben 16 pars → ranking `[Ann 18, Ben 16]`, both `live === false`.
  - `a live round marks its player live`: Ben's round `live: true` → his `RankRow.live === true`.
  - `zero counts stay on the board`: nobody eagled → `eaglesTotal` ranking has both at 0.
  - `rounds board lists every full 18 best first`: 3 rounds → `rounds.length === 3`, ascending `toPar`.
- [ ] **Step 2: Run, expect FAIL:** `npx tsx --test lib/platform/tripInsights.test.ts`
- [ ] **Step 3: Implement.** `playerStats` keeps today's minimum-sample rules for the Rates group; Totals / Streaks / One Round have no minimum. Tie order: value, then name.
- [ ] **Step 4: Run, expect PASS:** `npm test`

### Task 5: StatBoard leaderboard page (app)

**Files:**
- Create: `mobile/src/components/trips/StatBoard.tsx`
- Modify: `mobile/src/components/trips/TripStatDetail.tsx` (export the `RoundCard` + hole-plays body so StatBoard can drop them under a row, or open `TripStatDetail` on row tap)
- Create: `mobile/src/lib/statBoardRows.ts` (pure row builder)
- Test: `mobile/src/lib/statBoardRows.test.ts`

**Interfaces:**
- `export type BoardRow = { key: string; title: string; sub?: string; /** the number, for placeLabels */ n: number; value: string; live: boolean; open?: StatDetail }`
- `export function statBoardRows(kind: "player", stat: PlayerStat): BoardRow[]`, `(kind: "holes", holes: HoleStat[], order: "hard" | "easy" | "birdies" | "bogeys")`, `(kind: "stretches", list: StretchStat[], order: "hard" | "easy")`, `(kind: "rounds", list: RoundHighlight[], order: "best" | "worst")` — pure. Hole rows: title `"<short course> #<n>"`, sub `"Par <p>  <plays> played"`, value to-par with 2 decimals ("E" at 0), `open` = that hole's `StatDetail`. Player rows: title name, value via `value(unit, n)` (extend for `count` / `strokes`). Birdie/bogey orders sort by rate then count (today's `mostBirdied` rule) and show `"<n> of <plays>"`.
- `export function StatBoard({ title, rows, onClose }: { title: string; rows: BoardRow[]; onClose: () => void })` — `SlideUp`, header POS · PLAYER (or HOLE / STRETCH / ROUND) · STAT, places from `placeLabels` (import from `@/lib/platform/tripRecords/groups`, on `rows.map((r) => ({ value: r.n }))`), red `LIVE` chip (`colors.tripLive`) beside a live row's title, tap a row with `open` → `TripStatDetail` over it. Look copies `TripRecords.tsx` `RecordDetail` styles (`lbHead`, `lbRow`, `lbRankChip`, `lbValue`).

- [ ] **Step 1: Failing tests** in `statBoardRows.test.ts`: hole rows hardest first with sub `"Par 4  2 played"` and value `"+0.50"`; an all-tied player stat gives places all `"T1"` (via `placeLabels` on the numbers); a live player row has `live: true`; empty stat → `[]`.
- [ ] **Step 2: Run, expect FAIL:** `cd mobile && npx tsx --test src/lib/statBoardRows.test.ts`
- [ ] **Step 3: Implement** `statBoardRows` then the `StatBoard` component.
- [ ] **Step 4: Run, expect PASS** + `cd mobile && npm run typecheck`

### Task 6: Stats tab wiring (app, covers Watch too)

**Files:**
- Modify: `mobile/src/components/trips/TripStats.tsx`

**Interfaces:** consumes `statsShown`, `playerStats` (with `group`), `courseInsights` lists, `StatBoard`, `statBoardRows`.

- [ ] **Step 1:** `TripStats` reads `statsShown(given)` for `rounds`, `players`, `trip` (so the All players table and both views are live). A LIVE chip beside a player's name in the All players table when any of their rounds is live.
- [ ] **Step 2:** Individual view: one box per `StatGroup` in order Totals, Streaks, One Round, Rates (heading style `styles.heading`), each row today's leaderHead (name + best green / worst red pills). Tap a row → `StatBoard` with `statBoardRows("player", stat)`. Remove the inline expand. Before any numbers: every def listed with "—" pills (today's empty rule), grouped the same.
- [ ] **Step 3:** Course view: each tile opens `StatBoard`: Hardest hole → holes "hard", Easiest → "easy", Most birdies → "birdies", Most bogeys → "bogeys", Hardest / Easiest stretch → stretches, Best / Toughest round → rounds "best" / "worst". Row tap opens today's `TripStatDetail` (hole plays / scorecard). Tile sub-line of holes adds plays: `"<course> #<n>  <plays> played"`.
- [ ] **Step 4: Verify:** `cd mobile && npm run typecheck && npm test`; then run the app in the Expo simulator (project `run` skill / the trip simulator) on a sample trip: enter hole 1 for one player without submitting → Stats shows the player with LIVE in Totals → Pars; tap Hardest hole → 18 holes listed with plays; maroon mod trip looks right. Confirm no new requests (Metro network log / no new `apiRaw` in diff: `git diff | grep -n "apiRaw\|fetch(\|setInterval"` returns nothing new).

### Task 7: Website dashboard + TV use the live set

**Files:**
- Modify: `components/platform/GolfTripStats.tsx` (read `statsShown(stats)`)
- Modify: `components/tap-in/TvStatsLeaders.tsx` (pass `statsShown(stats).rounds` to `tvStatPairs`)

- [ ] **Step 1:** Swap reads to `statsShown`. No layout change, no new requests.
- [ ] **Step 2: Verify:** `npm test && npx tsc --noEmit -p .`; `npm run dev`, open a live trip's website dashboard Stats → numbers move after a hole entry on its normal refresh.

### Task 8: Records + docs

- [ ] **Step 1:** Update `project_specs.md` section "Live trip Stats + stat leaderboards" to BUILT (uncommitted/not phone-checked as true), and the memory file `live-trip-stats.md`.
- [ ] **Step 2: Final check:** `npm test`, `cd mobile && npm run typecheck && npm test`, `node scripts/check-app-first.mjs` all pass.
- [ ] **Owner step (two phones):** phone A enters hole 1, phone B's Stats shows it with LIVE within the normal refresh; submit → LIVE goes; Predict and the player card's Trip Average don't change until submit.
