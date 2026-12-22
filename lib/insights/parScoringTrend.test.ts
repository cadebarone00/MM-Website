import assert from "node:assert/strict";
import test from "node:test";
import type { ProfileHistoryRound } from "../platform/playerRoundsRows";
import { parScoringTrends } from "./parScoringTrend";

test("career par trends weight recorded holes and ignore total-only rounds and missing scores", () => {
  const round = (id: string, datePlayed: string, holes: { par: number; strokes: number }[]) => ({ id, datePlayed, holes }) as ProfileHistoryRound;
  const trends = parScoringTrends([
    round("b", "2025-01-01", [{ par: 3, strokes: 5 }, { par: 3, strokes: 4 }, { par: 5, strokes: 6 }, { par: 4, strokes: 0 }]),
    round("a", "2024-01-01", [{ par: 3, strokes: 3 }, { par: 4, strokes: 5 }, { par: 5, strokes: 4 }]),
    round("c", "2026-01-01", []),
  ]);
  assert.deepEqual(trends[3], [{ date: "2024-01-01", value: 3 }, { date: "2025-01-01", value: 4 }]);
  assert.deepEqual(trends[4], [{ date: "2024-01-01", value: 5 }]);
  assert.deepEqual(trends[5], [{ date: "2024-01-01", value: 4 }, { date: "2025-01-01", value: 5 }]);
});
