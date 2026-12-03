import type { MatchSelectionResponse, SelectionMember, Side } from "./matchSelection";

/** Availability is scoped to this response's round; hidden picks must not be exposed by elimination. */
export function selectionAvailability(data: Pick<MatchSelectionResponse, "spots" | "members" | "rosters">, team: Side): { hidden: boolean; players: SelectionMember[] } {
  const spots = data.spots.filter((spot) => spot.team === team);
  if (spots.some((spot) => spot.hidden)) return { hidden: true, players: [] };
  const used = new Set(spots.flatMap((spot) => spot.profileId ? [spot.profileId] : []));
  const members = new Map(data.members.map((member) => [member.profileId, member]));
  return { hidden: false, players: data.rosters[team].filter((id) => !used.has(id)).flatMap((id) => {
    const player = members.get(id);
    return player ? [player] : [];
  }) };
}
