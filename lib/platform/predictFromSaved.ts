import type { ProfileHistoryRound } from "./playerRoundsRows";
import { roundCountsForHandicap, type TeamStrokesSetup, type TripLive, type TripMatch, type TripRound, type TripSetup } from "./predictBets";
import { predictTeamStrokes } from "./teamWin";
import { countOf, defaultRoundComp, isCountingScores, playersPerSide, type RoundCompSettings } from "./roundCompetition";
import { selectionTeamsFrom } from "./matchSelectionSetup";
import type { SavedGolfTrip, TripWithdrawal } from "./golfTripCreate";
import type { TripSetupSnapshot } from "./savedTripSetup";
import type { TripRoundScoring } from "./tripScoring";
import { tripRoundMatches } from "./tripRoundMatches";
import { roundStatsOn } from "./roundStatsSetting.ts";
import { tripSchedule } from "./tripScheduleView";

/**
 * Golf Trip → Predict from a REAL saved trip (the bridge; project_specs.md "My Trips cards"): the two teams from the
 * team draft / Settings → Teams (`submittedTeams`), each round's matches from Match Selection (`teeMatches`, via
 * tripRoundMatches — the same reading the Highlights engine uses), the round's points / Nassau / net from its
 * competition settings, and the real hole scores of every round played so far. Players are trip members by profile
 * id; `history` adds their profile rounds (Predict's player profiles); none = a typical profile for their handicap.
 * Null when there's no two-team competition yet.
 */

/**
 * A Match Play round's players with no pairing yet (owner 2026-12-08: "all of the pairings won't be confirmed prior to the
 * event"), per team, when there are enough on both teams for one more match of the round's size; null otherwise.
 */
export function unpairedOf(comp: RoundCompSettings, rosters: [string[], string[]], paired: string[][]): { left: string[]; right: string[]; open: number } | null {
  if (comp.matchType !== "Match Play") return null;
  const taken = new Set(paired.flat()), open = Math.max(1, playersPerSide(comp.format));
  const left = rosters[0].filter((id) => !taken.has(id)), right = rosters[1].filter((id) => !taken.has(id));
  return Math.min(left.length, right.length) >= open ? { left, right, open } : null;
}

/**
 * Owner 2026-12-31: Predict takes a round's matches only once the organizer has signed them off (Confirm at the end of
 * Match Selection, which puts the round in `completedMatchDrafts`). Play sets them in stone too: a round that was
 * turned on or has scores is being played with the matches it has. Until then the round has no match picks, and the
 * model pairs its players at random (TripRound.fill), as it does for any round with no pairings.
 */
export function matchesSignedOff(values: Record<string, unknown>, slotKey: string, roundNumber: number, started: ReadonlySet<number> = new Set()): boolean {
  const done = Array.isArray(values.completedMatchDrafts) ? values.completedMatchDrafts as unknown[] : [];
  return done.includes(slotKey) || started.has(roundNumber);
}
/** The rounds being played: turned on by the organizer. */
export const startedRounds = (rounds: SavedGolfTrip["rounds"] | undefined): Set<number> => new Set((rounds ?? []).filter((r) => !!r.turnedOnAt).map((r) => r.roundNumber));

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
  // A player removed after the competition began keeps their place as WD (Round Moments Step 5c).
  return members.map((m) => (m.profileId && (m.role === "organizer" || m.invitationStatus === "accepted") ? m.profileId : m.withdrawnProfileId ?? null));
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
  const live: Required<Omit<TripLive, "cards">> = { holes: {}, roundTotals: {} };
  let currentRound = -1;
  const started = new Set([...startedRounds(savedTrip.rounds), ...Object.values(scoring).filter((s) => s.entries.some((e) => e.strokes !== null)).map((s) => s.roundNumber)]);

  const rounds: TripRound[] = slots.map((slot, r) => {
    const played = scoring[slot.number];
    const confirmed = played?.pars?.pars;
    const par = confirmed && confirmed.length === 18 ? confirmed : DEFAULT_PAR;
    const comp = formats[slot.key] ?? defaultRoundComp(0);
    const matches: TripMatch[] = included[slot.key] === false || !matchesSignedOff(values, slot.key, slot.number, started) ? [] : tripRoundMatches(values, setupSnapshot.basis, slot.number, placeIds)
      .map((m) => ({ left: m.a, right: m.b, points: comp.pointsPerMatch > 0 ? comp.pointsPerMatch : 1, nassau: !!comp.nassau, ...(comp.nassauPoints ? { nassauPoints: comp.nassauPoints } : {}), net: comp.scoring !== "Gross" }));
    const open = included[slot.key] === false || isCountingScores(comp) ? null : unpairedOf(comp, teams.rosters, matches.flatMap((m) => [m.left, m.right]));
    const counting = included[slot.key] !== false && isCountingScores(comp)
      ? { left: teams.rosters[0], right: teams.rosters[1], points: 1, nassau: false, net: comp.scoring !== "Gross", counting: countOf(comp) } : null;
    // Real holes: each golfer's own entry (the same reading as the trip leaderboard).
    if (played) {
      for (const p of players) {
        const card = par.map((_, h) => played.entries.find((e) => e.scoredProfileId === p.id && e.enteredByProfileId === p.id && e.hole === h + 1)?.strokes ?? null);
        if (card.some((s) => s !== null)) (live.holes[p.id] ??= [])[r] = card;
      }
    }
    // The current round: the last one with any scores (or the first one before anything is played).
    if (played?.entries.some((e) => e.strokes !== null)) currentRound = r;
    return { course: { par, rating: null, slope: null }, matches, ownBall: roundCountsForHandicap(comp.format), ...(roundStatsOn(values, slot.number) ? {} : { stats: false as const }),
      ...(open ? { fill: { ...open, points: comp.pointsPerMatch > 0 ? comp.pointsPerMatch : 1, nassau: !!comp.nassau, net: comp.scoring !== "Gross", format: comp.format } } : {}),
      ...(counting ? { counting } : {}) };
  });
  for (const id of Object.keys(live.holes)) live.holes[id] = Array.from({ length: rounds.length }, (_, r) => live.holes[id][r] ?? []);

  // Team wins by strokes (owner 2026-12-10): Team Winner / Spread go by the team stroke totals.
  const teamStrokes = predictTeamStrokes(values, setupSnapshot.basis, slots.map((slot) => slot.number), [teams.rosters[0].length, teams.rosters[1].length]);
  if (!teamStrokes && !rounds.some((r) => r.matches.length || r.fill || r.counting)) return null;
  return { players, rounds, teamNames: teams.teamNames, teamEvent: true, live, currentRound: Math.max(0, currentRound), ...(teamStrokes ? { teamStrokes } : {}) };
}

/**
 * A real trip's matches for the phone's Predict (owner 2026-12-07: "not seeing a matches section"): the trip page's match data
 * has no pairings for saved trips, so the matches come from the setup (Match Selection's `teeMatches`), by round number
 * (1-based), as player names (the leaderboard's names), with the round's format and net setting. Rounds left out of the
 * competition or played as stroke play have none.
 */
export function savedTripMatchesByName(values: Record<string, unknown>, basis: TripSetupSnapshot["basis"], members: SavedGolfTrip["members"],
  /** Rounds being played (startedRounds): their matches count as signed off. */ started: ReadonlySet<number> = new Set(),
  /** Withdrawn players (owner 2027-01-02: a withdrawal takes that player out of the math). In the round they withdrew in,
   *  their match is Forfeit (the other side wins it) or Nullify (it is gone); from then on they are in no pairing. */
  withdrawals: readonly Pick<TripWithdrawal, "profileId" | "round" | "match">[] = []): Record<number, TripMatch[]> {
  // Only a 2-team competition has team bets: Pairs / 3-Ball / 4-Ball matchups aren't Team 1 v Team 2 (owner 2026-12-08:
  // Predict stays off for Pairs for now).
  const teamType = (values.localCompetitionType as { team?: string | null } | undefined)?.team;
  if (teamType && teamType !== "2 Teams") return {};
  const placeIds = memberPlaceIds(members);
  const names = new Map(members.flatMap((m) => (m.profileId ? [[m.profileId, m.displayName] as const] : [])));
  const formats = (values.compFormats ?? {}) as Record<string, RoundCompSettings>;
  const included = (values.compRounds ?? {}) as Record<string, boolean>;
  const teams = selectionTeamsFrom(values, placeIds.map((id) => id ?? ""));
  const name = (id: string) => names.get(id) ?? id;
  const out: Record<number, TripMatch[]> = {};
  for (const slot of tripSchedule(values, basis).slots) {
    if (included[slot.key] === false) continue;
    const comp = formats[slot.key] ?? defaultRoundComp(0);
    const how = { points: comp.pointsPerMatch > 0 ? comp.pointsPerMatch : 1, nassau: !!comp.nassau, ...(comp.nassauPoints ? { nassauPoints: comp.nassauPoints } : {}), net: comp.scoring !== "Gross", format: comp.format };
    // Not signed off yet (owner 2026-12-31): no matches here, so every player is in the `open` entry below.
    const real = matchesSignedOff(values, slot.key, slot.number, started) ? tripRoundMatches(values, basis, slot.number, placeIds) : [];
    // A player out from this round on: their match this round is forfeited or taken out; they are in no later pairing.
    const gone = (id: string) => withdrawals.some((w) => w.profileId === id && w.round <= slot.number);
    const matches: TripMatch[] = real.flatMap((m): TripMatch[] => {
      const wd = withdrawals.find((w) => w.round === slot.number && w.match && (m.a.includes(w.profileId) || m.b.includes(w.profileId)));
      if (wd?.match === "nullify") return [];
      const match: TripMatch = { left: m.a.map(name), right: m.b.map(name), ...how };
      return [wd?.match === "forfeit" ? { ...match, fixed: m.a.includes(wd.profileId) ? "right" : "left" } : match];
    });
    // Everyone on a team without a pairing yet, as one `open` entry after the real matches (paired at random by the model).
    const rosters = teams ? teams.rosters.map((team) => team.filter((id) => !gone(id))) as typeof teams.rosters : null;
    const open = teams && rosters && !isCountingScores(comp) ? unpairedOf(comp, rosters, real.flatMap((m) => [m.a, m.b])) : null;
    if (open) matches.push({ left: open.left.map(name), right: open.right.map(name), ...how, open: open.open });
    // Counting Scores (owner 2026-12-08): both teams play the whole round; the model adds up each team's best Count.
    if (teams && rosters && isCountingScores(comp)) matches.push({ left: rosters[0].map(name), right: rosters[1].map(name), ...how, points: 1, counting: countOf(comp) });
    if (matches.length) out[slot.number] = matches;
  }
  return out;
}

/**
 * Team wins by strokes (owner 2026-12-10) for the phone's / server's Predict built from the trip page: every round by
 * index (round i = trip round i + 1), counted or not. Null when the trip is won on points or has no two teams.
 */
export function savedTeamStrokes(values: Record<string, unknown>, basis: TripSetupSnapshot["basis"], members: SavedGolfTrip["members"]): TeamStrokesSetup | null {
  const teams = selectionTeamsFrom(values, memberPlaceIds(members).map((id) => id ?? ""));
  if (!teams) return null;
  const numbers = tripSchedule(values, basis).slots.map((slot) => slot.number).sort((a, b) => a - b);
  const last = numbers.length ? numbers[numbers.length - 1] : 0;
  return predictTeamStrokes(values, basis, Array.from({ length: last }, (_, i) => i + 1), [teams.rosters[0].length, teams.rosters[1].length]);
}
