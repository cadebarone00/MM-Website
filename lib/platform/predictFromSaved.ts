import type { ProfileHistoryRound } from "./playerRoundsRows";
import type { TripLive, TripMatch, TripRound, TripSetup } from "./predictBets";
import { defaultRoundComp, type RoundCompSettings } from "./roundCompetition";
import { selectionTeamsFrom } from "./matchSelectionSetup";
import type { SavedGolfTrip } from "./golfTripCreate";
import type { TripSetupSnapshot } from "./savedTripSetup";
import type { TripRoundScoring } from "./tripScoring";
import { tripRoundMatches } from "./tripRoundMatches";
import { tripSchedule } from "./tripScheduleView";

/**
 * Golf Trip → Predict from a REAL saved trip (the bridge; project_specs.md "My Trips cards"): the two teams from the
 * team draft / Settings → Teams (`submittedTeams`), each round's matches from Match Selection (`teeMatches`, via
 * tripRoundMatches — the same reading the Highlights engine uses), the round's points / Nassau / net from its
 * competition settings, and the real hole scores of every round played so far. Players are trip members by profile
 * id; `history` adds their profile rounds (Predict's player profiles); none = a typical profile for their handicap.
 * Null when there's no two-team competition yet.
 */

/** A standard par 72 for rounds whose course pars aren't confirmed yet. */
const DEFAULT_PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];

export interface SavedTripPredictInput {
  savedTrip: SavedGolfTrip;
  setupSnapshot: TripSetupSnapshot;
  /** Every round played so far (and today's), by round number. Holes count as each golfer's own entry. */
  scoring: Record<number, TripRoundScoring>;
  history?: Record<string, { rounds: ProfileHistoryRound[]; handicapIndex: number | null }>;
}

/** Places in the trip's members, join order (organizer + accepted with an account; anyone else holds an empty place). */
export function memberPlaceIds(members: SavedGolfTrip["members"]): (string | null)[] {
  return members.map((m) => (m.profileId && (m.role === "organizer" || m.invitationStatus === "accepted") ? m.profileId : null));
}

export function tripSetupFromSaved(input: SavedTripPredictInput): TripSetup | null {
  const { savedTrip, setupSnapshot, scoring, history = {} } = input;
  const values = setupSnapshot.values as Record<string, unknown>;
  const placeIds = memberPlaceIds(savedTrip.members);
  const teams = selectionTeamsFrom(values, placeIds.map((id) => id ?? ""));
  if (!teams) return null;
  const teamOf = (id: string): 0 | 1 | null => (teams.rosters[0].includes(id) ? 0 : teams.rosters[1].includes(id) ? 1 : null);

  const members = savedTrip.members.filter((m): m is typeof m & { profileId: string } => !!m.profileId && placeIds.includes(m.profileId));
  const players = members.map((m) => ({ id: m.profileId, name: m.displayName, team: teamOf(m.profileId),
    rounds: history[m.profileId]?.rounds ?? [], handicapIndex: history[m.profileId]?.handicapIndex ?? null }));

  const slots = tripSchedule(values, setupSnapshot.basis).slots;
  const formats = (values.compFormats ?? {}) as Record<string, RoundCompSettings>;
  const included = (values.compRounds ?? {}) as Record<string, boolean>;
  const live: Required<TripLive> = { holes: {}, roundTotals: {} };
  let currentRound = -1;

  const rounds: TripRound[] = slots.map((slot, r) => {
    const played = scoring[slot.number];
    const confirmed = played?.pars?.pars;
    const par = confirmed && confirmed.length === 18 ? confirmed : DEFAULT_PAR;
    const comp = formats[slot.key] ?? defaultRoundComp(0);
    const matches: TripMatch[] = included[slot.key] === false ? [] : tripRoundMatches(values, setupSnapshot.basis, slot.number, placeIds)
      .map((m) => ({ left: m.a, right: m.b, points: comp.pointsPerMatch > 0 ? comp.pointsPerMatch : 1, nassau: !!comp.nassau, net: comp.scoring !== "Gross" }));
    // Real holes: each golfer's own entry (the same reading as the trip leaderboard).
    if (played) {
      for (const p of players) {
        const card = par.map((_, h) => played.entries.find((e) => e.scoredProfileId === p.id && e.enteredByProfileId === p.id && e.hole === h + 1)?.strokes ?? null);
        if (card.some((s) => s !== null)) (live.holes[p.id] ??= [])[r] = card;
      }
    }
    // The current round: the last one with any scores (or the first one before anything is played).
    if (played?.entries.some((e) => e.strokes !== null)) currentRound = r;
    return { course: { par, rating: null, slope: null }, matches };
  });
  for (const id of Object.keys(live.holes)) live.holes[id] = Array.from({ length: rounds.length }, (_, r) => live.holes[id][r] ?? []);

  if (!rounds.some((r) => r.matches.length)) return null;
  return { players, rounds, teamNames: teams.teamNames, teamEvent: true, live, currentRound: Math.max(0, currentRound) };
}
