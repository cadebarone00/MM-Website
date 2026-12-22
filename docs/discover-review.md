# Discover research workspace feature review
**Side:** Website + Server

2026-12-22 — review_required. Local implementation only; no deployment or production authorization verification.

Scope: existing website session opens an individual research workspace; searches reuse the course library and GolfCourseAPI. Browser storage holds a profile-specific shortlist, day assignments and optional notes, without a server-side draft, account-wide sync, collaboration, booking, payment, subscription, advertising or sponsorship. Search queries are sent to existing APIs/providers when the user submits them. Course details and attribution are displayed from existing providers. An optional user-opened map uses MapLibre and OpenStreetMap tiles; the tile provider receives the browser IP and tile requests. Only existing library coordinates are plotted.

Privacy/personal data/security: drafts and notes may contain personal information and remain readable on the same browser/device by its user; account-specific storage keys are not an access-control boundary. Confirm shared-device behavior, access, sanitization, data minimization and provider terms before release. Deleting the account does not automatically delete browser drafts; retention, deletion, export and user expectations remain review_required. Owner: product/security; before release; open.

IP, third-party course data, photos and UGC: course names and scorecards come from existing licensed/provider data; preserve attribution and verify provider rights, cache and display restrictions. User notes are local only and not shared; moderation, complaints and takedown obligations remain review_required if scope expands. No new photos or course reviews. Owner: product/legal; before release; open.

Payments, subscriptions, advertising, sponsorship and affiliate links: none introduced; reassess before enabling any of them. Course ratings/recommendations, availability and prices are not inferred. Platform/provider rules, minors, organizer responsibility, retention, security and professional legal review remain review_required; no legal compliance or release approval is implied.
