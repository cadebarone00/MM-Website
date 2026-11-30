import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { sqlFile } from "./testDatabase.ts";
import { call, ops, refused, scoringDatabase, startScoring, tripWithPlayers } from "./tripScoringDatabase.test.ts";

// REAL database test (PGlite) for supabase/golf_trip_setup_round_edits.sql: once a round opens for scoring, only THAT
// round is fixed; the trip's other rounds can still be added, changed or removed (Golf Schedule → Add Round).

type Round = { roundNumber: number; dayNumber: number; playDate: string; courseName: string | null };
const rounds = async (db: PGlite, trip: string) => (await db.query<{ round_number: number; day_number: number; play_date: string; course_name: string | null }>(
  "select round_number, day_number, to_char(play_date, 'YYYY-MM-DD') as play_date, course_name from golf_trip_rounds where golf_trip_id = $1 order by round_number", [trip]))
  .rows.map((r): Round => ({ roundNumber: r.round_number, dayNumber: r.day_number, playDate: r.play_date, courseName: r.course_name }));

async function saver(db: PGlite, trip: string, organizer: string) {
  let revision = 0;
  return async (list: Round[], arrival = "2027-04-22", departure = "2027-04-26") => {
    const saved = await call<{ revision: number }>(db, "save_golf_trip_setup", organizer, trip, revision, randomUUID(), {}, {}, arrival, departure, 4, list);
    revision = saved.revision;
  };
}

test("after a round opens for scoring, the other rounds can still change; that round stays put", async () => {
  const db = await scoringDatabase(["golf_trip_setup.sql", "golf_trip_setup_round_edits.sql"]);
  await db.exec(sqlFile("golf_trip_setup_round_edits.sql")); // safe to run twice
  const { trip, cade, jake, mike } = await tripWithPlayers(db);
  const save = await saver(db, trip, cade);
  const [first] = await rounds(db, trip);
  const second: Round = { roundNumber: 2, dayNumber: first.dayNumber + 1, playDate: "2027-04-24", courseName: "Pine Course" };
  await save([first, second]);

  // Round 1 opens for scoring.
  const group = (await startScoring(db, cade, trip, [{ players: [{ profileId: jake, attesterProfileId: mike, side: null }, { profileId: mike, attesterProfileId: jake, side: null }] }])).groups[0].id;

  // Round 2 (no groups): its course and date can change, and a third round can be added.
  await save([first, { ...second, courseName: "Dunes Course", playDate: "2027-04-25", dayNumber: first.dayNumber + 2 }, { roundNumber: 3, dayNumber: first.dayNumber + 2, playDate: "2027-04-25", courseName: null }]);
  assert.deepEqual((await rounds(db, trip)).map((r) => r.courseName), [first.courseName, "Dunes Course", null]);

  // Round 1 keeps its date and place; with no score yet, its course can still change.
  await refused(save([{ ...first, playDate: "2027-04-22", dayNumber: first.dayNumber - 1 }]), /keeps its date and place/);
  await refused(save([{ ...second, roundNumber: 1 }]), /keeps its date and place/); // round 1 deleted / replaced
  await save([{ ...first, courseName: "Ocean Course" }]);
  assert.deepEqual((await rounds(db, trip)).map((r) => r.courseName), ["Ocean Course"], "rounds 2 and 3 removed");

  // Once round 1 has a score, its course stays too. The trip's dates can't change.
  await ops(db, jake, group, jake, [{ opId: randomUUID(), baseVersion: 0, supersedes: [], clientUpdatedAt: new Date().toISOString(), entry: { hole: 1, strokes: 4, putts: 2, fairway: "center", green: "center", penaltyFairway: false, penaltyGreen: false } }]);
  await refused(save([{ ...first, courseName: "Another Course" }]), /keeps its date and place/);
  await refused(save([{ ...first, courseName: "Ocean Course" }], "2027-04-21"), /dates cannot be changed/);
  await save([{ ...first, courseName: "Ocean Course" }, { roundNumber: 2, dayNumber: first.dayNumber + 1, playDate: "2027-04-24", courseName: "Late add" }]);
  assert.equal((await rounds(db, trip)).length, 2);
  await db.close();
});
