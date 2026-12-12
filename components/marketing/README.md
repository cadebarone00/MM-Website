# Marketing frontend boundary

Entries: `app/website/page.tsx` serves the marketing website at `/website`; `app/dev-website/page.tsx` retains the development canvas and isolated mock dashboard. The app homepage `/` remains V2. Deployment is unverified.

Keep website presentation in this directory, CSS in local CSS Modules, and media in `public/marketing`. Imports within the website should be relative. Do not import from mobile/platform UI, legacy home components, Supabase, account hooks, season providers or scoring/rules modules. The entry may import this directory; the directory must not import application routes.

Run `node scripts/check-marketing-boundary.cjs` after changes. It checks static imports/re-exports, literal dynamic imports, local CSS imports and public media references. It is a source boundary guard, not a complete runtime/data-flow audit; inherited root infrastructure still exists.

The full-width photo and dark overlay composition adapts `components/home/VideoHero.tsx`; the local text wordmark follows `components/Wordmark.tsx`; maroon header/footer treatment follows `components/Header.tsx` and `components/Footer.tsx`; section rules follow `components/home/SectionHead.tsx`. Their import consumers were checked before reuse. These are presentation adaptations, not runtime imports or copies of their data/auth logic. The original presentation was inspected before adaptation; retired V1 UI sources were subsequently removed on 2026-10-28 after checking consumers.

Asset provenance: `public/marketing/course-hero.jpg` is a byte-for-byte presentation copy of the existing `public/images/tourneys/course-hero.jpg` (also used by the tournament-join UI). The copy keeps marketing independent of a legacy asset path; it does not establish publication rights. Confirm photographer/venue rights before public release. The original code-authored `fairway.svg` is retained as an unused design alternative. No video, player photos, sponsor marks or tournament records are copied.

See `docs/website-mobile-separation.md` for ownership, remaining inherited dependencies and the future extraction plan, and `docs/marketing-website-review.md` for unresolved release review.

Hero product illustration: `TripHomePreview.tsx` is a static website-only concept based on the Expo trip home layout, shown in the proposed green and gold brand palette. It is not a capture of the current app and has no app runtime bridge. The older `public/marketing/v2-golf-trip-home.png` remains in the repository; its provenance and unresolved rights/claims review are recorded in `docs/marketing-website-review.md`. Hero wording is centralized in `heroCopy` in `WebsiteHero.tsx`.

Multi-device showcase: `WebsiteEcosystem.tsx` follows Features and uses scoped `WebsiteEcosystem.module.css`. It reuses the trip home illustration; phone, laptop and watch are HTML/CSS presentation concepts. Wording is centralized in `showcaseCopy`. No new image assets or dependencies.

Historical website merger phase 1: Sign In links to existing `/login/email`. Player Dashboard in the marketing footer opens `/dev-website?view=dashboard` in either website simulator group. `WebsitePlayerDashboard.tsx` uses only `playerDashboardFixture.ts` and scoped CSS; no real account, persistence or calculation is connected. Do not add preview data fallbacks to real account reads. Auth/data integration proposal: `docs/website-player-dashboard-integration.md`.

Phase 2: the development server entry injects `WebsiteAccountActions` from outside marketing after `loadWebsitePlayer()` validates the existing session. The boundary guard permits these two exact imports only at that server entry, plus presentation-only `next/link`. `WebsiteAccountDashboard` receives basic display name/username and a rendered account slot; it never imports auth, live queries or the fixture. `/dashboard` is a real guarded route. Mock design data remains isolated at `/dev-website?view=dashboard`. Current flow/review: `docs/website-player-portal-auth.md`.

2026-10-28 retirement: production-capable marketing entry is now /website; / remains the V2 app home. The footer adapts V1 navigation into working marketing/account/Tap In destinations without legacy sponsor assets or placeholder links. Tap In composition/auth lives outside this directory. V1 UI sources may now be deleted; the provenance descriptions above are historical.

Standalone website/dashboard/Tap In/TV routes now bypass client SeasonCatalogProvider polling. App routes retain the same provider and initial catalog; root server catalog/font inheritance remains.
