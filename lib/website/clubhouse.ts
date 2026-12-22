import type { WebsiteGolf } from "./playerGolf";
import type { WebsiteLeagues } from "./dashboardAccount";
export type ClubhouseEvent = { id: string; kind: "Trip" | "Tournament" | "League"; name: string; place: string | null; date: string | null; end: string | null; state: "Live" | "Upcoming" | "Recent" | "In progress" | "Unscheduled"; href: string; players?: number };
/** Dates describe a trip window, not proof of live scoring. League status comes from the shared league classifier. */
export function clubhouseEvents(golf: WebsiteGolf, leagues: WebsiteLeagues["leagues"], today: string, query = ""): ClubhouseEvent[] {
  const state = (start: string | null, end: string | null): ClubhouseEvent["state"] => !start ? "Unscheduled" : start > today ? "Upcoming" : (end ?? start) < today ? "Recent" : "In progress";
  const trips: ClubhouseEvent[] = golf.trips.connected ? [...golf.trips.value.current, ...golf.trips.value.past].map(t => {
    const id = t.href.match(/^\/golf-trips\/([^/?#]+)/)?.[1] ?? "sample";
    return { id, kind: "Trip", name: t.name, place: t.destination, date: t.startDate, end: t.endDate, state: state(t.startDate, t.endDate), href: `/dashboard/trips/${encodeURIComponent(id)}${query}`, players: t.playerCount };
  }) : [];
  const tournaments: ClubhouseEvent[] = golf.tournaments.connected ? golf.tournaments.value.map(t => ({ id: `${t.href}-${t.year}`, kind: "Tournament", name: t.name, place: t.destination, date: t.startDate, end: t.endDate, state: state(t.startDate, t.endDate), href: `/dashboard/tournaments${query}` })) : [];
  const leagueEvents: ClubhouseEvent[] = leagues.connected ? leagues.value.map(l => ({ id: l.id, kind: "League", name: l.name, place: l.course, date: l.date || null, end: l.date || null, state: l.section === "Past" ? "Recent" : l.section, href: `/dashboard/leagues${query}`, players: l.playerCount })) : [];
  const rank = { Live: 0, "In progress": 1, Upcoming: 2, Recent: 3, Unscheduled: 4 };
  return [...trips, ...tournaments, ...leagueEvents].sort((a, b) => rank[a.state] - rank[b.state] || (a.state === "Recent" ? (b.end ?? b.date ?? "").localeCompare(a.end ?? a.date ?? "") : (a.date ?? "").localeCompare(b.date ?? "")) || a.name.localeCompare(b.name));
}
