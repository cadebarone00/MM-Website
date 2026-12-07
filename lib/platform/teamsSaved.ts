/**
 * Save Teams (owner 2026-12-06, project_specs.md "Save Teams"): only players on saved teams can be made a team's
 * captain or co-captain. Manual teams are saved when the organizer taps Save Teams (`teamsSaved`); a finished Draft or
 * Random draw counts as saved once its teams are stored (`submittedTeams`). Any change to a saved Manual team unsaves it.
 */
export function teamsAreSaved(values: Record<string, unknown> | null | undefined): boolean {
  if (!values) return false;
  const teams = values.submittedTeams;
  const filled = Array.isArray(teams) && teams.length > 0 && teams.every((team) => Array.isArray(team) && team.length > 0);
  if (!filled) return false;
  return values.teamSelection === "Manual" ? values.teamsSaved === true : values.teamSelection === "Draft" || values.teamSelection === "Random";
}

/**
 * Taking a player off a team. Returns the settings to save: the new picks + teams, `teamsSaved: false`, and the team's
 * captain cleared if it was them. (Their co-captain role is cleared separately, before this saves.)
 */
export function removeFromTeamPatch(values: Record<string, unknown>, position: number, teamCount: number, profileId: string | null): Record<string, unknown> {
  const picks = { ...((values.teamPicks as Record<string, number> | undefined) ?? {}) };
  const team = picks[position];
  delete picks[position];
  const ids = Object.keys(picks).map(Number);
  const patch: Record<string, unknown> = {
    teamPicks: picks,
    submittedTeams: Array.from({ length: teamCount }, (_, t) => ids.filter((i) => picks[i] === t).sort((a, b) => a - b)),
    teamsSaved: false,
  };
  const captains = (values.draftCaptains as Record<string, string> | undefined) ?? {};
  if (profileId && team !== undefined && captains[String(team)] === profileId) {
    const next = { ...captains };
    delete next[String(team)];
    patch.draftCaptains = next;
  }
  return patch;
}
