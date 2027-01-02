import { countOf, defaultRoundComp, isCountingScores, type RoundCompSettings } from "./roundCompetition.ts";
import type { SetupBasis } from "./savedTripSetup.ts";
import { teamWinOf } from "./teamWin.ts";
import { indiRoundCounts } from "./indiRounds.ts";
import { tripSchedule } from "./tripScheduleView.ts";

/**
 * The competition lock (Round Moments Step 5d, project_specs.md "Competition lock", owner 2026-12-16/17). A competition is
 * worked out ahead of time, so parts of it lock as it goes live:
 * - Each comp (Team, Individual) locks when the organizer presses Start Trip Comp (owner 2026-12-31), or once one of its
 *   counting rounds (in the competition) has been turned on (a trip already under way).
 * - Locked: its type, the teams (Team comp) and how it's won. Switching the type is the only way out: it cancels this
 *   competition (every round already turned on leaves it) and starts a new one, after a warning.
 * - A round that's been turned on keeps its format (format, match / stroke, points, count, scoring) while it counts;
 *   to change it, restart it or take it out of the competition ("Don't count it").
 * - Rounds not turned on yet stay editable.
 * Pure: the app (rundown, locked pickers) and the server (refuses a locked change) share it.
 */
export type CompLocks = { team: boolean; individual: boolean };
type Types = { individual: string | null; team: string | null };

const typesOf = (values: Record<string, unknown>): Types => {
  const raw = (values.localCompetitionType ?? {}) as { individual?: unknown; team?: unknown };
  return { individual: typeof raw.individual === "string" ? raw.individual : null, team: typeof raw.team === "string" ? raw.team : null };
};
/** Rounds in the competition that have been turned on (by slot key). `turnedOn` = round numbers turned on. */
function startedCounting(values: Record<string, unknown>, basis: SetupBasis, turnedOn: number[]): string[] {
  const included = (values.compRounds ?? {}) as Record<string, boolean>;
  const on = new Set(turnedOn);
  return tripSchedule(values, basis).slots.filter((s) => on.has(s.number) && included[s.key] !== false).map((s) => s.key);
}

export function compLocks(values: Record<string, unknown>, basis: SetupBasis, turnedOn: number[]): CompLocks {
  const types = typesOf(values);
  // Locked from Start Trip Comp (owner 2026-12-31), or from a counting round being turned on (a trip under way before
  // that button existed).
  const started = values.compStarted === true || startedCounting(values, basis, turnedOn).length > 0;
  return { team: started && !!types.team, individual: started && !!types.individual };
}

/** Turning this round on would lock a competition that isn't locked yet → show the rundown + warning first. */
export function locksOnTurnOn(values: Record<string, unknown>, basis: SetupBasis, turnedOn: number[], round: number): boolean {
  const slot = tripSchedule(values, basis).slots.find((s) => s.number === round);
  if (!slot || ((values.compRounds ?? {}) as Record<string, boolean>)[slot.key] === false) return false;
  const types = typesOf(values);
  if (!types.team && !types.individual) return false;
  const now = compLocks(values, basis, turnedOn);
  return (!!types.team && !now.team) || (!!types.individual && !now.individual);
}

const FORMAT_FIELDS = ["format", "matchType", "pointsPerMatch", "nassau", "nassauPoints", "count", "countBy", "scoring"] as const;
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * Why this settings change isn't allowed, or null. A change that takes every started round out of the competition
 * (the "switch type → new competition" path) unlocks it, so it's checked against the lock AFTER the change too.
 */
export function competitionLockError(before: Record<string, unknown>, after: Record<string, unknown>, basis: SetupBasis, turnedOn: number[],
  /** Rounds a withdrawal left a team short in (owner 2027-01-02): slot key → the count both teams may drop to. Only that
   *  one change to a started round's format is allowed ("count one less for both teams this round"). */
  shortened: Record<string, number> = {}): string | null {
  const was = compLocks(before, basis, turnedOn), now = compLocks(after, basis, turnedOn);
  const [tb, ta] = [typesOf(before), typesOf(after)];
  if (was.team && now.team) {
    if (tb.team !== ta.team) return "The team competition has started, so its type can't change. Switching it starts a new competition.";
    if (!same(before.submittedTeams, after.submittedTeams)) return "The team competition has started, so the teams are locked.";
    if (!same(before.teamNames, after.teamNames) || !same(before.teamColors, after.teamColors)) return "The team competition has started, so team names and colors are locked.";
    if (before.teamsSaved === true && after.teamsSaved !== true) return "The team competition has started, so the teams are locked.";
    const [wb, wa] = [teamWinOf(before), teamWinOf(after)];
    if (wb.by !== wa.by || (wb.by !== "points" && wb.count !== wa.count)) return "The team competition has started, so how it's won is locked.";
  }
  if (was.individual && now.individual && tb.individual !== ta.individual) {
    return "The individual competition has started, so its format can't change. Switching it starts a new competition.";
  }
  // Started rounds that still count keep their format.
  const formatsB = (before.compFormats ?? {}) as Record<string, RoundCompSettings>, formatsA = (after.compFormats ?? {}) as Record<string, RoundCompSettings>;
  for (const key of startedCounting(after, basis, turnedOn)) {
    const [b, a] = [formatsB[key] ?? defaultRoundComp(0), formatsA[key] ?? defaultRoundComp(0)];
    const onlyCountDown = shortened[key] !== undefined && a.count === shortened[key] && FORMAT_FIELDS.every((f) => f === "count" || same(b[f], a[f]));
    if (startedCounting(before, basis, turnedOn).includes(key) && !onlyCountDown && FORMAT_FIELDS.some((f) => !same(b[f], a[f]))) {
      const round = tripSchedule(after, basis).slots.find((s) => s.key === key)?.number;
      return `Round ${round} has started, so its format and points are locked. Restart it, or take it out of the competition, to change it.`;
    }
    // Whether a started round counts for the Individual is locked too (owner 2026-12-29).
    if (startedCounting(before, basis, turnedOn).includes(key) && indiRoundCounts(before, key) !== indiRoundCounts(after, key)) {
      const round = tripSchedule(after, basis).slots.find((s) => s.key === key)?.number;
      return `Round ${round} has started, so whether it counts for the Individual is locked.`;
    }
  }
  return null;
}

/**
 * "Switch type → new competition" (owner D3): the patch that changes the type AND takes every round already turned on
 * out of the competition, so the new competition starts clean (those scores stay for stats).
 */
export function newCompetitionPatch(values: Record<string, unknown>, basis: SetupBasis, turnedOn: number[], kind: "team" | "individual", type: string | null): Record<string, unknown> {
  const included = { ...((values.compRounds ?? {}) as Record<string, boolean>) };
  for (const key of startedCounting(values, basis, turnedOn)) included[key] = false;
  return { localCompetitionType: { ...typesOf(values), [kind]: type }, compRounds: included };
}

/** The rundown shown before the first counting round locks the competition. */
export type Rundown = {
  team: { type: string; teams: { name: string; players: string[] }[]; wonBy: string } | null;
  individual: { type: string } | null;
  rounds: { number: number; course: string; format: string; detail: string }[];
};

const WON_BY: Record<string, string> = { points: "Points per match", strokes: "Total strokes, everyone counts", counting: "Total strokes, drop each round", players: "Best players for the trip" };

export function competitionRundown(values: Record<string, unknown>, basis: SetupBasis, places: (string | null)[], names: Map<string, string>): Rundown {
  const types = typesOf(values);
  const included = (values.compRounds ?? {}) as Record<string, boolean>;
  const formats = (values.compFormats ?? {}) as Record<string, RoundCompSettings>;
  const teamNames = Array.isArray(values.teamNames) ? values.teamNames as unknown[] : [];
  const rosters = Array.isArray(values.submittedTeams) ? values.submittedTeams as number[][] : [];
  const win = teamWinOf(values);
  const team = types.team ? {
    type: types.team === "2 Teams" ? "Teams" : types.team,
    teams: rosters.map((places_, i) => ({
      name: typeof teamNames[i] === "string" && (teamNames[i] as string).trim() ? (teamNames[i] as string).trim() : `Team ${String.fromCharCode(65 + i)}`,
      players: (Array.isArray(places_) ? places_ : []).map((p) => names.get(places[p] ?? "") ?? "Player"),
    })),
    wonBy: WON_BY[win.by] + (win.by === "counting" || win.by === "players" ? ` (best ${win.count} count)` : ""),
  } : null;
  const rounds = tripSchedule(values, basis).slots.filter((s) => included[s.key] !== false).map((s) => {
    const comp = formats[s.key] ?? defaultRoundComp(0);
    const detail = isCountingScores(comp) ? `best ${countOf(comp)} count, 1 point`
      : comp.matchType === "Match Play" ? `${comp.pointsPerMatch} point${comp.pointsPerMatch === 1 ? "" : "s"} a match${comp.nassau ? ", Nassau" : ""}` : "stroke play";
    return { number: s.number, course: s.course, format: comp.format, detail: `${detail}, ${comp.scoring === "Both" ? "Gross & Net" : comp.scoring}` };
  });
  return { team, individual: types.individual ? { type: types.individual } : null, rounds };
}
