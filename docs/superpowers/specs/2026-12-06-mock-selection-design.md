**Side:** App (main) + Website and shared `lib/` (Part 1 cleanup only). No server routes, no database changes.

# Mock Selection + Round Robin removed

**Status:** approved by the owner 2026-12-06; built 2026-12-06 (uncommitted, not phone-checked). Builder call: the compliance registry entry `trip-round-robin` was kept (it also covers the Home competition headings).

## 1. Why

Players want to try out Match Selection before (and after) the real one, "just for fun": see what the room looks like, play both teams, and get a feel for how picks could go. The organizer's settings still decide what really happens. At the same time the owner wants the **Round Robin** match selection method gone for good, so selection is only Manual or Match Selection (Response / Ranks / Randomized).

## 2. Goals, non-goals, anti-goals

**Goals**
- Part 1: Round Robin can no longer be chosen as a Match Selection method anywhere (app or website). Its Trip Home card, results screen and rules file are removed.
- Part 2: every trip player can open a **Mock Selection** for any round that is in a Match Selection box, play organizer + both captains, and run it to Confirm.

**Non-goals**
- The **Round Robin / Sixes scoring game** (`lib/platform/game-engine`, `golfTripGames.ts`, `tripGames.ts`) is a different thing and stays.
- Mock Draft (Team Draft) stays greyed out.
- No new website screens.

**Anti-goals (fail even if it "works")**
- A mock sends anything to the server, or another player can see someone's mock.
- A mock changes the real selection, its settings, or its timers.
- A trip that already has Round Robin saved stops loading or loses data.

## 3. Owner decisions (2026-12-06)

1. Mock Selection is available to **all trip players** once a round is in a box; the room opens with an **organizer-type experience**.
2. **Settings** in the mock shows how the organizer set things up (view only).
3. The mock has its **own Start button top right**; the player makes selections for **both teams**.
4. **Four pills under the big box: Manual · Response · Ranks · Random.** The selected pill decides how the mock runs. Whatever the organizer chose is what really happens.
5. Nothing is saved; closing throws the mock away.
6. **Round Robin is removed from the whole app** as a selection method.
7. Mock Draft stays greyed out for now.

## 4. Approaches considered

| | Approach | Trade-off | Picked |
|---|---|---|---|
| **A** | Real `TripSelectionRoom` gets a `mock` mode; a new phone-only hook (`useMockMatchSelection`) loads the real box once, then runs the shared pure rules (`applyBox` / `catchUpBox` / `boxResponse`) locally and returns the same shape as `useAppMatchSelection`. | One room to maintain; rules can't drift from the real thing. | **Yes** |
| B | Separate mock room component. | Duplicates ~500 lines; drifts over time. | No |
| C | Save mocks on the server. | Needless tables/routes; risks others seeing mocks. | No |

## 5. Design

### Part 1: Remove Round Robin (own commit, first)

- `lib/platform/matchSelectionBoxes.ts`: methods are `Manual` and `Match Draft` only. A saved box with method `Round Robin` is **dropped when read** (its rounds return to "Not assigned yet"). *(Builder call, approved with the plan.)*
- Saved setup (`savedTripSetup.ts`): still **accepts** old `method: "Round Robin"` and `roundRobinResults` so old trips keep loading and nothing is deleted from the database. They're just never shown or offered. The app/website no longer write them.
- Remove: `mobile/src/components/trips/TripRoundRobin.tsx`, `components/platform/TripRoundRobin.tsx`, the Round Robin parts of `tripHomeDrafts.ts` (`match.robin`), `TripHomeDrafts.tsx`, `TripHome.tsx`, `mobile/src/app/trips/[id].tsx` (`"robin"` room), `TripSetupEditors.tsx` (method option), website `GolfTripHome.tsx` / `GolfTripSettingsPreview.tsx` / `TripMomentum.tsx` / `TripHomeCompetition.tsx` references, `homeDraft.ts`, `lib/platform/roundRobin.ts` + its test, `scripts/check-round-robin-local.cjs`, and the `featureRegistry.ts` entry. `validRoundRobinResults` moves inline into `savedTripSetup.ts` (or becomes a permissive "any object" check) so the old field still validates. Tests updated.
- Builder checks each Round Robin hit is the **selection method**, not the Sixes game, before removing.

### Part 2: Mock Selection (own commit)

**Entry.** `TripHomeDrafts.tsx`: the "Mock Selection" button is enabled whenever the card's round has a `box` (any box method, since Round Robin no longer exists). Tapping calls `onRoom("mock", round.key)`; `trips/[id].tsx` opens `TripSelectionRoom` with `mock`. Available before, during and after the real selection. The Team Draft "Mock Draft" button stays disabled.

**Hook: `mobile/src/lib/useMockMatchSelection.ts`.**
- One GET of `/api/golf-trips/<trip>/match-selection/box?box=<id>` (read only) for `rounds`, `members`, `rosters`, `captains`, `teamNames`, `box.firstTeam` and the organizer's timer minutes. No polling, no POSTs.
- Holds a local `BoxState | null` (starts `null`, i.e. blank) and a chosen `type` (`Manual | Response | Ranks | Randomized`), initialised to the organizer's box type.
- Builds a `BoxSession` from those rounds with the chosen type. Timer minutes: the organizer's values via `selectionMinutes` (10 when unset, e.g. Manual / Randomized boxes).
- `act(action)` runs `applyBox` locally with a mock viewer: `isOrganizer: true`, and `captainOf` set to the team the action is for (place/remove/lock carry `team`; submit uses the team whose turn it is in Response). A 1s tick runs `catchUpBox` so timers expire and auto-pick exactly like the server.
- Response built with `boxResponse`, then every spot is shown (`hidden: false`, real `profileId`) since the player plays both sides.
- `setType(t)` clears local state to `null` (blank board) and switches the session type.
- Returns the same fields the room uses from `useAppMatchSelection` (`data`, `boxData`, `busy`, `message`, `act`, clock offset), plus `type` / `setType`.
- Manual in the mock: the shared rules treat Manual as open without Start; the mock keeps that (no Start shown for Manual, matching the real room).

**Room: `TripSelectionRoom` gets `mock?: boolean`.**
- Uses `useMockMatchSelection` instead of `useAppMatchSelection` when `mock`.
- Header shows a **Mock Selection** label. Start sits top right (the existing organizer Start, shown because the mock viewer is the organizer).
- **Pill row** directly under the big VS box: `Manual · Response · Ranks · Random`, standard trip pill look; selected pill highlighted.
- The player can act for **both teams**: wherever the room checks `mayActFor` / captain team, mock mode allows either team; Submit / Lock in show per team (as the organizer sees them today).
- Settings panel: unchanged view-only details of the **organizer's** setup; "Edit Match Selection settings" link hidden in mock. Reset works locally.
- Confirm Selections in mock just marks the local state confirmed (shows the finished board); "Go to matches" style links that point at real data are hidden in mock.
- Closing the room drops the hook's state.

**Simulator.** Add a Mock Selection conditional/screen under /dev → Golf Trips (simulator-conditionals rule), running the mock off the simulator's fake trip data.

## 6. Done

- Round Robin can't be picked in app or website; a trip with an old Round Robin box loads, its rounds show as Not assigned yet.
- Any trip player can open a mock for a boxed round, switch between the 4 pills, Start, pick both teams, and reach Confirm in each type; nothing is sent to the server (no POST in network log).
- `npx tsc` (root + mobile) and the relevant tests pass; `node scripts/check-app-first.mjs` passes.

## 7. Left to the builder

Exact pill styling, label placement, and how the simulator feeds fake box data.
