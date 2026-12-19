import assert from "node:assert/strict";
import test from "node:test";
import { handleShotsGet, handleShotsPut, type RoundShotsDeps } from "./roundShotsApi";
import type { HoleShots } from "./golfGps/shots/model";

const hole = (over: Partial<HoleShots> = {}): HoleShots => ({
  hole: 3, tee: { lat: 33.8, lng: -116.4 }, pin: { lat: 33.802, lng: -116.402 },
  shots: [{ end: { lat: 33.801, lng: -116.401 }, lie: "fairway" }, { end: { lat: 33.802, lng: -116.402 }, lie: "green", holed: true }],
  ending: "holed", ...over,
});

/** Hand-made deps that record every call. */
function makeDeps(over: Partial<RoundShotsDeps> = {}) {
  const calls = { list: 0, save: [] as { profileId: string; hole: HoleShots }[] };
  const deps: RoundShotsDeps = {
    profileId: async () => "p1",
    roundVisible: async () => true,
    list: async () => { calls.list += 1; return []; },
    save: async (profileId, saved) => { calls.save.push({ profileId, hole: saved }); return "saved"; },
    ...over,
  };
  return { deps, calls };
}

test("signed out is 401 and nothing else is called", async () => {
  const { deps, calls } = makeDeps({ profileId: async () => null });
  for (const reply of [await handleShotsGet(deps), await handleShotsPut(deps, { hole: hole() })]) {
    assert.equal(reply.status, 401);
    assert.deepEqual(reply.body, { ok: false, error: "Sign in first." });
  }
  assert.equal(calls.list, 0);
  assert.equal(calls.save.length, 0);
});

test("a round the golfer cannot see is 404", async () => {
  const { deps, calls } = makeDeps({ roundVisible: async () => false });
  for (const reply of [await handleShotsGet(deps), await handleShotsPut(deps, { hole: hole() })]) {
    assert.equal(reply.status, 404);
    assert.deepEqual(reply.body, { ok: false, error: "We couldn't find that round." });
  }
  assert.equal(calls.list, 0);
  assert.equal(calls.save.length, 0);
});

test("GET lists my holes", async () => {
  const { deps } = makeDeps({ list: async () => [hole(), hole({ hole: 4 })] });
  const reply = await handleShotsGet(deps);
  assert.equal(reply.status, 200);
  assert.deepEqual(reply.body, { ok: true, holes: [hole(), hole({ hole: 4 })] });
});

test("PUT saves the parsed hole under the signed-in profile", async () => {
  const { deps, calls } = makeDeps();
  const reply = await handleShotsPut(deps, { hole: { ...hole(), extra: "dropped" }, profileId: "someone-else" });
  assert.equal(reply.status, 200);
  assert.deepEqual(reply.body, { ok: true });
  assert.equal(calls.save.length, 1);
  assert.equal(calls.save[0].profileId, "p1", "the body never chooses whose shots");
  assert.deepEqual(calls.save[0].hole, hole(), "built from parseHoleShots, unknown keys gone");
});

test("a body that fails parseHoleShots is 400 and save() is never called", async () => {
  const { deps, calls } = makeDeps();
  for (const raw of [null, "text", {}, { hole: null }, { hole: hole({ hole: 0 }) }, { hole: { ...hole(), shots: "x" } }, hole()]) {
    const reply = await handleShotsPut(deps, raw);
    assert.equal(reply.status, 400);
    assert.deepEqual(reply.body, { ok: false, error: "Those shots don't look right." });
  }
  assert.equal(calls.save.length, 0);
});

test("database answers map to 403, 404, 400 and 503", async () => {
  const cases = [
    ["forbidden", 403, "You're not scoring this round."],
    ["not_found", 404, "We couldn't find that round."],
    ["bad_input", 400, "Those shots don't look right."],
    ["not_set_up", 503, "GPS scoring isn't switched on yet."],
  ] as const;
  for (const [answer, status, error] of cases) {
    const { deps } = makeDeps({ save: async () => answer });
    assert.deepEqual(await handleShotsPut(deps, { hole: hole() }), { status, body: { ok: false, error } });
  }
});

test("GET not set up is 503", async () => {
  const { deps } = makeDeps({ list: async () => "not_set_up" });
  assert.deepEqual(await handleShotsGet(deps), { status: 503, body: { ok: false, error: "GPS scoring isn't switched on yet." } });
});

test("a dep that throws answers JSON 500, never a crash", async () => {
  const quiet = console.error;
  console.error = () => {};
  try {
    const load = { ok: false, error: "Couldn't load your shots. Try again." };
    const save = { ok: false, error: "Couldn't save your shots. Try again." };
    const who = makeDeps({ profileId: async () => { throw new Error("auth down"); } });
    assert.deepEqual(await handleShotsGet(who.deps), { status: 500, body: load });
    assert.deepEqual(await handleShotsPut(who.deps, { hole: hole() }), { status: 500, body: save });
    const visible = makeDeps({ roundVisible: async () => { throw new Error("db down"); } });
    assert.deepEqual(await handleShotsGet(visible.deps), { status: 500, body: load });
    assert.deepEqual(await handleShotsPut(visible.deps, { hole: hole() }), { status: 500, body: save });
    const rpc = makeDeps({ list: async () => { throw new Error("rpc failed"); }, save: async () => { throw new Error("rpc failed"); } });
    assert.deepEqual(await handleShotsGet(rpc.deps), { status: 500, body: load });
    assert.deepEqual(await handleShotsPut(rpc.deps, { hole: hole() }), { status: 500, body: save });
  } finally { console.error = quiet; }
});
