import { test } from "node:test";
import assert from "node:assert/strict";
import { at, holeOf, PIN } from "./golfGps/shots/fixtures";
import type { HoleShots } from "./golfGps/shots/model";
import { handleSimDelete, handleSimGet, handleSimPut, simRound, type GpsSimDeps, type SimRow } from "./gpsSimRoundApi";

const COURSE = "maroon:8d216375-78d5-4c7a-aaa2-a70a947c7834";
const played = (hole: number): HoleShots => ({ ...holeOf([{ end: at(240, 5), lie: "fairway", club: "Driver" }, { end: at(345, 2), lie: "green" }, { end: PIN, lie: "green", holed: true }]), hole, ending: "holed" });

/** A pretend database holding one row per profile. */
function store(profile: string | null = "me", setUp = true) {
  const rows = new Map<string, { courseRef: string; holes: Record<string, unknown>; updatedAt: string }>();
  const deps: GpsSimDeps = {
    profileId: async () => profile,
    read: async (id) => !setUp ? "not_set_up" : rows.get(id) ?? null,
    saveHole: async (id, courseRef, hole) => {
      if (!setUp) return "not_set_up";
      const had = rows.get(id);
      rows.set(id, { courseRef, holes: { ...(had?.courseRef === courseRef ? had.holes : {}), [String(hole.hole)]: hole }, updatedAt: "2026-12-20T00:00:00Z" });
      return "ok";
    },
    clear: async (id) => { if (!setUp) return "not_set_up"; rows.delete(id); return "ok"; },
  };
  return { deps, rows };
}

test("a hole sent from the phone is saved and read back, holes in order, the same hole replaced", async () => {
  const { deps } = store();
  assert.deepEqual((await handleSimGet(deps)).body, { ok: true, round: null });
  assert.equal((await handleSimPut(deps, { courseRef: COURSE, hole: played(2) })).status, 200);
  assert.equal((await handleSimPut(deps, { courseRef: COURSE, hole: played(1) })).status, 200);
  const again = { ...played(2), shots: [{ end: PIN, lie: "green" as const, holed: true }] };
  assert.equal((await handleSimPut(deps, { courseRef: COURSE, hole: again })).status, 200);
  const round = (await handleSimGet(deps)).body.round as { courseRef: string; holes: HoleShots[] };
  assert.equal(round.courseRef, COURSE);
  assert.deepEqual(round.holes.map((h) => [h.hole, h.shots.length]), [[1, 3], [2, 1]]);
});

test("another course starts the round over; clearing empties it", async () => {
  const { deps } = store();
  await handleSimPut(deps, { courseRef: COURSE, hole: played(1) });
  await handleSimPut(deps, { courseRef: "simulator-gps-course", hole: played(5) });
  const round = (await handleSimGet(deps)).body.round as { courseRef: string; holes: HoleShots[] };
  assert.deepEqual([round.courseRef, round.holes.map((h) => h.hole)], ["simulator-gps-course", [5]]);
  assert.equal((await handleSimDelete(deps)).status, 200);
  assert.equal((await handleSimGet(deps)).body.round, null);
});

test("signed out, bad input and a server that is not set up are all answered, never stored", async () => {
  const out = store(null);
  assert.deepEqual([(await handleSimGet(out.deps)).status, (await handleSimPut(out.deps, { courseRef: COURSE, hole: played(1) })).status, (await handleSimDelete(out.deps)).status], [401, 401, 401]);
  const { deps, rows } = store();
  assert.equal((await handleSimPut(deps, { courseRef: "", hole: played(1) })).status, 400);
  assert.equal((await handleSimPut(deps, { courseRef: COURSE, hole: { hole: 1, shots: "x" } })).status, 400);
  assert.equal((await handleSimPut(deps, null)).status, 400);
  assert.equal(rows.size, 0);
  const off = store("me", false);
  for (const reply of [await handleSimGet(off.deps), await handleSimPut(off.deps, { courseRef: COURSE, hole: played(1) }), await handleSimDelete(off.deps)]) {
    assert.deepEqual([reply.status, reply.body.code], [503, "not_set_up"]);
  }
});

test("a stored row is checked again when read: holes under the wrong key or unreadable are left out", () => {
  const row: SimRow = { courseRef: COURSE, updatedAt: "t", holes: { "1": played(1), "3": played(4), "5": { nonsense: true }, "7": played(7) } };
  assert.deepEqual(simRound(row)?.holes.map((h) => h.hole), [1, 7]);
  assert.equal(simRound({ courseRef: 7, holes: {}, updatedAt: "t" }), null);
  assert.equal(simRound({ courseRef: COURSE, holes: [], updatedAt: "t" }), null);
});
