import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { MatchSelectionResponse, VisibleSpot } from "./matchSelection.ts";
import { selectionAvailability } from "./selectionAvailability.ts";

const spot = (profileId: string | null, team: 0 | 1, hidden = false, submitted = false): VisibleSpot => ({ match: 0, slot: 0, team, profileId, hidden, submitted, placedAt: "2026-12-02T00:00:00Z" });
const base: Pick<MatchSelectionResponse, "spots" | "members" | "rosters"> = {
  members: [{ profileId: "a", name: "A" }, { profileId: "b", name: "B" }, { profileId: "c", name: "C" }],
  rosters: [["a", "b"], ["c"]], spots: [],
};

test("both pending and submitted picks are unavailable only in their own round", () => {
  const firstRound = { ...base, spots: [spot("a", 0), spot("c", 1, false, true)] };
  assert.deepEqual(selectionAvailability(firstRound, 0).players.map((p) => p.profileId), ["b"]);
  assert.deepEqual(selectionAvailability(firstRound, 1).players, []);
  assert.deepEqual(selectionAvailability(base, 0).players.map((p) => p.profileId), ["a", "b"]);
  assert.deepEqual(selectionAvailability(base, 1).players.map((p) => p.profileId), ["c"]);
});

test("hidden picks cannot be identified by comparing the available list", () => {
  const response = { ...base, spots: [spot(null, 0, true)] };
  assert.deepEqual(selectionAvailability(response, 0), { hidden: true, players: [] });
  assert.deepEqual(selectionAvailability(response, 1).players.map((p) => p.profileId), ["c"]);
});
