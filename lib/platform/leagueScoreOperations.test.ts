import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { database, profile, sqlFile } from "./testDatabase.ts";

test("League score operations reject stale writes, preserve retries, and track older clients", async () => {
  const db = await database();
  try {
    await db.exec(sqlFile("leagues.sql")); await db.exec(sqlFile("league_score_operations.sql")); await db.exec(sqlFile("league_score_operations.sql"));
    const scorer = await profile(db, "scorekeeper"), player = await profile(db, "golfer"), outsider = await profile(db, "outsider");
    const course = { name: "Test", par: Array(18).fill(4) };
    const made = (await db.query<{ r: { id: string; code: string } }>("select create_league($1, 'League', $2::jsonb, '2026-11-01', 'Gross', true, 5) r", [scorer, JSON.stringify(course)])).rows[0].r;
    await db.query("select join_league($1, $2, 10)", [player, made.code]);
    await db.query("select set_league_groups($1, $2, $3::jsonb)", [scorer, made.id, JSON.stringify([{ time: "08:00", hole: 1, scorer, players: [scorer, player] }])]);
    const call = async (actor: string, hole: number, strokes: number | null, base: number, op: string) => (await db.query<{ r: { status: string; version: number; strokes?: number | null } }>("select apply_league_score_operation($1,$2,$3,$4,$5,$6,$7) r", [actor, made.id, player, hole, strokes, base, op])).rows[0].r;
    await assert.rejects(db.query("select get_league_score_versions($1,$2)", [outsider, made.id]), /not in this league/);
    assert.deepEqual((await db.query<{ r: unknown[] }>("select get_league_score_versions($1,$2) r", [player, made.id])).rows[0].r, []);
    await assert.rejects(call(player, 1, 4, 0, randomUUID()), /scorer/);
    const firstId = randomUUID();
    const first = await call(scorer, 1, 4, 0, firstId); assert.equal(first.status, "applied");
    const versions = (await db.query<{ r: { player: string; hole: number; version: number; strokes: number }[] }>("select get_league_score_versions($1,$2) r", [player, made.id])).rows[0].r;
    assert.deepEqual(versions, [{ player, hole: 1, version: first.version, strokes: 4 }]);
    assert.deepEqual(await call(scorer, 1, 4, 0, firstId), { status: "duplicate", version: first.version });
    await assert.rejects(call(scorer, 1, 5, 0, firstId), /different data/);
    const stale = await call(scorer, 1, 5, 0, randomUUID()); assert.equal(stale.status, "conflict"); assert.equal(stale.strokes, 4);
    await assert.rejects(call(outsider, 1, 6, first.version, randomUUID()), /not in this league/);
    await db.query("select set_league_strokes($1,$2,$3,1,6)", [scorer, made.id, player]);
    const changed = await call(scorer, 1, 5, first.version, randomUUID()); assert.equal(changed.status, "conflict"); assert.equal(changed.strokes, 6);
    const cleared = await call(scorer, 1, null, changed.version, randomUUID()); assert.equal(cleared.status, "applied");
    const afterClear = await call(scorer, 1, 4, changed.version, randomUUID()); assert.equal(afterClear.status, "conflict"); assert.equal(afterClear.strokes, null);
    for (const who of [scorer, player]) for (let hole = 1; hole <= 18; hole++) await db.query("select set_league_strokes($1,$2,$3,$4,4)", [scorer, made.id, who, hole]);
    await db.query("select submit_league_group($1,$2,1)", [scorer, made.id]);
    assert.deepEqual(await call(scorer, 1, 4, 0, firstId), { status: "duplicate", version: first.version });
    await assert.rejects(call(scorer, 1, 5, afterClear.version, randomUUID()), /submitted/);
    await db.query("delete from leagues where id = $1", [made.id]);
  } finally { await db.close(); }
});
