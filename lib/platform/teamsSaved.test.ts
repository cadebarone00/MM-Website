import { test } from "node:test";
import assert from "node:assert/strict";
import { canPlaceOnTeam, lockTeamsPatch, moveToTeamPatch, removeFromTeamPatch, teamIdentityLockError, teamsAreSaved, withOrganizerCaptain } from "./teamsSaved.ts";

test("manual team identity requires a separately saved unlock, including stale or combined edits", () => {
  const before = { teamSelection: "Manual", teamsSaved: true, submittedTeams: [[0], [1]], teamNames: ["A", "B"], teamColors: ["maroon", "white"] };
  for (const edit of [{ teamNames: ["New", "B"] }, { teamColors: ["green", "white"] }]) {
    assert.match(teamIdentityLockError(before, { ...before, ...edit })!, /Unlock Teams/);
    assert.match(teamIdentityLockError(before, { ...before, teamsSaved: false, ...edit })!, /Unlock Teams/);
    const unlocked = { ...before, teamsSaved: false };
    assert.equal(teamIdentityLockError(unlocked, { ...unlocked, ...edit }), null);
  }
  assert.equal(teamIdentityLockError(before, { ...before, teamsSaved: false }), null);
  assert.equal(teamIdentityLockError(before, { ...before }), null);
});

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
  // Everyone else stays put.
  const teams = { ...two, teamSelection: "Manual", teamsSaved: false, submittedTeams: [[0, 2], [1]], draftCaptains: { 0: "p0", 1: "p1" } };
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
  assert.equal(moveToTeamPatch({ ...teams, teamsSaved: true }, 0, 1, null), null); // locked: unlock first
  assert.equal(moveToTeamPatch(two, -1, 1, null), null);
});

const people = (n: number) => Array.from({ length: n }, (_, i) => ({ profileId: `p${i}`, role: i === 1 ? "organizer" : "member" }));
test("locking on Trip Home: only once everyone is on a team, and unlocking", () => {
  const two = { localCompetitionType: { team: "2 Teams" }, teamSelection: "Manual" };
  const ready = { ...two, submittedTeams: [[0, 2], [1]] };
  assert.deepEqual(lockTeamsPatch(ready, people(3), true), { teamSelection: "Manual", submittedTeams: [[0, 2], [1]], teamPicks: { 0: 0, 1: 1, 2: 0 }, draftCaptains: { 1: "p1" }, teamsSaved: true });
  assert.equal(lockTeamsPatch(ready, people(4), true), null); // someone isn't on a team
  assert.equal(lockTeamsPatch({ ...two, submittedTeams: [[0, 1], []] }, people(2), true), null);
  assert.deepEqual(lockTeamsPatch({ ...ready, teamsSaved: true }, people(3), false), { teamsSaved: false });
  assert.equal(lockTeamsPatch({ ...ready, teamsSaved: true }, people(3), true), null);
  assert.equal(lockTeamsPatch({ ...ready, teamSelection: "Draft" }, people(3), false), null);
});

test("the organizer captains their team unless that was changed", () => {
  const teams = [[0, 2], [1, 3]];
  assert.deepEqual(withOrganizerCaptain({}, teams, people(4)), { 1: "p1" });
  assert.deepEqual(withOrganizerCaptain({ draftCaptains: { 0: "p0", 1: "p3" } }, teams, people(4)), { 0: "p0", 1: "p3" });
  assert.deepEqual(withOrganizerCaptain({ draftCaptains: { 1: "p0" } }, teams, people(4)), { 1: "p1" }); // that captain isn't on the team anymore
  assert.deepEqual(withOrganizerCaptain({ draftCaptains: {}, lockedTeams: { p1: 1 } }, teams, people(4)), {}); // taken off since the last lock
  assert.deepEqual(withOrganizerCaptain({ lockedTeams: { p1: 0 } }, teams, people(4)), { 1: "p1" }); // moved teams
  assert.deepEqual(withOrganizerCaptain({}, [[0], [2]], people(3)), {});
});
