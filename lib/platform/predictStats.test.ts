import assert from "node:assert/strict";
import test from "node:test";
import { statsBetCancelled } from "./predictStats";

test("a stat bet is cancelled (coins back) once its round's stats are off (owner 2026-12-09)", () => {
  const rounds = [{ day: 1 }, { day: 1, stats: false as const }, { day: 2, stats: false as const }];
  assert.equal(statsBetCancelled("roundStats:1:putts:a:30.5", rounds), true);
  assert.equal(statsBetCancelled("roundStats:0:putts:a:30.5", rounds), false);
  assert.equal(statsBetCancelled("roundStats:s2:gir:a:8.5", rounds), true);
  assert.equal(statsBetCancelled("roundStats:d2:gir:a:8.5", rounds), true);
  assert.equal(statsBetCancelled("roundStats:d1:gir:a:8.5", rounds), false, "day 1 still has a round with stats");
  assert.equal(statsBetCancelled("tripStats:putts:a:60.5", rounds), false);
  assert.equal(statsBetCancelled("tripStats:putts:a:60.5", rounds.map((r) => ({ ...r, stats: false as const }))), true);
  assert.equal(statsBetCancelled("roundScore:1:a:80.5", rounds), false, "other bets never");
});
