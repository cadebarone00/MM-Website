# Destination Snapshots (Step 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A trip invite whose trip sits inside one of ~50 golf-destination circles shows a photo + credited "Top 10 golf courses in X" snapshot on the Join page, opening a Destination page.

**Architecture:** Two new Supabase tables (service-role only) + a public `destination-photos` bucket. A pure, tested matcher in `lib/` picks the closest destination whose circle holds the trip's saved lat/lng. The three trip Join replies carry `destination` (no extra phone call); one new route serves the Destination page. Seed data lives in one reviewable JSON file that a script turns into SQL and a review doc; a second script finds free-license photos on Wikimedia Commons.

**Tech Stack:** Next.js API routes, Supabase (Postgres + Storage), Expo Router app (`mobile/`), `tsx --test`, `sharp` (already installed) for resizing.

**Spec:** `project_specs.md` → "Feature: Destination snapshots on the Join page (Top 50 golf trip places)" (approved 2026-12-17).

## Global Constraints

- Side: App + Server. No website pages in Step 1 (the /admin editor is Step 2, Sponsored cards Step 3).
- Balata mark goes **under** the photo beside the full credit; never on the photo.
- Top 10 = Balata's own honest ranking and our own one-line reasons; never copied from another publication.
- Photo licenses allowed: CC0, Public domain, CC BY (any version), CC BY-SA (any version), Unsplash License, written permission from the course/resort. Never NC or ND, never Google.
- Credit line format: `Photo: <author>, <license short name>` (Commons/Unsplash) or `Photo: <course or resort name>` (given photos).
- Photos stored once, resized to 1200px wide WebP, ≤ 200 KB.
- Circle rule: inside = distance ≤ radius_miles; several hits → smallest distance to center wins; no lat/lng → null.
- Trip invites only (not Tourneys/Leagues). Fixed snapshot size; short phones (< 760pt tall) get the short form.
- No `·` separators in UI; course names through `courseDisplayName`.
- Owner runs all SQL and the photo upload; nothing touches prod without them.
- Commit only this feature's files (other agents share the tree).

## Review Focus

- A trip exactly on a circle's edge, or inside two circles (Pinehurst vs Southern Pines-centered entry): the closer center wins, and ties go to the smaller radius → matcher tests.
- Tables not created yet (owner hasn't run the SQL): every join reply still works, `destination: null` → server test with an "undefined table" error.
- A destination whose photo_path is empty: the snapshot shows the no-photo box, not a broken image → `destinationFromJson` test.
- Old app build talking to the new server (extra `destination` field) and new app talking to an old server (field missing) → `destinationFromJson(undefined) === null` test.
- A Top-10 course with no `course_ref`: the row is shown but not tappable → Destination page renders it without a chevron (checked in sim).

---

### Task 1: Matcher + types (pure, shared)

**Files:**
- Create: `lib/platform/destinations.ts`
- Test: `lib/platform/destinations.test.ts`

**Interfaces:**
- Produces:
  - `type DestinationCircle = { slug: string; lat: number; lng: number; radiusMiles: number }`
  - `milesBetween(a: {lat:number;lng:number}, b: {lat:number;lng:number}): number` (haversine, earth radius 3958.8 mi)
  - `pickDestination<T extends DestinationCircle>(circles: T[], at: {lat:number;lng:number} | null): T | null`
  - `type DestinationSnapshot = { slug: string; name: string; short: string; photoUrl: string | null; credit: string; courses: string[] }` (courses = top 10 names in rank order)
  - `type DestinationPage = DestinationSnapshot & { sourceUrl: string | null; list: { rank: number; name: string; blurb: string; courseRef: string | null }[] }`
  - `destinationFromJson(value: unknown): DestinationSnapshot | null` and `destinationPageFromJson(value: unknown): DestinationPage | null` (reject anything missing slug/name/short/credit; drop non-string courses; empty photoUrl → null)

- [ ] **Step 1: Write failing tests** (`node:test`, `assert`):
  - `milesBetween` Pinehurst (35.1955,-79.4695) → Southern Pines (35.1740,-79.3920) ≈ 4.6 (±0.3).
  - `pickDestination` with Pinehurst r25 → Southern Pines point returns Pinehurst; point 60 mi away → null; `null` point → null.
  - Two circles both containing the point → closer center wins; equal distance → smaller radius wins.
  - Point exactly `radiusMiles` away → inside.
  - `destinationFromJson(undefined)` → null; `{...valid, photoUrl: ""}` → photoUrl null; courses `["A", 3, "B"]` → `["A","B"]`.
- [ ] **Step 2:** `npx tsx --test lib/platform/destinations.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Implement in `lib/platform/destinations.ts`.
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5:** Commit `lib/platform/destinations*.ts` — "Destinations: circle matcher + reply readers".

### Task 2: Seed data, SQL, review doc

**Files:**
- Create: `scripts/destinations/destinations.json` (the 50 places; the one source of truth)
- Create: `scripts/destinations/build-sql.mjs`
- Create (generated): `supabase/golf_destinations.sql`, `docs/destinations/top-50-review.md`
- Test: `scripts/destinations/build-sql.test.mjs`

**Interfaces:**
- Produces JSON shape: `[{ slug, name, short, region, lat, lng, radiusMiles, photo: { path: string|null, credit: string, license: string, sourceUrl: string|null }, courses: [{ rank, name, blurb, courseRef: string|null }] }]`
- Produces tables:
  - `golf_destinations(slug text pk, name text, short text, region text, lat double precision, lng double precision, radius_miles numeric check (radius_miles between 1 and 100), photo_path text, photo_credit text not null, photo_license text, photo_source_url text, active boolean default true, updated_at timestamptz default now())`
  - `golf_destination_courses(destination text references golf_destinations(slug) on delete cascade, rank int check (rank between 1 and 10), name text not null, blurb text, course_ref text, primary key (destination, rank))`
  - RLS enabled on both, **no policies** (service role only; Step 2's admin editor will go through the server).
  - Bucket `destination-photos`, public, 300 KB limit, `image/webp` + `image/jpeg` only (pattern: `supabase/profile_photos.sql`).
  - Seed = `insert … on conflict (slug) do update` for destinations; delete-then-insert per destination for courses (re-runnable). Undo comment at top.

- [ ] **Step 1: Write failing test:** `build-sql.test.mjs` runs the builder on a 2-place fixture and asserts the SQL contains both slugs, `on conflict (slug) do update`, escapes a name with an apostrophe (`O''Hare`), and that the builder throws on: a duplicate slug, a place with ≠10 courses, a rank outside 1–10, a license not in the allowed list.
- [ ] **Step 2:** `npx tsx --test scripts/destinations/build-sql.test.mjs` → FAIL.
- [ ] **Step 3:** Implement `build-sql.mjs` (exports `buildSql(places)` and `buildReview(places)`; CLI writes both files). Review doc = one table per place: center, radius, photo credit + license + source link, ranked courses with blurbs.
- [ ] **Step 4:** Test → PASS.
- [ ] **Step 5:** Write `destinations.json` with the 50 places. Centers from the town center; radius = miles that covers the golf area (Pinehurst 25 incl. Southern Pines/Aberdeen; Scottsdale 30 incl. Phoenix/Fountain Hills; Myrtle Beach 40 for the Grand Strand). Courses + blurbs in our own words, `courseRef: null` for now. Photo `path: null` until Task 3.
  The 50: Scottsdale AZ, Tucson AZ, Las Vegas NV, Palm Springs CA, Monterey/Pebble Beach CA, San Diego CA, Bandon OR, Sun River/Bend OR, Lake Tahoe NV/CA, Sand Valley WI, Kohler WI, Northern Michigan (Gaylord/Traverse City), Pinehurst NC, Myrtle Beach SC, Kiawah Island SC, Hilton Head SC, Charleston SC, Asheville NC, Outer Banks NC, Sea Island GA, Savannah GA, Augusta GA, Orlando FL, Ponte Vedra/Jacksonville FL, Naples/Fort Myers FL, Palm Beach FL, Miami FL, Tampa Bay FL, Destin/30A FL, Gulf Shores AL, Robert Trent Jones Trail (Birmingham) AL, Hot Springs AR, Branson MO, Dallas–Fort Worth TX, Austin/Hill Country TX, Houston TX, San Antonio TX, Nashville TN, Chattanooga TN, French Lick IN, Williamsburg VA, The Greenbrier WV, Omni Homestead VA, Ocean City MD, Cape Cod MA, Long Island NY, Philadelphia PA, Chicago IL, Denver/Colorado Springs CO, Sun Valley ID.
- [ ] **Step 6:** `node scripts/destinations/build-sql.mjs` → writes both generated files; open `supabase/golf_destinations.sql` and confirm 50 destination rows + 500 course rows (`grep -c` counts).
- [ ] **Step 7:** Commit — "Destinations: 50 places seed + SQL + review doc".

### Task 3: Photo finder + uploader

**Files:**
- Create: `scripts/destinations/find-photos.mjs`, `scripts/destinations/upload-photos.mjs`
- Test: `scripts/destinations/photoLicense.test.mjs` + `scripts/destinations/photoLicense.mjs`

**Interfaces:**
- `photoLicense.mjs`: `allowedLicense(shortName: string): boolean` (true for `CC0`, `Public domain`, `CC BY 2.0|2.5|3.0|4.0`, `CC BY-SA 2.0|2.5|3.0|4.0`; false for anything with `NC`, `ND`, `GFDL`-only, empty); `creditLine({ artist, license }): string` → `Photo: <artist with HTML stripped>, <license>`.
- `find-photos.mjs <slug|--all>`: Commons API `action=query&generator=search&gsrnamespace=6&gsrsearch="<short> golf"&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=1200&format=json`, keeps landscape images ≥ 1200 px wide with `allowedLicense`, writes the top 5 per place to `docs/destinations/photo-candidates.md` (thumbnail link, author, license, source page). Sets a `User-Agent: BalataDestinations/1.0 (balatagolfapp@gmail.com)` header (Wikimedia policy).
- `upload-photos.mjs`: for each place whose JSON `photo.sourceUrl` is set: download, `sharp().resize(1200).webp({ quality: 72 })` (lower quality until ≤ 200 KB), upload to `destination-photos/<slug>.webp` with the service key from `.env` (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`), then write `photo.path = "<slug>.webp"` back to the JSON. `--dry-run` writes files to `out/destination-photos/` without uploading.

- [ ] **Step 1:** Failing test for `allowedLicense` (CC BY-SA 4.0 ✓, CC BY-NC 2.0 ✗, CC BY-ND 4.0 ✗, "" ✗, Public domain ✓) and `creditLine` (`<a href="x">Jane Doe</a>` + `CC BY 4.0` → `Photo: Jane Doe, CC BY 4.0`).
- [ ] **Step 2:** Run → FAIL. **Step 3:** implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** `node scripts/destinations/find-photos.mjs --all` → candidates doc exists with entries for most places; places with zero results listed at the bottom as "needs a course/Unsplash photo".
- [ ] **Step 6:** Pick one candidate per place into the JSON (`credit` via `creditLine`, `license`, `sourceUrl`), rebuild SQL (Task 2 CLI), run `upload-photos.mjs --dry-run` and check sizes in `out/destination-photos/`. The real upload waits for the owner.
- [ ] **Step 7:** Commit scripts + candidates doc + updated JSON/SQL (not `out/`) — "Destinations: free-license photo finder + uploader".

### Task 4: Server — matching on trip Join replies + Destination route

**Files:**
- Create: `lib/platform/destinationsServer.ts`
- Create: `app/api/app/destinations/[slug]/route.ts`
- Modify: `app/api/golf-trips/join/[code]/route.ts` (GET), `app/api/golf-trips/invitations/[token]/route.ts` (GET), `lib/platform/inviteJoinServer.ts` (trip branch), `lib/platform/joinPlayers.ts` (`InviteJoinView` gains `destination?: DestinationSnapshot | null`)
- Test: `lib/platform/destinationsServer.test.ts`

**Interfaces:**
- Consumes: `pickDestination`, `DestinationSnapshot`, `DestinationPage` (Task 1).
- Produces:
  - `tripDestination(tripId: string): Promise<DestinationSnapshot | null>` — reads `golf_trips.latitude/longitude`, loads active circles (one query, cached in module memory for 10 minutes), picks, then loads that place's courses; photoUrl = `<SUPABASE_URL>/storage/v1/object/public/destination-photos/<photo_path>` or null. Any error (incl. table missing, Postgres `42P01`) → null, logged once.
  - `destinationPage(slug: string): Promise<DestinationPage | null>`.
  - `GET /api/app/destinations/<slug>` → `privateJson({ ok: true, destination })`, 404-shaped `{ ok: true, destination: null }` for unknown slugs. Readable by anyone signed in (same `selfServiceCaller` check as other `/api/app` routes).
  - The three trip replies add `destination` (null when no trip/no match).

- [ ] **Step 1:** Failing tests with an injected fake db (export `tripDestinationWith(db, tripId)` used by `tripDestination`): trip at Southern Pines → Pinehurst snapshot with 10 courses in rank order; trip with null lat/lng → null; db returns `{ error: { code: "42P01" } }` → null; photo_path null → photoUrl null.
- [ ] **Step 2:** `npx tsx --test lib/platform/destinationsServer.test.ts` → FAIL. **Step 3:** implement + wire the routes. **Step 4:** → PASS.
- [ ] **Step 5:** `npx tsc --noEmit -p .` → 0 errors; `npm test` related files pass.
- [ ] **Step 6:** Commit — "Destinations: trip Join replies carry the destination + /api/app/destinations/<slug>".

### Task 5: App — snapshot on the real Join pages, Destination page, sim

**Files:**
- Modify: `mobile/src/components/join/DestinationSnapshot.tsx` (already built in the sim; `photo` accepts `{ uri }`)
- Modify: `mobile/src/lib/joinInvite.ts` (add `joinDestination(d: DestinationSnapshot | null): JoinDestination | null` and `openDestination(slug)` → `router.push({ pathname: "/destinations/[slug]", params: { slug } })`)
- Modify: `mobile/src/app/trips/join.tsx`, `mobile/src/app/trips/invite.tsx`, `mobile/src/app/join-invite.tsx` (read `destination` via `destinationFromJson`, pass `destination` + `onOpenDestination`)
- Create: `mobile/src/app/destinations/[slug].tsx`; Modify: `mobile/src/app/_layout.tsx` (register)
- Modify: `mobile/src/app/dev/join.tsx` (Check it out opens a sample Destination page: `/destinations/[slug]?sample=1`)

**Interfaces:**
- Consumes: `destinationFromJson`, `destinationPageFromJson`, `DestinationSnapshot`, `DestinationPage` (Task 1); `GET /api/app/destinations/<slug>` (Task 4).
- Destination page layout: back arrow top-left (PageHeader, dark), photo full width 240pt, under it the Balata mark + full credit (credit taps open `sourceUrl` in the browser when set), place name (bold 28), "Top 10 golf courses in <short>", then 10 LiftedBox rows: rank circle, `courseDisplayName(name)`, blurb (2 lines); rows with `courseRef` are tappable (chevron) → `/courses/[ref]`. States: loading, not found ("We couldn't find this place"), error, sample (`?sample=1`, labeled "Sample").

- [ ] **Step 1:** Wire the three Join pages; `cd mobile && npx tsc --noEmit` → 0 errors.
- [ ] **Step 2:** Build the Destination page + register route; tsc → 0 errors; `npm test` in `mobile/` → only the known Windows-only layout test fails.
- [ ] **Step 3:** Sim: Join screen simulator → Trip → each Trip place option; Check it out opens the sample Destination page; no-photo + short phone look right.
- [ ] **Step 4:** Update `project_specs.md` (mark Step 1 BUILT, note SQL + upload pending) and memory; commit app files — "Destinations: snapshot on trip Join pages + Destination page".

### Owner hand-off (after Task 5)
1. Skim `docs/destinations/top-50-review.md` and `photo-candidates.md`; fix any list or photo.
2. Run `supabase/golf_destinations.sql` in the Supabase SQL editor.
3. Run (or approve me running) `node scripts/destinations/upload-photos.mjs`.
4. Deploy the website, then make a new app build.
