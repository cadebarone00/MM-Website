import test from "node:test";
import assert from "node:assert/strict";
import { BOARD_KINDS, BOARD_STAGES, sampleLiveBoard, type BoardStage } from "../dev/sampleLiveBoard";
import { teamPoints } from "./teamPoints";
import { engineTeamStrokes } from "./tripResults/preview";

const trip = (kind: (typeof BOARD_KINDS)[number], stage: BoardStage) => { const v = sampleLiveBoard(kind, stage, "2026-12-31"); assert.equal(v.kind, "trip"); return (v as Extract<typeof v, { kind: "trip" }>).trip; };

test("pairs and counting boards ride along only for trips that play them", () => {
  for (const stage of Object.keys(BOARD_STAGES) as BoardStage[]) {
    for (const kind of ["both", "indi", "team", "strokes"] as const) assert.equal(trip(kind, stage).boards?.pairs, undefined);
    for (const kind of ["pairs", "pairs-score"] as const) {
      const pairs = trip(kind, stage).boards?.pairs;
      assert.equal(pairs?.mode, kind === "pairs" ? "match" : "score"); assert.ok(pairs!.rows.length >= 2);
    }
    assert.ok(trip("counting", stage).boards!.counting!.length > 0);
  }
});

test("counting rounds count the same number on both teams, and only a full round pays", () => {
  for (const r of trip("counting", "live").boards!.counting!) for (const t of r.result.teams) assert.ok(t.players.filter((p) => p.counted).length <= r.count);
  const before = trip("counting", "before").boards!.counting!;
  assert.ok(before.every((r) => !r.result.final && r.result.points[0] + r.result.points[1] === 0));
});

test("RETAIN is sent only when the trip retains, and strokes trips carry team strokes", () => {
  assert.equal(trip("team", "live").setup.values.teamTieBreaker, "retain");
  assert.equal(trip("both", "live").setup.values.teamTieBreaker, undefined);
  assert.ok(teamPoints(trip("team", "live").match!)!.available > 0);
  assert.ok(engineTeamStrokes(trip("strokes", "live").match!, { by: "counting", count: 4 }));
});

test("no real ids, tee times or handicap strokes in the boards", () => {
  for (const kind of BOARD_KINDS) {
    const text = JSON.stringify(trip(kind, "live").boards ?? {});
    assert.doesNotMatch(text, /[0-9a-f]{8}-[0-9a-f]{4}-/i); assert.doesNotMatch(text, /received|teeTime|handicap/i);
  }
});
