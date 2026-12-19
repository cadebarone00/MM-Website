import type { GolfTripSummary } from "./golfTripCreate";

/**
 * Trip Archive series (project_specs.md "Trips screen: Trip Archive", owner 2026-12-19): past trips whose names match once
 * the year is taken out ("Myrtle Beach 2024", "Myrtle Beach '25", "2026 Myrtle Beach") sit together in one series.
 */
export interface TripSeries { key: string; name: string; trips: GolfTripSummary[]; firstYear: number; lastYear: number }

const YEAR = /(^|[^0-9])(?:19|20)\d{2}(?![0-9])|(^|\s)['’]\d{2}(?![0-9])/g;

/** The name with its year, case, punctuation and extra spaces taken out: the series match key. */
export function seriesKey(name: string): string {
  return name.toLowerCase().replace(YEAR, "$1$2").replace(/[^a-z0-9]+/g, " ").trim();
}

/** The name to show for a series: the newest trip's name with the year and leftover separators trimmed. */
export function seriesName(name: string): string {
  const out = name.replace(YEAR, "$1$2").replace(/\s{2,}/g, " ").replace(/^[\s\-–—·:,|]+|[\s\-–—·:,|]+$/g, "").trim();
  return out || name.trim();
}

/** Groups past trips (newest first in, newest first out). A name used once stays a single trip (trips.length === 1). */
export function groupTripSeries(trips: GolfTripSummary[]): TripSeries[] {
  const sorted = [...trips].sort((a, b) => b.startDate.localeCompare(a.startDate));
  const byKey = new Map<string, TripSeries>();
  const out: TripSeries[] = [];
  for (const trip of sorted) {
    const key = seriesKey(trip.name) || trip.id;
    const year = Number(trip.startDate.slice(0, 4));
    const found = byKey.get(key);
    if (found) { found.trips.push(trip); found.firstYear = Math.min(found.firstYear, year); continue; }
    const series = { key, name: seriesName(trip.name), trips: [trip], firstYear: year, lastYear: year };
    byKey.set(key, series);
    out.push(series);
  }
  return out;
}
