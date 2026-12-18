/**
 * Trip roles (owner rules 2026-12-06, spec "Trip roles from press-and-hold on Trip Home" 2026-12-13): which Assign / Remove
 * options a viewer gets for one trip member. One place for the rules, used by Trip Settings → Players (the drop-down under
 * a name) and Trip Home (press and hold a player), so the two always match.
 * - The organizer assigns 1 captain per team and 1 co-organizer per trip.
 * - Only a team's captain assigns that team's 1 co-captain (an organizer can when they're that team's captain).
 * - Captains / co-captains only for players on saved (locked) teams; captains may still be picked before a draft starts.
 * - "Assign" only while the spot is empty; the person who holds it gets "Remove".
 */
export type RoleAction =
  | { kind: "captain"; team: number; assign: boolean }
  | { kind: "coCaptain"; team: number; assign: boolean }
  | { kind: "coOrganizer"; assign: boolean };

/** An option to show. Without `action` it's a note only (e.g. "Pick your co-captain once the teams are locked"). */
export type RoleOption = { key: string; label: string; action?: RoleAction };

export type RoleInputs = {
  viewer: { profileId: string; isOrganizer: boolean; isOwner?: boolean };
  /** `id` = trip member id (co-organizers are stored by it); `isOrganizer` = the trip's organizer row. */
  member: { id: string; profileId: string | null; isOrganizer: boolean; unaccepted: boolean };
  /** Team index (as a string) → captain's profile id. */
  captains: Record<string, string>;
  coCaptains: { team: number; profileId: string }[];
  /** Co-organizer member ids; null while still loading (no co-organizer options yet). */
  coOrganizers: string[] | null;
  teamCount: number;
  teamName: (team: number) => string;
  teamsSaved: boolean;
  /** Is this player on this team? */
  onTeam: (profileId: string, team: number) => boolean;
  /** Profile ids of everyone who has joined the trip. */
  players: string[];
  /** Team Draft: `locked` = no draft room yet or a draft running; `before` = room made, draft not started. */
  draft: { locked: boolean; before: boolean };
};

export function tripRoleOptions(input: RoleInputs): RoleOption[] {
  const { viewer, member, captains, coCaptains, coOrganizers, teamCount, teamName, teamsSaved, onTeam, players, draft } = input;
  const options: RoleOption[] = [];
  const profileId = member.profileId;
  if (member.unaccepted || !profileId) return options;
  const manage = viewer.isOrganizer;
  const captainOf = (team: number) => captains[String(team)];
  const isCaptainAnywhere = Object.values(captains).includes(profileId);

  if (manage) for (let team = 0; team < teamCount; team++) {
    const current = captainOf(team) === profileId;
    if (!current && captainOf(team)) continue; // one captain per team
    if (!current && isCaptainAnywhere) continue; // already captain of another team: only Remove there
    if (draft.locked || !(draft.before || (teamsSaved && onTeam(profileId, team)) || current)) continue;
    options.push({ key: `cap-${team}`, label: `${current ? "Remove" : "Assign"} ${teamName(team)} Captain`, action: { kind: "captain", team, assign: !current } });
  }

  for (let team = 0; team < teamCount; team++) {
    const current = coCaptains.some(c => c.team === team && c.profileId === profileId);
    // Only that team's captain picks its co-captain; not themself; only someone on the team (or Remove).
    if (captainOf(team) !== viewer.profileId || (!onTeam(profileId, team) && !current) || captainOf(team) === profileId) continue;
    if (!current && (coCaptains.some(c => c.team === team) || !teamsSaved)) continue;
    options.push({ key: `co-${team}`, label: `${current ? "Remove" : "Assign"} ${teamName(team)} Co-captain`, action: { kind: "coCaptain", team, assign: !current } });
  }

  // A captain looking at their own row with no co-captain yet: say when one can be picked.
  for (let team = 0; team < teamCount; team++) {
    if (profileId !== viewer.profileId || captainOf(team) !== viewer.profileId || coCaptains.some(c => c.team === team)) continue;
    if (!teamsSaved) options.push({ key: `co-wait-${team}`, label: `Pick your ${teamName(team)} co-captain once the teams are locked.` });
    else if (!players.some(p => p !== viewer.profileId && onTeam(p, team))) options.push({ key: `co-wait-${team}`, label: `Pick your ${teamName(team)} co-captain once your team has players.` });
  }

  // One co-organizer per trip: Assign only while there's none; the co-organizer gets Remove.
  // Only the organizer themself adds / removes the co-organizer (owner 2026-12-17).
  if (manage && (viewer.isOwner ?? true) && !member.isOrganizer && coOrganizers && (coOrganizers.length === 0 || coOrganizers.includes(member.id))) {
    const isCo = coOrganizers.includes(member.id);
    options.push({ key: "coorg", label: isCo ? "Remove Co-Organizer" : "Assign Co-Organizer", action: { kind: "coOrganizer", assign: !isCo } });
  }
  return options;
}

/** The captain save: the latest saved captains with this team's captain set, or cleared when it's already them (a captain holds one team only). */
export function captainPatch(latest: Record<string, unknown>, team: number, profileId: string): Record<string, unknown> {
  const old = latest.draftCaptains && typeof latest.draftCaptains === "object" && !Array.isArray(latest.draftCaptains) ? latest.draftCaptains as Record<string, string> : {};
  const next = Object.fromEntries(Object.entries(old).filter(([key, id]) => key !== String(team) && id !== profileId));
  if (old[String(team)] !== profileId) next[String(team)] = profileId;
  return { draftCaptains: next };
}
