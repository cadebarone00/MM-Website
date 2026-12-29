import { test } from "node:test";
import assert from "node:assert/strict";
import { applyTrade, freshBook } from "./predictBook";
import { walletPnl } from "./predictLeaderboard";
import { buyShares, OLD_APP_MARKET, poolChances, pricedPool, sellValue } from "./predictMarket";

const near = (a: number, b: number, tol: number, what: string) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);

test("a bet of any size fills at the model's price and shows no profit or loss until the odds change (owner 2026-12-29)", () => {
  for (const chance of [0.05, 0.2, 0.5, 0.8]) for (const spend of [10, 1000]) {
    const bought = applyTrade(freshBook(), { kind: "buy", key: "k", outcome: 0, chance, chances: [chance, 1 - chance], spend, price: chance });
    assert.ok(bought.ok);
    if (!bought.ok) return;
    near(bought.book.positions[0].shares, spend / chance, 1e-6, `${spend} coins at ${chance}`);
    // The same odds, however much later: no change.
    const models = new Map([["k", { key: "k", title: "K", outcomes: ["A", "B"], chances: [chance, 1 - chance] }]]);
    near(walletPnl(bought.book, models).pnl, 0, 1e-6, "PnL with the same odds");
    const sold = applyTrade(bought.book, { kind: "sell", index: 0, key: "k", chance, chances: [chance, 1 - chance], price: chance }, Date.now() + 5 * 3600_000);
    assert.ok(sold.ok && Math.abs(sold.book.balance - 1000) < 1e-6, "sells back for what was paid");
  }
});

test("one player's bet doesn't change the next player's price; the model's odds do", () => {
  const buy = { kind: "buy" as const, key: "k", outcome: 0, chance: 0.2, chances: [0.2, 0.8], spend: 1000 };
  const first = applyTrade(freshBook(), buy), second = applyTrade(freshBook(), buy);
  assert.ok(first.ok && second.ok && first.book.positions[0].shares === second.book.positions[0].shares);
  near(sellValue(0.3, 5000), 1500, 1e-6, "20% to 30%: the 1,000 coins are worth 1,500");
});

test("the price shown is the price paid: 1% to 99%, the No side too; a decided bet keeps its result", async () => {
  const { poolByKey, noKey } = await import("./predictPools");
  const field = { key: "w", title: "W", outcomes: ["A", "B", "C", "D"], chances: [0.96, 0.03, 0.008, 0.002] };
  const shown = pricedPool(field);
  assert.deepEqual(shown.chances, [0.96, 0.03, 0.01, 0.01]);
  field.chances.forEach((c, i) => near(100 / buyShares(c, 100), shown.chances[i], 1e-12, "shown = paid"));
  const models = new Map([["w", field]]), prices = new Map([["w", shown]]), no = noKey("w", 3);
  near(100 / buyShares(poolByKey(models, no)!.chances[1], 100), poolByKey(prices, no)!.chances[1], 1e-12, "No: shown = paid");
  assert.deepEqual(pricedPool({ ...field, chances: [1, 0, 0, 0], done: true }).chances, [1, 0, 0, 0]);
});

test("older senders and older app builds", () => {
  // An older sender with only `chance`: the rest is spread over the other outcomes.
  assert.deepEqual(poolChances(0.4, 0), [0.4, 0.6]);
  assert.deepEqual(poolChances(0.4, 2).map((x) => Math.round(x * 100)), [30, 30, 40]);
  // Builds before 2026-12-29 only accept a liquidity under 1,000,000.
  assert.deepEqual(OLD_APP_MARKET.flow, {});
  assert.ok(OLD_APP_MARKET.liquidity < 1e6);
});

test("the safety net (owner 2026-12-04): a fill far from the price the player saw is refused", () => {
  const trade = { kind: "buy" as const, key: "w", outcome: 0, chance: 0.29, chances: [0.29, 0.71], spend: 100 };
  const ok = applyTrade(freshBook(), { ...trade, price: 0.3 });
  assert.ok(ok.ok && typeof ok.book.positions[0].at === "number", "fills, and remembers when it was bought");
  const off = applyTrade(freshBook(), { ...trade, price: 0.03 });
  assert.ok(!off.ok && /price changed/i.test(off.error));
});

test("Yes / No contracts (owner 2026-12-04): No = 1 − Yes, its own key, found by key", async () => {
  const { noKey, poolByKey, splitNoKey, yesNoPool } = await import("./predictPools");
  const winner = { key: "individualWinner", title: "Individual Winner", outcomes: ["Cam", "Jake", "Bo"], chances: [0.29, 0.5, 0.21] };
  const cam = yesNoPool(winner, 0);
  assert.equal(cam.key, noKey("individualWinner", 0));
  assert.deepEqual(cam.outcomes, ["Cam Yes", "Cam No"]);
  near(cam.chances[1], 0.71, 1e-12, "No = 1 − Yes");
  assert.deepEqual(splitNoKey(cam.key), { base: "individualWinner", option: 0 });
  assert.equal(splitNoKey("lowRound:71.5"), null);
  const map = new Map([[winner.key, winner]]);
  assert.deepEqual(poolByKey(map, cam.key), cam);
  assert.equal(poolByKey(map, noKey("individualWinner", 9)), undefined);
});

test("10-minute hold before selling, and fresh odds only (owner 2026-12-04)", async () => {
  const { SELL_HOLD_MS, ODDS_MAX_AGE_MS } = await import("./predictBook");
  const t0 = 1_000_000_000_000;
  const bought = applyTrade(freshBook(), { kind: "buy", key: "w", outcome: 0, chance: 0.4, chances: [0.4, 0.6], spend: 50, oddsAt: t0 }, t0);
  assert.ok(bought.ok);
  const book = bought.ok ? bought.book : freshBook();
  const early = applyTrade(book, { kind: "sell", index: 0, key: "w", chance: 0.4, chances: [0.4, 0.6], oddsAt: t0 + 60_000 }, t0 + 60_000);
  assert.ok(!early.ok && /sell this in 9 minutes/.test(early.error), early.ok ? "sold" : early.error);
  const later = applyTrade(book, { kind: "sell", index: 0, key: "w", chance: 0.4, chances: [0.4, 0.6], oddsAt: t0 + SELL_HOLD_MS }, t0 + SELL_HOLD_MS);
  assert.ok(later.ok, "after 10 minutes it sells");
  const stale = applyTrade(freshBook(), { kind: "buy", key: "w", outcome: 0, chance: 0.4, chances: [0.4, 0.6], spend: 50, oddsAt: t0 }, t0 + ODDS_MAX_AGE_MS + 1);
  assert.ok(!stale.ok && /odds are updating/i.test(stale.error), "odds over 2 minutes old are refused");
});
