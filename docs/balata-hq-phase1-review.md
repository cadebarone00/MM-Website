# Balata HQ Phase 1 feature review

**Side:** Website + Server

**Status:** Local implementation only. This is an initial engineering/privacy triage, not legal clearance or release approval. Relevant registry status remains `review_required` for unresolved categories.

## Scope implemented

- Protected `/admin/hq` shell and executive overview, linked from `/admin`.
- Twelve permanent navigation destinations; non-overview destinations show planned layouts and fictional demonstration records. Filters and example forms operate only in component memory and perform no persistence.
- Aggregate counts read from existing `profiles`, `golf_trips`, and `player_rounds` records. The profile count excludes `deleted_at` tombstones.
- No additional tracking, analytics event schema, user-level drill-down, ad delivery, business-record writes, or database migration.
- Source failure is displayed as unavailable; revenue, retention and ad performance are unavailable.

## Initial findings and follow-ups

| Area | Phase 1 finding | Follow-up |
|---|---|---|
| Privacy / personal data | Dashboard returns aggregate counts only; service-role reads occur only after the platform-admin guard. No individual rows are sent to the browser. | Review aggregate disclosure risk and approved definitions before adding breakdowns, exports or cohorts. |
| Minors | No age-based segment or targeting is added. Aggregate account count may include accounts whose age is unknown. | Resolve applicable audience/privacy obligations before user analytics or monetization decisions use these metrics. |
| Security | Layout, each page and API independently call `requirePlatformAdmin`; API responses are private/no-store. | Verify local operator accounts are authorized before use; add narrower capabilities and access auditing before confidential finance or commercial records. |
| Retention / deletion | No new stored data. Existing source-table deletion behavior is reused. | Confirm source-table completeness and deletion/tombstone treatment before formal reporting. |
| Advertising / sponsorship / affiliate | Ads Manager shows labeled fictional examples; delivery remains disabled. No SDK or new vendor. | Separate review of disclosures, contracts, targeting, provider/platform rules and reporting before activation. |
| Payments / subscriptions / taxes | No actual financial values or transaction data are introduced. Finance shows labeled fictional examples. | Identify accounting source of truth and obtain qualified CPA/legal review before finance implementation. |
| IP / UGC / media | No new user content or external content is ingested. Existing Balata styling and icon library are reused. | Confirm applicable asset/vendor licensing through normal release review. |
| Legal / jurisdiction / ownership | Not determined by this implementation. | Complete the applicable feature checklist with accountable owners, jurisdictions, evidence and professional review before production-ready designation. |

## Verification boundary

Code-level authorization is implemented, but the production identity of Cade and Cam, local database migration state, live data completeness, deployment, and legal compliance were not verified. The design harness renders components with synthetic props and does not verify authenticated route rendering. No hosted SQL, production data change or deployment was performed. See `docs/balata-hq-design-system.md` for component and verification details.
