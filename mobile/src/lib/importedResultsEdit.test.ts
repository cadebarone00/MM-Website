import { test } from "node:test";
import assert from "node:assert/strict";
import { editChanges, editStart, missingNassau } from "./importedResultsEdit.ts";
import type { ImportedTrip } from "@/lib/platform/pastTripModel";

const trip = (): ImportedTrip => ({
  kind: "team", name: "T", place: "P", startDate: "2025-06-06", endDate: "2025-06-07", teamNames: ["Reds", "Blues"], method: null,
  players: [{ id: "a", name: "Ann", handicap: null, team: 0 }, { id: "c", name: "Cal", handicap: null, team: 1 }],
  rounds: [{ number: 1, date: null, course: "Brute", format: "Singles", par: null }, { number: 2, date: null, course: "Highlands", format: "Singles", par: null, points: "nassau" }],
  matches: [{ round: 1, sides: [["a"], ["c"]], winner: 0 }, { round: 2, sides: [["a"], ["c"]], winner: 1, nassau: [1, 0, 1] }],
  scores: [],
});

test("nothing touched = nothing to save", () => {
  const t = trip(), start = editStart(t);
  assert.deepEqual(editChanges(t, start.rounds, start.matches), { scores: [], matches: [], rounds: [] });
});

test("points, the Nassau split and winners come out as the server expects them", () => {
  const t = trip(), { rounds, matches } = editStart(t);
  assert.deepEqual(rounds[2], { format: "Singles", perMatch: 1, nassau: true, split: [0.5, 0.5, 1] });
  rounds[1] = { ...rounds[1], perMatch: 2 };
  rounds[2] = { ...rounds[2], split: [1, 1, 2] };
  matches[0] = { ...matches[0], winner: "halved" };
  assert.deepEqual(editChanges(t, rounds, matches), { scores: [], matches: [{ index: 0, winner: "halved" }], rounds: [{ round: 1, pointsPerMatch: 2 }, { round: 2, nassauPoints: [1, 1, 2] }] });
});

test("Nassau on sends each match's parts; missing parts are caught first; Nassau off sends just the switch", () => {
  const t = trip(), { rounds, matches } = editStart(t);
  rounds[1] = { ...rounds[1], nassau: true };
  assert.equal(missingNassau(t, rounds, matches), 1);
  matches[0] = { ...matches[0], parts: [0, "halved", 0] };
  assert.equal(missingNassau(t, rounds, matches), null);
  assert.deepEqual(editChanges(t, rounds, matches).matches, [{ index: 0, winner: 0, nassau: [0, "halved", 0] }]);
  const off = editStart(t);
  off.rounds[2] = { ...off.rounds[2], nassau: false };
  assert.deepEqual(editChanges(t, off.rounds, off.matches), { scores: [], matches: [], rounds: [{ round: 2, nassau: false }] });
  // A hole-by-hole trip works its parts out itself.
  assert.equal(missingNassau({ ...t, remember: "holes" }, rounds, editStart(t).matches), null);
});

test("review fix: what the screen shows is what's saved: a Nassau split always goes with a points change", () => {
  const t = trip(), { rounds, matches } = editStart(t);
  rounds[2] = { ...rounds[2], perMatch: 2 }; // the split still shows ½ / ½ / 1
  assert.deepEqual(editChanges(t, rounds, matches).rounds, [{ round: 2, pointsPerMatch: 2, nassauPoints: [0.5, 0.5, 1] }]);
  // Nassau switched on sends the split shown, never a quarter-point default.
  const odd = trip(); odd.rounds[0].pointsPerMatch = 1.5;
  const s = editStart(odd);
  assert.deepEqual(s.rounds[1].split, [1, 1, 1.5]);
  s.rounds[1] = { ...s.rounds[1], nassau: true };
  assert.deepEqual(editChanges(odd, s.rounds, s.matches).rounds, [{ round: 1, nassau: true, nassauPoints: [1, 1, 1.5] }]);
});
