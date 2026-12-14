/** Which rounds' scores the trip page download carries besides today's live one: every round already started, ascending. Pure. */
export function roundsToLoad(rounds: { roundNumber: number; playDate: string | null }[], today: string, liveRound: number | null): number[] {
  return rounds
    .filter(r => r.playDate && r.playDate <= today && r.roundNumber !== liveRound)
    .map(r => r.roundNumber)
    .sort((a, b) => a - b);
}
