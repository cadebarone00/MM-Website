# Golf Trip roles

**Side:** App + Server

Owner direction, 2026-12-06: every member can open Players settings and see Player, Organizer, Co-organizer, team Captain and team Co-captain labels, including combined roles. Teams shows those labels on its roster. The organizer assigns captains and co-organizers from a player's expanded row. The organizer or the team's captain can assign one co-captain, who must already be on that team; the co-captain shares the captain's team draft-pick and match-selection duties. Co-organizers retain ordinary player permissions plus itinerary assignment. The existing organizer can still pick on any team's draft turn.

Implementation: saved `draftCaptains` remains the captain source; `golf_trip_co_organizers` remains the co-organizer source; `golf_trip_co_captains` links each team to its captain and deputy. Active draft picks or saved submitted teams establish team membership, and each read rechecks the current captain and accepted membership. In Players, captain reassignment is unavailable during an active draft. SQL migration follows the existing setup and team draft migrations. The server's versioned match-selection write and separately checked authorization require hosted concurrent testing; see docs/golf-trip-co-captains-review.md. Implemented locally, migration and release unverified.
