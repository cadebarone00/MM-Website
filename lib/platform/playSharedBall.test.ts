import { test } from "node:test";
import assert from "node:assert/strict";
import { ballAttestPairs, playBallSides, savedSideStrokes, withSideHoles } from "./playSharedBall.ts";
import { handOver, saveSideScore } from "./playSharedBallActions.ts";
import { attestCheck } from "./playAttest.ts";
import type { PersonalRoundSetup } from "./personalRound.ts";
import { orderPeople, roundGameView, roundPeople } from "./roundBoard.ts";
import { sideCard } from "./sharedRoundCards.ts";
import type { SharedRound } from "./sharedRoundTypes.ts";
import { database, profile, sqlFile } from "./testDatabase.ts";

const PAR = Array.from({ length: 18 }, () => 4);
const setup = (part: Partial<PersonalRoundSetup> = {}) => ({ course: { ref: "c", name: "C", place: "", par: PAR, tees: [] }, tee: null, holes: "18", stats: true, countForHandicap: true, datePlayed: "2026-12-30", players: [],
  scoring: "everyone", game: { id: "alternate", net: false, teams: [0, 0, 1, 1] }, ...part }) as unknown as PersonalRoundSetup;
const round = (ids: string[], part: Partial<PersonalRoundSetup> = {}): SharedRound => ({ id: "r", host: ids[0], status: "live", setup: setup(part), startedAt: "", holes: [], guestHoles: [], picks: [], attestHoles: [],
  players: ids.map((id, position) => ({ profileId: id, name: id, position, status: "joined", submittedAt: null })) }) as unknown as SharedRound;

test("sides follow the teams; own ball games, and rounds that switched from one, keep a card each", () => {
  assert.deepEqual(playBallSides(round(["a", "b", "c", "d"]))!.map((s) => [s.id, s.players.length, s.editorId]), [["a", 2, "a"], ["c", 2, "c"]]);
  const crossed = round(["a", "b", "c", "d"], { game: { id: "scramble", net: false, teams: [0, 1, 0, 1] } as never });
  assert.deepEqual(playBallSides(crossed)!.map((s) => s.players.map((p) => p.id)), [["a", "c"], ["b", "d"]]);
  assert.deepEqual(playBallSides(round(["a", "b", "c", "d"], { scoring: "keeper" as never }))!.map((s) => [s.editorId, s.rowId]), [["a", "a"], ["a", "c"]], "a scorekeeper enters both");
  assert.equal(playBallSides(round(["a", "b"], { game: { id: "skins" } as never })), null);
  assert.equal(playBallSides(round(["a", "b"], { game: undefined })), null);
});

test("guests: an all-guest side is the host's to keep, and attesting needs an app player on both sides", () => {
  const sides = playBallSides(round(["a", "b"], { guests: [{ id: "g0", name: "Rob" }, { id: "g1", name: "Max" }] as never }))!;
  assert.deepEqual(sides.map((s) => [s.id, s.editorId, s.rowId]), [["a", "a", "a"], ["g0", "a", "g0"]]);
  assert.deepEqual(ballAttestPairs(sides, [["a", "b"]]), []);
  assert.deepEqual(ballAttestPairs(playBallSides(round(["a", "b", "c", "d"]))!, [["a", "d"], ["b", "c"]]), [["a", "c"]]);
});

test("REAL database: one player enters, both partners get it, 5s beat 6s 90 to 108, Hand Over, attesting", async () => {
  const db = await database();
  try {
    for (const f of ["shared_rounds.sql", "shared_round_scorekeeper.sql", "shared_round_delete.sql", "shared_round_one_live.sql", "shared_round_own_scores.sql", "shared_round_attest.sql"]) await db.exec(sqlFile(f));
    const ids: string[] = []; for (const name of ["cam", "drew", "cade", "jake"]) ids.push(await profile(db, name));
    const [cam, drew, cade, jake] = ids;
    const id = (await db.query<{ id: string }>("select create_shared_round($1, $2, $3) as id", [cam, JSON.stringify(setup({ attestPairs: [[cam, cade]] })), [drew, cade, jake]])).rows[0].id;
    for (const who of [drew, cade, jake]) await db.query("select answer_shared_round_invite($1, $2, true)", [who, id]);
    const run = async (sql: string, args: unknown[]) => { try { await db.query(sql, args); return { ok: true as const, value: null }; } catch (e) { return { ok: false as const, code: "refused" as const, message: (e as Error).message }; } };
    const saves = {
      setSharedStrokes: (me: string, r: string, p: string, h: number, s: number | null) => run("select set_shared_round_strokes($1,$2,$3,$4,$5)", [me, r, p, h, s]),
      setGuestStrokes: (me: string, r: string, g: string, h: number, s: number | null) => run("select set_shared_round_guest_strokes($1,$2,$3,$4,$5)", [me, r, g, h, s]),
      setAttestStrokes: (me: string, r: string, p: string, h: number, s: number | null) => run("select set_shared_round_attest($1,$2,$3,$4,$5)", [me, r, p, h, s]),
      updateSharedRound: (host: string, r: string, next: PersonalRoundSetup | null, end: boolean) => run("select update_shared_round($1,$2,$3,$4)", [host, r, JSON.stringify(next), end]),
    };
    const load = async () => (await db.query<{ r: SharedRound }>("select get_shared_round($1,$2) as r", [cam, id])).rows[0].r;
    const enter = async (me: string, player: string, hole: number, strokes: number, action: "strokes" | "attest" = "strokes") => { const now = await load(); return saveSideScore(saves, me, now, playBallSides(now)!, { action, player, hole, strokes }); };
    for (let h = 1; h <= 18; h++) { assert.ok((await enter(cam, cam, h, 5)).ok); assert.ok((await enter(cade, cade, h, 6)).ok); }
    const refusal = async (r: Promise<{ ok: boolean; message?: string }>, words: RegExp) => { const x = await r; assert.equal(x.ok, false); assert.match(x.message ?? "", words); };
    await refusal(enter(drew, drew, 1, 4), /Someone else is keeping/);
    await refusal(enter(cam, drew, 1, 4), /shares one score/); // an older app sending the untouched partner's par
    let now = await load(), sides = playBallSides(now)!;
    assert.deepEqual(ids.map((p) => now.holes.filter((h) => h.profileId === p).reduce((t, h) => t + h.strokes!, 0)), [90, 90, 108, 108]);
    const people = orderPeople(roundPeople(now, cam), undefined), view = roundGameView(now.setup, people, PAR.map(() => ({})));
    assert.deepEqual(view.teamRows!.map((r) => r.strokes.reduce<number>((t, s) => t + (s ?? 0), 0)).sort((x, y) => x - y), [90, 108]);
    // Attesting, side against side.
    const check = (side: number) => attestCheck(withSideHoles(now, sides), sides[side].id, savedSideStrokes(now, sides[side]))!;
    assert.equal(check(0).missing.length, 18);
    for (let h = 1; h <= 18; h++) { assert.ok((await enter(cam, cade, h, 6, "attest")).ok); assert.ok((await enter(cade, cam, h, h === 4 ? 4 : 5, "attest")).ok); }
    await refusal(enter(drew, cade, 1, 6, "attest"), /Someone else/);
    now = await load(); assert.deepEqual(check(0).mismatched, [4]);
    // Hand Over: scores stay, and the first player can only look now.
    await refusal(handOver(saves, cade, now, sides, cam, drew), /Only your side/);
    await refusal(handOver(saves, cam, now, sides, cam, cade), /on that side/);
    assert.ok((await handOver(saves, drew, now, sides, cam, drew)).ok);
    await refusal(enter(cam, cam, 4, 4), /Someone else is keeping/);
    assert.ok((await enter(drew, drew, 4, 4)).ok);
    now = await load(); sides = playBallSides(now)!;
    assert.equal(sides[0].id, cam, "the side keeps its name, so the other side's copies still line up");
    assert.deepEqual([check(0).missing, check(0).mismatched, savedSideStrokes(now, sides[0])[3]], [[], [], 4]);
    // The saved card: the side's score, no stats.
    const card = sideCard(now.setup, savedSideStrokes(now, sides[0]))!;
    assert.equal(card.strokes.reduce((a, b) => a + b, 0), 89);
    assert.ok(card.putts.every((p) => p === null));
  } finally { await db.close(); }
});
