# Sign in with Apple + Google in the app, for release (design, 2026-12-21)

**Side:** App + Server

## Why
The owner wants Apple and Google sign-in at launch ("we need to work on getting that setup for release", "I honestly thought we had built this"). Only the website half was built (2026-10-28) and it was never switched on. The launch checklist said "email only at launch, Apple + Google after" (docs/launch-checklist-2026-12.md, item D). The owner has now overridden that. Feature freeze is Dec 27 and the Apple submission is Dec 28.

## Goals
- On the iPhone Welcome screen, two new glass pills under Log in and Sign up with Email: **Continue with Apple**, then **Continue with Google**. Each signs in or signs up in one step with the phone's native sheet (Apple: Face ID and Hide My Email; Google: the account picker).
- New Apple or Google people go through the same server-driven setup as email people, minus the email code and password steps: name / username, birthday (the under-13 rule still applies), terms, last step, Profile Created. `resumeReply` only asks for a password when the throwaway sign-up password is pending, and Apple / Google emails arrive verified. Two gaps must be fixed first (see Server):
  - the sign-up gate currently refuses every non-email sign-up;
  - an email account joined by Apple / Google can still be flagged "password pending".
- An existing email account with the same verified email is joined to it automatically (owner decision D1, 2026-10-28: Supabase same-verified-email linking; never by name or by an unverified email).
- **Apple App Review must pass.** Guideline 4.8: offer Sign in with Apple next to Google. Guideline 5.1.1(v): an Apple or Google person must be able to delete their account in the app, and a Sign in with Apple account's Apple tokens are revoked when it is deleted.
- The sign-up simulator shows the same Welcome screen with the two pills. Tapping one there goes straight to the simulator's name step, as if the sign-in worked.

## Non-goals
- The website's Apple / Google buttons. They stay hidden; see Constraints.
- Android Apple / Google sign-in. The launch is the iPhone App Store. On Android the two pills don't show. Google on Android needs its own Android client and SHA-1 setup; that comes later.
- Linking or unlinking Apple / Google from Settings for an existing account.
- "Set a password" for Apple / Google-only accounts.

## Anti-goals (a failure even if it "works")
- An Apple / Google person who can't delete their account (App Review rejects the app).
- Broken Apple / Google buttons showing on the website once the providers are switched on in Supabase.
- Any secret in the app, in the repo, or in chat. Apple's .p8 key lives only in Vercel environment variables and the Supabase dashboard.
- A cancelled sign-in showing an error. Cancel just returns to Welcome quietly.

## Constraints
- **New native build.** The two native add-ons (`expo-apple-authentication`, `@react-native-google-signin/google-signin`, plus `expo-crypto` for the Apple nonce) need a new EAS build and TestFlight. This can't go out as a quick update.
- **Bundle ids:** `site.themaroon.app` (release) and `site.themaroon.app.dev` (dev build).
- **Website guard:** today the website shows a provider's button as soon as Supabase reports it on (`enabledOAuthProviders`). Turning Apple / Google on for the app would then show website buttons that fail, because the web flow needs an Apple Services ID / secret and a Google redirect. So the website must also need a new server switch, `WEBSITE_OAUTH_PROVIDERS` (comma list, default empty = none).
- The app keeps its login in its own Supabase client (`keepLogin` → `supabase.auth.setSession`). Apple / Google sign-in uses `supabase.auth.signInWithIdToken` on that same client, so the session lands where every other login does, and the auth context's `refreshStep` sends the person on.

## Approaches considered
1. **Native sheets + `signInWithIdToken` (picked).** Apple's own sheet and Google's native picker return an ID token straight to Supabase. This is the fastest and most premium option, it's what App Review expects, and the server needs no new redirect. It costs a new build.
2. **Web sign-in in an in-app browser (`expo-auth-session` / Supabase web OAuth).** No native add-on is needed for Google, but Apple still wants the native sheet on iOS. It's slower and less polished, and it needs the web redirect setup the website hasn't finished. Rejected.
3. **Wait until after launch.** This was the checklist's plan. The owner overrode it.

## The design
**App**
- `mobile/src/lib/socialSignIn.ts`:
  - `appleAvailable()`: iOS + `AppleAuthentication.isAvailableAsync()` + the provider is on in Supabase.
  - `googleAvailable()`: iOS + both `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` and `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` set + the provider is on in Supabase.
  - "On in Supabase" = the app reads Supabase's public `/auth/v1/settings` (anon key, like the website's `enabledOAuthProviders`) when Welcome opens. If that fails, no pills show. So a build that ships before the owner's setup is finished shows no broken pills. Claude's call.
  - `signInWithApple()`: a random raw nonce goes to Supabase and its SHA-256 goes to Apple. It asks for full name + email, then calls `signInWithIdToken({ provider: "apple", token, nonce })`. Apple only shares the name the first time, so the app saves that name as the person's name suggestion on the name step.
  - `signInWithGoogle()`: `GoogleSignin.configure({ iosClientId, webClientId })`, then `signIn()`, then `signInWithIdToken({ provider: "google", token })`.
  - Each returns `"ok" | "cancelled" | { error }`.
- **Welcome (`WelcomeView`):** optional `onApple` / `onGoogle` props. A pill shows only when its handler is given and the provider is available. The pills are `Button variant="glass"` with an icon. Apple's style rules allow a custom button with the Apple logo plus "Continue with Apple" at the same size as the other buttons. While one is busy, all four pills are disabled. A failure shows one quiet line under the pills.
- **Delete account (`settings/delete-account.tsx`):** it is decided by identity, from `supabase.auth.getUser().identities` (Claude's call):
  - Any account with an **Apple** identity confirms with Apple, even if it also has a password. That's the only way to get a fresh authorization code, and Apple requires revocation (5.1.1(v)).
  - Otherwise, an account with no email/password identity confirms with Google.
  - Everyone else uses the password, as today. The app redoes the native sign-in for a fresh token, then POSTs `{ confirm: "DELETE", provider, idToken, nonce?, authorizationCode? }`.

**Server**
- **Sign-up gate (new SQL, `supabase/signup_gate_apple_google.sql`, the owner runs it in prod before the TestFlight build).** The Before User Created hook (latest version in `signup_testers_any_email.sql`) refuses `provider <> 'email'`. The new version allows `email`, `apple` and `google`. Everything else stays: still not anonymous, the email must not be blank, 'closed' still refuses everyone, and the testers allowlist / any-email switch applies the same way. A Hide My Email relay address is a real, non-blank email, so it passes in 'testers' (any email) and 'open'. Claude's call.
- **Profile setup after an app Apple / Google sign-in:** the app calls `POST /api/account/initialize` with the new session, exactly like `/api/auth/login` and the website callback do (`initializeAfterSignIn`). Initialize also clears `app_metadata.password_pending` when the account has an `apple` or `google` identity, so someone who signed up by email, never set a password, then used Apple / Google isn't sent to Create a password. Claude's call.
- `POST /api/account/delete` accepts the password (as today) **or** a fresh provider proof. The proof is checked by signing in with that ID token on a throwaway Supabase client (no saved session). Its user id must equal the session's account, otherwise 401 `reauth`. The password path stays exactly as it is.
- **Apple revocation:** when the account being deleted has an Apple identity and the request carries an `authorizationCode`, the server:
  1. builds Apple's client secret (an ES256 JWT from `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`). The client id is the verified ID token's `aud` (`site.themaroon.app` or `site.themaroon.app.dev`), allowed only if it's one of those two, so dev-build deletions revoke correctly too. Claude's call. `APPLE_CLIENT_ID` is the fallback;
  2. exchanges the code for a refresh token at `appleid.apple.com/auth/token`;
  3. calls `/auth/revoke`.

  If this fails, it's logged, and the deletion still goes ahead.
- `lib/auth/oauthServer.ts`: the website lists a provider only if Supabase has it on **and** `WEBSITE_OAUTH_PROVIDERS` includes it.

## Owner setup (click by click, in `docs/apple-google-sign-in-setup.md`)
1. **Apple Developer:**
   - Turn on the Sign In with Apple capability for both App IDs.
   - Create a Sign in with Apple key, download the .p8 file (it can only be downloaded once), and note the Key ID and Team ID.
2. **Supabase → Authentication → Providers → Apple:** turn it on, with Client IDs `site.themaroon.app,site.themaroon.app.dev`.
3. **Google Cloud:**
   - Set up a project and its OAuth consent screen (Balata, balatagolfapp@gmail.com, privacy and terms URLs), then publish it.
   - Create OAuth client IDs: one Web, plus one iOS client for each bundle id.
4. **Supabase → Providers → Google:** turn it on, with Client IDs = the web id and the iOS ids, the web client secret, and **Skip nonce checks** on (needed for iOS).
5. **Vercel (Production):** `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` (the .p8 contents), `APPLE_CLIENT_ID=site.themaroon.app`. Leave `WEBSITE_OAUTH_PROVIDERS` unset.
6. **Apple Private Email Relay:** in Apple Developer → Services → Sign in with Apple for Email Communication, register the domain Balata sends email from (the Resend domain) and `balatagolfapp@gmail.com`. Without this, welcome and notification emails to Hide My Email users bounce.
7. **Supabase SQL:** run `supabase/signup_gate_apple_google.sql` (Claude writes it; it changes one database function).
8. **EAS environment variables (not secret):** `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, plus the iOS URL scheme for the Google plugin. The client ids are public identifiers, so the owner can paste them to Claude.

## Left to the builder
- The exact icon for the pills (SF Symbol `apple.logo`; a small Google "G" image asset).
- Where the "Apple shared your name" suggestion is stored between sign-in and the name step (app memory is enough).
- How the delete screen tells whether the account has a password identity (`supabase.auth.getUser().identities`, or a new field from the server).

## Done =
- Unit tests for the nonce hashing, the website provider allowlist, the delete route's proof check (same user / other user / bad token / Apple revoke called with the code and the token's `aud`), the password-pending clear on initialize, and the gate SQL's provider rule (where the SQL tests can run).
- Types and all tests pass. The simulator shows the four pills.
- On a TestFlight build, the owner signs up with Apple (Hide My Email) and with Google, goes through setup to Play, logs out and back in, and deletes an Apple test account. Settings and the website show no Apple / Google buttons.
