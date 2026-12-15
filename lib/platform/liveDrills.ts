/**
 * Live drills, shared by the server and the app (docs/superpowers/specs/2026-12-12-live-drills-design.md): when a golfer
 * starts a drill, their friends see it in Friends. Red LIVE while doing it, gold FINAL once finished (rest of that day),
 * gone after 3 hours if never finished.
 */
export interface LiveDrillPlayer { profileId: string; name: string; username: string | null; photoUrl: string | null }
export interface LiveDrillCard {
  sessionId: string;
  player: LiveDrillPlayer;
  drillId: string;
  drillName: string;
  section: string | null;
  difficulty?: "Easy" | "Medium" | "Hard" | null;
  bestScore?: number | null;
  /** What the card shows on the right; null until the drill's scoring is built. */
  score: string | null;
  status: "live" | "final";
  startedAt: string;
  finishedAt: string | null;
}

/** A drill started but never finished stops showing after this long. */
export const DRILL_STALE_HOURS = 3;

/** Live, final, or not showing at all (an abandoned drill). */
export function drillStatus(row: { startedAt: string; finishedAt: string | null }, now: Date): "live" | "final" | null {
  if (row.finishedAt) return "final";
  return now.getTime() - new Date(row.startedAt).getTime() < DRILL_STALE_HOURS * 3_600_000 ? "live" : null;
}

const pad = (n: number) => String(n).padStart(2, "0");
const localDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Show this drill on this phone? Live = yes; Final = only on the day it finished, until midnight here. */
export function drillShowsToday(card: Pick<LiveDrillCard, "status" | "finishedAt">, now = new Date()): boolean {
  if (card.status === "live") return true;
  return !!card.finishedAt && localDay(new Date(card.finishedAt)) === localDay(now);
}

/** Checks for what the app sends. */
export const isDrillId = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9-]{1,60}$/.test(v);
export const cleanText = (v: unknown, max: number): string | null => {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t && t.length <= max ? t : null;
};

/** Prefer an active drill over a completed round; otherwise a completed round wins. */
export function chooseFriendActivity(round: { status: "live" | "final"; teeTime?: string | null } | undefined, drill: { status: "live" | "final" } | undefined, playedRoundToday: boolean): "round" | "drill" | "none" {
  if (round?.status === "live" && !round.teeTime) return "round";
  if (drill?.status === "live") return "drill";
  if (round || playedRoundToday) return "round";
  return drill ? "drill" : "none";
}
