import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { useEffect, useRef, useState } from "react";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Animated, Easing, Keyboard, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { SearchBar, SearchNote, SearchProblem, SearchRow } from "~/components/Search.tsx";
import { apiJson } from "~/lib/api.ts";
import { COURSE_DEBOUNCE_MS, courseLine, coursePlace, courseSearchError, isRecentCourse, RECENT_COURSES_KEY, type CourseResult } from "~/lib/courses.ts";
import { customRef } from "@/lib/platform/golfGps/courseRefs";
import { setPickedCourse } from "~/lib/roundStore.ts";
import { useRecents } from "~/lib/useRecents.ts";
import { colors, fonts, gutter, minTap } from "~/lib/theme.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { useReduceMotion } from "~/lib/motion.ts";

type Result = { status: "loading" } | { status: "done"; courses: CourseResult[]; attribution: string } | { status: "error"; message: string };

/**
 * Course search in the standard search look (website CourseSearchScreen): Recent courses before typing, results after
 * 2+ letters, a moment after typing stops; a newer search cancels the older one. `for=play` → picking starts a new
 * round with that course; `for=setup` → hands the course back to the round setup that opened it; `for=explore`
 * (On The Range → Courses) and `for=scout` (Tee Sheet → Scout) → the course preview; `for=import` (Import Round) hands it back like setup, no add by hand. Play / setup can also add a course by hand (its scorecard is built while playing).
 */
export default function CourseSearch() {
  useLightStatusBar();
  // Invite → Play round (a friend's profile) passes them along so they start in the group (Round Setup flow, 2026-12-06).
  const { for: purpose, inviteId, inviteName, inviteHcp, fromPlay, originY } = useLocalSearchParams<{ for?: string; inviteId?: string; inviteName?: string; inviteHcp?: string; fromPlay?: string; originY?: string }>();
  const { top } = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const progress = useRef(new Animated.Value(fromPlay === "1" ? 0 : 1)).current;
  const [ready, setReady] = useState(fromPlay !== "1");
  const origin = Number(originY);
  const distance = Number.isFinite(origin) ? Math.max(0, origin - top) : 0;
  useEffect(() => {
    if (fromPlay !== "1") return;
    const animation = Animated.timing(progress, { toValue: 1, duration: reduceMotion ? 0 : 280, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    animation.start(({ finished }) => { if (finished) setReady(true); });
    return () => animation.stop();
  }, [fromPlay, progress, reduceMotion]);
  function cancelPlaySearch() {
    Keyboard.dismiss();
    setReady(false);
    Animated.timing(progress, { toValue: 0, duration: reduceMotion ? 0 : 240, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start(({ finished }) => { if (finished) router.back(); });
  }
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<Result>({ status: "loading" });
  const { recents, remember, forget } = useRecents(RECENT_COURSES_KEY, isRecentCourse);
  const words = query.trim();
  const typing = words.length >= 2;

  useEffect(() => {
    if (!typing) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setResult({ status: "loading" });
      const reply = await apiJson<{ courses?: CourseResult[]; attribution?: string }>(`/api/courses/search?q=${encodeURIComponent(words)}`, { signal: controller.signal });
      if (!reply.ok && reply.code === "aborted") return;
      if (!reply.ok) { setResult({ status: "error", message: reply.code ? courseSearchError(reply.code) : "Couldn't reach course search. Check your connection." }); return; }
      if (!Array.isArray(reply.body.courses)) { setResult({ status: "error", message: courseSearchError(null) }); return; }
      setResult({ status: "done", courses: reply.body.courses, attribution: reply.body.attribution ?? "" });
    }, COURSE_DEBOUNCE_MS);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [words, typing]);

  const forRound = purpose === "play" || purpose === "setup";
  function chooseForRound(course: { ref: string; name: string; place: string; par?: number | null }) {
    if (purpose === "setup" || purpose === "import") { setPickedCourse(course); router.back(); return; }
    // Import Round starts here (page 1 of its setup): the pick opens Round details.
    if (purpose === "import-new") { router.replace({ pathname: "/rounds/import", params: { ref: course.ref, name: course.name, place: course.place } }); return; }
    router.replace({ pathname: "/rounds/new", params: { ref: course.ref, name: course.name, place: course.place, ...(inviteId && inviteName ? { inviteId, inviteName, inviteHcp: inviteHcp ?? "" } : {}) } });
  }
  function pick(course: CourseResult) {
    remember({ id: course.ref, ref: course.ref, name: course.name, city: course.city, state: course.state, par: course.par });
    if (forRound || purpose === "import" || purpose === "import-new") {
      chooseForRound({ ref: course.ref, name: course.name, place: coursePlace(course), par: course.par });
    } else {
      router.push({ pathname: "/courses/[ref]", params: { ref: course.ref, name: course.name, city: course.city ?? "", state: course.state ?? "", par: course.par === null ? "" : String(course.par), ...(purpose === "scout" ? { scout: "1" } : {}) } });
    }
  }

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      {fromPlay === "1" && <Stack.Screen options={{ animation: "none" }} />}
      <Animated.View style={[styles.top, fromPlay === "1" && { transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }] }]}>
        <SearchBar key={ready ? "ready" : "moving"} value={query} onChange={setQuery} onBack={fromPlay === "1" ? undefined : () => router.back()} onCancel={fromPlay === "1" ? cancelPlaySearch : undefined} placeholder="Course, Club, Or City" autoFocus={ready} maxLength={100} />
      </Animated.View>
      <Animated.View style={{ flex: 1, opacity: progress }} pointerEvents={ready ? "auto" : "none"}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {typing ? (
          result.status === "loading" ? <SearchNote>Searching…</SearchNote>
            : result.status === "error" ? <SearchProblem>{result.message}</SearchProblem>
            : !result.courses.length ? <SearchNote>{`No results for “${words}”. Try the club name or the city.`}</SearchNote>
            : (
              <>
                {result.courses.map((course) => <SearchRow key={course.ref} title={courseDisplayName(course.name)} subtitle={courseLine(course)} icon="flag" onPress={() => pick(course)} />)}
                {result.attribution ? <Text style={styles.credit}>{result.attribution}</Text> : null}
              </>
            )
        ) : null}
        {typing && forRound && result.status !== "loading" ? (
          <SearchRow title={`Add “${words}” by hand`} subtitle="Build Its Scorecard As You Play" icon="plus" onPress={() => chooseForRound({ ref: customRef(words), name: words, place: "" })} />
        ) : null}
        {typing ? null : recents.length > 0 ? (
          <>
            <View style={styles.headingRow}>
              <Text style={styles.heading}>Recent</Text>
              <Pressable accessibilityRole="button" onPress={() => forget(null)} style={styles.clear}><Text style={styles.clearText}>Clear all</Text></Pressable>
            </View>
            {recents.map((course) => (
              <SearchRow key={course.id} title={courseDisplayName(course.name)} subtitle={courseLine(course)} icon="flag" onPress={() => pick(course)}
                end={(
                  <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${courseDisplayName(course.name)} from recent`} onPress={() => forget(course.id)} style={styles.remove}>
                    <SymbolView name="xmark" size={14} tintColor={colors.searchMuted} />
                  </Pressable>
                )} />
            ))}
          </>
        ) : null}
      </ScrollView></Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  top: { paddingHorizontal: gutter },
  content: { paddingHorizontal: gutter, paddingBottom: 140 },
  headingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 18, marginBottom: 6 },
  heading: { fontFamily: fonts.bold, fontSize: 16, color: colors.searchInk },
  clear: { minHeight: minTap, justifyContent: "center" },
  clearText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.avatarGold },
  remove: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  credit: { marginTop: 14, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.searchFaint },
});
