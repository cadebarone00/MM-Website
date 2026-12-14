import type { TripRoundScoring } from "../tripScoring.ts";
import { DEFAULT_PAR, type RoundRules } from "./types.ts";

/** Test only: one group, own entries (scored and entered by the player). null = hole not entered. */
export function card(round: number, players: Record<string, (number | null)[]>, startHole?: number): TripRoundScoring {
  const entries = Object.entries(players).flatMap(([id, holes]) => holes.flatMap((strokes, i) => strokes === null ? [] : [{
    scoredProfileId: id, enteredByProfileId: id, hole: i + 1, strokes, putts: null, fairway: null, green: null,
    penaltyFairway: false, penaltyGreen: false, clientUpdatedAt: "", version: 1,
  }]));
  return { roundId: `r${round}`, roundNumber: round,
    groups: [{ id: "g1", groupNumber: 1, lockedAt: null, ...(startHole ? { startHole } : {}), players: Object.keys(players).map(profileId => ({ profileId })) }],
    entries } as unknown as TripRoundScoring;
}

export function rules(over: Partial<RoundRules> = {}): RoundRules {
  return { round: 1, inCompetition: true, format: "Singles", matchType: "Match Play", pointsPerMatch: 1, nassau: false, scoring: "Gross", par: DEFAULT_PAR, ...over };
}
