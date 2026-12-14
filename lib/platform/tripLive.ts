import type { TripRoundScoring } from "./tripScoring.ts";

/** Live signal: the broadcast channel of one trip. Public by name; it carries only "round N changed", never scores. */
export const tripChannel = (tripId: string) => `trip-scores:${tripId}`;

export function roundChangedMessage(round: number): { event: "round"; payload: { round: number } } {
  return { event: "round", payload: { round } };
}

/** The played rounds with `fresh` swapped in by round number (added in round order when new). */
export function mergePlayed(played: TripRoundScoring[], fresh: TripRoundScoring): TripRoundScoring[] {
  if (played.some((r) => r.roundNumber === fresh.roundNumber)) return played.map((r) => (r.roundNumber === fresh.roundNumber ? fresh : r));
  return [...played, fresh].sort((a, b) => a.roundNumber - b.roundNumber);
}
