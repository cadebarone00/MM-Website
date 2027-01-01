import assert from "node:assert/strict";
import { test } from "node:test";
import { sampleLiveBoard, type BoardKind } from "../dev/sampleLiveBoard.ts";
import { tvFromWatch } from "./liveTvFromWatch.ts";
import { tvBoards, tvTeamText, toParText } from "./liveTv.ts";
import { rankLeaderboard } from "./golfLeaderboardOrder.ts";
import { pressRun } from "./tripPress.ts";

/** Balata Live TV shows the trip page's own numbers in every format (project_specs.md "Balata Live TV as a golf broadcast"), on a real past trip. */
const today = "2026-12-31";
const load = (kind: BoardKind) => {
  const view = sampleLiveBoard(kind, "later", today);
  assert.equal(view.kind, "trip");
  if (view.kind !== "trip") throw new Error();
  return { trip: view.trip, tv: tvFromWatch(view, today) };
};
test("points trips: the header is the trip's own team points, and the order is the trip's own", () => {
  const { trip, tv } = load("both");
  assert.deepEqual(tv.match!.teams.map((t) => t.points), trip.match!.teamResult!.won);
  assert.equal(tv.match!.strokes, undefined);
  const mine = rankLeaderboard(trip.match!.leaderboard).filter((r) => /\d/.test(r.position ?? ""));
  assert.deepEqual(tv.individual!.filter((r) => r.total !== null).map((r) => [r.position, r.name]).sort(), mine.map((r) => [r.position, r.golfer.name]).sort());
});
test("trips won by strokes: team totals to par, not match points", () => {
  const { trip, tv } = load("strokes"), team = trip.match!.teamResult!;
  assert.notEqual(team.by, "points");
  assert.deepEqual(tv.match!.teams.map(tvTeamText), team.strokes!.map(toParText));
  assert.equal(tv.match!.toWin, null);
  assert.match(tv.match!.strokes!, /^(Best \d+|Strokes)$/);
});
test("Pairs: every team's place takes a turn, with no Team 1 v Team 2 header", () => {
  for (const [kind, by] of [["pairs", "points"], ["pairs-score", "strokes"]] as const) {
    const { trip, tv } = load(kind), rows = trip.boards!.pairs!.rows;
    assert.equal(tv.standings!.by, by);
    assert.deepEqual(tv.standings!.rows.map((r) => r.name), rows.map((r) => r.names.join(" / ")));
    assert.ok(tvBoards(tv, "both").includes("standings"));
    if (tv.match) assert.equal(tv.match.teamHeader, false);
  }
});
test("Net and Stableford rounds rank by net and by points", () => {
  const { trip } = load("both");
  const values = trip.setup.values as { compFormats: Record<string, object>; localCompetitionType: object };
  const people = trip.match!.leaderboard.map((r, i) => ({ ...r, netTotal: `+${i}`, netToday: `+${i}`, pointsTotal: 40 + i, pointsToday: 20 + i }));
  const with_ = (setup: object) => tvFromWatch({ kind: "trip", trip: { ...trip, match: { ...trip.match!, leaderboard: people }, setup: { ...trip.setup, values: { ...values, ...setup } } } }, today);
  const net = with_({ compFormats: Object.fromEntries(Object.entries(values.compFormats).map(([k, f]) => [k, { ...f, scoring: "Net" }])) });
  assert.equal(net.individual![0].name, people[0].golfer.name);
  const points = with_({ localCompetitionType: { ...values.localCompetitionType, individual: "Stableford" } });
  assert.equal(points.stableford, true);
  assert.deepEqual([points.individual![0].name, points.individual![0].total], [people.at(-1)!.golfer.name, 40 + people.length - 1]);
});
test("Press with Net: a net score of 0 or less no longer breaks the page, and changes no result", () => {
  const gross = (first: number) => [first, ...Array(17).fill(4)];
  const run = pressRun({ a: ["a"], b: ["b"], gross: { a: gross(2), b: gross(4) }, strokes: { a: [2, ...Array(17).fill(0)], b: Array(18).fill(0) }, decisions: [{ hole: 1, scores: [2, 4], press: false }] } as never);
  assert.deepEqual([run.result.a, run.result.b, run.result.complete], [1, 0, true]);
});
