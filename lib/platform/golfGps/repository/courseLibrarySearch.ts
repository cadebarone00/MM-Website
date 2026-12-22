import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { libraryIdFromRef, librarySearchWords, libraryRef, type CourseHit } from "../courseRefs";
import { getCourseLibrary } from "./courseLibrary";
import { discoverLocation } from "@/lib/website/discoverLocation";

type Row = { id: string; name: string; address: { city?: string; state?: string } | null; latitude?: number | null; longitude?: number | null;
  golf_course_external_ids: { provider: string; external_id: string }[] | null; golf_holes: { par: number }[] | null };

/**
 * Courses in The Maroon's library (supabase/golf_course_data.sql) whose name has what was typed, as search results.
 * A course imported from GolfCourseAPI keeps its GolfCourseAPI ref; one we entered gets a "maroon:" ref. Throws if the library
 * isn't set up (callers carry on without it).
 */
export async function searchCourseLibrary(text: string, limit: number): Promise<CourseHit[]> {
  // "Golf", "club", "the"… don't have to be in the name (owner 2026-12-02): our library's name can differ from the API's.
  const words = librarySearchWords(text);
  if (!words.length) return [];
  let query = createSupabaseServiceRoleClient().from("golf_courses").select("id, name, address, golf_course_external_ids(provider, external_id), golf_holes(par)");
  for (const word of words) query = query.ilike("name", `%${word}%`);
  const { data, error } = await query.order("name").limit(limit);
  if (error) throw new Error(`Course library search failed: ${error.message}`);
  return ((data ?? []) as Row[]).map((row) => {
    const golfCourseApi = row.golf_course_external_ids?.find((e) => e.provider === "golf_course_api")?.external_id;
    const pars = row.golf_holes ?? [];
    return { ref: golfCourseApi ?? libraryRef(row.id), name: row.name, city: row.address?.city ?? null, state: row.address?.state ?? null,
      par: pars.length === 18 ? pars.reduce((sum, hole) => sum + hole.par, 0) : null };
  });
}

/** Search the library's recorded city or state; this is not a radius or provider-wide search. */
export async function searchCourseLibraryLocation(text: string, limit: number): Promise<CourseHit[]> {
  const { city: location, state } = discoverLocation(text);
  if (location.length < 2) return [];
  const db = createSupabaseServiceRoleClient();
  const select = "id, name, address, latitude, longitude, golf_course_external_ids(provider, external_id), golf_holes(par)";
  let cityQuery = db.from("golf_courses").select(select).ilike("address->>city", `%${location}%`);
  if (state) cityQuery = cityQuery.ilike("address->>state", state);
  const [cities, states] = await Promise.all([
    cityQuery.order("name").limit(limit),
    state ? Promise.resolve({ data: [] as Row[], error: null }) : db.from("golf_courses").select(select).ilike("address->>state", location).order("name").limit(limit),
  ]);
  if (cities.error || states.error) throw new Error("Course location search failed");
  const seen = new Set<string>();
  return ([...(cities.data ?? []), ...(states.data ?? [])] as Row[]).filter(row => {
    if (seen.has(row.id)) return false;
    seen.add(row.id); return true;
  }).slice(0, limit).map(row => ({
    ref: row.golf_course_external_ids?.find(e => e.provider === "golf_course_api")?.external_id ?? libraryRef(row.id),
    name: row.name, city: row.address?.city ?? null, state: row.address?.state ?? null, latitude: row.latitude ?? null, longitude: row.longitude ?? null,
    par: row.golf_holes?.length === 18 ? row.golf_holes.reduce((sum, hole) => sum + hole.par, 0) : null,
  }));
}

/** The library course for a search ref ("maroon:<id>" or an GolfCourseAPI id), or null when the library doesn't have it. */
export async function findLibraryCourse(ref: string) {
  const library = getCourseLibrary();
  const id = libraryIdFromRef(ref);
  return id ? library.getCourseById(id) : library.findCourseByExternalId("golf_course_api", ref);
}
