/**
 * Course search results carry a `ref` that opens the course later (owner request 2026-11-21: our library first, then
 * GolfCourseAPI, then add it by hand). Pure, so the search route, the course loaders and the phones agree:
 *   - "<GolfCourseAPI id>"        an GolfCourseAPI course (or a library course imported from it — same ref, so old links work);
 *   - "maroon:<library id>"  a course entered into The Maroon's library by us (provider "maroon");
 *   - "custom:<name>"        a course added by hand in Play (no scorecard on file; built while playing).
 */
export interface CourseHit { ref: string; name: string; city: string | null; state: string | null; par: number | null; latitude?: number | null; longitude?: number | null }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const libraryRef = (courseId: string) => `maroon:${courseId}`;
/** The library course id in a "maroon:" ref, or null for any other ref. */
export const libraryIdFromRef = (ref: string): string | null => {
  const id = ref.startsWith("maroon:") ? ref.slice("maroon:".length) : "";
  return UUID.test(id) ? id : null;
};
/** A hand-added course's ref: the same name always gets the same ref, so pars built there are remembered. */
export const customRef = (name: string) => `custom:${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "course"}`;
export const isCustomRef = (ref: string) => ref.startsWith("custom:");

/** Words every course name has, which say nothing about which course it is (owner 2026-12-02). */
const GENERIC = new Set(["the", "golf", "club", "course", "courses", "country", "cc", "gc", "at", "of", "and", "links", "resort", "&"]);
const words = (text: string) => text.toLowerCase().replace(/[^a-z0-9& ]+/g, " ").split(/\s+/).filter(Boolean);

/**
 * The words a course library search needs to find (owner 2026-12-02): what was typed without "golf", "club", "the"…,
 * so "the bridges golf club" finds "The Bridges at Preston Crossing". All generic = the words as typed.
 */
export function librarySearchWords(text: string): string[] {
  const all = words(text.replace(/[%_,()\\]/g, " ")).slice(0, 8);
  const telling = all.filter((w) => !GENERIC.has(w));
  return (telling.length ? telling : all).slice(0, 5);
}

/**
 * The same course under another name (owner 2026-12-02): same state (and city, when both have one), and one name's
 * telling words are all in the other's ("The Bridges Golf Club" / "The Bridges at Preston Crossing").
 */
export function sameCourse(a: CourseHit, b: CourseHit): boolean {
  const same = (x: string | null, y: string | null) => !x || !y || x.trim().toLowerCase() === y.trim().toLowerCase();
  if (!a.state || !b.state || !same(a.state, b.state) || !same(a.city, b.city)) return false;
  const wa = words(a.name).filter((w) => !GENERIC.has(w)), wb = words(b.name).filter((w) => !GENERIC.has(w));
  if (!wa.length || !wb.length) return false;
  return wa.every((w) => wb.includes(w)) || wb.every((w) => wa.includes(w));
}

/**
 * Library hits first; a GolfCourseAPI hit the library already has isn't repeated: the same ref, or the same course
 * under another name (sameCourse), so our library's name is the one people see.
 */
export function mergeCourseHits(library: CourseHit[], golfCourseApi: CourseHit[], limit: number): CourseHit[] {
  const seen = new Set(library.map((hit) => hit.ref));
  return [...library, ...golfCourseApi.filter((hit) => !seen.has(hit.ref) && !library.some((mine) => sameCourse(mine, hit)))].slice(0, limit);
}
