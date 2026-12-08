import "server-only";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import { memberPlaceIds } from "@/lib/platform/predictFromSaved";
import { tripRoundMatches } from "@/lib/platform/tripRoundMatches";
import { loadPlayedTripRound } from "@/lib/platform/tripScoringServer";
import { handicapStrokes } from "@/lib/platform/countingScoresServer";
import { defaultRoundComp, type RoundCompSettings } from "@/lib/platform/roundCompetition";
import { pairsStandings, type PairRow, type PairsMode, type PairsRoundInput } from "@/lib/platform/pairsStandings";

const DEFAULT_PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];

/** The trip's pairs (profile ids) from the team draft / Settings → Teams: every team of exactly 2 known members. */
export function tripPairs(values: Record<string, unknown>, placeIds: (string | null)[]): string[][] {
  const teams = Array.isArray(values.submittedTeams) ? values.submittedTeams as unknown[] : [];
  return teams.map((team) => (Array.isArray(team) ? team : []).map((p) => placeIds[p as number]).filter((id): id is string => !!id)).filter((pair) => pair.length === 2);
}

/**
 * A Pairs trip's standings (owner 2026-12-08), from the saved scores of every competition round played so far: match
 * play (the round's matchups from Match Selection → Matchups) or score, per the trip's `pairsMode`. Null when the trip
 * isn't a Pairs competition or its pairs aren't set yet.
 */
export async function pairsStandingsFor(trip: SavedGolfTrip): Promise<{ mode: PairsMode; rows: PairRow[] } | null> {
  const snapshot = await loadSavedTripSetup(trip);
  const values = snapshot.values as Record<string, unknown>;
  if ((values.localCompetitionType as { team?: string | null } | undefined)?.team !== "Pairs") return null;
  const placeIds = memberPlaceIds(trip.members);
  const pairIds = tripPairs(values, placeIds);
  if (pairIds.length < 2) return null;
  const mode: PairsMode = values.pairsMode === "score" ? "score" : "match";
  const nameOf = new Map(trip.members.flatMap((m) => m.profileId ? [[m.profileId, m.displayName] as const] : []));
  const formats = (values.compFormats ?? {}) as Record<string, RoundCompSettings>;
  const included = (values.compRounds ?? {}) as Record<string, boolean>;
  const pairOf = (ids: string[]) => pairIds.findIndex((pair) => ids.length > 0 && ids.every((id) => pair.includes(id)));
  const everyone = pairIds.flat();
  const rounds = await Promise.all(tripSchedule(values, snapshot.basis).slots.filter((slot) => included[slot.key] !== false).map(async (slot): Promise<PairsRoundInput | null> => {
    const loaded = await loadPlayedTripRound(trip, slot.number).catch(() => null);
    const scoring = loaded?.status === "ok" ? loaded.scoring : null;
    if (!scoring) return null;
    const par = scoring.pars?.pars?.length === 18 ? scoring.pars.pars : DEFAULT_PAR;
    const holes: Record<string, (number | null)[]> = {};
    for (const id of everyone) holes[nameOf.get(id) ?? id] = par.map((_, h) => scoring.entries.find((e) => e.scoredProfileId === id && e.enteredByProfileId === id && e.hole === h + 1)?.strokes ?? null);
    const comp = formats[slot.key] ?? defaultRoundComp(0);
    const matches = mode === "match" ? tripRoundMatches(values, snapshot.basis, slot.number, placeIds)
      .map((m) => [pairOf(m.a), pairOf(m.b)] as [number, number]).filter(([a, b]) => a >= 0 && b >= 0 && a !== b) : [];
    const received = comp.scoring !== "Gross" ? await handicapStrokes(everyone, nameOf, par) : undefined;
    return { number: slot.number, par, holes, received, matches };
  }));
  return { mode, rows: pairsStandings({ pairs: pairIds.map((pair) => pair.map((id) => nameOf.get(id) ?? id)), rounds: rounds.filter((r): r is PairsRoundInput => !!r), mode }) };
}
