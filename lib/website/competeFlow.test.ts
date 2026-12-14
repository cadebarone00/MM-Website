import assert from "node:assert/strict";
import { test } from "node:test";
import { COMPETE_FLOW, COMPETE_SIDE_GAMES, nextFlowPath } from "./competeFlow";
import { gameRuleHref } from "./gameRules";

test("three paths in order: Individual, Pairs, Two Teams", () => {
  assert.deepEqual(COMPETE_FLOW.map((p) => p.label), ["Individual", "Pairs", "Two Teams"]);
});

test("Two Teams wins by the app's three ways", () => {
  const teams = COMPETE_FLOW.find((p) => p.id === "teams")!;
  assert.deepEqual(teams.steps[0].items, ["Points", "Total Strokes", "Counting Strokes"]);
});

test("cycle goes round and wraps", () => {
  assert.equal(nextFlowPath("individual"), "pairs");
  assert.equal(nextFlowPath("pairs"), "teams");
  assert.equal(nextFlowPath("teams"), "individual");
});

test("Round Robin is Sixes; Stableford lives in the chart, not side games", () => {
  assert.ok(COMPETE_SIDE_GAMES.includes("Sixes (Round Robin)"));
  assert.ok(!(COMPETE_SIDE_GAMES as readonly string[]).includes("Stableford"));
});

test("Best Ball in the chart links to its rules page", () => {
  const pairs = COMPETE_FLOW.find((p) => p.id === "pairs")!;
  const bestBall = pairs.steps[1].items.find((i) => i === "Best Ball")!;
  assert.equal(gameRuleHref(bestBall), "/website/games/best-ball");
});
