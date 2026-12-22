# App Sign in with Apple + Google Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Continue with Apple / Google on the iPhone Welcome screen (native sheets → `signInWithIdToken`), with the server, gate SQL, deletion and website guard pieces App Review needs.

**Architecture:** The server side is pure helpers plus thin route wiring (gate SQL, password-pending clear on initialize, a website provider allowlist, provider proof + Apple revoke on delete). The app side is one `socialSignIn.ts` module (pure helpers tested in node, native calls wrapped), with WelcomeView pills and a delete-screen confirm path using it.

**Tech Stack:** Next.js route handlers, Supabase JS (`signInWithIdToken`), Node `crypto` (ES256 Apple client secret, no new server dependency), Expo SDK 58 (`expo-apple-authentication`, `@react-native-google-signin/google-signin`, `expo-crypto`), `tsx --test`.

**Spec:** `docs/superpowers/specs/2026-12-21-app-apple-google-sign-in-design.md` (owner setup: `docs/apple-google-sign-in-setup.md`)

## Global Constraints
- No secrets in code, repo or chat. Apple .p8 → Vercel `APPLE_PRIVATE_KEY` only. Google client secret → Supabase dashboard only.
- Bundle ids `site.themaroon.app`, `site.themaroon.app.dev`. These are the only Apple client ids allowed for revocation.
- The website shows a provider only if Supabase has it on AND `WEBSITE_OAUTH_PROVIDERS` (comma list, default empty) includes it.
- iOS only. On Android the pills never render.
- A cancelled sign-in shows nothing (no error).
- The pills are `Button variant="glass"`, in this order: Log in, Sign up with Email, Continue with Apple, Continue with Google.
- The password delete path stays byte-for-byte the same in behavior.

## Review Focus
- Supabase settings fetch fails or is slow → Welcome shows only the two email pills and never blocks or shifts. Test: `providersFromSettings` handles a bad or missing body.
- A proof token belongs to a different account than the session → 401 reauth, and nothing is deleted. Test in Task 4.
- An Apple token `aud` that isn't one of the two bundle ids → no revoke attempt, and deletion still proceeds. Test in Task 4.
- Someone taps Apple then Google quickly → all pills are disabled while one is busy (the `busy` state in Task 6).
- Apple returns no email on a repeat sign-in (Apple only sends it the first time) → still fine, because Supabase keys on the Apple `sub`. Nothing to build; the reviewer checks no code assumes the email is present.

---

### Task 1: Sign-up gate lets Apple + Google through

**Files:** Create `supabase/signup_gate_apple_google.sql`. Test: `lib/account/signupGateSql.test.ts`

- [ ] Step 1: test `signup gate SQL allows email, apple and google only`:
  - read the file;
  - assert it contains `v_provider not in ('email', 'apple', 'google')`;
  - assert it still contains the `'closed'` refusal, the `testers_any_email` switch check and the `signup_allowlist` check;
  - assert it does NOT contain `v_provider <> 'email'`.
- [ ] Step 2: `npx tsx --test lib/account/signupGateSql.test.ts` → FAIL (file missing).
- [ ] Step 3: write the SQL. Copy the hook function exactly from `supabase/signup_testers_any_email.sql` (the latest definition: same name, signature and grants) and change only the provider condition. Change the message to "New accounts can only be created with email, Apple or Google." Add a header comment (owner 2026-12-21, run once in prod before the Apple / Google TestFlight build, safe to re-run).
- [ ] Step 4: run → PASS.

### Task 2: Initialize clears password-pending for Apple / Google accounts

**Files:** Modify `lib/auth/signup.ts`, `lib/profile/profileInitialization.ts`. Test: `lib/auth/signup.test.ts` (add to it, or create it if missing)

**Produces:** `hasSocialIdentity(user: { identities?: { provider: string }[] | null } | null | undefined): boolean` (true for `apple` or `google`).

- [ ] Step 1: tests:
  - `hasSocialIdentity` is true for `[{provider:"email"},{provider:"apple"}]`;
  - true for `[{provider:"google"}]`;
  - false for `[{provider:"email"}]`, `[]`, `null` and `undefined`.
- [ ] Step 2: run → FAIL.
- [ ] Step 3: implement. In `initializeProfile` (service-role client available): when `passwordPending(user) && hasSocialIdentity(user)`, call `auth.admin.updateUserById(id, { app_metadata: { ...app_metadata, password_pending: false } })` before continuing. Use whatever key `passwordPending` actually reads; check `lib/auth/signup.ts:26`. Best effort: a failure is logged and doesn't stop initialization.
- [ ] Step 4: `npm test` (root) → PASS.

### Task 3: Website provider allowlist

**Files:** Modify `lib/auth/oauth.ts`, `lib/auth/oauthServer.ts`. Test: `lib/auth/oauth.test.ts`

**Produces:** `websiteProviders(enabled: OAuthProvider[], allow: string | undefined): OAuthProvider[]`

- [ ] Step 1: tests:
  - `websiteProviders(["google","apple"], undefined)` → `[]`;
  - `websiteProviders(["google","apple"], "")` → `[]`;
  - `websiteProviders(["google","apple"], "apple")` → `["apple"]`;
  - `websiteProviders(["google"], " Apple , google ")` → `["google"]`.
- [ ] Step 2: run → FAIL.
- [ ] Step 3: implement it in `oauth.ts` (pure). `enabledOAuthProviders()` returns `websiteProviders(fromSupabase, process.env.WEBSITE_OAUTH_PROVIDERS)`.
- [ ] Step 4: root `npm test` → PASS.

### Task 4: Delete with Apple / Google proof + Apple revoke

**Files:** Create `lib/auth/appleRevoke.ts`; modify `lib/account/accountDeletion.ts`, `app/api/account/delete/route.ts`. Tests: `lib/auth/appleRevoke.test.ts`, `lib/account/accountDeletion.test.ts` (add to it, or create it if missing).

**Produces:**
- `type ProviderProof = { provider: "apple" | "google"; idToken: string; nonce?: string; authorizationCode?: string }`
- `parseProviderProof(body: unknown): ProviderProof | null`: needs a string idToken (max 8000 characters) and a provider in the set; optional strings otherwise.
- `appleClientIdFromToken(idToken: string): "site.themaroon.app" | "site.themaroon.app.dev" | null`: decodes the JWT payload `aud` without verifying it. That's only safe because the token was already verified by Supabase in the same request.
- `appleClientSecret(env: { teamId: string; keyId: string; privateKey: string }, clientId: string, now: number): string`: an ES256 JWT with header `{alg:"ES256",kid}` and payload `{iss: teamId, iat: now, exp: now+300, aud:"https://appleid.apple.com", sub: clientId}`. It uses `crypto.createSign("SHA256")` with `dsaEncoding: "ieee-p1363"`, and turns a key pasted with `\n` into real newlines.
- `revokeAppleAuthorization(code: string, clientId: string, fetchFn = fetch): Promise<boolean>`:
  1. POST `https://appleid.apple.com/auth/token` (form: client_id, client_secret, code, grant_type=authorization_code);
  2. then POST `https://appleid.apple.com/auth/revoke` (form: client_id, client_secret, token=refresh_token, token_type_hint=refresh_token);
  3. return false (and never throw) on any failure or when the env is missing.
- `requestWithFreshProviderSignIn(accountId: string, proof: ProviderProof, signIn = defaultIdTokenSignIn): Promise<Request | null>`:
  - signs in on a throwaway anon client with `signInWithIdToken({provider, token: idToken, nonce})`;
  - returns null unless `data.user.id === accountId`;
  - otherwise returns the same bearer Request shape as `requestWithFreshSignIn`.

- [ ] Step 1: tests:
  - `parseProviderProof`: valid apple, valid google, wrong provider → null, missing token → null, a 9000-character token → null.
  - `appleClientIdFromToken`: aud `site.themaroon.app` → that, `.dev` → that, `"com.other"` → null, garbage → null.
  - `appleClientSecret`: generate a P-256 key in the test (`crypto.generateKeyPairSync("ec",{namedCurve:"P-256"})`). The output has 3 parts, the header kid matches, the payload sub/iss/aud/exp are as above, and the signature verifies with `crypto.verify` using `dsaEncoding:"ieee-p1363"`.
  - `revokeAppleAuthorization` with a fake fetch: it calls token then revoke with the refresh token and returns true. A token-endpoint failure → false and no revoke call. Missing env → false and no fetch.
  - `requestWithFreshProviderSignIn` with a fake signIn: same id → a Request with a Bearer header; other id → null; an error → null.
- [ ] Step 2: run → FAIL.
- [ ] Step 3: implement. In the route:
  - when `body.password` is absent and `parseProviderProof(body)` is valid, use `requestWithFreshProviderSignIn(account.id, proof)`; null → 401 `{reauth:true, error:"That sign-in didn't match your account."}`;
  - after `requestAccountDeletion` succeeds, if `proof.provider === "apple" && proof.authorizationCode`, call `revokeAppleAuthorization(code, appleClientIdFromToken(idToken) ?? process.env.APPLE_CLIENT_ID)`, and skip it when the client id is null;
  - log a revoke failure and still answer success;
  - the password branch is unchanged. Update the route's header comment.
- [ ] Step 4: root `npm test` → PASS; root typecheck (`npx tsc --noEmit`) clean.

### Task 5: App sign-in module + native setup

**Files:** Create `mobile/src/lib/socialSignIn.ts`, `mobile/src/lib/socialSignInCore.ts` (pure), `mobile/src/lib/socialSignInCore.test.ts`; modify `mobile/package.json` (via `npx expo install expo-apple-authentication expo-crypto @react-native-google-signin/google-signin`), `mobile/app.json` (plugins: `"expo-apple-authentication"`, `["@react-native-google-signin/google-signin", { "iosUrlScheme": <from env> }]`, and `ios.usesAppleSignIn: true`). If the plugin needs the scheme at config time, `app.config.js` reads `GOOGLE_IOS_URL_SCHEME`.

**Produces (core, pure):**
- `providersFromSettings(json: unknown): { apple: boolean; google: boolean }`: reads `external.apple === true` / `external.google === true`; anything else → both false.
- `randomNonce(bytes: Uint8Array): string` (hex).
- `type SocialResult = "ok" | "cancelled" | { error: string }`.
- `cancelledError(e: unknown): boolean`: true for Apple `ERR_REQUEST_CANCELED` and Google `SIGN_IN_CANCELLED` / `statusCodes.SIGN_IN_CANCELLED` (`"12501"`/`"-5"`); the strings are kept in the core.

**Produces (native, `socialSignIn.ts`):**
- `useSocialProviders(): { apple: boolean; google: boolean }`: iOS only. It fetches `${EXPO_PUBLIC_SUPABASE_URL}/auth/v1/settings` with the anon key (3 s timeout) and ANDs the result with `AppleAuthentication.isAvailableAsync()` and with both Google env ids being present.
- `appleProof(): Promise<ProviderProofResult>` and `googleProof(): Promise<ProviderProofResult>`, where `ProviderProofResult = { proof: { provider; idToken; nonce?; authorizationCode? }; fullName?: string } | "cancelled" | { error: string }`. Apple hashes the raw nonce with `Crypto.digestStringAsync(SHA256)` and sends the hash to Apple; the raw nonce goes in the proof.
- `signInWithProvider(provider: "apple" | "google"): Promise<{ result: SocialResult; fullName?: string }>`:
  1. get the proof;
  2. `supabase.auth.signInWithIdToken({ provider, token: idToken, nonce })`;
  3. then `authSend("/api/account/initialize", {}, access_token)` (best effort);
  4. the auth context picks up the session on its own (`onAuthStateChange`). Confirm that in `mobile/src/lib/auth.tsx`, and otherwise call its `refreshStep`.
- `rememberAppleName(name)` / `takeAppleName()`: an in-memory suggestion for the name step.

- [ ] Step 1: core tests:
  - `providersFromSettings({external:{apple:true,google:false}})` → `{apple:true,google:false}`;
  - `null`, `"x"` and `{}` → both false;
  - `randomNonce(new Uint8Array([0,255,16]))` → `"00ff10"`;
  - `cancelledError({code:"ERR_REQUEST_CANCELED"})` true, `{code:"12501"}` true, `new Error("x")` false.
- [ ] Step 2: `cd mobile && npx tsx --test src/lib/socialSignInCore.test.ts` → FAIL.
- [ ] Step 3: implement core + native module, and install the packages.
- [ ] Step 4: mobile `npm test` → PASS; `npx tsc --noEmit` clean; `npx expo config --type public` shows both plugins.

### Task 6: Welcome pills, sign-up simulator, name suggestion, delete screen

**Files:** Modify `mobile/src/components/auth/WelcomeView.tsx`, `mobile/src/app/start.tsx`, `mobile/src/app/dev/signup-sim.tsx`, `mobile/src/app/onboarding/name.tsx`, `mobile/src/app/settings/delete-account.tsx`.

**Consumes:** Task 5's `useSocialProviders`, `signInWithProvider`, `appleProof`, `googleProof` and `takeAppleName`; Task 4's request body shape `{confirm:"DELETE", provider, idToken, nonce?, authorizationCode?}`.

**Changes:**
- **WelcomeView props** gain `onApple?: () => void`, `onGoogle?: () => void`, `busy?: boolean` and `error?: string | null`.
  - The Apple pill shows when `onApple` is set: icon `apple.logo`, label "Continue with Apple".
  - The Google pill shows when `onGoogle` is set: label "Continue with Google". Use SF Symbol `g.circle` (Claude's call, no image asset needed).
  - All pills are disabled while `busy`. The error is one line under the pills, in `colors.wizardMuted`, with fixed height so nothing moves.
- **start.tsx** passes `onApple` / `onGoogle` only when `useSocialProviders()` says so.
  - It runs `signInWithProvider` and shows `"We couldn't sign you in. Try again."` on error and nothing on cancel.
  - When Apple returns a `fullName`, it calls `rememberAppleName`.
- **Simulator:** always passes both handlers, which go to the sim's name step.
- **name.tsx:** if the name box is empty, prefill it with `takeAppleName()`.
- **delete-account.tsx:** read `supabase.auth.getUser()` identities.
  - With an `apple` identity, show "Confirm with Apple" instead of the password box. With no `email` identity and a `google` identity, show "Confirm with Google". Otherwise the password stays as today.
  - The confirm button gets a proof via `appleProof` / `googleProof` and POSTs `/api/account/delete` with `{confirm:"DELETE", ...proof}`. Cancel does nothing.

- [ ] Step 1: mobile `npx tsc --noEmit` clean and `npm test` passes.
- [ ] Step 2: open the sign-up simulator. Welcome shows 4 pills; Apple and Google go to the name step.
- [ ] Step 3: update project_specs.md (entry: BUILT, SQL not run) and the launch checklist (A1: sign-in at launch = email + Apple + Google; D moved up).
- [ ] Step 4 (owner, after the setup guide and a new EAS build): run the TestFlight checks listed under the spec's "Done =".
