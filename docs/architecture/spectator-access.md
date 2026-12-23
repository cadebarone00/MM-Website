# Balata Live spectator access (E1)

**Side:** Website + Server
**Date:** 2026-12-15 · **Status:** decided by the owner (E1); implemented in the Phase 1 engine (`lib/website/siteMode.ts`) but **not yet connected to live request handling** (Phase 2).
**Goal:** friends and family can follow The Maroon Masters (January 5–10, 2027) without an account and without being a tester, while score entry, administration, player management, other trips and profiles stay protected.

## Exactly what must be public (and nothing else)
| # | Route | Method | Why it is needed | Evidence |
|---|---|---|---|---|
| 1 | `/balata-live/<code>` | GET | The spectator page for one event. `<code>` = `W` + 5 characters (dashes tolerated). | `app/balata-live/[code]/page.tsx` → `LiveEventPage` |
| 2 | `/balata-live/<code>/tv` | GET | TV / computer board for the same event | `app/balata-live/[code]/tv/page.tsx` |
| 3 | `/tap-in/<code>` and `/tap-in/<code>/tv` | GET | **Existing shared links** from before the rename (Balata Live used to be `/tap-in`). Kept so old links still work. (`next.config.ts` also redirects them.) | `app/tap-in/[code]/page.tsx`, `next.config.ts` |
| 4 | `/watch/<code>` | GET | The older watch page for the same codes (still linked in the wild) | `app/watch/[code]/page.tsx` |
| 5 | `/api/watch/<code>` | GET | The **only** data call those pages make (`LiveHeader`, `LiveTvPage`, `WatchPage` each `fetch('/api/watch/<code>')`). Read-only. | `components/tap-in/*`, `components/platform/WatchPage.tsx`, `app/api/watch/[code]/route.ts` |

Static files those pages use come from the approved asset folders (`/marketing/*`, `/brand/*`, fonts, `/_next/static`), already public in the engine. No cookies and no sign-in are involved.

## What is deliberately NOT public
| Route | Why not |
|---|---|
| `/balata-live` (the directory) and `/api/live`, `/api/app/live` | The directory lists **every** event whose visibility is Public. A friend with one code does not need to browse other people's trips ("must not expose unrelated trips"). The directory is for signed-in people (testers now; owner may make it public at launch). |
| `/api/live/standings`, `/api/live/matches`, `/api/live/players/*`, `/api/broadcast*`, `/api/wagers/*`, `/api/players/*`, `/api/season-*` | Old V1 Maroon Masters endpoints. No spectator page calls them. |
| `/api/tap-in/display`, `/broadcast` | Signed-in only already (the page redirects to sign-in). |
| `/api/app/live-events/<kind>/<id>` | Signed-in event profile; checks membership. |
| `/t/<tournament>/<year>/…` | Public tournament **websites**, a separate feature; not used by the Maroon Masters event. Closed in Pre-Launch unless the owner names a tournament that needs it. |
| Anything under a code (`/balata-live/<code>/admin`, `/score`, …), and **any non-GET** method | Default-deny. The engine only names the two page shapes and one API shape. A test proves `POST/PUT/PATCH/DELETE` to every spectator route is refused. |
| Score entry, tournament admin, player management | All live under `/api/golf-trips/…`, `/api/portal/…`, `/api/app/…`, `/api/platform/…`, `/api/code-tournaments/…`, `/admin`: all protected (tester or admin). |

## How the privacy of one event is kept (data side, read-only checks)
- A code only opens an event that is **not Private**: `find_watch_code()` (`supabase/balata_live_visibility.sql`) adds `live_visibility <> 'private'`. Public and Link-only events open by code; Private events return "missing".
- The server reads as the organizer with the service-role key, then **strips** the reply (`lib/platform/watchView.ts`: `spectatorTrip`, `spectatorTournament`, `spectatorLeague`) so no emails, birthdays, invite codes or private notes leave the server. Photos only where the player shows them publicly.
- The function is `security definer`, callable only by the service role (`revoke … from public, anon, authenticated`). A visitor cannot call it directly through Supabase.
- Codes are 5 random characters from a 31-letter alphabet (~28 million combinations); `/api/watch/<code>` has no rate limit today (**finding S1**, below).

## Setting independent of the website mode
The engine has a separate switch, `spectatorPublic` (default **on**), unrelated to Private / Pre-Launch / Launch. Turning the site to Private does not take spectator pages down; turning `spectatorPublic` off does, and then only testers/admins can open them. Which individual events are viewable is decided by each event's own Public / Link / Private setting, as you asked ("long-term … independent of the website mode, subject to the relevant tournament's visibility settings"). Phase 3 will make `spectatorPublic` an admin setting next to the mode.

## Existing links preserved
`/tap-in/<code>[/tv]`, `/balata-live/<code>[/tv]` and `/watch/<code>` all stay valid, including lowercase and dashed codes, on **both** hostnames until the domain plan retires the old one (see `domain-consolidation.md`: the spectator pages are redirect-safe because they use no cookies).

## Findings that remain open
- **S1 (medium):** `/api/watch/<code>` and the spectator pages have no abuse limit, so a script could try codes. 28 million combinations plus "Private events are hidden" make this low risk, but add a per-IP limit in Phase 2 (edge firewall or a small counter).
- **S2 (low):** `LiveEventPage` pulls the site shell, which asks `/api/account/preferences` on every page. A stranger gets a harmless "not signed in" reply today; once `/api` is gated that call returns 401 and should be skipped for signed-out visitors (Phase 2: small change in `ColorSchemeSync`).
- **S3 (info):** the directory (`/balata-live`) is the one place a Maroon Masters event is **listed** with its code (`/api/app/live` showed it to a signed-out visitor in the audit). In Pre-Launch it becomes tester-only, so the code is no longer discoverable by strangers; spectators need the link you share.
- **S4 (decision):** Is the Maroon Masters 2027 event's visibility Public or Link-only? Either works with this plan; Link-only is the safer choice for a private group because it stops it appearing in the public directory when the directory opens at launch.

## Tests
`lib/website/siteMode.test.ts`: "spectators: only the code pages and the one read-only API are public…", "spectators cannot reach the directory, other pages, writes, or admin/score entry", "spectator access is its own switch…", and the whole-route-tree test, which fails if any other route becomes public.
