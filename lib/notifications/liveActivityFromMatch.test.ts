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

test("Stableford: the board shows Stableford points, in the engine's points order (owner 2026-12-31)", () => {
  const board = [{ position: "1", golfer: golfer("Nick"), total: "+6", today: "+2", thru: "Thru 9", holes: [], pointsTotal: 40 },
    { position: "2", golfer: golfer("Cade"), total: "+1", today: "E", thru: "Thru 9", holes: [], pointsTotal: 34 }];
  const live = liveActivityFromMatch({ ...input(preview({ leaderboard: board as never })), setup: { localCompetitionType: { individual: "Stableford", team: "2 Teams" } } });
  assert.deepEqual(live.leaderboard?.map((r) => [r.position, r.name, r.label]), [["1", "Nick", "40"], ["2", "Cade", "34"]]);
  // Stroke play: no label, the to-par total shows.
  assert.equal(liveActivityFromMatch(input(preview())).leaderboard?.[0].label, undefined);
});

test("the board shows what the Golf tab leaderboard shows: net on a Net trip and when both count, gross on a Gross trip (owner 2026-12-31)", () => {
  const board = [{ position: "1", golfer: golfer("Cade"), total: "−3", netTotal: "−3", today: "−2", netToday: "−2", thru: "Thru 9", holes: [] },
    { position: "2", golfer: golfer("Nick"), total: "+1", netTotal: "−6", today: "E", netToday: "−4", thru: "Thru 9", holes: [] }];
  const net = liveActivityFromMatch(input(preview({ scoring: "Net", leaderboard: board as never }), "Nick"));
  assert.deepEqual(net.leaderboard?.map((r) => [r.position, r.name, r.toPar]), [["1", "Nick", -6], ["2", "Cade", -3]]);
  assert.equal(net.toPar, -4, "my pill score is my net score today");
  const both = liveActivityFromMatch(input(preview({ scoring: "Both", leaderboard: board as never }), "Nick"));
  assert.deepEqual(both.leaderboard?.map((r) => [r.position, r.name, r.toPar]), [["1", "Nick", -6], ["2", "Cade", -3]], "gross and net: net shows");
  const gross = liveActivityFromMatch(input(preview({ scoring: "Gross", leaderboard: board as never }), "Nick"));
  assert.deepEqual(gross.leaderboard?.map((r) => [r.position, r.name, r.toPar]), [["1", "Cade", -3], ["2", "Nick", 1]]);
  assert.equal(gross.toPar, 0, "my pill score is my gross score today");
});

test("a withdrawn player and a player with no score yet never read as even par", () => {
  const board = [{ position: "1", golfer: golfer("Cade"), total: "−3", today: "−2", thru: "Thru 9", holes: [] },
    { position: "—", golfer: golfer("Nick"), total: "—", today: "—", thru: "", holes: [] }, { position: "WD", golfer: golfer("Sam"), total: "WD", today: "—", thru: "", holes: [] }];
  assert.deepEqual(liveActivityFromMatch(input(preview({ leaderboard: board as never }))).leaderboard?.map((r) => r.label), [undefined, "—", "WD"]);
});

test("a trip won by strokes shows each team's total to par, not points (owner 2026-12-31)", () => {
  const strokes = { by: "strokes", won: null, projected: null, available: null, strokes: [6, -2], counted: 4, byRound: [], toWin: null, retain: null };
  const live = liveActivityFromMatch(input(preview({ teamResult: strokes as never })));
  assert.deepEqual([live.teams?.mine.label, live.teams?.other.label], ["+6", "-2"]);
  const none = liveActivityFromMatch(input(preview({ teamResult: { ...strokes, strokes: [null, 0] } as never })));
  assert.deepEqual([none.teams?.mine.label, none.teams?.other.label], ["—", "E"]);
  // A points trip: no label, the points show.
  assert.equal(liveActivityFromMatch(input(preview())).teams?.mine.label, undefined);
  assert.equal(liveActivityFromMatch(input(preview())).teams?.mine.points, 5);
});

test("alternate shot (a shared ball): no score of my own, the hole comes from my match", () => {
  const altShot = preview({
    leaderboard: [{ position: "1", golfer: golfer("Cade", ""), total: "−3", today: "—", thru: "", holes: [] }, { position: "2", golfer: golfer("Nick", ""), total: "+1", today: "—", thru: "", holes: [] }] as never,
    matches: [{ round: 2, left: { golfers: [golfer("Cade"), golfer("Pat")], thru: "Thru 7" }, right: { golfers: [golfer("Nick"), golfer("Lee")], thru: "Thru 7" }, gross: { leader: "left", up: 2 }, net: null }] as never,
  });
  const live = liveActivityFromMatch(input(altShot));
  assert.deepEqual([live.sharedBall, live.thru, live.match?.status], [true, 7, "2 UP"]);
  // My own ball (the usual case): never marked shared.
  assert.equal(liveActivityFromMatch(input(preview())).sharedBall, undefined);
});
