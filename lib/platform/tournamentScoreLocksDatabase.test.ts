import { test } from "node:test";
import assert from "node:assert/strict";
import { database, profile, sqlFile } from "./testDatabase.ts";

test("Tournament round locks reject score edits after submission and tee changes after scoring", async () => {
  const db = await database();
  try {
    await db.exec("alter table storage.buckets add column file_size_limit bigint, add column allowed_mime_types text[]");
    for (const file of ["tournament_codes.sql", "tournament_tee_sheets.sql", "tournament_cuts.sql", "tournament_public.sql", "tournament_documents.sql", "tournament_attests.sql", "tournament_score_locks.sql", "tournament_score_locks.sql", "tournament_atomic_submission.sql", "tournament_atomic_submission.sql", "tournament_atomic_attestation.sql", "tournament_atomic_attestation.sql", "tournament_field_lock.sql", "tournament_field_lock.sql"]) await db.exec(sqlFile(file));
    const organizer = await profile(db, "host"), player = await profile(db, "player"), late = await profile(db, "late");
    const course = { setup: { course: { ref: "c", name: "Course", place: "City", par: Array(18).fill(4) }, tee: null }, date: "2026-11-30" };
    const created = (await db.query<{ value: { id: string; code: string } }>("select create_code_tournament($1,$2,$3,$4,$5,$6) value", [organizer, "Event", "Gross", true, 0, JSON.stringify([course, course])])).rows[0].value;
    await db.query("select join_code_tournament($1,$2,$3)", [player, created.code, 0]);
    const sheet = { groups: [{ time: "08:00", hole: 1, players: [organizer, player] }] };
    await db.query("select set_code_tournament_tee_sheet($1,$2,1,$3)", [organizer, created.id, JSON.stringify(sheet)]);
    const attesterSnapshot = async () => (await db.query<{ value: unknown }>("select get_code_tournament($1,$2) value", [organizer, created.id])).rows[0].value;
    const oldAssignment = await attesterSnapshot();
    await db.query("select set_code_tournament_tee_sheet($1,$2,1,$3)", [organizer, created.id, JSON.stringify({ groups: [{ ...sheet.groups[0], hole: 10 }] })]);
    await assert.rejects(db.query("select set_code_tournament_attest_checked($1,$2,1,$3,1,4,$4)", [organizer, created.id, player, JSON.stringify(oldAssignment)]), /tournament changed/);
    await db.query("select set_code_tournament_attest_checked($1,$2,1,$3,1,4,$4)", [organizer, created.id, player, JSON.stringify(await attesterSnapshot())]);
    await db.query("select set_code_tournament_strokes($1,$2,1,1,4)", [player, created.id]);
    await assert.rejects(db.query("select set_code_tournament_tee_sheet($1,$2,1,$3)", [organizer, created.id, JSON.stringify({ groups: [{ ...sheet.groups[0], hole: 2 }] })]), /cannot change after scoring/);
    for (let hole = 2; hole <= 18; hole++) await db.query("select set_code_tournament_strokes($1,$2,1,$3,4)", [player, created.id, hole]);
    const snapshot = async () => (await db.query<{ value: unknown }>("select get_code_tournament($1,$2) value", [player, created.id])).rows[0].value;
    const checked = (state: unknown) => db.query("select submit_code_tournament_card_checked($1,$2,1,$3,$4)", [player, created.id, organizer, JSON.stringify(state)]);
    await assert.rejects(checked(await snapshot()), /attester scores do not match/);
    for (let hole = 1; hole <= 18; hole++) await db.query("select set_code_tournament_attest($1,$2,1,$3,$4,4)", [organizer, created.id, player, hole]);
    const beforeChange = await snapshot();
    await db.query("select set_code_tournament_attest($1,$2,1,$3,1,5)", [organizer, created.id, player]);
    await assert.rejects(checked(beforeChange), /tournament changed/);
    await assert.rejects(checked(await snapshot()), /attester scores do not match/);
    await db.query("select set_code_tournament_attest($1,$2,1,$3,1,4)", [organizer, created.id, player]);
    await checked(await snapshot());
    await assert.rejects(db.query("update code_tournament_holes set strokes=5 where tournament_id=$1 and profile_id=$2 and hole=1", [created.id, player]), /already been submitted/);
    await assert.rejects(db.query("select set_code_tournament_attest($1,$2,1,$3,1,4)", [organizer, created.id, player]), /already been submitted/);
    await assert.rejects(db.query("select join_code_tournament($1,$2,$3)", [late, created.code, 0]), /cannot join/);
    await db.query("select join_code_tournament($1,$2,$3)", [player, created.code, 0]);
    await assert.rejects(db.query("select join_code_tournament($1,$2,$3)", [player, created.code, 3]), /handicaps cannot change/);
    await assert.rejects(db.query("delete from code_tournament_players where tournament_id=$1 and profile_id=$2", [created.id, player]), /cannot leave/);
    await db.query("select set_code_tournament_cut($1,$2,$3)", [organizer, created.id, JSON.stringify({ after: 1, kind: "top", value: 1 })]);
    await db.query("select set_code_tournament_strokes($1,$2,2,1,4)", [player, created.id]);
    await db.query("delete from code_tournament_holes where tournament_id=$1 and round=2", [created.id]);
    await assert.rejects(db.query("select set_code_tournament_cut($1,$2,$3)", [organizer, created.id, JSON.stringify({ after: 1, kind: "top", value: 2 })]), /cut cannot change/);
    await assert.rejects(db.query("select set_code_tournament_strokes($1,$2,1,1,4)", [organizer, created.id]), /Scores used for the cut/);
    await assert.rejects(db.query("select set_code_tournament_tee_sheet($1,$2,2,$3)", [organizer, created.id, JSON.stringify(sheet)]), /cannot change after scoring/);
    await db.query("delete from code_tournaments where id=$1", [created.id]);
  } finally { await db.close(); }
});
