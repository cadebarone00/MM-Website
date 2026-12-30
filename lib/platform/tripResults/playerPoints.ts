import { decidingMatches } from "./teamScore.ts";
import type { MatchResult, RoundRules } from "./types.ts";

/** One player's matches in the team competition: how many, how they went, and the points they earned. */
export interface PlayerRecord { played: number; won: number; lost: number; halved: number; points: number }

/**
 * Points earned per player (owner 2026-12-30): each player in a match gets that match's real points for their side.
 * Win a 2-point fourball and both partners earn 2; a Nassau match pays its front, back and overall parts; a halved match
 * gives each player their side's half. So partners' numbers can add up to more than the team's total.
 *
 * Finished matches only, in the result that decides points (decidingMatches). Won / lost / halved go by the match itself
 * (its lead). A nullified match was never played. A forfeit is a win for one side and a loss for the other, but never a
 * loss for a player who had already withdrawn before that match.
 */
export function playerRecords(matches: MatchResult[], rounds: RoundRules[],
  /** Withdrawn players: the round they withdrew in and their choice for the match they were in that round (the engine's input). */
  withdrawn: Record<string, { round: number; match: "forfeit" | "nullify" | null }> = {}): Record<string, PlayerRecord> {
  // Off the side (the engine's own rule, index.ts): every round after the one they withdrew in, and that round too when
  // they had no match choice to make. Their side may still forfeit that match, but the player didn't play it.
  const gone = (id: string, round: number) => { const w = withdrawn[id]; return !!w && (round > w.round || (round === w.round && !w.match)); };
  const out: Record<string, PlayerRecord> = {};
  const at = (id: string) => (out[id] ??= { played: 0, won: 0, lost: 0, halved: 0, points: 0 });
  for (const match of decidingMatches(matches, rounds)) {
    if (!match.finished || match.decidedBy === "nullified") continue;
    for (const side of [0, 1] as const) {
      const mine = side === 0 ? match.lead : -match.lead;
      for (const id of side === 0 ? match.a : match.b) {
        if (gone(id, match.round)) continue;
        const row = at(id);
        row.played += 1;
        row.points += match.points[side];
        if (mine > 0) row.won += 1; else if (mine < 0) row.lost += 1; else row.halved += 1;
      }
    }
  }
  return out;
}
