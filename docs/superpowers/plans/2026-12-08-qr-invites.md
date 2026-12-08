**Side:** App (+ Server: SQL, API routes, website link pages)

# QR Invites Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Join / Add Friends / Camera buttons on the Friends page: show QR codes for events I can invite to and for my friend code, scan them in-app or with the phone camera, and turn scans into joins or instant friendships.

**Architecture:** Every QR code holds an `https://www.themaroon.site/...` link. One shared pure module (`lib/platform/qrLinks.ts`) builds those links and maps them to app screens, so the website, the server and the app agree. The server adds one SQL file (invite permission incl. trip co-organizer, my invitable events, event link, instant friend by QR), a signed 5-minute friend token, and three app API routes. The app adds the buttons, the Join card, QR screens, a scanner, and Universal/App Links config.

**Tech Stack:** Next.js (website + `/api/app/*`), Supabase SQL tested in PGlite (`lib/platform/testDatabase.ts`), node:test via `tsx --test`, Expo SDK 58 + expo-router, `expo-camera`, `react-native-svg`, `react-native-qrcode-svg`.

**Spec:** `docs/superpowers/specs/2026-12-08-qr-invites-design.md`

## Global Constraints

- Link base: `https://www.themaroon.site`. App scheme stays `themaroon`. iOS `site.themaroon.app`, team `65KG99L3KN`. Android package `site.themaroon.app`.
- QR web paths (exact):
  - trip: `/golf-trips/join/<TRIPID>-<key>` → app `/trips/join?code=<TRIPID>-<key>`
  - league: `/leagues/join?code=<CODE>` → app `/leagues/join?code=<CODE>`
  - tourney: `/tourneys/join?code=<CODE>` → app `/tourneys?code=<CODE>`
  - round: `/rounds/join?code=<CODE>` → app `/rounds/join?code=<CODE>`
  - friend: `/f/<token>` → app `/friend-qr/<token>`
- Friend token lifetime: **5 minutes** (300 000 ms). Signed with HMAC-SHA256 using new env `FRIEND_QR_SECRET`.
- Invite rule = `event_can_invite`: organizer, OR trip co-organizer, OR (`players_can_invite` AND member). Never after scoring started or the event ended. Play rounds: any player in an unfinished round.
- Instant friends: no request step. Never when either has blocked the other (`profile_blocked_either`). Own code → "That's your own code". Already friends → success, no change.
- Join card = same position, size and style as the Friends card (`CARD_TOP 0.2`, `CARD_HEIGHT 0.6`, `CARD_SIDE 24` in `mobile/src/app/profile/friends.tsx`). Fixed size in every state.
- Every event I'm in is listed. Rows I can't invite to are greyed out, and tapping shows the reason text from the server.
- New native libraries arrive in the next TestFlight build. Old builds: Camera button disabled with "Update the app to scan"; QR drawing falls back to showing the link text if `react-native-svg` is missing.
- SQL files are written, never run in prod by us. The owner runs them. Never git stash, checkout or reset (shared tree). No commits until the owner okays.

## Review Focus

1. **Expired or tampered friend token** → scan shows "This code expired. Ask them to show it again." / "That isn't a Balata code", and no friendship is made (Task 1 tests + Task 3 route test).
2. **Blocked pair scans** → no friendship, neutral message "You can't add this golfer." (Task 2 DB test).
3. **Player without permission asks for an event link** (API call, bypassing the greyed UI) → refused (Task 2 DB test on `event_invite_link`).
4. **Trip link never created yet** when a permitted player opens its QR → a key is created then, same as the organizer path (Task 2 DB test).
5. **Phone camera scan with the app installed but signed out** → the app's normal sign-in, then the join screen (Task 5 manual check; `+native-intent` keeps the path).

---

### Task 1: Shared link + friend-token logic (pure)

**Files:**
- Create: `lib/platform/qrLinks.ts`, `lib/platform/qrLinks.test.ts`
- Create: `lib/profile/friendQrToken.ts`, `lib/profile/friendQrToken.test.ts`

**Interfaces:**
- Produces:
  - `type QrKind = "trip" | "league" | "tourney" | "round" | "friend"`
  - `qrWebUrl(kind: QrKind, value: string, origin?: string): string` (origin default `https://www.themaroon.site`)
  - `appPathFromQrUrl(url: string): string | null`. Accepts our https link (with or without `www.`) or `themaroon://` + the same path; returns the app path from Global Constraints, else `null`.
  - `FRIEND_QR_TTL_MS = 300000`
  - `signFriendToken(profileId: string, nowMs: number, secret: string): string`. Format `<profileId>.<expiresMs base36>.<sig base64url>`.
  - `verifyFriendToken(token: string, nowMs: number, secret: string): { ok: true; profileId: string } | { ok: false; reason: "expired" | "invalid" }`. Constant-time compare (`timingSafeEqual`).

- [ ] **Step 1: Failing tests.**
  - `qrWebUrl("trip","AB12CD-k9x")` = `https://www.themaroon.site/golf-trips/join/AB12CD-k9x`. League, tourney and round give `…/join?code=X`. `qrWebUrl("friend","t")` = `…/f/t`.
  - `appPathFromQrUrl` round-trips each kind to the app paths above. `themaroon.site` without www works. `themaroon://rounds/join?code=X` works. `https://evil.com/f/x` gives null. `"hello"` gives null. A code with spaces or `<` is URI-encoded on build and decoded on parse.
  - Token: sign at t then verify at t+299 999 gives ok with the same profileId. Verify at t+300 001 gives `expired`. One changed signature character gives `invalid`. The wrong secret gives `invalid`. `"a.b"` gives `invalid`.
- [ ] **Step 2:** `npx tsx --test lib/platform/qrLinks.test.ts lib/profile/friendQrToken.test.ts`. Expected: FAIL (modules missing).
- [ ] **Step 3:** Implement both modules (node `crypto` for the token; no React or Next imports in either, so the app can import `qrLinks.ts`).
- [ ] **Step 4:** Rerun. Expected: all PASS.

### Task 2: SQL — permission, invitable events, event link, friend by QR

**Files:**
- Create: `supabase/qr_invites.sql`
- Create: `lib/platform/qrInvitesDatabase.test.ts` (pattern: `lib/platform/eventFriendInvitesDatabase.test.ts`, loading the same prerequisite files + `golf_trip_co_organizers.sql`, `invites_cleanup.sql`, `join_codes.sql`, `leagues.sql`, `tournament_codes.sql`, `direct_messages.sql`, then `qr_invites.sql`)

**Interfaces:**
- Produces (all `security definer`, `search_path = public`, `grant execute … to service_role` only):
  - `event_is_co_organizer(p_profile uuid, p_kind text, p_id uuid) returns boolean` (trip: via `golf_trip_co_organizers` → `golf_trip_members.profile_id`; other kinds false)
  - `event_can_invite(...)` re-created: the existing rule + `or event_is_co_organizer(...)`
  - `my_invitable_events(p_profile uuid) returns jsonb`: an array of `{ kind: "round"|"trip"|"tourney"|"league", id, name, canInvite: boolean, reason: text|null }` for every unfinished round, trip, tourney and league I'm a member of (not left), newest first. Reasons: `"Only the organizer can invite"`, `"Scoring has started"`, `"This event has ended"`.
  - `event_invite_link(p_profile uuid, p_kind text, p_id uuid, p_new_key text) returns text`: raises `42501` unless allowed. Returns the value for `qrWebUrl`: trip `trip_code||'-'||join_code` (creating the key from `p_new_key` if missing, same as `golf_trip_link`), league/tourney `code`, round `invite_code` (creating one the way `join_codes.sql` does if missing).
  - `add_friend_by_qr(p_scanner uuid, p_owner uuid) returns text`: `'self'` | `'blocked'` | `'missing'` | `'friends'`. Upserts an `accepted` row in `profile_friend_requests` (either direction already accepted → just `'friends'`; a pending row either way → set accepted).

- [ ] **Step 1: Failing DB tests:** co-organizer can invite with the switch off; plain member can't (switch off) but can (switch on); nobody after the event ended; `my_invitable_events` lists a greyed trip with reason `"Only the organizer can invite"`; `event_invite_link` refused for a plain member (42501) and creates a trip key when missing for the co-organizer; `add_friend_by_qr` → `'friends'` (then `profile_friend_requests` has an accepted row), `'self'`, `'blocked'` after `dm` block, `'friends'` again (no duplicate row), and a pending request the other way becomes accepted.
- [ ] **Step 2:** `npx tsx --test lib/platform/qrInvitesDatabase.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Write `supabase/qr_invites.sql` (header comment: what it adds, safe to re-run, run after `event_friend_invites.sql`, `invites_cleanup.sql`, `golf_trip_co_organizers.sql`).
- [ ] **Step 4:** Rerun the new test plus `npx tsx --test lib/platform/eventFriendInvitesDatabase.test.ts`. Expected: all PASS (the existing friend-invite behavior is unchanged except for the co-organizer).

### Task 3: App API routes

**Files:**
- Create: `lib/platform/qrInvitesServer.ts` (rpc wrappers in the `eventInvitesServer.ts` style)
- Create: `app/api/app/qr/events/route.ts`, `app/api/app/qr/events/[kind]/[id]/route.ts`, `app/api/app/qr/friend/route.ts`
- Create: `lib/platform/qrInvitesRoutes.test.ts` (route handlers with `getCurrentProfile` and rpc stubbed, the pattern used by existing `*Routes.test.ts` files)
- Modify: `.env.example` (add `FRIEND_QR_SECRET=` with a one-line comment)

**Interfaces:**
- Consumes: Task 1 (`qrWebUrl`, `signFriendToken`, `verifyFriendToken`); Task 2 functions.
- Produces:
  - `GET /api/app/qr/events` → `{ ok: true, events: InvitableEvent[] }` (type exported from `lib/platform/qrLinks.ts`: `{ kind: Exclude<QrKind,"friend">; id: string; name: string; canInvite: boolean; reason: string | null }`)
  - `GET /api/app/qr/events/<kind>/<id>` → `{ ok: true, url, name }`, or 403 `{ ok:false, message }`
  - `GET /api/app/qr/friend` → `{ ok: true, url, expiresAt }` (my token)
  - `GET /api/app/qr/friend?token=` → `{ ok: true, golfer: { id, name, username, photoUrl }, relation }` or `{ ok:false, code:"expired"|"invalid" }`
  - `POST /api/app/qr/friend { token }` → `{ ok: true, relation: "friends" }`, or 400 with message per `add_friend_by_qr` result. On a new friendship, call `pushFriendRequestAcceptedFrom(scanner, owner)`.
  - All: 401 when signed out, `Cache-Control: private, no-store`, 503 if `FRIEND_QR_SECRET` is unset (friend routes) or SQL isn't installed.
- [ ] **Step 1: Failing route tests:** signed out → 401; friend GET returns a url that `appPathFromQrUrl` maps to `/friend-qr/…`; POST with an expired token → 400 `expired` and no rpc call; POST valid → rpc called with (scanner, owner); events/<kind>/<id> refused → 403.
- [ ] **Step 2:** `npx tsx --test lib/platform/qrInvitesRoutes.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Rerun + `npm run typecheck` (root). Expected: PASS, clean.

### Task 4: Website — app-link files + pages for people without the app

**Files:**
- Create: `app/.well-known/apple-app-site-association/route.ts` (JSON, `applinks.details[0].appIDs = ["65KG99L3KN.site.themaroon.app"]`, components for `/golf-trips/join/*`, `/leagues/join*`, `/tourneys/join*`, `/rounds/join*`, `/f/*`, served as `application/json`)
- Create: `app/.well-known/assetlinks.json/route.ts` (package `site.themaroon.app`, fingerprints from env `ANDROID_CERT_SHA256`, comma-separated)
- Create: `app/f/[token]/page.tsx` (golfer photo + name, "Open in Balata" link to the same URL + Get Balata; expired → message)
- Create: `app/tourneys/join/page.tsx` (tourney name from the code + Get Balata)
- Create: `components/GetBalataButton.tsx` (href from env `NEXT_PUBLIC_GET_APP_URL`; hidden if unset)
- Modify: the existing web join pages `app/golf-trips/join/[code]`, `app/leagues/join/page.tsx`, `app/rounds/join/page.tsx`: add `GetBalataButton` near the top
- Modify: `middleware.ts` only if `/.well-known/*` or `/f/*` gets redirected to sign-in (check first with `curl -I` against the local dev server)

- [ ] **Step 1:** Implement. Check with the local website (`npm run dev` on a free port, not one the other agent uses): `curl -s localhost:<port>/.well-known/apple-app-site-association` returns JSON with the appID; `/f/garbage` shows the expired/invalid message; each join page shows Get Balata when the env is set.
- [ ] **Step 2:** `npm run typecheck && npm test` (root). Expected: clean (note any already-failing tests, not caused here).

### Task 5: App — libraries, link config, scanner, friend scan screen

**Files:**
- Modify: `mobile/package.json` (`npx expo install expo-camera react-native-svg` + `npm i react-native-qrcode-svg`), `mobile/app.json` (`expo-camera` plugin with `cameraPermission: "Balata uses the camera to scan invite QR codes."`; `ios.associatedDomains: ["applinks:www.themaroon.site","applinks:themaroon.site"]`; `android.intentFilters` with `autoVerify: true` for those hosts and paths)
- Modify: `mobile/src/app/+native-intent.tsx` (first try `appPathFromQrUrl(path)`, then the existing `islandLinkPath`)
- Create: `mobile/src/components/qr/QrCode.tsx` (`QrCode({ value, size })`: draws with react-native-qrcode-svg dark-on-cream with a quiet zone; if `requireOptionalNativeModule("RNSVG")`-style check fails, shows the link text)
- Create: `mobile/src/app/qr-scan.tsx` (full-screen `CameraView` with `barcodeScannerSettings={{ barcodeTypes: ["qr"] }}`; first good scan → `router.replace(appPathFromQrUrl(data))`, else a toast "That isn't a Balata code."; permission denied → message + Open Settings; module missing → "Update the app to scan")
- Create: `mobile/src/app/friend-qr/[token].tsx` (GET preview → card with avatar (gold-ring standard), name, @username, **Add friend** → POST → "You're friends" → Open profile; expired/invalid/self/blocked messages)
- Modify: `mobile/src/app/_layout.tsx` (register `qr-scan`, `friend-qr/[token]`, and in Task 6 `profile/qr`, under the signed-in guard)
- Modify: `mobile/src/components/tourneys/TournamentSheet.tsx` + `mobile/src/app/(tabs)/tourneys.tsx` (read `?code=`; open the sheet straight at the lookup for that code)
- Create: `mobile/src/lib/qrScan.test.ts` (tests `scanResult(data: string): { path: string } | { error: "not_ours" }`, exported from `mobile/src/lib/qrScan.ts`, wrapping `appPathFromQrUrl`)

- [ ] **Step 1: Failing test** `scanResult`: our trip URL → `{ path: "/trips/join?code=…" }`; `"https://google.com"` → `{ error: "not_ours" }`.
- [ ] **Step 2:** `cd mobile && npx tsx --test src/lib/qrScan.test.ts`. Expected: FAIL. Implement. Expected: PASS.
- [ ] **Step 3:** Implement the rest; `npm run typecheck`; `npx expo export --platform ios --output-dir "$TEMP/qr-ios"` exits 0.

### Task 6: App — buttons, Join card, QR screens on Friends + simulator

**Files:**
- Modify: `mobile/src/app/profile/friends.tsx`: a row of 3 buttons (**Join**, **Add Friends**, camera icon `camera.viewfinder`) in the space between the header and the card (bottom of the row 12 px above `CARD_TOP`). Join swaps the card's contents to the Join view (a back chevron or tapping Join again returns to Friends). Add Friends opens `/profile/qr`. Camera opens `/qr-scan`.
- Create: `mobile/src/components/qr/JoinCard.tsx` (tabs Play/Trip/Tourney/League styled like Friends tabs; list from `GET /api/app/qr/events` grouped by kind; greyed rows (opacity 0.45) show the reason on tap; tapping an allowed row → fetch the link → show `QrCode` big + event name + "Scan to join", inside the same card; empty tab → "You're not in any <kind>s yet.")
- Create: `mobile/src/app/profile/qr.tsx` (my friend QR in the same card frame over `FairwayBackground`; refetch 30 s before `expiresAt`; caption "Scan to add me as a friend · refreshes every 5 minutes")
- Create: `mobile/src/app/dev/qr-invites.tsx` + a `<Section title="QR Invites">` in `mobile/src/app/dev/blocks.tsx` (mock data: Join with allowed + greyed rows in every tab, a sample QR, my friend QR, and the friend scan card in each state: ready / friends / expired / blocked)

- [ ] **Step 1:** Implement. `npm run typecheck && npm test` (mobile; the known Windows-only `appRoutes.test.ts` failure is the only allowed failure, and new screens must still be listed in `_layout.tsx`).
- [ ] **Step 2:** `npx expo export --platform ios` exits 0.
- [ ] **Step 3:** Update `project_specs.md` (short "QR Invites" section pointing at the spec), memory, and the TestFlight batch note: needs `qr_invites.sql` run in prod, `FRIEND_QR_SECRET` + `ANDROID_CERT_SHA256` + `NEXT_PUBLIC_GET_APP_URL` in Vercel, a website deploy, then the next native build.
