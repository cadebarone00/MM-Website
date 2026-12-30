import type { SavedGolfTrip } from "../golfTripCreate.ts";
import type { TripSetupSnapshot } from "../savedTripSetup.ts";
import type { TripRoundScoring } from "../tripScoring.ts";
import { tripFacts } from "./fromTrip.ts";
import { roundFinished } from "./state.ts";

/** One seat of one trip round, as read straight from the scoring tables (server.ts). */
export interface SeatLoad { round: number; id: string; submittedAt: string | null }

/**
 * Is each scheduled round finished? One answer per round, in round order (index 0 = the first round), from every seat
 * of the trip in one go. For callers that only need "finished" (Predict's settling, the day being done) and so don't load
 * each round's full scoring. The rule itself is state.ts's roundFinished; nothing is decided here.
 */
export function roundsFinished(trip: SavedGolfTrip, setup: TripSetupSnapshot, seats: SeatLoad[]): boolean[] {
  const empty = tripFacts(trip, setup, []);
  // Every scheduled round is known here (a round with no seats simply has nobody in it yet), so nothing is `unknown`.
  const scoring = empty.rounds.map((r) => ({
    roundId: "", roundNumber: r.number, entries: [],
    groups: [{ id: "", groupNumber: 1, lockedAt: null, startedAt: null,
      players: seats.filter((s) => s.round === r.number).map((s) => ({ profileId: s.id, displayName: "", playOrder: 0, side: null, attesterProfileId: null, submittedAt: s.submittedAt, startedAt: null })) }],
  })) satisfies TripRoundScoring[];
  const facts = tripFacts(trip, setup, scoring);
  return facts.rounds.map((r) => roundFinished(facts, r.number));
}
