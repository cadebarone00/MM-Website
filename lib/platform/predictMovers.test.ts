import assert from "node:assert/strict";
import test from "node:test";
import { moversFrom, REAL_MOVE, type CandleRow } from "./predictMovers";

const now = Date.parse("2026-12-07T20:00:00Z");
const at = (hoursAgo: number) => new Date(now - hoursAgo * 3600_000).toISOString();
const row = (key: string, hoursAgo: number, close: number, real = false, outcome = 0): CandleRow =>
  ({ bet_key: key, outcome, bucket: at(hoursAgo), open: close, close, volume: real ? REAL_MOVE : 0 });

test("Biggest Movers (owner 2026-12-07): what a real change moved, not drift", () => {
  const candles = [
    row("lowRound:ace", 5, 0.30), row("lowRound:ace", 3, 0.42, true), row("lowRound:ace", 1, 0.45), // a round moved it +15
    row("drift", 4, 0.40), row("drift", 1, 0.46), // only phones' reports: drift, no real change
    row("bet", 2, 0.50), { ...row("bet", 1, 0.58), volume: 25 }, // a bet (coins traded)
    row("old", 20, 0.20), row("old", 15, 0.40, true), row("old", 1, 0.41), // real change, but over 12 hours ago
  ];
  const movers = moversFrom(candles, now);
  assert.deepEqual(movers.map((m) => m.key), ["lowRound:ace", "bet"]);
  assert.ok(Math.abs(movers[0].from - 0.30) < 1e-9 && Math.abs(movers[0].to - 0.45) < 1e-9, "from just before the round, to now");
  assert.deepEqual(moversFrom([row("tiny", 2, 0.5), row("tiny", 1, 0.502, true)], now), [], "under half a point doesn't count");
});
