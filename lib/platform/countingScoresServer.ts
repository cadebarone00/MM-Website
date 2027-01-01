import "server-only";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import { selectionTeamsFrom } from "@/lib/platform/matchSelectionSetup";
import { memberPlaceIds } from "@/lib/platform/predictFromSaved";
import { loadPlayedTripRound, tripToday } from "@/lib/platform/tripScoringServer";
import { tripRoundInputs } from "@/lib/platform/boardTripNetServer";
import { netStrokes, type RoundInputs } from "@/lib/platform/roundInputs/roundInputs";
import type { TripRoundScoring } from "@/lib/platform/tripScoring";
import { COUNTING_POINTS, countOf, defaultRoundComp, isCountingScores, type RoundCompSettings } from "@/lib/platform/roundCompetition";
import { countByOf, countingResult, type CountingResult } from "@/lib/platform/countingScores";
import { countedPerTeam, teamStrokeRoundsOf, teamStrokeTotals, teamWinOf, type TeamWin } from "@/lib/platform/teamWin";

/** Every listed round's saved scoring (null = not played yet) and the strokes answer for each round. */
async function loadRounds(trip: SavedGolfTrip, numbers: number[], players: string[]) {
  const scoring = new Map<number, TripRoundScoring | null>();
  await Promise.all(numbers.map(async (n) => { const loaded = await loadPlayedTripRound(trip, n).catch(() => null); scoring.set(n, loaded?.status === "ok" ? loaded.scoring : null); }));
  const today = await tripToday(trip.trip.id);
  const inputs = await tripRoundInputs(trip, today, [...scoring.values()], players).catch(() => new Map<number, RoundInputs>());
  return { scoring, inputs };
}
/** The round's pars from its scorecard. None = an empty course: nothing is worked out (no made-up par, owner 2026-12-30). */
const parsOf = (scoring: TripRoundScoring | null | undefined): number[] => scoring?.pars?.pars?.length === 18 ? scoring.pars.pars : [];

export interface CountingRound { round: number; count: number; points: number; net: boolean; result: CountingResult }

/**
 * Every Counting Scores round of a trip (owner 2026-12-08) worked out from the saved scores: each team's best `count`
 * totals so far (net when the round plays net), who counts, and once every card is full, the points won. Teams come from
 * the trip's team draft / Settings → Teams; players are listed by their trip name.
 */
export async function countingRounds(trip: SavedGolfTrip): Promise<CountingRound[]> {
  const snapshot = await loadSavedTripSetup(trip);
  const values = snapshot.values as Record<string, unknown>;
  const formats = (values.compFormats ?? {}) as Record<string, RoundCompSettings>;
  const included = (values.compRounds ?? {}) as Record<string, boolean>;
  const slots = tripSchedule(values, snapshot.basis).slots.filter((slot) => included[slot.key] !== false && isCountingScores(formats[slot.key]));
  if (!slots.length) return [];
  const placeIds = memberPlaceIds(trip.members);
  const teams = selectionTeamsFrom(values, placeIds.map((id) => id ?? ""));
  if (!teams) return [];
  const nameOf = new Map(trip.members.flatMap((m) => m.profileId ? [[m.profileId, m.displayName] as const] : []));
  const names: [string[], string[]] = [teams.rosters[0].map((id) => nameOf.get(id) ?? id), teams.rosters[1].map((id) => nameOf.get(id) ?? id)];
  const everyone = [...teams.rosters[0], ...teams.rosters[1]];
  const { scoring: loaded, inputs } = await loadRounds(trip, slots.map((slot) => slot.number), everyone);
  return slots.map((slot) => {
    const comp = formats[slot.key] ?? defaultRoundComp(0);
    const scoring = loaded.get(slot.number) ?? null;
    const par = parsOf(scoring);
    // Each golfer's own entries (the same reading as the trip leaderboard).
    const holes: Record<string, (number | null)[]> = {};
    if (scoring) for (const id of everyone) {
      holes[nameOf.get(id) ?? id] = par.map((_, h) => scoring.entries.find((e) => e.scoredProfileId === id && e.enteredByProfileId === id && e.hole === h + 1)?.strokes ?? null);
    }
    const net = comp.scoring !== "Gross";
    const strokes = net ? netStrokes(inputs.get(slot.number), everyone, nameOf) : {};
    // Never more than the smaller team has (countingResult does the same), so the card's "best N" is what really counts.
    const count = Math.min(countOf(comp), names[0].length || 1, names[1].length || 1), points = COUNTING_POINTS; // always 1 (owner 2026-12-14)
    return { round: slot.number, count, points, net, result: countingResult({ teams: names, holes, par, count, points, ...strokes, by: countByOf(comp) }) };
  });
}

export interface TeamStrokes { win: TeamWin; rounds: CountingRound[]; total: [number | null, number | null] }

/**
 * Team wins by strokes (owner 2026-12-10, lib/platform/teamWin.ts): every competition round's counted team scores to par
 * (Total Strokes: as many as the smaller team; Counting Strokes: the trip's Count), net when the round plays net, and
 * the totals across the rounds. Null when the trip is won on points or has no two teams.
 */
export async function teamStrokeRounds(trip: SavedGolfTrip): Promise<TeamStrokes | null> {
  const snapshot = await loadSavedTripSetup(trip);
  const values = snapshot.values as Record<string, unknown>;
  const win = teamWinOf(values);
  if (win.by === "points") return null;
  const teams = selectionTeamsFrom(values, memberPlaceIds(trip.members).map((id) => id ?? ""));
  if (!teams) return null;
  const nameOf = new Map(trip.members.flatMap((m) => m.profileId ? [[m.profileId, m.displayName] as const] : []));
  const names: [string[], string[]] = [teams.rosters[0].map((id) => nameOf.get(id) ?? id), teams.rosters[1].map((id) => nameOf.get(id) ?? id)];
  const everyone = [...teams.rosters[0], ...teams.rosters[1]];
  const count = countedPerTeam(win, [names[0].length, names[1].length]);
  const included = teamStrokeRoundsOf(values, snapshot.basis);
  const { scoring: loaded, inputs } = await loadRounds(trip, [...included.keys()], everyone);
  const rounds = [...included.entries()].sort((a, b) => a[0] - b[0]).map(([round, { net }]) => {
    const scoring = loaded.get(round) ?? null;
    const par = parsOf(scoring);
    const holes: Record<string, (number | null)[]> = {};
    if (scoring) for (const id of everyone) {
      holes[nameOf.get(id) ?? id] = par.map((_, h) => scoring.entries.find((e) => e.scoredProfileId === id && e.enteredByProfileId === id && e.hole === h + 1)?.strokes ?? null);
    }
    const strokes = net ? netStrokes(inputs.get(round), everyone, nameOf) : {};
    return { round, count, points: 0, net, result: countingResult({ teams: names, holes, par, count, points: 0, ...strokes }) };
  });
  return { win: { ...win, count }, rounds, total: teamStrokeTotals(rounds) };
}
