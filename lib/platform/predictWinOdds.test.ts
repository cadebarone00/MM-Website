import assert from "node:assert/strict";
import test from "node:test";
import type { Market } from "./predictBets";
import { winOddsByName, winOddsLabel } from "./predictWinOdds";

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

test("winOddsLabel", () => {
  assert.equal(winOddsLabel(0.243), "24% to win");
  assert.equal(winOddsLabel(0.003), "<1% to win");
  assert.equal(winOddsLabel(0), "");
});
