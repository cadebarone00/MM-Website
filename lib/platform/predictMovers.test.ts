import assert from "node:assert/strict";
import test from "node:test";
import { moversFrom, REAL_MOVE, type CandleRow } from "./predictMovers";

const now = Date.parse("2026-12-07T20:00:00Z");
const at = (hoursAgo: number) => new Date(now - hoursAgo * 3600_000).toISOString();
/** A real candle (the server's odds or a bet): opens at the price before the change, closes at the new price. */
const real = (key: string, hoursAgo: number, open: number, close: number, volume = REAL_MOVE): CandleRow => ({ bet_key: key, outcome: 0, bucket: at(hoursAgo), open, close, volume });

test("Biggest Movers (owner 2026-12-07): what real changes moved in the last 12 hours", () => {
  const candles = [
    real("lowRound:ace", 3, 0.30, 0.42), real("lowRound:ace", 1, 0.42, 0.45), // two rounds: 30% → 45%
    real("bet", 1, 0.50, 0.58, 25), // a bet (coins traded)
    real("old", 15, 0.20, 0.40), // over 12 hours ago
  ];
  const movers = moversFrom(candles, now);
  assert.deepEqual(movers.map((m) => m.key), ["lowRound:ace", "bet"]);
  assert.ok(Math.abs(movers[0].from - 0.30) < 1e-9 && Math.abs(movers[0].to - 0.45) < 1e-9, "from before the first change, to now");
  assert.deepEqual(moversFrom([real("tiny", 1, 0.5, 0.502)], now), [], "under half a point doesn't count");
  assert.deepEqual(moversFrom([{ ...real("drift", 1, 0.4, 0.46), volume: 0 }], now), [], "not a real change");
});
