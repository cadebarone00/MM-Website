import { CourseFlyover } from "~/components/play/CourseFlyover.tsx";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { useCallback, useRef, useState, type ComponentRef } from "react";
import { router, useFocusEffect } from "expo-router";
import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";
import { LinearGradient } from "expo-linear-gradient";
import { ActivityIndicator, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { Text } from "~/components/Text.tsx";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PageHeader } from "~/components/PageHeader.tsx";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { GlassBacking, useGlass } from "~/components/Glass.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { apiJson } from "~/lib/api.ts";
import { SearchRow } from "~/components/Search.tsx";
import { courseLine, type RecentCourse } from "~/lib/courses.ts";
import { useFavoriteCourses, useRecentCourses } from "~/lib/courseFavorites.ts";
import { readPhoneRound } from "~/lib/roundStore.ts";
import { colors, fonts, gutter, lift, withAlpha, radius } from "~/lib/theme.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";

type Scheduled = { id: string; scheduledAt: string; course: string | null; joinedNames?: string[]; invitedCount?: number };
type Invitation = { id: string; hostName: string; status: string; roundStatus: string; scheduledAt: string | null; course: string | null; joinedNames?: string[] };
type Round = Omit<Scheduled, "scheduledAt"> & { scheduledAt: string | null; host: boolean; hostName?: string; invited?: boolean };

export default function PlayScreen() {
  useLightStatusBar();
  const glass = useGlass();
  const searchAnchor = useRef<ComponentRef<typeof View>>(null);
  const { top } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [rounds, setRounds] = useState<Round[]>([]);
  const [busyInvite, setBusyInvite] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  // Recent / Favorites under the search (owner 2026-12-23): always opens on Recent.
  const [courseTab, setCourseTab] = useState<"recent" | "favorites">("recent");
  const { recents, remember, forget } = useRecentCourses();
  const { favorites } = useFavoriteCourses();
  const openCourse = (course: RecentCourse) => {
    remember(course);
    router.push({ pathname: "/courses/[ref]", params: { ref: course.ref, name: course.name, city: course.city ?? "", state: course.state ?? "", par: course.par === null ? "" : String(course.par) } });
  };
  const shownCourses = courseTab === "recent" ? recents : favorites;

  useFocusEffect(useCallback(() => {
    let mounted = true;
    setLoading(true);
    void Promise.all([
      apiJson<{ id?: string | null }>("/api/rounds/shared"), readPhoneRound(),
      apiJson<{ upcoming?: Scheduled[]; invitations?: Invitation[] }>("/api/app/play-lobby"),
    ]).then(([live, phone, saved]) => {
      if (!mounted) return;
      setActiveId(live.ok && live.body.id ? live.body.id : phone ? "phone" : null);
      if (saved.ok) {
        const invitations = saved.body.invitations ?? [];
        setRounds([
          ...(saved.body.upcoming ?? []).map(item => ({ ...item, host: true })),
          ...invitations.filter(item => (item.status === "joined" || item.status === "invited") && item.roundStatus === "open").map(item => ({ id: item.id, scheduledAt: item.scheduledAt, course: item.course, joinedNames: item.joinedNames, host: false, hostName: item.hostName, invited: item.status === "invited" })),
        ].filter(item => !item.scheduledAt || Number.isFinite(Date.parse(item.scheduledAt))).sort((a, b) => (a.scheduledAt ? Date.parse(a.scheduledAt) : 0) - (b.scheduledAt ? Date.parse(b.scheduledAt) : 0)));
      }
      setError(!saved.ok || !live.ok);
      setLoading(false);
    }).catch(() => { if (mounted) { setError(true); setLoading(false); } });
    return () => { mounted = false; };
  }, []));

  const openRound = (round: Round) => round.host
    ? router.push({ pathname: "/rounds/new", params: { lobbyId: round.id } })
    : router.push("/invites");
  async function answerInvite(id: string, join: boolean) {
    setBusyInvite(id); setInviteError(null);
    const reply = await apiJson("/api/app/play-lobby", { method: "POST", body: { action: "answer", id, join } });
    setBusyInvite(null);
    if (!reply.ok) { setInviteError(reply.error); return; }
    setRounds(current => join ? current.map(round => round.id === id ? { ...round, invited: false } : round) : current.filter(round => round.id !== id));
    if (join) router.push("/invites");
  }
  const date = (value: string) => new Date(value).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

  return <View style={styles.page}>
    <ScrollView contentContainerStyle={styles.content}>
      <LiftedBox flushTop topGlow={false} outline="none" style={styles.teeSheetBox} contentStyle={[styles.teeSheet, { minHeight: height * 0.4 + 50, paddingTop: top }]}>
        <CourseFlyover />
        <LinearGradient pointerEvents="none" colors={["rgba(8,28,20,0.62)", "rgba(8,28,20,0.15)", lift.shineBottom]} locations={[0, 0.52, 1]} style={StyleSheet.absoluteFill} />
        <PageHeader title="Tee Sheet" back tone="dark" />
      </LiftedBox>
      <View ref={searchAnchor} collapsable={false}><Pressable accessibilityRole="button" accessibilityLabel="Search courses" style={[styles.searchField, glass && styles.glassField]} onPress={() => searchAnchor.current?.measureInWindow((_x, y) => router.push({ pathname: "/courses/search", params: { for: "explore", fromPlay: "1", originY: String(y) } }))}>{glass && <GlassBacking radius={12} />}<SymbolView name="magnifyingglass" size={17} tintColor={colors.searchMuted} /><Text style={styles.searchPlaceholder}>Search courses</Text></Pressable></View>
      {/* Owner 2026-12-23: Create a Round and Scout moved to the course page (search → course → Create Round / Scout In 3D).
          Here: Recent / Favorites courses, then the rounds. */}
      <View>
        <View style={styles.courseTabs} accessibilityRole="tablist">
          {([["recent", "Recent"], ["favorites", "Favorites"]] as const).map(([key, label]) => (
            <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: courseTab === key }} onPress={() => { if (courseTab !== key) { void Haptics.selectionAsync().catch(() => {}); setCourseTab(key); } }} style={styles.courseTab}>
              <Text style={[styles.courseTabText, courseTab === key && styles.courseTabTextOn]}>{label}</Text>
              <View style={[styles.courseTabLine, courseTab === key && styles.courseTabLineOn]} />
            </Pressable>
          ))}
          {courseTab === "recent" && recents.length > 0 && <Pressable accessibilityRole="button" accessibilityLabel="Clear recent courses" onPress={() => forget(null)} style={styles.clearRecent}><Text style={styles.clearRecentText}>Clear all</Text></Pressable>}
        </View>
        {shownCourses.length ? shownCourses.map((course) => (
          <SearchRow key={course.id} title={courseDisplayName(course.name)} subtitle={courseLine(course)} icon={courseTab === "favorites" ? "heart.fill" : "flag"} onPress={() => openCourse(course)}
            end={courseTab === "recent" ? <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${courseDisplayName(course.name)} from recent`} onPress={() => forget(course.id)} style={styles.removeRecent}><SymbolView name="xmark" size={14} tintColor={colors.searchMuted} /></Pressable> : undefined} />
        )) : <Text style={styles.emptySheet}>{courseTab === "recent" ? "Courses you open show up here" : "Tap the heart on a course to save it here"}</Text>}
      </View>
        {loading ? <ActivityIndicator color={colors.goldBright} style={styles.loading} /> : <>
        {activeId && <Pressable accessibilityRole="button" style={styles.round} onPress={() => router.push({ pathname: "/rounds/[id]", params: { id: activeId } })}><Text style={styles.roundTitle}>Continue Round</Text><Text style={styles.chevron}>›</Text></Pressable>}
        {rounds.map(round => round.invited ? <View key={round.id} style={styles.inviteCard}><Text style={styles.roundTitle}>{courseDisplayName(round.course) || "Round invitation"}</Text>{round.scheduledAt && <Text style={styles.muted}>{date(round.scheduledAt)}</Text>}<Text style={styles.players}>{round.hostName ?? "Player"} invited you</Text><View style={styles.inviteActions}><Pressable accessibilityRole="button" disabled={busyInvite !== null} onPress={() => void answerInvite(round.id, true)} style={styles.accept}><Text style={styles.acceptText}>Accept</Text></Pressable><Pressable accessibilityRole="button" disabled={busyInvite !== null} onPress={() => void answerInvite(round.id, false)} style={styles.decline}><Text style={styles.declineText}>Decline</Text></Pressable></View></View> : <Pressable accessibilityRole="button" key={round.id} onPress={() => openRound(round)} style={styles.round}>
          <View style={styles.roundBody}><Text style={styles.roundTitle}>{courseDisplayName(round.course) || "Round"}</Text>{round.scheduledAt && <Text style={styles.muted}>{date(round.scheduledAt)}</Text>}<Text style={styles.players}>{[round.host ? "You (host)" : `${round.hostName ?? "Player"} (host)`, ...(round.joinedNames ?? [])].join(", ")}{round.host && round.invitedCount ? ` · ${round.invitedCount} invited` : ""}</Text></View><Text style={styles.chevron}>›</Text>
        </Pressable>)}
        {inviteError && <Text accessibilityRole="alert" style={styles.muted}>{inviteError}</Text>}
        {!error && !activeId && !rounds.length && <Text style={styles.emptySheet}>No upcoming rounds</Text>}
        </>}
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground }, header: { paddingHorizontal: gutter }, content: { paddingHorizontal: gutter, paddingBottom: 48, gap: 14 },
  searchField: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, borderRadius: radius.control, overflow: "hidden", backgroundColor: colors.searchField }, glassField: { backgroundColor: "transparent" }, searchPlaceholder: { fontFamily: fonts.regular, fontSize: 16, color: colors.searchFaint },
  inviteCard: { padding: 16, borderRadius: radius.toast, backgroundColor: colors.wizardFill, borderWidth: 1, borderColor: colors.wizardLine, gap: 6 }, inviteActions: { flexDirection: "row", gap: 10, marginTop: 6 }, accept: { minHeight: 44, paddingHorizontal: 18, justifyContent: "center", borderRadius: 10, backgroundColor: colors.goldBright }, acceptText: { color: colors.page, fontFamily: fonts.semibold }, decline: { minHeight: 44, paddingHorizontal: 18, justifyContent: "center", borderRadius: 10, borderWidth: 1, borderColor: colors.wizardLine }, declineText: { color: colors.cream, fontFamily: fonts.semibold },
  teeSheetBox: { marginHorizontal: -gutter }, teeSheet: { paddingHorizontal: gutter, paddingBottom: 18, gap: 20 }, emptySheet: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 15, textAlign: "center", marginVertical: 12 },
  courseTabs: { flexDirection: "row", alignItems: "center", gap: 22 },
  courseTab: { minHeight: 44, justifyContent: "center", gap: 6, paddingTop: 6 },
  courseTabText: { fontFamily: fonts.semibold, fontSize: 16, color: withAlpha(colors.cream, 0.6) },
  courseTabTextOn: { fontFamily: fonts.bold, color: colors.cream },
  courseTabLine: { height: 2, borderRadius: 1, backgroundColor: "transparent" },
  courseTabLineOn: { backgroundColor: colors.goldBright },
  clearRecent: { marginLeft: "auto", minHeight: 44, justifyContent: "center" },
  clearRecentText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.avatarGold },
  removeRecent: { width: 40, height: 40, alignItems: "center", justifyContent: "center" }, cardWrap: { flex: 1 }, cardShell: { flex: 1 }, cardContent: { minHeight: 132, padding: 17, justifyContent: "space-between" }, iconCircle: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: "rgba(222,190,119,0.24)", backgroundColor: withAlpha(colors.white, 0.05), alignItems: "center", justifyContent: "center" }, cardBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }, tileTitle: { flex: 1, color: colors.cream, fontFamily: fonts.bold, fontSize: 19 }, tileArrow: { color: colors.goldBright, fontSize: 24 },
  eyebrow: { color: colors.goldBright, fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 2 }, title: { color: colors.cream, fontFamily: fonts.bold, fontSize: 32 }, subtitle: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 15, marginTop: -8 },
  create: { marginTop: 12, minHeight: 56, borderRadius: radius.toast, paddingHorizontal: 20, backgroundColor: colors.goldBright, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, createText: { color: colors.page, fontFamily: fonts.bold, fontSize: 17 }, createArrow: { color: colors.page, fontSize: 26 }, pressed: { opacity: 0.8 },
  loading: { marginTop: 28 }, notice: { paddingVertical: 10 }, featured: { marginTop: 12, padding: 20, borderRadius: 18, backgroundColor: colors.wizardFill, borderWidth: 1, borderColor: colors.wizardLine, gap: 6 }, kicker: { color: colors.goldBright, fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1.4 }, cardTitle: { color: colors.cream, fontFamily: fonts.bold, fontSize: 22 }, cardDetail: { color: colors.cream, fontFamily: fonts.regular, fontSize: 14 }, cardLink: { color: colors.goldBright, fontFamily: fonts.semibold, fontSize: 14 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, sectionTitle: { color: colors.cream, fontFamily: fonts.bold, fontSize: 21 }, empty: { paddingVertical: 20, gap: 5 }, emptyTitle: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 16 }, muted: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 14 }, round: { flexDirection: "row", alignItems: "center", padding: 16, borderRadius: radius.toast, backgroundColor: colors.wizardFill, borderWidth: 1, borderColor: colors.wizardLine }, roundBody: { flex: 1, gap: 4 }, roundTitle: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 17 }, players: { color: colors.cream, fontFamily: fonts.regular, fontSize: 13 }, chevron: { color: colors.goldBright, fontSize: 26, paddingLeft: 10 },
});
