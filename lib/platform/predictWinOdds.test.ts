import assert from "node:assert/strict";
import test from "node:test";
import type { Market } from "./predictBets";
import { teamProjected, winLineLabel, winLineValue, winLinesByName, winOddsByName, winOddsLabel } from "./predictWinOdds";

const winner = (chances: number[], extra: Partial<Market> = {}) => ({ bet: "individualWinner", kind: "outcomes",
  outcomes: ["Cade", "Cam", "Ty"].map((label, i) => ({ label, chance: chances[i] })), ...extra }) as Market;

test("winOddsByName: the board's Gross / Net version, else the trip's own", () => {
  const markets = [winner([0.5, 0.3, 0.2]), winner([0.2, 0.3, 0.5], { variant: "gross" })];
  assert.equal(winOddsByName(markets, "net").get("Cade"), 0.5, "net trip: the plain market is net");
  assert.equal(winOddsByName(markets, "gross").get("Cade"), 0.2, "its @gross version");
  assert.equal(winOddsByName([winner([0.6, 0.3, 0.1])], "gross").get("Ty"), 0.1, "gross-only trip");
});

test("winOddsByName: whole trip only; empty without odds", () => {
  const day = winner([0.9, 0.05, 0.05], { span: { kind: "day", n: 2 } } as Partial<Market>);
  assert.equal(winOddsByName([day, winner([0.4, 0.4, 0.2])], "gross").get("Cade"), 0.4);
  assert.equal(winOddsByName([day], "gross").size, 0);
  assert.equal(winOddsByName([], "net").size, 0);
});

test("the win % is a Predict line: the pick it opens, and Predict's price style", () => {
  const lines = winLinesByName([winner([0.6, 0.3, 0.1])], "gross");
  const ty = lines.get("Ty")!;
  assert.equal(ty.chance, 0.1); assert.equal(ty.outcome, 2, "Ty is the third name in the Individual Winner pick");
  assert.match(ty.key, /^individualWinner/);
  assert.equal(new Set([...lines.values()].map((l) => l.key)).size, 1, "every player's line is the same pick");
  assert.equal(winLinesByName([], "net").size, 0);
  assert.equal(winLineLabel(0.243, "price"), "24% to win");
  assert.equal(winLineLabel(0.243, "multiple"), "4.1× to win");
  assert.equal(winLineLabel(0, "multiple"), "");
  // The leaderboard's Predict line shows the number alone, over its line.
  assert.equal(winLineValue(0.03, "price"), "3%");
  assert.equal(winLineValue(0.001, "price"), "<1%");
  assert.equal(winLineValue(0.243, "multiple"), "4.1×");
  assert.equal(winLineValue(0, "price"), "");
});

test("winOddsLabel", () => {
  assert.equal(winOddsLabel(0.243), "24% to win");
  assert.equal(winOddsLabel(0.003), "<1% to win");
  assert.equal(winOddsLabel(0), "");
});

test("teamProjected: the whole trip's Team Winner average, to the half point", () => {
  const team = (expected?: [number, number], extra: Partial<Market> = {}) => ({ bet: "teamWinner", kind: "outcomes", outcomes: [], ...(expected ? { expected } : {}), ...extra }) as Market;
  assert.deepEqual(teamProjected([team([12.37, 9.63])]), [12.5, 9.5]);
  assert.deepEqual(teamProjected([team([19.2, 14.3])], 34), [19.5, 14.5], "always adds up to the total points");
  assert.deepEqual(teamProjected([team([19.24, 14.26])]), [19, 14.5], "no total: still adds up (33.5)");
  assert.deepEqual(teamProjected([team([3, 1], { span: { kind: "day", n: 1 } } as Partial<Market>), team([10.1, 11.9])]), [10, 12], "not the Day version");
  assert.equal(teamProjected([team()]), null, "odds from before model 9");
  assert.equal(teamProjected([]), null);
});
