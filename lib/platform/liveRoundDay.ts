import type { LiveRoundInput } from "./liveRounds.ts";

/**
 * Live → Final for the rest of the day (docs/superpowers/specs/2026-12-07-live-final-day-status-design.md). Pure: the
 * server works out a player's "day" from their round candidates, the app decides if a Final is still today on the phone.
 *
 *   live    = a round is being played                                  → red LIVE
 *   between = a round finished today and another one today hasn't started → red LIVE + "Round 3 Final, Round 4 Upcoming"
 *   final   = every round today is finished                             → gold FINAL (until midnight)
 */
export type DayState = "live" | "between" | "final";
export type DayRoundStatus = "final" | "live" | "upcoming";
export interface LiveRoundDay {
  state: DayState;
  /** The round's scheduled date (Trip / Tourney / League), or null for Play rounds. */
  date: string | null;
  /** That day's rounds; empty when there's only one round that day (or it's a Play round). */
  rounds: { number: number; status: DayRoundStatus }[];
}
/** The Trip / Tourney / League rounds scheduled on the same date as a round (this round included). */
export interface DaySchedule { date: string | null; numbers: number[] }

/** How long the server keeps a finished round around; the phone then trims it to its own midnight. */
export const DAY_FINAL_HOURS = 24;

const eventOf = (sourceId: string) => sourceId.split(":")[0];
const numberOf = (sourceId: string) => Number(sourceId.split(":")[1]);

/** The player's day around their current round. `others` = every round candidate the server found for them. */
export function roundDay(current: Pick<LiveRoundInput, "kind" | "sourceId" | "finishedAt"> & { schedule?: DaySchedule | null },
  others: Pick<LiveRoundInput, "kind" | "sourceId" | "finishedAt">[]): LiveRoundDay {
  const schedule = current.schedule ?? null;
  const finished = !!current.finishedAt;
  const thisNumber = numberOf(current.sourceId);
  if (!schedule || current.kind === "play" || !Number.isFinite(thisNumber)) {
    return { state: finished ? "final" : "live", date: schedule?.date ?? null, rounds: [] };
  }
  const event = eventOf(current.sourceId);
  const statusOf = (n: number): DayRoundStatus => {
    const input = n === thisNumber ? current : others.find((o) => o.kind === current.kind && eventOf(o.sourceId) === event && numberOf(o.sourceId) === n);
    return !input ? "upcoming" : input.finishedAt ? "final" : "live";
  };
  const rounds = [...new Set([...schedule.numbers, thisNumber])].sort((a, b) => a - b).map((number) => ({ number, status: statusOf(number) }));
  const state: DayState = !finished || rounds.some((r) => r.status === "live") ? "live" : rounds.some((r) => r.status === "upcoming") ? "between" : "final";
  return { state, date: schedule.date, rounds: rounds.length > 1 ? rounds : [] };
}

/** "Round 3 Final, Round 4 Upcoming" (comma between, owner 2026-12-07). Only between rounds or when final — while a
 *  round is being played the normal Thru · pace line shows instead. null = nothing to show. */
export function dayLine(day: LiveRoundDay | null | undefined): string | null {
  if (!day || day.state === "live" || !day.rounds.length) return null;
  return day.rounds.map((r) => `Round ${r.number} ${r.status === "final" ? "Final" : r.status === "live" ? "Live" : "Upcoming"}`).join(", ");
}

const pad = (n: number) => String(n).padStart(2, "0");
/** A date on this device's calendar (YYYY-MM-DD). */
export const localDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Show this round at all on this phone? Playing = always; between / final = only on the round's day, until midnight here. */
export function stillToday(round: { status: "live" | "final"; finishedAt: string | null; day?: LiveRoundDay | null }, now = new Date()): boolean {
  if (round.status === "live") return true;
  const today = localDate(now);
  if (round.day?.date) return round.day.date === today;
  return !!round.finishedAt && localDate(new Date(round.finishedAt)) === today;
}

/** What the photo ring / Friends tag shows: red LIVE (playing or between rounds), gold FINAL, or nothing. */
export function dayBadge(round: { status: "live" | "final"; finishedAt: string | null; day?: LiveRoundDay | null } | null | undefined, now = new Date()): "live" | "final" | null {
  if (!round || !stillToday(round, now)) return null;
  const state = round.day?.state ?? (round.status === "live" ? "live" : "final");
  return state === "final" ? "final" : "live";
}
