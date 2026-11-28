import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { ProfileHistoryRound } from "./profileTypes.ts";
import { yesterdayRound } from "./roundRecap.ts";

const round = (datePlayed: string, source: ProfileHistoryRound["source"]) => ({ datePlayed, source }) as ProfileHistoryRound;
test("recap chooses only a non-imported round from the previous local calendar day", () => {
  const now = new Date(2026, 10, 1, 9);
  const eligible = round("2026-10-31", "personal");
  assert.equal(yesterdayRound([round("2026-11-01", "personal"), round("2026-10-31", "legacy"), eligible], now), eligible);
  assert.equal(yesterdayRound([round("2026-10-30", "trip"), round("2026-10-31", "history")], now), undefined);
});
