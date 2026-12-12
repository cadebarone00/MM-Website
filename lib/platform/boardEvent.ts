/** A member's event on the Play board. Dates are local calendar days. */
export type BoardEvent = { kind: "trip" | "league" | "tourney" | "legacy"; id: string; name: string; start: string; end: string; ended: boolean };
export type BoardEventChoice = BoardEvent & { phase: "live" | "upcoming" | "recent" };

/** Upcoming branding begins two local calendar days before the event. */
export function showBoardEventBanner(event: BoardEventChoice | null, today: string): boolean {
  if (!event || !isBoardDay(today) || !isBoardDay(event.start)) return false;
  if (event.phase !== "upcoming") return true;
  const days = (Date.parse(`${event.start}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000;
  return days >= 0 && days <= 2;
}

/** Require a real ISO calendar day, without Date's rollover of invalid dates. */
export function isBoardDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

/** Live first, then the nearest future event, then one ending within the last 14 days. */
export function chooseBoardEvent(events: BoardEvent[], today: string): BoardEventChoice | null {
  if (!isBoardDay(today)) return null;
  const valid = events.filter(e => e.name.trim() && e.id && isBoardDay(e.start) && isBoardDay(e.end) && e.start <= e.end);
  const live = valid.filter(e => !e.ended && e.start <= today && e.end >= today).sort((a, b) => a.end.localeCompare(b.end) || a.name.localeCompare(b.name));
  const next = valid.filter(e => !e.ended && e.start > today).sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name));
  const recent = valid.filter(e => e.end <= today && (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${e.end}T00:00:00Z`)) <= 14 * 86400000).sort((a, b) => b.end.localeCompare(a.end) || a.name.localeCompare(b.name));
  const selected = live[0] ?? next[0] ?? recent[0];
  return selected ? { ...selected, phase: live[0] ? "live" : next[0] ? "upcoming" : "recent" } : null;
}
