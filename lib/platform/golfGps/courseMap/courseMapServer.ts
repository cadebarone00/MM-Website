import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { libraryIdFromRef } from "../courseRefs";
import { getCourseLibrary } from "../repository/courseLibrary";
import type { CourseAdminDeps } from "./adminApi";
import { createCourseMapStore, type CourseMapStore } from "./courseMapStore";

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

/** What the HQ Courses API needs besides the admin check. */
export function courseAdminData(): Omit<CourseAdminDeps, "authorize"> {
  const library = getCourseLibrary();
  return {
    store: getCourseMapStore(),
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
