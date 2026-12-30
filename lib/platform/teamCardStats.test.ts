import test from "node:test";
import assert from "node:assert/strict";
import { playerBoardStats, pointsPerGame, teamCardStats } from "./teamCardStats.ts";

const e = (id: string, hole: number, fairway: string | null, green: string | null, by = id) => ({ scoredProfileId: id, enteredByProfileId: by, hole, strokes: 4, fairway, green }) as never;

test("fairways skip par 3s; only own entries count; '—' with nothing tracked", () => {
  const players = ["a", "b", "c"].map((profileId) => ({ profileId, submittedAt: null })); // a live screen: cards in progress count
  const round = { roundId: "r", roundNumber: 1, pars: { pars: [4, 3, 5, ...Array(15).fill(4)] }, groups: [{ players }], entries: [
    e("a", 1, "center", "center"), e("a", 2, "left", "left"), e("b", 3, "right", "center"), e("c", 1, "center", "center", "a")] } as never;
  assert.deepEqual(teamCardStats([round], [["a", "b"], ["c"]]), [{ fairwayPct: "50%", greenPct: "67%" }, { fairwayPct: "—", greenPct: "—" }]);
});

test("player board stats: every round's own card once, fairways skip par 3s, finished matches counted", () => {
  let n = 0; const hole = (par: number, fairway: string | null, green: string | null) => ({ number: ++n, par, strokes: par, putts: null, fairway, green });
  const entry = (name: string, holeDetails: unknown[]) => ({ golfer: { name }, holeDetails });
  const match = { round: 2, leaderboard: [entry("Al", [hole(4, "center", "left"), hole(3, "center", "center")])],
    roundStandings: [{ round: 1, leaderboard: [entry("Al", [hole(4, "left", "center")]), entry("Bo", [])] }, { round: 3, standingsRound: 1, leaderboard: [entry("Al", [hole(4, "center", "center")])] }],
    matches: [{ result: "x", left: { name: "Al" }, right: { name: "Bo" } }, { left: { name: "Al" }, right: { name: "Bo" } }] } as never;
  const stats = playerBoardStats(match);
  assert.deepEqual(stats.get("Al"), { fwy: 50, gir: (2 / 3) * 100, games: 1 });
  assert.deepEqual(stats.get("Bo"), { fwy: null, gir: null, games: 1 });
});

test("points per game", () => {
  assert.equal(pointsPerGame(3, 4), "0.75");
  assert.equal(pointsPerGame(0, 0), "—");
});
