**Side:** App (mobile/) + Server (API + one SQL file)

# Live drills — friends see you doing a drill (2026-12-12, APPROVED + BUILT uncommitted; SQL not run)

Owner 2026-12-12: build the functions now; each drill's rules + scoring come later. Until then the card's score shows "—"
and the in-drill screen is just LIVE + Finish Drill. Never-finished drills stop showing after 3 hours.

## What it does
When a friend taps **Start Drill**, they show up live in Friends, just like a friend on the golf course.

## Who sees it
Same rule as live rounds: Public profile = anyone, Private = friends only. No extra setting.

## The card (Friends → Live Today, and the Playing tab)
Drill version of the live player card:
- **No left box** (no hole number / par / yards / F).
- Picture + name pushed to the left, **drill name under the name** (where the course goes on a round).
- **Drill score on the right**, right-aligned (where +3 / 75 (+3) goes on a round).
- Same LIVE / FINAL outline + rules as rounds: red LIVE while doing it, gold FINAL after it's finished until midnight.
- Tap → their profile (no live drill sheet yet).

## How it works
1. **SQL (owner runs once):** `supabase/drill_sessions.sql` — new table `drill_sessions`: who, which drill, score text, started at, finished at.
2. **Server:** `POST /api/app/drills` (start), `PATCH /api/app/drills/<id>` (update score / finish). The friends live list (`/api/app/live-rounds/friends`) also returns friends' drills from today, with the same Public/Private rule.
3. **App:** Start Drill → starts a session (instead of the placeholder popup). Friends page shows drill cards with the new layout. Simulator: a drill card in Building blocks → Friends' live rounds.

## Open owner decisions
- **What is the Around the World score?** The drill game isn't built yet. Need the rules (balls, distances, what counts as finishing) to know what the score looks like (e.g. "6/8 made", "Station 3", a time).
- Build the drill game first, or the live part first (score shows "Started" until the game exists)?

## Done =
Friend starts Around the World → within ~30s they appear in my Friends with the drill card; finishing turns it gold FINAL; gone after midnight. Type check + tests pass; card checked in the simulator.
