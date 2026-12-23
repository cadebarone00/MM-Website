import type { TripHomeView } from "@/lib/platform/tripHome";

/**
 * The Arrival (project_specs.md "The Arrival: Maroon Masters landing page", owner 2026-12-22): the page right after the
 * curtain on The Maroon Masters, before Trip Home. Kept simple, as the owner approved in the mockup. Pure: built from the
 * Trip Home view the trip page already has, so it never asks the server for anything new (the weather line aside).
 */

export type ArrivalPhase = "before" | "day" | "after";
export type ArrivalTeams = {
  left: { name: string; points: string }; right: { name: string; points: string };
  leader: "left" | "right" | null;
};
export type ArrivalView = {
  /** "The Maroon Masters" and its year ("2027"), split off the trip name when it ends in a year. */
  title: string; year: string | null;
  place: string | null; dates: string;
  phase: ArrivalPhase;
  /** Before the trip: whole days to the first round. */
  countdown: { days: number; label: string } | null;
  /** On a round day: "ROUND 2 OF 4", the course and my tee time ("8:10 AM"). */
  round: { label: string; course: string; teeTime: string | null } | null;
  /** The team score (round day) or the final (after). */
  teams: ArrivalTeams | null;
  /** After the last round: who won (a team, or the individual leader). */
  champion: string | null;
  /** Label / value rows under the boxes ("Your match", "With", "Against", "Your team", "Round 1"). */
  rows: [string, string][];
};

/** Once a day (owner default): show it unless it was already shown today. */
export function shouldShowArrival(lastShown: string | null, today: string): boolean {
  return lastShown !== today;
}

/** The phone's memory key for "last shown on". */
export const arrivalKey = (tripId: string) => `balata-arrival-${tripId}`;

/** "2½" for halves (the Golf tab's way of showing points). */
const points = (n: number) => (n % 1 ? `${Math.floor(n) || ""}½` : String(n));

/** "08:10" → "8:10 AM"; anything else → null. */
export function teeTimeText(hhmm: string | null): string | null {
  const m = hhmm ? /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim()) : null;
  if (!m) return null;
  const h = Number(m[1]);
  if (h > 23) return null;
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

/** Whole days from `from` to `to` ("YYYY-MM-DD"), counted on the calendar (no time-zone drift). */
export function daysBetween(from: string, to: string): number {
  const day = (s: string) => { const [y, mo, d] = s.split("-").map(Number); return Date.UTC(y, mo - 1, d) / 86_400_000; };
  return Math.round(day(to) - day(from));
}

/** "The Maroon Masters 2027" → ["The Maroon Masters", "2027"]. */
export function splitYear(name: string): [string, string | null] {
  const m = /^(.*\S)\s+((?:19|20)\d{2})$/.exec(name.trim());
  return m ? [m[1], m[2]] : [name.trim(), null];
}

const joinNames = (names: string[]) => names.length <= 1 ? names[0] ?? "" : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

export function arrivalView(view: TripHomeView, today: string): ArrivalView {
  const [title, nameYear] = splitYear(view.tripName);
  const draft = view.draft as unknown as Record<string, unknown>;
  const start = typeof draft.startDate === "string" ? draft.startDate : "";
  const end = typeof draft.endDate === "string" ? draft.endDate : "";
  const rounds = [...view.rounds].filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.date)).sort((a, b) => a.date.localeCompare(b.date) || a.number - b.number);
  const first = rounds[0]?.date || start;
  const last = rounds[rounds.length - 1]?.date || end;

  const phase: ArrivalPhase = first && today < first ? "before" : last && today > last ? "after" : "day";
  const year = nameYear ?? (start ? start.slice(0, 4) : null);
  const myTeam = view.viewerName ? view.roster.teams?.find((t) => t.players.some((p) => p.name === view.viewerName))?.name ?? null : null;

  const score = view.score;
  const teams: ArrivalTeams | null = score && score.kind !== "individual"
    ? { left: { name: score.left.name, points: points(score.left.points) }, right: { name: score.right.name, points: points(score.right.points) },
        leader: score.left.points > score.right.points ? "left" : score.right.points > score.left.points ? "right" : null }
    : null;

  const base = { title, year, place: view.destination, dates: view.dateRange, phase, countdown: null, round: null, teams: null, champion: null, rows: [] as [string, string][] };

  if (phase === "before") {
    const days = Math.max(1, daysBetween(today, first));
    const rows: [string, string][] = [];
    if (rounds[0]?.course) rows.push([`Round ${rounds[0].number}`, rounds[0].course]);
    if (myTeam) rows.push(["Your team", myTeam]);
    return { ...base, countdown: { days, label: days === 1 ? "day to the first tee" : "days to the first tee" }, rows };
  }

  if (phase === "after") {
    const champion = teams ? (teams.leader ? teams[teams.leader].name : null) : score?.kind === "individual" ? score.leader : null;
    return { ...base, dates: "Final", teams, champion, rows: myTeam ? [["Your team", myTeam]] : [] };
  }

  // A round day (or between rounds during the trip): my round today, else my next one.
  const golf = view.golf;
  const round = golf.round !== null
    ? { label: rounds.length ? `ROUND ${golf.round} OF ${rounds.length}` : `ROUND ${golf.round}`, course: golf.course, teeTime: teeTimeText(golf.teeTime) }
    : null;
  const rows: [string, string][] = [];
  const match = golf.sections.find((s) => s.kind === "match");
  if (match && match.kind === "match") {
    const format = typeof draft[`round${golf.round}Format`] === "string" ? String(draft[`round${golf.round}Format`]) : "";
    rows.push(["Your match", format ? `Match ${match.number}, ${format}` : `Match ${match.number}`]);
    const sides = [match.view.left, match.view.right];
    const mine = sides.find((s) => view.viewerName && s.names.includes(view.viewerName));
    const theirs = mine === sides[0] ? sides[1] : mine === sides[1] ? sides[0] : null;
    const partners = mine ? mine.names.filter((n) => n !== view.viewerName) : [];
    if (partners.length) rows.push(["With", joinNames(partners)]);
    if (theirs?.names.length) rows.push(["Against", joinNames(theirs.names)]);
  } else if (myTeam) rows.push(["Your team", myTeam]);
  return { ...base, round, teams, rows };
}
