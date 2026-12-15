import type { ProfileHistoryRound } from "@/lib/platform/playerRoundsRows";
import { SCORE_TYPE_LABELS } from "@/lib/platform/playerRounds";
import { formatHandicapIndex } from "@/lib/handicap/format";

/** Small pure helpers for the Profile screens (tested in profileUi.test.ts). Wording copied from the website. */

/** "Nov 24, 2026" for a "YYYY-MM-DD" day (UTC, so it never moves a day). */
export const profileDay = (iso: string | null | undefined) =>
  iso ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`)) : null;

/** The small letter on a round: P Play, T Trip, L League, C Tourney. Past-trip and imported rounds have none. */
export const ROUND_LETTER: Partial<Record<ProfileHistoryRound["source"], { letter: string; name: string }>> = {
  personal: { letter: "P", name: "Play" }, trip: { letter: "T", name: "Golf trip" }, league: { letter: "L", name: "League" },
  tourney: { letter: "C", name: "Tourney" }, tournament: { letter: "C", name: "Tournament" },
};

/** Rounds that show their trip / league / tourney name next to the date. */
export const NAMED_SOURCES = new Set<ProfileHistoryRound["source"]>(["trip", "league", "tourney", "tournament"]);

/** Describe only the event and format actually stored on a profile round. */
export function roundOrigin(round: Pick<ProfileHistoryRound, "source" | "sourceLabel" | "format" | "scoreType">): string {
  const kind = ROUND_LETTER[round.source]?.name ?? (round.source === "history" ? "Past round" : "Imported round");
  const event = NAMED_SOURCES.has(round.source) ? round.sourceLabel?.trim() : null;
  // Home / Away / Competition when the round has one (Round Setup, 2026-12-06).
  return [kind, event || null, round.format?.trim() || null, round.scoreType ? SCORE_TYPE_LABELS[round.scoreType] : null].filter(Boolean).join(" · ");
}

/**
 * A handicap index uses golf notation: a negative stored index is a plus handicap, a positive index has no sign.
 */
export function signedHandicap(value: number | null | undefined): string {
  return formatHandicapIndex(value);
}

/** Existing Profile round differential presentation; distinct from the handicap index. */
function signedDifferential(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const rounded = Math.round(value * 10) / 10;
  return rounded === 0 ? "0.0" : rounded < 0 ? `+${Math.abs(rounded).toFixed(1)}` : `-${rounded.toFixed(1)}`;
}

type Pair = { differential: number } | "waiting" | undefined;

/** What's under a round's score: its differential (a paired 9's is its pair's), or nothing (owner 2026-12-14: no "9+9",
 *  "Waiting for 9" or "Not counted" labels; nobody needs to see whether a round counts). "Under appeal" still shows. */
export function underScore(round: Pick<ProfileHistoryRound, "countsForHandicap" | "differential"> & { notCountedReason?: string | null }, pair: Pair): string {
  if (round.countsForHandicap && round.differential !== null) return signedDifferential(round.differential);
  if (round.notCountedReason === "Under appeal") return "Under appeal";
  if (pair && pair !== "waiting") return signedDifferential(pair.differential);
  return "";
}

/** The differential the round sheet shows (one decimal), or "—". */
export function sheetDifferential(round: Pick<ProfileHistoryRound, "countsForHandicap" | "differential">, pair: Pair): string {
  const d = round.countsForHandicap && round.differential !== null ? round.differential : pair && pair !== "waiting" ? pair.differential : null;
  return signedDifferential(d);
}

/** A round's +/− against par over the holes it scored: "E", "+3", "-1", or "—". */
export function roundToPar(holes: { par: number; strokes: number }[]): string {
  if (!holes.length) return "—";
  const diff = holes.reduce((t, h) => t + h.strokes - h.par, 0);
  return diff === 0 ? "E" : diff > 0 ? `+${diff}` : String(diff);
}

/** "5 rounds", "1 round" */
export const roundsLabel = (n: number) => `${n} ${n === 1 ? "round" : "rounds"}`;
