import { strict as assert } from "node:assert";
import { test } from "node:test";
import { friendRoundSummary } from "./friendRoundSummary.ts";
import type { ProfileHistoryRound } from "../platform/playerRoundsRows";

test("uses the latest visible round and only scores complete cards", () => {
  const round = (datePlayed: string, holes: { par: number; strokes: number }[]) => ({ datePlayed, holesPlayed: 9, holes }) as ProfileHistoryRound;
  const holes = Array.from({ length: 9 }, () => ({ par: 4, strokes: 5 }));
  assert.deepEqual(friendRoundSummary([round("2026-12-07", holes), round("2026-12-10", holes)]), { lastPlayed: "2026-12-10", lastToPar: 9, lastStrokes: 45, lastCourse: null });
  assert.deepEqual(friendRoundSummary([round("2026-12-10", holes.slice(0, 8))]), { lastPlayed: "2026-12-10", lastToPar: null, lastStrokes: null, lastCourse: null });
});
