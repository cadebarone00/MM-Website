import type { SavedGolfTrip } from "./golfTripCreate";
import type { SetupBasis } from "./savedTripSetup";
import type { TripRoundScoring } from "./tripScoring";
import { tripSchedule } from "./tripScheduleView";
import { memberPlaceIds } from "./predictFromSaved";
import { tripRoundMatches } from "./tripRoundMatches";
import { defaultRoundComp, type RoundCompSettings } from "./roundCompetition";
import { pairsModeOf, pairsStandings, type PairRow, type PairsMode, type PairsRoundInput } from "./pairsStandings";

/**
 * A Pairs trip's standings from its saved settings and round scores (pure). Shared by the real server
 * (pairsStandingsServer.ts loads the rounds + the strokes answer) and the Trip simulator's pretend server (owner 2026-12-16).
 */

/** The trip's pairs (profile ids) from the team draft / Settings → Teams: every team of exactly 2 known members. */
export function tripPairs(values: Record<string, unknown>, placeIds: (string | null)[]): string[][] {
  const teams = Array.isArray(values.submittedTeams) ? values.submittedTeams as unknown[] : [];
  return teams.map((team) => (Array.isArray(team) ? team : []).map((p) => placeIds[p as number]).filter((id): id is string => !!id)).filter((pair) => pair.length === 2);
}

export type PairsTripInput = {
  trip: SavedGolfTrip; values: Record<string, unknown>; basis: SetupBasis;
  /** Each played round's scoring, by round number (missing = not played yet). */
  scoring: (round: number) => TripRoundScoring | null;
};

/** Null when the trip isn't a Pairs competition or has fewer than 2 pairs. */
export function pairsTripRounds(input: PairsTripInput): { mode: PairsMode; pairs: string[][]; nameOf: Map<string, string>; rounds: { number: number; par: number[]; holes: Record<string, (number | null)[]>; matches: [number, number][]; net: boolean; everyone: string[] }[] } | null {
  const { trip, values, basis } = input;
  if ((values.localCompetitionType as { team?: string | null } | undefined)?.team !== "Pairs") return null;
  const placeIds = memberPlaceIds(trip.members);
  const pairIds = tripPairs(values, placeIds);
  if (pairIds.length < 2) return null;
  const mode: PairsMode = pairsModeOf(values);
  const nameOf = new Map(trip.members.flatMap((m) => m.profileId ? [[m.profileId, m.displayName] as const] : []));
  const formats = (values.compFormats ?? {}) as Record<string, RoundCompSettings>;
  const included = (values.compRounds ?? {}) as Record<string, boolean>;
  const pairOf = (ids: string[]) => pairIds.findIndex((pair) => ids.length > 0 && ids.every((id) => pair.includes(id)));
  const everyone = pairIds.flat();
  const rounds = tripSchedule(values, basis).slots.filter((slot) => included[slot.key] !== false).flatMap((slot) => {
    const scoring = input.scoring(slot.number);
    // A round counts once it has scoring and its pars (owner 2026-12-30: no made-up course; a playable round always has pars).
    if (!scoring || scoring.pars?.pars?.length !== 18) return [];
    const par = scoring.pars.pars;
    const holes: Record<string, (number | null)[]> = {};
    for (const id of everyone) holes[nameOf.get(id) ?? id] = par.map((_, h) => scoring.entries.find((e) => e.scoredProfileId === id && e.enteredByProfileId === id && e.hole === h + 1)?.strokes ?? null);
    const comp = formats[slot.key] ?? defaultRoundComp(0);
    const matches = mode === "match" ? tripRoundMatches(values, basis, slot.number, placeIds)
      .map((m) => [pairOf(m.a), pairOf(m.b)] as [number, number]).filter(([a, b]) => a >= 0 && b >= 0 && a !== b) : [];
    return [{ number: slot.number, par, holes, matches, net: comp.scoring !== "Gross", everyone }];
  });
  return { mode, pairs: pairIds.map((pair) => pair.map((id) => nameOf.get(id) ?? id)), nameOf, rounds };
}

/** The standings, given each net round's handicap strokes (gross when missing). */
export function pairsTripStandings(prepared: NonNullable<ReturnType<typeof pairsTripRounds>>, receivedFor: (round: number) => Record<string, number[]> | undefined = () => undefined): { mode: PairsMode; rows: PairRow[] } {
  const rounds: PairsRoundInput[] = prepared.rounds.map((r) => ({ number: r.number, par: r.par, holes: r.holes, matches: r.matches, received: r.net ? receivedFor(r.number) : undefined }));
  return { mode: prepared.mode, rows: pairsStandings({ pairs: prepared.pairs, rounds, mode: prepared.mode }) };
}
