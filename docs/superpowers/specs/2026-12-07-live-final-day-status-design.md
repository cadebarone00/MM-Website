# Live → Final for the rest of the day (+ multi-round days)

**Side:** App (+ Server: the live round replies gain a "day status")
**Status:** Approved + BUILT 2026-12-07 (uncommitted). Server whole-day mode only when the app sends `?day=1` (older builds +
notifications + reactions keep the 60-minute Final). `lib/platform/liveRoundDay.ts` (+ tests). League: a submitted group
has no submit time, so a League round still drops off when submitted instead of showing FINAL (gap).
**Builds on:** `2026-12-06-friends-live-rounds-design.md`, `2026-12-07-live-round-profile-and-app-balata-live-design.md`

## 1. What

Today a finished round shows "Final" for 60 minutes, then the player looks like they never played. Instead:

- **Playing:** red ring + red **LIVE** box on their photo (as now).
- **Done for the day:** a **thicker gold ring** + gold **FINAL** box. It stays until the day ends.
- **More rounds later the same day** (Trip / Tourney / League with another round dated today): they stay **red LIVE**
  between rounds, and the line under Handicap · Sc. Avg. · Career Low on their live sheet lists only that day's rounds.

## 2. The four states (one per player, worked out on the server)

| State | When | Photo + Friends tag | Sheet line (under Handicap · Sc. Avg. · Career Low) |
|---|---|---|---|
| live | a round is being played | red ring, red LIVE | ● LIVE / `Thru 5 · 82 pace · Now on 6` (unchanged) |
| between | ≥1 round finished today, another round today not started | red ring, red LIVE | ● LIVE / `Round 3 Final, Round 4 Upcoming` |
| final | every round today is finished | thicker gold ring, gold FINAL | FINAL (gold) / `Round 3 Final, Round 4 Final` (one round that day: just FINAL) |
| none | no round today | nothing | — |

- Only that day's rounds are listed (rounds 3 and 4 on the day they're played, not 1–4).
- Final and Upcoming are separated by a **comma**, not a dot.
- When the next round starts, the line goes back to the normal live line (Thru · pace · Now on).
- Play rounds have no schedule, so they only go live → final.
- League = one round per day, so live → final.
- "The day" ends at midnight (the same "today" the live rounds code already uses).

## 3. Where it shows

1. **Profile photo** (someone else's profile): states above. Tapping the photo still opens the live sheet. Between rounds
   and when final, the sheet shows the day's last finished round (today it would say "This round isn't live anymore").
2. **Friends list tag** (built today): red ● LIVE for live/between, gold FINAL for final. Order: live/between first, then
   final, then everyone else A–Z.
3. **Playing tab**: friends who are final stay on it (FINAL card) for the rest of the day instead of 60 minutes.

## 4. Pieces

- **Server** (`lib/platform/liveRounds*.ts`): a pure `dayStatus(rounds today, now)` → `{ state, rounds: [{ number, status:
  final | live | upcoming }] }`, with tests for each row of the table. The friends list, Playing tab, profile and watch
  replies carry it. The 60-minute window is replaced by "rest of the day" for these screens (the Live Activity keeps its own).
- **App**: ProfileHero gold ring/box; friends.tsx tag + order; LiveRoundSheet line.
- **Simulator** (owner rule): the live round simulator gets **Between rounds** and **Final (rest of day)** states, with a
  2-round day, so each look shows on the real profile + sheet.

## 5. Heads-up: shared files

The other agent's live round work has uncommitted changes in `ProfileHero.tsx`, `LiveRoundSheet.tsx`,
`liveRoundsServer.ts`, `watchServer.ts` and `friends.tsx`. Building this on top is safest **after that work is committed**.

## 6. Done

Tests for every table row, app type check clean, simulator shows live / between / final on the real screens, owner checks
on the phone.
