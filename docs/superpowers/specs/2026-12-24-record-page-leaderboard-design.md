# A record's page reads like the Indi leaderboard (2026-12-24) — APPROVED by owner 2026-12-24 ("exactly"), BUILT (uncommitted)

**Side:** App (mobile/). No server change, no SQL: the records reply already carries every row and its proof cards.

## Why
Owner 2026-12-24: when you tap a record, it should look like our individual leaderboard, so you can see at a glance who
leads and who is tied. The right side has one column, the record, instead of TOT / THRU / TDY. Tapping a name drops down our
scorecard with the holes that set the record highlighted.

## The look
```
 LOWEST ROUND
 POS  PLAYER                         RECORD
 ─────────────────────────────────────────
  1   (CB) Cade Barone   2025            66
 T2   (SL) Sam Lee       2023            68
 T2   (JS) Jake Smith    2024            68
  4   (DW) Drew Weisser  2026            70
```
- The same rows as the Golf tab's Indi leaderboard: gold place chip, round initials or photo (30), Spectral name, the year
  small under the name (All Time only; gold NEW for the live trip). A tie shows "T2", like a golf leaderboard.
- One number column on the right, headed RECORD (the record's own number, e.g. 66, -4, 7, 52.4%, 3 & 2).
- Rows for a place, not a person (Hardest Hole, Course by Course, Toughest Day), show the course or hole in the player
  spot, with no photo. Pairs and rivals show both names ("Cade & Sam", "Cade vs. Sam").
- Same 10 rows as today (ties at 10th all kept), then "# More" when a tie runs longer.

## Tap a row
- The row drops down, right under itself, the scorecard from the player sheet (Hole / Par / Score, OUT and IN, circles and
  squares), with the holes that set the record outlined in gold. Putting records show a Putts row the same way.
- Tap again to fold it up. One open at a time; nothing open at first.
- Records with no single card keep what they show today inside the drop-down: year by year lines (career records), the
  matches (match records), "Started / Ended" (streaks across a trip), and a line per round (Hardest Hole). Below that, a
  link to the player's page.

## Approaches
- **Chosen:** reuse the player sheet's scorecard (export it from TripPlayerCard.tsx with a `lit` holes option) and the
  Indi leaderboard's row styles. One scorecard look everywhere, as the owner's one-scorecard rule asks.
- **Not chosen:** open the full player slide-up sheet. It is built for one trip's live round and would show the wrong
  round and stats for a record from another year.

## Done =
Tap any record in green and in the Maroon Masters mod: a leaderboard with POS, PLAYER and RECORD; ties share the place;
tap a row and the scorecard drops down with the record's holes outlined. Mobile typecheck and app tests pass. Needs the next
TestFlight build to see on the phone.
