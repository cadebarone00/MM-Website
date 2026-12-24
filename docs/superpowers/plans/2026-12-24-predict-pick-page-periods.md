# Predict: one box per bet, periods inside the pick page, cream boxes: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The main Predict screen shows each bet once with no Trip / Day / Round selector; the pick page gets Trip · Day · Round word tabs with a drop-down row per day / round; Team Head to Head gets the cream slip-paper look with a drifting corner accent.

**Architecture:** Bets, pools and prices are untouched. A new pure helper (`predictPeriods.ts`) groups the same bet across trip / day / round. `TripPredict.tsx` draws one card per group and hands the group to `PredictBetSheet.tsx`, which wraps its existing parts (chart, Head to Head board, option list) in tabs and rows. The look is a new `PaperBox` piece (cream paper + corner accent) used first by Team Head to Head.

**Tech Stack:** Expo / React Native (mobile/), TypeScript, react-native-svg, the existing `GlowField` / `LivingLight` light, `node:test` through `tsx`.

**Spec:** `docs/superpowers/specs/2026-12-24-predict-pick-page-periods-design.md` (owner approved 2026-12-24). Read it first.

## Global Constraints

- App only (`mobile/`). No server, API, SQL, odds, settlement, parlay, slip or wallet changes.
- Paper `#f6f1e4`, ink `#2a1d17` (today private to `PredictSlipsSheet.tsx`; they become theme colours).
- Font Spectral via `fonts.*`; 16px gutter; never a "·" separator in new copy; never the word "crew"; no text under 11pt; touch targets 44pt (hitSlop is fine).
- Fixed layout: opening a row must not move the row you tapped.
- Reduce Motion on = the corner accent stands still.
- Maroon Masters (`useTripColors() !== defaultColors`) gets every change, with maroon in place of green.
- Commits: do not commit. The tree has other uncommitted owner work; leave these changes uncommitted like it, and stage nothing. The owner says when to commit.
- Verify from `mobile/`: `npm run typecheck` and `npm test`.

## Review Focus

1. A day / round bet that was reachable through the old selector and now has no way in (a bet whose only periods are rounds; a finished round). Expected: still reachable, FINAL rows open.
2. A trip with one round per day (no Round tab) and a trip with two rounds on a day (Day and Round both). Expected: tabs follow the old `scopes` rule exactly.
3. Opening the pick page from Biggest Movers, a notification (`openBet`) or a price on a card for a Round 2 bet. Expected: it opens on Round, row Round 2, that pool charted.
4. A trip before matches are announced. Expected: Team tab still shows Overall / Matches; Matches rows say "Odds will show when matches are announced".
5. Prices move while a pick page is open on a non-trip row. Expected: the open row keeps its place and its pools refresh (no jump back to Trip).

---

### Task 1: `predictPeriods.ts`, the grouping rules

**Files:**
- Create: `mobile/src/lib/predictPeriods.ts`
- Test: `mobile/src/lib/predictPeriods.test.ts`

**Interfaces (Produces):**

```ts
export type PeriodScope = "trip" | "day" | "round";
export type PeriodState = "done" | "live" | "upcoming";
/** The part of a Market the rules read. `round` = marketRound(m): null for a trip bet. */
export type PeriodMarket = { bet: string; span?: { kind: "day" | "session"; n: number }; round: number | null };
/** n: 0 for trip, the day number (1-based) for day, the round index (0-based) for round. */
export type Period<M> = { scope: PeriodScope; n: number; state: PeriodState; market: M };
export type BetGroup<M> = { bet: string; periods: Period<M>[]; main: Period<M> };
export type PeriodContext = { dayOf: (round: number) => number; twoPerDay: boolean; roundState: (round: number) => PeriodState };

export function dayState(rounds: number[], roundState: (r: number) => PeriodState): PeriodState;
export function groupBets<M extends PeriodMarket>(markets: M[], ctx: PeriodContext): BetGroup<M>[];
export function tabsOf(periods: Period<unknown>[]): PeriodScope[];           // in order trip, day, round
export function openPeriod<M>(periods: Period<M>[], scope: PeriodScope): Period<M> | undefined;
export function periodLabel(p: { scope: PeriodScope; n: number }): string;   // "Trip" | "Day 2" | "Round 3"
export function periodTag(periods: Period<unknown>[], p: Period<unknown>): "LIVE" | "UPCOMING" | "FINAL" | null;
```

Rules (moved from `TripPredict.tsx:517-552`, same behaviour):
- A market's own period: `span.kind === "day"` → day `span.n`; `span.kind === "session"` → round `span.n`; else `round === null` → trip; else round `round`.
- `twoPerDay` false: a round market is listed once, as `day dayOf(round)`; there are no round periods.
- `twoPerDay` true: a round market is listed as `round r`, and also as `day dayOf(r)` when no day-span market of that bet exists for that day (a one-round day).
- Day state = `dayState` of that day's rounds: done when all done, live when any is not upcoming, else upcoming.
- Groups keep the order bets first appear in `markets`; periods sort trip, then days ascending, then rounds ascending.
- `main`: the trip period if there is one, else `openPeriod(periods, tabsOf(periods)[0])`.
- `openPeriod`: first live, else first upcoming, else the last one.
- `periodTag`: done → "FINAL"; live → "LIVE"; upcoming → "UPCOMING" only for the first upcoming period of that scope, else null. Trip → null.
- `periodLabel`: round label is `n + 1`.

- [ ] **Step 1: Write the failing tests** in `predictPeriods.test.ts` (`node:test`, `assert/strict`, same style as `predictHeadToHead.test.ts`). `mk = (bet, round, span?) => ({ bet, round, span })`.

```ts
test("one group per bet, trip first, then days", () => {
  const ctx = { dayOf: (r: number) => r + 1, twoPerDay: false, roundState: () => "upcoming" as const };
  const groups = groupBets([mk("teamWinner", null), mk("teamWinner", 0), mk("teamWinner", 1), mk("birdies", null)], ctx);
  assert.deepEqual(groups.map((g) => g.bet), ["teamWinner", "birdies"]);
  assert.deepEqual(groups[0].periods.map((p) => [p.scope, p.n]), [["trip", 0], ["day", 1], ["day", 2]]);
  assert.equal(groups[0].main.scope, "trip");
  assert.deepEqual(tabsOf(groups[0].periods), ["trip", "day"]);
  assert.deepEqual(tabsOf(groups[1].periods), ["trip"]);
});

test("two rounds on a day: Day and Round tabs; a one-round day's round is also its day", () => {
  // rounds 0 and 1 on day 1, round 2 on day 2
  const ctx = { dayOf: (r: number) => (r < 2 ? 1 : 2), twoPerDay: true, roundState: () => "upcoming" as const };
  const g = groupBets([mk("teamWinner", null, { kind: "day", n: 1 }), mk("teamWinner", 0), mk("teamWinner", 1), mk("teamWinner", 2)], ctx)[0];
  assert.deepEqual(g.periods.map((p) => [p.scope, p.n]), [["day", 1], ["day", 2], ["round", 0], ["round", 1], ["round", 2]]);
  assert.deepEqual(tabsOf(g.periods), ["day", "round"]);
});

test("a round-only bet shows the live round on the main screen, else the next, else the last", () => {
  const state = (live: number | null, doneBelow: number) => (r: number) => (r === live ? "live" : r < doneBelow ? "done" : "upcoming") as PeriodState;
  const ms = [mk("roundScore", 0), mk("roundScore", 1), mk("roundScore", 2)];
  const main = (rs: (r: number) => PeriodState) => groupBets(ms, { dayOf: (r) => r + 1, twoPerDay: false, roundState: rs })[0].main.n;
  assert.equal(main(state(1, 1)), 2);      // day 2 live
  assert.equal(main(state(null, 1)), 2);   // day 1 done, day 2 next
  assert.equal(main(state(null, 3)), 3);   // all done: the last
});

test("tags: FINAL, LIVE, UPCOMING only on the next one on deck", () => {
  const rs = (r: number) => (["done", "live", "upcoming", "upcoming"] as const)[r];
  const g = groupBets([0, 1, 2, 3].map((r) => mk("roundScore", r)), { dayOf: (r) => r + 1, twoPerDay: false, roundState: rs })[0];
  assert.deepEqual(g.periods.map((p) => periodTag(g.periods, p)), ["FINAL", "LIVE", "UPCOMING", null]);
});

test("labels and day state", () => {
  assert.equal(periodLabel({ scope: "trip", n: 0 }), "Trip");
  assert.equal(periodLabel({ scope: "day", n: 2 }), "Day 2");
  assert.equal(periodLabel({ scope: "round", n: 2 }), "Round 3");
  assert.equal(dayState([0, 1], (r) => (r ? "upcoming" : "done")), "live");
  assert.equal(dayState([0, 1], () => "done"), "done");
  assert.equal(dayState([], () => "done"), "upcoming");
});
```

- [ ] **Step 2: Run** `cd mobile && npx tsx --test src/lib/predictPeriods.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** the exports above in `predictPeriods.ts`. No React, no imports from components.
- [ ] **Step 4: Run** the same command. Expected: 5 passing.

### Task 2: Lift "what a card's pick page needs" out of `ScoringCard`

Today `ScoringCard` builds the pick page's inputs during render (`TripPredict.tsx:1112-1122`: `cardTitle`, `chartItems`, `h2hInfo`). The pick page will need the same for a period whose card is not on screen.

**Files:**
- Modify: `mobile/src/components/trips/TripPredict.tsx`

**Interfaces (Produces):**

```ts
/** What a market's pick page shows. `matchAt`: one match of a "matches" market. Not for kind "headToHead" (its card passes its own pool). */
type BetPage = { title: string; items: { label: string; pool: Pool }[]; h2h?: HeadToHeadInfo };
function betPageOf(market: Market, pools: Map<string, Pool>, opts: { spread?: Market; matchAt?: number; title?: string }): BetPage;
```

- [ ] **Step 1:** Add module-level `betPageOf` next to `chartLabel`, holding the logic of lines 1113-1122 for every kind except `headToHead`. `h2h` is set when `market.bet === "teamWinner" && market.kind === "outcomes"` and `opts.spread` has lines (the same condition as `headToHead` at line 1115; take the spread lines from the same source `ScoringCard` uses for `spreadLines`).
- [ ] **Step 2:** `ScoringCard` calls `betPageOf` for `cardTitle`, `chartItems`, `h2hInfo` (player Head To Head keeps its own `h2hPool` item). No visual change.
- [ ] **Step 3: Run** `npm run typecheck` and `npm test` in `mobile/`. Expected: clean, all passing.

### Task 3: Pick page takes periods: tabs and rows

**Files:**
- Modify: `mobile/src/components/trips/PredictBetSheet.tsx`

**Interfaces:**
- Consumes: `PeriodScope`, `periodLabel` (Task 1).
- Produces (new optional props on `PredictBetSheet`; with them unset, or with one period, the sheet is exactly today's):

```ts
export type SheetPeriod = { scope: PeriodScope; n: number; tag: "LIVE" | "UPCOMING" | "FINAL" | null;
  title: string; category?: string; when?: string; h2h?: HeadToHeadInfo; items: { label: string; pool: Pool }[] };
// props
periods?: SheetPeriod[];
/** Which period to open on (index into periods). Default: the trip period, else the first. */
startAt?: number;
```

Behaviour (spec "Pick page"):
- State `at` (index). `title`, `category`, `when`, `h2h`, `items` used by the existing body come from `periods[at]` when `periods` has more than one entry, else from the existing props.
- Changing `at` resets `item` to 0, `picked` to null, `range` to "All Time", and the outcome through the existing `pool?.key` effect.
- Under the chart, on the dark sheet: a tab row of the scopes present (`Trip`, `Day`, `Round`; plain words, the picked one `fonts.bold` with a `colors.goldBright` 2px line under it; reuse the `rangeTab` / `rangeText` / `rangeLine` pattern at a larger size, 16pt). `accessibilityRole="tablist"` / `"tab"`.
- Trip tab: the existing under-chart content (`HeadToHeadBoard` or the option list), no rows.
- Day / Round tab: one row per period of that scope: label left (`periodLabel`), tag after it (LIVE in `colors.live`, UPCOMING / FINAL in `white(0.7)`), chevron right (`SymbolView` `chevron.down` / `chevron.up`, the pattern already used in this app). Min height 48, a hairline `white(0.12)` rule between rows. FINAL rows at 0.62 opacity. The open row shows the existing under-chart content beneath its header. `accessibilityRole="button"`, `accessibilityState={{ expanded }}`.
- Tapping a tab: `at` becomes that scope's open period (trip: the trip period; day / round: first LIVE tag, else first UPCOMING, else last). Tapping a closed row: `at` becomes it. Tapping the open row: nothing.
- No shift: when a row above the tapped one closes, keep the tapped header at the same screen y. Measure the header's y in the ScrollView before and after the change and `scrollTo({ y: offset + delta, animated: false })`. No open / close animation.
- A period's pools live-refresh: `TripPredict` already re-maps `items` to fresh pools on every render (line 793); Task 4 does the same per period, so nothing to do here except not resetting `at` when `periods` changes identity (key rows by `${scope}:${n}`, and only change `at` on user taps).

- [ ] **Step 1:** Add the props, `at` state and the derivation; keep every existing call site compiling (props optional).
- [ ] **Step 2:** Add the tab row and rows as a small `PeriodRows` function component in this file; move the under-chart content into a local `content` element rendered either directly (trip / no periods) or inside the open row.
- [ ] **Step 3:** Add the no-shift scroll compensation (a ref on the ScrollView, `onScroll` tracking the offset, `measureLayout` on the tapped header).
- [ ] **Step 4:** Styles in both `defaultStyles` and `modStyles` come from the one `createStyles`-style factory this file already uses; add there.
- [ ] **Step 5: Run** `npm run typecheck`. Expected: clean.

### Task 4: Main screen: no selector, one card per bet, Matches rows

**Files:**
- Modify: `mobile/src/components/trips/TripPredict.tsx`

**Interfaces:**
- Consumes: `groupBets`, `tabsOf`, `openPeriod`, `periodLabel`, `periodTag`, `dayState`, `Period`, `BetGroup` (Task 1); `betPageOf` (Task 2); `SheetPeriod`, `periods`, `startAt` (Task 3).

- [ ] **Step 1: Remove** the scope control and its list (`TripPredict.tsx:729-752`), the `scopePick` / `pickedDay` / `pickedRound` / `menu`-for-scope state, `SCOPE_LABEL`, `scopes`, `scope`, `day`, `round`, `periodDone`, `tagOf`, `tripCards` / `sessionCards` / `dayCards`, and styles only they use (`scopeWrap`, `scopeMenu`). Keep `sessionState` (it becomes `ctx.roundState`), `dayOf`, `twoPerDay`, `roundsHere`.
- [ ] **Step 2: Group.** `const groups = groupBets(inGroup.filter((m) => !m.variant).map(...), { dayOf, twoPerDay, roundState: sessionState })`, where each market carries `round: marketRound(m)`. Player Head To Head (`m.kind === "headToHead"`) is forced to a single trip period (its card keeps its own Today / Trip picker). Worst-side and Gross / Net lookups (`worstOf`, `alt`, `spread`) keep using `sameScope` against the period's market.
- [ ] **Step 3: Sections.** `LAYOUT[group]` sections list one `ScoringCard` per group, drawn from `group.main.market`. Section "Matches" is left out here (Step 5). When `main.scope !== "trip"`, pass `ScoringCard` a `periodNote={periodLabel(main)}` prop, shown as a small label right of the title (`styles.small`).
- [ ] **Step 4: Opening the pick page.** `bet` state becomes `{ periods: SheetPeriod[]; startAt: number; focus? }`. Build `periods` from the group: for each period, `betPageOf(p.market, pools, { spread: <teamSpread of the same scope>, ... })` plus `category: categoryOf(p.market)`, `when: whenOf(p.market)`, `tag: periodTag(group.periods, p)`. `startAt` = the index of `group.main`. Render: `<PredictBetSheet periods={...} startAt={...} items/title/... from periods[startAt] />`, re-mapping every period's items to fresh pools as line 793 does today. A player Head To Head card and a single match card open with one period (today's behaviour).
- [ ] **Step 5: Team tab.** `Overall / Matches` word tabs show whenever `group === "Team"` (drop the `scope !== "trip"` condition, line 563). Overall = every section except Matches. Matches = one row per round in `allRounds`: header as in Task 3 (label `Round N`, tag from `sessionState`, chevron), each row opens and closes by itself on a tap (there is no chart to follow here, and a row never closes on its own, so nothing above the tapped row ever moves). It starts with one row open: the live round, else the first upcoming, else the last. An open row shows that round's match `ScoringCard`s (`matchAt` per match, as line 764), or the text "Odds will show when matches are announced" when that round has no `todayMatches` market.
- [ ] **Step 6: Deep links.** Biggest Movers (`tickerItems`, line 583) and `openBet` (line 612): find the group and period that own the pool (`poolOwner` → market → group), open with that group's `periods`, `startAt` = that period, and `focus` as today. If the market is in no group (a variant), fall back to today's single-period open.
- [ ] **Step 7: Empty and loading lines.** "No bets here yet." when the group has no groups; the Matches line as in Step 5. Remove the `periodDone` branch.
- [ ] **Step 8: Run** `npm run typecheck` and `npm test` in `mobile/`. Expected: clean, all passing.
- [ ] **Step 9: Look at it.** Run the app's Predict sample (the trip page's Predict tab in `sample` mode / the Trip simulator in the Expo "Building blocks" shell) and check the five Review Focus lines by hand. Add simulator controls where a state can't be reached (a FINAL round, a LIVE round, a two-rounds day), following the existing simulator controls for the trip page.

### Task 5: Mockup of the cream look (owner gate)

No app code. A browser mockup the owner picks from, as the spec requires before Part 2 is built.

- [ ] **Step 1:** Build one HTML page showing, on the dark green page and on dark maroon: the Team Head to Head main box and the pick page's three boxes, in cream `#f6f1e4` / ink `#2a1d17`, Spectral, with 3 corner-accent variants side by side (A: a soft wash along the top edge from the corner; B: a tighter corner glow; C: a lit top edge with a faint wash), each drifting slowly, plus left / right corner and green / gold / maroon versions.
- [ ] **Step 2:** Show the owner; record the pick (variant, strength, speed) at the top of the spec's Part 2.
- [ ] **STOP** until the owner picks.

### Task 6: `PaperBox`, cream paper with a corner accent

**Files:**
- Modify: `mobile/src/lib/theme.ts` (add `paper: "#f6f1e4"`, `paperInk: "#2a1d17"`, `paperUp: "#2f8a4c"`, `paperDown: "#b3261e"`; the values now private at `PredictSlipsSheet.tsx:23`)
- Modify: `mobile/src/components/trips/PredictSlipsSheet.tsx` (use the theme colours; no visual change)
- Create: `mobile/src/lib/paperAccent.ts` + `mobile/src/lib/paperAccent.test.ts`
- Create: `mobile/src/components/PaperBox.tsx`

**Interfaces (Produces):**

```ts
// paperAccent.ts
export type PaperAccent = { corner: "left" | "right"; tone: "primary" | "gold" };
/** A box's accent from its place in the list: fixed, and never the same as the box before it. */
export function accentFor(index: number): PaperAccent;   // cycle: left/primary, right/gold, right/primary, left/gold

// PaperBox.tsx
export function PaperBox(props: { accent: PaperAccent; style?: StyleProp<ViewStyle>; children: ReactNode; accessibilityLabel?: string }): JSX.Element;
```

`PaperBox`: `colors.paper` background, `radius` and lift matching `PredictCard`, `overflow: "hidden"`, the accent drawn in the chosen top corner behind the children exactly as the owner picked in Task 5. Tone `primary` = `useTripColors().page`'s accent green (maroon on the mod: use the same pair `usePredictGlowColor()` returns), `gold` = `colors.gold`. Drift: read the clock from `LivingLight`'s context when inside one, else run one `Animated.loop` with `useNativeDriver: true`; `useReduceMotion()` true = still.

- [ ] **Step 1: Failing test** in `paperAccent.test.ts`:

```ts
test("accents are fixed per place and neighbours differ", () => {
  assert.deepEqual(accentFor(0), { corner: "left", tone: "primary" });
  assert.deepEqual(accentFor(4), accentFor(0));
  for (let i = 0; i < 8; i++) assert.notDeepEqual(accentFor(i), accentFor(i + 1));
});
```

- [ ] **Step 2: Run** `npx tsx --test src/lib/paperAccent.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `accentFor`, the theme colours, the slip sheet swap, and `PaperBox`.
- [ ] **Step 4: Run** `npm run typecheck` and `npm test`. Expected: clean, all passing.

### Task 7: Team Head to Head wears the look

**Files:**
- Modify: `mobile/src/components/trips/TripPredict.tsx` (the Team Head to Head main box)
- Modify: `mobile/src/components/trips/PredictBetSheet.tsx` (`HeadToHeadBoard`, lines 587-660)

**Interfaces:** Consumes `PaperBox`, `accentFor` (Task 6).

- [ ] **Step 1: Main box.** When a card is Team Head to Head (`betPageOf(...).h2h` set), `ScoringCard` renders a `PaperBox` (accent `accentFor(index in the list)`) with, top to bottom: a small caps label (`TEAM` + the period, e.g. `TEAM  TRIP`, two spaces, no dot) with the start time (`whenOf`) right-aligned; the title "Team Head to Head" (`fonts.bold`, 22); one row per team: the name in ink with a 2px line under it in the team's colour (`teamColors`), and a price pill on the right (outlined `withAlpha(paperInk, 0.2)`, price in `paperUp`); a Tie row when the winner pool has one (smaller, ink at 0.7); `Vol N` bottom-left (coins on the winner pool, from `wallet.volume`). No spread wheel, Ends By or More Bets on this box. A pill opens the buy keypad (`onPick`, with the existing `locked` rule); the rest of the box opens the pick page (the existing responder pattern at lines 1131-1138).
- [ ] **Step 2: Pick page boxes.** In `HeadToHeadBoard` the three `GlassTile`s become `PaperBox`es with `accentFor(0)`, `accentFor(1)`, `accentFor(2)`. Text flips to ink: `head`, `rowName` (team names keep their team colour only if it passes on cream; otherwise ink with a team-colour bar left of the name), `h2hLine` ink at 0.7, `h2hPrice` `paperUp`, `h2hCell` border `withAlpha(paperInk, 0.2)` on transparent, `h2hBoxTitle` ink, `h2hWheelWord` ink at 0.7. `LineWheel` gets an `onPaper` prop that switches its text and tick colours to ink. Use separate style keys (`paperHead`, `paperCell`, …) so the non-Head-to-Head list keeps today's dark look.
- [ ] **Step 3: Decided bets.** A decided pool's "Won" highlight and dimming (existing behaviour) must still read on cream: winner cell filled `withAlpha(paperUp, 0.14)`, the rest at 0.5 opacity.
- [ ] **Step 4: Run** `npm run typecheck` and `npm test`. Expected: clean, all passing.
- [ ] **Step 5: Look at it** in the sample / simulator on the green trip and on Maroon Masters, with Reduce Motion on and off, at the largest text size. Compare with the Task 5 pick.

### Task 8: Wrap up

- [ ] **Step 1:** `project_specs.md`: change the section's status from DRAFT to BUILT with the date, "not phone-checked, needs a TestFlight build". Spec file: Status line the same.
- [ ] **Step 2:** `DESIGN.md` (if it lists surfaces): add "paper" (cream slip paper + corner accent) as a named surface with its colours.
- [ ] **Step 3:** Full check from `mobile/`: `npm run typecheck`, `npm test`. From the repo root: `node scripts/check-app-first.mjs`. Expected: all clean.
- [ ] **Step 4:** Report to the owner: what changed, what to check on the phone, and that nothing is committed.
