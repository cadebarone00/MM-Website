import type { PlayerRound, PlayerRoundHole } from "./playerRounds";
import { groupStarted, type TripRoundScoring } from "./tripScoring";
import { tripStats, type TripStatsRow, type TripStatsTotals } from "./tripStats";

/**
 * A live trip's stats from its played scorecards (owner 2026-12-16: the trip player sheet's Trip Average / Trip Low and the
 * Stats tab were blank on real trips). A player's round counts once all 18 of their own holes are in; later copies of the
 * same round number replace earlier ones.
 */
export function liveTripStats(tripId: string, played: TripRoundScoring[], members: { profileId: string; name: string }[]):
  { players: (TripStatsRow & { name: string })[]; trip: TripStatsTotals | null; rounds: (PlayerRound & { roundNumber: number })[] } {
  const byNumber = new Map<number, TripRoundScoring>();
  for (const round of played) byNumber.set(round.roundNumber, round);
  const rounds: (PlayerRound & { roundNumber: number })[] = [];
  for (const round of byNumber.values()) {
    const pars = round.pars?.pars ?? [];
    for (const { profileId } of members) {
      const own = round.entries.filter((e) => e.scoredProfileId === profileId && e.enteredByProfileId === profileId && e.strokes != null);
      const holes: PlayerRoundHole[] = Array.from({ length: 18 }, (_, i) => own.find((e) => e.hole === i + 1))
        .flatMap((e) => e ? [{ number: e.hole, par: pars[e.hole - 1] ?? 0, strokes: e.strokes!, putts: e.putts, fairway: e.fairway, green: e.green }] : []);
      if (holes.length !== 18) continue;
      rounds.push({ id: `${round.roundId}:${profileId}`, profileId, source: "trip", tripId, datePlayed: "", course: { ref: round.pars?.courseRef ?? null, name: round.pars?.courseName ?? "", place: "" },
        tee: null, holesPlayed: 18, format: "", holes, total: holes.reduce((sum, h) => sum + h.strokes, 0), countsForHandicap: false, notCountedReason: null,
        differential: null, enteredBy: "player", status: "submitted", roundNumber: round.roundNumber });
    }
  }
  const stats = tripStats(rounds, tripId);
  const rowOf = new Map(stats.players.map((row) => [row.profileId, row]));
  const players = members.map(({ profileId, name }) => ({ ...(rowOf.get(profileId) ?? { profileId, rounds: 0, scoringAvg: null, puttsAvg: null, fairwayPct: null, greenPct: null }), name }));
  return { players, trip: stats.trip, rounds };
}

/** Has the trip's golf started: any group pressed Start, or any score is in (owner 2026-12-20). */
export const tripStarted = (played: Pick<TripRoundScoring, "groups" | "entries">[]) =>
  played.some((round) => round.groups.some(groupStarted) || round.entries.some((e) => e.strokes != null));
