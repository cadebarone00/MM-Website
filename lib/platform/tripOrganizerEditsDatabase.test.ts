import { test } from "node:test";
import assert from "node:assert/strict";
import { sqlFile } from "./testDatabase.ts";
import { call, fullMatchingCard, refused, scoringDatabase, startScoring, submit, tripWithPlayers } from "./tripScoringDatabase.test.ts";

// REAL database test (PGlite) for supabase/golf_trip_organizer_score_edits.sql: only the organizer changes any player's
// card, any time — live or already submitted — and every change is logged.
type Scoring = { entries: { scoredProfileId: string; enteredByProfileId: string; hole: number; strokes: number | null; putts: number | null }[] };
type Edit = { golferProfileId: string; hole: number; before: { strokes: number } | null; after: { strokes: number } };
const setHole = (db: Awaited<ReturnType<typeof scoringDatabase>>, who: string, trip: string, group: string, golfer: string, hole: number, strokes: number, putts: number | null = 2) =>
  call<Scoring>(db, "organizer_set_trip_hole", who, trip, group, golfer, hole, strokes, putts, "center", "left", false, false);

test("only the organizer changes a player's card; both entries move; it's logged", async () => {
  const db = await scoringDatabase(["golf_trip_organizer_score_edits.sql"]);
  await db.exec(sqlFile("golf_trip_organizer_score_edits.sql")); // safe to run twice
  const { trip, cade, jake, mike } = await tripWithPlayers(db);
  const group = (await startScoring(db, jake, trip, [{ players: [{ profileId: jake, attesterProfileId: mike, side: null }, { profileId: mike, attesterProfileId: jake, side: null }] }])).groups[0].id;

  await refused(setHole(db, jake, trip, group, mike, 1, 3), /Only the organizer/);
  const after = await setHole(db, cade, trip, group, jake, 4, 6);
  const own = after.entries.find((e) => e.scoredProfileId === jake && e.enteredByProfileId === jake && e.hole === 4);
  const attest = after.entries.find((e) => e.scoredProfileId === jake && e.enteredByProfileId === mike && e.hole === 4);
  assert.equal(own?.strokes, 6);
  assert.equal(own?.putts, 2);
  assert.equal(attest?.strokes, 6, "the attester's entry matches, so the hole counts as checked");
  await refused(setHole(db, cade, trip, group, jake, 19, 4), /Check the hole/);

  const jakeSees = await call<Edit[]>(db, "trip_organizer_edits_for", jake, trip, 1);
  assert.equal(jakeSees.length, 1);
  assert.equal(jakeSees[0].after.strokes, 6);
  assert.equal((await call<Edit[]>(db, "trip_organizer_edits_for", mike, trip, 1)).length, 0, "a player only sees their own card's changes");
  await db.close();
});

test("a submitted card gets a new official revision and the player's round history updates", async () => {
  const db = await scoringDatabase(["golf_trip_organizer_score_edits.sql"]);
  const { trip, cade, jake, mike } = await tripWithPlayers(db);
  const group = (await startScoring(db, jake, trip, [{ players: [{ profileId: jake, attesterProfileId: mike, side: null }, { profileId: mike, attesterProfileId: jake, side: null }] }])).groups[0].id;
  const version = await fullMatchingCard(db, group, jake, mike);
  assert.equal((await submit(db, jake, group, jake, version)).status, "submitted");

  await setHole(db, cade, trip, group, jake, 7, 3);
  const sub = (await db.query<{ revision: number; card: { hole: number; strokes: number }[] }>("select revision, card from scorecard_submissions where group_id = $1 and golfer_profile_id = $2", [group, jake])).rows[0];
  assert.equal(sub.revision, 2);
  assert.equal(sub.card.find((h) => h.hole === 7)?.strokes, 3);
  const history = (await db.query<{ total: number }>("select total from player_rounds where profile_id = $1 and source = 'trip'", [jake])).rows;
  assert.equal(history[0]?.total, 18 * 4 - 1, "the round history shows the organizer's change (4 → 3 on hole 7)");
  await db.close();
});
