/**
 * Internal review metadata only. No runtime, persistence or deployment integration.
 * `compliant` means evidence-backed internal review, never legal certification.
 * See LEGAL_COMPLIANCE_SPEC.md and FEATURE_COMPLIANCE_CHECKLIST.md.
 */
export const COMPLIANCE_CATEGORIES = [
  "business-ownership", "intellectual-property", "contractor-ownership", "open-source",
  "privacy", "personal-data", "user-accounts", "retention", "account-deletion",
  "ugc", "media-rights", "third-party-golf-content", "security", "payments",
  "subscriptions", "taxes", "advertising", "sponsorship", "affiliate-links",
  "course-reviews", "organizer-responsibility", "minors", "platform-rules",
  "audit-logging", "legal-review",
] as const;

export type ComplianceCategory = (typeof COMPLIANCE_CATEGORIES)[number];
export const COMPLIANCE_STATUSES = [
  "not_applicable", "compliant", "implementation_required", "review_required", "blocked",
] as const;
export type ComplianceStatus = (typeof COMPLIANCE_STATUSES)[number];
export type ReviewTrack = "engineering" | "policy_document" | "attorney_cpa";

export interface ComplianceAction {
  id: string;
  track: ReviewTrack;
  requirement: string;
  owner: string | null;
  dueDate: string | null; // YYYY-MM-DD; null means unassigned, not waived.
  status: "open" | "blocked" | "done";
  evidence: string[]; // Non-sensitive references only; never privileged advice or personal data.
}

export interface CategoryAssessment {
  applicability: "undetermined" | "applicable" | "not_applicable";
  status: ComplianceStatus;
  rationale: string;
  owner: string | null;
  reviewer: string | null;
  reviewedOn: string | null;
  nextReviewOn: string | null;
  evidence: string[];
  actions: ComplianceAction[];
}

export interface FeatureComplianceRecord {
  id: string;
  name: string;
  scope: string;
  scopeRevision: number;
  owner: string | null;
  jurisdictions: string[]; // Empty = unknown; does not mean worldwide clearance.
  audience: string | null;
  distributionChannels: string[];
  reviewedCommit: string | null;
  checklistReference: string | null;
  releaseReview: {
    decision: "pending" | "recorded";
    reviewer: string | null;
    reviewedOn: string | null;
    scopeRevision: number | null;
    evidence: string[];
  };
  /** Triage hints, not findings or exclusions. Every category still requires assessment. */
  attentionCategories: ComplianceCategory[];
  assessments: Record<ComplianceCategory, CategoryAssessment>;
}

interface FeatureSeed {
  scopeRevision?: number;
  id: string;
  name: string;
  scope: string;
  attentionCategories: ComplianceCategory[];
}

const seeds: FeatureSeed[] = [
  { id: "clubhouse-discover", name: "My Clubhouse Discover", scopeRevision: 1, scope: "Signed-in individual research workspace searches existing course sources and stores shortlist and itinerary notes in profile-keyed browser storage. No collaboration, booking, new server persistence or payments. Location search covers the existing course library; the optional map loads OpenStreetMap tiles and exposes browser IP to the tile provider. Privacy, storage/deletion, course data rights, provider rules and legal review remain review_required; see docs/discover-review.md. Local implementation; deployment and production verification pending.", attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "account-deletion", "ugc", "media-rights", "intellectual-property", "third-party-golf-content", "organizer-responsibility", "payments", "subscriptions", "advertising", "sponsorship", "minors", "platform-rules", "legal-review"] },
  { id: "my-clubhouse", name: "My Clubhouse website", scopeRevision: 2, scope: "Authenticated website overview and existing dashboard tabs use a shared clubhouse navigation and presentation, with existing owner history, events, friends and trip organizer controls. Includes existing total-only saved rounds in applicable score-based stats without changing handicap eligibility or inventing hole data. No new payment, advertising, tracking or persistence. Privacy, access, score accuracy, retention, asset rights, provider rules and professional review remain review_required; see docs/clubhouse-review.md. Implemented locally; deployment and cross-account verification are outstanding.", attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "account-deletion", "ugc", "media-rights", "intellectual-property", "third-party-golf-content", "organizer-responsibility", "payments", "subscriptions", "advertising", "sponsorship", "minors", "platform-rules", "legal-review"] },
  { id: "hq-objectives", name: "Balata HQ objectives", scopeRevision: 1, scope: "Platform-admin objective records use protected APIs with owners, metrics, audit history and archive. No new tracking, advertising or confidential finance integration. Privacy, access, retention, account deletion and professional review remain review_required; see docs/balata-hq-phase2-review.md. Local implementation; hosted migration and authenticated full-stack verification outstanding.", attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "account-deletion", "audit-logging", "ugc", "advertising", "payments", "platform-rules", "legal-review"] },
  { id: "signature-match-replay", name: "Signature match replay", scopeRevision: 1, scope: "Read-only Expo Singles/Fourball lead ribbon, hole-result strip and synchronized scorecard using already-authorized match data. No new collection, persistence, sharing, markets or scoring changes. Review: docs/signature-match-visuals-review.md. Device verification and release review pending; unresolved categories remain review_required.", attentionCategories: ["privacy", "personal-data", "security", "retention", "ugc", "intellectual-property", "open-source", "platform-rules", "legal-review"] },
  { id: "scheduled-play-rounds", name: "Scheduled Play rounds", scopeRevision: 1, scope: "Multiple host-created upcoming lobbies with tee time, time zone, participant status, Play scoreboard and preference-controlled 30- and 5-minute reminders for hosts, joined players and unanswered invitees. Local implementation; migration, deployment, delivery and device verification pending. Privacy, security, retention, provider rules and professional review remain review_required. Review: docs/scheduled-play-round-review.md.", attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "account-deletion", "ugc", "media-rights", "intellectual-property", "payments", "subscriptions", "advertising", "sponsorship", "minors", "platform-rules", "legal-review"] },
  { id: "play-feed-builder", name: "Play feed builder", scopeRevision: 1, scope: "Admin-only drafts, scheduling, manual proofs and public artwork uploads for signed-in app feed posts. Draft image URLs are public, and orphan cleanup is not automated. Sponsor disclosures, rights, privacy, retention, provider rules and professional review remain review_required. Setup and deployment unverified. Review: docs/feed-builder-review.md.", attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "account-deletion", "ugc", "media-rights", "intellectual-property", "payments", "subscriptions", "advertising", "sponsorship", "affiliate-links", "minors", "platform-rules", "audit-logging", "legal-review"] },
  { id: "live-round-card-sections", name: "Live round card sections", scopeRevision: 1, scope: "Card, match and skins sections use already-authorized event preview data; no new data sharing, wagers, payouts or persistence. Review: docs/live-round-card-sections-review.md.", attentionCategories: ["privacy", "personal-data", "security", "retention", "ugc", "intellectual-property", "payments", "subscriptions", "advertising", "sponsorship", "platform-rules", "legal-review"] },
  { id: "profile-golf-bag", name: "Profile golf bag", scopeRevision: 1, scope: "Fourteen free-text clubs and one ball saved per profile, owner editable and visible to signed-in viewers of public profiles. Review: docs/profile-golf-bag-review.md.", attentionCategories: ["privacy", "personal-data", "security", "retention", "account-deletion", "ugc", "intellectual-property", "platform-rules", "legal-review"] },
  {
    id: "golf-trip-id", name: "Golf Trip ID and member invite-link sharing", scopeRevision: 2,
    scope: "A stable eight-character identifier is shown to trip members on the main Settings page and is not an access credential. Organizers can share the trip join link; accepted members can read and share it only while the organizer's existing playersCanInvite setting is enabled. A database migration changes the authorized link reader and adds a member-authorized compact permission reader. Privacy, personal data, invite abuse, access control, retention, platform rules and professional review remain review_required. Review: docs/trip-id-review.md.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "account-deletion", "organizer-responsibility", "platform-rules", "legal-review"],
  },
  {
    id: "app-feedback", name: "App feedback and private inbox", scopeRevision: 1,
    scope: "Signed-in users submit bounded text to a private database table through the app API; platform admins can read a limited inbox. No media, new vendors, payments or advertising. Retention, privacy, moderation, security, minors, provider rules and professional review remain review_required. Review: docs/app-feedback-review.md.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "retention", "account-deletion", "ugc", "security", "minors", "platform-rules", "legal-review"],
  },
  {
    id: "play-active-board", name: "Play active round board", scopeRevision: 1,
    scope: "Play course search slide-up hands selection to existing round setup; the board resumes one current shared round or local unfinished round and displays existing round invitations. Existing authorization, storage and scoring remain; trip, tournament and league rounds are not aggregated. No new provider, payments or public sharing. Privacy, local storage, retention, course rights, provider rules and professional review remain review_required. Review: docs/play-active-board-review.md.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "account-deletion", "ugc", "third-party-golf-content", "intellectual-property", "organizer-responsibility", "minors", "platform-rules", "legal-review"],
  },
  {
    id: "maroon-live-directory-mock", name: "Public Maroon Live directory mock", scopeRevision: 2,
    scope: "Remove login/profile lookup from /tap-in and show fictional trip-name/location list only. Golf Trips adds an app entry at /golf-trips/live using the same fixtures with app navigation; existing golf-trip access classification applies. Development website previews cover 0/1/3/12 entries on desktop/mobile. Explicit public access classification covers directory/code pages; existing authenticated TV/display API stays guarded. No saved-trip discovery, real destination publication, new vendor, persistence, analytics, payments, media or fake watch links. Real public listing consent/visibility/minimization, retention, security, UGC/provider/minors and professional release review remain review_required before connecting saved trips. Review: docs/maroon-live-directory-review.md.",
    attentionCategories: ["privacy", "personal-data", "security", "ugc", "organizer-responsibility", "retention", "account-deletion", "intellectual-property", "minors", "platform-rules", "legal-review"],
  },
  {
    id: "trip-round-robin", name: "Home competition sections and round robin", scopeRevision: 1,
    scope: "Persistent applicable Team Draft/Match Selection headings; organizer-configured single-leg round robin for individuals or complete assigned team sides, byes, manual match outcomes and derived W-L-T/percentage standings. Bounded roster-bound results reuse organizer-only revision-checked saved setup; development reuses local setup storage. No new SQL, automatic scorecard inference, canonical tee-time mutation, public result sharing, vendor, payments, prizes or release. Existing A/B draft rooms remain separate. Privacy, roster visibility, organizer UGC authority, access, retention/deletion, IP/provider/minors and professional review remain review_required. Review: docs/round-robin-review.md.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "account-deletion", "ugc", "organizer-responsibility", "intellectual-property", "minors", "platform-rules", "audit-logging", "legal-review"],
  },
  {
    id: "trip-tap-in-links", name: "Public trip Tap In links", scopeRevision: 2,
    scope: "An always-visible Home Tap In box below the Big Board offers a public link and Copy/Share; full rosters independently hide player invites. A branded spectator entrance displays accepted-player count and loaded round above existing read-only golf boards. Sharing of the existing saved watch-code capability at /tap-in/code. Public browser/web-app access reuses the no-sign-in watch reader, accepts no membership writes, narrows setup/scoring DTOs and derives selected-round stats from submitted complete cards with confirmed pars. No new token, SQL, revocation, native association or installed-app handler. Anyone with the link can reshare it. Legacy watch routes and signed-in founding-tournament TV remain. Privacy, names/public-photo sharing, UGC, access, retention, token lifecycle and native/provider/professional follow-ups remain review_required. Review: docs/tap-in-trip-links-review.md.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "ugc", "security", "retention", "account-deletion", "intellectual-property", "media-rights", "third-party-golf-content", "organizer-responsibility", "minors", "platform-rules", "audit-logging", "legal-review"],
  },
  {
    id: "v1-ui-retirement-tap-in", name: "V1 interface retirement and signed-in Tap In",
    scope: "Owner-approved V1 UI removal with redirects to V2, adapted marketing footer and silent authenticated founding-tournament TV leaderboards. Shared data, scoring, profiles, APIs and schemas preserved. No arbitrary saved-trip broadcasting, music/video, native parity, deployment or release clearance. Review and unresolved privacy/security/IP/retention/provider/professional follow-ups: docs/v1-retirement-review.md; dependency evidence: docs/v1-retirement-dependencies.json.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "intellectual-property", "media-rights", "organizer-responsibility", "platform-rules", "legal-review"],
  },
  {
    id: "golf-trip-score-override-foundation", name: "Disabled Golf Trip organizer override database foundation",
    scope: "Additive unapplied SQL only: sealed append-only override receipts and delegation intent, generated canonical fingerprints, participant-scoped new history RLS and disabled lifecycle metadata for 18-hole gross stroke play. No score/grant/reopen RPC, API, UI, legacy history policy or live scoring change. Installation refuses unresolved legacy reopened/approved corrections; live inventory unknown. Audit survives source deletion; retention, professional/security review, atomic authorization/publication and activation remain review_required. Findings: docs/golf-trip-score-overrides-foundation-review.md; read-only inventory handoff: docs/golf-trip-score-overrides-inventory.sql.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "account-deletion", "ugc", "organizer-responsibility", "platform-rules", "legal-review"],
  },
  {
    id: "native-a6-main-reads", name: "Phase 2B existing A6 main-backed reads",
    scope: "Existing sibling A6 trip list/detail consume main Phase 2A JSON through identity-verified local-only proxy/runtime, preserving native secure session storage/restoration. Minimal read-only detail avoids scoring/Realtime initialization. No new persistent trip cache; account-keyed screens and old trip-cache clearing. Real isolated HTTP and packaged/native verification are distinguished in docs/mobile-phase2b-main-a6.md. No production/staging, schema, dependency, release or iOS change; distribution/privacy/provider review remains review_required.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "account-deletion", "intellectual-property", "open-source", "ugc", "third-party-golf-content", "platform-rules", "legal-review"],
  },
  {
    id: "mobile-golf-trip-reads", name: "Phase 2A mobile Golf Trip JSON reads",
    scope: "Authenticated GET list/detail on existing golf-trips routes, explicit verified profile context, existing membership RPCs and browser behavior retained. Minimal trip/accepted-roster/round DTOs plus optional setup availability; no emails, profile IDs, invite/watch secrets, database structures, native changes or deployment. Review and A6 handoff: docs/mobile-golf-trip-read-api.md. Hosted runtime and distribution remain review_required.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "account-deletion", "ugc", "third-party-golf-content", "organizer-responsibility", "platform-rules", "legal-review"],
  },
  {
    id: "native-bearer-foundation", name: "Native bearer identity foundation", scopeRevision: 5,
    scope: "Explicit Request opt-in for Supabase bearer identity on account/me and existing accountForRequest callers. Auth verification, mandatory session_is_revoked=false, cookie identity conflict rejection and request-local anon-key clients preserve RLS. No migration, new persistence, native build, CORS change or deployment. Target database revocation function and policies remain unverified; security/privacy/provider and distribution review remain review_required. Scoring GET additionally opts in through getCurrentProfileForRequest, requiring a complete profile and preserving the existing member-scoped RPC and 401/404/500 contract; Scoring POST now explicitly uses the same request-aware boundary for both ops and direct entries while preserving RPC checks and status/response contracts. Scoring POST now preflights group and referenced round trip IDs through the verified user RLS client before either write RPC. Missing/invisible/mismatched resources fail with sanitized 404; lookup failures with 500. Submit POST now uses the same verified boundary and unchanged RLS preflight, rejects other golfers and requires the caller's group-player seat through RLS before its RPC, and preserves domain/idempotency/history contracts. Correction URL binding, privileged reassignment atomicity and hosted verification remain follow-ups; no SQL, correction or native changes. Findings: docs/native-bearer-foundation-review.md, docs/trip-scoring-bearer-review.md and docs/trip-scoring-write-bearer-review.md and docs/trip-scoring-resource-binding-review.md and docs/trip-scoring-submit-bearer-review.md.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "account-deletion", "platform-rules", "legal-review"],
  },
  {
    id: "native-android-a6", name: "A6 isolated packaged Android prototype",
    scope: "Local debug APK built, installed and launched on API 36 in sibling maroon-a6-poc using packaged A1 trip/profile/navigation/scoring UI, native secure storage and isolated maroon-auth-test Supabase plus existing Next.js test backend. Mixed-content Realtime crashes trip rendering; offline scoring/sync unverified. Local sign-out clears secure storage but immediate token invalidation probes failed; Profile content cards unavailable. Exact scoped evidence: docs/android-a6-phase2-results.md. No hosted staging provisioning, production changes, iOS implementation or store distribution. Review and unresolved follow-ups: docs/android-a6-phase2-review.md; future environment/distribution plan: docs/mobile-beta-staging-plan.md.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "account-deletion", "intellectual-property", "open-source", "third-party-golf-content", "ugc", "platform-rules", "minors", "legal-review"],
  },
  {
    id: "trip-feed-composer", name: "Trip feed local composer",
    scope: "Home photo picker and text/photo composer with page-memory posts and deletion. No upload, server persistence, cross-player sharing or Apple/Google account connection. Local blob lifetimes only; proposed shared storage/privacy controls and unresolved follow-ups: docs/trip-feed-review.md. Implemented locally; deployment not verified.",
    attentionCategories: ["privacy", "personal-data", "ugc", "media-rights", "intellectual-property", "retention", "security", "organizer-responsibility", "platform-rules", "legal-review"],
  },
  {
    id: "play-board-event-heading", name: "Play board event heading",
    scope: "Member-scoped event selection, branding, spectator and legacy scores, supported gross singles, fourball and shamble trip matches, and admin-published dated sponsor creatives on the Expo Play board. Other trip match formats remain unsupported. New shared schedule migration is not applied or verified. Findings and follow-ups: docs/play-board-event-review.md. Implemented locally; deployment not verified.",
    attentionCategories: ["privacy", "personal-data", "security", "retention", "ugc", "intellectual-property", "advertising", "sponsorship", "platform-rules", "legal-review"],
  },
  {
    id: "marketing-website-development", name: "Independent marketing development canvas", scopeRevision: 2,
    scope: "Development-only /dev-website: static responsive marketing UI, V1 presentation adapted into website-owned components after consumer audit, isolated existing course-photo copy with rights review outstanding, original SVG alternative, proposed feature and story copy, noninteractive coming-soon download/footer destinations. No added collection, persistence, analytics, payments or external links. Inherits root layout fonts/providers/season reads. Findings and unresolved launch, privacy, IP, platform and professional-review follow-ups: docs/marketing-website-review.md. Implemented locally; deployment not verified.",
    attentionCategories: ["privacy", "personal-data", "retention", "security", "intellectual-property", "open-source", "media-rights", "platform-rules", "legal-review"],
  },
  {
    id: "golf-trip-co-captains", name: "Golf Trip co-captains",
    scope: "One co-captain per team appointed by the organizer or current captain from accepted teammates; team-specific draft and match selection authority. Local implementation; migration and deployment unverified. Findings: docs/golf-trip-co-captains-review.md.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "account-deletion", "ugc", "organizer-responsibility", "platform-rules", "audit-logging", "legal-review"],
  },
  {
    id: "golf-trip-co-organizers", name: "Golf Trip co-organizers",
    scope: "Organizer grants accepted members limited authority to assign their own shared itinerary plans. Existing notifications are reused. Implemented locally; SQL and deployment unverified. Findings: docs/golf-trip-co-organizers-review.md.",
    attentionCategories: ["privacy", "personal-data", "security", "retention", "ugc", "organizer-responsibility", "platform-rules", "legal-review"],
  },
  {
    id: "development-team-captains",
    scopeRevision: 2, name: "Development player roles and captain handoff",
    scope: "Dev Players labels and source-scoped browser captain assignments by stable roster key. Fixed organizer identity; organizer assigns or replaces captains and the current holder can hand off to an eligible teammate. Combined and team-name labels, protected dev removal and bounded actor conditionals. No server captain authority, saved-trip membership change, team-draft seeding, picking permission, messaging or new vendor. Findings and unresolved privacy/security/retention/organizer/IP/provider/legal follow-ups: docs/team-captains-review.md. Implemented locally; deployment not verified.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "ugc", "intellectual-property", "organizer-responsibility", "platform-rules", "legal-review"],
  },
  {
    id: "historical-trip-standings", name: "Historical trip standings",
    scope: "Read-only development 2026 round snapshots from original individual cards mapped to eight sessions; published final standings retained at round 8, shared-ball carry-forward, past-round notice and View latest. No new collection, storage or recipients. Findings: docs/historical-trip-standings-review.md. Implemented locally; deployment not verified.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "intellectual-property", "third-party-golf-content", "organizer-responsibility", "platform-rules", "legal-review"],
  },
  {
    id: "team-player-stats-sheet", name: "Team player stats sheet",
    scope: "Read-only 60dvh team selector and player stats from existing supplied match participants and saved trip stats. PPG decimal, FWY/GIR percentages; missing values unavailable. No added persistence or fetches. Findings: docs/team-player-stats-review.md. Implemented locally; deployment not verified.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "intellectual-property", "third-party-golf-content", "organizer-responsibility", "platform-rules", "legal-review"],
  },
  {
    id: "saved-trip-workspace", name: "Saved trip shared workspace", scopeRevision: 1,
    scope: "Shared phone/settings layout connected to actual saved-trip members and scorecards; organizer-only versioned Supabase setup with atomic canonical date/capacity/round updates and scoring-group locks. Private per-profile itinerary plans with validated ownership, no group invitations. Existing real scoring/corrections/member/deletion paths preserved; no fabricated sample standings or new match/draft engines. Implementation and tests local; production migration/deployment unverified. Findings and unresolved privacy/retention/IP/provider/legal follow-ups: docs/saved-trip-workspace-review.md.",
    attentionCategories: ["privacy", "personal-data", "security", "retention", "account-deletion", "ugc", "third-party-golf-content", "organizer-responsibility", "platform-rules", "legal-review"],
  },
  {
    id: "trip-draft-room", name: "Trip draft room", scopeRevision: 11,
    scope: "Organizer-staged team and match selection. Existing saved-trip routes and mock transports now support organizer reset before confirmation and organizer confirmation after all picks. Match results publish atomically to matchSelectionResults, completedMatchDrafts and teeMatches on confirmation; existing tee times are preserved. Team picks publish submittedTeams only on explicit confirmation. Confirmed legacy results stay final. Member/captain visibility and timed auto-fill remain. Room reset confirmation, manual restart and organizer Edit golf setup link added. Local-only simulations remain isolated. SQL changes implemented locally, not deployed. Security, retention, organizer authority, personal data, provider/IP and professional review remain review_required; see docs/draft-confirmation-review.md. Earlier room-local-only descriptions are historical and superseded for saved trips.",
    attentionCategories: ["privacy", "personal-data", "security", "retention", "intellectual-property", "ugc", "organizer-responsibility", "legal-review"],
  },
  {
    id: "trip-round-momentum", name: "Round momentum and closed-app push alerts",
    scope: "Member-only durable trip feed, explicit device/trip Web Push opt-in, attested aces and gross birdie streaks at 2/3/4, owner-approved response buckets and linked official matches won before hole 16. Actual organizer-set round pars lock at first score; no guessed par, net birdies or generic match winner inference. Encrypted push outbox with bounded leases/retries, suppression, expired-endpoint cleanup and device sign-out cleanup. Findings, setup and unresolved legal/retention/provider review: docs/trip-momentum-review.md. Implemented locally; no production migration, secrets, scheduler or device delivery verified.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "ugc", "security", "retention", "account-deletion", "intellectual-property", "third-party-golf-content", "organizer-responsibility", "minors", "platform-rules", "audit-logging", "legal-review"],
  },
  {
    id: "golf-trip-chat-layout", name: "Golf Trip chat layout",
    scope: "Memory-only inbox, pinned Trip Chat, search over supplied match participants and local text composition. No message transport, persistence, notifications, attachments, calls or encryption claims. Findings and follow-ups: docs/golf-trip-chat-review.md.",
    attentionCategories: ["privacy", "personal-data", "ugc", "security", "retention", "account-deletion", "intellectual-property", "organizer-responsibility", "platform-rules", "legal-review"],
  },
  {
    id: "development-haptics-debugger", name: "Development haptics debugger",
    scope: "Local /dev-only intensity/duration/name events from shared haptic helpers; same-origin frame validation, bounded memory-only meter and cancellable phone-frame vibration with reduced-motion support. Native Capacitor feedback remains separate and unchanged. No new data collection, persistence, permissions or production UI. Findings and unresolved distribution/license review: docs/haptics-review.md.",
    attentionCategories: ["security", "open-source", "intellectual-property", "platform-rules", "legal-review"],
  },
  {
    id: "development-app-simulator", name: "Development app viewport simulator", scopeRevision: 6,
    scope: "Development-only /dev control center frames existing routes; separate Mock/Busy scenario column normalizes competition, player count, trip duration/day, rounds, trip-local clock and team/match draft prerequisites; scenario-specific seeded browser setup isolates edits; fictional grouped flights, capacity-limited rentals, lodging and meals obey trip-local schedule buffers without booking/provider calls; fictional prior-round cards, stable cumulative standings, card-derived match results and schedule-based submitted-round stats populate retrospective views without account-round writes; source-scoped browser-local setup links real/mock/busy Settings to Home/Golf/Venue/Itinerary, including editable empty travel, actual tournament session mapping and isolated dev scoring/round state. Imported standings and untouched results are preserved; localStorage persistence/retention remain review_required. local viewport/inset/page controls, real tournament adapter or generic/empty/busy fixtures and validated memory-only presentation state. Right-hand canvas review tools retain bounded memory-only stroke history; user-requested local 2x PNG clipboard/download captures the same-origin visible screen and annotations with optional frame; no upload or capture service. Existing page permissions/session remain effective; no auth simulation, source mutation, database or scoring-engine changes. Findings, limitations and follow-ups: docs/dev-simulator-review.md.",
    attentionCategories: ["privacy", "personal-data", "security", "retention", "ugc", "intellectual-property", "media-rights", "open-source", "third-party-golf-content", "organizer-responsibility", "platform-rules", "legal-review"],
  },
  {
    id: "golf-trip-games-preview", name: "Player-created side games preview", scopeRevision: 2,
    scope: "Development preview only: fictional players and rounds, scope/group compatibility, player selection and per-game setup in component memory. Isolated v1 engines and manual/deterministic gross or preview-net hole scoring, Wolf choices, Heads/Tails assignments and results in component memory. No persistence, invitations, money or official Competition changes. Findings and follow-ups: docs/golf-trip-games-review.md.",
    attentionCategories: ["privacy", "personal-data", "ugc", "security", "retention", "intellectual-property", "organizer-responsibility", "legal-review"],
  },
  {
    id: "golf-trip-competition-preview", name: "Golf Trip competition settings preview", scopeRevision: 4,
    scope: "Development-only real/mock/busy competition and schedule setup persists in source-scoped browser localStorage and reaches shared Home/Golf/Venue/Itinerary; imported standings and untouched results are preserved. Legacy provider-backed round arrays remain memory-only. Explicit-start UI locks and browser-local reason-required course correction logs flag affected cards for manual review; no production authorization or official score recalculation. Historical Real development scorecard holes also feed shared tripStats; saved scoring overrides matching imported cards and leaderboard snapshots, with no sample-stat fallback for Real or Official. Shared-ball carry-forward snapshots are excluded. Local persistence/retention and source rights remain review_required. Findings: docs/golf-trip-competition-review.md and docs/dev-simulator-review.md.",
    attentionCategories: ["privacy", "personal-data", "ugc", "security", "retention", "intellectual-property", "organizer-responsibility", "legal-review"],
  },
  {
    id: "backup-recovery", name: "Backup and recovery operations",
    scope: "Explicit operator-only PostgreSQL export and isolated health model; no production execution, retention deletion, provider integration or restore automation. Findings and follow-ups: docs/backup-recovery-review.md.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "account-deletion", "ugc", "media-rights", "platform-rules", "audit-logging", "legal-review"],
  },
  {
    id: "tournament-creation", name: "Tournament creation",
    scope: "Review draft names, dates, privacy choices and organizer-entered data. Reassess before any persistence, public site or invitation launch; this record does not connect creation to storage.",
    attentionCategories: ["privacy", "personal-data", "ugc", "security", "retention", "organizer-responsibility", "legal-review"],
  },
  {
    id: "public-tournament-site", name: "Public tournament site",
    scope: "Public /t/[tournament]/[year] pages for published customer tournaments: player names, team membership/captaincy, courses, schedule, rules and organizer-supplied description/media links. Visibility public/unlisted (noindex)/private (members only); emails, handicaps and internal ids are never served. Review participant consent to being named publicly, organizer authority to publish, removal/unpublish requests, external link handling and retention of past editions. Not yet in production.",
    attentionCategories: ["privacy", "personal-data", "ugc", "media-rights", "security", "retention", "organizer-responsibility", "minors", "legal-review"],
  },
  {
    id: "creator-access-requests", name: "Creator access requests",
    scope: "Beta requests to create tournaments (/tournaments/request-access): the signed-in account's email (snapshot), requester name, tournament/group name, year, approximate player count, optional location and optional free-text note; status pending/approved/denied, reviewer, review time and a decision note shown to the requester. Platform-admin review at /admin/tournament-access; approval writes tournament_creator_access. No notifications are sent. Review purpose limitation, free-text content, retention of denied/old requests, deletion with the account (cascade), reviewer access and disclosure in the privacy notice. Not yet in production.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "account-deletion", "audit-logging", "platform-rules", "legal-review"],
  },
  {
    id: "tournament-activity", name: "Tournament activity and announcements",
    scope: "Per-edition activity feed: plain-text commissioner announcements (everyone or players only) and automatic count-only events (published, players/teams/schedule changes). Visibility follows the tournament's public/unlisted/private rules first; players-only posts reach only players, commissioners and platform admins; author names only to members. Review organizer-authored content (UGC), moderation/removal, statements about named people, retention of posts and deletion with accounts (actor set null). No notifications. Not yet in production.",
    attentionCategories: ["privacy", "personal-data", "ugc", "security", "retention", "organizer-responsibility", "platform-rules", "legal-review"],
  },
  {
    id: "player-accounts", name: "Player accounts", scopeRevision: 2,
    scope: "Review authentication, recovery, sessions, age handling, account terms, identity linking and deletion, including non-account participants. Platform home/account presentation review: docs/platform-entry-review.md; existing credentials and API destinations retained, with email then password signup, generated default profile identifiers, preserved invitation matching and no mobile authentication. Findings and unresolved follow-ups: docs/signup-review.md.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "account-deletion", "security", "retention", "minors", "platform-rules", "legal-review"],
  },
  {
    id: "balata-press", name: "Balata Press points format",
    scope: "Expo Play 1v1 and 2v2 gross scores and per-hole bank or press choices reuse shared-round picks and participant scores. No payment feature is added. Privacy, retention, access, brand rights, platform rules and professional review remain required; see docs/press-match-review.md. Local implementation; deployment and phone verification unconfirmed.",
    attentionCategories: ["privacy", "personal-data", "security", "retention", "intellectual-property", "organizer-responsibility", "platform-rules", "legal-review"],
  },
  {
    id: "live-scoring", name: "Live scoring",
    scope: "Shared in-round scorecard summary shows entered player scores, progress and the scorer's recorded optional stats across app round types; tournament submission now goes through the card and confirmation while retaining existing server checks. No new storage or providers. Privacy, personal data, security, retention, IP, platform and professional review remain required; see docs/shared-scorecard-summary-review.md. Local implementation and deployment unverified.",
    attentionCategories: ["privacy", "personal-data", "security", "retention", "audit-logging", "organizer-responsibility", "legal-review"],
  },
  {
    id: "player-profiles", name: "Player profiles",
    scope: "Profile rounds and stats use existing privacy-filtered saved rounds. Owner Expo Stats lists current, upcoming and past event memberships and groups identifiable rounds by event; a member-scoped app endpoint resolves tournament edition IDs. Removed event cards do not remove saved rounds. No new storage; privacy, identity, retention, security, IP, platform and professional review remain required. Local implementation and deployment unverified; findings: docs/profile-rounds-review.md.",
    attentionCategories: ["privacy", "personal-data", "ugc", "media-rights", "retention", "account-deletion", "minors", "legal-review"],
  },
  {
    id: "invitations", name: "Invitations",
    scope: "Trip in-app invitations can target discoverable users beyond friends, subject to existing invite permissions, blocks and per-recipient limits; non-friends receive message requests. Existing trip invitation identifiers, messages and notification delivery are reused. Local migration and deployment unverified. Privacy, personal data, contact permissions, abuse controls, minors, retention, IP, platform rules and professional review remain review_required; see docs/trip-user-invitations-review.md.",
    attentionCategories: ["privacy", "personal-data", "security", "retention", "advertising", "organizer-responsibility", "legal-review"],
  },
  {
    id: "external-device-media", name: "External/device media",
    scope: "Commercial V1 supports none or device_external media. Distinguish device-only playback from embeds and external links; device_external does not authorize copying uploads into Maroon-hosted storage. Review transmission, tracking, licensing, terms and removal capability.",
    attentionCategories: ["privacy", "intellectual-property", "ugc", "media-rights", "security", "retention", "platform-rules", "legal-review"],
  },
  {
    id: "hosted-media", name: "Hosted media",
    scope: "maroon_hosted is reserved for future commercial use, not commercial V1. The founding Maroon Tournament may retain its existing hosted media behavior. Review uploads, playback, music/participant rights, moderation, caches, retention and access; this record does not enable hosting.",
    attentionCategories: ["privacy", "personal-data", "intellectual-property", "ugc", "media-rights", "security", "retention", "minors", "platform-rules", "legal-review"],
  },
  {
    id: "advertising", name: "Advertising",
    scope: "Review labels, ad vendors/SDKs, targeting inputs, consent/choices, advertiser claims, audience restrictions and revenue handling before introducing or changing ads.",
    attentionCategories: ["advertising", "privacy", "personal-data", "minors", "retention", "payments", "taxes", "platform-rules", "legal-review"],
  },
  {
    id: "sponsorships", name: "Sponsorships",
    scope: "Review sponsor contracts, logo/content rights, disclosed relationships, placement terms, editorial independence and cash/in-kind benefits.",
    attentionCategories: ["sponsorship", "advertising", "intellectual-property", "media-rights", "payments", "taxes", "legal-review"],
  },
  {
    id: "subscriptions", name: "Subscriptions",
    scope: "Future commercial review: seller/merchant of record, plans, recurring consent, trials, refunds, cancellation, billing records, store channels and entitlement reconciliation.",
    attentionCategories: ["subscriptions", "payments", "taxes", "privacy", "personal-data", "security", "retention", "platform-rules", "audit-logging", "legal-review"],
  },
  {
    id: "course-reviews", name: "Course reviews",
    scope: "Review submitted reviews, editorial rankings, imported course content, methodology, incentives, paid placement, moderation, factual disputes and appeals.",
    attentionCategories: ["course-reviews", "ugc", "intellectual-property", "third-party-golf-content", "advertising", "sponsorship", "affiliate-links", "privacy", "legal-review"],
  },
  {
    id: "affiliate-links", name: "Affiliate links",
    scope: "Review commission relationships, disclosure placement, redirects/cookies, partner terms, recommendation independence and commission accounting.",
    attentionCategories: ["affiliate-links", "advertising", "privacy", "personal-data", "retention", "taxes", "platform-rules", "legal-review"],
  },
  {
    id: "join-codes", name: "Invite codes and \"Email the code\" (rounds, trips, tourneys, leagues)",
    scope: "6-character invite codes for Play rounds and Golf Trips (joining by code: rounds up to 5, trips straight in); host / organizer emails any kind's code to typed addresses via Resend. Addresses kept 90 days in email_invites_sent only for the caps (50 per item, 200/day per sender, once an hour per address). Unsubscribe / anti-spam obligations, Resend processing terms and live verification remain follow-ups: docs/join-codes-review.md.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "advertising", "platform-rules", "legal-review"],
  },
  {
    id: "leagues", name: "Leagues (one-round leagues with groups, skins and random pairs)",
    scope: "Organizer-created one-round leagues joined by code or link; members see each other's names, handicap indexes and hole scores; a scorer per group enters the group's scores; skins, random 2-person pairs and group games are counted only (no money). Service-role functions with organizer / scorer / member checks (supabase/leagues.sql). Retention period and live-database verification remain follow-ups: docs/leagues-review.md.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "account-deletion", "platform-rules", "legal-review"],
  },
  {
    id: "native-capacitor-app", name: "The Maroon iPhone / Android app (Capacitor, screens bundled)",
    scope: "Website screens statically exported into a Capacitor app (site.themaroon.app) reading the live API with a Keychain/Keystore-stored Supabase Bearer session (no cookies); /api/app/* data routes reuse the website loaders and Active access rules; CORS limited to app origins without credentials; public /api/app/version minimum-build check. Wagers and Fantasy kept out and not linked; email-only sign-in for TestFlight. No new data collection or tracking. Real-device, signed-in and Android runs, App Store privacy labels, age rating, Sign in with Apple and open-source notices remain follow-ups: docs/iphone-app-review.md.",
    attentionCategories: ["privacy", "personal-data", "user-accounts", "security", "retention", "account-deletion", "intellectual-property", "open-source", "platform-rules", "minors", "legal-review"],
  },
  {
    id: "notifications", name: "Notifications", scopeRevision: 2,
    scope: "Trip Web Push implementation and unresolved findings: docs/trip-momentum-review.md. Review email, SMS and push separately: service/marketing purpose, recipient authority, preferences, opt-out/suppression, lock-screen exposure and vendor retention.",
    attentionCategories: ["privacy", "personal-data", "advertising", "security", "retention", "minors", "platform-rules", "legal-review"],
  },
  {
    id: "analytics", name: "Analytics",
    scope: "Review events, identifiers, SDKs, session replay, cookie/device storage, vendor sharing, retention, redaction and consent/opt-out behavior; anonymity is not assumed.",
    attentionCategories: ["privacy", "personal-data", "security", "retention", "advertising", "minors", "platform-rules", "legal-review"],
  },
];

function createUnreviewedRecord(seed: FeatureSeed): FeatureComplianceRecord {
  const assessments = Object.fromEntries<CategoryAssessment>(COMPLIANCE_CATEGORIES.map(category => [category, {
    applicability: "undetermined", status: "review_required",
    rationale: seed.attentionCategories.includes(category)
      ? "Initial triage flags this category. Determine applicability and record requirements/evidence for the proposed scope."
      : "Not highlighted by initial triage; applicability still requires documented assessment. Omission is not an exemption.",
    owner: null, reviewer: null, reviewedOn: null, nextReviewOn: null, evidence: [], actions: [],
  } satisfies CategoryAssessment])) as Record<ComplianceCategory, CategoryAssessment>;
  return {
    ...seed, scopeRevision: seed.scopeRevision ?? 1, owner: null, jurisdictions: [], audience: null,
    distributionChannels: [], reviewedCommit: null, checklistReference: null,
    releaseReview: { decision: "pending", reviewer: null, reviewedOn: null, scopeRevision: null, evidence: [] },
    assessments,
  };
}

// Persist reviewed or partially reviewed records here by stable feature ID.
// Keep privileged advice and personal information in restricted systems, not this file.
const reviewedRecords: Partial<Record<string, FeatureComplianceRecord>> = {};

export const featureRegistry = {
  schemaVersion: 1,
  createdOn: "2026-09-29",
  purpose: "Internal issue tracking; not legal advice, certification, or a runtime/deployment gate.",
  documentation: [
    "docs/mobile-phase2b-main-a6.md",
    "docs/mobile-golf-trip-read-api.md",
    "docs/native-bearer-foundation-review.md",
    "LEGAL_COMPLIANCE_SPEC.md", "FEATURE_COMPLIANCE_CHECKLIST.md",
    "OPEN_SOURCE_LICENSES.md", "DATA_INVENTORY.md",
    "LEGAL_REVIEW_REQUIRED.md", "INITIAL_COMPLIANCE_AUDIT.md",
  ],
  // Descriptive compliance metadata only; no runtime entitlement changes.
  mediaPolicy: {
    commercialV1: ["none", "device_external"],
    reservedFuture: ["maroon_hosted"],
    foundingMaroonExistingHostedMedia: "retained",
  },
  features: seeds.map(seed => reviewedRecords[seed.id] ?? createUnreviewedRecord(seed)),
};

const hasText = (value: string | null) => Boolean(value?.trim());
const hasEvidence = (values: string[]) => values.some(value => value.trim().length > 0);
function isDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/**
 * Record-quality findings for trusted typed metadata, not an untrusted JSON validator.
 * Empty findings mean complete review metadata ONLY, never legal or release approval.
 * Pass today's date explicitly so stale review evidence is not silently accepted.
 */
export function reviewRecordFindings(record: FeatureComplianceRecord, asOf: string): string[] {
  if (!isDate(asOf)) throw new Error("asOf must be a real YYYY-MM-DD date.");
  const findings: string[] = [];
  if (!hasText(record.owner)) findings.push("Assign an accountable feature owner.");
  if (!hasText(record.scope) || !Number.isInteger(record.scopeRevision) || record.scopeRevision < 1) findings.push("Record a versioned feature scope.");
  if (!hasEvidence(record.jurisdictions) || !hasText(record.audience) || !hasEvidence(record.distributionChannels)) findings.push("Define jurisdictions, audience and distribution channels.");
  if (!hasText(record.reviewedCommit) || !hasText(record.checklistReference)) findings.push("Link the reviewed commit and completed checklist.");
  const release = record.releaseReview;
  if (release.decision !== "recorded" || !hasText(release.reviewer) || !isDate(release.reviewedOn) || release.reviewedOn > asOf || release.scopeRevision !== record.scopeRevision || !hasEvidence(release.evidence)) findings.push("Record release-owner review for the current scope with dated evidence.");

  for (const category of COMPLIANCE_CATEGORIES) {
    const assessment = record.assessments[category];
    if (!assessment) { findings.push(`${category}: missing assessment.`); continue; }
    const closed = assessment.status === "compliant" || assessment.status === "not_applicable";
    if (!closed) findings.push(`${category}: ${assessment.status}.`);
    if (assessment.applicability === "undetermined" || (assessment.status === "compliant" && assessment.applicability !== "applicable") || (assessment.status === "not_applicable" && assessment.applicability !== "not_applicable")) findings.push(`${category}: resolve applicability/status mismatch.`);
    if (!hasText(assessment.rationale) || !hasText(assessment.owner) || !hasText(assessment.reviewer) || !hasEvidence(assessment.evidence)) findings.push(`${category}: record rationale, owner, reviewer and evidence.`);
    if (!isDate(assessment.reviewedOn) || assessment.reviewedOn > asOf || !isDate(assessment.nextReviewOn) || assessment.nextReviewOn <= asOf || (isDate(assessment.reviewedOn) && isDate(release.reviewedOn) && assessment.reviewedOn > release.reviewedOn)) findings.push(`${category}: missing, stale or inconsistent review dates.`);
    for (const action of assessment.actions) {
      if (action.status !== "done" || !hasText(action.requirement) || !hasText(action.owner) || !isDate(action.dueDate) || !hasEvidence(action.evidence)) findings.push(`${category}/${action.id}: unresolved action or missing completion evidence.`);
    }
  }
  return findings;
}
