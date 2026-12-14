import type { TripRoundScoring } from "./tripScoring.ts";

/** Live signal: the broadcast channel of one trip. Public by name; it carries only "round N changed", never scores. */
export const tripChannel = (tripId: string) => `trip-scores:${tripId}`;

export function roundChangedMessage(round: number): { event: "round"; payload: { round: number } } {
  return { event: "round", payload: { round } };
}

/** After a quiet reload (?played=skip): the played rounds on screen right now (never an older copy taken before the reload), unless the server sent its own. */
export function playedAfterReload(onScreen: TripRoundScoring[] | undefined, fromServer: TripRoundScoring[] | undefined): TripRoundScoring[] | undefined {
  return fromServer ?? onScreen;
}

/** The played rounds with `fresh` swapped in by round number (added in round order when new). */
export function mergePlayed(played: TripRoundScoring[], fresh: TripRoundScoring): TripRoundScoring[] {
  if (played.some((r) => r.roundNumber === fresh.roundNumber)) return played.map((r) => (r.roundNumber === fresh.roundNumber ? fresh : r));
  return [...played, fresh].sort((a, b) => a.roundNumber - b.roundNumber);
}
