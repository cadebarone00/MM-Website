# Records side by side with their opposites (2026-12-23) — APPROVED by owner 2026-12-24, BUILT 2026-12-24 (uncommitted)

**Side:** App (mobile/) + shared record math (lib/platform/tripRecords/) + the checker (scripts/records/audit.py). No SQL, no
new server route (the records reply just carries more records).

## Why
Step 3 of the owner's Records redesign. Inside each glass box, every record sits next to its opposite (Lowest Round next to
Highest Round, Most Doubles next to Fewest Doubles), so a box reads like the best and the worst of the group at a glance.
Gaps get filled: if Lowest Front Nine exists, Highest Front Nine has to exist too.

## The look (owner 2026-12-23)
```
 LOW SCORES ────────────────────────────────────
 Lowest Round      66  │ Highest Round    104
 Cade Barone     2025  │ Jake Smith      2024
 Sam Lee         2023  │
 ──────────────────────┼────────────────────────
 Lowest Front Nine 31  │ Highest Front Nine 55
 4 Tied                │ Jake Smith      2024
 ──────────────────────┴────────────────────────
 Holes Without a 3-Putt                      41
 Sam Lee                                   2025
```
- Each line of a box holds a pair: the good one on the left, its opposite on the right, split by a thin line.
- Each half: the record name and its number on one line (number on the right of the half, gold). Under it up to 3 holders,
  one per line, name on the left and their year on the right. 4 or more holders = "# Tied", no names.
- Year shows on the All Time tab only. A holder from the live trip shows gold NEW instead of the year.
- Nobody holds it yet: "Unclaimed" in the number spot, no names.
- A record with no opposite takes the full width, same layout.
- Milestones have no opposites: two to a line, in list order.
- Both halves of a line are the same height (the taller one sets it), so lines never shift.
- Long names shrink a little, then end in "…". Long record names wrap to two lines.
- Tap a half = that record's top 10 and proof, same as today.

## The pairs, tab by tab
`Left | Right`. **New** = a record added by this project. A new record uses the same cards, the same minimums and the same
proof as its partner, just sorted the other way (or counting the bad thing instead of the good thing), unless it says otherwise.

### Round
**Low Scores**
- Lowest Round | Highest Round
- Lowest To Par | **Highest To Par** (new)
- Lowest Net Round | **Highest Net Round** (new; only when handicaps were entered, like its partner)
- Lowest Front Nine | **Highest Front Nine** (new)
- Lowest Back Nine | **Highest Back Nine** (new)
- Lowest 9-Hole Round | **Highest 9-Hole Round** (new)

**Scoring**
- Most Birdies | **Fewest Birdies** (new; on a full 18. Expect many at 0, which shows "# Tied")
- Most Pars | **Fewest Pars** (new)
- Fewest Bogeys or Worse | Most Bogeys
- Fewest Doubles or Worse | Most Doubles or Worse

**Stretches**
- Best Start, First 3 Holes | **Worst Start, First 3 Holes** (new)
- Best Finish, Last 3 Holes | **Worst Finish, Last 3 Holes** (new)
- Best 3-Hole Stretch | **Worst 3-Hole Stretch** (new)
- Best 6-Hole Stretch | **Worst 6-Hole Stretch** (new)
- Best Back Nine Turnaround | Biggest Back Nine Collapse

**By Par**
- Best on Par 3s | **Worst on Par 3s** (new)
- Best on Par 4s | **Worst on Par 4s** (new)
- Best on Par 5s | **Worst on Par 5s** (new)

**The Card**
- Fewest Different Scores on a Card | Most Different Scores on a Card

### Holes
**Par by Par** (was Best Scores; now holds both sides)
- Lowest Score on a Par 3 | **Highest Score on a Par 3** (new)
- Lowest Score on a Par 4 | **Highest Score on a Par 4** (new)
- Lowest Score on a Par 5 | **Highest Score on a Par 5** (new)

**Big Numbers**
- **Best Score To Par on a Hole** (new; e.g. -2 for an eagle) | Biggest Blow-Up To Par
- Highest Score on a Hole (full width)

**Hole by Hole**
- Easiest Hole | Hardest Hole
- Most Birdied Hole | Never Birdied
- Best Average on One Hole | **Worst Average on One Hole** (new; same 2-time minimum)

### Streaks
**In One Round** (the ", Round" versions) and **Across a Trip** (the ", Trip" versions), the same pairs in both:
- Birdies in a Row | Bogeys or Worse in a Row
- Pars or Better in a Row | **Doubles or Worse in a Row** (new)
- Holes Without a Double | **Holes Without a Birdie** (new)
- 1-Putts or Better in a Row | **3-Putts or Worse in a Row** (new; putts tracked, stops on an untracked hole)
- Fairways in a Row | **Fairways Missed in a Row** (new; par 3s skipped, like its partner)
- Greens in a Row | **Greens Missed in a Row** (new)
- Holes Without a 3-Putt (full width)

**Round After Round**
- Rounds Under 80 in a Row | Rounds Under 90 in a Row (close siblings, no clean opposite)

**Matches and Teams**
- Matches Won in a Row | Matches Lost in a Row
- Matches Unbeaten in a Row | **Matches Without a Win in a Row** (new; losses and halves)
- Years in a Row on the Winning Team | **Years in a Row on the Losing Team** (new)

### Tee and Greens
**One Round**
- Most Fairways Hit | Fewest Fairways Hit
- Most Greens Hit | Fewest Greens Hit
- Most Drives Missed Left | Most Drives Missed Right (only once a trip tracked the side)

**Percentages**
- Best Fairway %, Trip | **Worst Fairway %, Trip** (new)
- Best Fairway %, Career | **Worst Fairway %, Career** (new)
- Best Greens %, Trip | **Worst Greens %, Trip** (new)
- Best Greens %, Career | **Worst Greens %, Career** (new)

**Short Game**
- Most Up and Downs | Best Round With Under 5 Greens (siblings)
- Best Scrambling %, Career | **Worst Scrambling %, Career** (new)

### Putting
**One Round**
- Fewest Putts | Most Putts
- Most 1-Putts | Most 3-Putts or Worse
- Most Putts on One Hole (full width)

**Averages**
- Best Putting Average, Trip | **Worst Putting Average, Trip** (new)
- Best Putting Average, Career | **Worst Putting Average, Career** (new)
- Best Putting on Greens Hit, Career | **Worst Putting on Greens Hit, Career** (new)

**Career Totals**
- Most Holes With No Putt | Most Rounds With No 3-Putt (siblings)

### One Trip
**Scoring**
- Lowest Trip To Par | **Highest Trip To Par** (new; finishers only, like its partner)
- Most Birdies | **Fewest Birdies** (new; a player's whole trip, every own-ball round finished)
- Most Pars | **Fewest Pars** (new; same rule)
- Most Consistent | **Least Consistent** (new; biggest gap between best and worst round, 3+ rounds)

**Winning**
- Biggest Winning Margin | Closest Finish
- Biggest Comeback by a Champion | Worst Round by a Champion (siblings)

**Round to Round**
- Biggest Round to Round Improvement | Biggest Round to Round Drop

**Matches**
- Most Match Points | **Fewest Match Points** (new; played 3+ matches that trip)
- Best Match Record | **Worst Match Record** (new; same 3-match minimum)

### Career
**Played**
- Most Trips | Most Rounds (siblings)
- Most Holes | Most Strokes (siblings)

**Scoring**
- Best Scoring Average | **Worst Scoring Average** (new)
- Best Average To Par | **Worst Average To Par** (new)
- Best Par 3 Average | **Worst Par 3 Average** (new)
- Best Par 4 Average | **Worst Par 4 Average** (new)
- Best Par 5 Average | **Worst Par 5 Average** (new)
- Birdies per Round | **Doubles or Worse per Round** (new)
- Most Improved Trip to Trip | **Biggest Decline Trip to Trip** (new)
- Best Bounce Back % (full width)

**Totals**
- Most Birdies | Most Doubles or Worse
- Most Pars | Most Bogeys
- Most Rounds Under 80 | Most Rounds Under 90 (siblings)
- Most Eagles (full width)

**Finishes**
- Most Individual Titles | Most Last Places
- Most Runner-Up Finishes | Most Top 3 Finishes (siblings)

### Matches
**Record**
- Most Wins | Most Losses
- Best Win % | **Worst Win %** (new; same 5-match minimum)
- Most Match Points | Most Halves (siblings)
- Most Matches Won on 18 | **Most Matches Lost on 18** (new)

**By Format**
- Best Singles Record | **Worst Singles Record** (new)
- Best Fourball Record | **Worst Fourball Record** (new)
- Best Alternate Shot Record | **Worst Alternate Shot Record** (new)

**Single Match**
- Biggest Win | Biggest Loss
- Biggest Comeback in a Match | **Biggest Blown Lead in a Match** (new; the losing side of the same matches)
- Earliest Finish (full width)

### Partners and Rivals
**Partners**
- Best Pair | Worst Pair
- Most Matches Together (full width)

**Rivals**
- Most One-Sided Rivalry | Closest Rivalry
- Most Played Rivalry | Never Beaten by a Rival (siblings)

### Teams
**Trip Results**
- Biggest Team Win | Closest Team Finish
- Most Team Titles | Biggest Share of the Points (siblings)
- Biggest Team Comeback (full width)

**Team Rounds**
- Lowest Best Ball | **Highest Best Ball** (new)
- Lowest Alternate Shot Round | **Highest Alternate Shot Round** (new)
- Best Team Round (full width)

### Courses
**Course Records** (full width, one row per course, as today)

**Course by Course**
- Easiest Course | Hardest Course
- Best Average at One Course | **Worst Average at One Course** (new; same 2-round minimum)
- Most Played Course (full width)

**Stretches**
- Easiest 3-Hole Stretch | Hardest 3-Hole Stretch

### Field
**The Whole Group**
- Best Day by the Group | Toughest Day
- Most Birdies by the Group | **Most Doubles or Worse by the Group** (new)
- Most Tied for Low Round (full width)

### Milestones
Same six boxes as now (Aces and Eagles, Birdies, Scoring, Tee to Green, Matches, Titles), two to a line, in order.

## Rules
- New record ids follow the existing style (for example `round.frontHigh`, `round.fewestBirdies`, `streak.doublesTrip`).
- Every new record goes into records.ts AND scripts/records/audit.py, worked out separately in each, and the audit check
  must still pass. Each new record gets a hand-worked test in tripRecords.test.ts.
- The groups list (groups.ts) changes from a list of ids to a list of lines, each line one id or a pair of ids. The test
  still checks every record sits on a line, and now also that each id is used once.
- A pair where one side has no rows still shows both halves (the empty one says "Unclaimed"). A pair where the record
  itself is missing (Net, Missed Left/Right on trips that didn't track it) shows nothing.
- The player page (Records Held) stays one list.

## Approaches
- **Chosen:** each "opposite" is its own record in records.ts, using the same helpers with the sort flipped. Simple to check,
  each one gets its own top 10 and proof page.
- **Not chosen:** one record with a "best" and a "worst" end. Fewer ids, but the detail page, ranking and audit all assume
  one direction per record, so it would touch far more.

## Done =
Every tab shows its pairs as above in green and in the Maroon Masters mod; all new records tested by hand; the audit check
passes; tripRecords + groups tests pass; mobile typecheck passes. Needs the next TestFlight build.
