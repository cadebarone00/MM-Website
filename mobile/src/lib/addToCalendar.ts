import { requireOptionalNativeModule } from "expo";
import { useEffect, useState } from "react";
import { apiJson } from "~/lib/api.ts";
import type { CalendarEvent } from "~/lib/tripCalendar.ts";

/**
 * Add to Calendar (spec "Golf Trip Home, Apple look", Phase 3): opens Apple's own "New Event" screen already filled in.
 * The person taps Add there, so we never ask for full Calendar access. Builds made before expo-calendar was added don't
 * have it: `calendarBuilt` is false and the button stays hidden instead of crashing.
 */
export const calendarBuilt = requireOptionalNativeModule("ExpoCalendar") !== null;

export type CalendarResult = "saved" | "canceled" | "unavailable";

export async function addToCalendar(event: CalendarEvent): Promise<CalendarResult> {
  if (!calendarBuilt) return "unavailable";
  try {
    // Loaded only when the build has it (see calendarBuilt).
    const Calendar = require("expo-calendar/legacy") as typeof import("expo-calendar/legacy");
    const result = await Calendar.createEventInCalendarAsync({
      title: event.title, startDate: event.startDate, endDate: event.endDate, allDay: event.allDay,
      location: event.location, notes: event.notes, timeZone: event.timeZone,
    });
    return result.action === "saved" ? "saved" : "canceled";
  } catch {
    return "unavailable";
  }
}

/** The trip's time zone (Trip Settings → Time zone), or null = the phone's zone. Shared with the reminders. */
export function useTripTimeZone(tripId: string | null | undefined): string | null {
  const [zone, setZone] = useState<string | null>(null);
  useEffect(() => {
    if (!tripId) return;
    let live = true;
    void apiJson<{ timeZone?: string | null }>(`/api/golf-trips/${encodeURIComponent(tripId)}/time-zone`).then((r) => {
      if (live && r.ok) setZone(r.body.timeZone ?? null);
    }).catch(() => {});
    return () => { live = false; };
  }, [tripId]);
  return zone;
}
