import type { MatchDraftRound } from "./matchDraft";
import type { MatchBoxView } from "./matchBoxView";
import { matchesPerTeeTime, type RoundFormat } from "./roundCompetition";

/** Display-only slots: never feed these into scoring, predictions or saved pairings. */
export function plannedMatchBoxes(round: MatchDraftRound | undefined): MatchBoxView[] {
  if (!round || round.groups || round.selected || round.played) return [];
  return Array.from({ length: round.matches }, (_, index) => ({
    status: { kind: "tee", time: round.teeTimes?.[Math.floor(index / matchesPerTeeTime(round.format as RoundFormat))] ?? "" },
    leader: null,
    left: { names: [], fallback: "TBD", score: "" },
    right: { names: [], fallback: "TBD", score: "" },
    winPct: null,
    stats: null,
  }));
}
