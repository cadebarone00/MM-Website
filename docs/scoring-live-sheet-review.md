# Scoring live sheet feature review

**Side:** App

2026-12-08. Status: review_required. This change reuses existing live-round profiles, comments, reactions, scoring and submission APIs inside scoring. It does not introduce a new persistence store or change server authorization. The live lookup is checked against the round being scored; when unavailable the score summary remains usable. The existing engagement settings and access checks continue to apply.

Privacy, personal data and security: confirm that the active-round lookup and engagement access, including owner visibility and multi-round identity, behave correctly for each mode. Retention, deletion and user-generated content moderation/reporting require policy review for existing score and comment data. Intellectual property, course data, open-source dependencies and provider/platform rules require verification. Payments, subscriptions, advertising and sponsorship are not introduced, but their applicability remains review_required. Organizer responsibilities, minors, notices and professional legal review remain unresolved. No legal clearance or release approval is implied.

Follow-ups: verify on devices with multiple participants and privacy settings, offline and failed refresh, mismatched concurrent rounds, attestation, submitted rounds and each event type; confirm server authorization and retention/deletion handling. Owner, jurisdictions, release build and professional reviewers remain unassigned.
