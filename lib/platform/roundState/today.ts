import { DEFAULT_TRIP_TIME_ZONE, isTimeZone, localNow } from "../../notifications/reminders.ts";

/**
 * "What day is it?" for a trip: the date where the trip is ("YYYY-MM-DD"), from its saved time zone (Trip Settings →
 * General); Central when none is set or it isn't a real zone. Never the server's UTC date, never the phone's own date
 * (docs/superpowers/specs/2026-12-30-round-state-truth-design.md). A bad zone never throws; `now` must be a real date.
 */
export function tripDate(timeZone: string | null | undefined, now: Date): string {
  return localNow(isTimeZone(timeZone) ? timeZone : DEFAULT_TRIP_TIME_ZONE, now).slice(0, 10);
}
