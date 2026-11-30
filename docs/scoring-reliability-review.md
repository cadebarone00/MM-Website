# Scoring reliability and attestation review

**Side:** App + Server

Status: review_required. Scope: account-scoped scorecards, detailed golf statistics, optional attester assignments, offline storage, event submission and Profile history. Existing event records must be preserved. No new vendor, payment, subscription, advertising or sponsorship is introduced by the planned work; applicability and existing integrations still need review.

Privacy and personal data: score, stats, identities, event membership and assignments are personal data. Restrict reads and writes to authorized participants and organizers; test assignments, access changes and account switching. Device queues must be account- and event-scoped and protected from cross-account replay. Review notice, data minimization, minors, consent and device retention with the policy owner.

Security and integrity: enforce authorizations, assignment, completeness, match, concurrency and publication transactionally on the server, not merely in the UI. Test retries, replays, outages, correction and deletion. Review audit logging and retention with the owner; do not store sensitive data in diagnostic logs.

Intellectual property, third-party golf data and platform/provider rules: reuse existing licensed course data and providers; verify rights, usage and app-store requirements for the changed flow. Organizer authority and participant visibility require review. User-generated scoring data and correction handling require policy review. Payments, subscriptions, sponsorship and advertising are not added in this scope but remain subject to applicability review.

Engineering action: complete the owner-approved scoring model and migration/backfill plan, access and integrity tests, real-device tests and nonproduction deployment verification. Policy and qualified counsel must review privacy, retention, access, organizer responsibility and applicable platform rules. All unresolved categories remain review_required; no deployment or legal clearance is implied.


League score-operation foundation: the local migration stores operation IDs, actor, player, hole, score, base and result version for idempotency. Retention, account deletion and historical audit needs remain review_required; confirm cascade behavior and retention policy before deployment. The new app endpoint requires a verified session and delegates membership/scorer checks to the database. Production concurrency and authorization testing remain outstanding.


League stroke drafts now use account- and league-scoped device storage locally. Cross-account isolation, loss and recovery, local retention and deletion, server idempotency and conflict handling need real-device and database review before release. Game picks remain memory-only; no production deployment is verified.

Trip assignment foundation: the local organizer-only operation changes group member identity references and therefore processes personal data. It serializes assignment changes against scoring, checks trip and group scope, and refuses changes after play begins. The app control and hosted authorization, concurrency, retention and legal review remain outstanding; status review_required. No new vendor, payment, sponsorship or user-generated media is added by this operation.

Trip organizer assignment controls: the app sends player and attester IDs to the existing organizer-only assignment endpoint for the currently opened round. It does not add a vendor, payment, advertising or media collection; membership privacy, minors, retention, legal and real-phone review remain review_required.

Trip pre-round setup: the organizer can initialize a selected round from the accepted roster before its date. This creates group and assignment identity records earlier than the former day-of flow; authorized access, roster changes, personal data retention, minors and notice remain review_required. The initialization is explicit and preserves existing groups, but group editing and live concurrency verification remain outstanding.

Trip regrouping foundation: organizer-only database changes process group membership and assignment identifiers. The operation checks a reviewed snapshot, current accepted roster and round lock before replacing changed groups. Organizer review, device and hosted concurrency tests, retention, notice and legal review remain review_required. No new vendor, payment or user-generated media is introduced.

Trip regroup review: the organizer sees player names, scorer assignments and replaced groups before applying. The app endpoint rechecks identity, organizer role, current group snapshot and plan; the database enforces roster and start locks. Hosted concurrency, device verification, data retention, minors, notice and legal review remain review_required.

Trip attestation setting foundation: the local setting records whether verification is required per event round. Organizer authorization and start locks are tested locally; the setting is not yet connected to scoring or corrections and must not be treated as an available feature. Device behavior, hosted concurrency, retention, minors and legal review remain review_required.

Optional Trip attestation submission foundation: server checks mode-specific authorization, completeness, versions and atomic Profile publication; local database tests cover disabled/enabled cards and a correction. App integration, organizer correction handling without an attester, device recovery, hosted concurrency, retention and professional review remain review_required.

Trip optional attestation app integration: the organizer chooses the mode before start and the app submits only the current golfer's version when off. Existing participant identity and golf statistics remain personal data; solo groups, organizer correction handling without an attester, offline changes, hosted authorization and concurrency, retention, minors, notice and professional legal review remain review_required.

Tournament score-lock foundation: the local migration serializes score and card changes and freezes tee-sheet changes when scoring begins. Attestation assignment and match must still be validated in the submit transaction; production concurrency, retention, minors, organizer permissions and legal review remain review_required.

Tournament atomic submission: the API computes the assigned attester from the tournament snapshot, and the local database operation locks the tournament and its rounds, verifies the snapshot, and checks saved scores before submitting. Tests use PGlite and do not prove real PostgreSQL concurrency, hosted permissions, privacy, retention, minors, or legal review; status review_required.

Tournament checked attestation writes: the API derives the assigned player from a tournament snapshot and the local database operation locks the tournament and rounds, rejects changed data and writes the entry. Pre-round assignment controls, frozen player field, real PostgreSQL concurrency, hosted permissions, privacy, retention and legal review remain review_required.

Tournament field and cut locks: the local migration records the first saved entry, restricts later roster and handicap changes, preserves tee-group locks after entries are cleared, and freezes cut inputs once affected rounds begin. Account deletion cascades remain allowed, so deletion can still change assignments; privacy, deletion effects, organizer correction procedures, real PostgreSQL concurrency and hosted permissions require review. Pre-round assignment controls are not implemented. Status: review_required; migration not deployed.

Cut finality now uses the persistent later-round start marker, and new later rounds cannot start with a cut until every player submits their cut-round card. The marker is backfilled only where existing entries remain; previously cleared legacy rounds cannot be inferred. Account deletion can still alter assignments; reassignment controls and real PostgreSQL concurrency, hosted permissions, privacy, retention and legal review remain review_required.

Tournament missing-attester safeguard: local app, server and checked submission reject a card with no assigned attester. Already-started single-player groups cannot currently be reassigned and may be blocked; optional attestation, organizer correction, hosted rollout and privacy and legal review remain review_required.

Tournament attestation setting foundation: the local migration stores an organizer-controlled per-round choice and locks it when scoring starts. It is not integrated with checked snapshots, writes, submission or the app and cannot yet be used as optional attestation. Organizer permissions, data retention and deletion, minors, hosted concurrency and legal review remain review_required.
