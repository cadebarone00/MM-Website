import { test } from "node:test";
import assert from "node:assert/strict";
import type { GolfMatchPreview } from "@/lib/platform/golfTripPreviewFixture";
import { liveActivityFromMatch, thruHoles, toPar } from "./liveActivityFromMatch.ts";

const golfer = (name: string, thru = "Thru 9") => ({ name, thru });
/** A preview the way the results engine fills it: both standings on the pairing, "Thru 9" / "−3" labels, the engine's team score. */
const preview = (over: Partial<GolfMatchPreview> = {}): GolfMatchPreview => ({
  round: 2, course: "Stadium", par: Array(18).fill(4), sides: [{ name: "Green" }, { name: "Gold" }],
  leaderboard: [{ position: "1", golfer: golfer("Cade"), total: "−3", today: "−2", thru: "Thru 9", holes: [] }, { position: "2", golfer: golfer("Nick"), total: "+1", today: "E", thru: "Thru 9", holes: [] }],
  matches: [{ round: 2, left: golfer("Cade"), right: golfer("Nick"), gross: { leader: null, up: 0 }, net: { leader: "right", up: 2 } }],
  teamResult: { by: "points", won: [5, 3], projected: [5, 4], available: 16, strokes: null, counted: null, byRound: [], toWin: 8.5, retain: 8 },
  ...over,
}) as unknown as GolfMatchPreview;
const input = (match: GolfMatchPreview, me = "Cade") => ({ tripId: "t", tripName: "Trip", match, setup: {}, structure: { individual: true, team: true }, me,
  state: "live" as const, teeTime: null, nextCourse: null, updatedAt: "2027-01-06T20:00:00Z" });

test("the engine's labels are read as numbers: 'Thru 9', 'F', '−3' (a real minus sign), 'E'", () => {
  assert.deepEqual([thruHoles("Thru 9"), thruHoles("9"), thruHoles("F"), thruHoles("—"), thruHoles(undefined), thruHoles("Thru 18")], [9, 9, 18, 0, 0, 18]);
  assert.deepEqual([toPar("−3"), toPar("-3"), toPar("+2"), toPar("E"), toPar("—"), toPar(undefined)], [-3, -3, 2, 0, 0, 0]);
  const live = liveActivityFromMatch(input(preview()));
  assert.deepEqual([live.toPar, live.thru], [-2, 9]);
  assert.equal(live.leaderboard?.[0].toPar, -3);
});

test("a net round shows the net standing, not the gross one", () => {
  const net = liveActivityFromMatch(input(preview({ scoring: "Net" })));
  assert.equal(net.match?.status, "2 DN");
  const both = liveActivityFromMatch(input(preview({ scoring: "Both" })));
  assert.equal(both.match?.status, "2 DN"); // Both: net decides the points, so net is the standing
  // A Gross round: the engine gives only a gross standing.
  const gross = liveActivityFromMatch(input(preview({ scoring: "Gross", matches: [{ round: 2, left: golfer("Cade"), right: golfer("Nick"), gross: { leader: null, up: 0 } }] as never })));
  assert.equal(gross.match?.status, "AS");
  assert.equal(liveActivityFromMatch(input(preview({ scoring: "Net" }), "Nick")).match?.status, "2 UP");
});

test("a net round with no net standing yet (no strokes) falls back to the gross one", () => {
  const live = liveActivityFromMatch(input(preview({ scoring: "Net", matches: [{ round: 2, left: golfer("Cade"), right: golfer("Nick"), gross: { leader: "left", up: 1 } }] as never })));
  assert.equal(live.match?.status, "1 UP");
});

test("team points are the trip's, from the engine", () => {
  const live = liveActivityFromMatch(input(preview()));
  assert.deepEqual([live.teams?.mine.points, live.teams?.other.points], [5, 3]);
});

// Final review (2026-12-30): on a REAL trip the preview's `scoring` is always "Gross" (savedTripPresentation hard-codes it),
// whatever the round's setting. The engine only fills the standings that count: gross on a Gross round, net on a Net
// round, both on a Both round. So on an engine preview the net standing, when there is one, is the one that decides.
test("a real trip's net round: the preview says Gross, the engine gave only a net standing, and that is what shows", () => {
  const real = preview({ scoring: "Gross", matches: [{ round: 2, left: golfer("Cade"), right: golfer("Nick"), gross: null, net: { leader: "right", up: 3 }, result: "3&2" }] as never });
  const live = liveActivityFromMatch(input(real));
  assert.equal(live.match?.status, "3 DN");
  const over = liveActivityFromMatch({ ...input(real), state: "final" as const });
  assert.equal(over.result, "L 3&2");
});

test("a real trip's Both round: net decides the points, so the lock screen shows net and its result agrees with it", () => {
  const real = preview({ scoring: "Gross", matches: [{ round: 2, left: golfer("Cade"), right: golfer("Nick"), gross: { leader: "left", up: 2 }, net: { leader: "right", up: 1 }, result: "1 UP" }] as never });
  assert.equal(liveActivityFromMatch(input(real)).match?.status, "1 DN");
  assert.equal(liveActivityFromMatch({ ...input(real), state: "final" as const }).result, "L 1 UP");
});

test("a preview that isn't from the engine (the simulator) still follows its own scoring setting", () => {
  const sim = preview({ scoring: "Gross", teamResult: undefined });
  assert.equal(liveActivityFromMatch(input(sim)).match?.status, "AS");
});
