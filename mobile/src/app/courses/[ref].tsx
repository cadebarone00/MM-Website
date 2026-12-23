import { courseDisplayName, courseNameLines } from "@/lib/platform/courseDisplayName";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { useEffect, useState } from "react";
import { useDarkStatusBar } from "~/lib/statusBar.ts";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Text } from "~/components/Text.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { PageHeader } from "~/components/PageHeader.tsx";
import { Button } from "~/components/Button.tsx";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { TeeDropdown } from "~/components/setup/RoundSetupTop.tsx";
import { CourseScorecard } from "~/components/trips/TripPlayerCard.tsx";
import type { ScoringCourse } from "@/lib/platform/personalRound";
import { apiJson, assetUrl } from "~/lib/api.ts";
import { COURSE_3D_LIST, course3dFolder } from "~/lib/course3d.ts";
import { coursePlace } from "~/lib/courses.ts";
import { useFavoriteCourses } from "~/lib/courseFavorites.ts";
import { colors, fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";

/** The parts of /api/courses/<ref> this screen shows (server type CoursePreview in lib/platform/golfGps/coursePreview). */
type Hole = { number: number; par: number; strokeIndex?: number; yards: Record<string, number> };
type CoursePreview = {
  name: string; city?: string; state?: string; holeCount?: number;
  teeSets: { name: string; totalYards?: number }[];
  scorecard?: Hole[];
  library: { gpsAvailable: boolean; mapAvailable: boolean; canPrepareGps: boolean };
  attribution: string;
};
type Load = { status: "loading" } | { status: "ready"; course: CoursePreview } | { status: "error"; message: string };

/**
 * On The Range → Courses → a course (website ExploreCourseProfile): name, place, par, holes, tees and what's available,
 * then View Course for the tee yardages and the scorecard. The GPS map needs a native map and comes to the app later.
 */
export default function CoursePreviewScreen() {
  useLightStatusBar(); // dark page (owner 2026-12-17): light status bar text
  useDarkStatusBar(); // cream page
  const params = useLocalSearchParams<{ ref: string; name?: string; city?: string; state?: string; par?: string; scout?: string }>();
  const [load, setLoad] = useState<Load>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    apiJson<{ course?: CoursePreview }>(`/api/courses/${encodeURIComponent(params.ref)}`, { signal: controller.signal }).then((reply) => {
      if (!reply.ok && reply.code === "aborted") return;
      if (reply.ok && reply.body.course) setLoad({ status: "ready", course: reply.body.course });
      else setLoad({ status: "error", message: !reply.ok && reply.code === "busy" ? "Course data is busy right now. Try again in a few minutes." : !reply.ok && !reply.code ? "Couldn't reach course details. Check your connection." : "Course details aren't available right now." });
    });
    return () => controller.abort();
  }, [params.ref]);

  // Scout In 3D (owner 2026-12-19): undefined = still checking, null = no 3D holes yet.
  const [folder, setFolder] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let mounted = true;
    void fetch(assetUrl(COURSE_3D_LIST)).then((reply) => reply.json()).then((list) => { if (mounted) setFolder(course3dFolder(list, params.ref)); }).catch(() => {});
    return () => { mounted = false; };
  }, [params.ref]);

  // The tees with yardage, rating and slope (owner 2026-12-23): the same course data Play Setup's tee picker uses.
  // Null while loading or when it can't be had; then the preview's own scorecard fills in (no rating / slope).
  const [scoring, setScoring] = useState<ScoringCourse | null>(null);
  const [teeIndex, setTeeIndex] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void apiJson<{ course?: ScoringCourse }>(`/api/rounds/course/${encodeURIComponent(params.ref)}`, { signal: controller.signal }).then((reply) => {
      if (reply.ok && reply.body.course && !reply.body.course.custom && reply.body.course.tees.length) setScoring(reply.body.course);
    });
    return () => controller.abort();
  }, [params.ref]);

  const { isFavorite, toggle } = useFavoriteCourses();
  const info = load.status === "ready" ? load.course : null;
  const card = scoring ?? (info ? previewCourse(params.ref, info) : null);
  const place = coursePlace(info ?? { city: params.city, state: params.state });
  const parTotal = card?.par.length ? card.par.reduce((a, b) => a + b, 0) : null;
  const par = params.par ? Number(params.par) : parTotal;
  const holeCount = info?.holeCount ?? (card?.par.length || null);
  const shownTee = card && card.tees.length ? Math.min(teeIndex, card.tees.length - 1) : null;
  const status: { icon: SymbolViewProps["name"]; text: string; good: boolean } | null = !info ? null
    : info.library.gpsAvailable ? { icon: "location.fill", text: "GPS available (opens in a later app update)", good: true }
    : info.library.mapAvailable ? { icon: "map", text: "Course map available", good: true }
    : { icon: "location.slash", text: "GPS isn't available for this course yet", good: false };
  // "18 Holes | Par 72 | 71.4/131": rating / slope for the tee picked, when the course has them.
  const pickedTee = card && shownTee !== null ? card.tees[shownTee] : undefined;
  const facts = [
    holeCount ? `${holeCount} Holes` : null,
    par !== null && Number.isFinite(par) ? `Par ${par}` : null,
    pickedTee?.rating != null && pickedTee?.slope != null ? `${pickedTee.rating}/${pickedTee.slope}` : null,
  ].filter((fact): fact is string => fact !== null);

  const courseName = info?.name ?? params.name ?? "";
  const liked = isFavorite(params.ref);
  // Create Round (owner 2026-12-23): starts Play Setup with this course already picked.
  const createRound = () => router.push({ pathname: "/rounds/new", params: { ref: params.ref, name: courseName, place } });
  const like = () => {
    Haptics.selectionAsync().catch(() => {});
    toggle({ id: params.ref, ref: params.ref, name: courseName, city: info?.city ?? params.city ?? null, state: info?.state ?? params.state ?? null, par: par !== null && Number.isFinite(par) ? par : null });
  };

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.gutter}>
        {/* Back button only, no "Course" title (owner 2026-12-23). */}
        <PageHeader title="" back tone="dark" />
      </View>
      {/* A fixed page, no scrolling (owner 2026-12-23). */}
      <View style={styles.content}>
        {/* Under the back button: a full-width gold glass Create Round (owner 2026-12-23), then the course box. */}
        <Button label="Create Round" icon="plus" variant="glassGold" disabled={!courseName} style={styles.createRound} onPress={createRound} />
        {/* One glass box (owner 2026-12-23), all centered: the course name over where it is, then holes | par | rating/slope,
            Scout In 3D, and under it whether GPS is available. */}
        <LiftedBox glass contentStyle={styles.boxContent}>
          {/* The like heart, the same one as on venues (owner 2026-12-23): top right of the box, saves to Favorites. */}
          {courseName ? <Pressable accessibilityRole="button" accessibilityLabel={liked ? "Remove from favorites" : "Add to favorites"} accessibilityState={{ selected: liked }} hitSlop={4} onPress={like} style={styles.heart}>
            <SymbolView name={liked ? "heart.fill" : "heart"} size={18} tintColor={colors.control} />
          </Pressable> : null}
          <View style={styles.nameBlock}>
            <CourseTitle key={courseName} name={courseName} />
            {place ? <View style={styles.placeRow}><SymbolView name="mappin" size={13} tintColor={colors.wizardMuted} /><Text style={styles.place}>{place}</Text></View> : null}
          </View>
          {facts.length > 0 && <View style={styles.facts}>
            {facts.map((fact, i) => <View key={fact} style={styles.factItem}>
              {i > 0 && <View style={styles.factLine} />}
              <Text style={styles.fact}>{fact}</Text>
            </View>)}
          </View>}
          {folder ? <Button label="Scout In 3D" icon="binoculars.fill" onPress={() => router.push({ pathname: "/courses/scout", params: { folder } })} />
            : folder === null && params.scout === "1" ? <Text style={[styles.hint, styles.centered]}>3D Coming Soon</Text> : null}
          {status && (
            <View style={styles.statusRow}>
              <SymbolView name={status.icon} size={15} tintColor={status.good ? colors.money.up : colors.inkMuted} />
              <Text style={[styles.hint, status.good && styles.good]}>{status.text}</Text>
            </View>
          )}
        </LiftedBox>
        {/* Under it, the tee picker from Play Setup: tap it and the tees pop up with yardage, rating and slope. */}
        {card && card.tees.length > 0 && <View style={styles.teePicker}><TeeDropdown course={card} teeIndex={shownTee} onTee={setTeeIndex} opens="down" line={false} arrow ivory /></View>}
        {/* Then one scorecard, for the tee picked. */}
        {card && shownTee !== null && <View style={styles.scorecard}><CourseScorecard par={card.par} teeName={card.tees[shownTee].name}
          yards={card.par.map((_, i) => card.tees[shownTee].holeYards?.[i] ?? null)} hcp={card.par.map((_, i) => card.strokeIndex?.[i] ?? null)} flush /></View>}
        {load.status === "loading" && <View style={styles.row}><ActivityIndicator color={colors.goldBright} /><Text style={styles.hint}>Loading course details…</Text></View>}
        {load.status === "error" && <Text style={styles.error} accessibilityRole="alert">{load.message}</Text>}
        {/* The library's "Entered by The Maroon from…" source note isn't shown (owner 2026-12-17). */}
      </View>
    </SafeAreaView>
  );
}

/**
 * The course name (owner 2026-12-23): a bit smaller so it fits on one line; still too long, the club on top and the
 * course under it ("Mission Hills CC" / "Pete Dye Challenge") instead of breaking mid-name.
 */
function CourseTitle({ name }: { name: string }) {
  const [split, setSplit] = useState(false);
  const one = courseDisplayName(name) || "Course";
  if (split) return <View accessibilityRole="header" accessibilityLabel={one} style={styles.nameLines}>{courseNameLines(name).map((line, i) => <Text key={i} style={styles.name}>{line}</Text>)}</View>;
  return <Text accessibilityRole="header" style={styles.name} onTextLayout={(event) => { if (event.nativeEvent.lines.length > 1 && courseNameLines(name).length > 1) setSplit(true); }}>{one}</Text>;
}

/** The preview's scorecard as tees to pick from, when the round-setup course data can't be had (no rating / slope). */
function previewCourse(ref: string, info: CoursePreview): ScoringCourse {
  const holes = [...(info.scorecard ?? [])].sort((a, b) => a.number - b.number);
  return {
    ref, name: info.name, place: coursePlace(info), par: holes.map((hole) => hole.par), strokeIndex: holes.map((hole) => hole.strokeIndex ?? null),
    tees: info.teeSets.map((tee) => ({ name: tee.name, rating: null, slope: null, yards: tee.totalYards, holeYards: holes.map((hole) => hole.yards[tee.name] ?? null) })),
  };
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  gutter: { paddingHorizontal: gutter },
  // 16pt between Create Round and the course box (the page's 10pt gap + 6).
  createRound: { marginBottom: 6 },
  // Same as the venue heart (TripVenue): ivory circle, green heart.
  heart: { position: "absolute", top: 12, right: 12, zIndex: 1, width: 36, height: 36, borderRadius: 18, backgroundColor: withAlpha(colors.cream, 0.92), alignItems: "center", justifyContent: "center" },
  // The box sits 16pt below the back circle, the same as the circle's gap under the Dynamic Island (owner 2026-12-23).
  // Create Round sits 16pt below the back circle (the circle already has 6pt under it inside the header row, so 10 more).
  content: { flex: 1, paddingHorizontal: gutter, paddingTop: 10, paddingBottom: 24, gap: 10 },
  // A little smaller now that it sits in the box (owner 2026-12-23: was 24).
  name: { fontFamily: fonts.bold, fontSize: 21, lineHeight: 26, color: colors.cream, textAlign: "center" },
  nameLines: { alignItems: "center" },
  // Room on both sides so a long name never runs under the heart, and stays centered.
  nameBlock: { gap: 4, alignItems: "center", paddingHorizontal: 40 },
  centered: { textAlign: "center" },
  // GPS line under Scout In 3D, centered (owner 2026-12-23).
  statusRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  factItem: { flexDirection: "row", alignItems: "center" },
  // The small upright line between the facts (owner rule: no dot separators).
  factLine: { width: StyleSheet.hairlineWidth * 2, height: 14, marginHorizontal: 10, backgroundColor: colors.wizardMuted },
  placeRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  place: { fontFamily: fonts.regular, fontSize: 15, color: colors.wizardMuted },
  facts: { flexDirection: "row", alignItems: "center", justifyContent: "center" },
  // A little taller so the GPS line fits (owner 2026-12-23).
  boxContent: { paddingHorizontal: 16, paddingVertical: 18, gap: 12 },
  // The tee row's own side padding is the gutter; the page already has one, so cancel it here.
  // A little space between the box and the tee picker (owner 2026-12-23; then "a little closer").
  teePicker: { marginHorizontal: -gutter, marginTop: 12 },
  // Edge to edge with square corners, like the round sheet's scorecard (owner 2026-12-23).
  scorecard: { marginTop: 4, marginHorizontal: -gutter },
  fact: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  hint: { fontFamily: fonts.regular, fontSize: 15, color: colors.wizardMuted },
  good: { color: colors.money.up },
  error: { fontFamily: fonts.regular, fontSize: 15, color: colors.error },
  block: { gap: 6, marginTop: 6 },
  caps: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1.4, color: colors.wizardMuted },
  body: { fontFamily: fonts.regular, fontSize: 16, color: colors.cream },
  teeRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.wizardLine },
  card: { borderRadius: radius.control, borderWidth: 1, borderColor: colors.wizardLine, backgroundColor: colors.wizardFill },
  cardRow: { flexDirection: "row", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.wizardLine },
  cardHead: { width: 64, paddingVertical: 7, paddingHorizontal: 8, fontFamily: fonts.regular, fontSize: 13, color: colors.cream },
  cardStrong: { fontFamily: fonts.semibold },
  cell: { width: 34, paddingVertical: 7, textAlign: "center", fontFamily: fonts.regular, fontSize: 13, color: colors.cream },
  cellTotal: { width: 46, backgroundColor: "rgba(244,239,230,0.08)" },
});
