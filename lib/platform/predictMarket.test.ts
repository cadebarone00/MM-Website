import { test } from "node:test";
import assert from "node:assert/strict";
import { applyTrade, freshBook } from "./predictBook";
import { buyShares, flowFrom, liquidity, marketPrices, poolChances, sellValue } from "./predictMarket";

const near = (a: number, b: number, tol: number, what: string) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);

test("Kalshi-style market (owner 2026-12-04): starts at the model, moves with volume, no house cut", () => {
  const b = liquidity(8);
  assert.equal(b, 1200);
  // Nothing bet yet: the model's chances.
  marketPrices([0.5, 0.3, 0.2], [], b).forEach((p, i) => near(p, [0.5, 0.3, 0.2][i], 1e-9, "opens at the model"));
  // 100 coins on a 50% player (8 players) moves them to about 55%.
  const shares = buyShares([0.5, 0.5], [], b, 0, 100);
  const after = marketPrices([0.5, 0.5], [shares, 0], b);
  assert.ok(after[0] > 0.53 && after[0] < 0.57, `about 55%: ${after[0]}`);
  near(after[0] + after[1], 1, 1e-9, "prices add up to 100% (no house cut)");
  // Slippage: a big bet gets fewer shares per coin than a small one.
  assert.ok(buyShares([0.5, 0.5], [], b, 0, 500) / 500 < buyShares([0.5, 0.5], [], b, 0, 10) / 10);
  // A small bet pays about the price: 10 coins at 50% ≈ 20 shares.
  near(buyShares([0.5, 0.5], [], b, 0, 10), 20, 0.1, "small bet at the price");
  // Selling right back returns exactly what was paid (no cut).
  near(sellValue([0.5, 0.5], [shares, 0], b, 0, shares), 100, 1e-6, "round trip is free");
  // One-sided action: the next bettor on the same side gets fewer shares.
  assert.ok(buyShares([0.5, 0.5], [shares, 0], b, 0, 100) < shares);
});

test("market trades in the wallet: shares from the house price; flow adds up everyone's positions", () => {
  const b = liquidity(4);
  const buy = applyTrade(freshBook(), { kind: "buy", key: "individualWinner", outcome: 1, chance: 0.25, spend: 100, chances: [0.5, 0.25, 0.25] }, { sold: [], b });
  assert.ok(buy.ok);
  const pos = buy.ok ? buy.book.positions[0] : null;
  assert.ok(pos && pos.shares < 400 && pos.shares > 300, `fewer than 100 / 0.25 because the price moves: ${pos?.shares}`);
  const flow = flowFrom([buy.ok ? buy.book : freshBook(), { positions: [{ key: "individualWinner", outcome: 0, shares: 50 }] }]);
  assert.deepEqual(flow.individualWinner, [50, pos!.shares]);
  // Selling it back at once returns the 100 coins (the market only moved because of this bet).
  const sell = applyTrade(buy.ok ? buy.book : freshBook(), { kind: "sell", index: 0, key: "individualWinner", chance: 0.25, chances: [0.5, 0.25, 0.25] }, { sold: [0, pos!.shares, 0], b });
  assert.ok(sell.ok && Math.abs(sell.book.balance - 1000) < 1e-6, `back to 1000: ${sell.ok && sell.book.balance}`);
  // An older sender with only `chance`: the rest is spread over the other outcomes.
  assert.deepEqual(poolChances(0.4, 0), [0.4, 0.6]);
  assert.deepEqual(poolChances(0.4, 2).map((x) => Math.round(x * 100)), [30, 30, 40]);
});
