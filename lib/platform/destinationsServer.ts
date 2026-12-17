import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import type { DestinationPage, DestinationSnapshot } from "./destinations.ts";
import { destinationPageWith, tripDestinationWith, type DestinationRow, type DestinationsDb } from "./destinationsLookup.ts";

/**
 * Golf destinations from the database (supabase/golf_destinations.sql; spec "Destination snapshots on the Join page",
 * owner 2026-12-17). The ~50 circles barely change, so they're kept in memory for 10 minutes per server.
 */
const COLUMNS = "slug, name, short, lat, lng, radius_miles, photo_path, photo_credit, photo_source_url";
const CIRCLES_FOR_MS = 10 * 60 * 1000;
let cached: { at: number; rows: DestinationRow[] } | null = null;

function database(): DestinationsDb {
  const db = createSupabaseServiceRoleClient();
  return {
    async tripSpot(tripId) {
      const { data, error } = await db.from("golf_trips").select("latitude, longitude").eq("id", tripId).maybeSingle();
      if (error) throw error;
      const row = data as { latitude: number | null; longitude: number | null } | null;
      return row && row.latitude !== null && row.longitude !== null ? { lat: row.latitude, lng: row.longitude } : null;
    },
    async circles() {
      if (cached && Date.now() - cached.at < CIRCLES_FOR_MS) return cached.rows;
      const { data, error } = await db.from("golf_destinations").select(COLUMNS).eq("active", true);
      if (error) throw error;
      cached = { at: Date.now(), rows: (data ?? []) as DestinationRow[] };
      return cached.rows;
    },
    async bySlug(slug) {
      const { data, error } = await db.from("golf_destinations").select(COLUMNS).eq("slug", slug).eq("active", true).maybeSingle();
      if (error) throw error;
      return (data as DestinationRow | null) ?? null;
    },
    async courses(slug) {
      const { data, error } = await db.from("golf_destination_courses").select("rank, name, blurb, course_ref").eq("destination", slug).order("rank");
      if (error) throw error;
      return (data ?? []) as Awaited<ReturnType<DestinationsDb["courses"]>>;
    },
    async cover(slug) {
      const now = new Date().toISOString();
      const { data, error } = await db.from("location_photos").select("path, credit, source_url").eq("destination", slug).eq("is_cover", true)
        .or(`status.eq.live,and(status.eq.scheduled,scheduled_at.lte."${now}")`).maybeSingle();
      if (error) return null; // library not set up yet (supabase/locations.sql): fall back to the old photo
      return (data as { path: string; credit: string; source_url: string | null } | null) ?? null;
    },
  };
}

/** The photo + Top 10 snapshot for a trip's Join page, or null (no map spot, not near a top place, or not set up). */
export function tripDestination(tripId: string): Promise<DestinationSnapshot | null> {
  return tripDestinationWith(database(), tripId, process.env.SUPABASE_URL);
}

export function destinationPage(slug: string): Promise<DestinationPage | null> {
  return destinationPageWith(database(), slug, process.env.SUPABASE_URL);
}
