import { test } from "node:test";
import assert from "node:assert/strict";
import { catalogStatsEvents, statsEvents } from "./statsEvents";
import type { ProfileHistoryRound } from "../platform/playerRoundsRows";

const round = (id: string, source: ProfileHistoryRound["source"], name = "Same name") => ({ id, source, sourceLabel: name, datePlayed: "2026-01-01" } as ProfileHistoryRound);
test("event stats group by stable source identity instead of event name", () => {
  const rounds = [round("trip:a:1", "trip"), round("trip:a:2", "trip"), round("trip:b:1", "trip"), round("tourney:t:1", "tourney"), round("tourney:t:2", "tourney"), round("league:l", "league"), round("personal:p", "personal")];
  assert.deepEqual(statsEvents(rounds, "Trips").map(event => event.rounds.length), [2, 1]);
  assert.deepEqual(statsEvents(rounds, "Tourneys").map(event => event.rounds.length), [2]);
  assert.deepEqual(statsEvents(rounds, "Leagues").map(event => event.rounds.length), [1]);
});
test("legacy tournament years and imported trips stay separate", () => {
  const rounds = [round("legacy:maroon:2024:r1", "legacy"), round("legacy:maroon:2024:r2", "legacy"), round("legacy:maroon:2025:r1", "legacy"), round("history:h1:r1", "history")];
  assert.deepEqual(statsEvents(rounds, "Tourneys").map(event => event.rounds.length), [2, 1]);
  assert.equal(statsEvents(rounds, "Trips").length, 1);
});

test("event cards follow the live catalog, retaining upcoming events and excluding deleted events without losing rounds", () => {
  const rounds = [round("trip:deleted:1", "trip"), round("trip:current:1", "trip")];
  const catalog = [{ key: "trip:current", name: "Current", date: "2026-04-01" }, { key: "trip:future", name: "Future", date: "2027-04-01" }];
  const events = catalogStatsEvents(catalog, rounds, "Trips");
  assert.deepEqual(events.map(event => [event.name, event.rounds.length]), [["Future", 0], ["Current", 1]]);
  assert.equal(rounds.length, 2);
});
