import assert from "node:assert/strict";
import test from "node:test";
import { handleReplayGet, REPLAY_ROWS, type ReplayRow, type RoundReplayDeps } from "./roundReplayApi";
import type { HoleShots } from "./golfGps/shots/model";

const TEE = { lat: 33.8032, lng: -116.4331 };
const NEAR = "33.80321,-116.43311";

const hole = (over: Partial<HoleShots> = {}): HoleShots => ({
  hole: 18, tee: TEE, pin: { lat: 33.7999, lng: -116.4329 },
  shots: [{ end: { lat: 33.8012, lng: -116.4332 }, lie: "fairway", club: "Driver", apexFeet: 90, curve: -0.3 },
    { end: { lat: 33.7999, lng: -116.4329 }, lie: "green", holed: true }],
  ending: "holed", ...over,
});
const row = (shots: unknown, over: Partial<ReplayRow> = {}): ReplayRow => ({ roundId: "r1", updatedAt: "2026-12-20T18:30:00.000Z", shots, ...over });

function makeDeps(over: Partial<RoundReplayDeps> = {}, rows: ReplayRow[] = []) {
  const calls: { profileId: string; hole: number; limit: number }[] = [];
  const deps: RoundReplayDeps = {
    profileId: async () => "p1",
    latestShots: async (profileId, holeNumber, limit) => { calls.push({ profileId, hole: holeNumber, limit }); return rows; },
    ...over,
  };
  return { deps, calls };
}
const query = (text: string) => new URLSearchParams(text);

test("signed out is 401 and the database is never read", async () => {
  const { deps, calls } = makeDeps({ profileId: async () => null });
  const reply = await handleReplayGet(deps, query(`hole=18&near=${NEAR}`));
  assert.equal(reply.status, 401);
  assert.deepEqual(reply.body, { ok: false, error: "Sign in first." });
  assert.equal(calls.length, 0);
});

test("a hole that is not 1 to 18 is 400", async () => {
  for (const text of ["near=" + NEAR, "hole=0&near=" + NEAR, "hole=19&near=" + NEAR, "hole=1.5&near=" + NEAR, "hole=abc&near=" + NEAR, "hole=&near=" + NEAR]) {
    const { deps, calls } = makeDeps();
    const reply = await handleReplayGet(deps, query(text));
    assert.equal(reply.status, 400, text);
    assert.deepEqual(reply.body, { ok: false, error: "Pick a hole from 1 to 18." });
    assert.equal(calls.length, 0);
  }
});

test("a missing or broken near spot is 400", async () => {
  for (const near of ["", "abc", "33.8", "91,-116.4", "33.8,-181", "33.8,-116.4,1", "0,0", "33.8,x", "NaN,1"]) {
    const { deps, calls } = makeDeps();
    const reply = await handleReplayGet(deps, query(`hole=18&near=${near}`));
    assert.equal(reply.status, 400, near);
    assert.deepEqual(reply.body, { ok: false, error: "Send a spot near the course." });
    assert.equal(calls.length, 0);
  }
  const { deps } = makeDeps();
  assert.equal((await handleReplayGet(deps, query("hole=18"))).status, 400);
});

test("reads only the signed-in golfer's rows for that hole, at most 10", async () => {
  const { deps, calls } = makeDeps({}, [row(hole())]);
  await handleReplayGet(deps, query(`hole=18&near=${NEAR}&profile=someone-else`));
  assert.deepEqual(calls, [{ profileId: "p1", hole: 18, limit: REPLAY_ROWS }]);
  assert.equal(REPLAY_ROWS, 10);
});

test("nothing saved answers replay null", async () => {
  const { deps } = makeDeps({}, []);
  const reply = await handleReplayGet(deps, query(`hole=18&near=${NEAR}`));
  assert.equal(reply.status, 200);
  assert.deepEqual(reply.body, { ok: true, replay: null });
});

test("the newest row that parses and is near the course is the replay", async () => {
  const good = hole();
  const { deps } = makeDeps({}, [row(good, { roundId: "r9", updatedAt: "2026-12-20T19:00:00.000Z" }), row(hole({ ending: "holed", shots: [] }), { roundId: "r8" })]);
  const reply = await handleReplayGet(deps, query(`hole=18&near=${NEAR}`));
  assert.equal(reply.status, 200);
  assert.deepEqual(reply.body, { ok: true, replay: { hole: good, updatedAt: "2026-12-20T19:00:00.000Z", roundId: "r9" } });
});

test("rows failing the parser, another hole, too far away or with a broken id / time are skipped", async () => {
  const far = hole({ tee: { lat: 33.82, lng: -116.4331 } }); // about 1.9 km north
  const rows = [
    row({ hole: 18, tee: TEE }),                              // fails parseHoleShots
    row("not an object"),
    row(hole({ hole: 17 })),                                  // another hole
    row(far),
    row(hole(), { roundId: 5 }),
    row(hole(), { updatedAt: null }),
    row(hole(), { roundId: "r3" }),
  ];
  const { deps } = makeDeps({}, rows);
  const reply = await handleReplayGet(deps, query(`hole=18&near=${NEAR}`));
  assert.equal(reply.status, 200);
  assert.equal((reply.body as { replay: { roundId: string } }).replay.roundId, "r3");
});

test("every row skipped answers replay null", async () => {
  const { deps } = makeDeps({}, [row(hole({ tee: { lat: 33.82, lng: -116.4331 } })), row(null)]);
  const reply = await handleReplayGet(deps, query(`hole=18&near=${NEAR}`));
  assert.deepEqual(reply.body, { ok: true, replay: null });
});

test("a tee just inside 1500 m counts, just outside does not", async () => {
  // 0.0134 degrees of latitude is about 1490 m; 0.0136 about 1512 m.
  const inside = hole({ tee: { lat: 33.80321 + 0.0134, lng: -116.43311 } });
  const outside = hole({ tee: { lat: 33.80321 + 0.0136, lng: -116.43311 } });
  assert.notEqual((await handleReplayGet(makeDeps({}, [row(inside)]).deps, query(`hole=18&near=${NEAR}`))).body, null);
  assert.deepEqual((await handleReplayGet(makeDeps({}, [row(inside)]).deps, query(`hole=18&near=${NEAR}`))).body, { ok: true, replay: { hole: inside, updatedAt: "2026-12-20T18:30:00.000Z", roundId: "r1" } });
  assert.deepEqual((await handleReplayGet(makeDeps({}, [row(outside)]).deps, query(`hole=18&near=${NEAR}`))).body, { ok: true, replay: null });
});

test("a table that is not installed is 503, any other failure 500, both JSON", async () => {
  const missing = await handleReplayGet(makeDeps({ latestShots: async () => "not_set_up" }).deps, query(`hole=18&near=${NEAR}`));
  assert.equal(missing.status, 503);
  assert.deepEqual(missing.body, { ok: false, error: "Couldn't load your shots. Try again." });
  const original = console.error;
  console.error = () => {};
  try {
    const broken = await handleReplayGet(makeDeps({ latestShots: async () => { throw new Error("db down"); } }).deps, query(`hole=18&near=${NEAR}`));
    assert.equal(broken.status, 500);
    assert.deepEqual(broken.body, { ok: false, error: "Couldn't load your shots. Try again." });
    const noLogin = await handleReplayGet(makeDeps({ profileId: async () => { throw new Error("auth down"); } }).deps, query(`hole=18&near=${NEAR}`));
    assert.equal(noLogin.status, 500);
  } finally { console.error = original; }
});
