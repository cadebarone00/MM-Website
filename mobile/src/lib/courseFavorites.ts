import { useCallback, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { isRecentCourse, RECENT_COURSES_KEY, type RecentCourse } from "./courses.ts";
import { FAVORITE_COURSES_KEY, readFavorites, toggleFavorite } from "./courseFavoritesList.ts";
import { addRecent, readRecentList, removeRecent } from "./recentList.ts";

/** Favorite courses (owner 2026-12-23): the like heart on a course page; list rules in courseFavoritesList.ts. */

/**
 * A saved course list that re-reads every time the screen comes back into view (so the Play screen shows a course
 * searched or liked a moment ago on another screen).
 */
function useStoredCourses(key: string, read: (text: string | null) => RecentCourse[]) {
  const [list, setList] = useState<RecentCourse[]>([]);
  useFocusEffect(useCallback(() => {
    let live = true;
    AsyncStorage.getItem(key).then((text) => { if (live) setList(read(text)); }).catch(() => {});
    return () => { live = false; };
  }, [key, read]));
  const save = useCallback((next: RecentCourse[]) => {
    setList(next);
    AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
  }, [key]);
  return { list, save };
}

const readRecents = (text: string | null) => readRecentList(text, isRecentCourse);

/** Recent courses (the same list course search keeps), with remember / forget one / clear all. */
export function useRecentCourses() {
  const { list, save } = useStoredCourses(RECENT_COURSES_KEY, readRecents);
  return {
    recents: list,
    remember: (course: RecentCourse) => save(addRecent(list, course)),
    forget: (id: string | null) => save(removeRecent(list, id)),
  };
}

/** Favorite courses, with the like heart toggle. */
export function useFavoriteCourses() {
  const { list, save } = useStoredCourses(FAVORITE_COURSES_KEY, readFavorites);
  return {
    favorites: list,
    isFavorite: (id: string) => list.some((entry) => entry.id === id),
    toggle: (course: RecentCourse) => save(toggleFavorite(list, course)),
  };
}
