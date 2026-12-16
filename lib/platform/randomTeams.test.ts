import assert from "node:assert/strict";
import test from "node:test";
import { drawTeams } from "./randomTeams";

test("Draw Teams puts every player on a team, sizes even", () => {
  for (const [players, teams] of [[12, 2], [7, 2], [10, 3], [4, 4], [1, 2]] as const) {
    const picks = drawTeams(players, teams);
    assert.equal(Object.keys(picks).length, players);
    const sizes = Array.from({ length: teams }, (_, t) => Object.values(picks).filter((p) => p === t).length);
    assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, `${players}/${teams}: ${sizes}`);
  }
});

test("Draw Teams shuffles", () => {
  const draws = new Set(Array.from({ length: 20 }, () => JSON.stringify(drawTeams(12, 2))));
  assert.ok(draws.size > 1);
});
