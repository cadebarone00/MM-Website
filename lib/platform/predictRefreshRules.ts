/**
 * When the server works out a trip's Predict odds (owner 2026-12-16: Vercel's free server time ran out). Pure rules,
 * used by predictOddsServer.ts and tested on their own.
 */

/** At most one odds run per trip every minute (owner 2026-12-16: "even more get grouped together"); saves in between ride
 *  along in the next run. */
export const RUN_GAP_MS = 60_000;
/** How long a worker may spend waiting in all: past this it runs straight away instead (so the last save always lands)
 *  and stops. The routes that start runs allow 120 s. */
export const WAIT_BUDGET_MS = 90_000;
/** A moment for a burst of saves (a group finishing a hole) to land before the first run. */
export const BURST_MS = 1_500;

/** How long to wait before the next run: a moment for a burst of saves first, and RUN_GAP_MS since the last run started. */
export function waitBeforeRun(first: boolean, lastStart: number, now: number): number {
  return Math.max(first ? BURST_MS : 0, RUN_GAP_MS - (now - lastStart));
}

/** The trip's golf_trip_predict_refresh row (morning_at from supabase/golf_trip_predict_refresh_spacing.sql). */
export type RefreshRow = { requested_at: string; started_at: string | null; running_until: string | null; morning_at?: string | null };

/**
 * Opening Predict needs no server work when: the saved odds are on today's model, and either a run is going right now (it
 * sends "odds changed" when done) or no score came in since the last run started; and the midnight odds were worked
 * out in the last `morningMinutes`.
 */
export function oddsUpToDateRule(row: RefreshRow, sameModel: boolean, now: number, morningMinutes: number): boolean {
  if (!sameModel) return false;
  const morning = Date.parse(row.morning_at ?? "");
  if (!Number.isFinite(morning) || now - morning >= morningMinutes * 60_000) return false;
  if (row.running_until && Date.parse(row.running_until) > now) return true;
  const requested = Date.parse(row.requested_at), started = Date.parse(row.started_at ?? "");
  return Number.isFinite(started) && requested <= started;
}

/** The trip settings the odds are worked out from: teams, how it's won, the schedule, courses / tees, formats, matches. */
const ODDS_SETTINGS = ["localCompetitionType", "teamSelection", "submittedTeams", "teamPicks", "teamNames", "unevenTeams", "unevenSizes", "playerTotal", "teamWinBy", "teamWinCount", "teamTie",
  "dayCount", "roundsPerDay", "arrivalShift", "golfOnArrival", "golfOnDeparture", "pickedCourses", "roundTees", "compRounds", "compFormats", "allowSittingOut",
  "matchSelections", "matchSelectionResults", "completedMatchDrafts", "roundRobinResults", "matchSelectionBoxes", "matchPerRound", "allRoundsMatch", "pairsMode",
  "predictSettings", "roundStats", "playerStats", "endedEarly", "roundsFinal", "compEnded"];
/** The same text for the same value whatever order its keys came back from the database in. */
const steady = (value: unknown): string => JSON.stringify(value, (_key, v) => v && typeof v === "object" && !Array.isArray(v)
  ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a < b ? -1 : 1)) : v) ?? "";
/** Saving trip settings moved something the odds use (owner 2026-12-20: teams were picked but Predict had no Team tab for up to an hour). */
export const oddsSettingsChanged = (before: Record<string, unknown> | null, after: Record<string, unknown>): boolean =>
  ODDS_SETTINGS.some((key) => steady(before?.[key]) !== steady(after[key]));
