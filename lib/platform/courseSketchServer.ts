import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { buildSketch, courseRings, parseSketch, type CourseSketch } from "./courseSketch";
import { createOverpassClient, courseCandidatesQuery } from "./golfGps/providers/openStreetMap/client";
import { chooseCourse, evaluateCandidates } from "./golfGps/providers/openStreetMap/matching";
import { matchNames } from "./golfGps/providers/openStreetMap/provider";
import { boundingBox } from "./golfGps/providers/openStreetMap/geometry";
import { isCustomRef, libraryIdFromRef } from "./golfGps/courseRefs";
import { findLibraryCourse } from "./golfGps/repository/courseLibrarySearch";
import { getCourseLibrary } from "./golfGps/repository/courseLibrary";
import { GolfProviderError } from "./golfGps/providers/GolfCourseProvider";

/**
 * A course's sketch for Round Wrapped (owner 2026-12-17): saved shapes when we have them, else looked up in OpenStreetMap
 * once (find the course near its location by name, then its shapes) and saved (supabase/golf_course_sketches.sql).
 * "none" = OpenStreetMap has no usable drawing (asked again after 30 days); "unavailable" = couldn't check right now.
 */
export type SketchResult = { status: "ok"; sketch: CourseSketch } | { status: "none" } | { status: "unavailable" };

const RECHECK_NONE_MS = 30 * 24 * 3600_000;
const table = () => createSupabaseServiceRoleClient().from("golf_course_sketches");
const missingTable = (code?: string) => code === "42P01" || code === "PGRST205";
export const sketchKey = (ref: string | null, name: string) =>
  ref?.trim() ? ref.trim().slice(0, 240) : `name:${name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 200)}`;

async function save(key: string, status: "ok" | "none", sketch: CourseSketch | null, reason: string) {
  const { error } = await table().upsert({ course_key: key, status, sketch, reason, fetched_at: new Date().toISOString() });
  if (error && !missingTable(error.code)) console.error("course sketch save failed:", error.message);
}

const FEATURES = "hole|tee|green|fairway|bunker|water_hazard|lateral_water_hazard|penalty_area";
const featuresQuery = (b: { south: number; west: number; north: number; east: number }) => {
  const box = [b.south, b.west, b.north, b.east].map((n) => n.toFixed(6)).join(",");
  return `[out:json][timeout:60][maxsize:67108864][bbox:${box}];(way["golf"~"^(${FEATURES})$"];way["natural"="water"];way["natural"="coastline"];);out geom;`;
};

export async function courseSketchFor(ref: string | null, name: string): Promise<SketchResult> {
  const key = sketchKey(ref, name);
  const { data, error } = await table().select("status, sketch, fetched_at").eq("course_key", key).maybeSingle();
  if (error && !missingTable(error.code)) { console.error("course sketch read failed:", error.message); return { status: "unavailable" }; }
  if (error) return { status: "unavailable" }; // the SQL file hasn't been run yet
  const row = data as { status: string; sketch: unknown; fetched_at: string } | null;
  if (row?.status === "ok") { const sketch = parseSketch(row.sketch); if (sketch) return { status: "ok", sketch }; }
  if (row?.status === "none" && Date.now() - Date.parse(row.fetched_at) < RECHECK_NONE_MS) return { status: "none" };

  // Where the course is: from the course library (or imported into it from GolfCourseAPI the usual way).
  const cleanRef = ref?.trim() || null;
  if (!cleanRef || isCustomRef(cleanRef)) { await save(key, "none", null, "Typed course: no location"); return { status: "none" }; }
  try {
    const entry = await findLibraryCourse(cleanRef)
      ?? (libraryIdFromRef(cleanRef) ? null : (await getCourseLibrary().getOrImportCourse(cleanRef))?.entry ?? null);
    const course = entry?.course;
    if (!course?.location) { await save(key, "none", null, "No course location"); return { status: "none" }; }
    const client = createOverpassClient();
    const notes: string[] = [];
    const choice = chooseCourse(evaluateCandidates(course.location, matchNames(course), await client.run(courseCandidatesQuery(course.location)), notes));
    if (choice.status !== "matched" || !choice.chosen) { await save(key, "none", null, choice.reason); return { status: "none" }; }
    const rings = courseRings(choice.chosen.element);
    const elements = await client.run(featuresQuery(boundingBox(rings.flat().map(([lat, lng]) => ({ lat, lng })), 80)));
    const sketch = buildSketch(rings, elements);
    if (!sketch) { await save(key, "none", null, "Fewer than 9 holes drawn"); return { status: "none" }; }
    await save(key, "ok", sketch, choice.reason);
    return { status: "ok", sketch };
  } catch (e) {
    // Overpass busy / down, or the course lookup failed: try again next time, nothing saved.
    if (!(e instanceof GolfProviderError)) console.error("course sketch failed:", e instanceof Error ? e.message : e);
    return { status: "unavailable" };
  }
}

