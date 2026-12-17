import { countOf, defaultRoundComp, isCountingScores, type RoundCompSettings } from "./roundCompetition.ts";
import type { SetupBasis } from "./savedTripSetup.ts";
import { tripSchedule } from "./tripScheduleView.ts";

/**
 * Counting Scores after a WD (Round Moments Step 5c, owner 2026-12-16/17): a team that's one short can't count as many
 * scores as the round asks for (6 players, count 6 → only 5 left), so the organizer is offered "count one less for
 * both teams" on the remaining Counting Scores rounds. This finds those rounds: counting rounds from `fromRound` on whose
 * count is more than the smaller team's players still in, and the count they'd change to (that team's size).
 * `places` = the trip's player places (memberPlaceIds); `withdrawn` = profile ids out of the competition (incl. the new one).
 */
export type CountChange = { slotKey: string; round: number; from: number; to: number };

export function countOneLessPlan(values: Record<string, unknown>, basis: SetupBasis, places: (string | null)[], withdrawn: string[], fromRound: number): CountChange[] {
  const teams = values.submittedTeams;
  if (!Array.isArray(teams) || teams.length !== 2 || !teams.every((t) => Array.isArray(t))) return [];
  const out = new Set(withdrawn);
  const sizes = (teams as number[][]).map((team) => team.filter((place) => { const id = places[place]; return !!id && !out.has(id); }).length);
  const smallest = Math.min(...sizes);
  if (smallest < 1) return [];
  const formats = (values.compFormats ?? {}) as Record<string, RoundCompSettings>;
  const included = (values.compRounds ?? {}) as Record<string, boolean>;
  return tripSchedule(values, basis).slots.flatMap((slot) => {
    const comp = formats[slot.key] ?? defaultRoundComp(0);
    if (slot.number < fromRound || included[slot.key] === false || !isCountingScores(comp)) return [];
    const count = countOf(comp);
    return count > smallest ? [{ slotKey: slot.key, round: slot.number, from: count, to: smallest }] : [];
  });
}

/** The same settings with those rounds' counts changed (to save with the latest Trip Settings). */
export function withCounts(values: Record<string, unknown>, changes: CountChange[]): Record<string, unknown> {
  const formats = { ...((values.compFormats ?? {}) as Record<string, RoundCompSettings>) };
  for (const change of changes) formats[change.slotKey] = { ...(formats[change.slotKey] ?? defaultRoundComp(0)), count: change.to };
  return { compFormats: formats };
}
