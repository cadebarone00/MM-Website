# Play setup lobby compliance review

**Side:** App + Server

2026-12-12; status: **review_required**. Scope: a new persistent pre-round lobby and participant invitations as described in `docs/play-lobby-spec.md`. This is a preliminary review, not a release authorization.

Privacy and personal data: account identifiers, display names, membership and invitation statuses, and draft round settings are shared among authorized participants. Establish data minimization, notices, audience, recipient access and data-flow evidence. Retention, cancellation, account deletion, backups and abandoned-lobby expiry need an assigned owner and verified policy. Security needs server-side authorization, invitation eligibility and abuse controls, concurrency and idempotency tests, and proof that unjoined people cannot read private setup or score. User-generated names and game settings follow existing moderation and access rules and require review in the new context.

Intellectual property and media: existing avatars and app assets require the existing rights review; no new outside asset is specified. Payments and subscriptions: no new payment flow is intended; existing game-value behavior must remain within its approved scope. Advertising and sponsorship: no new flow is intended. Platform/provider rules, minors, notification permissions, and professional legal review remain review_required pending the release scope and qualified review. Owners, reviewer, deployment evidence and follow-up dates are unassigned.
