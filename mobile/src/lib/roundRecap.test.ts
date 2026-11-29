import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { ProfileHistoryRound } from "./profileTypes.ts";
import { catchUpRound, parseSeen, recapIds, recentEnough, sourceOf, withSeen } from "./roundRecap.ts";

const round = (id: string, datePlayed: string, source: ProfileHistoryRound["source"]) => ({ id, datePlayed, source }) as ProfileHistoryRound;

test("recent enough: today and the two days before", () => {
  const now = new Date(2026, 10, 3, 9);
  assert.ok(recentEnough("2026-11-03", now));
  assert.ok(recentEnough("2026-11-01", now));
  assert.ok(!recentEnough("2026-10-31", now));
  assert.ok(!recentEnough("2026-11-04", now));
});

test("catch-up: only recent unseen Play or League rounds", () => {
  const now = new Date(2026, 10, 3, 9);
  const play = round("personal:me:r1", "2026-11-02", "personal");
  const league = round("league:L1", "2026-11-03", "league");
  assert.equal(catchUpRound([round("trip:t:r", "2026-11-03", "trip"), play], now, []), play);
  assert.equal(catchUpRound([league, play], now, ["league:L1"]), play);
  assert.equal(catchUpRound([round("personal:me:old", "2026-10-20", "personal"), round("h", "2026-11-03", "history")], now, []), undefined);
});

test("seen list: no repeats, capped, bad storage reads as empty", () => {
  assert.deepEqual(withSeen(["a", "b"], "a"), ["b", "a"]);
  assert.deepEqual(withSeen(["a", "b", "c"], "d", 3), ["b", "c", "d"]);
  assert.deepEqual(parseSeen("not json"), []);
  assert.deepEqual(parseSeen(JSON.stringify(["x", 3])), ["x"]);
  assert.deepEqual(parseSeen(null), []);
});

test("ids and their sources", () => {
  assert.equal(recapIds.personal("me", "r1"), "personal:me:r1");
  assert.equal(recapIds.trip("t", "r"), "trip:t:r");
  assert.equal(recapIds.tourney("x", 2), "tourney:x:2");
  assert.deepEqual(sourceOf("personal:me:r1"), { kind: "personal", roundId: "r1" });
  assert.deepEqual(sourceOf(recapIds.league("L1")), { kind: "league", leagueId: "L1" });
  assert.equal(sourceOf("trip:t:r"), null);
});
