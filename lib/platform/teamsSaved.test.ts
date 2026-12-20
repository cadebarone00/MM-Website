import { test } from "node:test";
import assert from "node:assert/strict";
import { canPlaceOnTeam, moveToTeamPatch, removeFromTeamPatch, teamsAreSaved } from "./teamsSaved.ts";

test("Manual teams count as saved only after Save Teams, with every team filled", () => {
  const manual = { teamSelection: "Manual", submittedTeams: [[0, 2], [1, 3]] };
  assert.equal(teamsAreSaved(manual), false);
  assert.equal(teamsAreSaved({ ...manual, teamsSaved: true }), true);
  assert.equal(teamsAreSaved({ ...manual, teamsSaved: true, submittedTeams: [[0], []] }), false);
  assert.equal(teamsAreSaved({ ...manual, teamsSaved: true, submittedTeams: null }), false);
});

test("a finished Draft or Random draw counts as saved; nothing set up does not", () => {
  assert.equal(teamsAreSaved({ teamSelection: "Draft", submittedTeams: [[0], [1]] }), true);
  assert.equal(teamsAreSaved({ teamSelection: "Random", submittedTeams: [[0], [1]] }), true);
  assert.equal(teamsAreSaved({ teamSelection: "Draft", submittedTeams: null }), false);
  assert.equal(teamsAreSaved({ teamSelection: null, submittedTeams: [[0], [1]] }), false);
  assert.equal(teamsAreSaved(undefined), false);
});

test("taking a player off a team unsaves the teams and rebuilds them", () => {
  const values = { teamSelection: "Manual", teamsSaved: true, teamPicks: { 0: 0, 1: 1, 2: 0, 3: 1 }, draftCaptains: { 0: "p0", 1: "p1" } };
  const patch = removeFromTeamPatch(values, 2, 2, "p2");
  assert.equal(patch.teamsSaved, false);
  assert.deepEqual(patch.teamPicks, { 0: 0, 1: 1, 3: 1 });
  assert.deepEqual(patch.submittedTeams, [[0], [1, 3]]);
  assert.equal("draftCaptains" in patch, false, "a non-captain leaves the captains alone");
});

test("taking the captain off their team clears that team's captain only", () => {
  const values = { teamPicks: { 0: 0, 1: 1 }, draftCaptains: { 0: "p0", 1: "p1" } };
  assert.deepEqual(removeFromTeamPatch(values, 0, 2, "p0").draftCaptains, { 1: "p1" });
});

test("moving a player: onto a team, across, off, locked, drafted and not allowed", () => {
  const two = { localCompetitionType: { team: "2 Teams" } };
  assert.deepEqual(moveToTeamPatch(two, 1, 1, "p1"), { submittedTeams: [[], [1]], teamPicks: { 1: 1 }, teamSelection: "Manual" });
  // Only picks saved so far: they're kept.
  assert.deepEqual(moveToTeamPatch({ ...two, teamPicks: { 0: 0 } }, 2, 1, null)?.submittedTeams, [[0], [2]]);
  // Locked teams stay locked (teamsSaved isn't touched), everyone else stays put.
  const teams = { ...two, teamSelection: "Manual", teamsSaved: true, submittedTeams: [[0, 2], [1]], draftCaptains: { 0: "p0", 1: "p1" } };
  const added = moveToTeamPatch(teams, 3, 1, "p3")!;
  assert.deepEqual(added.submittedTeams, [[0, 2], [1, 3]]);
  assert.equal("teamsSaved" in added || "draftCaptains" in added, false);
  // Across and off; a captain who leaves stops being captain.
  assert.deepEqual(moveToTeamPatch(teams, 2, 1, "p2"), { submittedTeams: [[0], [1, 2]], teamPicks: { 0: 0, 1: 1, 2: 1 } });
  assert.deepEqual(moveToTeamPatch(teams, 0, null, "p0"), { submittedTeams: [[2], [1]], teamPicks: { 1: 1, 2: 0 }, draftCaptains: { 1: "p1" } });
  // A finished draft takes a late joiner without manual picks; one still to come doesn't.
  assert.deepEqual(moveToTeamPatch({ ...two, teamSelection: "Draft", submittedTeams: [[0], [1]] }, 2, 0, null), { submittedTeams: [[0, 2], [1]] });
  assert.equal(canPlaceOnTeam({ ...two, teamSelection: "Draft", submittedTeams: [] }), false);
  assert.equal(canPlaceOnTeam({ localCompetitionType: { team: "Pairs" } }), false);
  assert.equal(moveToTeamPatch(teams, 0, 0, null), null);
  assert.equal(moveToTeamPatch(two, -1, 1, null), null);
});
