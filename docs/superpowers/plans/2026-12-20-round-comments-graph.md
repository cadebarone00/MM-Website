# Round Comments Graph Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The full-screen comments page of a round opens on a score-to-par graph with a drag line that replays comments hole by hole; every new comment is stamped with its hole (or post-round) by the server and shows a tag.

**Architecture:** One shared pure module (`lib/platform/roundCommentMoments.ts`) owns every rule: the stamp, the tag text, graph points, color segments, drag stops, and which comments show at a stop. The server stamps on insert and returns `phase` + `hole`; the app draws with `react-native-svg` and a `PanResponder`. The mock server uses the same stamp function.

**Tech Stack:** Next.js + Supabase (server, repo root), Expo / React Native (`mobile/`), `react-native-svg` 15 (already installed), `tsx --test` (node:test) for unit tests.

**Spec:** `docs/superpowers/specs/2026-12-20-round-comments-graph-design.md`

## Global Constraints

- **Side:** App (+ Server + one SQL file). Player-facing UI goes in `mobile/` only; nothing on the website.
- Good is **down**: under par is drawn below the E line. Line color: **red** under par, **gold** at even, **white** over par.
- Golf terms: `E`, never `0`. Minus sign as the existing graph does (`−`).
- Font: Spectral via `fonts.*` from `~/lib/theme.ts`. 16px side gutter (`gutter`). Never the `·` separator. Never the word "crew".
- Fixed layout: the 4-comment box, the graph and the tag chip never change size.
- Maroon Masters mod: use the file's existing `useStyles()` / `useTripColors()` pattern.
- No new dependencies.
- API changes are additive; an older app build and a server without the SQL run must both keep working.
- No git commits: the owner commits. Leave the work uncommitted.
- Nothing writes `phase = 'pre'` in this build.

## Review Focus

1. Server deployed before the SQL is run → sending and loading comments still work, untagged. (Task 2 test + manual check.)
2. A round that starts on hole 10 → first tag is `H10`, hole 18 → next is `H1`; graph x is play order. (Task 1 test.)
3. A picked-up hole in the middle → later tags keep advancing; the line connects the scored holes. (Task 1 test.)
4. Keyboard up on a small phone (iPhone SE) with the graph showing → the list still shows at least two comments and the write bar sits on the keyboard. (Task 4 manual check in the simulator.)
5. Old comments (no `phase`) mixed with new ones → appear in `All` only, untagged, names still aligned; never on the graph. (Task 1 test + Task 5 simulator state.)

---

### Task 1: The rules module

**Files:**
- Create: `lib/platform/roundCommentMoments.ts`
- Test: `lib/platform/roundCommentMoments.test.ts`

**Interfaces (Produces):**

```ts
export type CommentPhase = "pre" | "round" | "post";
export type CommentMoment = { phase: CommentPhase; hole: number | null };
export type GraphHole = { hole: number; par: number; strokes: number | null };   // play order
export type Tagged = { phase?: CommentPhase | null; hole?: number | null };
export type GraphPoint = { index: number; hole: number; toPar: number };          // index = position in play order
export type Tone = "under" | "even" | "over";
export type Segment = { x1: number; y1: number; x2: number; y2: number; tone: Tone }; // x in index units (start = -1), y = to par
export type Stop = { kind: "pre" } | { kind: "hole"; hole: number; index: number } | { kind: "post" };

export function commentMoment(round: { holes: GraphHole[]; status: "live" | "final" } | null): CommentMoment;
export function momentTag(c: Tagged): string | null;               // "PRE" | "H4" | "POST" | null
export function graphPoints(holes: GraphHole[]): GraphPoint[];
export function lineSegments(points: GraphPoint[]): Segment[];
export function scrubStops(holes: GraphHole[], comments: Tagged[], final: boolean): Stop[];
export function commentsAtStop<T extends Tagged>(comments: T[], stop: Stop, holes: GraphHole[]): T[];
export function holeMarkers<T extends Tagged>(comments: T[], holes: GraphHole[]): { index: number; hole: number; count: number; newest: T }[];
export function stopLabel(stop: Stop): string;                     // "Pre-round" | "Hole 7" | "Post-round"
```

Rules the bodies must follow:
- `commentMoment`: `null` → post. `status === "final"` → post. Otherwise find the last index in `holes` with `strokes !== null`; none → the first hole; it is the last index → post; else the hole at that index + 1.
- `graphPoints`: one point per scored hole with `par > 0`, `toPar` = running sum over scored holes only (unscored holes are skipped, not a stop).
- `lineSegments`: starts at `(-1, 0)`. Both ends 0 → `even`. A segment whose ends have opposite signs is split in two at the x where y = 0. Otherwise the tone is the sign of the non-zero end (negative = `under`).
- `scrubStops`: `pre` only if a comment has `phase "pre"`. Hole stops run from index 0 through the larger of (a) the hole `commentMoment` would give while live, or the last scored index when final, and (b) the furthest hole that has a comment. `post` if `final` or any comment has `phase "post"`.
- `commentsAtStop`: keeps input order; untagged comments (`phase` null / undefined) are never included; `pre` stop → pre only; hole stop → pre + round comments whose hole's play-order index ≤ the stop's index; `post` stop → every tagged comment. A round comment whose hole is not in `holes` is treated as index 0.
- `holeMarkers`: round comments grouped by hole; `newest` = last in input order.

- [ ] **Step 1: Write the failing tests** in `lib/platform/roundCommentMoments.test.ts` (node:test + `node:assert/strict`, like `liveRoundEngagement.test.ts`). Helper `h(hole, par, strokes)`; `front(n)` = 18 par-4 holes 1–18 with the first `n` scored 4.

```ts
test("starting the round is hole 1", () => assert.deepEqual(commentMoment({ holes: front(0), status: "live" }), { phase: "round", hole: 1 }));
test("hole 3 entered, then a comment, is hole 4", () => assert.deepEqual(commentMoment({ holes: front(3), status: "live" }), { phase: "round", hole: 4 }));
test("a round starting on 10 tags 10 first, and 1 after 18", () => {
  const order = [10,11,12,13,14,15,16,17,18,1,2,3,4,5,6,7,8,9];
  const holes = (n: number) => order.map((hole, i) => h(hole, 4, i < n ? 4 : null));
  assert.equal(commentMoment({ holes: holes(0), status: "live" }).hole, 10);
  assert.equal(commentMoment({ holes: holes(9), status: "live" }).hole, 1);
});
test("a picked-up hole does not freeze the tag", () => {
  const holes = front(7); holes[4] = h(5, 4, null);
  assert.deepEqual(commentMoment({ holes, status: "live" }), { phase: "round", hole: 8 });
});
test("last hole scored, final, or saved = post", () => {
  assert.equal(commentMoment({ holes: front(18), status: "live" }).phase, "post");
  assert.equal(commentMoment({ holes: front(5), status: "final" }).phase, "post");
  assert.deepEqual(commentMoment(null), { phase: "post", hole: null });
});
test("tags", () => {
  assert.equal(momentTag({ phase: "pre" }), "PRE"); assert.equal(momentTag({ phase: "round", hole: 4 }), "H4");
  assert.equal(momentTag({ phase: "post" }), "POST"); assert.equal(momentTag({}), null); assert.equal(momentTag({ phase: null }), null);
});
test("points run the score to par and skip unscored holes", () => {
  const holes = [h(1,4,3), h(2,4,null), h(3,4,6), h(4,3,3)];
  assert.deepEqual(graphPoints(holes), [{ index: 0, hole: 1, toPar: -1 }, { index: 2, hole: 3, toPar: 1 }, { index: 3, hole: 4, toPar: 1 }]);
});
test("the line changes color where it crosses even", () => {
  const segs = lineSegments(graphPoints([h(1,4,3), h(2,4,6), h(3,4,4), h(4,4,3), h(5,4,4)]));   // -1, +1, +1, E, E
  assert.deepEqual(segs.map(s => s.tone), ["under", "under", "over", "over", "over", "even"]);
  assert.deepEqual([segs[1].x2, segs[1].y2], [0.5, 0]);   // crossing between index 0 (-1) and 1 (+1)
});
test("stops: holes played plus the one being played; post only when final or commented", () => {
  assert.deepEqual(scrubStops(front(3), [], false).map(s => s.kind === "hole" ? s.hole : s.kind), [1, 2, 3, 4]);
  assert.deepEqual(scrubStops(front(18), [], true).at(-1), { kind: "post" });
  assert.equal(scrubStops(front(18), [{ phase: "post" }], false).at(-1)?.kind, "post");
  assert.equal(scrubStops(front(3), [{ phase: "pre" }], false)[0].kind, "pre");
  assert.equal(scrubStops(front(0), [], false).length, 1);
});
test("dragging to a hole shows everything through it; old comments never", () => {
  const cs = [{ id: "p", phase: "pre" as const }, { id: "old" }, { id: "a", phase: "round" as const, hole: 3 }, { id: "b", phase: "round" as const, hole: 7 }, { id: "z", phase: "post" as const }];
  const holes = front(18); const ids = (s: Stop) => commentsAtStop(cs, s, holes).map(c => c.id);
  assert.deepEqual(ids({ kind: "pre" }), ["p"]);
  assert.deepEqual(ids({ kind: "hole", hole: 3, index: 2 }), ["p", "a"]);
  assert.deepEqual(ids({ kind: "hole", hole: 7, index: 6 }), ["p", "a", "b"]);
  assert.deepEqual(ids({ kind: "post" }), ["p", "a", "b", "z"]);
});
test("play order decides 'through', not the hole number", () => {
  const order = [10,11,12,1,2].map(n => h(n, 4, 4));
  const cs = [{ id: "ten", phase: "round" as const, hole: 10 }, { id: "one", phase: "round" as const, hole: 1 }];
  assert.deepEqual(commentsAtStop(cs, { kind: "hole", hole: 12, index: 2 }, order).map(c => c.id), ["ten"]);
});
test("markers: one per commented hole, newest commenter, count", () => {
  const cs = [{ id: "a", phase: "round" as const, hole: 3 }, { id: "b", phase: "round" as const, hole: 3 }, { id: "o" }];
  const m = holeMarkers(cs, front(5));
  assert.equal(m.length, 1); assert.equal(m[0].index, 2); assert.equal(m[0].count, 2); assert.equal(m[0].newest.id, "b");
});
test("labels", () => { assert.equal(stopLabel({ kind: "hole", hole: 7, index: 6 }), "Hole 7"); assert.equal(stopLabel({ kind: "pre" }), "Pre-round"); assert.equal(stopLabel({ kind: "post" }), "Post-round"); });
```

- [ ] **Step 2: Run** `npx tsx --test lib/platform/roundCommentMoments.test.ts` → FAIL (module not found).
- [ ] **Step 3: Implement** the module to the Interfaces and rules above.
- [ ] **Step 4: Run** the same command → all PASS.

---

### Task 2: SQL + server stamping

**Files:**
- Create: `supabase/live_round_comment_moments.sql`
- Modify: `lib/platform/liveRoundEngagement.ts` (the `LiveComment` type, line ~51)
- Modify: `lib/platform/liveRoundEngagementServer.ts` (`loadEngagement`, `checkWrite`, `comment`)
- Test: `lib/platform/liveRoundEngagement.test.ts` (add)

**Interfaces:**
- Consumes: `commentMoment`, `CommentPhase` from Task 1.
- Produces: `LiveComment` gains `phase?: CommentPhase | null; hole?: number | null`. Also exports from `liveRoundEngagement.ts`: `export const isMissingColumn = (error: { code?: string } | null) => error?.code === "42703" || error?.code === "PGRST204";`

- [ ] **Step 1: Write the SQL file.** Header comment in the house style of `supabase/live_round_engagement.sql` (what it does in plain words, prerequisites = `live_round_engagement.sql`, "Safe to run more than once", "NOT run yet"). Inside `begin; … commit;`:
  - `alter table public.live_round_comments add column if not exists phase text check (phase is null or phase in ('pre','round','post'));`
  - `alter table public.live_round_comments add column if not exists hole smallint check (hole is null or hole between 1 and 18);`
  - a named constraint `live_round_comments_moment` (dropped-if-exists then added): `(phase = 'round') = (hole is not null)` treating null phase as not-round: `check ((phase is not distinct from 'round') = (hole is not null))`.
  - `notify pgrst, 'reload schema';`
  - An "Undo (development only)" footer dropping the two columns.
- [ ] **Step 2: Failing test** in `liveRoundEngagement.test.ts`: `isMissingColumn({ code: "42703" })` and `({ code: "PGRST204" })` are true; `({ code: "23505" })` and `(null)` are false. Run `npx tsx --test lib/platform/liveRoundEngagement.test.ts` → FAIL.
- [ ] **Step 3: Implement.**
  - `liveRoundEngagement.ts`: add the two optional fields to `LiveComment`, export `isMissingColumn`.
  - `checkWrite` returns `EngagementResult<LiveRound | null>`: the live round when the key matches it, `null` when it passed as a saved round. `react()` only reads `.ok`, so it is unaffected.
  - `comment()`: `const moment = commentMoment(ok.value)`; insert with `phase: moment.phase, hole: moment.hole`. If the insert error satisfies `isMissingColumn`, retry once with the original four columns.
  - `loadEngagement()`: select `id, author, body, created_at, phase, hole`; if that select's error satisfies `isMissingColumn`, run the old select instead. Map `phase` / `hole` (default `null`) onto each `LiveComment`.
- [ ] **Step 4: Run** `npx tsx --test lib/platform/liveRoundEngagement.test.ts lib/platform/roundCommentMoments.test.ts` → PASS, then `npx tsc --noEmit` at the repo root → no new errors in the files touched.

---

### Task 3: The graph with the drag line

**Files:**
- Create: `mobile/src/components/friends/RoundCommentsGraph.tsx`

**Interfaces:**
- Consumes: `graphPoints`, `lineSegments`, `holeMarkers`, `stopLabel`, types from Task 1; `LiveComment`; `Avatar` from `~/components/Avatar.tsx`.
- Produces:

```ts
export const ROUND_GRAPH_HEIGHT = 168;
export function RoundCommentsGraph(props: {
  holes: GraphHole[]; comments: LiveComment[];
  stops: Stop[]; stopIndex: number; onStop: (index: number) => void;
}): JSX.Element;
```

- [ ] **Step 1: Implement.** Follow the drawing conventions of `mobile/src/components/friends/RoundGraphs.tsx` (same `viewBox` approach, `signed()` for `E / +2 / −1`, three guide lines high / E / low with the E line heavier, `slots = Math.max(18, holes.length)` so the width never changes).
  - Fixed outer height `ROUND_GRAPH_HEIGHT`, horizontal padding `gutter`.
  - One `<Path>` or `<Line>` per `Segment`; stroke `#ed7777` for `under`, `colors.avatarGold` for `even`, `colors.cream` for `over` (colors from `useTripColors()`), width 2.4, round caps. No fill gradient.
  - x of index `i` = the same `x(i)` as RoundGraphs; index `-1` = the left edge `L`. The `pre` stop sits at `L`; the `post` stop at the right edge `R`.
  - Hole numbers under the axis at the first, middle and last hole of play order (`holes[i].hole`).
  - Markers: for each `holeMarkers` entry an `Avatar` (size 18) absolutely positioned over the SVG at that hole's x and the line's y there (the y of that hole's point; if the hole has no point, the y of the last point, or E when none); when `count > 1` a small count next to it. Convert viewBox units to pixels with the measured width from `onLayout`.
  - Drag line: a 1.5px vertical line in `colors.avatarGold` from top to bottom of the plot at the current stop's x, with a round handle at the bottom and `stopLabel(stop)` in a small fixed-width label at the top (clamped inside the graph). A `PanResponder` on the whole graph (`onStartShouldSetPanResponder` + `onMoveShouldSetPanResponder` true): on grant and move, pick the stop whose x is nearest the touch and call `onStop` only when it changes.
  - Accessibility: `accessibilityRole="adjustable"`, `accessibilityValue={{ text: stopLabel(stop) }}`, `onAccessibilityAction` increment / decrement move one stop.
- [ ] **Step 2: Run** `npm run typecheck` in `mobile/` → no errors.

---

### Task 4: Tabs, tags and wiring

**Files:**
- Modify: `mobile/src/components/friends/LiveEngagement.tsx` (`CommentsBox`, `CommentsSheet`, styles)
- Modify: `mobile/src/components/friends/useEngagementUi.tsx`
- Modify: `mobile/src/components/friends/LiveRoundSheet.tsx:83`
- Modify: `mobile/src/components/trips/TripPlayerCard.tsx:153-156`

**Interfaces:**
- Consumes: Task 1 functions, `RoundCommentsGraph` from Task 3.
- Produces:

```ts
export type CommentsRound = { holes: GraphHole[]; final: boolean; parsKnown: boolean };
export function useEngagementUi(engagement?: EngagementControls, loading?: boolean, round?: CommentsRound | null): …   // return type unchanged
// CommentsSheet gains: round?: CommentsRound | null
```

- [ ] **Step 1: The tag chip.** A `MomentChip` in `LiveEngagement.tsx`: fixed width 38, renders `momentTag(comment)` in `fonts.capsBold` 10pt `colors.avatarGold`, or an empty view of the same width when the tag is null.
- [ ] **Step 2: `CommentsBox`.** Each of the 4 lines becomes a row: bold first name, `MomentChip`, then the body (`numberOfLines={1}`, `flex: 1`). Row height stays `BOX_LINE`; `boxLines` height is unchanged.
- [ ] **Step 3: `CommentsSheet`.**
  - `hasGraph = !!round && round.parsKnown && round.holes.length > 0`.
  - Tabs, in order: `Round` (only if `hasGraph`), `Pre-round` (only if a comment has `phase "pre"`), `Post-round`, `All`. First tab present opens first. Pill style copied from `RoundGraphs.tsx` (`pills` / `pill` / `pillOn`), `accessibilityRole="tablist"` / `"tab"`.
  - `Round`: `stops = scrubStops(round.holes, comments, round.final)`; state `stopIndex` starts at `stops.length - 1`; `following` is true while the user is parked on the last stop, and when `stops.length` grows while following, `stopIndex` moves to the new last stop. `RoundCommentsGraph` sits between the tabs and the list (outside the ScrollView). The list shows `commentsAtStop(comments, stops[stopIndex], round.holes)`.
  - `Pre-round` / `Post-round`: comments filtered by `phase`. `All`: every comment.
  - Every list row: avatar, then name + `MomentChip` + time, then the body. Empty text: "No comments yet. Be the first." on `Round` and `All`, "No comments yet." on the other two.
  - Hold menu (Delete / Report) unchanged on every tab.
  - After a successful send: if on `Round`, set `stopIndex` to the last stop and keep following.
- [ ] **Step 4: `useEngagementUi`** takes the third argument and passes `round` to `CommentsSheet`.
- [ ] **Step 5: Callers.**
  - `LiveRoundSheet.tsx`: pass `{ holes: round.holes, final: round.status === "final", parsKnown: round.parsKnown }`.
  - `TripPlayerCard.tsx`: pass `{ holes: live.holes, final: live.status === "final", parsKnown: live.parsKnown }` **only when** the live round in hand is the round being shown (`shownRound`); otherwise `null` (spec decision 11: finished trip rounds get tags and no graph). Read how `live` is tied to `card.match.round` around lines 149–156 before wiring; if `live` carries no round number, compare with `card.match.round`.
- [ ] **Step 6: Run** `npm run typecheck` and `npm test` in `mobile/` → pass.

---

### Task 5: Mocks and simulator states

**Files:**
- Modify: `mobile/src/lib/mockLiveRoundServer.ts` (`SimComment`, `seedEngagement`, the engagement read at ~165, the comment write at ~192)
- Modify: `mobile/src/lib/mockLiveRoundServer.test.ts`
- Modify: `mobile/src/components/dev/LiveRoundSimulator.tsx` (and `mobile/src/app/dev/player-live-round.tsx` if it owns its own comment controls)

**Interfaces:**
- Consumes: `commentMoment`, `CommentPhase`.
- Produces: `LiveSim` gains `commentsMix?: "tagged" | "old" | "none" | "pre"`.

- [ ] **Step 1: Failing test** in `mockLiveRoundServer.test.ts`: with the sim's round at thru 3, POSTing a comment then GETting engagement returns that comment with `phase: "round"` and `hole: 4`; with `commentsMix: "old"` every seeded comment has `phase` null; with `"none"` the list is empty. Run `npm test` in `mobile/` → FAIL.
- [ ] **Step 2: Implement.** `SimComment` gains `phase` / `hole`. `seedEngagement` by mix: `tagged` (default) = about 8 comments spread over the holes the sim round has played plus one post-round when the sim state is final; `old` = today's two untagged comments; `none` = empty; `pre` = `tagged` plus two `phase: "pre"` comments. New comments are stamped with `commentMoment` on the sim's current round. The read returns `phase` and `hole`.
- [ ] **Step 3: Simulator control.** A "Comments" row in `LiveRoundSimulator.tsx` with the four choices, built like the other rows there. The existing score / state controls already give under par, over par, live and finished.
- [ ] **Step 4: Run** `npm test` and `npm run typecheck` in `mobile/` → pass.

---

### Task 6: Specs, memory, full verification

**Files:**
- Modify: `project_specs.md` (append a section)
- Create: memory `round-comments-graph.md` + its line in `MEMORY.md`

- [ ] **Step 1:** Append to `project_specs.md`: `## Feature: Round comments graph + hole tags (owner request 2026-12-20) — APPROVED + BUILT 2026-12-20 (uncommitted, not phone-checked); supabase/live_round_comment_moments.sql NOT run; needs website deploy before the app build`, a `**Side:** App (+ Server + one SQL file).` line, a pointer to the spec, and 6–8 bullets of the owner's decisions.
- [ ] **Step 2:** Save the memory (type `project`): what was built, SQL not run, the follow-ups (pre-round commenting on tee times; graph for finished trip rounds).
- [ ] **Step 3: Verify everything.** Repo root: `npx tsx --test lib/platform/roundCommentMoments.test.ts lib/platform/liveRoundEngagement.test.ts`, `npx tsc --noEmit`, `node scripts/check-app-first.mjs`. In `mobile/`: `npm run typecheck`, `npm test`. All must pass; report any failure with its output.
