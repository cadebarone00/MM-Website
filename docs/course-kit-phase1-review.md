**Side:** Website (development scene; HQ mounting belongs to Claude)

# Course Kit Phase 1 review — 2026-12-17

Authorized scope: `docs/superpowers/specs/2026-12-17-course-kit-brief.md`, Phase 1 only. Implement CourseScene and fixture demo, procedural desert vegetation and minimal mapped ground. No bunkering work, live GPS, terrain invention, card-fit stretch, HQ integration, deployment or commit.

File boundary: new rendering in components/courseKit; pure helpers in lib/courseKit; dev demo in app/dev/course-kit. Do not edit admin courses, platform courseMap contracts, Supabase files or Hole3dProof. Preserve Pebble study.

Compliance assessment (LEGAL_COMPLIANCE_SPEC.md / FEATURE_COMPLIANCE_CHECKLIST.md): review_required, not production release approval.

- IP/assets/media/open source/third-party golf content: all vegetation meshes and texture pixels are original procedural code, no reference images or assets copied. Three.js is existing MIT dependency. Existing CourseView snapshot is rendered without editing provenance. Show OSM attribution when the data includes OSM; source/license review for public distribution stays review_required.
- Privacy/personal data/security/accounts/retention/deletion/audit logging: demo reads local fixture, no API, credentials, location permissions, tracking or persistent edits. Input CourseView is read-only. Controls and metrics live in memory. Existing application layout behavior is inherited. Runtime errors and GPU cleanup need browser validation.
- UGC/organizer responsibility/course reviews: map data is supplied by the owner; no publishing, editing, upload or new review flow. Species defaults are illustrative, not a botanical survey. A missing treeType uses a seeded regional mix. Unknown values fall back without changing supplied geometry.
- Payments/subscriptions/taxes/ads/sponsorship/affiliate flows: none added in this scope.
- Business ownership/contractor ownership/minors/platform rules/professional legal review: existing obligations remain; native integration, public release ownership and asset/data provenance sign-off remain review_required. No compliance certification inferred.

Geometry accuracy: WGS84 converted to a local meter grid, flat elevation. All hole features unioned by id; Polygon holes and MultiPolygon components respected. scaleAlongLine is reserved at 1 and does not change geometry. Mapped single trees remain exactly at their points. Area population is deterministic with species spacing and exclusion of higher-priority playable surfaces. No automatic vegetation outside mapped tree/bush polygons.

Performance evidence and browser findings will be recorded in `docs/course-kit-phase1-results.md`. Native phone testing and live HQ mounting are outside Phase 1.
