import assert from "node:assert/strict";
import test from "node:test";
import type { SavedGolfTrip } from "./golfTripCreate.ts";
import { matchDraftRounds } from "./matchDraft.ts";
import { boxSessionFrom } from "./matchSelectionBoxRun.ts";
import { selectionSourceRounds } from "./matchSelectionSetup.ts";

// The Maroon Masters on 2026-12-06: 8 saved rounds (2 a day, days 2-5), golf_days 4, but setup.basis.rounds was empty.
const rounds = [1, 2, 3, 4, 5, 6, 7, 8].map(n => ({ roundNumber: n, dayNumber: Math.ceil(n / 2) + 1, playDate: `2027-01-0${Math.ceil(n / 2) + 5}`, courseName: `Course ${n}` }));
const trip = { trip: { golf_days: 4, start_date: "2027-01-05", end_date: "2027-01-10" }, members: [], rounds } as unknown as SavedGolfTrip;

test("Match Selection reads the trip's saved rounds (like the trip page), in order with their courses", () => {
  const out = selectionSourceRounds(trip);
  assert.equal(out.length, 8);
  assert.deepEqual(out[0], { number: 1, date: "2027-01-06", course: "Course 1", format: undefined });
  assert.deepEqual(out[7], { number: 8, date: "2027-01-09", course: "Course 8", format: undefined });
});

test("a Round 1 & 2 box is found from those rounds (it was refused when the rounds came from an empty basis)", () => {
  const setup = {
    roundsPerDay: { 0: 0, 1: 2, 2: 2, 3: 2, 4: 2 },
    compFormats: { "1-0": { format: "Singles", matchType: "Match Play", players: 9 }, "1-1": { format: "Singles", matchType: "Match Play", players: 9 } },
    matchSelectionBoxes: [{ id: "b1", method: "Match Draft", draftType: "Response", firstTeam: 0, rounds: ["1-0", "1-1"], date: "2027-01-05", time: "22:00" }],
  };
  assert.equal(boxSessionFrom(matchDraftRounds(setup, [], 9), "b1"), null);
  const session = boxSessionFrom(matchDraftRounds(setup, selectionSourceRounds(trip), 9), "b1");
  assert.ok(session);
  assert.deepEqual(session.rounds.map(round => round.number), [1, 2]);
});

test("a trip with no rounds gives none", () => {
  assert.deepEqual(selectionSourceRounds({ ...trip, rounds: [], trip: { ...trip.trip, golf_days: 0 } } as SavedGolfTrip), []);
});
