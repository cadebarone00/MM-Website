**Side:** App + Server (shared `lib/` rules, `/api` route, Supabase). Website: no new screens; its existing readers keep working through the shared reader.

# Match Selection boxes: one selection for several rounds

**Status:** approved by the owner 2026-12-05; built 2026-12-05.

## 1. Why

Today every round has its own Match Selection: its own board, timers and pick type. The owner wants the organizer to be able to group rounds, e.g. pick Rounds 1 and 2 in one sitting, or even all rounds at once, with the turn order carrying through and the player list staying correct (a player can be placed once **per round**, so twice across two rounds, never twice in one round).

At the same time the Match Selection settings get regrouped into a simpler screen built around **boxes**.

## 2. Goals, non-goals, anti-goals

**Goals**
- Organizer creates **Match Selection boxes**. Each box = settings + the rounds it covers. Any number of rounds, up to all of them.
- A box is **one session**: one board, one turn order, one set of timers, saved as one record.
- **Manual** is also a box: organizer picks Manual + rounds, the box appears, and they tap straight in and place the players themselves.
- Boxes can be edited after they're created (limits in §5.3).

**Non-goals**
- No new website screens (app-first). The website's old room keeps working for old, single-round selections only.
- No change to how teams, captains, scoring, or the Golf tab work.
- No change to Round Robin's math: a Round Robin box just applies today's Round Robin to its rounds.

**Anti-goals (fail even if it "works")**
- A player is placed twice in the same round.
- An edit to a box quietly wipes picks somebody already made.
- A captain can see the other team's hidden picks (Response unsubmitted / Ranks unrevealed) because rounds are now grouped.
- Already-saved selections in production are lost or reinterpreted.

## 3. Owner decisions (as decided, 2026-12-05)

1. Every box has **exactly one pick type**, so mixed types can't happen.
2. Box settings choose **the method too**: Manual / Match Selection / Round Robin (what Settings calls method today). For Match Selection, the box also picks the type: Response / Ranks / Randomized.
3. **Settings screen layout:** all rounds listed like Golf Schedule; **Create Match Selection** button at the top; created boxes underneath showing their rounds; unassigned rounds listed below the boxes; the Create button stays at the top.
4. **Manual flow:** create a Manual box → box appears → organizer goes right in and makes the selections.
5. Boxes are **editable after creation**.
6. **Approach A:** a box is saved as one record (not separate per-round records kept in step).
7. **Response turn order** keeps alternating straight through every round in the box, and the **organizer chooses which team goes first**.

## 4. Approaches considered

| | Approach | Trade-off | Picked |
|---|---|---|---|
| **A** | Each box is one saved session. Every placed spot is tagged with its round. The rules check "once per round" and run the turn order across the whole box in one place. | Needs a new database table keyed by box. Saves are all-or-nothing, so there's nothing to keep in sync. | **Yes (owner)** |
| B | Box is only a label; each round keeps its own saved record. | Smaller database change, but Ranks' single lock and the cross-round turn order would need several records kept in step. A failed save could leave a box half-done. | No |

## 5. Design

### 5.1 Settings: the boxes screen (`mobile/`, replaces today's `MatchSelection` editor in `TripSetupEditors.tsx`)

```
 MATCH SELECTION
 ┌───────────────────────────────┐
 │  + Create Match Selection      │
 └───────────────────────────────┘
 ┌ Match Selection 1 ────────────┐
 │ Response · Fri 7:00 PM         │
 │  Round 1 · Pebble · Singles    │
 │  Round 2 · Spyglass · Pairs    │
 └───────────────── Edit ─────────┘
 ┌ Manual ───────────────────────┐
 │  Round 3 · Links · Singles     │
 └─────────── Make selections ────┘
 NOT ASSIGNED YET
  Round 4 · Spanish Bay · Pairs
```

- The round rows look like Golf Schedule's rows (round number, course, format).
- **Create Match Selection** opens the standard 85% slide-up: Method (Manual / Match Selection / Round Robin). For Match Selection: Type (Response / Ranks / Randomized), for Response **Who puts forward first** (team names, default Team A), Selection day + time, and the timer minutes (put forward / response, or rank) that exist per round today. Then a checklist of **unassigned** rounds plus **All remaining rounds**. Save is refused with no rounds ticked.
- Only rounds that can have matches show up (same filter `matchDraftRounds` uses today: competition on, course set, Match Play format).
- Box titles: "Match Selection 1, 2…" by order created; Manual and Round Robin boxes are titled by method. *(Builder call.)*
- After saving a **Manual** box, the app opens its room straight away.
- **Delete box** is in the Edit sheet. Allowed only before the box starts (its rounds go back to Not assigned yet).

### 5.2 Saved setting

New trip-setup setting `matchSelectionBoxes`:

```ts
type MatchSelectionBox = {
  id: string;                 // short random id, never reused
  method: "Manual" | "Match Draft" | "Round Robin";
  draftType: "Response" | "Ranks" | "Randomized" | null;  // Match Draft only
  firstTeam?: 0 | 1;          // Response only: who puts forward first in the box's first match (default 0 = Team A)
  rounds: string[];           // round keys ("day-slot"), each key in at most one box
  date: string; time: string;
  rankMinutes?: number; putForwardMinutes?: number; responseMinutes?: number;
};
```

- Validated in `lib/platform/savedTripSetup.ts`: a round key can't appear in two boxes, the id is unique, the method and type are valid, at most 32 boxes.
- **One shared reader** `roundMatchChoice(setup, roundKey)` in `lib/platform/` returns the round's box (method, type, date/time, timers, box id). When `matchSelectionBoxes` is present it is the only source. When it's absent, the reader falls back to today's `allRoundsMatch` / `matchPerRound` / `matchSelections`, so old trips behave exactly as they do now.
- Every current reader of those three keys switches to `roundMatchChoice`: `matchDraftRounds`, `homeDraft`, `draftSchedule`, `tripHomeDrafts`, `matchDraftStatus`, `roundRobin`, plus website `TripMomentum` and `GolfTripSettingsPreview`.
- **Converting an old trip:** the first time the organizer opens the new screen, it shows the old settings as boxes (all-rounds = one box with every round; per-round = one box per round). Nothing is written until they save. After that, only `matchSelectionBoxes` is read.

### 5.3 Editing rules

- **Before the box starts:** everything is editable (method, type, rounds, day/time, timers), and the box can be deleted.
- **After it starts** (a selection record exists): only the day/time and timer minutes can change. Rounds, method and type are locked, and the sheet says why.
  *(My call, tighter than what I floated in chat. Adding a round mid-Response would shift whose turn it is, and adding one after a team locked its Ranks would undo that lock. The organizer's way out is Reset, which today's room already has, before it's confirmed.)*
- **Confirmed** boxes are read-only.

### 5.4 The rules (`lib/platform/matchSelection.ts`, generalized)

- A session covers an ordered list of rounds (sorted by round number). Each `SelectionSpot` gains `round: string` (round key). Every spot check uses (round, match, team, slot).
- **Once per round:** a player can't be placed twice in the same round, but can be placed in other rounds of the same box. The "moving a player within their team" rule applies within a round.
- **Response:** turns run through Round 1's matches in order, then Round 2's, and so on. **Owner decision (2026-12-05):** who puts forward first keeps alternating straight through the whole box, without restarting at a new round. The **organizer chooses which team puts forward first** in the box's first match, using the box setting `firstTeam: 0 | 1` (Response only, default Team A). If Team A opens, it goes A, B, A… by the match's position across every round in the box. Timers work as today: put-forward minutes for the opening group, response minutes for the reply.
- **Ranks:** one ranking window for the whole box. Each captain ranks every spot in every round. "Lock in" covers the whole box, and everything stays hidden until both teams lock or time runs out (then the empty spots are filled at random, per round).
- **Randomized:** each round in the box is drawn on its own when the organizer taps Randomize.
- **Manual (new type):** only the organizer acts. They can place either team in any spot, in any order, with no timers. Nothing is hidden, since only the organizer places. **Confirm** finishes it (every spot of every round filled).
- **Start check** (`selectionStartError`): each round is checked against the rosters (team size ≥ that round's spots) and captains (not needed for Manual).
- **Visibility** stays as today: pending picks are seen only by whoever placed them, and final picks by everyone.
- Each round's layout (matches, players per side, format) is frozen at start into `state.layouts[roundKey]`, so later schedule edits can't reinterpret picks.

### 5.5 Server (`app/api/golf-trips/[tripId]/match-selection/route.ts`)

- New query: `GET ?box=<id>`, and `POST { box, action, … }` with `place` / `remove` carrying `round`. The same actions as today, plus Manual using place / remove / confirm.
- **`?round=` stays** for old single-round records (`golf_trip_match_selection` rows), so in-progress or finished old selections and the website's room keep working.
- The response gains `rounds: SelectionRound[]` and the box id. `turn` carries `round`, and `spots` carry `round`.
- **Confirm:** writes each round's matches into `matchSelectionResults`, `completedMatchDrafts` and `teeMatches`, exactly the way a single round does today, in the same save.

### 5.6 Database (new file `supabase/golf_trip_match_selection_boxes.sql`)

- Table `golf_trip_match_selection_box (golf_trip_id, box_id, selection_type, round_keys text[], version, state jsonb, completed_at, updated_at)` with primary key (trip, box_id). There's a matching `…_box_versions` table for Realtime (version numbers only). It uses the same security model as the existing file: server-only reads/writes, organizer-only create/reset/confirm, a version check on every save, and the trip row locked per save.
- `selection_type` allows `'Manual'`.
- The save check changes from "nobody placed twice" to "**nobody placed twice in the same round**", and every spot's round must be in `round_keys`.
- A round can't sit in a started box if it already has a started row in the old per-round table (refused with a clear message). The old table and its functions are left untouched.
- **Owner runs this SQL in Supabase before the app build that uses it.** Additive only: no existing table changes.

### 5.7 The room (`mobile/`: `TripSelectionRoom`, `MatchSelectionBoard`, `useAppMatchSelection`)

- One room per box. *(As built:)* the room's existing ‹ › round arrows move between the box's rounds (the box loads once; "1 of 2 in this selection" under the round name), and the room jumps to the round whose turn it is.
- **Player list (the picker):** each player shows a mark per round in the box, so captains can see where they're already placed:
  ```
  Cade   R1 ✓  R2 ·
  Cam    R1 ✓  R2 ✓   (greyed once placed in every round)
  ```
  Tapping a spot only offers players not yet placed in **that** round.
- Trip Home's Match Selection section lists boxes (title, type, when, its rounds) instead of rounds.
- Simulator: the mock match selection (`lib/dev/mockMatchSelection.ts`, `mobile/src/lib/mockMatchSelection*`) runs boxes too, with a 2-round Response box, a 2-round Ranks box and a Manual box as conditionals (see the simulator-conditionals pattern).

### 5.8 Edge cases (settled after the builder check; all my calls unless marked)

- **Round Robin boxes** have no session, no room and no database row. They just mark which rounds use Round Robin, and today's Round Robin standings (one shared table across every Round Robin round, `tripHomeDrafts`) stay exactly as they are. A Round Robin box locks (no edit or delete) once one of its rounds has been played.
- **Which methods show:** Match Selection and Manual need exactly two teams, as the room does today. On trips that aren't 2 Teams, the Create sheet offers Round Robin only. The screen itself shows on every trip.
- **Which rounds can go in a box:** rounds already played, or listed in `completedMatchDrafts`, are hidden from the checklist and from "All remaining rounds", and they can't be added.
- **Old saved selections:** a round with a row in the old per-round table (started or finished) shows as its own locked one-round box and keeps using that row through `?round=`. Converting old settings builds boxes only from rounds without an old row. Nothing old is moved or rewritten.
- **Manual with matches already entered:** a Manual room opens pre-filled from the trip's existing `teeMatches` for its rounds. Confirm overwrites only that box's rounds.
- **Older app builds / deploy order:** SQL first, then the website/server deploy (`savedTripSetup` must accept `matchSelectionBoxes` before any app saves it), then the app build. The old keys aren't written twice. A tester on an old build may see out-of-date Match Selection settings until they update, which is accepted for TestFlight.

## 6. What "done" looks like

- The organizer can create, edit and delete boxes on the new screen, laid out as in §5.1, and the rules in §5.3 hold.
- 2-round Response, Ranks, Randomized and Manual boxes each run start to finish, and confirm writes every round's matches.
- The same player can be placed in Round 1 and Round 2 of a box but never twice in one round. This is enforced by the rules **and** the database.
- Hidden picks stay hidden across rounds.
- Old trips with old settings and old saved selections look and work the same.
- Tests: the rules (turn order across rounds, once-per-round, Ranks lock across rounds, Manual, edit locks), the settings validation and the old-settings reader, the route, and the database test (fake-supabase). `npm test` and the mobile tests pass. The two-phone flow is checked in the simulator before a TestFlight build.
- `project_specs.md` gets a short section pointing here.

## 7. Left to the builder

- Box id format, exact sheet copy, the scroll/collapse behaviour of round sections in the room.
- Whether `matchSelection.ts` is generalized in place or a box layer wraps the single-round functions. Either is fine as long as the server, room and simulator share one rule set.
- The order the existing readers move over to `roundMatchChoice`, as long as each step keeps old trips working.
