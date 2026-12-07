import { test } from "node:test";
import assert from "node:assert/strict";
import { cardComplete, cardReminderDue, dueLeagueTees, finalPlaces, matchupFor, newCaptains, placeLabel, planMatchPushes, roundList, savedTeams } from "./eventPushPlans.ts";

const names: Record<string, string> = { a: "Cade", b: "Sam", c: "Collin", d: "Ty" };
const nameOf = (id: string) => names[id] ?? "?";

test("matchupFor: singles and team matches, from each player's side", () => {
  const singles = [{ match: 0, team: 0 as const, profileId: "a" }, { match: 0, team: 1 as const, profileId: "c" }];
  assert.equal(matchupFor(singles, "a", nameOf), "you vs Collin");
  assert.equal(matchupFor(singles, "c", nameOf), "you vs Cade");
  const fourball = [{ match: 1, team: 0 as const, profileId: "a" }, { match: 1, team: 0 as const, profileId: "b" }, { match: 1, team: 1 as const, profileId: "c" }, { match: 1, team: 1 as const, profileId: "d" }];
  assert.equal(matchupFor(fourball, "b", nameOf), "you & Cade vs Collin & Ty");
  assert.equal(matchupFor(fourball, "x", nameOf), null);
  assert.equal(matchupFor([{ match: 0, team: 0, profileId: "a" }], "a", nameOf), null);
});

test("planMatchPushes: one round gets the matchup, several rounds get the list", () => {
  const r1 = { number: 1, spots: [{ match: 0, team: 0 as const, profileId: "a" }, { match: 0, team: 1 as const, profileId: "c" }] };
  const r2 = { number: 2, spots: [{ match: 0, team: 0 as const, profileId: "a" }, { match: 0, team: 1 as const, profileId: "d" }] };
  const one = planMatchPushes([r1], nameOf);
  assert.deepEqual(one.find((p) => p.profileId === "a"), { profileId: "a", rounds: [1], round: 1, matchup: "you vs Collin" });
  const two = planMatchPushes([r2, r1], nameOf);
  assert.deepEqual(two.find((p) => p.profileId === "a"), { profileId: "a", rounds: [1, 2], round: null, matchup: null });
  assert.deepEqual(two.find((p) => p.profileId === "d")?.matchup, "you vs Cade");
});

test("roundList and placeLabel", () => {
  assert.equal(roundList([3, 1, 2]), "1–3");
  assert.equal(roundList([1, 3]), "1 and 3");
  assert.equal(roundList([1, 3, 4]), "1, 3 and 4");
  assert.equal(roundList([2]), "2");
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 23].map((n) => placeLabel(n, false)), ["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "23rd"]);
  assert.equal(placeLabel(2, true), "T2");
});

test("finalPlaces: lowest first, ties share a place", () => {
  const out = finalPlaces([{ profileId: "a", strokes: 80, toPar: 8 }, { profileId: "b", strokes: 75, toPar: 3 }, { profileId: "c", strokes: 80, toPar: 8 }, { profileId: "d", strokes: 90, toPar: 18 }]);
  assert.deepEqual(out.map((r) => [r.profileId, r.place]), [["b", "1st"], ["a", "T2"], ["c", "T2"], ["d", "4th"]]);
});

test("savedTeams and newCaptains read the setup", () => {
  assert.deepEqual(savedTeams({ submittedTeams: [[0, 2], [1]], teamNames: ["Maroon", " "] }, ["a", "b", "c"]), [{ name: "Maroon", players: ["a", "c"] }, { name: "Team B", players: ["b"] }]);
  assert.deepEqual(newCaptains({ draftCaptains: { "0": "a" } }, { draftCaptains: { "0": "a", "1": "c" } }), [{ team: 1, profileId: "c" }]);
  assert.deepEqual(newCaptains(null, { draftCaptains: { "0": "b" } }), [{ team: 0, profileId: "b" }]);
  assert.deepEqual(newCaptains({ draftCaptains: { "0": "a" } }, { draftCaptains: {} }), []);
});

test("card reminder: every hole scored, due 30 minutes after first seen", () => {
  assert.equal(cardComplete([{ strokes: 4 }, { strokes: 5 }]), true);
  assert.equal(cardComplete([{ strokes: 4 }, { strokes: null }]), false);
  assert.equal(cardComplete([]), false);
  const seen = "2026-12-06T18:00:00.000Z";
  assert.equal(cardReminderDue(seen, new Date("2026-12-06T18:29:00.000Z")), false);
  assert.equal(cardReminderDue(seen, new Date("2026-12-06T18:30:00.000Z")), true);
});

test("league tee times: 20–35 minutes away, only groups with a time and players", () => {
  const g = (time: string, players = ["a"]) => ({ leagueId: "L", date: "2026-12-06", group: 1, time, players });
  const now = "2026-12-06T08:00";
  assert.deepEqual(dueLeagueTees([g("08:30"), g("08:20"), g("08:36"), g(""), g("08:25", [])], now).map((x) => x.time), ["08:30"]);
  assert.deepEqual(dueLeagueTees([g("07:59")], now), []);
});
