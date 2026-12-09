# Scoreboard sponsorship studio

**Side:** Website

Platform-admin website creative and daily lineup simulator. Sponsor libraries organize creatives by sponsor, starting with Balata and the Side Leaderboard Banners category. Existing browser-local creatives without a sponsor are assigned to Balata. The studio composes text, colors and a browser-selected image into the existing scoreboard side-panel proportions. Each date has independently ordered left and right rotations with per-item durations. It stores creative data and schedules in browser localStorage; it does not publish, export artwork, upload to a server, or control the Expo scoreboard. Future production scheduling, shared storage, authorization, time zones, image delivery, and app integration require a separate design and review.

## Feature compliance review — 2026-12-08

Scope and audience: platform-admin website accounts; markets, owner and release channels remain unassigned. Privacy and personal data: uploaded images and text can contain personal information and are stored in the browser; avoid sensitive content and establish a deletion and retention policy before wider use. Security: The server page requires the existing platform-admin check; browser data is accessible to scripts on the same origin and remains on the device after sign-out. Verify admin access in the deployed environment and establish shared-device handling. UGC and intellectual property/media rights: confirm ownership, license, likeness and sponsor-logo permissions before use; no rights are inferred. Advertising and sponsorship: contracts, placement, disclosure, claims, audience and editorial independence need review. Payments/subscriptions/tax: no payment or subscription processing is implemented; commercial arrangements need separate review. Platform/provider rules: no new provider is used; browser quota and storage clearing affect availability. Professional legal review and all unresolved categories remain **review_required**. No production or legal approval is implied.

Sponsor names, creative text and chosen images are stored in the same browser-local record. Shared access, sponsor permissions, retention, sponsorship disclosures, content rights, advertising rules and professional review remain **review_required** before wider use; the new grouping does not publish artwork or send data to another sponsor.

The first-party Balata and Golf text presets use code-drawn colors and rotated text; they add no external assets, provider or data flows. Existing sponsorship, IP, retention and legal findings remain review_required.

## Expo Play board - 2026-12-08

**Side:** App + Website

The app Play scoreboard and its simulator now display fixed first-party Balata and Golf text panels, using the studio preset colors and inward text direction. This is static code-drawn content: no third-party sponsor, uploaded media, new collection, tracking, server request, payments or subscriptions. The website browser-local editor and schedules do not change the app panels. Privacy, personal data, access, retention, UGC, asset rights, advertising and sponsorship rules, provider rules, payment/tax applicability and professional review remain review_required for any expansion or release; existing unknowns are not resolved by this change. Phone and deployment verification remain outstanding.
