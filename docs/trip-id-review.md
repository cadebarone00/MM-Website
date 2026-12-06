# Trip ID feature review

**Side:** App + Server

2026-12-05. Status: **review_required**; owner and legal reviewers unassigned.

Existing and new Golf Trips receive a unique stable eight-character identifier stored with the trip. Members and organizers can read and copy it in General Settings through the existing authorized trip loader. It is an identifier only; it does not join a trip, grant access, or replace existing invitation and watch codes. The database migration must be installed before codes exist. The real Maroon Masters 2027 record and its assigned code have not been verified.

Privacy and personal data: a persistent trip identifier can be linked to trip participants and should be treated as potentially identifying; assess visibility, logs, future lookup features and notice requirements before broader use. Security: the code is short and guessable; every future lookup must independently authenticate and authorize and must not treat knowledge of the code as access. Retention and deletion: it follows the trip row and existing database backups; policy and backup deletion periods require review. The existing member authorization boundary is reused; test live RLS and service access before release.

Intellectual property and user-generated content: no new third-party assets or user text. Payments, subscriptions, advertising and sponsorship: no new flows in this scope; applicability must be reassessed if code uses expand. Platform/provider rules and professional legal review: distribution, jurisdictions, policy obligations, and counsel review remain unresolved. No new provider is introduced. All unresolved applicable findings remain review_required; no release or legal compliance is asserted.
