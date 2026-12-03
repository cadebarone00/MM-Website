# Trip golf schedule review

**Side:** App

**Scope, 2026-11-27:** A signed-in trip member opens a read-only schedule showing existing saved round dates, courses, tee times, assigned player names and competition formats. It uses the trip page's existing member-authorized setup snapshot and accepted-member list; no new server call, sharing, write, analytics, vendor or database retention is added. Match-draft results are shown only after confirmation. Unassigned or unavailable information is labeled. Current live scoring groups and assignments stored outside the setup snapshot are not represented.

**Status: review_required.** Release, accountable owner, audience, jurisdictions, professional review and phone verification remain unresolved.

- Privacy, personal data and security: tee times and names are visible to trip members through the pre-existing authorized snapshot. Verify authorization, roster index stability and shared-device exposure. Confirm names and timings are appropriate for all member roles.
- Retention and deletion: no new stored records; existing trip setup, membership, access revocation, corrections and deletion policies require review.
- Intellectual property, user-generated content, media and golf data: course and player names come from existing trip records; review existing source rights and correction/removal process. Existing fonts and branding apply.
- Payments, subscriptions, advertising and sponsorship: no new commercial flows or placements; applicability for the broader product remains review_required.
- Platform/provider rules, minors and legal review: assess app-store disclosures, audience, accessibility and applicable privacy obligations with qualified review before release. All unresolved categories remain review_required.

**2026-12-02 organizer editor review ? review_required:** Existing organizer-authorized setup writes now include round creation, format and tee-time edits in Trip Settings. Member schedule access and storage destinations are unchanged. Verify organizer authorization, lock enforcement, concurrent saves, shared-device exposure and retention/deletion of existing records. Course names and organizer-entered data continue to require rights and correction review; no new payments, subscriptions, advertising or sponsorship are introduced. App-store/provider obligations and professional legal review remain unresolved. Not deployed or phone-verified.
