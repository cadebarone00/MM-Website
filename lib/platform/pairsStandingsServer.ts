import "server-only";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import { loadPlayedTripRound } from "@/lib/platform/tripScoringServer";
import { handicapStrokes } from "@/lib/platform/countingScoresServer";
import type { PairRow, PairsMode } from "@/lib/platform/pairsStandings";
import { pairsTripRounds, pairsTripStandings } from "@/lib/platform/pairsStandingsTrip";
import type { TripRoundScoring } from "@/lib/platform/tripScoring";

/** The trip's pairs (profile ids); kept here for callers, now shared with the simulator (pairsStandingsTrip.ts). */
export { tripPairs } from "@/lib/platform/pairsStandingsTrip";

/**
 * A Pairs trip's standings (owner 2026-12-08), from the saved scores of every competition round played so far: match
 * play (the round's matchups from Match Selection → Matchups) or score, per the trip's `pairsMode`. Null when the trip
 * isn't a Pairs competition or its pairs aren't set yet. The rules are in pairsStandingsTrip.ts (shared with the
 * Trip simulator); this loads the rounds and the net handicap strokes.
 */
export async function pairsStandingsFor(trip: SavedGolfTrip): Promise<{ mode: PairsMode; rows: PairRow[] } | null> {
  const snapshot = await loadSavedTripSetup(trip);
  const values = snapshot.values as Record<string, unknown>;
  if ((values.localCompetitionType as { team?: string | null } | undefined)?.team !== "Pairs") return null;
  const loaded = new Map<number, TripRoundScoring | null>();
  await Promise.all(tripSchedule(values, snapshot.basis).slots.map(async (slot) => {
    const played = await loadPlayedTripRound(trip, slot.number).catch(() => null);
    loaded.set(slot.number, played?.status === "ok" ? played.scoring : null);
  }));
  const prepared = pairsTripRounds({ trip, values, basis: snapshot.basis, scoring: (round) => loaded.get(round) ?? null });
  if (!prepared) return null;
  const received = new Map<number, Record<string, number[]> | undefined>();
  for (const round of prepared.rounds) if (round.net) received.set(round.number, await handicapStrokes(round.everyone, prepared.nameOf, round.par));
  return pairsTripStandings(prepared, (round) => received.get(round));
}
