# Trip competition information and highlights review

**Side:** App

**Scope, 2026-11-27:** Move the existing trip Home competition summary to a dedicated member view and expose the existing trip momentum feed in a dedicated Highlights view. The current momentum endpoint authorizes trip membership and returns up to 50 non-withdrawn events; it is not a history of all notifications delivered. The app continues using its existing polling and adds no storage, sharing, provider, push delivery or database access. Back and swipe close each trip area, not the trip. Phone verification and deployment are outstanding.

**Status: review_required.** Owner, release, audience, jurisdictions, and professional review remain unresolved.

- Privacy, personal data and accounts: golf highlight details may name trip members. Verify membership authorization, visibility on shared devices, data minimization and the effect of revoked access.
- Security and retention: reuse existing authenticated event endpoint, withdrawn-event filtering and polling; verify error, correction, removal, deletion and retention behavior. No new data store is added.
- Intellectual property, media, golf content and user-generated content: display existing trip labels and event text without new assets or contributions; review existing content rights, correction and removal paths.
- Payments, subscriptions, advertising and sponsorship: no new commercial flows or placements; broader applicability remains review_required.
- Platform/provider rules and minors: review audience, app-store disclosures and accessibility; the gesture has a visible Back alternative.
- Professional legal review: assess notices and applicable privacy obligations before release. Unresolved categories remain review_required.
