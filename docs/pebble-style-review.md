# Pebble style study review — 2026-12-17

Scope: isolated development route `/dev/hole-style`; owner requests a visual style prototype. Review follows LEGAL_COMPLIANCE_SPEC.md and FEATURE_COMPLIANCE_CHECKLIST.md. Status: review_required; not release approval.

- Assets/IP/open source/third-party golf content: reuse existing OSM-derived `lib/dev/pebble18Proof.json` with on-screen attribution and ODbL source link. Trees, terrain materials and water are procedural original code; Three.js is MIT. Dataset provenance, source distribution and public release obligations remain review_required. No PGA assets, logos or satellite imagery copied.
- Privacy/personal data/accounts/retention/deletion: no new account access or location permission; clicked shot positions and controls exist only in memory and disappear on reload. Existing root-layout behavior is inherited; no new telemetry or provider requests.
- Security/platform: no API, uploads, database writes, keys or remote model downloads. Browser WebGL only; Expo integration, GPU limits and device validation remain separate follow-ups. Handle initialization/context errors and dispose GPU resources.
- UGC/media: temporary local point placement only; no sharing or publication added. Accuracy: course polygons reused, terrain/coast/trees and shot arcs are illustrative; no surveyed accuracy or measured launch data claimed.
- Payments/subscriptions/taxes/advertising/sponsorship/affiliate links: no new flows in this scope.
- Business ownership/contractor ownership/minors/course reviews/organizer responsibility/audit logging/professional legal review: no new workflows; existing obligations and release applicability remain review_required, owner/reviewer assignment outstanding.

Before distribution: owner to resolve geometry license/source provenance and release scope; engineering to validate native renderer choice, real-device memory and performance, and production asset rights. No deployed behavior verified.
