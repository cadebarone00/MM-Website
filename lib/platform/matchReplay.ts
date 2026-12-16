import type { MatchCard } from "./matchCenter";

/** Presentation only: consume the scorecard's results, never run another scoring model. */
export function replayLimit(card: MatchCard): number {
  const players = [...card.left, ...card.right];
  if (!card.left.length || !card.right.length) return 0;
  let limit = 0;
  for (const hole of card.holes.slice(0, card.played)) {
    if (hole.lead === null || !players.every((p) => {
      const score = p.holes[hole.hole - 1];
      return score != null && Number.isInteger(score) && score > 0;
    })) break;
    limit = hole.hole;
  }
  return limit;
}

export function replayFrame(card: MatchCard, selected: number | null, names: [string, string]) {
  const limit = replayLimit(card);
  const hole = selected === null || !Number.isFinite(selected) ? limit : Math.max(0, Math.min(limit, Math.round(selected)));
  const point = hole > 0 ? card.holes[hole - 1] : null;
  const lead = point?.lead ?? 0;
  const finished = card.finished && hole === card.played && hole <= limit;
  const team = lead > 0 ? names[0] : names[1];
  const status = hole === 0 ? "Before play" : finished ? lead === 0 ? "Match halved" : `${team} wins ${card.result ?? `${Math.abs(lead)} UP`}`
    : lead === 0 ? "All square" : `${team} ${Math.abs(lead)} UP`;
  return { hole, limit, lead, finished, status, point };
}

/** Only formats the scorecard models exactly; never invent a path for a conflicting published result. */
export function canReplay(card: MatchCard, format: string, publishedResult?: string): boolean {
  if (format !== "Singles" && format !== "Fourball") return false;
  const size = format === "Singles" ? 1 : 2;
  if (card.left.length !== size || card.right.length !== size) return false;
  const normalize = (s: string) => s.toUpperCase().replace(/\s/g, "");
  return !publishedResult || (card.finished && replayLimit(card) === card.played && normalize(publishedResult) === normalize(card.result ?? ""));
}
