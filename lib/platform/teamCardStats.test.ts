import test from "node:test";
import assert from "node:assert/strict";
import { playerBoardStats, teamCardStats, teamPuttsPerGreen } from "./teamCardStats.ts";

const e = (id: string, hole: number, fairway: string | null, green: string | null, by = id) => ({ scoredProfileId: id, enteredByProfileId: by, hole, strokes: 4, fairway, green }) as never;

test("fairways skip par 3s; only own entries count; '—' with nothing tracked", () => {
  const players = ["a", "b", "c"].map((profileId) => ({ profileId, submittedAt: null })); // a live screen: cards in progress count
  const round = { roundId: "r", roundNumber: 1, pars: { pars: [4, 3, 5, ...Array(15).fill(4)] }, groups: [{ players }], entries: [
    e("a", 1, "center", "center"), e("a", 2, "left", "left"), e("b", 3, "right", "center"), e("c", 1, "center", "center", "a")] } as never;
  assert.deepEqual(teamCardStats([round], [["a", "b"], ["c"]]), [{ fairwayPct: "50%", greenPct: "67%" }, { fairwayPct: "—", greenPct: "—" }]);
});

let n = 0;
const hole = (par: number, fairway: string | null, green: string | null, putts: number | null) => ({ number: ++n, par, strokes: par, fairway, green, putts });
const entry = (name: string, holeDetails: unknown[]) => ({ golfer: { name }, holeDetails });
const match = { round: 2, leaderboard: [entry("Al", [hole(4, "center", "left", 1), hole(3, "center", "center", 2)])],
  roundStandings: [{ round: 1, leaderboard: [entry("Al", [hole(4, "left", "center", 3)]), entry("Bo", []), { ...entry("Cy", []), putts: [1, null, 2] }] },
    { round: 3, standingsRound: 1, leaderboard: [entry("Al", [hole(4, "center", "center", 9)])] }],
  matches: [{ left: { name: "Al" }, right: { name: "Bo" } }] } as never;

test("player board stats: every round's own card once, fairways skip par 3s, PPG = putts per green", () => {
  const stats = playerBoardStats(match);
  assert.deepEqual(stats.get("Al"), { fwy: 50, gir: (2 / 3) * 100, ppg: 2, putts: 6, putted: 3 });
  assert.deepEqual(stats.get("Bo"), { fwy: null, gir: null, ppg: null, putts: 0, putted: 0 });
  assert.equal(stats.get("Cy")?.ppg, 1.5);
});

test("a team's putts per green: its roster, else its side of the matches; a dash with no putts", () => {
  assert.equal(teamPuttsPerGreen(match, 0, ["Al", "Cy"]), "1.80");
  assert.equal(teamPuttsPerGreen(match, 0), "2.00");
  assert.equal(teamPuttsPerGreen(match, 1), "—");
});
