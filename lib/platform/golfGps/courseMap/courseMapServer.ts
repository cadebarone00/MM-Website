import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { libraryIdFromRef } from "../courseRefs";
import type { GolfCoordinate, GolfCourse } from "../domain";
import { markerCourseLocation } from "../shots/markers";
import { getCourseLibrary } from "../repository/courseLibrary";
import type { CourseAdminDeps, MapPlace, SponsorArtFiles } from "./adminApi";
import { createCourseMapStore, type CourseMapStore } from "./courseMapStore";
import { buildCourseView } from "./courseView";
import { gpsScoringCourse, type GpsScoringCourse } from "./gpsScoringCourse";
import { findLibraryCourse } from "../repository/courseLibrarySearch";

/**
 * The real wiring for the Course Library's map data. Server-only: Supabase is called with the service-role key (never
 * sent to the browser), and only the functions in supabase/course_map_features.sql are called.
 */
export function getCourseMapStore(): CourseMapStore {
  return createCourseMapStore(async (fn, args) => {
    const { data, error } = await createSupabaseServiceRoleClient().rpc(fn, args);
    if (error) throw new Error(`${error.message}${error.details ? ` (${error.details})` : ""}`);
    return data;
  });
}

/**
 * Is GPS scoring on for this library course? Only when HQ's switch is on AND the course is still fully drawn (a later
 * edit can leave a switched-on course incomplete). A missing course, missing SQL or any failure answers false, never throws.
 */
export async function libraryCourseGpsScoringReady(courseId: string): Promise<boolean> {
  try {
    const course = (await getCourseLibrary().getCourseById(courseId))?.course;
    return course ? (await libraryCourseGpsInfo(course)).ready : false;
  } catch {
    return false;
  }
}

/**
 * For a library course already loaded: whether GPS scoring is on (same rule as above) and where the course is for the
 * markers' "too far" check (markerCourseLocation: HQ's pin, else the library's, else hole 1's green or tee middle).
 * Any failure answers not ready and no location, never throws.
 */
export async function libraryCourseGpsInfo(course: GolfCourse): Promise<{ ready: boolean; location: GolfCoordinate | null }> {
  try {
    const view = buildCourseView(course, await getCourseMapStore().load(course.id));
    return { ready: view.gpsScoringReady && view.gpsScoring.canTurnOn, location: markerCourseLocation(view) };
  } catch {
    return { ready: false, location: null };
  }
}

/**
 * The drawn hole shapes a player's phone downloads for a library course ref: "no_course" when the ref is not a library
 * course (or the library is not set up), null when GPS scoring is not ready on it. Other failures throw (the route answers 500).
 */
export async function libraryCourseGpsScoringCourse(ref: string): Promise<GpsScoringCourse | null | "no_course"> {
  let course: GolfCourse | null = null;
  try { course = (await findLibraryCourse(ref))?.course ?? null; } catch { /* library not set up */ }
  if (!course) return "no_course";
  return gpsScoringCourse(ref, buildCourseView(course, await getCourseMapStore().load(course.id)));
}

/**
 * Place lookup by name, through OpenStreetMap's Nominatim search (free; their policy asks for an identifying
 * User-Agent and at most one request a second, which an admin typing a course name stays far under).
 */
async function searchPlaces(text: string): Promise<MapPlace[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&q=${encodeURIComponent(text)}`;
  const response = await fetch(url, { headers: { "User-Agent": "BalataGolf/1.0 (balatagolfapp@gmail.com)", Accept: "application/json" }, signal: AbortSignal.timeout(10_000), cache: "no-store" });
  if (!response.ok) throw new Error(`Nominatim answered ${response.status}`);
  const rows = await response.json() as { display_name?: unknown; lat?: unknown; lon?: unknown }[];
  if (!Array.isArray(rows)) throw new Error("Nominatim sent something unexpected");
  return rows.flatMap((row) => {
    const lat = Number(row.lat), lng = Number(row.lon);
    return typeof row.display_name === "string" && Number.isFinite(lat) && Number.isFinite(lng) ? [{ label: row.display_name, lat, lng }] : [];
  });
}

/** The sponsor-art bucket (supabase/course_sponsors.sql): public to look at, written here with the service-role key only. */
const SPONSOR_BUCKET = "sponsor-art";
const sponsorArt: SponsorArtFiles = {
  async upload(path, bytes, contentType) {
    const { error } = await createSupabaseServiceRoleClient().storage.from(SPONSOR_BUCKET).upload(path, bytes, { contentType, cacheControl: "31536000", upsert: false });
    if (error) throw new Error(error.message);
  },
  async remove(path) {
    try { await createSupabaseServiceRoleClient().storage.from(SPONSOR_BUCKET).remove([path]); } catch { /* a file left behind is only wasted space */ }
  },
  url: (path) => `${process.env.SUPABASE_URL ?? ""}/storage/v1/object/public/${SPONSOR_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`,
};

/** What the HQ Courses API needs besides the admin check. */
export function courseAdminData(): Omit<CourseAdminDeps, "authorize"> {
  const library = getCourseLibrary();
  return {
    store: getCourseMapStore(),
    searchPlaces,
    sponsorArt,
    getCourse: async (id) => (await library.getCourseById(id))?.course ?? null,
    // A search result is either already in the library ("maroon:<id>") or a GolfCourseAPI id to import
    // (GolfCourseAPI scorecard → OpenStreetMap shapes → green targets). A provider failure saves nothing.
    importCourse: async (ref) => {
      const libraryId = libraryIdFromRef(ref);
      if (libraryId) return (await library.getCourseById(libraryId)) ? { id: libraryId } : null;
      const added = await library.getOrImportCourse(ref);
      return added ? { id: added.entry.course.id } : null;
    },
  };
}
