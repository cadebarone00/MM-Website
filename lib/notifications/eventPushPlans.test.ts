import { test } from "node:test";
import assert from "node:assert/strict";
import { cardComplete, cardReminderDue, dueLeagueTees, finalPlaces, matchupFor, newCaptains, removedCaptains, placeLabel, planMatchPushes, roundList, savedTeams, teamMap, planTeamChange, movesText, withLockedTeams } from "./eventPushPlans.ts";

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

test("teamMap: profile id → team number from the saved teams", () => {
  assert.deepEqual(teamMap({ submittedTeams: [[0, 2], [1]] }, ["a", "b", "c"]), { a: 0, c: 0, b: 1 });
  assert.deepEqual(teamMap({}, ["a"]), {});
});

test("planTeamChange: no change, one move, a trade, several moves", () => {
  const before = { a: 0, b: 0, c: 1, d: 1 };
  assert.equal(planTeamChange(before, { ...before }), null);
  assert.deepEqual(planTeamChange(before, { ...before, b: 1 }), { kind: "teamMove", move: { profileId: "b", team: 1 } });
  assert.deepEqual(planTeamChange(before, { a: 1, b: 0, c: 0, d: 1 }), { kind: "teamTrade", a: { profileId: "a", team: 1 }, b: { profileId: "c", team: 0 } });
  const many = planTeamChange(before, { a: 1, b: 1, c: 0, d: 1 });
  assert.equal(many?.kind, "teamsChanged");
  // Two moves to the same team aren't a trade.
  assert.equal(planTeamChange(before, { a: 1, b: 1, c: 1, d: 1 })?.kind, "teamsChanged");
  // A new player placed on a team counts as a move; someone taken off without a new team doesn't.
  assert.deepEqual(planTeamChange(before, { ...before, e: 0 }), { kind: "teamMove", move: { profileId: "e", team: 0 } });
  const { d: _gone, ...withoutD } = before;
  assert.equal(planTeamChange(before, withoutD), null);
});

test("movesText lists moves and folds the rest into '+ N more' to fit", () => {
  assert.equal(movesText([{ name: "Ty", team: "Gold" }, { name: "Sam", team: "Maroon" }]), "Ty → Gold, Sam → Maroon");
  const long = Array.from({ length: 8 }, (_, i) => ({ name: `Christopher Montgomery ${i}`, team: "The Thursday Night Sandbaggers" }));
  const text = movesText(long);
  assert.ok(text.length <= 170, text);
  assert.match(text, /\+ \d more$/);
});

test("withLockedTeams: lock saves the teams, unlock keeps the locked ones, the phone can't set it", () => {
  const ids = ["a", "b", "c"];
  const locked = { teamSelection: "Manual", teamsSaved: true, submittedTeams: [[0], [1, 2]] };
  assert.deepEqual(withLockedTeams(null, { ...locked, lockedTeams: { x: 9 } }, ids).lockedTeams, { a: 0, b: 1, c: 1 });
  const unlocked = { ...locked, teamsSaved: false, submittedTeams: [[0, 1], [2]] };
  assert.deepEqual(withLockedTeams(locked, unlocked, ids).lockedTeams, { a: 0, b: 1, c: 1 });
  assert.deepEqual(withLockedTeams({ ...unlocked, lockedTeams: { a: 0, b: 1, c: 1 } }, unlocked, ids).lockedTeams, { a: 0, b: 1, c: 1 });
  assert.equal("lockedTeams" in withLockedTeams(null, { teamSelection: "Manual", lockedTeams: { a: 1 } }, ids), false);
});

// Trip roles (owner 2026-12-17): captains removed or replaced hear it.
test("removedCaptains: removed or replaced captains, not unchanged ones", () => {
  const before = { draftCaptains: { 0: "cade", 1: "jake" } };
  assert.deepEqual(removedCaptains(before, { draftCaptains: { 0: "cade", 1: "drew" } }), [{ team: 1, profileId: "jake" }], "replaced");
  assert.deepEqual(removedCaptains(before, { draftCaptains: { 0: "cade" } }), [{ team: 1, profileId: "jake" }], "removed");
  assert.deepEqual(removedCaptains(before, before), []);
  assert.deepEqual(removedCaptains(null, before), [], "first captains: nothing removed");
});
