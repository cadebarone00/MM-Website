import type { PlayerRound, PlayerRoundHole } from "./playerRounds";
import { groupStarted, type TripRoundScoring } from "./tripScoring";
import { tripStats, type TripStatsRow, type TripStatsTotals } from "./tripStats";

/**
 * A live trip's stats from its played scorecards (owner 2026-12-16: the trip player sheet's Trip Average / Trip Low and the
 * Stats tab were blank on real trips). A READER only: it lists each player's card as saved on the trip; the numbers come
 * from the Stats truth through `tripStats`.
 * A card counts once its player SUBMITTED it (owner 2026-12-30: the submitted card is the trip's one true value; a full
 * card nobody submitted does not count yet). Later copies of the same round number replace earlier ones.
 * `ownBall`: false for a shared-ball round (alt shot, scramble), which has no player cards.
 */
export function liveTripStats(tripId: string, played: TripRoundScoring[], members: { profileId: string; name: string }[], ownBall: (roundNumber: number) => boolean = () => true):
  { players: (TripStatsRow & { name: string })[]; trip: TripStatsTotals | null; rounds: (PlayerRound & { roundNumber: number })[] } {
  const byNumber = new Map<number, TripRoundScoring>();
  for (const round of played) byNumber.set(round.roundNumber, round);
  const rounds: (PlayerRound & { roundNumber: number })[] = [];
  for (const round of byNumber.values()) {
    if (!ownBall(round.roundNumber)) continue;
    const pars = round.pars?.pars ?? [];
    for (const { profileId } of members) {
      if (!round.groups.some((g) => g.players.some((p) => p.profileId === profileId && !!p.submittedAt))) continue;
      const own = round.entries.filter((e) => e.scoredProfileId === profileId && e.enteredByProfileId === profileId && e.strokes != null);
      const holes: PlayerRoundHole[] = Array.from({ length: 18 }, (_, i) => own.find((e) => e.hole === i + 1))
        .flatMap((e) => e ? [{ number: e.hole, par: pars[e.hole - 1] ?? 0, strokes: e.strokes!, putts: e.putts, fairway: e.fairway, green: e.green }] : []);
      if (!holes.length) continue;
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
