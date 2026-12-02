import { test } from "node:test";
import assert from "node:assert/strict";
import { homeTeamSlots } from "./homeRoster";
import { matchDraftRounds } from "./matchDraft";
import { selectionStartError } from "./matchSelection";
import { selectionRoomTeams, selectionRoundFrom } from "./matchSelectionSetup";

// Owner 2026-12-01: team slots + matches are full size from the trip's Player amount, before anyone's on a team.
const players = [{ name: "Ann" }, { name: "Bo" }, { name: "Cy" }];

test("Home Teams: 2 Teams + 12 players = 6 + 6 slots, players fill from the top, the rest Open", () => {
  const teams = homeTeamSlots({ teamType: "2 Teams", total: 12, players, groups: [[2, 0], [1]], teamNames: ["Maroon", " "] })!;
  assert.deepEqual(teams.map(t => [t.name, t.players.map(p => p.name), t.open]), [["Maroon", ["Ann", "Cy"], 4], ["Team B", ["Bo"], 5]]);
  assert.deepEqual(homeTeamSlots({ teamType: "2 Teams", total: 12, players, groups: null })!.map(t => t.open), [6, 6], "no teams yet = all Open");
  assert.equal(homeTeamSlots({ teamType: null, total: 12, players, groups: null }), null, "no team competition = no Teams");
  assert.deepEqual(homeTeamSlots({ teamType: "Pairs", total: 8, players, groups: null })!.map(t => t.open), [2, 2, 2, 2]);
});

test("Match count follows Player amount: Singles 12 = 6 matches, Fourball 12 = 3 matches of 2 v 2", () => {
  const rounds = [{ number: 1, date: "2027-04-22", course: "Course" }];
  const setup = (format: string) => ({ playerTotal: 12, allRoundsMatch: { method: "Match Draft", draftType: "Response" },
    compFormats: { "0-0": { players: 4, pointsPerMatch: 1, matchType: "Match Play", nassau: false, scoring: "Gross", format } } });
  const singles = matchDraftRounds(setup("Singles"), rounds, 3)[0], fourball = matchDraftRounds(setup("Fourball"), rounds, 3)[0];
  assert.deepEqual([singles.matches, singles.perSide, fourball.matches, fourball.perSide], [6, 1, 3, 2]);
});

test("Selection Room opens with no teams: empty rosters, saved names, Start blocked with a clear message", () => {
  const teams = selectionRoomTeams({ teamNames: ["Maroon", "White"] }, ["p0", "p1"]);
  assert.deepEqual(teams, { rosters: [[], []], captains: [null, null], teamNames: ["Maroon", "White"] });
  const round = selectionRoundFrom({ key: "0-0", number: 1, course: "C", format: "Singles", matches: 6, perSide: 1, type: "Response", when: "" })!;
  assert.equal(selectionStartError(round, teams.rosters), "Set the teams first (Settings → Teams).");
  assert.deepEqual(selectionRoomTeams({ submittedTeams: [[0], []] }, ["p0", "p1"]).rosters, [["p0"], []], "half-set teams still show");
});
