# Two-team captains review

**Side:** App + Server

**Status:** review_required. Implemented locally on 2026-12-03; server deployment and multi-account phone verification have not been established.

The organizer assigns accepted roster members as captains using the existing saved `draftCaptains` settings. A captain's identity and role are shown to trip members on the Home team list and used by the Match Selection service for authorization. Both teams need a current rostered captain to start, and only the corresponding captain may make that team's choices. Organizers retain existing setup, start, reset and confirmation powers and can select only when assigned captain. Existing match-selection storage and data retention do not change; reassignment and team changes may require selecting a new valid captain.

Privacy, personal data, access control, retention, provider/platform requirements and professional legal review remain review_required for the broader feature and release. Verify deployed API/database access controls and multi-account behavior before release. No new user-generated media, payments, subscriptions, advertising, sponsorship or outside intellectual property is introduced. Existing vendor and intellectual-property reviews remain applicable. This review does not certify compliance or authorize deployment.
