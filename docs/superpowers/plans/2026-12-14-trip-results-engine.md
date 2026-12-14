# Trip Results Engine (Project 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One pure scoring engine turns every round's hole scores + the trip setup into matches, team score (points won + projected, or strokes) and a cross-round individual leaderboard; the real trip page shows it, and a new score reaches every open phone in ~1–2 s.

**Architecture:** Pure functions in `lib/platform/tripResults/` (shared by app, website, server). The server adds every played round's scores to the trip page download; the phone runs the engine (approach A) and an adapter fills the existing `GolfMatchPreview` the board / Golf tab already render. After each score save the server sends a Supabase Realtime broadcast "round N changed" (no scores in it); open phones refetch just that round.

**Tech Stack:** TypeScript, `node:test` via `tsx --test`, Next.js API routes, Supabase (service-role RPCs, Realtime broadcast `httpSend`), Expo / React Native app (`mobile/`).

**Spec:** `docs/superpowers/specs/2026-12-14-trip-results-engine-design.md` (APPROVED 2026-12-14). Projects 2 (simulator timeline) and 3 (rules checker) get their own plans.

## Global Constraints

- Golf terms everywhere: even par = **E**, never 0; to par as `−3` / `+2` (use `toParLabel` from `lib/platform/teamWin.ts`).
- Engine files are pure: no I/O, no `Date.now()`, same input → same output. Server and phone call the same functions.
- Engine takes "a competition" (players, sides, rounds, rules, scores), not a trip, so Pairs / Leagues / Tourneys can use it later. Trip-specific reading lives only in `fromTrip.ts`.
- A player's own score on a hole = the entry where `scoredProfileId === enteredByProfileId === player` (same reading as the trip leaderboard today).
- Default par when a round has none confirmed: `[4,5,3,4,4,4,3,5,4,4,4,3,5,4,4,3,4,5]`.
- Own-ball formats (count for individual): `Singles`, `Fourball`, `Best Ball`, `Stroke Play`, `Stableford`, `Counting Scores`. Not: `Scramble`, `Alternate Shot`, `Chapman`, `Shamble`.
- Gross / net per round: `scoring` `"Gross"` → gross; `"Net"` → net; `"Both"` → both computed, **net decides points**.
- Won / halved match: full points / half each. Nassau: front, back, overall each pay `pointsPerMatch`.
- Imported trips, Play rounds, Pairs standings: untouched.
- Commits only with the owner's OK (repo rule); every "Commit" step means "commit if the owner has said to, else leave staged".
- Per CLAUDE.md, every reply to the owner uses What I did / What you need to do / Why / Next step, plain English.

## Review Focus

1. **Two rounds on one day** (6-round trips: R2+R3, R4+R5): the server must load both by round number, not via the "today's round" loader → tests in Tasks 6 and 7.
2. **Half-entered holes** (one player entered, partner/opponent not yet): match stops at the last hole both sides finished, never counts a hole early → test in Task 1.
3. **Shared ball with partners' entries disagreeing** (4 vs 5 on a scramble): that hole is not scored yet (same as `boardTripMatches`) → test in Task 1.
4. **Net with missing handicap data**: a round with `scoring: "Net"` but no strokes for a player → that round falls back to gross for the whole match (never mixes) → test in Task 1.
5. **Organizer edits a past round's card**: the change must reach other phones (signal + refetch of that round) → test + two-device check in Task 8.

---

## File Structure

| File | Responsibility |
|---|---|
| `lib/platform/tripResults/types.ts` | Engine input / output types, `DEFAULT_PAR`, `OWN_BALL_FORMATS` |
| `lib/platform/tripResults/holes.ts` | Reading a player's own strokes per hole from a `TripRoundScoring` |
| `lib/platform/tripResults/matches.ts` | One match's result (match play / stroke play, Nassau, gross/net, shared ball) |
| `lib/platform/tripResults/teamScore.ts` | Team points (won + projected + available) and team strokes (3 modes) |
| `lib/platform/tripResults/individual.ts` | Cross-round individual leaderboard + Not in Contention |
| `lib/platform/tripResults/index.ts` | `tripResults(input)`: runs all of the above + sit-outs |
| `lib/platform/tripResults/fromTrip.ts` | Saved trip + setup + scores → `ResultsInput` |
| `lib/platform/tripResults/preview.ts` | `TripResults` → the existing `GolfMatchPreview` the UI renders |
| `lib/platform/tripResults/fixtures.test-helpers.ts` | Test-only builders for scoring / inputs |
| `lib/platform/tripLiveSignal.ts` | Server: send "round changed" broadcast |
| `mobile/src/lib/tripLive.ts` | Phone: listen for "round changed" |
| Modified | `boardTripMatches.ts`, `teamWin.ts`, `teamPoints.ts`, `bigBoard.ts`, `golfTripPreviewFixture.ts`, `tripPageData.ts`, `tripHome.ts`, scoring routes, `mobile/src/lib/tripPage.ts`, `TripGolf.tsx`, `TripHome.tsx` |

Run one test file: `npx tsx --test lib/platform/tripResults/<file>.test.ts`. All lib tests: `npm test`. App: `cd mobile && npm run typecheck && npm test`.

---

### Task 1: Types, hole reading and one match's result

**Files:**
- Create: `lib/platform/tripResults/types.ts`, `lib/platform/tripResults/holes.ts`, `lib/platform/tripResults/matches.ts`, `lib/platform/tripResults/fixtures.test-helpers.ts`
- Test: `lib/platform/tripResults/matches.test.ts`
- Modify: `lib/platform/boardTripMatches.ts` (format its lines from `matchResult`)

**Interfaces:**
- Produces (`types.ts`):
  ```ts
  export type Side = 0 | 1;
  export type Mode = "gross" | "net";
  export const DEFAULT_PAR: number[];
  export const OWN_BALL_FORMATS: ReadonlySet<string>;
  export const SHARED_BALL_FORMATS: ReadonlySet<string>; // Scramble, Alternate Shot, Chapman
  export interface RoundRules { round: number; inCompetition: boolean; format: RoundFormat; matchType: "Match Play" | "Stroke Play";
    pointsPerMatch: number; nassau: boolean; scoring: "Gross" | "Net" | "Both"; count?: number; par: number[] }
  export interface PartResult { lead: number; thru: number; finished: boolean }   // lead > 0 = side a ahead
  export interface MatchResult { round: number; index: number; a: string[]; b: string[]; kind: "match" | "stroke"; mode: Mode;
    lead: number; thru: number; finished: boolean; text: string;
    nassau: { front: PartResult; back: PartResult; overall: PartResult } | null;
    points: [number, number]; projected: [number, number] }
  ```
- Produces (`holes.ts`): `ownStrokes(scoring: TripRoundScoring, id: string, holeCount: number): (number | null)[]`
- Produces (`matches.ts`): `matchResult(input: { rules: RoundRules; index: number; a: string[]; b: string[]; scoring: TripRoundScoring; mode: Mode; strokes: Record<string, number[]> | null; sideStrokes?: [number[], number[]] | null; startHole?: number }): MatchResult`
  - `strokes`: handicap strokes received per hole per player (net, own-ball formats); `null` = gross.
  - `sideStrokes`: shared-ball net only: each side's strokes per hole from the side's average handicap (same as `boardTripMatches` today; `fromTrip` computes it).

- [ ] **Step 1: Write the failing tests** (`matches.test.ts`, builders from `fixtures.test-helpers.ts`: `card(round, players: Record<id, (number|null)[]>)` makes a `TripRoundScoring` with one group and own entries; `rules(over?: Partial<RoundRules>)` defaults to Singles, Match Play, 1 point, Gross, no Nassau, `DEFAULT_PAR`)

  ```ts
  test("singles: 4 holes won then halves → 4&3 after 15, final, 1 point", () => {
    const a = [3,3,3,3, ...Array(14).fill(4)], b = [4,4,4,4, ...Array(14).fill(4)];
    const r = matchResult({ rules: rules(), index: 0, a: ["A"], b: ["B"], scoring: card(1, { A: a, B: b }), mode: "gross", strokes: null });
    assert.deepEqual([r.finished, r.thru, r.text, r.points], [true, 15, "4&3", [1, 0]]);
  });
  test("1 up on the last = '1 UP'; all halved = 'AS' and half points", ...);
  test("live 2 UP thru 11: no points yet, projected [1, 0]", ...); // text "2 UP", finished false
  test("half-entered hole stops the match at the last hole both finished", ...); // A has 5 holes, B has 4 → thru 4
  test("fourball: better ball of each pair decides the hole", ...); // A pair 4/6 vs B pair 5/5 → A wins hole 1
  test("scramble: partners' equal entries count; disagreeing entries stop the match", ...);
  test("stroke play match: 72 vs 74 → final, 'Won by 2', points [1, 0]; live lead 1 thru 9 → 'Leads by 1', projected [1, 0]", ...);
  test("net: B gets a stroke on hole 1 → 4 vs 5 halves", ...);
  test("net requested but a player has no strokes → whole match scored gross", ...);
  test("nassau 2 pts: front A, back B, overall halved → points [3, 3]", ...);
  test("not started → thru 0, text '', points [0,0], projected [0.5, 0.5] × points", ...);
  ```

- [ ] **Step 2: Run, verify they fail** — `npx tsx --test lib/platform/tripResults/matches.test.ts` → FAIL (module not found).

- [ ] **Step 3: Implement `types.ts`, `holes.ts`, `matches.ts`.**
  - Lift the hole loop from `boardTripMatches.ts` (start hole wrap, side score per format: shared ball = all partners' equal entry else null; others = min of the side, all entered; net: own-ball formats subtract each player's `strokes`; shared-ball formats subtract `sideStrokes`, matching "EST NET" today).
  - Match play: lead in holes; finished when 18 played or `|lead| > holes left`; text `"N&M"` / `"N UP"` / `"AS"` (final) / `"N UP"` / `"AS"` (live) / `""` (not started).
  - Stroke play: lead = (b strokes − a strokes) over holes both sides finished; finished when both have 18; text `"Won by N"` / `"Tied"` (final), `"Leads by N"` / `"All square"` (live).
  - Nassau parts: front = holes 1–9, back = 10–18, overall = 18; each part finished when its holes are all in.
  - `points`: finished parts only (win = `pointsPerMatch`, tie = half each). `projected`: every part by its current lead (0 lead = half); not-started part = half.

- [ ] **Step 4: Run, verify pass** — same command → PASS.

- [ ] **Step 5: Make `boardTripMatches` format from `matchResult`.** Keep its signature and output strings identical. Run `cd mobile && npx tsx --test src/lib/boardTripMatches.test.ts` → PASS (unchanged expectations).

- [ ] **Step 6: Commit** — `git add lib/platform/tripResults lib/platform/boardTripMatches.ts && git commit -m "Trip results: one match's result (match/stroke play, Nassau, net, shared ball)"`

---

### Task 2: Team score — points and strokes (3 modes)

**Files:**
- Create: `lib/platform/tripResults/teamScore.ts`
- Modify: `lib/platform/teamWin.ts` (new mode `"players"`), `lib/platform/savedTripSetup.ts` only if `validSetup` rejects the new value
- Test: `lib/platform/tripResults/teamScore.test.ts`

**Interfaces:**
- Consumes: `MatchResult`, `RoundRules` (Task 1); `countingResult`, `teamStrokeTotals`, `countedPerTeam`, `TeamWin` (existing).
- Produces:
  ```ts
  // teamWin.ts
  export type TeamWinBy = "points" | "strokes" | "counting" | "players";
  // TEAM_WIN_OPTIONS gains { value: "players", label: "Best Players (Trip)" }; teamWinOf accepts "players"
  // teamScore.ts
  export interface TeamScore { by: TeamWinBy;
    won: [number, number] | null; projected: [number, number] | null; available: number | null;   // points trips
    strokes: [number | null, number | null] | null; counted: number | null }                       // strokes trips
  export function teamPointsScore(matches: MatchResult[], counting: { round: number; points: [number, number]; final: boolean; available: number }[], rounds: RoundRules[]): TeamScore
  export function teamStrokesScore(win: TeamWin, teams: [string[], string[]], rounds: RoundRules[], toPar: Record<number, Record<string, number | null>>, outOfContention: Set<string>): TeamScore
  ```
  - `toPar[round][id]`: the player's to par for that round (gross or net per the round) over holes entered; `null` = no holes.

- [ ] **Step 1: Failing tests**
  ```ts
  test("points: two rounds of matches add up; available = matches × points (× 3 with Nassau)", ...);
  test("points: projected adds live matches by their current lead", ...);       // won [2,1], live 1 UP → projected [3,1]
  test("points: Counting Scores round pays its points to the lower team total; tie splits", ...);
  test("counting, count 4: −1,−1,−1,+3,+7,+10 → team E", () => {
    const s = teamStrokesScore({ by: "counting", count: 4 }, [["a","b","c","d","e","f"], ["g"]], [rules({ round: 1 })],
      { 1: { a: -1, b: -1, c: -1, d: 3, e: 7, f: 10, g: 0 } }, new Set());
    assert.equal(toParLabel(s.strokes![0]!), "E");
  });
  test("total strokes: uneven teams drop the bigger team's worst so both count the same number", ...);
  test("best players (trip), count 2: each player's trip total, team keeps its best 2 players", ...); // 3 players: −2, +1, +9 → −1
  test("best players: a Not in Contention player can't be counted", ...);
  test("rounds off for competition don't count", ...);
  ```
- [ ] **Step 2: Run, verify fail.**
- [ ] **Step 3: Implement.** Reuse `countingResult` / `teamStrokeTotals` / `countedPerTeam` for `strokes` and `counting` (same math as server `teamStrokeRounds`); new `players` mode = sum each player's `toPar` over in-competition rounds, sort, keep best `min(count, smaller team size)`. Points trips: `strokes: null`; strokes trips: `won/projected/available: null`.
- [ ] **Step 4: Run, verify pass;** also `npx tsx --test lib/platform/teamWin.test.ts` → PASS.
- [ ] **Step 5: Commit** — `"Trip results: team points (won + projected) and team strokes incl. best players across the trip"`

---

### Task 3: Individual leaderboard

**Files:**
- Create: `lib/platform/tripResults/individual.ts`
- Test: `lib/platform/tripResults/individual.test.ts`

**Interfaces:**
- Consumes: `RoundRules`, `ownStrokes`, `OWN_BALL_FORMATS`.
- Produces:
  ```ts
  export interface IndividualRow { id: string; position: string; inContention: boolean;
    gross: number | null; net: number | null; points: number | null;        // trip totals (to par / Stableford points)
    todayGross: number | null; todayNet: number | null; todayPoints: number | null; thru: string; rounds: number }
  export function individualBoard(input: { players: string[]; rounds: RoundRules[]; scores: Record<number, TripRoundScoring>;
    strokes: Record<number, Record<string, number[]>>; kind: "Stroke Play" | "Stableford"; liveRound: number | null }): IndividualRow[]
  export function outOfContention(players: string[], rounds: RoundRules[], scores: Record<number, TripRoundScoring>): Set<string>
  ```
- [ ] **Step 1: Failing tests**
  ```ts
  test("only own-ball rounds count: a Scramble round adds nothing", ...);
  test("stroke play: lowest to par first; ties share 'T2'", ...);          // positions ["1","T2","T2","4"]
  test("stableford: most points first (bogey 1, par 2, birdie 3, eagle 4, double+ 0)", ...);
  test("today + thru come from the live round ('Thru 7'), 'F' when finished", ...);
  test("missing a counted round that has groups → Not in Contention, listed last, position ''", ...);
  test("no holes yet → position '—' after players with scores", ...);
  test("net totals use the round's strokes; rounds without strokes give net = gross", ...);
  ```
- [ ] **Step 2: Run, verify fail.**
- [ ] **Step 3: Implement.** Counted rounds = `inCompetition && OWN_BALL_FORMATS.has(format)`. A player is out of contention when a counted round has groups and they're in none of them. Rank in-contention rows by `gross` for Stroke Play and by `points` (most first) for Stableford; the UI's existing GROSS / NET switch re-ranks by `net` through `rankLeaderboard`.
- [ ] **Step 4: Run, verify pass.**
- [ ] **Step 5: Commit** — `"Trip results: individual leaderboard across own-ball rounds + Not in Contention"`

---

### Task 4: `tripResults` + sit-outs

**Files:**
- Create: `lib/platform/tripResults/index.ts`
- Test: `lib/platform/tripResults/index.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface ResultsInput { players: string[]; teams: [string[], string[]] | null; rounds: RoundRules[];
    matches: Record<number, { a: string[]; b: string[] }[]>; scores: Record<number, TripRoundScoring>;
    strokes: Record<number, Record<string, number[]>>; teamWin: TeamWin; individual: "Stroke Play" | "Stableford" | null; liveRound: number | null }
  export interface TripResults { matches: MatchResult[]; sitOuts: { round: number; team: Side; ids: string[] }[];
    team: TeamScore | null; individual: IndividualRow[] }
  export function tripResults(input: ResultsInput): TripResults
  ```
- [ ] **Step 1: Failing tests**
  ```ts
  test("6 v 5 singles: 5 matches, sitOuts = 1 Maroon player for that round", ...);
  test("6 v 5 fourball (2 matches): 2 Maroon + 1 White sit out", ...);
  test("Both net and gross on a 'Both' round: two MatchResults per match, net decides team points", ...);
  test("no teams → team null; individual null → individual []", ...);
  test("whole trip: 3 rounds (Fourball, Scramble, Singles) → points add, scramble round absent from individual", ...);
  ```
- [ ] **Step 2–4:** fail → implement (per round: skip `inCompetition === false`; Counting Scores rounds via `countingResult`; matches via `matchResult` in each mode the round scores; strokes per mode — net needs `strokes[round]` for all match players else gross only) → pass.
- [ ] **Step 5: Commit** — `"Trip results: whole-trip engine with sit-outs"`

---

### Task 5: Reading a saved trip + the board adapter

**Files:**
- Create: `lib/platform/tripResults/fromTrip.ts`, `lib/platform/tripResults/preview.ts`
- Modify: `lib/platform/golfTripPreviewFixture.ts` (`GolfMatchPreview` gets `teamResult?: TeamScore; sitOuts?: TripResults["sitOuts"]`; `GolfLeaderboardEntry` gets `inContention?: boolean`), `lib/platform/teamPoints.ts`, `lib/platform/bigBoard.ts`
- Test: `lib/platform/tripResults/fromTrip.test.ts`, `lib/platform/tripResults/preview.test.ts`, existing `teamPoints.test.ts`, `bigBoard.test.ts`

**Interfaces:**
- Consumes: `tripSchedule`, `tripRoundMatches`, `memberPlaceIds`, `selectionTeamsFrom`, `teamWinOf`, `courseHandicap`, `strokesReceived`, `BoardNetInputs`.
- Produces:
  ```ts
  export function resultsInputFromTrip(trip: SavedGolfTrip, setup: TripSetupSnapshot, scores: TripRoundScoring[], net: Record<number, BoardNetInputs>, liveRound: number | null): ResultsInput
  export function tripResultsPreview(base: GolfMatchPreview, results: TripResults, people: Map<string, { name: string; avatarUrl: string | null; username: string | null }>): GolfMatchPreview
  // teamPoints(source): when source.teamResult?.by === "points" → { points: won, available, projected }
  export interface TeamPoints { points: [number, number]; available: number; projected?: [number, number] }
  // BigBoardScore team kinds gain projected?: [number, number]
  ```
- [ ] **Step 1: Failing tests**
  ```ts
  test("fromTrip: compFormats / compRounds / teeMatches / submittedTeams become RoundRules, teams and matches by profile id", ...);
  test("fromTrip: net strokes come from BoardNetInputs via courseHandicap + strokesReceived", ...);
  test("preview: matches become GolfMatchPairing with round, gross/net standings, result on final, golfers' thru", ...);
  test("preview: leaderboard rows use toParLabel ('E', '−3', '+2'), Not in Contention rows last with inContention false", ...);
  test("teamPoints returns the engine's won / available / projected when teamResult is set", ...);
  test("bigBoardScore carries projected", ...);
  ```
- [ ] **Step 2–4:** fail → implement → pass. Run `npx tsx --test lib/platform/teamPoints.test.ts lib/platform/bigBoard.test.ts` → existing tests still PASS (they have no `teamResult`).
- [ ] **Step 5: Commit** — `"Trip results: read saved trips and fill the board's match/leaderboard data"`

---

### Task 6: Server sends every played round

**Files:**
- Modify: `lib/platform/tripPageData.ts`, `app/api/app/golf-trips/[tripId]/route.ts`
- Test: `lib/platform/tripPageDataPlayed.test.ts` (pure helper only)

**Interfaces:**
- Produces:
  - `TripPageData` live variant gains `played?: TripRoundScoring[]; netInputs?: Record<number, BoardNetInputs>`.
  - `export function roundsToLoad(rounds: SavedGolfTrip["rounds"], today: string, liveRound: number | null): number[]` (pure): every round with `playDate <= today` except the live one, ascending.
  - `loadTripPageData(tripId, askedRound?, opts?: { played?: boolean })`: `played !== false` → loads each via `getTripRoundScoring(profileId, tripId, n)` (**not** `loadPlayedTripRound`, which routes today's to the live loader); `netInputs` always (via `boardTripNetInputs`).
  - Route: `?played=skip` → `opts.played = false`.
- [ ] **Step 1: Failing test:** `roundsToLoad` with 6 rounds over 4 days, today = day 2, live round 3 → `[1, 2]`; today = day 3 no live → `[1,2,3,4,5]`.
- [ ] **Step 2–4:** fail → implement → pass. Then `npx tsc --noEmit -p .` → no new errors.
- [ ] **Step 5: Commit** — `"Trip page download carries every played round's scores"`

---

### Task 7: Trip page shows it (Home board, Golf tab)

**Files:**
- Modify: `lib/platform/tripHome.ts` (`TripHomeData` gets `played?`, `netInputs?`; `tripGolfView` runs `tripResults` and returns `tripResultsPreview(...)` as `match`), `mobile/src/components/trips/TripGolf.tsx`, `mobile/src/components/trips/TripHome.tsx`, `mobile/src/app/trips/[id].tsx` (pass through)
- Test: `lib/platform/tripHome.test.ts` (add cases)

- [ ] **Step 1: Failing tests** (pure, on `tripHomeView`):
  ```ts
  test("a points trip mid-round 2 shows round 1's final matches, round 2's live matches, won + projected", ...);
  test("individual board totals rounds 1–2, today = round 2, thru from round 2", ...);
  test("two rounds today: round 2 final and round 3 live both counted", ...);
  ```
- [ ] **Step 2–4:** fail → implement → pass.
- [ ] **Step 5: UI** (follow existing looks, no new styles beyond these):
  - Team box / Home board: under the score, `Projected 12–10` (Barlow caps label, Spectral numbers) only while any match is live.
  - Golf tab leaderboard: rows with `inContention === false` go under a header **NOT IN CONTENTION**.
  - Golf tab Matches, per round with sit-outs: one line `"1 Maroon player sits out"` / `"2 Maroon and 1 White sit out"` above that round's matches.
  - Then `cd mobile && npm run typecheck && npm test` → PASS.
- [ ] **Step 6: Commit** — `"Trip page shows real matches, team score with projected, and the trip leaderboard"`

---

### Task 8: Live signal

**Files:**
- Create: `lib/platform/tripLiveSignal.ts`, `mobile/src/lib/tripLive.ts`
- Modify: `app/api/golf-trips/[tripId]/scoring/route.ts` (both save branches), `.../scoring/organizer/route.ts`, `.../scoring/submit/route.ts`, `mobile/src/lib/tripPage.ts`
- Test: `lib/platform/tripLiveSignal.test.ts`, `mobile/src/lib/tripLive.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export const tripChannel = (tripId: string) => `trip-scores:${tripId}`;
  export function roundChangedMessage(round: number): { event: "round"; payload: { round: number } };   // pure
  export function notifyRoundChanged(tripId: string, round: number): void;  // service-role client .channel(tripChannel(id)).httpSend("round", { round }); never throws, never awaited by the route
  // mobile
  export function mergePlayed(played: TripRoundScoring[], fresh: TripRoundScoring): TripRoundScoring[];  // pure: replace by roundNumber, keep order
  export function useRoundChanged(tripId: string | null, onRound: (round: number) => void): void;     // supabase.channel(...).on("broadcast", { event: "round" }, ...)
  ```
- [ ] **Step 1: Failing tests:** `roundChangedMessage(4)` → `{ event: "round", payload: { round: 4 } }`; `mergePlayed` replaces round 2 and keeps `[1,2,3]` order; payload carries no scores (assert keys are exactly `["round"]`).
- [ ] **Step 2–4:** fail → implement → pass.
- [ ] **Step 5: Wire it.**
  - Routes: after each successful save, `notifyRoundChanged(tripId, saved.scoring.roundNumber)` next to `pushHighlights(...)`.
  - `useTripPage`: first load full; the 20-second reload uses `?played=skip` and keeps the last `played`; on `useRoundChanged`: live round → reload with `played=skip`; any other round → `GET /api/golf-trips/<id>/scoring?round=n` and `mergePlayed`.
- [ ] **Step 6: Manual check (two devices):** phone A enters a hole on the live round → phone B's board changes within ~2 s; organizer edits a past round's card → phone B updates that round. Then `cd mobile && npm run typecheck && npm test`, `npm test` → PASS.
- [ ] **Step 7: Commit** — `"Live signal: a saved score reaches every open phone in a second or two"`

---

### Task 9: Spec + memory bookkeeping

- [ ] Mark Project 1 BUILT (or what's left) in `docs/superpowers/specs/2026-12-14-trip-results-engine-design.md` and the pointer line in `project_specs.md`; note "Predict switch-over + live win chances" as the next plan (with Cam).
- [ ] Commit — `"Trip results engine: spec status"`

---

## Not in this plan (owner-approved later work)

- Predict using the rulebook for its simulated finishes, live win chances on the board, and a "projected" line for strokes trips (those need Predict's model) — separate plan, with Cam.
- Predict for the new `"players"` team mode: until the switch-over it treats it like Total Strokes.
- Project 2 (simulator timeline), Project 3 (rules checker, shared-ball side sizes 2/3/4), tie / playoff setting, Pairs / Leagues / Tourneys.
