import { withdrawnBy } from "../roundState/state.ts";
import { ownStrokes } from "../tripResults/holes.ts";
import type { TripRoundScoring } from "../tripScoring.ts";
import type { SettleFacts } from "./facts.ts";

/**
 * The settler's facts from a real trip (owner 2026-12-30): each round's SUBMITTED cards, read the way the results engine
 * reads them (tripResults/holes.ts ownStrokes: a player's own entries), keyed by Predict's player id.
 *
 * - `rounds`: how many rounds Predict has (round index 0 = round number 1, as everywhere in Predict).
 * - `finished`: lib/platform/roundState's answer per round index. A round whose scoring isn't in `scoring` is never
 *   finished here: there is nothing to decide from.
 * - `names`: profile id → Predict's id for that player, ACCEPTED members only (the players Predict prices). In production
 *   that is the display name, so two players with the same name can't be told apart by a bet: the name is listed in
 *   `ambiguous` and the settler leaves every pool that names it to today's grading.
 * - `withdrawn`: profile id → the round number they left the competition in (a No Show is a withdrawal). From that round
 *   on they have no card here, even if they kept playing: bets on them are refunded.
 */
export function settleFacts(input: { rounds: number; finished: boolean[]; scoring: TripRoundScoring[]; names: Record<string, string>;
  withdrawn: Record<string, number>; par: (number[] | undefined)[]; /** A net trip (Predict's setup.net). */ net?: boolean }): SettleFacts {
  const count = new Map<string, number>();
  for (const name of Object.values(input.names)) count.set(name, (count.get(name) ?? 0) + 1);
  const ambiguous = [...count].filter(([, n]) => n > 1).map(([name]) => name);
  const byNumber = new Map(input.scoring.map((s) => [s.roundNumber, s]));
  const rounds = Array.from({ length: input.rounds }, (_, index) => {
    const number = index + 1, scoring = byNumber.get(number), par = input.par[index] ?? [];
    if (!scoring) return { finished: false, par, cards: {} };
    const cards: Record<string, (number | null)[]> = {};
    const seated = scoring.groups.flatMap((g) => g.players).filter((p) => !withdrawnBy(input.withdrawn, number, p.profileId));
    for (const player of seated) {
      const name = input.names[player.profileId];
      if (!name || count.get(name) !== 1 || !player.submittedAt) continue;
      cards[name] = ownStrokes(scoring, player.profileId, 18);
    }
    // "Finished" came from a fresh read; these scores may be a moment older. If they still show a card out, they are
    // not the finished round yet: decide nothing from them (a refund here would be wrong).
    const allIn = seated.every((p) => !!p.submittedAt);
    return { finished: input.finished[index] === true && allIn, par, cards };
  });
  return { rounds, ambiguous, ...(input.net ? { net: true } : {}) };
}
