import test from "node:test";
import assert from "node:assert/strict";
import { withPlannedPairings } from "./plannedPairings.ts";

const members = ["a", "b", "c", "d"].map((id, i) => ({ profileId: id, displayName: id.toUpperCase(), role: i ? "member" : "organizer", invitationStatus: "accepted" })) as never;
const basis = { startDate: "2027-01-01", endDate: "2027-01-01", rounds: [{ roundNumber: 1, dayNumber: 1, playDate: "2027-01-01", courseName: "Pebble" }] } as never;
const base = { round: 1, matches: [] } as never;

test("saved matches show as scoreless pairings with names; rounds already paired are left alone", () => {
  const values = { compFormats: { "0-0": { format: "Singles", matchType: "Match Play" } }, teeMatches: { "0-0": { 0: { a: [0], b: [1] }, 1: { a: [2], b: [3] } } } };
  const out = withPlannedPairings(base, values, basis, members) as { matches: { round: number; left: { golfers: { name: string }[] }; right: { golfers: { name: string }[] } }[] };
  assert.deepEqual(out.matches.map((m) => [m.round, m.left.golfers[0].name, m.right.golfers[0].name]), [[1, "A", "B"], [1, "C", "D"]]);
  const already = { round: 1, matches: [{ round: 1 }] } as never;
  assert.equal(withPlannedPairings(already, values, basis, members), already);
});
