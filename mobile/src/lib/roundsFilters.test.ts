import { test } from "node:test";
import assert from "node:assert/strict";
import type { ProfileHistoryRound } from "@/lib/platform/playerRoundsRows";
import { filteredProfileRounds, roundFilterOptions } from "./roundsFilters.ts";
const round = (datePlayed: string, name: string, source: ProfileHistoryRound["source"]) => ({ datePlayed, course: { name }, source }) as ProfileHistoryRound;
test("filters use visible history, alphabetical courses and apply the limit after other filters", () => {
  const rounds = [round("2025-03-01", "Zebra", "trip"), round("2026-01-01", "Alpha", "personal"), round("2026-02-01", "Alpha", "league")];
  assert.deepEqual(roundFilterOptions(rounds), { years: ["2026", "2025"], courses: ["Alpha", "Zebra"] });
  assert.deepEqual(filteredProfileRounds(rounds, { period: "2026", course: "Alpha", category: "play" }), [rounds[1]]);
  assert.deepEqual(filteredProfileRounds(rounds, { period: "all", course: "all", category: "trips" }), [rounds[0]]);
  const many = Array.from({ length: 25 }, (_, i) => round(`2026-01-${String(i + 1).padStart(2, "0")}`, "Alpha", "personal"));
  assert.equal(filteredProfileRounds(many, { period: "last20", course: "Alpha", category: "play" }).length, 20);
});
