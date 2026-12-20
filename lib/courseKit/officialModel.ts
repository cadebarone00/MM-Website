/** Which 3D model is the official one for a course. A small list on the website names the courses that have the
 * top-tier "scenery" model; every other course uses the "kit" model. No window or Next imports, so the app can share it later. */
export type OfficialModel = { kind: "scenery"; folder: string } | { kind: "kit" };

export const COURSE_3D_LIST = "/course-3d/courses.json";

/** Same folder rule as the phone app's course3dFolder: lowercase letters, digits and dashes only. */
const SAFE_FOLDER = /^[a-z0-9-]+$/;

/**
 * Answers from an already-loaded list. `null` means the list cannot be trusted (not an object, or this course's
 * folder is not a safe name), which callers treat as "could not be loaded". A course absent from a valid list is "kit".
 */
export function officialModel(list: unknown, courseId: string): OfficialModel | null {
  if (!list || typeof list !== "object" || Array.isArray(list)) return null;
  const id = courseId.replace(/^maroon:/, "");
  if (!Object.hasOwn(list, id)) return { kind: "kit" };
  const folder = (list as Record<string, unknown>)[id];
  return typeof folder === "string" && SAFE_FOLDER.test(folder) ? { kind: "scenery", folder } : null;
}

/** Fetches the list fresh (an edit must show right away) and answers; any failure gives null. */
export async function loadOfficialModel(courseId: string, fetcher: typeof fetch = fetch): Promise<OfficialModel | null> {
  try {
    const res = await fetcher(COURSE_3D_LIST, { cache: "no-store" });
    if (!res.ok) return null;
    return officialModel(await res.json(), courseId);
  } catch {
    return null;
  }
}
