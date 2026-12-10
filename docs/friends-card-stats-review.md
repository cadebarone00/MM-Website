# Friends card statistics review

**Side:** App + Server

**Status: review_required** — 2026-12-10. The Friends list now displays the latest visible saved round date and calculated handicap from the existing profile read model. Data is retrieved for authenticated viewers and subject to that model's existing visibility and friendship rules; missing or hidden values display a dash. Dates and handicap are personal golf activity data. The server performs profile reads in batches of five, without introducing new storage, vendors or retention. Newly accepted friends may show dashes until the list reloads.

Review privacy and data-sharing expectations, blocks and friendship changes, deletion and retention behavior, scale and latency, app-store disclosures, and any applicable professional legal advice before release. IP, user-generated content, payments, subscriptions, advertising and sponsorship are not newly introduced by this change; applicability remains subject to review. This record does not establish legal compliance or authorize deployment.

Older servers: if the friends response lacks statistics, the app reads the already available individual profile endpoint in batches of five, under that endpoint's existing access rules. This increases request volume; check performance and access behavior before release.

Live Today cards additionally display the score relative to par from the existing authorized live card or the latest complete visible profile scorecard. The same visibility rules apply; incomplete scorecards do not produce a calculated score. Review the expanded prominence of this personal activity data before release.
