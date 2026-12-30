import { withdrawnBy } from "../roundState/state.ts";
import type { TripRoundScoring } from "../tripScoring.ts";

/** A player's part in one round. */
export type RoundPart = "playing" | "sittingOut" | "withdrawn";

/**
 * Who is in each round (owner 2026-12-30, results truth). For every round that has scoring loaded: a seat in one of its
 * groups = playing; no seat = sitting out; withdrawn (or No Show) in that round or an earlier one = withdrawn, seat or
 * not. "From that round on" is lib/platform/roundState's rule, asked there, not decided here.
 *
 * This is what lets anything downstream (Predict, stats) know who actually played a round instead of guessing from
 * whose holes are missing. A round with no scoring loaded, or no groups yet, is left out: nothing is known about it.
 */
export function roundRoster(players: string[], scores: Record<number, TripRoundScoring>, withdrawn: Record<string, { round: number }> = {}): Record<number, Record<string, RoundPart>> {
  const from = Object.fromEntries(Object.entries(withdrawn).map(([id, w]) => [id, w.round]));
  // A round with no groups yet hasn't been set up: nobody is "sitting out" of it, so it is left out (as outOfContention does).
  return Object.fromEntries(Object.entries(scores).filter(([, scoring]) => scoring.groups.length > 0).map(([key, scoring]) => {
    const round = Number(key), seated = new Set(scoring.groups.flatMap((g) => g.players.map((p) => p.profileId)));
    const everyone = [...new Set([...players, ...seated])];
    return [round, Object.fromEntries(everyone.map((id): [string, RoundPart] => [id, withdrawnBy(from, round, id) ? "withdrawn" : seated.has(id) ? "playing" : "sittingOut"]))];
  }));
}
