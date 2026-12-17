import test from "node:test";
import assert from "node:assert/strict";
import { pointsPerGame, teamCardStats } from "./teamCardStats.ts";

const e = (id: string, hole: number, fairway: string | null, green: string | null, by = id) => ({ scoredProfileId: id, enteredByProfileId: by, hole, strokes: 4, fairway, green }) as never;

test("fairways skip par 3s; only own entries count; '—' with nothing tracked", () => {
  const round = { roundId: "r", roundNumber: 1, pars: { pars: [4, 3, 5] }, groups: [], entries: [
    e("a", 1, "center", "center"), e("a", 2, "left", "left"), e("b", 3, "right", "center"), e("c", 1, "center", "center", "a")] } as never;
  assert.deepEqual(teamCardStats([round], [["a", "b"], ["c"]]), [{ fairwayPct: "50%", greenPct: "67%" }, { fairwayPct: "—", greenPct: "—" }]);
});

test("points per game", () => {
  assert.equal(pointsPerGame(3, 4), "0.75");
  assert.equal(pointsPerGame(0, 0), "—");
});
