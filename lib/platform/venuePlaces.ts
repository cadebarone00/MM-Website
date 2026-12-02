/**
 * Venue tab → place recommendations (project_specs.md "Venue tab → Places recommendations", owner 2026-11-02). Pure.
 * Places come from OpenStreetMap (stored in our own database, phase 2) plus what our users do with them (saves, itinerary
 * adds), which is what ranks them. There is no in-app map: Open in Maps hands the place to Apple Maps or Google Maps.
 */
export const PLACE_CATEGORIES = [
  { key: "food", label: "Food" },
  { key: "bars", label: "Bars & Breweries" },
  { key: "golf", label: "Golf" },
  { key: "coffee", label: "Coffee" },
  { key: "todo", label: "Things to do" },
] as const;
export type PlaceCategory = (typeof PLACE_CATEGORIES)[number]["key"];

export type Place = {
  id: string; name: string; category: PlaceCategory; latitude: number; longitude: number;
  address?: string; detail?: string;
  /** Our own layer: how many trips added it to an itinerary, whether my group saved it, and after-visit ratings (1-10). */
  tripAdds: number; savedByGroup?: boolean; ratingAverage?: number; ratingCount?: number;
  /** Profile ids of the group members who hearted it, earliest first (venue_place_savers.sql; missing = not installed yet). */
  savedBy?: string[];
};

/** Phase 4 (after-visit ratings): an average of 8+ from at least 5 Maroon users = "Ranked highly by Maroon users". */
export const RANKED_HIGHLY = { average: 8, count: 5 } as const;
export const RATING_MIN = 1, RATING_MAX = 10;
export function rankedHighly(place: Pick<Place, "ratingAverage" | "ratingCount">): boolean {
  return (place.ratingCount ?? 0) >= RANKED_HIGHLY.count && (place.ratingAverage ?? 0) >= RANKED_HIGHLY.average;
}
export const validRating = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= RATING_MIN && (value as number) <= RATING_MAX;
/** A place's average and count with new ratings folded in (one decimal). */
export function withRatings(place: Pick<Place, "ratingAverage" | "ratingCount">, ratings: number[]): { ratingAverage: number; ratingCount: number } {
  const valid = ratings.filter(validRating);
  const count = (place.ratingCount ?? 0) + valid.length;
  const total = (place.ratingAverage ?? 0) * (place.ratingCount ?? 0) + valid.reduce((sum, r) => sum + r, 0);
  return { ratingAverage: count ? Math.round((total / count) * 10) / 10 : 0, ratingCount: count };
}
/** How many days back the prompt still asks about a visit (so a missed day isn't lost). */
export const RATE_WITHIN_DAYS = 3;
/**
 * The prompt's places: plans at a place whose day was 1..`withinDays` days before `today` (YYYY-MM-DD; never today, the
 * visit may not have happened yet), newest first, each place once, minus ones already rated or skipped (`done`).
 */
export function placesToRate<T extends { placeId?: string; startsAt: string }>(plans: T[], today: string, done: string[], withinDays = 1): T[] {
  const dayBefore = (n: number) => { const d = new Date(`${today}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
  const earliest = dayBefore(withinDays), latest = dayBefore(1);
  const seen = new Set<string>();
  return [...plans].sort((a, b) => b.startsAt.localeCompare(a.startsAt)).filter((plan) => {
    const day = plan.startsAt.slice(0, 10);
    if (!plan.placeId || day < earliest || day > latest || done.includes(plan.placeId) || seen.has(plan.placeId)) return false;
    seen.add(plan.placeId);
    return true;
  });
}

/** Straight-line distance in miles (haversine). */
export function distanceMiles(from: { latitude: number; longitude: number }, to: { latitude: number; longitude: number }): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(to.latitude - from.latitude), dLon = rad(to.longitude - from.longitude);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(from.latitude)) * Math.cos(rad(to.latitude)) * Math.sin(dLon / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}
export const distanceLabel = (miles: number) => miles < 0.1 ? "Right here" : `${miles < 10 ? miles.toFixed(1) : Math.round(miles)} mi away`;

/** Apple devices open Apple Maps; everything else (Android, desktop) opens Google Maps. A plain link: no API, no cost. */
export function mapsLink(place: Pick<Place, "name" | "latitude" | "longitude" | "address">, apple: boolean): string {
  const query = [place.name, place.address].filter(Boolean).join(", ");
  return apple
    ? `https://maps.apple.com/?q=${encodeURIComponent(query)}&ll=${place.latitude},${place.longitude}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
export const isAppleDevice = (userAgent: string) => /iPhone|iPad|iPod|Macintosh/.test(userAgent);

/** Our ranking: group saves first, then "Ranked highly by Maroon users", then how many trips added it, then nearest. */
export function rankPlaces(places: Place[], from: { latitude: number; longitude: number }): Place[] {
  return [...places].sort((a, b) => Number(!!b.savedByGroup) - Number(!!a.savedByGroup) || Number(rankedHighly(b)) - Number(rankedHighly(a))
    || b.tripAdds - a.tripAdds || distanceMiles(from, a) - distanceMiles(from, b));
}

/** The badge under a card's name ("Your group saved this", then "Ranked highly by Maroon users", then "Added by N trips"). */
/** Longest name a Venue place card shows (one line; the card never grows). */
export const PLACE_SHORT_NAME_MAX = 24;
// Words that add nothing at a glance, longest first ("Bar & Grill" before "Grill").
const PLACE_FILLER = ["bar and grill", "bar & grill", "and grill", "& grill", "brewing company", "brewing co.", "brewing co", "restaurant and bar",
  "restaurant & bar", "restaurant", "& restaurant", "company", "co.", "llc", "inc.", "inc", "original", "famous", "authentic"];
const PLACE_FILLER_PATTERN = new RegExp(`(^|\\s)(${PLACE_FILLER.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?=\\s|$)`, "gi");

/**
 * A place's name cut to its main words for the Venue card, like courseShortName for golf courses: the part before
 * " - " / " | " / ":" / "," / " at " (a chain's branch name goes), no "(…)", filler ("Restaurant", "Bar & Grill",
 * "Original" …) and a leading "The" removed, ALL CAPS calmed; then whole words up to PLACE_SHORT_NAME_MAX letters.
 * Falls back to the full name when nothing is left. The full name stays everywhere there's room.
 */
export function placeShortName(fullName: string): string {
  const full = fullName.replace(/\s+/g, " ").trim();
  const main = full.split(/\s+[–—|-]\s+|\s*[:,]\s+|\s+at\s+/i)[0].replace(/\s*\([^)]*\)/g, "")
    .replace(/\b[A-Z]{4,}\b/g, (word) => word[0] + word.slice(1).toLowerCase())
    .replace(PLACE_FILLER_PATTERN, " ").replace(/\s+/g, " ").trim().replace(/^the\s+/i, "");
  const words = (main || full).split(" ");
  let short = "";
  for (const word of words) {
    const next = short ? `${short} ${word}` : word;
    if (next.length > PLACE_SHORT_NAME_MAX) break;
    short = next;
  }
  short = short.replace(/(\s+(&|\+|and|of|the|at|on|in|-))+$/i, "").trim();
  return short || words[0].slice(0, PLACE_SHORT_NAME_MAX);
}

export function placeBadge(place: Place): string | null {
  if (place.savedByGroup) return "Your group saved this";
  if (rankedHighly(place)) return "Ranked highly by Balata users";
  if (place.tripAdds > 0) return `Added by ${place.tripAdds} ${place.tripAdds === 1 ? "trip" : "trips"}`;
  return null;
}
