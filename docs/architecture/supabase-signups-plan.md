# Closing Supabase registration safely, and the tester onboarding it needs (E5)

**Side:** Website + Server
**Date:** 2026-12-15 · **Status:** plan and checklist. **Nothing in Supabase (production or development) was changed.**
**Decision (owner E5):** yes, turn off unrestricted Supabase registration, but only after a secure tester onboarding process exists and has been tested. Marketing subscriptions stay completely separate from login accounts.

## 1. Which Supabase project is connected (verified, no secrets shown)
| Where | Points at |
|---|---|
| `.env` (website server) → `SUPABASE_URL` | **production**, project id `msvrbifhdvltibafzrdb` ✔ (matches the id you gave me) |
| `mobile/.env` → `EXPO_PUBLIC_SUPABASE_URL` | **production** `msvrbifhdvltibafzrdb` ✔ |
| `.env.local` | sets no Supabase address |
| `mobile/eas.json`, `mobile/app.json`, `app.json`, `capacitor.config.ts` | no Supabase address in these files (the build gets it from `mobile/.env` / EAS variables; **I can't read EAS or Vercel variable values**, so I could not confirm that the *deployed* site and the TestFlight builds use the same project) |
| Development authentication project `llqqddiundaptmsgccwj` | appears only in `authdev-migrate.mjs` (the separate `authdev` worktree), not in the main `.env` |
So **this machine is connected to production.** The public `/auth/v1/settings` check in the audit therefore described the production project: `disable_signup: false`, email provider on, email confirmation required, no other provider enabled. Because Google and Apple sign-in are built in the app but not enabled there, they are **not working in production yet**.
Everything below that must be tried first uses the **development auth project** (`llqqddiundaptmsgccwj`), not production.

## 2. Every place the app depends on Supabase Auth (found in the code)
| Flow | Code | Affected by "sign-ups off"? |
|---|---|---|
| Web/app **sign-up** (email, 6-digit code, then password) | `app/api/auth/signup/route.ts` → `supabase.auth.signUp`; `mobile/src/app/start/sign-up.tsx` | **Stops working for everyone** (intended) |
| **Direct** sign-up from anyone with the public key | no code of ours; Supabase itself | **Closed** by the dashboard switch (this is audit F1) |
| **Log in** with password | app: `supabase.auth.signInWithPassword` directly (`mobile/src/lib/supabase.ts`, `onboarding/password.tsx`); website: `/api/auth/login` | Unchanged for existing users |
| **Email code** verify / resend | `/api/auth/verify-code`, `/resend-verification` | Unchanged for existing users; pending *new* sign-ups can no longer be created |
| **Forgot / reset password** | `/api/auth/forgot-password`, `/reset-password`, `mobile/src/lib/authApi.ts` (`createClient` for the reset), `/auth/callback` | Unchanged for existing users (recovery is not a sign-up) |
| **Admin invite** | `app/api/portal/admin/invite/route.ts` → `auth.admin.inviteUserByEmail` | **Still works** with sign-ups off (admin API) |
| **Google / Apple** | `/api/auth/oauth`, `/auth/callback` | New people are refused by Supabase when sign-ups are off; existing linked users still log in (see 5) |
| Sessions, sign-out, account deletion | `/api/auth/signout`, `lib/account/accountDeletion.ts` (`auth.admin.*`) | Unchanged |
| Database access with the user's token | `reject_deleted_accounts()` pre-request hook (`supabase/account_deletion.sql`) | Unchanged; will also gain the tester check (Phase 3) |

## 3. Tester onboarding design (to be built in Phase 3, tested on the development project first)
- **Tester list = a database table** (separate from `profiles.platform_role`): profile id, status (`active` / `suspended` / `removed`), granted by, granted at, changed at, note. Managed in `/admin`: add, remove, suspend, list, history; each change writes an audit row. Your decision A.
- **Inviting someone:** an admin enters the email in `/admin` → server calls `auth.admin.inviteUserByEmail` (works while sign-ups are off) and creates the tester row as `active` → the person gets an email, opens the link, sets a password (the existing recovery/invite form), then finishes the app's normal onboarding.
- **Existing accounts:** everyone who can log in today must be on the tester list **before** the gate switches on, or they are locked out. Decision for you: which current accounts become testers? (I can only list them from the database once you run a read-only query for me; I did not read accounts.)
- **Removal / suspension takes effect on the very next request:** middleware looks the person up each time (no minutes-long cache). Direct database calls with an old token stop when the pre-request hook also checks the tester table (Phase 3 SQL, you run it) and when the token expires (about an hour).
- **Marketing waitlist ≠ accounts (hard rule):** the waitlist lives in its own table, with no link to `auth.users`, never creates a login, never grants tester access, has its own unsubscribe and deletion path, and is managed in its own admin screen. A person on the waitlist who later gets invited to test is two separate records.

## 4. Checklist before the sign-up switch is turned off (each item gets a recorded result)
1. ☑ Confirm the production project id (done: `msvrbifhdvltibafzrdb`). ☐ You confirm the Vercel and EAS settings use the same one.
2. ☐ **Existing users can still log in:** you (or a tester) log in with email+password on the website and in the TestFlight app on production after the change; test on the development project first.
3. ☐ **Password reset works** for an existing account end to end on the development project, then once on production with a spare account.
4. ☐ **Mobile authentication works** (log in, background and reopen the app, log out, log in).
5. ☐ **Tester list is seeded** and the invite flow has been used on the development project to onboard a brand-new tester email.
6. ☐ **Supabase Site URL and redirect allow-list** contain `https://www.balatagolfapp.com` (see `domain-consolidation.md` row 5).
7. ☐ A rollback is written down (re-enable the switch).
8. ☐ Only then: turn off "Allow new users to sign up" (instructions below) and immediately re-run checks 2 to 4.

## 5. Google and Apple sign-in later (what will happen)
- With sign-ups off, a **brand-new** Google or Apple user is refused by Supabase. Existing users who already have a login can link and sign in.
- To onboard a tester who prefers Apple/Google: invite their email first (creates the account); when they sign in with the same verified email, Supabase can link the identity. **Apple "Hide My Email" gives a different address**, which will not match the invite, so those testers need to use the email option (or share their relay address with you). This must be **tried on the development project** before promising it; I did not verify automatic linking on this project.
- Register only `https://www.balatagolfapp.com/auth/callback` (and Supabase's callback) with Google and Apple.

## 6. Exact dashboard steps (draft; I will re-check the wording against the live dashboard when we reach this phase, since Supabase renames menu items)
You do these, not me. Nothing here has been done.
1. Open https://supabase.com/dashboard and choose project **msvrbifhdvltibafzrdb** (check the project ID in the browser address bar).
2. **Authentication → URL Configuration:** set **Site URL** to `https://www.balatagolfapp.com`; under **Redirect URLs** add `https://www.balatagolfapp.com/**` (keep the old addresses until the domain plan retires them). Save.
3. **Authentication → Sign In / Providers** (older dashboards: "Providers" / "Settings"): find **"Allow new users to sign up"** and switch it **off**; Save. (Email confirmation stays on.)
4. Do the checks 2 to 4 above immediately.
5. Rollback: switch it back on.
I will give a final, screenshot-checked version of these steps at the start of that phase.

## What I did and did not do
Did: read the code, compared the project ids in local settings, read the public auth settings document. Did not: change any Supabase setting, create any user, call any sign-up route, read any account row.
