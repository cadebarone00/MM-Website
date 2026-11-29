# Scoring reliability and attestation review

**Side:** App + Server

Status: review_required. Scope: account-scoped scorecards, detailed golf statistics, optional attester assignments, offline storage, event submission and Profile history. Existing event records must be preserved. No new vendor, payment, subscription, advertising or sponsorship is introduced by the planned work; applicability and existing integrations still need review.

Privacy and personal data: score, stats, identities, event membership and assignments are personal data. Restrict reads and writes to authorized participants and organizers; test assignments, access changes and account switching. Device queues must be account- and event-scoped and protected from cross-account replay. Review notice, data minimization, minors, consent and device retention with the policy owner.

Security and integrity: enforce authorizations, assignment, completeness, match, concurrency and publication transactionally on the server, not merely in the UI. Test retries, replays, outages, correction and deletion. Review audit logging and retention with the owner; do not store sensitive data in diagnostic logs.

Intellectual property, third-party golf data and platform/provider rules: reuse existing licensed course data and providers; verify rights, usage and app-store requirements for the changed flow. Organizer authority and participant visibility require review. User-generated scoring data and correction handling require policy review. Payments, subscriptions, sponsorship and advertising are not added in this scope but remain subject to applicability review.

Engineering action: complete the owner-approved scoring model and migration/backfill plan, access and integrity tests, real-device tests and nonproduction deployment verification. Policy and qualified counsel must review privacy, retention, access, organizer responsibility and applicable platform rules. All unresolved categories remain review_required; no deployment or legal clearance is implied.


League score-operation foundation: the local migration stores operation IDs, actor, player, hole, score, base and result version for idempotency. Retention, account deletion and historical audit needs remain review_required; confirm cascade behavior and retention policy before deployment. The new app endpoint requires a verified session and delegates membership/scorer checks to the database. Production concurrency and authorization testing remain outstanding.
