# Balata: Scaling rules (be ready for 50,000 monthly users)

**Status:** decided by the owner on 2026-12-16. Everyone who writes code for Balata (people and agents) follows this, next to `app-first.md`. When you plan a feature, check it against section 3. When you think about paying for a bigger server, read section 5 first.

---

## 1. The big idea in one paragraph

Big live apps (Kalshi, Robinhood, live sports apps) feel instant with millions of users because **the server does work only when something actually happens, does it once, and tells the phones**. Phones never sit there asking "anything new?" every few seconds. Balata follows the same idea, sized for golf: scores change every few minutes, not every millisecond, so we need the cheap parts of it, not their whole machine.

## 2. The seven tricks (what the big apps do, and what Balata uses)

| # | Trick | Plain English | Balata |
|---|---|---|---|
| 1 | Compute once, share with everyone | When something changes, work out the result one time, save it, and let every viewer read that saved answer | **Yes.** Predict odds are worked out once per change (2026-12-16), not once per viewer |
| 2 | Server tells the phone | One open connection per phone (Supabase Realtime). The server sends "look again" when something changes | **Yes.** The main rule. See section 3 |
| 3 | Send only what changed | Send "hole 7 is a 4", not the whole round | Later, only if a screen's download gets big |
| 4 | Hot data in fast memory | Live numbers in RAM, the database is the permanent record | Not needed yet (way past 50k users) |
| 5 | Separate jobs on separate machines | Trading, prices and logins scale on their own | Not needed yet. Vercel already runs each `/api` route on its own |
| 6 | Show the tap right away | The screen changes instantly, the server checks in the background, undo if it says no | **Yes** where it matters (reactions, scoring) |
| 7 | Store static stuff close to people (CDN) | Pictures, logos and videos come from a nearby server | **Yes.** Vercel + Supabase Storage already do this |

## 3. Rules for all code (new and changed)

1. **No screen asks the server more often than every 60 seconds.** Anything that must feel live uses a "look again" signal (trick 2) plus a slow safety check (60 s for live screens, 5 min for the rest).
2. **Signals carry no private data.** Only "X changed". The phone then re-downloads through the normal logged-in `/api` route, which checks permissions. Channel names may be guessed; that must reveal nothing.
3. **Signals are sent by the server after a save succeeds**, fire-and-forget. A failed signal never fails the save.
4. **The phone that made the change updates itself.** It doesn't wait for its own signal.
5. **Timers stop when the app is in the background** and the screen loads once when the app comes back.
6. **Heavy math runs once per change, never once per viewer.** If many people look at the same result, save the result.
7. **"Already done" is remembered in the database, not server memory.** Vercel runs many copies of the server; one copy's memory is invisible to the others.
8. **Every new table that gets searched gets an index** on the columns it's searched by.
9. **A clock that only counts on the phone (countdowns, "2 min ago") is fine every second.** It never calls the server.

Where the code lives: channel names + safety times in `lib/platform/liveSignals.ts` (shared), the server sender in `lib/platform/liveSignalServer.ts`, the phone listener in `mobile/src/lib/liveSignal.ts`.

## 4. What the "tell, don't ask" change does (numbers, 2026-12-16)

These are estimates, not measurements. Assumed at **50,000 monthly users**: ~10,000 use it on a given day; a busy Saturday morning has ~2,000 phones open at once (golfers keep the app open during a round).

| | Before (timers) | After |
|---|---|---|
| Server calls per open phone | ~10–15 a minute | ~1–2 a minute |
| Busy Saturday | ~500 calls a second | ~50 a second |
| Calls per month | ~90 million | ~9 million |
| Database size likely needed | XL+ (~$210+/mo) | Small–Medium (~$15–60/mo) |

Example: one round with 4 golfers and 10 friends watching was ~200 server calls a minute; now it's a few calls each time a score is entered.

Rollout: `project_specs.md` → "Phones get told instead of asking — the app-wide speed-up" (4 phases).

## 5. When to pay for more (owner decision 2026-12-16)

**Don't pay for size ahead of time.** Moving up a database size is one click and a couple of minutes of restart. Upgrade when the numbers say so.

**Supabase database size by monthly users (after the change, rough guide):**

| Monthly users | Size | About |
|---|---|---|
| up to ~2,000 | Micro (today) | $10/mo, covered by Pro's credit |
| 2,000–10,000 | Small | ~$15/mo |
| 10,000–30,000 | Medium | ~$60/mo |
| 30,000–60,000 | Large | ~$110/mo |

Plus: Supabase Pro $25/mo, Vercel Pro $20/mo. Live connections: Supabase Pro includes 500 phones connected at the same moment, then about $10 per extra 1,000 (≈ $15/mo at 2,000 at once). The free plan allows 200, fine for testers only.

**Upgrade triggers (check these, not guesses):**
- Supabase → Reports → Database: CPU stays **above ~70%** at busy times → move up **one** size.
- Supabase → Reports → Realtime: peak connections near the plan's limit → expect the per-1,000 charge, or move plan.
- Vercel → Usage: Active CPU or function calls near the plan limit → find the route (Observability) before paying more; it's usually a timer or repeated math (rules 1 and 6).
- The app feels slow and the database is not busy → it's the code, not the server size. Look for missing indexes (rule 8).

## 6. Decision log

- **2026-12-16** Vercel free plan went over CPU (4h20m / 4h). Cause: Predict refresh math + phone timers. Predict fixed (1,000 simulations, 1-minute spacing per trip, database-remembered, "odds"/"market" signals).
- **2026-12-16** Owner: prepare for 50,000 monthly users now; keep the database on Micro; approved the 4-phase "tell, don't ask" rollout; this file records the rules.
- **2026-12-16** "Tell, don't ask" built in 4 phases (live Play rounds + watching + comments; trip screens; Messages on a secret per-person channel; invites, lobby, tourneys, leagues, Home board). No app screen now asks the server more often than every 60 s while its signal is connected. Optional Vercel setting `LIVE_SIGNAL_SECRET` keys the secret personal channel names. Not yet deployed or phone-checked.
- **2026-12-17** Database shortcuts (`supabase/scaling_indexes.sql`, 14 indexes), new profile photos 512 px, one-time photo shrink script (`scripts/shrink-profile-photos.ts`), and all automatic checks green again (access rules for every route; Windows line-ending fixes in tests).
