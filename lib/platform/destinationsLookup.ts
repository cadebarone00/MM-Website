import { pickDestination, type DestinationPage, type DestinationSnapshot, type LatLng } from "./destinations.ts";

/**
 * Destination lookups with the database passed in (spec "Destination snapshots on the Join page", owner 2026-12-17), so
 * tests can use a pretend one. The real database is in destinationsServer.ts. Anything going wrong (including the tables
 * not being created yet) means "no snapshot", never an error for the person joining.
 */
export type DestinationRow = { slug: string; name: string; short: string; lat: number; lng: number; radius_miles: number | string;
  photo_path: string | null; photo_credit: string | null; photo_source_url: string | null };
export type DestinationCourseRow = { rank: number; name: string; blurb: string | null; course_ref: string | null };
export type DestinationsDb = {
  tripSpot(tripId: string): Promise<LatLng | null>;
  /** Active destinations only. */
  circles(): Promise<DestinationRow[]>;
  bySlug(slug: string): Promise<DestinationRow | null>;
  courses(slug: string): Promise<DestinationCourseRow[]>;
  /** The place's live cover from the Locations library (supabase/locations.sql), or null. */
  cover(slug: string): Promise<{ path: string; credit: string; source_url: string | null } | null>;
};

export const DESTINATION_BUCKET = "destination-photos";

function photoUrl(base: string | null | undefined, path: string | null) {
  return path && base ? `${base}/storage/v1/object/public/${DESTINATION_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}` : null;
}

async function page(db: DestinationsDb, row: DestinationRow, base: string | null | undefined): Promise<DestinationPage | null> {
  // The library's cover first; the old one-photo columns only until the library is set up. No photo = no snapshot.
  const cover = await db.cover(row.slug).catch(() => null);
  const photo = cover ?? (row.photo_path && row.photo_credit ? { path: row.photo_path, credit: row.photo_credit, source_url: row.photo_source_url } : null);
  if (!photo) return null;
  const courses = [...await db.courses(row.slug)].sort((a, b) => a.rank - b.rank);
  if (!courses.length) return null;
  const snapshot: DestinationSnapshot = { slug: row.slug, name: row.name, short: row.short, photoUrl: photoUrl(base, photo.path),
    credit: photo.credit, courses: courses.map((c) => c.name) };
  return { ...snapshot, sourceUrl: photo.source_url, list: courses.map((c) => ({ rank: c.rank, name: c.name, blurb: c.blurb ?? "", courseRef: c.course_ref })) };
}

function quiet(label: string, error: unknown) {
  const code = (error as { code?: string } | null)?.code;
  if (code !== "42P01" && code !== "PGRST205") console.error(`${label} failed:`, error instanceof Error ? error.message : error);
}

/** The snapshot for a trip's Join page, or null. */
export async function tripDestinationWith(db: DestinationsDb, tripId: string, base: string | null | undefined): Promise<DestinationSnapshot | null> {
  try {
    const spot = await db.tripSpot(tripId);
    if (!spot) return null;
    const circles = (await db.circles()).map((row) => ({ ...row, radiusMiles: Number(row.radius_miles) }));
    const hit = pickDestination(circles, spot);
    if (!hit) return null;
    const full = await page(db, hit, base);
    if (!full) return null;
    const { sourceUrl: _source, list: _list, ...snapshot } = full;
    return snapshot;
  } catch (error) {
    quiet("tripDestination", error);
    return null;
  }
}

/** The Destination page, or null (unknown or hidden place). */
export async function destinationPageWith(db: DestinationsDb, slug: string, base: string | null | undefined): Promise<DestinationPage | null> {
  try {
    const row = await db.bySlug(slug);
    return row ? await page(db, row, base) : null;
  } catch (error) {
    quiet("destinationPage", error);
    return null;
  }
}
