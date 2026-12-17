import type { SavedGolfTrip } from "./golfTripCreate.ts";
import type { TripSetupSnapshot } from "./savedTripSetup.ts";
import type { TripRoundScoring } from "./tripScoring.ts";
import type { BoardNetInputs } from "./boardTripMatches.ts";
import { resultsInputFromTrip } from "./tripResults/fromTrip.ts";
import { isPressFormat, pressMatchKey, type PressMatchSetup } from "./tripPress.ts";

/**
 * Today's Balata Press matches for the scorecard (owner 2026-12-17): read from the same setup the results engine uses,
 * so the card asks Bank / Press on exactly the holes the results wait on. Not a Press round = [].
 */
export function pressMatchesFor(trip: SavedGolfTrip, setup: TripSetupSnapshot, scoring: TripRoundScoring, net: Record<number, BoardNetInputs>): PressMatchSetup[] {
  const input = resultsInputFromTrip(trip, setup, [scoring], net, scoring.roundNumber);
  const rule = input.rounds.find((r) => r.round === scoring.roundNumber);
  if (!rule || !rule.inCompetition || !isPressFormat(rule.format)) return [];
  const strokes = rule.scoring === "Gross" ? null : input.strokes[rule.round] ?? null;
  return (input.matches[rule.round] ?? []).map((m) => {
    const ids = [...m.a, ...m.b];
    const group = scoring.groups.find((g) => ids.every((id) => g.players.some((p) => p.profileId === id)))
      ?? scoring.groups.find((g) => g.players.some((p) => ids.includes(p.profileId)));
    const net = strokes && ids.every((id) => !!strokes[id]) ? Object.fromEntries(ids.map((id) => [id, strokes[id]])) : null;
    return { key: pressMatchKey(m.a, m.b), a: m.a, b: m.b, strokes: net, startHole: group?.startHole ?? 1 };
  });
}
