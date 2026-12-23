import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { useEffect, useState } from "react";
import { useDarkStatusBar } from "~/lib/statusBar.ts";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { PageHeader } from "~/components/PageHeader.tsx";
import { Button } from "~/components/Button.tsx";
import { apiJson, assetUrl } from "~/lib/api.ts";
import { COURSE_3D_LIST, course3dFolder } from "~/lib/course3d.ts";
import { coursePlace } from "~/lib/courses.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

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

  const info = load.status === "ready" ? load.course : null;
  const place = coursePlace(info ?? { city: params.city, state: params.state });
  const par = params.par ? Number(params.par) : null;
  const status: { icon: SymbolViewProps["name"]; text: string; good: boolean } | null = !info ? null
    : info.library.gpsAvailable ? { icon: "location.fill", text: "GPS available (opens in a later app update)", good: true }
    : info.library.mapAvailable ? { icon: "map", text: "Course map available", good: true }
    : { icon: "location.slash", text: "GPS isn't available for this course yet", good: false };

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.gutter}>
        <PageHeader title="Course" back tone="dark" />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.name}>{courseDisplayName(info?.name ?? params.name) || "Course"}</Text>
        {place ? <View style={styles.placeRow}><SymbolView name="mappin" size={13} tintColor={colors.wizardMuted} /><Text style={styles.place}>{place}</Text></View> : null}
        <View style={styles.facts}>
          {par !== null && Number.isFinite(par) ? <Text style={styles.fact}>Par {par}</Text> : null}
          {info?.holeCount ? <Text style={styles.fact}>{info.holeCount} holes</Text> : null}
        </View>
        {folder ? <Button label="Scout In 3D" icon="binoculars.fill" onPress={() => router.push({ pathname: "/courses/scout", params: { folder } })} />
          : folder === null && params.scout === "1" ? <Text style={styles.hint}>3D Coming Soon</Text> : null}
        {load.status === "loading" && <View style={styles.row}><ActivityIndicator color={colors.goldBright} /><Text style={styles.hint}>Loading course details…</Text></View>}
        {load.status === "error" && <Text style={styles.error} accessibilityRole="alert">{load.message}</Text>}
        {status && (
          <View style={styles.row}>
            <SymbolView name={status.icon} size={15} tintColor={status.good ? colors.money.up : colors.inkMuted} />
            <Text style={[styles.hint, status.good && styles.good]}>{status.text}</Text>
          </View>
        )}
        {info && info.teeSets.length > 0 && (
          <View style={styles.block}>
            <Text style={styles.caps}>TEES</Text>
            {/* One page (owner 2026-12-17): no "View Course" step; tees with yards and the scorecard show straight away. */}
            {info.teeSets.map((tee) => (
                <View key={tee.name} style={styles.teeRow}>
                  <Text style={styles.body}>{tee.name}</Text>
                  {tee.totalYards ? <Text style={styles.body}>{tee.totalYards.toLocaleString("en-US")} yds</Text> : null}
                </View>
              ))}
          </View>
        )}
        {info?.scorecard && <Scorecard holes={info.scorecard} tees={info.teeSets.map((tee) => tee.name)} />}
        {/* The library's "Entered by The Maroon from…" source note isn't shown (owner 2026-12-17). */}
      </ScrollView>
    </SafeAreaView>
  );
}

/** The scorecard, nine holes per table like a paper card (website Scorecard): Hole, each tee's yards, Par, Hcp, totals. */
function Scorecard({ holes, tees }: { holes: Hole[]; tees: string[] }) {
  const shownTees = tees.filter((tee) => holes.some((hole) => hole.yards[tee]));
  const nines = Array.from({ length: Math.ceil(holes.length / 9) }, (_, i) => holes.slice(i * 9, i * 9 + 9));
  const sum = (list: Hole[], value: (hole: Hole) => number | undefined) => list.reduce((total, hole) => total + (value(hole) ?? 0), 0) || "";
  const label = (i: number) => nines.length === 2 ? (i === 0 ? "Out" : "In") : "Tot";
  const rows = (nine: Hole[], i: number) => [
    { head: "Hole", cells: nine.map((hole) => String(hole.number)), total: label(i), strong: true },
    ...shownTees.map((tee) => ({ head: tee, cells: nine.map((hole) => hole.yards[tee] ? String(hole.yards[tee]) : "–"), total: String(sum(nine, (hole) => hole.yards[tee])), strong: false })),
    { head: "Par", cells: nine.map((hole) => String(hole.par)), total: String(sum(nine, (hole) => hole.par)), strong: true },
    ...(nine.some((hole) => hole.strokeIndex) ? [{ head: "Hcp", cells: nine.map((hole) => hole.strokeIndex ? String(hole.strokeIndex) : "–"), total: "", strong: false }] : []),
  ];
  return (
    <View style={styles.block}>
      <Text style={styles.caps}>SCORECARD</Text>
      {nines.map((nine, i) => (
        <ScrollView key={i} horizontal showsHorizontalScrollIndicator={false} style={styles.card}>
          <View>
            {rows(nine, i).map((row) => (
              <View key={row.head} style={styles.cardRow}>
                <Text style={[styles.cardHead, row.strong && styles.cardStrong]} numberOfLines={1}>{row.head}</Text>
                {row.cells.map((cell, c) => <Text key={c} style={[styles.cell, row.strong && styles.cardStrong]}>{cell}</Text>)}
                <Text style={[styles.cell, styles.cellTotal, styles.cardStrong]}>{row.total}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  gutter: { paddingHorizontal: gutter },
  content: { paddingHorizontal: gutter, paddingBottom: 48, gap: 10 },
  name: { fontFamily: fonts.bold, fontSize: 28, color: colors.cream },
  placeRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  place: { fontFamily: fonts.regular, fontSize: 15, color: colors.wizardMuted },
  facts: { flexDirection: "row", gap: 14 },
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
