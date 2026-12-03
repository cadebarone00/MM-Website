import type { VisibleSpot } from "@/lib/platform/matchSelection";

export const selectionSpotKey = (spot: Pick<VisibleSpot, "match" | "team" | "slot">) => `${spot.match}:${spot.team}:${spot.slot}`;

/** Only transitions after the initial load animate; paired slots revealed together enter top first. */
export function newSelectionReveals(previous: VisibleSpot[] | null, current: VisibleSpot[]): Map<string, number> {
  if (!previous) return new Map();
  const before = new Map(previous.map(spot => [selectionSpotKey(spot), spot]));
  const fresh = current.filter(spot => spot.submitted && !spot.hidden && spot.profileId && !before.get(selectionSpotKey(spot))?.submitted)
    .sort((a, b) => a.match - b.match || a.team - b.team || a.slot - b.slot);
  const keys = new Set(fresh.map(selectionSpotKey));
  return new Map(fresh.map(spot => [selectionSpotKey(spot), spot.slot > 0 && keys.has(selectionSpotKey({ ...spot, slot: 0 })) ? 3000 : 0]));
}
