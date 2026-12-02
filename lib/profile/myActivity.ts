import type { ProfileHistoryRound } from "../platform/playerRoundsRows.ts";

/**
 * Play → menu → Your Activity (owner 2026-12-02): a personal feed of what you've done, newest first. Minimal words:
 * a title (course / trip / league / tourney / friend name) and a short label. Built on the server
 * (lib/profile/myActivityServer.ts) from what's already saved; only the signed-in golfer sees theirs.
 */
export type ActivityItem =
  | { kind: "round"; id: string; at: string; title: string; label: string; round: ProfileHistoryRound }
  | { kind: "trip"; id: string; at: string; title: string; label: "Created Trip" | "Joined Trip"; tripId: string }
  | { kind: "league"; id: string; at: string; title: string; label: "Joined League"; leagueId: string }
  | { kind: "tourney"; id: string; at: string; title: string; label: "Joined Tourney" }
  | { kind: "friend"; id: string; at: string; title: string; label: "New Friend"; username: string | null };

export const ACTIVITY_LIMIT = 50;

const toPar = (n: number) => (n === 0 ? "E" : n > 0 ? `+${n}` : String(n));

/** A finished round's card: course, then "88 · +16" (total only when the holes weren't saved). */
export function roundActivity(round: ProfileHistoryRound): ActivityItem {
  const par = round.holes.reduce((t, h) => t + h.par, 0), strokes = round.holes.reduce((t, h) => t + h.strokes, 0);
  return { kind: "round", id: `round:${round.id}`, at: `${round.datePlayed}T12:00:00Z`, title: round.course.name,
    label: round.holes.length ? `${round.total} · ${toPar(strokes - par)}` : String(round.total), round };
}

/** Everything, newest first, the last 50. */
export function mergeActivity(groups: ActivityItem[][]): ActivityItem[] {
  return groups.flat().filter((item) => item.title.trim() && !Number.isNaN(Date.parse(item.at)))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || a.id.localeCompare(b.id)).slice(0, ACTIVITY_LIMIT);
}
