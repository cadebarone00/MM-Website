# Locations Library Phase 1 (Locations + Photos) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (owner chose Native). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Balata HQ → Courses → Locations: a list of the 50 places and a page per place (Overview, Photos, Courses tabs) where admins add photos from a computer or iPhone Photo Library (or a Commons link), set the ★ cover, switch photos on/off, see labels, and the app's Join snapshot shows the cover.

**Architecture:** One new table `location_photos` (service-role only) plus columns on `golf_destinations`. Pure rules (licenses, labels, status, Commons link reading) in `lib/platform/locations.ts`. An admin API at `/api/admin/locations/...` (platform admins) handles list/read/update/upload. The browser shrinks each photo before upload; the server makes the final 1600px WebP + 400px thumb with `sharp`. `destinationsLookup` reads the cover from `location_photos`, falling back to the old `photo_path`.

**Tech Stack:** Next.js (website HQ + API), Supabase Postgres + Storage, `sharp`, `tsx --test`.

**Spec:** `project_specs.md` → "Balata Locations library" (approved 2026-12-17), Phase 1.

## Global Constraints
- Licenses: `balata`, `player`, `course` (permission), `cc0`, `public-domain`, `cc-by`, `cc-by-sa`, `unsplash`. NC/ND/Google can't be chosen or added from a link.
- Credit under the photo, never on it. Our own photos default to "Photo: Balata".
- Labels on every photo: Status (Draft, Scheduled + date, Live, Off), Used in (Join snapshot, App Destination page, when it's the live cover), Source (Balata, Player, Course/resort, Free license, Sponsor), Sponsored (No in Phase 1), Tags.
- One cover per place. The snapshot shows only when the place is On AND has a live cover.
- HQ pages and API: platform admins only (`requirePlatformAdmin`).
- Stored files: `destination-photos/<slug>/<id>.webp` (≤ 1600px wide) and `<slug>/<id>-thumb.webp` (400px).
- `golf_destinations.sql` (not yet run in prod): drop the "active needs a photo" check; every place starts On.
- No commits unless the owner asks; other agents share the tree, so touch `CoursesBoard.tsx` only to add the Locations link.

## Review Focus
- An iPhone HEIC/very large photo: the browser shrink turns it into a ≤ 2000px JPEG before upload, so it never hits the 4.5 MB request limit.
- Starring a second cover: the old cover loses its star (no unique-index error to the admin).
- A Scheduled photo whose time has passed counts as Live (cover shows) without anyone touching it.
- Turning a place Off hides its snapshot even with a live cover.
- `location_photos` table missing (SQL not run): HQ shows "Run supabase/locations.sql" instead of crashing; the app snapshot falls back to the old photo or nothing.

---

### Task 1: Rules (`lib/platform/locations.ts`)
**Produces:** `LOCATION_LICENSES` (id → label + credit hint), `isLocationLicense(x)`, `PhotoStatus = "draft"|"scheduled"|"live"|"off"`, `photoLiveNow(p, now)`, `photoLabels(p, place, now) → { status: string; usedIn: string[]; source: string; sponsored: false; tags: string[] }`, `commonsFileTitle(url) → string|null`, `licenseFromCommons(shortName) → license id|null`, `photoInputFromJson(body) → {ok, value}|{ok:false, error}` (credit required, license valid, tags ≤ 10 × 30 chars).
- [ ] Failing tests: scheduled past = live; cover + live + place on → usedIn both; place off → usedIn []; commons title from `https://commons.wikimedia.org/wiki/File:Pinehurst_No._2.JPG` → `File:Pinehurst_No._2.JPG`; `CC BY-SA 4.0` → `cc-by-sa`, `CC BY-NC 2.0` → null; input without credit rejected.
- [ ] Implement; tests pass.

### Task 2: SQL
- `scripts/destinations/build-sql.mjs`: drop the active-needs-photo check; `active` = true for every place; add `intro text, best_months text, airport text, tags text[] not null default '{}'` to the create table (rebuild `supabase/golf_destinations.sql`; update its test).
- New `supabase/locations.sql`: the same `alter table … add column if not exists` for the four columns (for a database where golf_destinations.sql already ran), `location_photos` (id uuid, destination → golf_destinations(slug) on delete cascade, path, thumb_path, width, height, credit, license check in list, source check in list, source_url, course_name, caption, status check, scheduled_at, is_cover, tags text[], submitted_by, agreed_at, agreement_version, created_by, created_at, updated_at), a unique index on (destination) where is_cover, RLS on with no policies. Undo line at top.
- [ ] Builder test updated (`active` true without photo) → pass; rebuild SQL.

### Task 3: Server (`lib/platform/locationsServer.ts` + `app/api/admin/locations/[[...segments]]/route.ts`)
Routes (all `requirePlatformAdmin`):
- `GET /api/admin/locations` → `{ setUp, locations: [{ slug, name, region, active, photos, livePhotos, hasCover, courses }] }`
- `GET /:slug` → `{ location, photos (with labels + thumbUrl/url), courses }`
- `PUT /:slug` → overview fields `{ name, short, intro, bestMonths, airport, radiusMiles, active, tags }`
- `PUT /:slug/courses` → `{ courses: [{ name, blurb, courseRef }] }` (3–10, ranks from order; replaces rows)
- `POST /:slug/photos` (multipart: `file`, `credit`, `license`, `source`, `status`, `scheduledAt`, `tags`, `courseName`) → sharp → upload both files → row
- `POST /:slug/photos/link` → `{ url }` Commons file page → Commons API metadata → license check → download → same save
- `PUT /:slug/photos/:id` → `{ status, scheduledAt, credit, tags, cover }` (cover = clear old star first)
- `DELETE /:slug/photos/:id` → remove row + both files
- [ ] `destinationsLookup.ts`: `DestinationsDb.cover(slug)` → `{ path, credit, source_url } | null`; the snapshot uses the cover first, then the old `photo_path`; no photo at all → no snapshot. Server test updated + new cover test (failing first).
- [ ] `npx tsc --noEmit -p .` → 0 errors.

### Task 4: HQ pages
- `app/admin/hq/courses/locations/page.tsx` → `components/admin/hq/locations/LocationsBoard.tsx`: search, table (place, region, On/Off badge, photos live/total, cover ✓/✗ "needs a cover", courses).
- `app/admin/hq/courses/locations/[slug]/page.tsx` → `LocationPage.tsx`: tabs Overview · Photos · Courses · Recommendations · Articles · Reviews · Sponsors (last four show "Coming in Phase N").
  - Photos: Add photos (`<input type=file accept="image/*" multiple>`; on iPhone opens Photo Library), browser shrink (canvas → JPEG ≤ 2000px, q 0.85), defaults (source Balata, license balata, credit "Photo: Balata", status Live), Add from link box, filters (status, source), grid cards with thumb, labels, ★ cover, On/Off, Edit (credit, tags, schedule), Delete.
  - Overview form; Courses list editor (reorder up/down, edit, add, remove, Save).
- `CoursesBoard.tsx` header: add a "Locations" link button.
- [ ] Website `npx tsc --noEmit -p .` → 0 errors; run the dev server and open both pages (signed in as admin, or confirm the not-set-up state renders).

### Task 5: Wrap up
- [ ] All related tests pass; update `project_specs.md` (Phase 1 BUILT, SQL to run) + memory.
