import { minutesUntil } from "./format.ts";

/**
 * The pure parts of the event notifications (owner-approved 2026-12-06, project_specs.md "More notifications"): who
 * plays whom, finishing places, saved teams, a finished card waiting, league tee times. eventPushes.ts sends them.
 */

/** A placed player in a confirmed Match Selection (match number, side 0/1). */
export type PlacedSpot = { match: number; team: 0 | 1; profileId: string };

/** "you vs Collin Ross" / "you & Sam Lee vs Collin Ross & Ty Fox" for one player, or null when they aren't placed. */
export function matchupFor(spots: PlacedSpot[], me: string, nameOf: (id: string) => string): string | null {
  const mine = spots.find((s) => s.profileId === me);
  if (!mine) return null;
  const inMatch = spots.filter((s) => s.match === mine.match);
  const partners = inMatch.filter((s) => s.team === mine.team && s.profileId !== me).map((s) => nameOf(s.profileId));
  const opponents = inMatch.filter((s) => s.team !== mine.team).map((s) => nameOf(s.profileId));
  if (!opponents.length) return null;
  return `${["you", ...partners].join(" & ")} vs ${opponents.join(" & ")}`;
}

/** What each player hears after the organizer confirms: one round → that round's matchup; several → the round list. */
export type MatchPush = { profileId: string; rounds: number[]; round: number | null; matchup: string | null };
export function planMatchPushes(rounds: { number: number; spots: PlacedSpot[] }[], nameOf: (id: string) => string): MatchPush[] {
  const players = [...new Set(rounds.flatMap((r) => r.spots.map((s) => s.profileId)))];
  return players.map((id) => {
    const mine = rounds.filter((r) => r.spots.some((s) => s.profileId === id)).sort((a, b) => a.number - b.number);
    const single = mine.length === 1 ? mine[0] : null;
    return { profileId: id, rounds: mine.map((r) => r.number), round: single?.number ?? null, matchup: single ? matchupFor(single.spots, id, nameOf) : null };
  }).filter((p) => p.rounds.length > 0);
}

/** "1–3" for 1,2,3; "1, 3 and 4" otherwise. */
export function roundList(rounds: number[]): string {
  const sorted = [...new Set(rounds)].sort((a, b) => a - b);
  if (sorted.length > 2 && sorted.every((n, i) => i === 0 || n === sorted[i - 1] + 1)) return `${sorted[0]}–${sorted[sorted.length - 1]}`;
  return sorted.length <= 1 ? String(sorted[0] ?? "") : `${sorted.slice(0, -1).join(", ")} and ${sorted[sorted.length - 1]}`;
}

/** "1st", "2nd", "3rd", "11th", "T2" (tied). */
export function placeLabel(position: number, tied: boolean): string {
  if (tied) return `T${position}`;
  const tens = position % 100, ones = position % 10;
  const suffix = tens >= 11 && tens <= 13 ? "th" : ones === 1 ? "st" : ones === 2 ? "nd" : ones === 3 ? "rd" : "th";
  return `${position}${suffix}`;
}

/** Final places from each player's score to par (lowest first; ties share a place). Players with no score are left out. */
export type StandingRow = { profileId: string; strokes: number; toPar: number };
export function finalPlaces(rows: StandingRow[]): (StandingRow & { place: string })[] {
  const sorted = [...rows].sort((a, b) => a.toPar - b.toPar);
  return sorted.map((row, i) => {
    const position = sorted.findIndex((r) => r.toPar === row.toPar) + 1;
    const tied = sorted.filter((r) => r.toPar === row.toPar).length > 1;
    return { ...row, place: placeLabel(position, tied) };
  });
}

/** The saved teams (setup `submittedTeams` = member positions) as names + players. `memberIds`: accepted members in trip order. */
export function savedTeams(values: Record<string, unknown>, memberIds: string[]): { name: string; players: string[] }[] {
  const teams = Array.isArray(values.submittedTeams) ? values.submittedTeams as unknown[] : [];
  const names = Array.isArray(values.teamNames) ? values.teamNames as unknown[] : [];
  return teams.map((team, t) => ({
    name: typeof names[t] === "string" && (names[t] as string).trim() ? (names[t] as string).trim() : `Team ${String.fromCharCode(65 + t)}`,
    players: Array.isArray(team) ? team.map((i) => memberIds[i as number]).filter((id): id is string => !!id) : [],
  }));
}

/** Team numbers whose captain changed to someone new (setup `draftCaptains`: team number → profile id). */
export function newCaptains(before: Record<string, unknown> | null | undefined, after: Record<string, unknown>): { team: number; profileId: string }[] {
  const was = (before?.draftCaptains ?? {}) as Record<string, unknown>, now = (after.draftCaptains ?? {}) as Record<string, unknown>;
  return Object.entries(now).filter(([team, id]) => typeof id === "string" && id && was[team] !== id && /^\d+$/.test(team))
    .map(([team, id]) => ({ team: Number(team), profileId: id as string }));
}

/** Card reminder (owner: 30 minutes): every hole has a score and the card isn't submitted. */
export const CARD_REMINDER_MINUTES = 30;
export function cardComplete(holes: { strokes: number | null }[]): boolean {
  return holes.length > 0 && holes.every((h) => h.strokes !== null);
}
/** The reminder is due once the finished card was first seen at least 30 minutes ago. */
export function cardReminderDue(firstSeenAt: string, now: Date): boolean {
  return now.getTime() - new Date(firstSeenAt).getTime() >= CARD_REMINDER_MINUTES * 60_000;
}

/** League tee times due now ("Tee time in 30 minutes": 20–35 minutes away, like trips). Times are local "HH:MM". */
export type LeagueTee = { leagueId: string; date: string; group: number; time: string; players: string[] };
export function dueLeagueTees(groups: LeagueTee[], nowLocal: string, window: [number, number] = [20, 35]): LeagueTee[] {
  return groups.filter((g) => {
    if (!g.time || !g.players.length) return false;
    const at = `${g.date}T${g.time}`;
    const minutes = minutesUntil(at, nowLocal);
    return at > nowLocal && minutes > window[0] && minutes <= window[1];
  });
}
