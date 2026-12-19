import assert from "node:assert/strict";
import test from "node:test";
import { handleMarkerChange, handleMarkerSet, handleMarkersGet, type MarkerSaveResult, type RoundMarkersDeps } from "./roundMarkersApi";
import type { HoleMarker } from "./golfGps/shots/markers";

const COURSE = { lat: 33.8, lng: -116.4 };
const NEAR = { lat: 33.801, lng: -116.401 };
const marker = (over: Partial<HoleMarker> = {}): HoleMarker => ({
  id: "m1", hole: 3, kind: "pin", point: NEAR, shared: true, setBy: { profileId: "p1", name: "Cade" }, setAt: "2026-12-19T10:00:00Z", revision: 1, ...over,
});

/** Hand-made deps that record every call. */
function makeDeps(over: Partial<RoundMarkersDeps> = {}) {
  const calls = { list: 0, set: 0, change: 0, signal: 0, pushSet: 0 };
  const deps: RoundMarkersDeps = {
    profileId: async () => "p1",
    course: async () => ({ gpsScoringReady: true, location: COURSE }),
    list: async () => { calls.list += 1; return []; },
    set: async () => { calls.set += 1; return { status: "saved", marker: marker() }; },
    change: async () => { calls.change += 1; return { status: "changed", marker: marker({ revision: 2 }) }; },
    signal: () => { calls.signal += 1; },
    pushSet: () => { calls.pushSet += 1; },
    ...over,
  };
  return { deps, calls };
}
const body = { hole: 3, kind: "pin", lat: NEAR.lat, lng: NEAR.lng, shared: true };
const change = { lat: NEAR.lat, lng: NEAR.lng, expectedRevision: 1 };

test("signed out is 401 and nothing else is called", async () => {
  const { deps, calls } = makeDeps({ profileId: async () => null });
  for (const reply of [await handleMarkersGet(deps), await handleMarkerSet(deps, body), await handleMarkerChange(deps, "m1", change)]) {
    assert.equal(reply.status, 401);
    assert.deepEqual(reply.body, { ok: false, error: "Sign in first." });
  }
  assert.deepEqual(calls, { list: 0, set: 0, change: 0, signal: 0, pushSet: 0 });
});

test("a round the viewer cannot see is 404", async () => {
  const { deps, calls } = makeDeps({ course: async () => null });
  const reply = await handleMarkersGet(deps);
  assert.equal(reply.status, 404);
  assert.deepEqual(reply.body, { ok: false, error: "We couldn't find that round." });
  assert.equal(calls.list, 0);
});

test("a round on a course that is not ready is 409", async () => {
  const { deps, calls } = makeDeps({ course: async () => ({ gpsScoringReady: false, location: COURSE }) });
  for (const reply of [await handleMarkersGet(deps), await handleMarkerSet(deps, body), await handleMarkerChange(deps, "m1", change)]) {
    assert.equal(reply.status, 409);
    assert.deepEqual(reply.body, { ok: false, error: "GPS scoring isn't available on this course yet." });
  }
  assert.deepEqual(calls, { list: 0, set: 0, change: 0, signal: 0, pushSet: 0 });
});

test("a bad body is 400 and set() is never called", async () => {
  const { deps, calls } = makeDeps();
  for (const raw of [{ ...body, hole: 0 }, { ...body, kind: "flag" }, { ...body, shared: "yes" }, null, "text"]) {
    const reply = await handleMarkerSet(deps, raw);
    assert.equal(reply.status, 400);
    assert.deepEqual(reply.body, { ok: false, error: "That spot isn't on this course." });
  }
  assert.equal((await handleMarkerChange(deps, "m1", { ...change, expectedRevision: 0 })).status, 400);
  assert.equal((await handleMarkerChange(deps, "m1", { lat: "x", lng: 1, expectedRevision: 1 })).status, 400);
  assert.equal(calls.set, 0);
  assert.equal(calls.change, 0);
});

test("a marker on the wrong continent is 400", async () => {
  const { deps, calls } = makeDeps();
  const far = [{ lat: 40, lng: -74 }, { lat: 0, lng: 0 }, { lat: NaN, lng: -116.4 }, { lat: -116.4, lng: 33.8 }];
  for (const spot of far) {
    assert.equal((await handleMarkerSet(deps, { ...body, ...spot })).status, 400);
    assert.equal((await handleMarkerChange(deps, "m1", { ...change, ...spot })).status, 400);
  }
  assert.equal(calls.set, 0);
  assert.equal(calls.change, 0);
});

test("a shared save signals once and pushes once", async () => {
  const { deps, calls } = makeDeps();
  const reply = await handleMarkerSet(deps, body);
  assert.equal(reply.status, 200);
  assert.deepEqual(reply.body, { ok: true, status: "saved", marker: marker() });
  assert.equal(calls.signal, 1);
  assert.equal(calls.pushSet, 1);
});

test("a save that lost the race does not signal or push", async () => {
  const theirs = marker({ setBy: { profileId: "p2", name: "Cam" } });
  const { deps, calls } = makeDeps({ set: async () => ({ status: "already_set", marker: theirs }) });
  const reply = await handleMarkerSet(deps, body);
  const out = reply.body as { ok: boolean; status: string; marker: HoleMarker };
  assert.equal(reply.status, 200);
  assert.equal(out.status, "already_set");
  assert.equal(out.marker.setBy.name, "Cam");
  assert.equal(calls.signal, 0);
  assert.equal(calls.pushSet, 0);
});

test("a personal save does not signal or push", async () => {
  const { deps, calls } = makeDeps({ set: async () => ({ status: "saved", marker: marker({ shared: false }) }) });
  const reply = await handleMarkerSet(deps, { ...body, shared: false });
  assert.equal(reply.status, 200);
  assert.equal(calls.signal, 0);
  assert.equal(calls.pushSet, 0);
});

test("a change signals but does not push 'set'", async () => {
  const { deps, calls } = makeDeps();
  const reply = await handleMarkerChange(deps, "m1", change);
  assert.equal(reply.status, 200);
  assert.equal((reply.body as { status: string }).status, "changed");
  assert.equal(calls.signal, 1);
  assert.equal(calls.pushSet, 0);
});

test("a stale change does not signal", async () => {
  const { deps, calls } = makeDeps({ change: async () => ({ status: "stale", marker: marker({ revision: 3 }) }) });
  const reply = await handleMarkerChange(deps, "m1", change);
  assert.equal(reply.status, 200);
  assert.equal((reply.body as { status: string }).status, "stale");
  assert.equal(calls.signal, 0);
  assert.equal(calls.pushSet, 0);
});

test("forbidden is 403 with no signal and no push", async () => {
  const refuse = async (): Promise<MarkerSaveResult> => ({ status: "forbidden" });
  const { deps, calls } = makeDeps({ set: refuse, change: refuse });
  for (const reply of [await handleMarkerSet(deps, body), await handleMarkerChange(deps, "m1", change)]) {
    assert.equal(reply.status, 403);
    assert.deepEqual(reply.body, { ok: false, error: "Only a pin setter can set this." });
  }
  assert.equal(calls.signal, 0);
  assert.equal(calls.pushSet, 0);
});

test("not set up is 503 on GET, POST and PUT", async () => {
  const off = async (): Promise<MarkerSaveResult> => ({ status: "not_set_up" });
  const { deps } = makeDeps({ list: async () => "not_set_up", set: off, change: off });
  for (const reply of [await handleMarkersGet(deps), await handleMarkerSet(deps, body), await handleMarkerChange(deps, "m1", change)]) {
    assert.equal(reply.status, 503);
    assert.deepEqual(reply.body, { ok: false, error: "Tees and pins aren't switched on yet." });
  }
});

test("not found and bad input from the database map to 404 and 400", async () => {
  const gone = makeDeps({ set: async () => ({ status: "not_found" }) });
  assert.equal((await handleMarkerSet(gone.deps, body)).status, 404);
  const bad = makeDeps({ change: async () => ({ status: "bad_input" }) });
  assert.equal((await handleMarkerChange(bad.deps, "m1", change)).status, 400);
});

test("GET lists the markers", async () => {
  const { deps } = makeDeps({ list: async () => [marker()] });
  const reply = await handleMarkersGet(deps);
  assert.equal(reply.status, 200);
  assert.deepEqual(reply.body, { ok: true, markers: [marker()] });
});

test("a throwing signal or push never fails the save", async () => {
  const { deps } = makeDeps({ signal: () => { throw new Error("signal down"); }, pushSet: () => { throw new Error("push down"); } });
  const reply = await handleMarkerSet(deps, body);
  assert.equal(reply.status, 200);
  assert.equal((reply.body as { status: string }).status, "saved");
  const changed = await handleMarkerChange(deps, "m1", change);
  assert.equal(changed.status, 200);
});

test("a dep that throws answers JSON 500, never a crash", async () => {
  const quiet = console.error;
  console.error = () => {};
  try {
    const course = makeDeps({ course: async () => { throw new Error("db down"); } });
    const got = await handleMarkersGet(course.deps);
    assert.equal(got.status, 500);
    assert.deepEqual(got.body, { ok: false, error: "Couldn't load tees and pins. Try again." });
    const saveBody = { ok: false, error: "Couldn't save that. Try again." };
    assert.deepEqual(await handleMarkerSet(course.deps, body), { status: 500, body: saveBody });
    assert.deepEqual(await handleMarkerChange(course.deps, "m1", change), { status: 500, body: saveBody });

    const set = makeDeps({ set: async () => { throw new Error("rpc failed"); }, change: async () => { throw new Error("rpc failed"); } });
    assert.deepEqual(await handleMarkerSet(set.deps, body), { status: 500, body: saveBody });
    assert.deepEqual(await handleMarkerChange(set.deps, "m1", change), { status: 500, body: saveBody });
    assert.equal(set.calls.signal, 0);

    const list = makeDeps({ list: async () => { throw new Error("rpc failed"); } });
    const listed = await handleMarkersGet(list.deps);
    assert.equal(listed.status, 500);
    assert.deepEqual(listed.body, { ok: false, error: "Couldn't load tees and pins. Try again." });
  } finally { console.error = quiet; }
});
