# Domain consolidation strategy (E4)

**Side:** Website + Server
**Date:** 2026-12-15 · **Status:** plan for owner approval. **No DNS, domain, Vercel or redirect setting was changed.**
**Canonical domain (decided):** `https://www.balatagolfapp.com`. **Permanent Balata Press URL:** `https://www.balatagolfapp.com/balata-press`.

## Today (verified 2026-12-15, Vercel project `maroon-masters-website`)
| Hostname | Behaviour now | Problem |
|---|---|---|
| `www.balatagolfapp.com` | serves the site (canonical) | no `<link rel="canonical">` yet |
| `balatagolfapp.com` | 308 → `www.balatagolfapp.com` | fine |
| `www.themaroon.site` | **serves the full site (200)** | duplicate content; old brand |
| `themaroon.site` | 308 → `www.themaroon.site` | chain; ends on a duplicate |
| `maroon-masters-website.vercel.app` | **serves the full site (200)** | duplicate; the default Vercel address |
| `/website` vs `/` | both 200, same page | duplicate inside our own domain |
`robots.txt` on `themaroon.site` allows indexing and its `sitemap` points at the canonical host.

## What depends on the old Maroon domains (must be understood before any permanent redirect)
| # | Dependency | Where it lives | What a blanket redirect would break | Safe handling |
|---|---|---|---|---|
| 1 | **iPhone universal links** | `mobile/app.json` `associatedDomains` lists all four hosts; `app/.well-known/apple-app-site-association` | Apple fetches the file **with no redirect allowed**. A 308 on `/.well-known/*` on the old host stops links (QR codes, shared join links) opening the app from that host. | Never redirect `/.well-known/*` on the old hosts. Keep serving them. |
| 2 | **Android app links** | `mobile/app.json` intent filters (both hosts) + `assetlinks.json` | same | same |
| 3 | **App-link paths on the old host** (`/golf-trips/join/*`, `/leagues/join`, `/tourneys/join`, `/rounds/join`, `/f/*`, `/website/open`) | `appPaths`, AASA `components` | printed/shared QR invites made on `www.themaroon.site` until 2026-12-12 (`docs/superpowers/plans/2026-12-08-qr-invites.md`) | Serve (do not redirect) these paths on the old hosts until QR/links are retired; the page they open can forward people who have no app. |
| 4 | **Existing app builds' API address** | `mobile/src/lib/api.ts` (`EXPO_PUBLIC_API_URL`, now `www.balatagolfapp.com`; older TestFlight builds used `www.themaroon.site`) | "a redirect drops the Authorization header" (the code's own comment): old builds would stop working | Do not redirect `/api/*` on the old hosts. Use `GET /api/app/version` (`minimum`) to force an update, then retire. |
| 5 | **Supabase Auth Site URL and redirect allow-list** | Supabase dashboard (not readable by me); `docs/account-settings-audit-2026-10-17.md` recorded Site URL = `https://themaroon.site` | emailed verification / reset links point at the origin the request came from (`emailRedirectTo` from the request URL) | Add `https://www.balatagolfapp.com/**` to the allow-list and make it the Site URL **before** anything else (owner step, see E5 doc). Keep the old hosts in the list during the transition. |
| 6 | **Password-reset / verification links already in inboxes** | emails sent from the old host | The sign-in flow keeps a one-time proof in a **cookie on the origin where it began**. Redirecting to a new origin loses it and the link fails. | Do not redirect `/auth/*`, `/reset-password`, `/login*`, `/forgot-password`, `/start/*` on the old hosts for at least 7 days after the last email sent from them. |
| 7 | **Google / Apple sign-in** | not enabled on the connected project yet | their redirect addresses are domain-specific | Register **only** the Balata callback `https://www.balatagolfapp.com/auth/callback` (and Supabase's own `/auth/v1/callback`) when enabling; never register the old host. |
| 8 | **Spectator links** (`/balata-live/<code>`, `/tap-in/<code>`, `/watch/<code>`) | shared in messages and posts | none: pages use no cookies | Redirect path-preserving (308); the code in the path is kept. |
| 9 | **Emails already sent** (welcome email, testimonial ask → `/website/open`) | inboxes | links to old host | path-preserving 308 for everything not in rows 1 to 6. |
| 10 | **Web-push subscriptions** | `public/trip-push-sw.js`, VAPID; subscriptions are tied to the origin | people subscribed on the old origin stop receiving web pushes after a move | Expo push in the app is unaffected; web-push users re-subscribe on the new origin (small group). |
| 11 | **Bookmarks and any outside links** | users' browsers, social profiles, third-party sites | 404 or wrong site | path-preserving 308 for GET pages. |
| 12 | **Vendor settings tied to hostnames** | Google Places key restriction, Resend sender domain, any webhook URLs | calls fail if a key is restricted by referrer | Owner checks each key's restriction list; I could not read them. |
| 13 | **The Vercel domain-level "redirect to" setting** | project domains (apex → www already uses it) | it redirects **every** path with no exceptions, so it can't honour rows 1–6 | Use code-based, host-specific redirects in `next.config.ts` with the exceptions above; leave the old domains attached without the blanket redirect. |
| 14 | **Search engines** | Google index | nothing indexed under old hosts should compete with the canonical | See stages 0 and 3. |

## Staged plan (each stage needs your approval; none is done)
**Stage 0 — stop duplicates without moving anyone (Phase 6, safe):**
- Every page declares `<link rel="canonical" href="https://www.balatagolfapp.com/…">`; `/website` permanently redirects to `/` (so only `/` is indexed); Balata Press's canonical is `/balata-press`.
- On any host other than `www.balatagolfapp.com`, responses carry `X-Robots-Tag: noindex, follow` (host-conditional header in `next.config.ts`), so `themaroon.site` and `*.vercel.app` stop competing in search. **No visitor sees any change.**
- `robots.txt` and `sitemap.xml` are served only for the canonical host (old hosts get a disallow-all robots).
**Stage 1 — Search Console:** verify `balatagolfapp.com` as a **Domain property** (covers www and apex); submit the sitemap. Also verify `themaroon.site` so Google's Change-of-Address tool can be used in Stage 3.
**Stage 2 — path-preserving permanent redirects for public GET pages on the old hosts** (rows 8, 9, 11), **excluding** rows 1 to 6 (`/.well-known/*`, the app-link paths, `/api/*`, `/auth/*`, `/login*`, `/forgot-password`, `/reset-password`, `/start/*`). Query strings kept. Tests assert the exceptions.
**Stage 3 — retire exceptions one by one** as their reason ends: `/api/*` after the oldest supported app build moves to `www.balatagolfapp.com` (`minimum` raised); `/auth/*` after 7+ days of no emails from the old host; universal-link paths after old QR codes are replaced. Then Search Console Change-of-Address.
**Stage 4 — final state:** old domains redirect everything except `/.well-known/*` (kept indefinitely so old QR codes still open the app); `maroon-masters-website.vercel.app` redirects or stays `noindex`. **Keep both old domains registered**: the redirects are what carries old links and any ranking.

## Why not "just turn on the Vercel redirect now"
It would break app links (1–3), old app builds (4), emailed sign-in links (6) and QR invites in one move, and it can't be made to skip them. That is why the redirects are code-based, host-specific, tested, and only applied after you approve each stage.

## Open decisions for you
1. Keep `themaroon.site` registered indefinitely (my recommendation: yes, it is cheap and carries old QR codes)?
2. How long after the last email sent from the old host before Stage 3 touches `/auth/*` (I suggest 14 days)?
3. When can the oldest supported app build be raised to one that uses `www.balatagolfapp.com` (you know the TestFlight state; I only see the code)?
