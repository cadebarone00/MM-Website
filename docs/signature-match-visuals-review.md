# Signature match visuals — 2026-12-16

**Side:** App

Scope revision 1. Read-only match replay in the existing Expo trip match sheet: lead ribbon, hole-result strip, selected-hole summary and synchronized scorecard. Existing match scoring remains the source. Singles and Fourball only; incomplete partner holes stop replay. Published results that disagree with the derived card suppress replay. No new prediction charts, market views, shot-level claims, collection, persistence, exports, services or permissions.

## Creative brief and acceptance checklist

- One hero: the stepped match lead ribbon, with a labeled all-square baseline.
- Existing trip theme, Spectral headings, gold selection, team names and paints supplied as data.
- Results use A / B / = labels as well as color, with a named legend and accessible descriptions.
- Slider and previous/next controls select completed holes; scorecard highlights and scrolls to the selected hole. Before play is position 0. Latest returns to current progress.
- Missing holes remain empty. Stop at the first incomplete side/partner hole or mathematical finish. Do not reconstruct unsupported formats or historical results without scores.
- No autoplay or new motion; no change to live scoring or existing odds calculations.
- Verify gaps, early finishes, ties, nine holes, partial Fourball, mismatched published results and selection clamping with tests. Device interaction and screen-reader verification remain pending until performed.

## Roadmap

Team points race follows an authoritative round-by-round award ledger covering Nassau, counting-score rounds and corrections; a final total alone cannot establish its path. Career trajectory, fingerprints and categorical miss maps follow as platform features. Predict visuals wait for recorded live-stat inputs and explicit model authority by format. Model-versus-market remains Maroon-only and last.

## Validation evidence

- Shared replay and existing match-card tests: 11 passed (2026-12-16), including gaps, incomplete Fourball, early finishes, ties, corrections and unsupported/conflicting results.
- Focused TypeScript/React-hooks lint passed. The latest full mobile typecheck passed after unrelated settings edits in the shared checkout were resolved.
- Browser harness of the real replay component with native primitive adapters: slider, previous/next, hole selection, Latest and 393px overflow checks passed. This is not native-device validation; the harness substitutes DOM primitives and fonts.
- Workflow HTML regenerated; change panel, navigation and search exercised in Chromium. Compliance metadata and app-first checks passed (app-first reported unrelated website warnings).
- Full mobile suite encountered the existing Windows path-separator failure in `appRoutes.test.ts`; it compares backslash paths with slash route names. No routes were added by this feature. Native gestures, fonts, screen-reader interaction and release review remain pending.

## Compliance review

Status: `review_required`; internal implementation review, not professional clearance. Accountable release owner, entity, jurisdictions, audience ages, policy/security reviewers and next review date are unassigned. Review before release; reopen on scope changes.

Data map: already-authorized trip participant names, team labels/colors and hole scores enter the existing sheet. Derived selection and lead presentation live in component memory; no new storage, transmission, analytics or sharing. Existing source retention/deletion and access rules continue to apply; source removal is reflected on refresh.

All registry categories remain `review_required`. Privacy, personal-data, user-accounts, security, retention, account-deletion, ugc and organizer-responsibility require verification of inherited access, participant authority, correction/removal and notices. Intellectual-property, contractor-ownership, open-source, media-rights and third-party-golf-content require existing design/font/dependency/data rights evidence; this scope adds original UI and uses installed SVG/slider dependencies, with no media or maps. Payments, subscriptions, taxes, advertising, sponsorship, affiliate-links and course-reviews introduce no new flows in this scope; a release reviewer must confirm exclusions. Business-ownership, minors, platform-rules, audit-logging and legal-review remain unresolved operating/release questions.

Actions: engineering owner TBD — verify tests, device interaction, accessible controls and inherited visibility before release. Policy owner TBD — verify existing notices, data provenance, retention/deletion and audience coverage before release. Qualified counsel/release owner TBD — assess native distribution, rights and unresolved professional triggers before release. No professional opinion or deployment approval is claimed.
