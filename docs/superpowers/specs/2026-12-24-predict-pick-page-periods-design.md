# Predict: one box per bet, Trip / Day / Round inside the pick page, cream boxes

**Side:** App (no Server, no SQL)
**Date:** 2026-12-24
**Status:** owner approved 2026-12-24; BUILT 2026-12-24 uncommitted. Part 2's cream paper look was built, then DROPPED the same day by the owner for glass boxes with a moving top-right corner glow (GlassGlowBox); the Part 2 text below is history. The box is named Team Winner again. Not phone-checked, needs a TestFlight build

## Why

The owner (2026-12-24) wants the Predict graphs and boxes to be "awesome", starting with Team Head to Head and then using
its style for every other bet. Two Kalshi screenshots are the reference:

- Kalshi's home "Wyoming vs Tulane" box: a roomy light box with a soft colour coming from a top corner, a small label, a
  big title, two teams each underlined in its colour, a price pill per team, and the volume at the bottom.
- Kalshi's pick page: "Game Lines / Game Props" words as tabs, with rows under them ("Spread", "Point Total") that open
  and close.

Today the main Predict screen has a Trip / Day / Round selector with drop-down lists, and every bet shows once per day or
round you pick. The owner wants that selector gone from the main screen. You tap a bet, and choose the time inside it.

## Goals

- The main Predict screen is shorter: each bet shows once.
- Inside a pick page: Trip, Day, Round as plain word tabs. Day and Round show a row per day / round that opens like a
  drop-down.
- The Team Head to Head box on the main screen is cream slip paper with a colour accent in a top corner that drifts a
  little, sized like the Kalshi box.
- The look is built so the other bets can take it next.

## Not doing

- No change to odds, prices, settlement, parlays, slips, the wallet, the ticker or any server code.
- No new look for the other bets' boxes yet (they keep today's dark glass). Only their place moves (once on the main
  screen, tabs inside).
- No change to the Player Head To Head card's own Today / Trip picker.

## Would be a failure

- A day or round bet you could reach before can no longer be reached.
- Cream boxes with text too faint to read in sunlight (ink must stay dark; prices use the slip's darker green and red).
- The corner colour is loud, fast, or reads as a blob. It should be the quiet living-light feel.
- The page jumps around when a row opens (owner rule: fixed layout, no shifting above what you tapped).

## Approaches

1. **Group the bets, keep the pieces (picked).** The bets, pools and prices stay exactly as they are. A small new helper
   groups the same bet across Trip / Day / Round. The main screen draws one box per group; the pick page gets the group
   and draws tabs and rows around the parts it already has (chart, Team table, Spread box, Points Total box, option list).
   Lowest risk three days before the Dec 27 freeze.
2. **Rebuild the pick page as a new screen.** Cleaner file, but it re-does the chart, the scrubbing and the buy flow that
   already work. Not worth it now.
3. **Keep the selector, just restyle it as tabs on the main screen.** Does not do what the owner asked (the choice moves
   inside the pick page).

The owner handed over the how; approach 1 is my call.

## The design

### Part 1: where things live (all bets)

**Main screen (TripPredict.tsx)**

- The Trip / Day / Round glass control and its drop-down list are removed. Team · Individual · Props stays.
- Each bet shows once. The box shows the whole-trip prices when the bet has a trip version; if it does not, it shows the
  live day / round (or the next one up) and says which in its small label ("Day 2", "Round 3").
- Team tab: the Overall / Matches word tabs now always show (they used to need a day or round picked).
  - Overall: one box per team bet.
  - Matches: a row per round ("Round 1  LIVE ⌄"). Opening a row shows that round's match boxes. The live round starts
    open, or the next one up. A round with no matches yet says "Odds will show when matches are announced" inside its row.
- Finished days / rounds are still reachable (inside the pick page and the Matches rows), greyed, tagged FINAL.

**Pick page (PredictBetSheet.tsx)**

```
DAY 2 TEAM                      ← gold label, follows what's open
Team Head to Head
Mon, Dec 22, 8:00 AM
[chart]

Trip      Day      Round        ← plain words, the picked one bold with a gold line

Round 1   FINAL             ⌄
Round 2   LIVE              ⌃   ← open
   Team table · Spread · Points Total
Round 3   UPCOMING          ⌄
```

- Tabs: only the ones this bet really has. Same rule as today: Round shows only when some day has two rounds; otherwise
  Day covers it. A bet with only one period shows no tabs and no rows (as today).
- Trip: its content shows straight away, no rows.
- Day / Round: a row per day / round. One row is open at a time; tapping another closes the first. Tapping the open row
  leaves it open (my call: something is always showing, so the chart always has a bet).
- The chart, the gold label, the start time and the volume follow the open row.
- Opens on Trip. Picking Day or Round opens the live one, else the next one up, else the last.
- Opened from Biggest Movers, a notification or a price button: it opens on the tab and row that bet belongs to.
- State tags as today: LIVE (red), UPCOMING only on the next one on deck, FINAL greyed. A FINAL row still opens to look;
  its prices can't be bet (already how decided bets behave).
- Rows open under what you tapped; nothing above the tapped row moves.

**New helper:** `mobile/src/lib/predictPeriods.ts` (+ test). Given the trip's bets, it returns groups: one per bet (and
gross / net kind), each with its periods `{ scope: "trip" | "day" | "round", n, state }` in order, and which period the
main box shows. The rules that today live inside TripPredict (tripCards, sessionCards, dayCards, sessionState, dayState,
tagOf) move here so they can be tested.

### Part 2: the cream look (Team Head to Head first)

A mockup of this part is shown to the owner and approved before it is built.

**Main-screen box (Kalshi football box)**

```
╭◜ colour from this corner ─────────────────╮
│  TEAM · TRIP            Mon, Dec 22       │
│  Team Head to Head                        │
│                                           │
│  Team Latto                     [ 54% ]   │
│  ─────────                                │
│  Team Barone                    [ 46% ]   │
│  ─────────                                │
│  Vol 1,240                                │
╰───────────────────────────────────────────╯
```

- Paper: the slip's cream `#f6f1e4`; text in the slip's ink `#2a1d17`. Both become named theme colours so slips and
  boxes share them.
- Each team's name has a short line under it in the team's colour. Price pills are outlined, price in the slip's green.
- My call: the box shows just the two teams and their win price (plus Tie when there is one). The spread wheel and the
  rest move inside the pick page, where they already are. This is what makes it Kalshi-sized.
- A price pill still opens the buy keypad; anywhere else on the box opens the pick page.

**Corner accent**

- A soft wash of colour that starts in a top corner and fades out along the top edge and down, inside the box's rounded
  corner. No hard shape.
- Colours: the trip's main colour (green; maroon on Maroon Masters) and brass gold. Each box picks its corner (left or
  right) and its colour from a fixed pattern by its place in the list, so neighbours differ and a box never changes its
  accent between visits.
- It drifts slowly on the living-light clock (so it is in step with the rest of the app), and stands still with Reduce
  Motion on. Where the Skia glow field is not in the build, it is a still gradient.

**Inside the pick page**

- The Team table box, the Spread box and the Points Total box become the same cream paper with ink text, each with its
  own corner accent. Price cells are outlined in ink like the slip's Sell button.
- The chart stays on the dark sheet (my call: the team-coloured lines pop there, and the cream boxes look like slips on
  a table).
- The rows (Round 1, Round 2…) sit on the dark sheet as plain lines of text with a thin rule between them.

### Order of work

1. Part 1 for every bet (helper + tests, main screen, pick page tabs and rows, Matches rows).
2. Mockup of Part 2, owner picks.
3. Part 2 on Team Head to Head.
4. Later, one at a time with the owner: the other bets take the look.

## Left to the builder

- The exact row heights, type sizes and the fade curve of the accent (within DESIGN.md).
- How the group is passed into PredictBetSheet (one `periods` prop is the suggestion).
- The Trip simulator gets controls for: a bet with all three tabs, a bet with only Day, a FINAL row, a LIVE row.

## Done looks like

- tsc and the tests pass (new predictPeriods tests: grouping, which tabs show, which row opens, states).
- In the Predict sample / simulator: no selector on the main screen, each bet once, tabs and rows inside, every day and
  round bet still reachable, deep links land on the right row.
- Team Head to Head matches the approved mockup on green and on Maroon Masters.
- Needs a TestFlight build and a phone check by the owner.
