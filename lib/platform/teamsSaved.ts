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

/** Manual roster edits require an explicit unlock; names and colors follow the same rule. */
export function teamIdentityLockError(before: Record<string, unknown>, after: Record<string, unknown>): string | null {
  if (before.teamSelection !== "Manual" || !teamsAreSaved(before)) return null;
  return ["teamNames", "teamColors"].some((key) => JSON.stringify(before[key] ?? null) !== JSON.stringify(after[key] ?? null))
    ? "Unlock Teams before changing team names or colors." : null;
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

/** Teams can be changed on Trip Home: Manual teams until they're locked; a Draft or Random draw once it's done (a late joiner, a swap). */
export function canPlaceOnTeam(values: Record<string, unknown> | null | undefined): boolean {
  if (!values || (values.localCompetitionType as { team?: unknown } | undefined)?.team !== "2 Teams") return false;
  if (!values.teamSelection || values.teamSelection === "Manual") return !teamsAreSaved(values);
  return Array.isArray(values.submittedTeams) && values.submittedTeams.some((team) => Array.isArray(team) && team.length > 0);
}

const teamsNow = (values: Record<string, unknown>): number[][] => {
  const submitted = Array.isArray(values.submittedTeams) ? values.submittedTeams as number[][] : [];
  const picks = (values.teamPicks as Record<string, number> | undefined) ?? {};
  return [0, 1].map((t) => submitted.length ? submitted[t] ?? [] : Object.keys(picks).map(Number).filter((i) => picks[i] === t));
};
/** The team a player (their place in the accepted members) is on, or null. */
export const teamOf = (values: Record<string, unknown>, position: number): 0 | 1 | null => {
  const t = teamsNow(values).findIndex((ids) => ids.includes(position));
  return t < 0 ? null : t as 0 | 1;
};

/**
 * Trip Home → a player dragged to a team, or off their team (`team` null) (owner 2026-12-20). Everyone else stays where
 * they are; a captain who leaves their team stops being its captain. Null = nothing to change.
 */
export function moveToTeamPatch(values: Record<string, unknown>, position: number, team: 0 | 1 | null, profileId: string | null): Record<string, unknown> | null {
  const from = teamOf(values, position);
  if (position < 0 || from === team || !canPlaceOnTeam(values)) return null;
  const teams = teamsNow(values).map((ids, t) => t === team ? [...ids, position] : ids.filter((i) => i !== position));
  const captains = (values.draftCaptains as Record<string, string> | undefined) ?? {};
  const wasCaptain = from !== null && !!profileId && captains[String(from)] === profileId;
  return {
    submittedTeams: teams,
    // A draft's teams never carry manual picks (they'd ask to reset the draft).
    ...(values.teamSelection === "Draft" ? {} : { teamPicks: Object.fromEntries(teams.flatMap((ids, t) => ids.map((i) => [String(i), t]))) }),
    ...(!values.teamSelection ? { teamSelection: "Manual" } : {}),
    ...(wasCaptain ? { draftCaptains: Object.fromEntries(Object.entries(captains).filter(([t]) => t !== String(from))) } : {}),
  };
}

/**
 * The organizer captains the team they're on when the teams are set (owner 2026-12-20), unless that was changed: a team
 * that has a captain keeps them, and an organizer taken off as captain isn't put back (`lockedTeams` = who was on which
 * team at the last lock). `teams` = positions in `players`, the accepted members.
 */
export function withOrganizerCaptain(values: Record<string, unknown>, teams: number[][], players: { profileId: string | null; role: string }[]): Record<string, string> {
  const captains = { ...((values.draftCaptains as Record<string, string> | undefined) ?? {}) };
  const position = players.findIndex((p) => p.role === "organizer"), id = players[position]?.profileId;
  const team = teams.findIndex((ids) => ids.includes(position));
  if (!id || team < 0 || Object.values(captains).includes(id)) return captains;
  if (teams[team].some((i) => players[i]?.profileId && players[i].profileId === captains[String(team)])) return captains;
  if ((values.lockedTeams as Record<string, number> | undefined)?.[id] === team) return captains;
  return { ...captains, [String(team)]: id };
}

/**
 * Trip Home → Lock Teams / Unlock Teams (owner 2026-12-20): Manual 2 Teams trips only. Locking needs every one of the
 * trip's `players` (accepted members) on a team and neither team empty. Null = can't (or already that way).
 */
export function lockTeamsPatch(values: Record<string, unknown>, players: { profileId: string | null; role: string }[], lock: boolean): Record<string, unknown> | null {
  const manual = (values.localCompetitionType as { team?: unknown } | undefined)?.team === "2 Teams" && (!values.teamSelection || values.teamSelection === "Manual");
  if (!manual || teamsAreSaved(values) === lock) return null;
  if (!lock) return { teamsSaved: false };
  const teams = teamsNow(values), placed = new Set(teams.flat());
  if (teams.some((ids) => !ids.length) || !players.every((_, i) => placed.has(i))) return null;
  return { teamSelection: "Manual", submittedTeams: teams, teamPicks: Object.fromEntries(teams.flatMap((ids, t) => ids.map((i) => [String(i), t]))), draftCaptains: withOrganizerCaptain(values, teams, players), teamsSaved: true };
}
