import { buildPlayerRound, type PlayerRound } from "./playerRounds";
import { tripStats } from "./tripStats";
import type { SpectatorTrip } from "./watchView";
import type { TripStatsView } from "@/components/platform/GolfTripStats";

/**
 * Public selected-round stats: submitted complete cards, actual strokes and confirmed pars. `live` (owner 2027-01-02,
 * live trip Stats, for Watch / website dashboard / TV): also every card with a score in that is not submitted yet,
 * holes played so far only, marked `live: true`. Same data the board already has; nothing new is fetched.
 */
export function tapInStats({ savedTrip, scoring }: SpectatorTrip): TripStatsView {
  const empty: TripStatsView = { players: [], trip: null, rounds: [] };
  if (!scoring || scoring.pars?.pars.length !== 18) return empty;
  const pars = scoring.pars.pars;
  if (pars.some(par => !Number.isInteger(par) || par < 3 || par > 6)) return empty;
  const round = savedTrip.rounds.find(item => item.roundNumber === scoring.roundNumber);
  type Card = { round: PlayerRound; submitted: boolean; startHole?: number };
  const cards = savedTrip.members.flatMap((member): Card[] => {
    if (!member.profileId) return [];
    const group = scoring.groups.find(item => item.players.some(player => player.profileId === member.profileId));
    const seat = group?.players.find(player => player.profileId === member.profileId);
    if (!seat) return [];
    const startHole = (group as { startHole?: number } | undefined)?.startHole;
    const submitted = !!seat.submittedAt;
    const entries = Array.from({ length: 18 }, (_, hole) => scoring.entries.find(entry => entry.hole === hole + 1
      && entry.scoredProfileId === member.profileId && entry.enteredByProfileId === member.profileId && entry.strokes !== null));
    const played = entries.flatMap((entry, index) => entry ? [{ entry, index }] : []);
    if (submitted ? played.length !== 18 : !played.length) return [];
    const input = { id: `${scoring.roundId}-${member.profileId}`, profileId: member.profileId,
      source: "trip" as const, tripId: savedTrip.trip.id, datePlayed: round?.playDate ?? "", enteredBy: "player" as const,
      course: { ref: null, name: round?.courseName || "Course TBD", place: "" }, tee: null, holesPlayed: 18 as const, format: "Stroke Play",
      holes: played.map(({ entry, index }) => ({ number: index + 1, par: pars[index], strokes: entry!.strokes!,
        putts: entry!.putts ?? null, fairway: entry!.fairway ?? null, green: entry!.green ?? null })) };
    // A card still being played is a few holes, not a saved round: no round checks (a 3-hole total is fine), never saved.
    if (!submitted) return [{ round: { ...input, total: input.holes.reduce((sum, hole) => sum + hole.strokes, 0), status: "submitted" as const,
      countsForHandicap: false, notCountedReason: null, differential: null } as PlayerRound, submitted, startHole }];
    try { return [{ round: buildPlayerRound(input), submitted, startHole }]; } catch { return []; }
  });
  const setOf = (list: Card[]) => {
    const rounds = list.map(({ round: r, submitted, startHole }) => ({ ...r, roundNumber: scoring.roundNumber, ...(startHole ? { startHole } : {}), ...(submitted ? {} : { live: true as const }) }));
    const totals = tripStats(rounds, savedTrip.trip.id);
    return { ...totals, players: totals.players.map(player => ({ ...player,
      name: savedTrip.members.find(member => member.profileId === player.profileId)?.displayName ?? "Player" })), rounds };
  };
  return { ...setOf(cards.filter(card => card.submitted)), live: setOf(cards) };
}
