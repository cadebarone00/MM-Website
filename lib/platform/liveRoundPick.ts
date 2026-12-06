import { isLive, STALE_HOURS, type LiveRoundInput } from "./liveRounds.ts";

/** Pure helpers for liveRoundsServer.ts (kept apart so they can be tested without the server). */

/** A player in more than one live round (rare): the most recently started one still showing. A round left open
 *  for more than STALE_HOURS (never ended) doesn't count. */
export function pickCurrent(candidates: LiveRoundInput[], now: Date): LiveRoundInput | null {
  const fresh = (c: LiveRoundInput) => !!c.finishedAt || now.getTime() - new Date(c.startedAt).getTime() <= STALE_HOURS * 3_600_000;
  return candidates.filter((c) => isLive(c, now) && fresh(c)).sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0] ?? null;
}

const ordinal = (n: number) => {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th"}`;
};

/** A player's place on a live leaderboard by score to par ("1st", "T2"); null before they've played a hole. */
export function placeLabel(field: { id: string; toPar: number; thru: number }[], id: string): string | null {
  const started = field.filter((f) => f.thru > 0);
  const me = started.find((f) => f.id === id);
  if (!me) return null;
  const place = started.filter((f) => f.toPar < me.toPar).length + 1;
  const tied = started.filter((f) => f.toPar === me.toPar).length > 1;
  return tied ? `T${place}` : ordinal(place);
}
