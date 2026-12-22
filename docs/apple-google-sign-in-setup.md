# Apple + Google sign-in: your setup steps (owner)

This is the part only you can do, because it happens in your own accounts. It takes about 45 minutes. Design: `docs/superpowers/specs/2026-12-21-app-apple-google-sign-in-design.md`.

**Golden rule:** never paste a secret (the Apple .p8 key or the Google client secret) into chat, into code, or into a file in this repo. Those go only into the Supabase dashboard and Vercel. Client **IDs** are not secret, and you can send those to Claude.

---

## Part A: Apple (about 15 minutes)

**What this is:** Apple needs to know that the Balata app is allowed to use "Sign in with Apple", and it gives you a private key so our server can cancel the Apple link when someone deletes their account (Apple requires that).

1. Go to **developer.apple.com → Account → Certificates, IDs & Profiles → Identifiers**.
2. Click **site.themaroon.app**. Scroll down the Capabilities list, tick **Sign In with Apple**, then click **Save** (top right). If it asks you to confirm, click **Confirm**.
3. Do the same for **site.themaroon.app.dev**. That's the dev build that sits next to TestFlight on your phone.
4. In the left menu click **Keys**, then the blue **+**.
   - Key Name: `Balata Sign in with Apple`
   - Tick **Sign in with Apple**, then click **Configure** next to it. Pick **site.themaroon.app** as the Primary App ID, then click **Save**.
   - Click **Continue**, then **Register**.
5. Click **Download**. This gives you a file called `AuthKey_XXXXXXXXXX.p8`. **You can only download it once.** Keep it somewhere safe, like a password manager.
6. Write down:
   - **Key ID**: the 10 letters and numbers shown on that page (also in the file name).
   - **Team ID**: top right of the developer site, under your name (10 characters). The app settings say it is `65KG99L3KN`; check it matches.

## Part B: Turn Apple on in Supabase (about 2 minutes)

**What this is:** Supabase is the service that keeps Balata's logins. This tells it to trust Apple sign-ins from our app.

1. Go to **supabase.com → your Balata project → Authentication → Sign In / Providers → Apple**.
2. Switch **Enable Sign in with Apple** on.
3. **Client IDs:** `site.themaroon.app,site.themaroon.app.dev`
4. Leave the "Secret Key (for OAuth)" box empty. It's only for the website, which we're not turning on yet.
5. Click **Save**.

## Part C: Google (about 20 minutes)

**What this is:** Google needs a "project" that says Balata is allowed to ask people to sign in with their Google account.

1. Go to **console.cloud.google.com**. At the top, click the project picker, then **New Project**. Name it `Balata` and click **Create**, then make sure it's selected.
2. Menu (☰) → **APIs & Services → OAuth consent screen** (it may be called "Google Auth Platform → Branding").
   - User type: **External**.
   - App name: `Balata`. Support email: `balatagolfapp@gmail.com`. Upload the Balata logo.
   - App domain: `balatagolfapp.com`. Privacy policy: `https://www.balatagolfapp.com/privacy`. Terms: `https://www.balatagolfapp.com/terms`.
   - Developer contact email: `balatagolfapp@gmail.com`.
   - Scopes / Data access: add **email**, **profile** and **openid**. That's all.
   - Under **Audience**, click **Publish app** so it's "In production" (otherwise only test users can sign in).
3. **APIs & Services → Credentials → + Create credentials → OAuth client ID:**
   - Type **Web application**, name `Balata Supabase`, then **Create**. Copy the **Client ID**, and keep the **Client secret** private.
4. Again **+ Create credentials → OAuth client ID:**
   - Type **iOS**, name `Balata iPhone`, Bundle ID `site.themaroon.app`, then **Create**. Copy the **Client ID** and the **iOS URL scheme** it shows.
5. Once more for the dev build: Type **iOS**, name `Balata iPhone Dev`, Bundle ID `site.themaroon.app.dev`. Copy its **Client ID**.

## Part D: Turn Google on in Supabase (about 2 minutes)

1. Supabase → **Authentication → Sign In / Providers → Google** → switch it **on**.
2. **Client IDs:** the Web client ID, then the two iOS client IDs, separated by commas.
3. **Client Secret:** the Web client secret (paste it here only).
4. Switch **Skip nonce checks** on. The iPhone Google sign-in needs this.
5. Click **Save**.

## Part E: Vercel (about 5 minutes)

**What this is:** our server needs Apple's key to cancel the Apple link when someone deletes their account.

1. **vercel.com → the Balata project → Settings → Environment Variables.** Add each one for **Production**:
   - `APPLE_TEAM_ID` = your Team ID
   - `APPLE_KEY_ID` = your Key ID
   - `APPLE_CLIENT_ID` = `site.themaroon.app`
   - `APPLE_PRIVATE_KEY` = open the .p8 file in Notepad and paste **everything**, including the `-----BEGIN PRIVATE KEY-----` and `-----END PRIVATE KEY-----` lines.
2. Do **not** add `WEBSITE_OAUTH_PROVIDERS`. Leaving it out keeps Apple and Google buttons off the website until that part is set up.

## Part F: Apple's "Hide My Email" relay (about 5 minutes)

**What this is:** people who pick "Hide My Email" get a private relay address like `abc123@privaterelay.appleid.com`. Apple only forwards email to them from senders you register, so without this step our welcome and notification emails bounce.

1. **developer.apple.com → Certificates, IDs & Profiles → Services → Sign in with Apple for Email Communication → Configure.**
2. Add the domain Balata sends email from (the domain set up in Resend), plus `balatagolfapp@gmail.com`.
3. Apple checks the domain's SPF record. If it shows a red X, tell Claude and we'll fix the DNS record.

## Part G: Run one SQL file in Supabase (about 2 minutes)

**What this is:** right now the database only lets new accounts be created with email. This file lets Apple and Google sign-ups through, with all the same rules (closed stays closed, testers stays testers).

1. Supabase → **SQL Editor → New query**.
2. Paste the whole of `supabase/signup_gate_apple_google.sql` (Claude writes it), then click **Run**.

## Part H: Send Claude the three Google client IDs

These are not secret. Paste them into chat, labelled:
- Web client ID
- iOS client ID (site.themaroon.app) and its iOS URL scheme
- iOS client ID (site.themaroon.app.dev)

Claude puts them into the app's build settings, and then we make the new TestFlight build.
