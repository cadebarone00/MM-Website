# Golf Trip co-organizer review

**Side:** App + Server

**Status:** review_required. Implemented locally; SQL, deployment and multi-account phone verification are unverified.

An organizer grants or removes an accepted member's co-organizer role in Trip Settings. The role permits assigning plans the member creates to other accepted trip members; it does not grant organizer access to settings, emails, scoring, captain assignment, or role administration. Shared plan notifications and the existing invitation and assignment storage are reused. Access depends on the server's membership and role checks; role storage is service-role only and is deleted when the member or trip is deleted. Revocation is checked on each assignment request; an already submitted request may race with revocation. Existing assignments remain after role removal.

Privacy, personal data, access control, retention, user-generated content, account deletion, organizer responsibility, provider/platform rules and professional legal review remain review_required. Verify concurrent authorization changes and shared-plan write consistency against real PostgreSQL, role removal and trip departure, notification delivery and multi-account phone behavior before release. Payments, subscriptions, advertising, sponsorship, and new third-party intellectual property are not introduced by this role; their applicability to the broader product remains review_required. This review does not authorize release.
