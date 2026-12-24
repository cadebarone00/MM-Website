# Records grouped into glass boxes (2026-12-23) — APPROVED by owner 2026-12-23 (BUILT, uncommitted)

**Side:** App (mobile/) + one shared list file (lib/platform/tripRecords/groups.ts). No server reply change, no SQL.

## Why
Step 2 of the owner's Records redesign. Each tab today is one long list (Round alone has 27 records), so you read every line
to find one. The owner wants similar records grouped together in glass boxes, for example all the low scores in one box and
all the per-round scoring counts (Most Birdies through Fewest Doubles or Worse) in the next.

## What the player sees
- Each tab shows a stack of boxes, one per group, with a 16px gutter and a small gap between boxes.
- Each box: the app's Liquid Glass (GlassBacking, dark) where the phone supports it, else today's see-through box; rounded
  card corners, the thin gold outline Records already uses. A small gold title sits at the top inside the box, then the
  records as rows split by hairlines.
- Each row reads like a leaderboard line (owner 2026-12-23):
  ```
  Lowest Round
  68                         Cade Barone
                                    2025
  ```
  Record name on top; under it the big gold number left aligned; on the right who holds it (1 to 3 tied by name,
  4 or more as "# Tied"), with the year they did it under the names (all time only; several years when tied across years;
  NEW in gold instead when it was set on the live trip). Unclaimed shows "Unclaimed" in the number spot.
- Tapping a record still opens its top 10 and the proof, same as today. Year tabs, the player page and the Maroon Masters
  mod are unchanged.

## The groups (owner said "I trust you": these are my calls)
Order inside each box = the order below.

**Round**
1. Low Scores: Lowest Round, Lowest To Par, Lowest Net Round, Lowest Front Nine, Lowest Back Nine, Lowest 9-Hole Round, Highest Round
2. Scoring: Most Birdies, Most Pars, Most Bogeys, Fewest Bogeys or Worse, Most Doubles or Worse, Fewest Doubles or Worse
3. Stretches: Best Start First 3 Holes, Best Finish Last 3 Holes, Best 3-Hole Stretch, Best 6-Hole Stretch, Best Back Nine Turnaround, Biggest Back Nine Collapse
4. By Par: Best on Par 3s, Par 4s, Par 5s
5. The Card: Fewest Different Scores on a Card, Most Different Scores on a Card

**Holes**
1. Best Scores: Lowest Score on a Par 3, Par 4, Par 5
2. Big Numbers: Highest Score on a Hole, Biggest Blow-Up To Par
3. Hole by Hole: Hardest Hole, Easiest Hole, Most Birdied Hole, Never Birdied, Best Average on One Hole

**Streaks**
1. In One Round: the eight ", Round" streaks (Birdies, Pars or Better, Bogeys or Worse, Without a Double, Without a 3-Putt, 1-Putts, Fairways, Greens)
2. Across a Trip: the same eight ", Trip" streaks
3. Round After Round: Rounds Under 80 in a Row, Rounds Under 90 in a Row
4. Matches and Teams: Matches Won in a Row, Matches Unbeaten in a Row, Matches Lost in a Row, Years in a Row on the Winning Team

**Tee and Greens**
1. One Round: Most Fairways Hit, Fewest Fairways Hit, Most Greens Hit, Fewest Greens Hit, Most Drives Missed Left, Most Drives Missed Right
2. Percentages: Best Fairway % Trip, Best Fairway % Career, Best Greens % Trip, Best Greens % Career
3. Short Game: Most Up and Downs, Best Scrambling % Career, Best Round With Under 5 Greens

**Putting**
1. One Round: Fewest Putts, Most Putts, Most 1-Putts, Most 3-Putts or Worse, Most Putts on One Hole
2. Averages: Best Putting Average Trip, Best Putting Average Career, Best Putting on Greens Hit Career
3. Career Totals: Most Holes With No Putt, Most Rounds With No 3-Putt

**One Trip**
1. Scoring: Lowest Trip To Par, Most Birdies, Most Pars, Most Consistent
2. Winning: Biggest Winning Margin, Closest Finish, Biggest Comeback by a Champion, Worst Round by a Champion
3. Round to Round: Biggest Round to Round Improvement, Biggest Round to Round Drop
4. Matches: Most Match Points, Best Match Record

**Career**
1. Played: Most Trips, Most Rounds, Most Holes, Most Strokes
2. Scoring: Best Scoring Average, Best Average To Par, Best Par 3 / 4 / 5 Average, Birdies per Round, Best Bounce Back %, Most Improved Trip to Trip
3. Totals: Most Eagles, Most Birdies, Most Pars, Most Bogeys, Most Doubles or Worse, Most Rounds Under 80, Most Rounds Under 90
4. Finishes: Most Individual Titles, Most Runner-Up Finishes, Most Top 3 Finishes, Most Last Places

**Matches**
1. Record: Most Wins, Best Win %, Most Halves, Most Losses, Most Match Points, Most Matches Won on 18
2. By Format: Best Singles Record, Best Fourball Record, Best Alternate Shot Record
3. Single Match: Biggest Win, Biggest Loss, Biggest Comeback in a Match, Earliest Finish

**Partners and Rivals**
1. Partners: Best Pair, Worst Pair, Most Matches Together
2. Rivals: Most Played Rivalry, Most One-Sided Rivalry, Closest Rivalry, Never Beaten by a Rival

**Teams**
1. Trip Results: Most Team Titles, Biggest Share of the Points, Biggest Team Win, Closest Team Finish, Biggest Team Comeback
2. Team Rounds: Best Team Round, Lowest Best Ball, Lowest Alternate Shot Round

**Courses**
1. Course Records: one row per course (today's list)
2. Course by Course: Hardest Course, Easiest Course, Most Played Course, Best Average at One Course
3. Stretches: Hardest 3-Hole Stretch, Easiest 3-Hole Stretch

**Field** (only four records, so one box)
1. The Whole Group: Best Day by the Group, Toughest Day, Most Birdies by the Group, Most Tied for Low Round

**Milestones**
1. Aces and Eagles: Hole in One, Hole in One on a Par 4, Albatross, Eagle, Two Eagles in a Round, Back-to-Back Eagles
2. Birdies: Three / Four / Five Birdies in a Row, Birdie Every Par 3, Birdie Every Par 5, Birdie 1 and 18, Five Birdies in a Round, Birdie Every Hole on a Course
3. Scoring: Bogey-Free Round, Bogey-Free Nine, All Pars for Nine, Under Par for Nine, Even Par Round, Under Par Round, Break 80, Break 75, Break 70, Round With No Doubles, Same Front and Back No Bogeys, Everyone Under 90
4. Tee to Green: All 18 Greens, Every Fairway, Under 25 Putts, No 3-Putts All Trip
5. Matches: Win a Match With an Eagle, Win 10 & 8, Undefeated Trip, Win Every Match on a Trip, Never Lost a Singles Match
6. Titles: Win the Title by 10, Lead After Every Round, Under Par for a Trip, Back-to-Back Titles, Three Titles, Triple Crown

## Rules
- A box with no records in it (for example Lowest Net Round only exists when handicaps were entered) just shrinks; a box
  with nothing at all is not shown.
- A record not on the list (a future new record) lands in a last box called "More", so nothing ever disappears. A test
  checks every record today is in a named group, so "More" stays empty unless someone forgets.
- The player page (Records Held) stays one list, not grouped.

## Approaches
- **Chosen:** a small shared list (groups.ts) that names each tab's boxes and the record ids in each; the app draws one box
  per group. The record math (records.ts) and the server reply don't change, so scripts/records/audit.py stays in step.
- **Not chosen:** adding a `group` field to every record in records.ts. Mixes the look into the math file and touches all
  ~150 records.

## Non-goals
No new records, no changed numbers, no change to the record detail page, year tabs, player page or server.

## Done =
Every tab shows its boxes in the order above, glass on iOS 26 phones, plain see-through elsewhere, in green and in the
Maroon Masters mod; the "every record has a group" test passes; mobile typecheck passes. Needs the next TestFlight build.
