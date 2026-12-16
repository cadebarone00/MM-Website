# Handoff: Balata public site (Balata Press page + sign-in wall)

**Written 2026-12-15 by Claude for Codex.** Read this, then `project_specs.md` section "Feature: Balata public website foundation" (sections 0, 0b, 0c), then `AGENTS.md`/`CLAUDE.md`. The owner is not a coder: explain everything in plain words, one clear next step at a time, and never claim "done" without running the checks below.

## The goal (owner's words, short)
The public website shows ONLY the Balata Press page (the same page at `/` and `/balata-press`). Everything else already built stays saved but unreachable behind a sign-in wall. **Only admins (the owner and Cam) get in**, by typing `/login` themselves (no link on the page). App testers are locked out for now. Maroon Masters spectator links (`/balata-live/<code>`, `/tap-in/<code>`, `/watch/<code>`, `GET /api/watch/<code>`) stay public. After the wall is proven, the owner captures email leads from the page.

## Hard rules (the owner set these; do not break them)
- **No deploy, no DNS change, no Vercel setting change, no hosted Supabase change, no SQL run against hosted databases, no `git push`, and no promote of a deployment, unless the owner says "go" for that exact step in chat.** Prepare and explain; the owner presses the buttons in Vercel and Supabase.
- Do not delete or modify historical Maroon Masters data. Do not change Balata Press game rules/scoring (`lib/games/pressMatch.ts`, `pressRound.ts`).
- Never print environment values, keys or passwords. Local `.env` and `mobile/.env` point at the **production** Supabase project (`msvrbifhdvltibafzrdb`); be careful what the local dev server touches (it reads production). The dev auth project is `llqqddiundaptmsgccwj` (separate `authdev` worktree).
- Do not invent privacy/legal text or founder content. The owner approves wording first.
- Keep changes small; one step per commit; tell the owner what you did, what they must do, why, and the single next step.

## What is built (all LOCAL, mostly UNCOMMITTED on `main`)
An earlier commit (89d691eb) already contains the Phase 1 engine, audits and waitlist switch (and origin/main matched when last checked). Today's page and wall wiring are **uncommitted**:
- **The page:** `components/balata-press/{PublicPage,PublicShell}.tsx` + `PublicTeaser.module.css`; `app/page.tsx` and `app/balata-press/page.tsx` (same page; `/` declares `/balata-press` as canonical); `app/sitemap.ts` (only `/balata-press`); `app/robots.ts`; `components/nav/SiteChrome.tsx` (no app bar on `/balata-press`).
- **Words:** `lib/games/balataPressContent.ts` (single source; examples come from the real scoring engine) and `lib/website/balataPressRule.ts`; the app's game blurb in `lib/platform/roundGames.ts` reads it. `components/marketing/GameRules.tsx` gained `GameRuleArticle` (+ optional props) with the library pages unchanged.
- **The wall:** `lib/website/siteMode.ts` (+ `.test.ts`), `lib/website/siteAccess.ts` (+ `.test.ts`), wired in `middleware.ts` behind env `SITE_ACCESS_ENGINE` = `off` (default, nothing changes) / `shadow` (only logs lines starting `[site-access shadow]`) / `on` (enforces). Admins only; fails closed; Bearer tokens (the app) supported. Public pages: `/`, `/balata-press`, `/privacy` (page not built yet). `LEGACY_ASSET_FOLDERS` keeps the phone app's pictures (`/players`, `/teams`, `/champions`, `/schedule`, `/sponsors`, `/broadcast`, `/loading`, `/images`, `/videos`) public as they are today, marked TEMPORARY.
- **Waitlist switch:** closed by default. `NEXT_PUBLIC_WAITLIST_OPEN=on` shows the box; `WAITLIST_OPEN=on` lets `POST /api/launch-interest` save. Both default off; existing subscriber rows are untouched.
- **Checks:** `scripts/test-site-access.mjs <base-url> [waitlist-preview]` (70 stranger checks).
- **Docs/SQL the owner has not acted on yet:** `docs/architecture/public-site-access-audit.md` (+ inventory), `spectator-access.md`, `historical-data-public-read-model.md`, `domain-consolidation.md`, `supabase-signups-plan.md`, `public-assets-inventory.md`, `docs/legal/privacy-policy-balata-marketing-changes.md`, and the four read-model SQL files (**preflight, proposal, rollback, postverify; not run**).

## How to verify before you say anything is done
```
npx tsx --test lib/website/*.test.ts lib/games/*.test.ts lib/platform/balataPressRound.test.ts app/api/launch-interest/route.test.ts   # expect 114 pass
npx eslint components/balata-press app/page.tsx app/balata-press app/sitemap.ts middleware.ts lib/website lib/games
npx tsc --noEmit -p tsconfig.json     # ignore errors under out/ and .next*/ (stale generated files); none should come from our code
node scripts/check-app-first.mjs
# wall check against a local server (a dev server may already be running on port 3001):
SITE_ACCESS_ENGINE=on npm run dev          # then:  node scripts/test-site-access.mjs http://localhost:3001
# add NEXT_PUBLIC_WAITLIST_OPEN=on to the dev command to see the email box, and run the script with the extra argument waitlist-preview
```
Known pre-existing failures that are not ours: `lib/account/accessPolicy.test.ts` COVERAGE tests (35 routes have no rule), one stale course-card file test, and DB-backed tests that need a local database.

## Gotchas learned the hard way
- Some files use **CRLF** line endings (e.g. `GameRules.tsx`, `project_specs.md`): multi-line search/replace must normalize first. Git warns "LF will be replaced by CRLF"; that is normal here.
- Complex quoting in Bash heredocs failed repeatedly; write helper scripts to a file and run them.
- Do not run two heavy `tsc` runs at once (very slow; ~5 minutes).
- `/login` forwards to `/start/log-in` (V2 onboarding); that is expected.
- The phone-width design was checked by loading the page in a 390px iframe; the owner is still finishing the design, so do not redesign unasked.

## The remaining plan, in order (each needs the owner's "go" where marked)
1. **Commit today's work** (owner OK required; one commit, clear message). Do not push until the owner says so. When told to push: `git push` only after the checks above pass.
2. **Preview test (owner and Cam):** guide the owner to open the Vercel preview link, type `/login`, sign in; Cam the same. Nothing else.
3. **Shadow mode (owner sets in Vercel):** Settings > Environment Variables > add `SITE_ACCESS_ENGINE=shadow` (Production), redeploy. After about a day, read the Vercel runtime logs for `[site-access shadow]`; confirm the owner's and Cam's admin pages never appear as "would block". You may read logs with the Vercel connector if available; you must not change settings.
4. **Turn the wall on (owner):** `SITE_ACCESS_ENGINE=on`, redeploy/promote; re-run `node scripts/test-site-access.mjs https://www.balatagolfapp.com` (read-only GETs plus harmless empty POSTs) and confirm the owner and Cam can still sign in and use the app (the app sends Bearer tokens; admins only). Rollback = set to `off`.
5. **Close the other doors** (docs already written; owner performs dashboard/SQL steps): (a) disable Supabase public sign-ups and test Cade/Cam sign-in; (b) run `public_read_model_preflight.sql`, review its grants/policies, then run the proposed migration only if its guards match; verify with `public_read_model_postverify.sql` and use `public_read_model_rollback.sql` if needed; (c) old hosts: add `X-Robots-Tag: noindex` for non-canonical hosts in `next.config.ts`, then staged redirects per `domain-consolidation.md` (never redirect `/.well-known/*`, `/api/*`, `/auth/*`, login/reset pages on old hosts until their stated conditions are met).
6. **Lead capture:** draft `/privacy` (a page) and the consent line from `docs/legal/privacy-policy-balata-marketing-changes.md`, with an unsubscribe link and a separate waitlist table plan (own table, consent record, source tags; never tied to login accounts). The owner must approve the wording. Then `/privacy` becomes real (it is already on the engine's public list), and the owner sets `WAITLIST_OPEN=on` and `NEXT_PUBLIC_WAITLIST_OPEN=on`. Do not send any email to existing subscribers without approval.
7. **Later:** tester list in the database + admin screen (design in `public-site-access-audit.md`); analytics (Vercel Web Analytics + first-party events, one source per metric, no double counting; plan in the spec section 0 item C); Search Console verification instructions for the owner; move photos/files out of `public/` (`public-assets-inventory.md`, owner approves per group); founder letter framework at `/about` (owner writes the letter).

## Open questions waiting on the owner
Which current accounts (besides the owner and Cam) should ever be testers; whether the Maroon Masters 2027 event is Public or Link-only; which player/team photos may stay public; the two board videos; whether the "Strategy"/"FAQ" wording (kept in `balataPressContent.ts`, no longer on the page) should return; approval of the Balata Press wording (tie rule drafted as zero points, owner-approved; "coming in January 2027" claim).
