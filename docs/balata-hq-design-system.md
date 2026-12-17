# Balata HQ design system and local verification

**Side:** Website + Server

Balata HQ is the internal desktop business workspace at `/admin/hq`. The shell uses the existing ivory Balata wordmark, Barlow for interface text, Spectral for headings, deep green navigation, ivory backgrounds and restrained gold accents. Compact spacing, thin borders and modest corner radii keep tables and metrics readable as the workspace grows. The CSS tokens and responsive rules are scoped to `components/admin/hq/hq.module.css`.

## Reusable parts

- `HqShell` provides grouped navigation, a collapsible desktop sidebar, mobile navigation, breadcrumbs, skip link and keyboard-accessible module search. Search currently indexes navigation labels and descriptions, not business records.
- `HqUi` supplies page headers, panels, metric displays, status badges, empty states and loading skeletons. `HqChart` renders the illustrative trend chart with an accessible textual value list.
- `HqObjectives` uses those existing components for saved objective lists, details and forms through the protected HQ API. The interface shows unavailable data and stale-revision conflicts explicitly. See `docs/balata-hq-phase2-review.md` for data and verification boundaries.
- `HqOverviewDashboard` presents existing aggregate counts, source availability, the attempted refresh time and unavailable business metrics. Its demonstration mode uses fictional values and is visibly labeled.
- `HqModulePreview` provides planned module layouts, filters, lists, pipeline boards, details and forms. Example changes exist only in component memory and disappear on navigation. They do not create business records.
- `lib/hq/navigation.ts` defines the twelve destinations; `lib/hq/demo.ts` holds fictional example records. Neither enables advertising or tracking.

Use text as well as color for statuses, preserve keyboard focus and visible focus indicators, and keep dialogs operable with Escape. Layouts collapse from the desktop sidebar to a mobile drawer, then stack metrics and panels on narrow screens. Date and filter controls must describe the data they affect. Actual, demonstration, manually entered, projected and unavailable values must remain distinguishable when future sources are implemented.

## Data and authorization

The overview reads aggregate retained profile, trip and saved player-round counts through the existing server-side platform-admin checks. These are source-record counts, not active users or retention. A checked timestamp describes an attempted refresh, not proof that every source succeeded. Revenue, retention and advertising performance remain unavailable unless verified sources and appropriate permissions are established. HQ layout, individual pages and the overview API independently enforce the existing admin boundary.

The future modules, including finance, partnerships and advertising, show fictional examples. Confidential data, persistent records, reporting, sensitive controls and advertising delivery require their own design, authorization and compliance review before implementation. Privacy, minors, finance and retention questions remain open in `docs/balata-hq-phase1-review.md`.

## Local visual verification

Run `node scripts/test-hq-design.cjs` with the local application server available on port 3001 to produce screenshots and a results file under `out/hq-design/`. The harness renders the real HQ components with synthetic props in an isolated loopback page; it does not authenticate or exercise protected page rendering. It checks desktop, laptop, tablet and mobile layouts, navigation, keyboard search, filters and temporary forms, and separately checks signed-out responses from the real routes. An authenticated local browser session is still required to inspect the protected route and real authorized data end to end.

Recommended next phase: define objectives, milestones and tasks with accountable owners, data retention, permission boundaries and audit requirements; then implement persistence and verified KPI definitions after their reviews. Finance and commercial records need separate access decisions.
