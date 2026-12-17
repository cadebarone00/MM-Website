/**
 * Golf destinations (spec "Destination snapshots on the Join page", owner 2026-12-17): ~50 top golf trip places, each a
 * center + a circle. A trip whose saved map spot is inside a circle gets that place's photo + Top 10 on its Join page
 * (Southern Pines → Pinehurst). Shared by the server and the app.
 */
export type LatLng = { lat: number; lng: number };
export type DestinationCircle = { slug: string; lat: number; lng: number; radiusMiles: number };

/** The Join page snapshot. courses = the Top 10 names in rank order. photoUrl null = show the no-photo box. */
export type DestinationSnapshot = { slug: string; name: string; short: string; photoUrl: string | null; credit: string; courses: string[] };
export type DestinationListRow = { rank: number; name: string; blurb: string; courseRef: string | null };
/** The Destination page: the snapshot + where the photo came from + the full ranked list. */
export type DestinationPage = DestinationSnapshot & { sourceUrl: string | null; list: DestinationListRow[] };

const EARTH_MILES = 3958.8;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Straight-line (great-circle) miles between two points. */
export function milesBetween(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_MILES * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** The circle the spot is in (edge counts). In several: the closest center; a tie goes to the smaller circle. */
export function pickDestination<T extends DestinationCircle>(circles: T[], at: LatLng | null): T | null {
  if (!at || !Number.isFinite(at.lat) || !Number.isFinite(at.lng)) return null;
  let best: { circle: T; miles: number } | null = null;
  for (const circle of circles) {
    const miles = milesBetween(circle, at);
    if (miles > circle.radiusMiles + 1e-9) continue;
    if (!best || miles < best.miles - 1e-9 || (Math.abs(miles - best.miles) <= 1e-9 && circle.radiusMiles < best.circle.radiusMiles)) best = { circle, miles };
  }
  return best?.circle ?? null;
}

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);

/** The server's snapshot, or null (old server, no match, or anything malformed). */
export function destinationFromJson(value: unknown): DestinationSnapshot | null {
  if (!value || typeof value !== "object") return null;
  const r = value as Record<string, unknown>;
  const slug = text(r.slug), name = text(r.name), short = text(r.short), credit = text(r.credit);
  if (!slug || !name || !short || !credit) return null;
  const courses = Array.isArray(r.courses) ? r.courses.map(text).filter((c): c is string => !!c) : [];
  return { slug, name, short, photoUrl: text(r.photoUrl), credit, courses };
}

/** The Destination page, list sorted by rank; rows without a name or a 1–10 rank are dropped. */
export function destinationPageFromJson(value: unknown): DestinationPage | null {
  const base = destinationFromJson(value);
  if (!base) return null;
  const r = value as Record<string, unknown>;
  const list = (Array.isArray(r.list) ? r.list : []).flatMap((row): DestinationListRow[] => {
    if (!row || typeof row !== "object") return [];
    const x = row as Record<string, unknown>;
    const name = text(x.name);
    const rank = typeof x.rank === "number" && Number.isInteger(x.rank) && x.rank >= 1 && x.rank <= 10 ? x.rank : null;
    return name && rank ? [{ rank, name, blurb: text(x.blurb) ?? "", courseRef: text(x.courseRef) }] : [];
  }).sort((a, b) => a.rank - b.rank);
  return { ...base, sourceUrl: text(r.sourceUrl), list };
}
