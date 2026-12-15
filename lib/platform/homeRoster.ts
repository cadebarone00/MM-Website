import { teamDraftSize, teamDraftTeamCount, teamLetter } from "./teamDraft.ts";

export type HomeRosterPlayer = { name: string; avatarUrl?: string | null; username?: string | null; organizer?: boolean; coOrganizer?: boolean; captain?: boolean; coCaptain?: boolean };
export function homeRosterRoles(player: HomeRosterPlayer): string {
  return [player.organizer ? "Organizer" : player.coOrganizer ? "Co-Organizer" : null, player.captain ? "Captain" : player.coCaptain ? "Co-Captain" : null].filter(Boolean).join(" & ");
}
export type HomeRosterTeam = { name: string; players: HomeRosterPlayer[] };

export function sortHomeRoster<T extends HomeRosterPlayer>(players: T[]): T[] {
  const first = (name: string) => name.trim().split(/\s+/)[0];
  return [...players].sort((a, b) => first(a.name).localeCompare(first(b.name), "en", { sensitivity: "base" })
    || a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
}

/** Keep the alphabetical order within each role, with team leaders first. */
export function sortHomeTeamLeaders<T extends HomeRosterPlayer>(players: T[]): T[] {
  const rank = (player: T) => player.captain ? 0 : player.coCaptain ? 1 : 2;
  return sortHomeRoster(players).sort((a, b) => rank(a) - rank(b));
}

/** Only replace Players once both teams uniquely cover the entire loaded roster. */
export function homeTeamRoster(input: {
  teamCompetition: boolean; players: HomeRosterPlayer[]; assignmentNames: string[];
  groups: number[][] | null; teamNames?: string[];
}): HomeRosterTeam[] | null {
  const { players, assignmentNames, groups } = input;
  // Any number of teams (2 Teams, Pairs, 3-Ball, 4-Ball), as long as every player is on exactly one.
  if (!input.teamCompetition || !players.length || !groups || groups.length < 2 || groups.some(group => !group.length)) return null;
  const indexes = groups.flat();
  if (indexes.length !== assignmentNames.length || new Set(indexes).size !== assignmentNames.length
    || indexes.some(index => !Number.isInteger(index) || index < 0 || index >= assignmentNames.length)) return null;
  const normalized = (name: string) => name.trim().toLowerCase();
  const byName = new Map(players.map(player => [normalized(player.name), player]));
  if (byName.size !== players.length || players.length !== assignmentNames.length
    || new Set(assignmentNames.map(normalized)).size !== assignmentNames.length
    || assignmentNames.some(name => !byName.has(normalized(name)))) return null;
  return groups.map((group, index) => ({
    name: input.teamNames?.[index]?.trim() || `Team ${index + 1}`,
    players: sortHomeRoster(group.map(player => byName.get(normalized(assignmentNames[player]))!)),
  }));
}

/** A team on Home with its full number of slots: who's on it, then how many slots are still Open. */
export type HomeTeamSlots = { name: string; players: HomeRosterPlayer[]; open: number };

/**
 * Home → Teams with placeholders (owner 2026-12-01): every team at its full size as soon as there's a Team Competition,
 * sized from the trip's Player amount (2 Teams + 12 players = 6 + 6). `groups` = each team's player positions (the same
 * order as `players`); a team's players fill its slots from the top and the rest are Open. Null = no team competition.
 */
export function homeTeamSlots(input: { teamType: string | null | undefined; total: number; players: HomeRosterPlayer[]; groups: number[][] | null; teamNames?: string[] }): HomeTeamSlots[] | null {
  const { teamType, players, groups } = input;
  if (!teamType) return null;
  const total = Math.max(input.total, players.length, 2);
  const count = Math.max(2, teamDraftTeamCount(teamType, total));
  const size = teamDraftSize(teamType) ?? Math.ceil(total / count);
  const used = new Set<number>();
  return Array.from({ length: count }, (_, team) => {
    const onTeam = (groups?.[team] ?? []).filter(index => Number.isInteger(index) && index >= 0 && index < players.length && !used.has(index) && !!used.add(index)).map(index => players[index]);
    return { name: input.teamNames?.[team]?.trim() || `Team ${teamLetter(team)}`, players: sortHomeRoster(onTeam), open: Math.max(0, size - onTeam.length) };
  });
}
