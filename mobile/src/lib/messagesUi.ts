import type { DmMessage } from "@/lib/platform/directMessages";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The time beside a chat on the Messages page: "9:05 AM" today, "Tue" within the last 6 days, else "Nov 20". */
export function chatTime(iso: string, now: Date = new Date()): string {
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return "";
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (at.getTime() >= startOfToday) {
    const h = at.getHours() % 12 || 12;
    return `${h}:${String(at.getMinutes()).padStart(2, "0")} ${at.getHours() < 12 ? "AM" : "PM"}`;
  }
  if (at.getTime() >= startOfToday - 6 * 86400000) return DAYS[at.getDay()];
  return `${MONTHS[at.getMonth()]} ${at.getDate()}`;
}

/**
 * One chat's messages after a refresh: everything already shown (older pages included) plus the latest poll, by id
 * (the latest copy wins, e.g. an invite card's new status), oldest first. Nothing in between is ever dropped.
 */
export function mergeMessages(shown: DmMessage[], latest: DmMessage[]): DmMessage[] {
  const byId = new Map(shown.map((m) => [m.id, m]));
  for (const m of latest) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}
