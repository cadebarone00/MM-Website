import "server-only";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import { selectionTeamsFrom } from "@/lib/platform/matchSelectionSetup";
import { memberPlaceIds } from "@/lib/platform/predictFromSaved";
import { loadPlayedTripRound } from "@/lib/platform/tripScoringServer";
import { publicHistory } from "@/lib/platform/tripCardOddsServer";
import { courseHandicap, strokesReceived } from "@/lib/platform/roundGames";
import { countOf, defaultRoundComp, isCountingScores, type RoundCompSettings } from "@/lib/platform/roundCompetition";
import { countingResult, type CountingResult } from "@/lib/platform/countingScores";

/** A standard par 72 for a round whose pars aren't confirmed yet. */
const DEFAULT_PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];

/** Each player's handicap strokes per hole for a net round, by trip name. Only a known handicap gets strokes. */
export async function handicapStrokes(ids: string[], nameOf: Map<string, string>, par: number[]): Promise<Record<string, number[]>> {
  const out: Record<string, number[]> = {}, course = { par, rating: null, slope: null };
  await Promise.all(ids.map(async (id) => {
    const index = (await publicHistory(id).catch(() => null))?.handicapIndex;
    if (typeof index === "number") out[nameOf.get(id) ?? id] = strokesReceived(courseHandicap(index, course, [0, 18]), course, [0, 18]);
  }));
  return out;
}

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
  return Promise.all(slots.map(async (slot) => {
    const comp = formats[slot.key] ?? defaultRoundComp(0);
    const loaded = await loadPlayedTripRound(trip, slot.number).catch(() => null);
    const scoring = loaded?.status === "ok" ? loaded.scoring : null;
    const par = scoring?.pars?.pars?.length === 18 ? scoring.pars.pars : DEFAULT_PAR;
    // Each golfer's own entries (the same reading as the trip leaderboard).
    const holes: Record<string, (number | null)[]> = {};
    if (scoring) for (const id of everyone) {
      holes[nameOf.get(id) ?? id] = par.map((_, h) => scoring.entries.find((e) => e.scoredProfileId === id && e.enteredByProfileId === id && e.hole === h + 1)?.strokes ?? null);
    }
    const net = comp.scoring !== "Gross";
    const received = net ? await handicapStrokes(everyone, nameOf, par) : undefined;
    const count = countOf(comp), points = comp.pointsPerMatch;
    return { round: slot.number, count, points, net, result: countingResult({ teams: names, holes, par, count, points, received }) };
  }));
}
