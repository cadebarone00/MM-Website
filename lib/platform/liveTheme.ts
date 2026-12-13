import type { WatchView } from "./watchView.ts";

/**
 * Balata Live colors (owner 2026-12-12): every live page is Balata green, except the owner group's own trip
 * (The Maroon Masters), which keeps the maroon look. "The Maroon" is only ever that group's event (brand rule).
 */
export type LiveTheme = "green" | "maroon";

/** The Maroon's own events are the ones named "Maroon" (e.g. "The Maroon Masters 2027"). */
export function liveThemeFor(name: string | null | undefined): LiveTheme {
  return /\bmaroon\b/i.test(name ?? "") ? "maroon" : "green";
}

/** The event's name, whatever kind it is. */
export function watchViewName(view: WatchView): string {
  if (view.kind === "trip") return view.trip.savedTrip.trip.name;
  if (view.kind === "tournament") return view.tournament.name;
  return view.league.name;
}
