import type { SavedGolfTrip } from "./golfTripCreate";
import type { TripSetupSnapshot } from "./savedTripSetup";
import type { TripRoundScoring } from "./tripScoring";
import { countByOf, countingResult, type CountingResult } from "./countingScores";
import { memberPlaceIds } from "./predictFromSaved";
import { selectionTeamsFrom } from "./matchSelectionSetup";
import { tripSchedule } from "./tripScheduleView";
import { COUNTING_POINTS, countOf, isCountingScores, type RoundCompSettings } from "./roundCompetition";
import { pairsTripRounds, pairsTripStandings } from "./pairsStandingsTrip";
import type { PairRow, PairsMode } from "./pairsStandings";

/**
 * Balata Live: the Pairs leaderboard and Counting Scores rounds for watchers (project_specs.md "Balata Live website: the
 * Board looks like the app's Board"). Same rules as the members' screens (countingScoresServer.ts, pairsStandingsServer.ts),
 * from the rounds the watch page already loaded. Names and scores only. Pure.
 */
export type WatchCountingRound = { round: number; count: number; net: boolean; result: CountingResult };
export type WatchTeamBoards = { pairs?: { mode: PairsMode; rows: PairRow[] }; counting?: WatchCountingRound[] };

/** A standard par 72 for a round whose pars aren't confirmed yet (as on the members' screens). */
const DEFAULT_PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];

/** The net team rounds these boards need handicap strokes for: round number → its players and par. */
export function teamBoardNetRounds(trip: SavedGolfTrip, setup: TripSetupSnapshot, scored: TripRoundScoring[]): { round: number; ids: string[]; par: number[] }[] {
  const values = setup.values as Record<string, unknown>;
  const pairs = (values.localCompetitionType as { team?: string | null } | undefined)?.team === "Pairs";
  const formats = (values.compFormats ?? {}) as Record<string, RoundCompSettings>;
  const included = (values.compRounds ?? {}) as Record<string, boolean>;
  const ids = memberPlaceIds(trip.members).filter((id): id is string => !!id);
  return tripSchedule(values, setup.basis).slots.flatMap((slot) => {
    const scoring = scored.find((s) => s.roundNumber === slot.number), comp = formats[slot.key];
    if (!scoring || included[slot.key] === false || !comp || comp.scoring === "Gross" || !(pairs || isCountingScores(comp))) return [];
    return [{ round: slot.number, ids, par: scoring.pars?.pars?.length === 18 ? scoring.pars.pars : DEFAULT_PAR }];
  });
}

/** `received`: each net round's handicap strokes by player name (missing = gross). */
export function watchTeamBoards(trip: SavedGolfTrip, setup: TripSetupSnapshot, scored: TripRoundScoring[], received: Map<number, Record<string, number[]>> = new Map()): WatchTeamBoards {
  const values = setup.values as Record<string, unknown>;
  const prepared = pairsTripRounds({ trip, values, basis: setup.basis, scoring: (n) => scored.find((s) => s.roundNumber === n) ?? null });
  if (prepared) return { pairs: pairsTripStandings(prepared, (n) => received.get(n)) };

  const formats = (values.compFormats ?? {}) as Record<string, RoundCompSettings>;
  const included = (values.compRounds ?? {}) as Record<string, boolean>;
  const slots = tripSchedule(values, setup.basis).slots.filter((slot) => included[slot.key] !== false && isCountingScores(formats[slot.key]));
  const teams = slots.length ? selectionTeamsFrom(values, memberPlaceIds(trip.members).map((id) => id ?? "")) : null;
  if (!teams) return {};
  const nameOf = new Map(trip.members.flatMap((m) => m.profileId ? [[m.profileId, m.displayName] as const] : []));
  const names = teams.rosters.map((ids) => ids.map((id) => nameOf.get(id) ?? "Player")) as [string[], string[]];
  return { counting: slots.map((slot) => {
    const comp = formats[slot.key], scoring = scored.find((s) => s.roundNumber === slot.number);
    const par = scoring?.pars?.pars?.length === 18 ? scoring.pars.pars : DEFAULT_PAR;
    // Each golfer's own entries, like the trip leaderboard.
    const holes = Object.fromEntries((scoring ? teams.rosters.flat() : []).map((id) => [nameOf.get(id) ?? "Player",
      par.map((_, h) => scoring!.entries.find((e) => e.scoredProfileId === id && e.enteredByProfileId === id && e.hole === h + 1)?.strokes ?? null)]));
    const count = Math.min(countOf(comp), names[0].length || 1, names[1].length || 1), net = comp.scoring !== "Gross";
    return { round: slot.number, count, net, result: countingResult({ teams: names, holes, par, count, points: COUNTING_POINTS, by: countByOf(comp), received: net ? received.get(slot.number) : undefined }) };
  }) };
}
