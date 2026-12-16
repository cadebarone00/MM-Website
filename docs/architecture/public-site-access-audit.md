# Public-site access audit (Phase 0) — findings

**Side:** Website + Server
**Date:** 2026-12-15; implementation status reviewed 2026-12-16. **Status:** audit findings remain; local access implementation updated, not deployed. No hosted database or production setting was changed.
**Companion files:** [public-site-access-inventory.md](public-site-access-inventory.md) (every page and API route, 9 columns) and `public-site-access-inventory.csv` (same data, for filtering). Spec: `project_specs.md` → "Balata public website foundation".

## How this was done (all read-only)
1. Read `middleware.ts`, `lib/website/publicSite.ts`, `lib/account/accessPolicy.ts` / `accessGate.ts`, `next.config.ts`, and every `app/**` route file by script (332 API routes, 232 pages, 3 other route handlers; 76 `page.app.tsx` files are app-build only; 0 server actions).
2. **Signed-out GET requests** to our own live site (`https://www.balatagolfapp.com`), one per route (412 requests), using dummy IDs and no secrets. Nothing was written; state-changing routes (sign-up, login, cron, push test, sign-out, delete) were **not** probed.
3. **Read-only Supabase checks** using the public anon key that already ships in the app: the public `/auth/v1/settings` document, and 213 table names asked for **zero rows** with a row count (`limit=0`). No row contents were read.
4. Vercel project and domain settings read through the Vercel connector (no setting changed).
5. Static assets inventoried from `public/`; storage buckets from `supabase/*.sql`.

**Limits (honest):** I did not create an account, so I could not test what a *signed-in* stranger can read. I could not read hosted Supabase RLS policies directly, only the SQL files in the repo. Vercel environment *values* were not read (so I can't tell whether `MAROON_ACCOUNT_ENFORCEMENT` is on in production). The `.env` on this machine points at one Supabase project; I assumed it is the production one.

---

## Findings, most serious first

### F1 — HIGH · Supabase sign-up is open at the source
`GET /auth/v1/settings` on the hosted project returns `disable_signup: false` (email sign-up on, email confirmation required; only the email provider shows as enabled, which also makes me ask whether the `.env` on this machine is the production project, since Google/Apple sign-in are built — please confirm which project is production). Our own `/api/auth/signup` route is only one door: the anon key is public (it is in the app), so anyone can call Supabase's sign-up directly and get a real account and token. **Closing our route does not close registration.**
*Proposed fix (owner step):* Supabase dashboard → Authentication → Sign In / Providers → turn off "Allow new users to sign up" for Pre-Launch. Testers are then created by an admin (invite) instead. Our `/api/portal/admin/invite` already uses the admin invite call, which still works with sign-ups off. This is a production setting, so **I have not changed it**. Switching it also affects the in-app sign-up flow (see "Mobile impact").

### F2 — HIGH · A valid login already opens the private `/api`
Middleware never checks `/api` (the whole prefix is public in `publicSite.ts`). Each route does its own check, and after F1 any self-registered account passes the "signed in" checks. What stops them is route-by-route rules and the account-lifecycle gate (`accessGate.ts`, off unless `MAROON_ACCOUNT_ENFORCEMENT=on`, state in production unknown). That is not the "tester only" rule you asked for.
Auth evidence: of 332 routes, 145 show no sign-in call in the route file itself (15 are thin wrappers; the rest call shared handlers whose names my scan can't always recognise). Probe says what strangers actually get: of 184 GET routes probed, **110 answered 401**, **37 answered 200**, 37 answered 4xx/5xx (dummy IDs). The Phase 1 test matrix must prove every "delegated or none" row.
*Proposed fix:* a tester gate in middleware for `/api` and pages (see spec).

### F3 — HIGH · Direct database access bypasses our website entirely
With only the public key and no login, 22 tables return rows (counts via `limit=0`; contents not read): `archived_scorecard_holes` (2,790), `archived_scorecard_rounds` (159), `archived_shot_videos`, `broadcast_*` (5 tables), `live_roster` (10), `live_roster_assignment_locks`, `live_round_state`, `live_courses`, `live_tournament_settings`, `live_active_season`, `player_profile_overrides` (19), `round_format_setups` (22), five `*_odds_snapshots` tables, `team_winner_pair_odds` (1,020). The repo's SQL shows these are deliberate `using (true)` read policies for the old Maroon Masters public pages, but they are reachable from anywhere. A further 30 tables answer "200 with 0 rows" to a stranger (grant exists, RLS hides rows). 146 tables refuse the anon key. **`profiles` shows 0 rows to anon (good).**
What a *signed-in* account can read is decided by `to authenticated` policies I could only inspect in SQL files. Because of F1, "authenticated" currently includes anyone. Mobile uses Supabase directly only for sign-in/sign-up/password reset (no `.from()`, no Realtime, no Storage in `mobile/src`).
*Proposed:* (a) owner decides whether the V1 public tables stay readable; (b) after F1 is closed, do an RLS review of `to authenticated` policies; (c) tester removal for direct access: the existing PostgREST pre-request hook `reject_deleted_accounts()` (`supabase/account_deletion.sql`) already runs before every direct request and already refuses revoked sessions — extend it with a tester check (Phase 3 SQL, owner runs).

### F4 — HIGH · The file-extension exemption is a real bypass of the page lock
`isPublicSitePath` treats any path whose last segment ends in `.letters` as a public file, and the middleware matcher skips `.svg .png .jpg .jpeg .webp .mp4` entirely. I confirmed it live: add `.png`, `.json` or `.txt` to the **last dynamic segment** of a page URL and the lock stops applying.
- Normal request → 307 to `/`. With `.png` → **200 for a stranger** on `/f/[token]`, `/golf-trips/invite/[token]`, `/golf-trips/join/[code]`, `/tournaments/invite/[token]`, `/tournaments/code/invite/[token]`.
- Others fall through to their own page-level redirect instead of the lock: `/dashboard/trips/[tripId]` (→ `/login/email`), `/portal/admin/*` (→ `/golf-trips`), `/tournaments/code/[id]`, `/portal/round-video/*`, `/schedule/[slug]`.
With dummy IDs no data came back (these pages show "not found" or redirect), so I saw no data leak, but the **middleware layer is bypassed** and each page's own check is the only guard. A real token with an extension suffix is the thing to test in Phase 1.
*Proposed fix:* replace the dot rule with explicit public asset folders and exact files.

### F5 — HIGH · Strangers read real data from some `/api` routes today
Real (non-empty) data to a signed-out visitor (bytes in the inventory): `/api/app/live` (the directory: names "The Maroon Masters 2027", Jan 5–10 2027, the course, and its Balata Live code in the link), `/api/live`, `/api/live/standings`, `/api/live/players/[player]`, `/api/players/names` (the group's player names), `/api/player-archive-stats` (5 KB), `/api/season-catalog` (25 KB), `/api/season-feed` (8 KB), `/api/broadcast*` (4 routes), `/api/home-team-rosters`, `/api/confirmed-roster`, `/api/countdown`, `/api/wagers/*` (3 routes). Most are the old V1 Maroon Masters public data and `accessPolicy.ts` records them as public on purpose.
Also open for strangers, with only an empty "signed-out" shell: `/api/app/profile`, `/api/app/play`, `/api/app/tourneys`, `/api/account/me`, `/api/account/terms`, `/api/golf-trips/join/[code]` (`preview:null` for a dummy code; a real code will return a preview), `/api/rounds/invites`, `/api/profile/friends`.
Unauthenticated **writes** today (9): `/api/auth/{login, signup, forgot-password, resend-verification, age-check, oauth}` (needed pre-login), `/api/launch-interest`, and `/api/broadcast/video/advance` + `/complete` (state-guarded, service-role writes; any visitor can advance the old broadcast video queue).
Broken public routes: `/api/wagers/{low-individual, player-birdies, player-doubles, total-birdies}` return **500**, `/api/live-feed` **502**.

### F6 — MEDIUM · Four hostnames serve the same site; there is no canonical tag
The Vercel project serves `www.balatagolfapp.com` (canonical), `balatagolfapp.com` (308 → www ✓), **`www.themaroon.site`** (200, full site), `themaroon.site` (308 → `www.themaroon.site`), and **`maroon-masters-website.vercel.app`** (200, full site). `/` and `/website` are also both 200 with the same page. No page has `<link rel="canonical">`; no JSON-LD (0 found on the home page). `robots.txt` on `themaroon.site` allows indexing. Result: duplicate indexed content, split rankings, and the old "Maroon" brand domain showing the Balata site.
*Proposed fix:* 308-redirect `themaroon.site` and `www.themaroon.site` to the canonical (Vercel domain setting, owner action or by `next.config` host redirect); `maroon-masters-website.vercel.app` redirect or `noindex`; canonical + `/website` → `/` permanent redirect; keep the old domain registered (its backlinks and printed materials must keep working).

### F7 — MEDIUM · The waitlist box is already live, before a privacy page exists
The "Notify me" box is on the live homepage and `launch_interest` exists in production (anon cannot read it ✓). There is no `/privacy` page, no consent sentence, no unsubscribe, no source/campaign data, and the per-visitor limit is an in-memory counter per server instance (weak on serverless: each instance counts separately). You asked to see privacy changes **before activating the waitlist**: it was already activated by the 2026-12-12 build. *Your call:* leave it, or hide the box until the privacy text is approved (a production change I will not make unasked). See [privacy-policy-balata-marketing-changes.md](../legal/privacy-policy-balata-marketing-changes.md).

### F8 — MEDIUM · Vercel protection is not what protects the live site
Vercel SSO protection is `all_except_custom_domains`. The live custom domains are public, and even `maroon-masters-website.vercel.app` answered 200. So **our middleware is the only real gate**; removing Vercel's protection later would change little, which also means we must get the middleware right first (as you required).

### F9 — MEDIUM · Everything in `public/` is public, and static images skip middleware
~110 MB: `videos/` (84 MB, 2 mp4), `players/` (member photos), `teams/`, `champions/`, `schedule/`, `broadcast/`, `loading/`, `templates/` (`course-library.csv`, 4 `.xlsx` past-trip templates), `email/button.html`, `icons/maroon-m.prompt.txt` (an image-generation prompt), `trip-push-sw.js`, `vendor/`. Not secrets, but personal photos and internal files are world-readable and can't be gated by the lock (middleware doesn't run for those extensions). Three more public places: Supabase storage buckets `profile-photos`, `feed-artwork`, `tournament-docs`, `shot-videos` are **public buckets** (served by Supabase, outside our middleware; paths are not guessable but are not authenticated). Five `.xlsx` data workbooks sit in the repo root (tracked in git, not served): confirm the GitHub repo is private.
*Proposed:* owner reviews `public/players`, `public/templates`, `public/icons/*.txt`, `public/email/*.html`; move non-marketing files out of `public/` or behind a gated download route.

### F10 — LOW/INFO
- Pages: **212 of 228** page probes redirect a stranger to `/` (lock works for pages), 7 return 200: `/`, `/website`, `/website/games`, `/website/features`, `/website/help`, `/reset-password`, `/auth/website-complete`.
- `/website/features` is public today but not in the proposed allowlist; **owner decides** (keep or close).
- `/dev*` (51 pages) are locked for strangers in production by the lock alone; there is no separate production guard for them.
- `accessPolicy.ts` has a coverage test per route; reuse it: the new tester gate needs the same "every route has a rule and a reason" test.
- The **in-app copy** of the Privacy text (`mobile/src/lib/legalDocs.ts`) still contains `[MONTH DAY, YEAR]`-style placeholders; the website and app must publish the same approved text.
- Rate limits on `/api/auth/*` were not inspected (state-changing, not probed).

---

## Security architecture implications (for the proposed build)
1. **One tester gate before any route runs** (middleware): pages → 307 to `/`; `/api` → JSON 401/403, never HTML. Order: public allowlist → session check → tester/admin check → route's own checks.
2. **Tester table (owner decision A):** `profile_id`, status (`active` / `suspended`), `granted_by`, `granted_at`, `suspended_at`, `revoked_at`, `note`; separate from `platform_role`. Admin screen in `/admin` (add, remove, suspend, list, history). Every change writes an audit row.
3. **Removal must bite immediately:** the middleware looks up the tester row **per request** (a short cache of seconds, never minutes, cleared on change) so a removed tester's still-valid token stops working on our pages and API at once. Direct database calls with the old token keep working until the token expires (about an hour) unless the existing `reject_deleted_accounts()` pre-request hook also checks the tester table (Phase 3, owner runs the SQL), and Supabase sign-ups are off (F1).
4. **Admin ≠ tester:** admins pass the gate through their own role; being a tester grants no `/admin` access.
5. **Never lock out deletion and privacy rights:** `A`-class routes (`account/delete`, `account/privacy`, sign-out, terms) stay available to any signed-in account whether or not they are testers.
6. **Fail closed:** unreadable mode or tester lookup → Pre-Launch behavior, tester lookup failure → deny (503 JSON), except admins' emergency env override.
7. **Existing sessions:** switching modes must not sign anyone out; testers keep their sessions.

## Mobile app: what the proposal could affect
| Area | Effect in Pre-Launch | Action |
|---|---|---|
| App start: `GET /api/app/version` | stays public | none |
| Sign-in: `supabase.auth.signInWithPassword` (talks to Supabase directly), `/api/auth/login`, `/oauth`, forgot/reset | unaffected; a non-tester can still get a Supabase login, then every API call returns 403 | app needs one friendly "Balata isn't open to everyone yet" screen for the 403 `not_a_tester` code (small app change, own approval) |
| In-app sign-up `/api/auth/signup`, `mobile/src/app/start/sign-up.tsx` | closed (403) | the screen needs a "not open yet" message; same for Google/Apple **new** accounts |
| All Play / Trips / Profile / Messages / Live Activity APIs | tester only | testers unaffected; seed the tester list with every current account **before** switching |
| Balata Live spectator links `/balata-live/<code>`, `/api/live*`, `/api/watch/[code]`, `/t/*` | currently public by design; **proposed: closed** unless you say otherwise | **DECISION E1:** The Maroon Masters 2027 runs Jan 5–10; if non-tester friends/family watch on those links, the spectator pages and their few read-only APIs need to be allow-listed by exact path or code-gated. |
| Invite links, QR joins, friend invites to people without accounts | those people can't register (closed) | expected during Pre-Launch; message wording needs a look |
| `/.well-known/*`, `/website/open` | stay public (email "Open Balata" link, app links) | allow by exact path |
| Push tokens, Live Activities, push-test | tester only | none |
| `EXPO_PUBLIC_API_URL` | already `https://www.balatagolfapp.com` (a redirect drops the Authorization header, so the canonical www must stay the API host) | keep; the host-redirect work (F6) must not redirect `www.balatagolfapp.com` API calls |
| Embedded legal text `mobile/src/lib/legalDocs.ts` | has placeholders | publish the approved text in one place |

## Phase 1 test matrix (so the audit's "delegated or none" rows are proven, not assumed)
Modes {private, prelaunch, launch(off)} × actors {stranger, signed-in non-tester, suspended tester, tester, admin, removed tester with an old token} × {page, API GET, API POST, `.png`/`.json` suffix on dynamic pages, public asset, `/.well-known`, sign-up} → expected status/redirect written down once and asserted by tests. The existing `accessPolicy` coverage test is extended so a route with no rule or no reason fails CI.

## Owner decisions this audit raises
- **E1.** Balata Live spectator pages for the Maroon Masters trip (Jan 2027): public by code, or tester-only?
- **E2.** The old public V1 tables and `/api/{broadcast,live,wagers,players,season-*}` data: keep public, or close in Pre-Launch?
- **E3.** Hide the live "Notify me" box until the privacy text is approved?
- **E4.** `/website/features`: public or not? And is `themaroon.site` kept as a permanent redirect to the Balata domain?
- **E5.** Turning off Supabase sign-ups (F1): approve doing it together, after the tester list is seeded.
- **E6.** `public/players`, `public/templates` and the other files in F9: keep public?
