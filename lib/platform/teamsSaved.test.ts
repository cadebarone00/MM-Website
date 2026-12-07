import { test } from "node:test";
import assert from "node:assert/strict";
import { removeFromTeamPatch, teamsAreSaved } from "./teamsSaved.ts";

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
