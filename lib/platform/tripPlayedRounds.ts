/**
 * Which rounds' scores the trip page download carries besides today's live one: every round already started, ascending. Pure.
 * `todayOnly` (the quiet ?played=skip reloads): only rounds dated today — earlier days stay as the phone already has them,
 * while a second round today (not the live one) still reaches every phone through the 20-second backup.
 */
export function roundsToLoad(rounds: { roundNumber: number; playDate: string | null }[], today: string, liveRound: number | null, todayOnly = false): number[] {
  return rounds
    .filter(r => r.playDate && (todayOnly ? r.playDate === today : r.playDate <= today) && r.roundNumber !== liveRound)
    .map(r => r.roundNumber)
    .sort((a, b) => a - b);
}

/**
 * The date a round's handicaps are frozen at (history played before it): the round's own play date, so a finished net
 * match never changes the next day (Ruling R9). No date, or a date not reached yet: today. Pure.
 */
export function handicapDate(rounds: { roundNumber: number; playDate: string | null }[], roundNumber: number, today: string): string {
  const playDate = rounds.find(r => r.roundNumber === roundNumber)?.playDate;
  return playDate && playDate < today ? playDate : today;
}
