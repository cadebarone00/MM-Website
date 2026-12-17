import type { SavedGolfTrip } from "./golfTripCreate";
import type { GolfMatchPairing, GolfMatchPreview } from "./golfTripPreviewFixture";
import type { SetupBasis } from "./savedTripSetup";
import { memberPlaceIds } from "./predictFromSaved";
import { tripRoundMatches } from "./tripRoundMatches";
import { tripSchedule } from "./tripScheduleView";

/**
 * Owner 2026-12-16: once a round's matches are set in Match Selection, the Golf tab's team round shows who plays who
 * before anyone tees off. Adds a scoreless pairing for every saved match of a round that has no pairings yet (rounds
 * already in play keep the results engine's pairings).
 */
export function withPlannedPairings(match: GolfMatchPreview, values: Record<string, unknown>, basis: SetupBasis, members: SavedGolfTrip["members"]): GolfMatchPreview {
  const places = memberPlaceIds(members);
  const people = new Map(members.flatMap((m) => m.profileId ? [[m.profileId, m] as const] : []));
  const added: GolfMatchPairing[] = [];
  for (const slot of tripSchedule(values, basis).slots) {
    if (match.matches.some((p) => (p.round ?? match.round) === slot.number)) continue;
    for (const pair of tripRoundMatches(values, basis, slot.number, places, true)) {
      const side = (ids: string[]) => {
        const golfers = ids.map((id) => ({ name: people.get(id)?.displayName ?? "Player", hcp: 0, thru: "", score: "", teeTime: "", course: slot.course,
          avatarUrl: people.get(id)?.avatarUrl ?? null, username: people.get(id)?.username ?? null }));
        return { ...(golfers.length > 1 ? { name: golfers.map((g) => g.name).join(" / ") } : {}), golfers, thru: "" };
      };
      added.push({ round: slot.number, left: side(pair.a), right: side(pair.b), gross: null, net: null });
    }
  }
  return added.length ? { ...match, matches: [...match.matches, ...added] } : match;
}
