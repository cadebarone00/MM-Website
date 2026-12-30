# Team color picker scope review

**Side:** App

**2026-12-02; status: review_required.** Organizers can choose one of the existing twelve shared colors beside each team name in Trip Settings. The choice is staged and saved with the existing organizer settings Save action in the existing `teamColors` setup field. Selection Room displays the saved first two colors using the shared contrast-aware palette. Existing team names and colors may already be included in member views and public Live display settings; this change does not add a recipient or a new data destination. No database schema, authentication, vendor, payment, subscription, sponsorship or advertising flow is introduced.

The color values are organizer-supplied trip configuration, associated with existing trip records. Existing retention, deletion, access-control and public-sharing policies still apply and require review. The palette uses existing application code rather than newly sourced media; existing brand, code and intellectual-property provenance reviews remain open. Existing team names are user-generated content; moderation and organizer responsibilities remain subject to prior review. Verify organizer-only saves and member display in a hosted environment, and review applicable privacy, personal data, security, retention, IP, UGC, platform/provider rules and legal requirements before release. Professional legal review and unresolved applicability remain `review_required`; no release or deployment is asserted.


## 2026-12-30: team identity lock correction

**Side:** App + Server

Status: **review_required**. Names and colors now follow the existing Manual roster lock and started-competition/running-selection locks. The authenticated setup endpoint checks the saved state before accepting identity edits; an explicit unlock must be saved separately. Existing organizer/co-organizer authorization and revision-based saves remain. No schema, additional data collection, recipients, vendor, retention, media, payments, subscriptions, advertising or sponsorship changes. Existing UGC team names, personal-data associations, IP provenance, deletion/retention, platform/provider obligations and professional review remain unresolved under the original scope. No new assets or dependencies. Follow-up: owner/security reviewer to verify hosted authorization, stale writes and start-versus-save concurrency before release; legal/policy owners to resolve existing scope findings. No deployment, legal approval or phone verification asserted. Evidence: teamsSaved.test.ts, competitionLock.test.ts and matchSelectionBoxes.test.ts.
