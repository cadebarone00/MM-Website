# Public assets inventory (E6)

**Side:** Website + Server
**Date:** 2026-12-15 · **Status:** read-only inventory for owner review. **No file was moved, renamed or deleted.**
**Scope:** every file under `public/` (157 files, 122 MB), plus the Supabase Storage buckets, sorted into the seven groups you asked for.

## The rule this inventory follows
`public/` is not "approved" just because it is there. A file is **approved public** only if it is on the list the mode engine (`lib/website/siteMode.ts`, `ASSET_FOLDERS`) names, with an approved file type. Everything else is **not public as far as our rules are concerned**; the engine treats it as protected.

**Honest limit, and the fix:** files in `public/` are served by the hosting CDN and the current middleware matcher skips `.png .jpg .jpeg .webp .svg .mp4`, so **today every file below is world-readable regardless of any rule we write** (a stranger can fetch `/players/...png` right now). A rule in middleware cannot be the only protection. The real fix is to **move non-public files out of `public/`** (to a private folder served by an authenticated route, or to private Supabase Storage with signed links), then let the middleware's asset list be a second line of defense. That move is **Phase 2 work and needs your approval per group**; nothing is moved in Phase 1.

## Summary
| # | Group | Files | Size | What I propose |
|---|---|---|---|---|
| 1 | Approved branding and marketing | 78 | 9.3 MB | Stay public (named folders, approved file types) |
| 2 | Approved public tournament assets | 0 classified | - | None identified yet; spectator pages only use group 1 images (`/marketing/*`). Owner to name any |
| 3 | Player photographs / potentially personal | 21 | 12.8 MB | **Owner reviews each**; propose move out of `public/` |
| 4 | Import templates and downloads | 7 | 1.0 MB | Move behind a signed-in download route (testers) |
| 5 | Development and testing | 6 | <0.1 MB | Remove from public (leftovers + an image-prompt text file); **not deleted now** |
| 6 | Unfinished / Maroon Masters V1 assets | 21 | 8.3 MB | Owner decides; images the app loads by URL need a replacement before they are closed |
| 7 | Other, needs review | 24 | 90.7 MB | Email images stay public; the rest reviewed one by one |

Files added to the engine's public list **only** if they are in group 1, plus `/email/` images and `/images/` (used by the approved homepage). Groups 3 to 7 are **not** on the list; so once middleware gates files (Phase 2), they stop being public unless you approve them.

## Needs your decision before Phase 2 changes anything
1. **Group 3, player and team photos** (`/players`, `/teams`, `/champions`): referenced by the Maroon Masters history data in `lib/data/*`, the in-app ribbon sample, and sample feed posts. The phone app loads some of these by URL from our website with no login, so closing them would break images in the app until they move to private storage with signed links. Which photos (if any) may stay public? Are the people in them OK with public display?
2. **Group 6, `/schedule` (course photos, 6.4 MB):** used by `lib/content/builtInTrip.ts`, `lib/data/coursePhotos.json` and loaded by the phone app (`mobile/src/lib/api.ts` builds absolute URLs to `/schedule/...`). Course photos are probably fine to keep public; please confirm.
3. **Group 7, `/videos` (84 MB, mp4):** two videos; one is the Maroon Masters hype video used by the app's board (`lib/content/ribbonSample.ts`). Bandwidth cost plus a private-group video served publicly. Public, or private?
4. **Group 4, `/templates`:** import spreadsheets for past golf trips. Not secret, but they are product features not on the teaser site. Tester-only download OK?
5. **Group 5:** OK to remove the Next.js starter leftovers and `icons/maroon-m.prompt.txt` from public later?

## Storage buckets (Supabase, outside `public/`; served from Supabase's own address, never through our middleware)
| Bucket | Public? | Contents | Concern | Proposal |
|---|---|---|---|---|
| `profile-photos` | yes | members' profile pictures (JPEG/PNG/WebP up to 3 MB) | personal photos; world-readable if the file address is known (addresses are not guessable, but they are not private) | Owner decision: private bucket + signed links, so privacy settings (Public / Friends / Only me) actually apply |
| `feed-artwork` | yes | admin-created Play feed pictures | designed to be public | keep |
| `tournament-docs` | yes | tournament PDFs (up to 10 MB) | may include private documents; world-readable by address | Owner decision per document type |
| `shot-videos` | yes | archived shot videos | V1 archive | Owner decision with the V1 data (E2) |
All four are `public = true` in the SQL that created them. Changing a bucket to private is a database/Storage change: **not done**, SQL to be prepared for you in Phase 3 once you choose.

## Inventory (generated from the files and the code; "referenced by" counts files in app/, components/, lib/, scripts/ and mobile/ that mention the path)

### Category 1: Approved branding and marketing assets

78 files, 9.3 MB.

**/assets/** (8 files, 0.1 MB); referenced by: no static reference found
- `/assets/crest-maroon.svg` (1 KB) — no static reference found
- `/assets/crest-white.svg` (1 KB) — no static reference found
- `/assets/emblem.svg` (2 KB) — no static reference found
- `/assets/footer-maroon-jacket.webp` (101 KB) — no static reference found
- `/assets/monogram.svg` (0 KB) — no static reference found
- `/assets/wordmark-header.svg` (0 KB) — no static reference found
- `/assets/wordmark-light.svg` (0 KB) — no static reference found
- `/assets/wordmark.svg` (0 KB) — no static reference found

**/brand/** (5 files, 0.1 MB); referenced by: marketing×2, mobile×2, other×1 | no static reference found | other×1
- `/brand/balata.png` (61 KB) — marketing×2, mobile×2, other×1
- `/brand/maroon-app-icon.svg` (1 KB) — no static reference found
- `/brand/maroon-m-maroon.svg` (1 KB) — other×1
- `/brand/maroon-m-white.svg` (1 KB) — other×1
- `/brand/maroon-phone-intro.svg` (1 KB) — no static reference found

**/fonts/** (49 files, 6.2 MB); referenced by: other×1 | no static reference found | other×3
- `/fonts/barlow/Barlow-Bold.ttf` (106 KB) — other×1
- `/fonts/barlow/Barlow-BoldItalic.ttf` (109 KB) — other×1
- `/fonts/barlow/Barlow-Italic.ttf` (107 KB) — other×1
- `/fonts/barlow/Barlow-Light.ttf` (101 KB) — other×1
- `/fonts/barlow/Barlow-LightItalic.ttf` (106 KB) — other×1
- `/fonts/barlow/Barlow-Medium.ttf` (101 KB) — other×1
- … and 43 more in this folder (full list in the JSON/CSV).

**/icons/** (5 files, 0.9 MB); referenced by: other×1 | no static reference found | marketing×1, other×2 | marketing×1
- `/icons/explore.png` (6 KB) — other×1
- `/icons/maroon-m.png` (633 KB) — no static reference found
- `/icons/mm-192.png` (30 KB) — marketing×1, other×2
- `/icons/mm-512.png` (202 KB) — marketing×1
- `/icons/pickems.png` (5 KB) — other×1

**/marketing/** (10 files, 1.7 MB); referenced by: no static reference found | spectator×2, mobile×2, other×1 | marketing×2 | marketing×1, other×1
- `/marketing/badges/app-store-black.svg` (11 KB) — no static reference found
- `/marketing/badges/app-store-white.svg` (10 KB) — no static reference found
- `/marketing/balata-3d.png` (279 KB) — spectator×2, mobile×2, other×1
- `/marketing/balata-ivory.png` (94 KB) — marketing×2
- `/marketing/course-hero.jpg` (839 KB) — marketing×1, other×1
- `/marketing/devices/apple-watch-s11-46-forest.webp` (50 KB) — marketing×1
- `/marketing/devices/iphone-18-pro-black.webp` (17 KB) — marketing×2
- `/marketing/devices/macbook-pro-14-space-black.webp` (27 KB) — marketing×1
- `/marketing/fairway.svg` (2 KB) — no static reference found
- `/marketing/v2-golf-trip-home.png` (386 KB) — no static reference found

**/og-balata.png/** (1 files, 0.4 MB); referenced by: marketing×1
- `/og-balata.png` (383 KB) — marketing×1


### Category 2: Approved public tournament assets

_No files currently classified here by folder. See category 6 / 7 for the tournament-related folders awaiting your decision._

### Category 3: Player photographs and potentially personal information

21 files, 12.8 MB.

**/champions/** (3 files, 0.8 MB); referenced by: other×2
- `/champions/2024.jpg` (395 KB) — other×2
- `/champions/2025.jpg` (114 KB) — other×2
- `/champions/2026.jpg` (271 KB) — other×2

**/players/** (11 files, 7.6 MB); referenced by: other×3 | other×9
- `/players/cade-barone/avatar-headshot.png` (734 KB) — other×3
- `/players/cade-barone/avatar.png` (3.3 MB) — other×9
- `/players/cam-latto/avatar.png` (777 KB) — other×9
- `/players/collin-ross/avatar.png` (839 KB) — other×9
- `/players/dalton-spriggs/avatar-headshot.png` (482 KB) — other×3
- `/players/dalton-spriggs/avatar.png` (363 KB) — other×9
- `/players/drew-weisser/avatar.png` (180 KB) — other×9
- `/players/hugo-moebel/avatar.png` (206 KB) — other×9
- `/players/luke-sherrell/avatar.png` (164 KB) — other×9
- `/players/nate-wojciechowski/avatar.png` (187 KB) — other×9
- `/players/pete-peabody/avatar-headshot.png` (471 KB) — other×3

**/teams/** (7 files, 4.4 MB); referenced by: other×2 | other×1
- `/teams/maroon/collage/01-hero-team.jpg` (717 KB) — other×2
- `/teams/maroon/collage/02-swing-pose.jpg` (271 KB) — other×1
- `/teams/maroon/collage/03-pink-polos.jpg` (533 KB) — other×1
- `/teams/maroon/collage/04-swing-cloudy.jpg` (718 KB) — other×1
- `/teams/maroon/collage/05-walk-thumbsup.jpg` (742 KB) — other×1
- `/teams/maroon/collage/06-walk-walking.jpg` (786 KB) — other×1
- `/teams/maroon/collage/07-medallion.jpg` (722 KB) — other×2


### Category 4: Import templates and downloadable resources

7 files, 1.0 MB.

**/templates/** (7 files, 1.0 MB); referenced by: no static reference found | other×1
- `/templates/course-library.csv` (0 KB) — no static reference found
- `/templates/past-trip-individual.xlsx` (128 KB) — no static reference found
- `/templates/past-trip-team-and-individual.xlsx` (151 KB) — no static reference found
- `/templates/past-trip-team.xlsx` (54 KB) — other×1
- `/templates/trip-history-player-rounds.csv` (1 KB) — other×1
- `/templates/trip-history-template.xlsx` (699 KB) — other×1
- `/templates/trip-history-tournament-setup.csv` (1 KB) — other×1


### Category 5: Development and testing assets

6 files, 0.0 MB.

**/file.svg/** (1 files, 0.0 MB); referenced by: no static reference found
- `/file.svg` (0 KB) — no static reference found

**/globe.svg/** (1 files, 0.0 MB); referenced by: no static reference found
- `/globe.svg` (1 KB) — no static reference found

**/icons/** (1 files, 0.0 MB); referenced by: no static reference found
- `/icons/maroon-m.prompt.txt` (1 KB) — no static reference found

**/next.svg/** (1 files, 0.0 MB); referenced by: no static reference found
- `/next.svg` (1 KB) — no static reference found

**/vercel.svg/** (1 files, 0.0 MB); referenced by: no static reference found
- `/vercel.svg` (0 KB) — no static reference found

**/window.svg/** (1 files, 0.0 MB); referenced by: no static reference found
- `/window.svg` (0 KB) — no static reference found


### Category 6: Unfinished-feature / Maroon Masters V1 assets

21 files, 8.3 MB.

**/broadcast/** (1 files, 1.5 MB); referenced by: other×2
- `/broadcast/oak-motif.png` (1.5 MB) — other×2

**/portal/** (4 files, 0.3 MB); referenced by: no static reference found
- `/portal/navigation/career.webp` (54 KB) — no static reference found
- `/portal/navigation/profile.webp` (77 KB) — no static reference found
- `/portal/navigation/round-video.webp` (108 KB) — no static reference found
- `/portal/navigation/wagers.webp` (70 KB) — no static reference found

**/schedule/** (14 files, 6.4 MB); referenced by: other×1 | no static reference found | other×3
- `/schedule/courses/palmer/3d06513a89c89382e9e7.webp` (489 KB) — other×1
- `/schedule/courses/palmer/4dd49182bb0c2469a9d3.webp` (584 KB) — other×1
- `/schedule/courses/palmer/7258d0d718294c527291.webp` (214 KB) — other×1
- `/schedule/courses/palmer/971a4de749c961a4d9e2.webp` (457 KB) — other×1
- `/schedule/courses/palmer/9a9460e7f508e740a03d.webp` (371 KB) — other×1
- `/schedule/courses/palmer/bfbe255dabef24fbede5.webp` (547 KB) — other×1
- `/schedule/courses/palmerphotos/1.webp` (457 KB) — no static reference found
- `/schedule/courses/petedye/37c88500018493969bee.webp` (421 KB) — other×1
- `/schedule/courses/petedye/39e4de4568517e6bd388.webp` (440 KB) — other×1
- `/schedule/courses/petedye/46934ecab870846d4431.webp` (433 KB) — other×1
- `/schedule/courses/petedye/8f793ebcc0c95e01fdac.webp` (657 KB) — other×1
- `/schedule/courses/petedye/b5bd102e5283d4b98de6.webp` (650 KB) — other×1
- `/schedule/courses/petedye/ec3fecdb5b2b02fad364.webp` (519 KB) — other×1
- `/schedule/mission-hills.webp` (309 KB) — other×3

**/sponsors/** (2 files, 0.1 MB); referenced by: other×1
- `/sponsors/crown-homes-logo.png` (14 KB) — other×1
- `/sponsors/dcs-logo.png` (51 KB) — other×1


### Category 7: Other files requiring review

24 files, 90.7 MB.

**/email/** (14 files, 1.2 MB); referenced by: no static reference found | other×3 | other×1 | other×2
- `/email/balata-logo.png` (16 KB) — no static reference found
- `/email/button.html` (1 KB) — no static reference found
- `/email/explore-button.png` (20 KB) — no static reference found
- `/email/hd-1-header.png` (28 KB) — other×3
- `/email/hd-2-photo.jpg` (128 KB) — other×1
- `/email/hd-3-welcome.png` (50 KB) — other×1
- `/email/hd-4-letter.png` (320 KB) — no static reference found
- `/email/hd-4a-letter.png` (286 KB) — other×1
- `/email/hd-4b-letter.png` (259 KB) — other×1
- `/email/hd-5-button.png` (20 KB) — other×1
- `/email/hd-6-signoff.png` (64 KB) — other×2
- `/email/hd-7-footer.png` (30 KB) — other×1
- `/email/hero.jpg` (40 KB) — no static reference found
- `/email/signatures.png` (11 KB) — no static reference found

**/images/** (2 files, 1.0 MB); referenced by: no static reference found | marketing×1, other×1
- `/images/settings/league-settings-reference.png` (226 KB) — no static reference found
- `/images/tourneys/course-hero.jpg` (839 KB) — marketing×1, other×1

**/loading/** (2 files, 4.4 MB); referenced by: other×5 | other×2
- `/loading/desktop.png` (2.1 MB) — other×5
- `/loading/mobile.png` (2.3 MB) — other×2

**/trip-push-sw.js/** (1 files, 0.0 MB); referenced by: other×2
- `/trip-push-sw.js` (1 KB) — other×2

**/vendor/** (2 files, 0.5 MB); referenced by: no static reference found
- `/vendor/maplibre/LICENSE.txt` (6 KB) — no static reference found
- `/vendor/maplibre/maplibre-gl-worker-6.16.0.mjs` (507 KB) — no static reference found

**/videos/** (3 files, 83.5 MB); referenced by: other×2 | no static reference found
- `/videos/home-hero.mp4` (10.7 MB) — other×2
- `/videos/mm-edit-silver-springs-thumb.jpg` (67 KB) — no static reference found
- `/videos/mm-edit-silver-springs.mp4` (72.7 MB) — no static reference found



_Full per-file list (all 157 rows, with sizes and reference counts) is regenerable from `public/` with the same script; ask and I will add it as a CSV._
