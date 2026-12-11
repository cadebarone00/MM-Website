# Round discussion continuity review

Status: **review_required**. Side: App + Server. Local implementation only; no deployment or production verification.

Scope: a round's live and saved views read the same player-scoped discussion. When older data exists under both live and saved keys, comments are displayed together and the most recent reaction by each user per target is counted. New interactions use the canonical key. Owners may disable engagement or delete both histories. No database migration or historical data rewrite is required.

Privacy and personal data: player, commenter, reactor, scores and timestamps are retained in existing tables; profile privacy, blocks and per-round controls continue to apply. Private round listings fail closed when privacy cannot be checked. Verify historical settings and access with multiple real accounts.

UGC and intellectual property: comments and reactions use existing reporting and deletion flows. Confirm moderation operations, user content rights and retention/deletion policy. Security and retention: assess alias resolution, authorization, concurrent writes, deletion, backups and account closure. No new payment, subscription, advertising or sponsorship flow. Apple/provider terms, minors, professional legal review and any jurisdiction-specific obligations remain review_required; no compliance or release approval is implied.
