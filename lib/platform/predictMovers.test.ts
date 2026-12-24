import assert from "node:assert/strict";
import test from "node:test";
import { sparkOf, sparkSteps, moversFrom, newestPrices, REAL_MOVE, type CandleRow } from "./predictMovers";

const now = Date.parse("2026-12-07T20:00:00Z");
const at = (hoursAgo: number) => new Date(now - hoursAgo * 3600_000).toISOString();
/** A real candle (the server's odds or a bet): opens at the price before the change, closes at the new price. */
const real = (key: string, hoursAgo: number, open: number, close: number, volume = REAL_MOVE): CandleRow => ({ bet_key: key, outcome: 0, bucket: at(hoursAgo), open, close, volume });

test("Biggest Movers (owner 2026-12-07): what real changes moved in the last day", () => {
  const candles = [
    real("lowRound:ace", 3, 0.30, 0.42), real("lowRound:ace", 1, 0.42, 0.45), // two rounds: 30% → 45%
    real("bet", 1, 0.50, 0.58, 25), // a bet (coins traded)
    real("old", 30, 0.20, 0.40), // over a day ago
  ];
  const movers = moversFrom(candles, now);
  assert.deepEqual(movers.map((m) => m.key), ["lowRound:ace", "bet"]);
  assert.ok(Math.abs(movers[0].from - 0.30) < 1e-9 && Math.abs(movers[0].to - 0.45) < 1e-9, "from before the first change, to now");
  assert.deepEqual(moversFrom([real("tiny", 1, 0.5, 0.5005)], now), [], "under a tenth of a point doesn't count");
  assert.deepEqual(moversFrom([{ ...real("drift", 1, 0.4, 0.46), volume: 0 }], now), [], "not a real change");
  // A model update 2 hours ago: earlier moves don't count; the move saved with it (midnight → now) does.
  const reset = now - 2 * 3600_000;
  const afterReset = moversFrom([real("x", 5, 0.2, 0.3), real("x", 2, 0.25, 0.4), real("y", 5, 0.5, 0.6), real("__model__", 2, 0.02, 0.02)], now, reset);
  assert.deepEqual(afterReset.map((m) => [m.key, Math.round(m.from * 100), Math.round(m.to * 100)]), [["x", 25, 40]]);
});

test("each mover carries its recent prices for the ticker's chart (owner 2026-12-08)", () => {
  const now = Date.parse("2026-12-08T20:00:00Z");
  const rows = [0, 1, 2].map((i) => ({ bet_key: "roundScore:1:Cam:72.5", outcome: 0, bucket: new Date(now - (3 - i) * 3600_000).toISOString(), open: 0.4 + i * 0.05, close: 0.45 + i * 0.05, volume: REAL_MOVE }));
  const [m] = moversFrom(rows, now);
  assert.deepEqual(m.spark, [0.4, 0.45, 0.5, 0.55]);
  assert.equal(sparkOf(Array.from({ length: 100 }, (_, i) => i / 100)).length, 24);
});

test("the ticker's chart: even time steps from every saved price, carried through quiet stretches (owner 2026-12-08)", () => {
  const since = Date.parse("2026-12-08T00:00:00Z"), now = since + 4 * 3600_000;
  const at = (h: number) => new Date(since + h * 3600_000).toISOString();
  assert.deepEqual(sparkSteps([{ bucket: at(-1), close: 0.4 }, { bucket: at(1.5), close: 0.5 }, { bucket: at(1.7), close: 0.55 }], since, now, 0.3, 4), [0.4, 0.55, 0.55, 0.55]);
  assert.deepEqual(sparkSteps([], since, now, 0.3, 3), [0.3, 0.3, 0.3], "nothing saved: flat at the start price");
});

test("newestPrices (Supabase clean-up 2026-12-24): the first row of each outcome wins, same for the function and the old list", () => {
  // The old way: every real candle, newest first.
  const list = [
    { bet_key: "teamWinner", outcome: 0, close: 0.61 }, { bet_key: "teamWinner", outcome: 1, close: 0.39 },
    { bet_key: "teamWinner", outcome: 0, close: 0.55 }, { bet_key: "lowRound:71.5", outcome: 0, close: 0.2 },
  ];
  // The database function: one row per outcome, already the newest.
  const oneEach = [list[3], list[0], list[1]];
  const want = new Map([["teamWinner#0", 0.61], ["teamWinner#1", 0.39], ["lowRound:71.5#0", 0.2]]);
  assert.deepEqual(newestPrices(list), want);
  assert.deepEqual(newestPrices(oneEach), want);
  assert.equal(newestPrices([]).size, 0);
});
