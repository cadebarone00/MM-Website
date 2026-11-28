# Trip Golf personal profile review

**Side:** App

**Scope, 2026-11-27:** The signed-in member opens a trip-specific profile from the Golf overview. It uses the existing authenticated profile endpoint, filters its saved rounds to the current trip, and displays available scorecards and derived personal averages; it adds no new server data, permissions, sharing, or persistence. Trip standings use the shared golf-day calculation. Only rounds visible in the account profile are included; pending or removed trip cards and live scoring snapshots are not included. The view is not a full implementation of the reference screenshot. Device and release checks are outstanding.

**Status: review_required.** Owner, intended audience, jurisdictions, policy and professional review remain unresolved.

- Privacy and security: the existing account-scoped endpoint returns the signed-in player's personal rounds. Verify trip filtering, account switches, visibility, shared-device exposure and retention; no additional personal data is collected.
- Data accuracy and retention: statistics reflect available profile rounds, not all trip cards; nine-hole and incomplete data may affect averages. Confirm consistency with intended definitions and deletion/correction behavior.
- Intellectual property, UGC, media and golf content: design references guide layout; no image is copied. Existing course names, profile photos and fonts remain subject to existing rights, correction and moderation review.
- Payments, subscriptions, advertising and sponsorship: no new flows or promotion; broader applicability remains review_required.
- Platform/provider rules, minors and legal review: evaluate accessibility, audience, privacy notices and applicable provider rules; professional assessment remains review_required.
