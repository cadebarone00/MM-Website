import { defaultRoundComp, type RoundCompSettings } from "./roundCompetition.ts";
import { tripSchedule } from "./tripScheduleView.ts";
import type { CountingResult } from "./countingScores.ts";

/**
 * How the team competition is won (owner 2026-12-10, project_specs.md "Trips: how the individual and team comps are won"):
 *   * points: match points, Nassau parts, Counting Scores rounds' points (as before);
 *   * strokes (Total Strokes): every player counts — each competition round, each team's scores to par added up (uneven
 *     teams: the bigger team's worst scores that round are dropped so both count the same number), across the rounds;
 *   * counting (Counting Strokes): each round, each team's best `count` scores to par, added across the rounds.
 * Lower total wins. Gross or net follows each round's Scoring (Net or Both → net). Rounds off for competition don't count.
 */
export type TeamWinBy = "points" | "strokes" | "counting" | "players";
export const TEAM_WIN_OPTIONS: { value: TeamWinBy; label: string }[] = [
  { value: "points", label: "Points" }, { value: "strokes", label: "Total Strokes" }, { value: "counting", label: "Counting Strokes" },
  // Best Players (Trip): each player's trip total, the team keeps its best `count` (tripResults/teamScore.ts). Predict treats it like Total Strokes for now.
  { value: "players", label: "Best Players (Trip)" },
];
export const DEFAULT_TEAM_WIN_COUNT = 4;

export interface TeamWin { by: TeamWinBy; /** Counting Strokes: scores counted per team per round. */ count: number }

/** The trip's choice from its saved setup (missing = Points). */
export function teamWinOf(values: Record<string, unknown> | null | undefined): TeamWin {
  const by = values?.teamWinBy === "strokes" || values?.teamWinBy === "counting" || values?.teamWinBy === "players" ? values.teamWinBy : "points";
  const n = Number(values?.teamWinCount);
  return { by, count: Number.isInteger(n) && n >= 1 && n <= 64 ? n : DEFAULT_TEAM_WIN_COUNT };
}

export const byStrokes = (win: TeamWin) => win.by !== "points";

/** Scores counted per team in a round: Counting Strokes' count, or (Total Strokes) the smaller team's size. */
export function countedPerTeam(win: TeamWin, sizes: [number, number]): number {
  const smaller = Math.max(1, Math.min(sizes[0] || sizes[1], sizes[1] || sizes[0]));
  // Counting Strokes never counts more than the smaller team has, so both teams count the same number.
  return win.by === "counting" ? Math.max(1, Math.min(win.count, smaller)) : smaller;
}

/** Each competition round (by round number) and whether it plays net; rounds left out of the competition are missing. */
export function teamStrokeRoundsOf(values: Record<string, unknown>, basis: Parameters<typeof tripSchedule>[1]): Map<number, { net: boolean }> {
  const formats = (values.compFormats ?? {}) as Record<string, RoundCompSettings>;
  const included = (values.compRounds ?? {}) as Record<string, boolean>;
  const out = new Map<number, { net: boolean }>();
  for (const slot of tripSchedule(values, basis).slots) {
    if (included[slot.key] === false) continue;
    out.set(slot.number, { net: (formats[slot.key] ?? defaultRoundComp(0)).scoring !== "Gross" });
  }
  return out;
}

/** The team totals so far: each round's counted team score to par added up (null for a team with nothing yet). */
export function teamStrokeTotals(rounds: { result: Pick<CountingResult, "teams"> }[]): [number | null, number | null] {
  const total = (t: 0 | 1) => {
    const scores = rounds.map((r) => r.result.teams[t].toPar).filter((x): x is number => x !== null);
    return scores.length ? scores.reduce((a, b) => a + b, 0) : null;
  };
  return [total(0), total(1)];
}

/** "−12", "E", "+3", "—". */
export const toParLabel = (n: number | null) => n === null ? "—" : n === 0 ? "E" : n > 0 ? `+${n}` : `−${Math.abs(n)}`;

/**
 * Predict's team-strokes setting (lib/platform/predictBets.ts TripSetup.teamStrokes): each simulated round by index —
 * `roundNumbers[i]` is round i's trip round number — counted (and net or not) or null. Null when won on points.
 */
export function predictTeamStrokes(values: Record<string, unknown>, basis: Parameters<typeof tripSchedule>[1], roundNumbers: number[], sizes: [number, number]): import("./predictBets.ts").TeamStrokesSetup | null {
  const win = teamWinOf(values);
  if (win.by === "points") return null;
  const rounds = teamStrokeRoundsOf(values, basis);
  return { count: countedPerTeam(win, sizes), rounds: roundNumbers.map((n) => rounds.get(n) ?? null) };
}
