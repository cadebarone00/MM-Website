# Scoring and profile-save audit — 2026-11-29

**Side:** App + Server

This is a local code and test audit, not verification of deployed migrations, real accounts, real phones, or production data. No scoring behavior or database was changed.

## Findings

1. **High — League and Tourney cards can submit without reaching Profile.** `supabase/rounds_everywhere.sql` deliberately catches failures from `publish_player_round` and only logs a database warning. The card remains submitted and locked, with no player-facing failure or automatic retry. Consequently Profile rounds and statistics can omit an apparently successful card. A missing `rounds_everywhere.sql` deployment also leaves its publication triggers absent. Make profile publication transactional or implement a durable, visible retry/reconciliation process; verify the installed migration chain before real play.
2. **High — Shared Play may end with missing players' rounds.** `app/api/rounds/personal/route.ts` saves the host, then separately attempts each joined player's profile save and ends the shared round even if some attempts fail or cards are incomplete. The app reports every failure as missing holes, even when the database save failed (`mobile/src/app/rounds/[id].tsx` SavedPanel). If loading the shared round fails, the route returns an empty member list without reporting the problem. A retry or reconciliation path and truthful failure reporting are needed; host and member writes are not one atomic transaction.
3. **High — Shared Play score writes are not a durable queue.** `mobile/src/lib/useRoundScoring.ts` holds pending entries in memory and removes failed edits, and submission does not wait for all outstanding changes. An offline edit can be lost, and submitting while member score requests are still in flight can read incomplete or stale server scores. Test overlapping edits and submission, disconnect/reconnect, app termination, and delayed replies; add durable, ordered synchronization and block submission until server-confirmed. League uses an in-memory ordered queue but similarly does not retain unsent edits across restart.
4. **Medium — League and Tourney rounds contain strokes only.** `supabase/rounds_everywhere.sql` publishes putts, fairways and greens as null. Their saved rounds can contribute score and eligible handicap data, but cannot supply putting, driving or approach statistics. This is a current feature limitation, not evidence that those missing statistics were saved.
5. **Verification gap — production and phone behavior.** The repository cannot establish which SQL migrations are installed in the deployed database, whether deployed code matches this checkout, or whether two phones can enter, attest, submit, reopen and see their own stats. Verify those with authorized test accounts and a nonproduction environment before trusting real rounds. Trip scoring depends on its migration chain including corrections and profile publication; League/Tourney profile publication additionally depends on `rounds_everywhere.sql`.

## What was checked

- Play: personal and shared save route, member card extraction, on-device scoring and profile save results. Shared Play uses the host as scorer; it does not use independent two-person card matching.
- Trips: queued score transport and submission, player/attester comparison, correction and re-attestation, and atomic publication to profile. SQL tests exercise failure rollback and revision updates.
- Leagues: scorer's group submission and profile publication. League uses the group scorer as attester, not a second independent card.
- Tourneys: player and assigned attester entries, mismatch handling, submission and publication. Check real pairings and deployment before relying on it.
- Profile: saved round reader and statistics derive from stored profile rounds; full-round and rating rules determine handicap eligibility. A missing profile publication means the round cannot contribute to those statistics.

## Local verification

- Mobile `npm test`: 105 passed.
- Focused root scoring and database tests: 62 passed, including profile publication, Trip attestation/corrections and rollback, shared rounds, Tourney, and round stats. Tests use local PGlite, not the deployed database.
- `npm run test:db:platform`: passed the local reliability scenarios. These exercise the legacy/live scoring migration chain, not every Expo app flow.
- The entire repository test suite was started but stopped because it was long-running; no full-suite result is claimed.
- Real-device tests, deployed migration inspection, production data and network-interruption end-to-end tests were not performed.
