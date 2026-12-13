import type { ItineraryItem } from "@/lib/platform/golfTripItinerary";

/**
 * "Add to Calendar" (spec "Golf Trip Home, Apple look", Phase 3) and the coming-up reminders share this: itinerary times
 * are the TRIP's local time ("YYYY-MM-DDTHH:mm", no zone), so a Pinehurst 8:30 tee time must land at 8:30 Pinehurst time
 * even when the phone is in another zone. No trip zone = the phone's own zone.
 */
export function zonedInstant(local: string, zone: string | null | undefined): Date {
  const [date, time = "00:00"] = local.split("T");
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const asUtc = Date.UTC(y, m - 1, d, hh, mm);
  if (!zone) return new Date(y, m - 1, d, hh, mm);
  // How far the zone is from UTC at that moment (two passes handles the daylight-saving edge).
  const offset = (at: number) => {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" })
      .formatToParts(new Date(at)).reduce<Record<string, number>>((all, p) => (p.type === "literal" ? all : { ...all, [p.type]: Number(p.value) }), {});
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) - at;
  };
  try {
    const first = asUtc - offset(asUtc);
    return new Date(asUtc - offset(first));
  } catch {
    return new Date(y, m - 1, d, hh, mm); // unknown zone name
  }
}

const HOUR = 3_600_000;
/** How long a plan lasts when it has no end time. */
const LENGTH: Record<ItineraryItem["kind"], number> = { teeTime: 5 * HOUR, flight: 3 * HOUR, dining: 2 * HOUR, ride: HOUR, lodging: HOUR, other: HOUR };

export type CalendarEvent = { title: string; startDate: Date; endDate: Date; allDay: boolean; location?: string; notes?: string; timeZone?: string };

/** The event Apple's "New Event" screen opens with, for one itinerary plan. */
export function calendarEventFor(item: Pick<ItineraryItem, "kind" | "title" | "detail" | "startsAt" | "endsAt" | "timeTbd">, zone: string | null | undefined, opts: { place?: string | null; tripName?: string } = {}): CalendarEvent {
  const notes = [item.detail, opts.tripName && `${opts.tripName} on Balata`].filter(Boolean).join("\n") || undefined;
  const location = opts.place?.trim() || (item.kind === "teeTime" ? item.title : undefined);
  const timeZone = zone ?? undefined;
  // No tee time yet: an all-day event on that day.
  if (item.timeTbd) {
    const day = zonedInstant(`${item.startsAt.slice(0, 10)}T00:00`, zone);
    return { title: item.title, startDate: day, endDate: day, allDay: true, location, notes, timeZone };
  }
  const startDate = zonedInstant(item.startsAt, zone);
  const end = item.endsAt ? zonedInstant(item.endsAt, zone) : null;
  const endDate = end && end > startDate ? end : new Date(startDate.getTime() + LENGTH[item.kind]);
  return { title: item.title, startDate, endDate, allDay: false, location, notes, timeZone };
}
