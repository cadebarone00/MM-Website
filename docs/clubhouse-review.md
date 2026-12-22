# My Clubhouse feature review
**Side:** Website + Server

2026-12-21. Status: review_required. Implemented locally only; deployment and production authorization tests are not verified.

Scope: replace the authenticated website overview using existing owner history/insights, membership-authorized trips/leagues and existing friend identities. Add a generated fictional golf background, custom SVG icon, client-side graph filters and links to existing organizer tools. No scoring, payment, subscriptions, advertisements, sponsored ranking, new database, tracking SDK, public share or new user content submission.

Privacy/personal data/security: derive identity from the signed-in server session, never query-selected profile IDs; retain existing profile/membership loaders. Minimize payloads to display fields. Development sample must remain NODE_ENV-gated. Verify signed-out rejection and no cross-account data access before release. Owner: engineering; due before release; open.

UGC/media/IP: names and photos inherit existing visibility and moderation; background is generated fictional artwork, no copied reference screenshot or real course claim. Retain prompt/provenance in docs/clubhouse-handoff.md. Asset and design rights review remains review_required. Owner: product/legal; before release; open.

Retention/account deletion: no new persisted personal data or local storage. Existing records and caches retain upstream deletion rules; verify revocation/deletion propagation in authenticated integration. Owner: engineering; before release; open.

Provider/platform/minors/organizer responsibility: existing server data providers and account restrictions apply. No new invitations, external messaging or public participant exposure. Provider terms, audience, organizer responsibilities and policy adequacy remain review_required. Owner: product/legal; before release; open.

Business ownership, contractor ownership, open-source licenses, third-party golf data, audit expectations and professional legal review remain review_required under the project framework. No claim of legal compliance. Payments, subscriptions, taxes, advertising, sponsorship, affiliates and course reviews have no new implementation in this scope; reassess if scope expands.

2026-12-21 expansion: Existing website dashboard tabs and organizer workspace adopt the shared navigation and presentation. No new personal-data collection, storage, payments, subscriptions, ads or sponsorship. Existing user-provided content and course data continue through current sources. Privacy, authorization, retention, IP/media rights, provider/platform rules, organizer duties and professional legal review remain review_required; verify all dashboard destinations, controls and cross-account access before release.

2026-12-22 total-only stats correction (review_required): Website insights now uses the viewer's already-authorized saved round totals for counts and score-based statistics, including existing imported trips; it neither changes storage, membership, sharing or handicap eligibility nor adds tracking, providers, payments, subscriptions, advertising or sponsorship. Incomplete hole and par data are excluded from dependent statistics. Privacy, access, personal data accuracy, imported score correction/appeal, retention/deletion, user-generated content, media/IP, organizer responsibility, platform/provider and professional legal review remain review_required. Engineering must verify with real authorized accounts and imported total-only rounds before release; owner and due date unassigned.
