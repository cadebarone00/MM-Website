import assert from "node:assert/strict";
import test from "node:test";
import { pnlBoard, walletPnl } from "./predictLeaderboard";
import type { Pool } from "./predictPools";

const pool: Pool = { key: "topThree:Cam", title: "Top 3 Cam", outcomes: ["Yes", "No"], chances: [0.5, 0.5] };
const models = new Map([[pool.key, pool]]);

test("PnL (owner 2026-12-08): coins + open bets at their sell value − 1,000; paid-out bets are already in the coins", () => {
  assert.deepEqual(walletPnl({ balance: 1000, positions: [] }, models, {}, 100), { pnl: 0, bets: 0, open: 0, closed: 0, bestWin: 0, worstLoss: 0 });
  const held = walletPnl({ balance: 900, positions: [{ key: pool.key, outcome: 0, shares: 200, paid: 100 }] }, models, {}, 100);
  assert.equal(held.open, 1);
  assert.ok(held.pnl > -100 && held.pnl < 100, `a fresh 100-coin bet is worth about what it cost (${held.pnl})`);
  assert.deepEqual(walletPnl({ balance: 1150, positions: [{ key: pool.key, outcome: 0, shares: 200, paid: 100, settled: { pays: 200, at: 1 } }] }, models, {}, 100), { pnl: 150, bets: 1, open: 0, closed: 1, bestWin: 100, worstLoss: 0 });
  assert.equal(walletPnl({ balance: 900, positions: [{ key: "gone", outcome: 0, shares: 300, paid: 100 }] }, models, {}, 100).pnl, 0, "unknown odds: counted at what was paid");
});

test("the board: best first, ties share a place", () => {
  const z = { bets: 0, closed: 0, bestWin: 0, worstLoss: 0 };
  const board = pnlBoard([{ ...z, name: "Ace", pnl: 50, open: 1, me: false }, { ...z, name: "Bo", pnl: 120, open: 0, me: true }, { ...z, name: "Cy", pnl: 50, open: 2, me: false }]);
  assert.deepEqual(board.map((r) => [r.name, r.place]), [["Bo", 1], ["Ace", 2], ["Cy", 2]]);
});

test("leaderboard numbers: bets made, open, closed (paid out or sold), biggest win and loss", () => {
  const s = walletPnl({ balance: 900, positions: [
    { key: pool.key, outcome: 0, shares: 100, paid: 50 },
    { key: pool.key, outcome: 0, shares: 300, paid: 150, settled: { pays: 300, at: 1 } },
    { key: pool.key, outcome: 1, shares: 200, paid: 120, settled: { pays: 0, at: 2 } },
    { key: pool.key, outcome: 0, shares: 100, paid: 60, settled: { pays: 75, at: 3, sold: true } },
  ] }, models, {}, 100);
  assert.deepEqual([s.bets, s.open, s.closed, s.bestWin, s.worstLoss], [4, 1, 3, 150, -120]);
});
