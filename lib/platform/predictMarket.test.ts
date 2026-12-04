import { test } from "node:test";
import assert from "node:assert/strict";
import { applyTrade, freshBook } from "./predictBook";
import { buyShares, flowFrom, liquidity, marketPrices, poolChances, sellValue } from "./predictMarket";

const near = (a: number, b: number, tol: number, what: string) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);

test("Kalshi-style market (owner 2026-12-04): starts at the model, moves with volume, no house cut", () => {
  const b = liquidity(8);
  assert.equal(b, 320);
  // Nothing bet yet: the model's chances.
  marketPrices([0.5, 0.3, 0.2], [], b).forEach((p, i) => near(p, [0.5, 0.3, 0.2][i], 1e-9, "opens at the model"));
  // 75/25 (owner 2026-12-04): 100 coins on a 50% player moves them about 3.5 points (a visible candle move), and no bet can
  // push the others below 75% of their model odds.
  const shares = buyShares([0.5, 0.5], [], b, 0, 100);
  const after = marketPrices([0.5, 0.5], [shares, 0], b);
  assert.ok(after[0] > 0.525 && after[0] < 0.55, `about 3.5 points: ${after[0]}`);
  near(after[0] + after[1], 1, 1e-9, "prices add up to 100% (no house cut)");
  const field = [0.3, 0.2, 0.2, 0.15, 0.15];
  const whale = marketPrices(field, [buyShares(field, [], 300, 1, 250) * 40, 0, 0, 0, 0], 300);
  whale.slice(1).forEach((p, i) => assert.ok(p >= field[i + 1] * 0.75 - 1e-9, `others stay near the model: ${p}`));
  assert.ok(whale[0] <= field[0] + 0.25 * (1 - field[0]) + 1e-9, "a price moves at most 25% of the way");
  // Slippage: a big bet gets fewer shares per coin than a small one.
  assert.ok(buyShares([0.5, 0.5], [], b, 0, 500) / 500 < buyShares([0.5, 0.5], [], b, 0, 10) / 10);
  // A small bet pays about the price: 10 coins at 50% ≈ 20 shares.
  near(buyShares([0.5, 0.5], [], b, 0, 10), 20, 0.2, "small bet at the price");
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
  assert.ok(pos && pos.shares < 400 && pos.shares > 300, `a bit under 100 / 0.25: the price moves as it fills: ${pos?.shares}`);
  const flow = flowFrom([buy.ok ? buy.book : freshBook(), { positions: [{ key: "individualWinner", outcome: 0, shares: 50, at: Date.now() }] }]);
  near(flow.individualWinner[0], 50, 0.01, "a fresh bet counts in full");
  near(flow.individualWinner[1], pos!.shares, 0.01, "mine too");
  // Selling it back at once returns the 100 coins (the market only moved because of this bet).
  const sell = applyTrade(buy.ok ? buy.book : freshBook(), { kind: "sell", index: 0, key: "individualWinner", chance: 0.25, chances: [0.5, 0.25, 0.25] }, { sold: [0, pos!.shares, 0], b }, Date.now() + 10 * 60_000); // after the 10-minute hold
  assert.ok(sell.ok && Math.abs(sell.book.balance - 1000) < 1e-6, `back to 1000: ${sell.ok && sell.book.balance}`);
  // An older sender with only `chance`: the rest is spread over the other outcomes.
  assert.deepEqual(poolChances(0.4, 0), [0.4, 0.6]);
  assert.deepEqual(poolChances(0.4, 2).map((x) => Math.round(x * 100)), [30, 30, 40]);
});

test("75/25 with fading + the safety net (owner 2026-12-04)", async () => {
  const { BET_HALF_LIFE_MS } = await import("./predictMarket");
  const now = 1_000_000_000;
  const fresh = flowFrom([{ positions: [{ key: "k", outcome: 0, shares: 100, at: now }] }], now).k[0];
  const halfHour = flowFrom([{ positions: [{ key: "k", outcome: 0, shares: 100, at: now - BET_HALF_LIFE_MS }] }], now).k[0];
  const old = flowFrom([{ positions: [{ key: "k", outcome: 0, shares: 100 }] }], now).k[0];
  assert.equal(fresh, 100);
  near(halfHour, 50, 1e-9, "half after 30 minutes");
  assert.equal(old, 0, "a bet with no time (from before) has already faded");
  // A fill far from the price the player saw is refused; a normal one goes through.
  const b = liquidity(8);
  const ok = applyTrade(freshBook(), { kind: "buy", key: "w", outcome: 0, chance: 0.29, chances: [0.29, 0.71], spend: 100, price: 0.3 }, { sold: [], b });
  assert.ok(ok.ok, "fills near 29-30c");
  const off = applyTrade(freshBook(), { kind: "buy", key: "w", outcome: 0, chance: 0.29, chances: [0.29, 0.71], spend: 100, price: 0.03 }, { sold: [], b });
  assert.ok(!off.ok && /price changed/i.test(off.error), "the 3-cent fill that caused a 3,156 value is refused");
  assert.ok(ok.ok && typeof ok.book.positions[0].at === "number", "bets remember when they were bought");
});

test("Yes / No contracts (owner 2026-12-04): No = 1 − Yes, its own key, found by key", async () => {
  const { noKey, poolByKey, splitNoKey, yesNoPool } = await import("./predictPools");
  const winner = { key: "individualWinner", title: "Individual Winner", outcomes: ["Cam", "Jake", "Bo"], chances: [0.29, 0.5, 0.21] };
  const cam = yesNoPool(winner, 0);
  assert.equal(cam.key, noKey("individualWinner", 0));
  assert.deepEqual(cam.outcomes, ["Cam · Yes", "Cam · No"]);
  near(cam.chances[1], 0.71, 1e-12, "No = 1 − Yes");
  assert.deepEqual(splitNoKey(cam.key), { base: "individualWinner", option: 0 });
  assert.equal(splitNoKey("lowRound:71.5"), null);
  const map = new Map([[winner.key, winner]]);
  assert.deepEqual(poolByKey(map, cam.key), cam);
  assert.equal(poolByKey(map, noKey("individualWinner", 9)), undefined);
});

test("10-minute hold before selling, and fresh odds only (owner 2026-12-04)", async () => {
  const { SELL_HOLD_MS, ODDS_MAX_AGE_MS } = await import("./predictBook");
  const b = liquidity(8), t0 = 1_000_000_000_000;
  const bought = applyTrade(freshBook(), { kind: "buy", key: "w", outcome: 0, chance: 0.4, chances: [0.4, 0.6], spend: 50, oddsAt: t0 }, { sold: [], b }, t0);
  assert.ok(bought.ok);
  const book = bought.ok ? bought.book : freshBook();
  const early = applyTrade(book, { kind: "sell", index: 0, key: "w", chance: 0.4, chances: [0.4, 0.6], oddsAt: t0 + 60_000 }, { sold: [book.positions[0].shares, 0], b }, t0 + 60_000);
  assert.ok(!early.ok && /sell this in 9 minutes/.test(early.error), early.ok ? "sold" : early.error);
  const later = applyTrade(book, { kind: "sell", index: 0, key: "w", chance: 0.4, chances: [0.4, 0.6], oddsAt: t0 + SELL_HOLD_MS }, { sold: [book.positions[0].shares, 0], b }, t0 + SELL_HOLD_MS);
  assert.ok(later.ok, "after 10 minutes it sells");
  const stale = applyTrade(freshBook(), { kind: "buy", key: "w", outcome: 0, chance: 0.4, chances: [0.4, 0.6], spend: 50, oddsAt: t0 }, { sold: [], b }, t0 + ODDS_MAX_AGE_MS + 1);
  assert.ok(!stale.ok && /odds are updating/i.test(stale.error), "odds over 2 minutes old are refused");
});
