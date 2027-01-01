/**
 * Appeal a score. An imported trip's round goes to the person who imported the trip (owner 2026-12-14,
 * supabase/imported_round_appeals.sql); a round a scorekeeper submitted for me goes to that scorekeeper (owner
 * 2026-12-30, supabase/scored_round_appeals.sql, docs/architecture/scoring-modes.md). Shared by the route and the app:
 * what the Appeal button gets, and the check on what the app sends.
 */
import { courseDisplayName } from "./courseDisplayName";

export type AppealInfo = {
  /** "scored" = a round a scorekeeper submitted (no trip; `tripName` is the event's name and `answererName` the scorekeeper). Missing = an imported trip's round. */
  kind?: "imported" | "scored"; answererName?: string;
  tripId: string | null; tripName: string; roundNumber: number; course: string; date: string; total: number; holesPlayed: 9 | 18; isImporter: boolean;
  /** The strokes hole by hole (rounds saved hole by hole); null for a total-only round. */
  holes: number[] | null;
  /** The latest appeal on this round, if any. */
  appeal: { status: "pending" | "accepted" | "declined"; importedTotal: number; requestedTotal: number } | null;
};

/** POST body: { holes } for a hole-by-hole round (every hole 1–20), else { total } (18–200). */
export function appealFromBody(body: unknown, holesPlayed: number | null): { total: number | null; holes: number[] | null } | null {
  const b = body && typeof body === "object" ? body as Record<string, unknown> : null;
  if (!b) return null;
  if (Array.isArray(b.holes)) {
    const holes = b.holes;
    if (holesPlayed !== null && holes.length !== holesPlayed) return null;
    if (holes.length !== 9 && holes.length !== 18) return null;
    if (!holes.every((h) => Number.isInteger(h) && (h as number) >= 1 && (h as number) <= 20)) return null;
    return { total: null, holes: holes as number[] };
  }
  const total = b.total;
  return Number.isInteger(total) && (total as number) >= 18 && (total as number) <= 200 ? { total: total as number, holes: null } : null;
}

/** "Round 2 · Pine Ridge GC · May 16, 2024". A scorekeeper's round (`scored`) has no round number to show: "Pine Ridge GC, May 16, 2024". */
export function appealHeading(info: { roundNumber: number; course: string; date: string; scored?: boolean }): string {
  const day = new Date(`${info.date.slice(0, 10)}T12:00:00Z`);
  const when = Number.isNaN(day.getTime()) ? info.date : day.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  return info.scored ? `${courseDisplayName(info.course)}, ${when}` : `Round ${info.roundNumber} · ${courseDisplayName(info.course)} · ${when}`;
}
