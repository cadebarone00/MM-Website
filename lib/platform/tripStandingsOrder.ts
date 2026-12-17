import type { TripRoundScoring } from "./tripScoring";

/**
 * The trip leaderboard as profile ids, best first (owner 2026-12-16: "Standings" group pairings send the leaders out
 * last). Score = strokes over par on every hole a player entered for themselves, across the played rounds. Players with
 * no scores go last, in the order given.
 */
export function standingsOrder(rounds: TripRoundScoring[], profileIds: string[]): string[] {
  const toPar = new Map<string, number>();
  for (const round of rounds) {
    for (const entry of round.entries) {
      if (entry.enteredByProfileId !== entry.scoredProfileId || typeof entry.strokes !== "number") continue;
      const par = round.pars?.pars?.[entry.hole - 1] ?? 4;
      toPar.set(entry.scoredProfileId, (toPar.get(entry.scoredProfileId) ?? 0) + entry.strokes - par);
    }
  }
  const scored = profileIds.filter((id) => toPar.has(id)).sort((x, y) => toPar.get(x)! - toPar.get(y)!);
  return [...scored, ...profileIds.filter((id) => !toPar.has(id))];
}
