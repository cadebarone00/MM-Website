/**
 * Finish Round reminder (owner 2026-12-31): a round is official only when the organizer finishes it. If every card of
 * one of today's rounds has been in for 30 minutes and the round still isn't finished, the organizer and co-organizers
 * are reminded once (the 5-minute timer, remindersServer.ts). Pure rule, tested on its own.
 */
export const FINISH_REMINDER_AFTER_MS = 30 * 60_000;
/** Past this the moment has gone (the next morning, say): no reminder. */
export const FINISH_REMINDER_UNTIL_MS = 6 * 60 * 60_000;

export type FinishGroup = { round: number; players: { submittedAt: string | null }[] };

/** The round numbers due a reminder now. `finished(round)` = the organizer already finished it. */
export function dueFinishReminders(groups: FinishGroup[], finished: (round: number) => boolean, now: Date): number[] {
  const rounds = [...new Set(groups.map((g) => g.round))].sort((a, b) => a - b);
  return rounds.filter((round) => {
    const players = groups.filter((g) => g.round === round).flatMap((g) => g.players);
    if (!players.length || players.some((p) => !p.submittedAt) || finished(round)) return false;
    const last = Math.max(...players.map((p) => Date.parse(p.submittedAt!)));
    const waited = now.getTime() - last;
    return Number.isFinite(last) && waited >= FINISH_REMINDER_AFTER_MS && waited < FINISH_REMINDER_UNTIL_MS;
  });
}
