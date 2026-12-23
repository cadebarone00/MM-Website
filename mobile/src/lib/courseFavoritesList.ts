import { isRecentCourse, type RecentCourse } from "./courses.ts";

/**
 * Favorite courses (owner 2026-12-23): the like heart on a course page. Saved on this phone only, like Recent; if storage
 * fails the list is just empty. Newest first, at most FAVORITES_MAX.
 */
export const FAVORITE_COURSES_KEY = "balata-course-favorites-v1";
export const FAVORITES_MAX = 50;

/** Add the course if it isn't a favorite yet, otherwise take it out. */
export function toggleFavorite(list: RecentCourse[], course: RecentCourse): RecentCourse[] {
  return list.some((entry) => entry.id === course.id)
    ? list.filter((entry) => entry.id !== course.id)
    : [course, ...list].slice(0, FAVORITES_MAX);
}

/** Read the saved favorites safely: bad or missing data = an empty list. */
export function readFavorites(text: string | null): RecentCourse[] {
  try {
    const list = JSON.parse(text ?? "[]") as unknown;
    return Array.isArray(list) ? list.filter(isRecentCourse).slice(0, FAVORITES_MAX) : [];
  } catch {
    return [];
  }
}

