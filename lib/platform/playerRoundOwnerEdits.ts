import { buildPlayerRound, type PlayerRound } from "./playerRounds.ts";

/**
 * Profile → Rounds: edit / delete my Play rounds (project_specs.md, owner 2026-12-01). Once a round is submitted the
 * game and money are settled; the round on my profile is mine to change. Only my own copy, only Play / Import Round
 * rounds (source "personal"). Trip, tourney, league and history rounds stay organizer-led.
 */

/** Edit / Delete show only for these. */
export const ownerCanChange = (round: Pick<PlayerRound, "source">) => round.source === "personal";

/** Edit needs a hole-by-hole card (a totals-only import has no holes to change). */
export const ownerCanEditStrokes = (round: Pick<PlayerRound, "source" | "holes">) => ownerCanChange(round) && round.holes.length > 0;

/** My round with new hole strokes; total, handicap eligibility and differential are worked out again. Throws a short message. */
export function withEditedStrokes(round: PlayerRound, strokes: number[]): PlayerRound {
  if (!ownerCanChange(round)) throw new Error("Only your own Play rounds can be changed.");
  if (!round.holes.length) throw new Error("This round was saved as a total only.");
  if (!Array.isArray(strokes) || strokes.length !== round.holes.length) throw new Error("Enter a score for every hole.");
  if (!strokes.every((s) => Number.isInteger(s) && s >= 1 && s <= 20)) throw new Error("Every hole needs 1–20 strokes.");
  const { total: _t, countsForHandicap: _c, notCountedReason: _n, differential: _d, status: _s, ...input } = round;
  void _t; void _c; void _n; void _d; void _s;
  return buildPlayerRound({ ...input, holes: round.holes.map((hole, i) => ({ ...hole, strokes: strokes[i] })) });
}
