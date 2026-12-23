import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { Avatar } from "~/components/Avatar.tsx";
import { GlassBacking, useGlass } from "~/components/Glass.tsx";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import type { MyProfileReply } from "~/lib/profileTypes.ts";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { holeRange, nineHoleCourse, type HolesChoice, type ScoringCourse } from "@/lib/platform/personalRound";
import { DateRow, holesFrom, PickList, RoundCard, Segments, SetupSection, TeeDropdown } from "~/components/setup/RoundSetupTop.tsx";
import { WizardField } from "~/components/setup/Wizard.tsx";
import { ScoringSheet } from "~/components/round/ScoringSheet.tsx";
import { emptyStats, type MyStats } from "~/lib/useRoundScoring.ts";
import { apiGet, apiJson } from "~/lib/api.ts";
import { takePickedCourse, type PickedCourse } from "~/lib/roundStore.ts";
import { dayDate, dayText } from "~/lib/setupHelpers.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { showToast } from "~/components/Toast.tsx";
import { colors, fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";

export type ImportEntry = "totals" | "holes" | "stats";
type Entry = ImportEntry;
/** Simulator entry points; normal imports open the setup before scoring. */
export type ImportScreen = "details" | "enter" | "scoring";
type Step = ImportScreen | "totals";
/** Building blocks → Import Round simulator: where the page starts (a sample course picked, a type, scores, a page). */
export type ImportSim = { course: ScoringCourse; entry: Entry; holes: HolesChoice; strokes: (number | null)[]; stats: MyStats; screen: ImportScreen; onDone: () => void };

const ENTRY_OPTIONS: { value: ImportEntry; label: string; detail: string }[] = [
  { value: "totals", label: "Totals", detail: "Just your front and back 9 scores" },
  { value: "holes", label: "Hole By Hole", detail: "Your score on every hole" },
  { value: "stats", label: "Hole By Hole With Stats", detail: "Score plus putts, fairways, greens and penalties" },
];
const score = (text: string) => { const n = Number(text); return text.trim() && Number.isInteger(n) ? n : null; };
/** "Cade Barone" → "Cade B." for the Card's name column (same as a Play round). */
const cardName = (name?: string) => {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (!parts.length) return "You";
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
};

/**
 * Profile → Rounds → Import Round: post a round already played (POST /api/rounds/import; rules in lib/platform/importRound.ts).
 * Single-player import settings lead to totals or hole-by-hole entry. Hole by hole uses the Scoring page
 * as a full page
 * (ScoringSheet `page`, no tuck): all 9 / 18 → Card → Submit & Save → back on Profile → Rounds. Totals = front / back 9 boxes.
 */
export default function ImportRound() {
  return <ImportRoundPage />;
}

/** The page itself; `sim` = the Import Round simulator's starting point (saves go to its pretend server). */
export function ImportRoundPage({ sim }: { sim?: ImportSim } = {}) {
  useLightStatusBar();
  const glass = useGlass();
  const searchRef = useRef<ComponentRef<typeof View>>(null);
  const params = useLocalSearchParams<{ ref?: string; name?: string; place?: string }>();
  const [importId] = useState(() => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
  const [date, setDate] = useState(() => dayText(new Date()));
  // From page 1 (course search) the pick comes in the link; the scorecard loads just below.
  const fromSearch = !sim && params.ref && params.name ? { ref: params.ref, name: params.name, place: params.place ?? "" } : null;
  const [picked, setPicked] = useState<PickedCourse | null>(sim ? { ref: sim.course.ref, name: sim.course.name, place: sim.course.place } : fromSearch);
  const [course, setCourse] = useState<ScoringCourse | null>(sim?.course ?? null);
  const [loading, setLoading] = useState(Boolean(fromSearch));
  const [problem, setProblem] = useState("");
  const [tee, setTee] = useState<string | null>(sim?.course.tees[0]?.name ?? null);
  const [holes, setHoles] = useState<HolesChoice>(sim?.holes ?? "18");
  // 18 holes: tee off on 1 or 10 (the Scoring page then goes 10 → 18, 1 → 9); 9 holes: the nine is the start.
  const [start18, setStart18] = useState<1 | 10>(1);
  const [entry, setEntry] = useState<Entry>(sim?.entry ?? "holes");
  const [strokes, setStrokes] = useState<(number | null)[]>(() => sim?.strokes ?? Array(18).fill(null));
  const [stats, setStats] = useState<MyStats>(() => sim?.stats ?? emptyStats());
  const statsOn = entry === "stats";
  const [step, setStep] = useState<Step>(sim?.screen === "scoring" && sim.entry === "totals" ? "totals" : sim?.screen ?? "details");
  const [myPhoto, setMyPhoto] = useState<string | null>(null);
  useEffect(() => { void apiGet<MyProfileReply>("/api/app/profile").then((r) => { if (r.ok && r.data?.page?.status === "ok") setMyPhoto(r.data.page.profile.identity.avatarSrc ?? null); }); }, []);
  const [myName, setMyName] = useState<string | undefined>(undefined);
  useEffect(() => { void apiGet<{ name?: string | null }>("/api/app/profile?view=settings").then((r) => { if (r.ok && r.data.name) setMyName(r.data.name); }); }, []);
  const [nines, setNines] = useState<[string, string]>(["", ""]);
  const [saving, setSaving] = useState(false);

  /** Load a course's scorecard (pars + tees). */
  const fetchCourse = useCallback((ref: string) => {
    void apiJson<{ course?: ScoringCourse }>(`/api/rounds/course/${encodeURIComponent(ref)}`).then((reply) => {
      setLoading(false);
      if (reply.ok && reply.body.course) {
        const loaded = reply.body.course;
        setCourse(loaded);
        // A 9-hole course: holes 1–9 only (owner 2026-12-09).
        if (nineHoleCourse(loaded)) setHoles("front");
        setTee(loaded.tees.find((t) => t.rating !== null)?.name ?? loaded.tees[0]?.name ?? null);
        return;
      }
      setProblem(!reply.ok && reply.code === "no_scorecard" ? "No scorecard on file for this course." : "Couldn't load this course. Try again.");
    });
  }, []);
  const firstRef = fromSearch?.ref;
  useEffect(() => { if (firstRef) fetchCourse(firstRef); }, [firstRef, fetchCourse]);
  // Back from "change course" search with a new pick.
  useFocusEffect(useCallback(() => {
    const next = takePickedCourse();
    if (!next) return;
    setPicked(next); setCourse(null); setTee(null); setProblem(""); setLoading(true);
    fetchCourse(next.ref);
  }, [fetchCourse]));

  const [start, end] = holeRange(holes);
  const nineCount = (end - start) / 9;
  const teeIndex = course ? Math.max(0, course.tees.findIndex((t) => t.name === tee)) : null;
  const chosenTee = course?.tees.find((t) => t.name === tee) ?? null;
  const total = useMemo(() => {
    const values = entry !== "totals" ? strokes.slice(start, end) : nines.slice(0, nineCount).map(score);
    return values.every((v) => v !== null) ? values.reduce<number>((a, v) => a + (v ?? 0), 0) : null;
  }, [entry, strokes, nines, start, end, nineCount]);
  const ready = Boolean(course) && total !== null;

  async function save() {
    if (!course || !ready) return;
    setSaving(true);
    const body = {
      importId, datePlayed: date, holes, tee: chosenTee,
      course: { ref: course.ref, name: course.name, place: course.place, par: course.par },
      ...(entry !== "totals" ? { strokes: strokes.slice(start, end),
        ...(statsOn ? { stats: { putts: stats.putts.slice(start, end), fairways: stats.fairways.slice(start, end), greens: stats.greens.slice(start, end), penalties: stats.penalties.slice(start, end) } } : {}) }
        : { nines: nines.slice(0, nineCount).map((s) => score(s)) }),
    };
    const reply = await apiJson<{ round?: unknown }>("/api/rounds/import", { method: "POST", body });
    setSaving(false);
    if (!reply.ok) { showToast(`Couldn't save. ${reply.error || "Check your connection and try again."}`); return; }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    // Saved: back to Profile → Rounds (where Import Round was opened), where the round now shows.
    if (sim) { showToast("Round saved. Simulator: pretend save, nothing was saved."); sim.onDone(); return; }
    router.back();
  }

  const nineLabels = holes === "18" ? ["Front 9", "Back 9"] : [holes === "front" ? "Front 9" : "Back 9"];
  const tap = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
  const startShown: 1 | 10 = holes === "18" ? start18 : holes === "back" ? 10 : 1;

  // In the round: THE Scoring page as a full page (same file as Trips / Tourneys / Leagues / Play), just me on it.
  if (step === "scoring" && course) {
    return (
      <ScoringSheet page={{ onBack: () => setStep("details") }} key={`${holes}:${start18}`} open onOpenChange={() => {}} people={[{ key: "me", name: cardName(myName), strokes }]} meKey="me"
        par={course.par} yardage={chosenTee?.holeYards} range={[start, end]} stats={statsOn} myStats={stats} onMyStats={setStats}
        onStrokes={(_key, h, value) => setStrokes((all) => all.map((x, i) => (i === h ? value : x)))}
        onFinish={() => {}} holeAlert={() => false} game={null} gameFits sideGames={undefined} inputs={Array.from({ length: 18 }, () => ({}))} onPick={() => {}}
        startHole={holes === "18" ? start18 : undefined} onSubmit={() => void save()} submitting={saving} locked={false} myName={myName} parDefault />
    );
  }

  const page = step === "scoring" ? "details" : step; // no course yet: stay on Round details
  const back = () => (page === "totals" ? setStep("details") : page === "enter" ? setStep("details") : router.back());
  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <PageHeader title="Import Setup" back tone="dark" onBack={back} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {page === "details" && <LiftedBox outline="none" style={styles.playerBox} contentStyle={styles.playerBoxContent}>
          <View style={styles.player}><Avatar name={myName ?? "You"} photoUrl={myPhoto} size={52} /><Text style={styles.playerName}>{myName ?? "You"}</Text></View>
          <View style={styles.settingsLabel}><Text style={styles.settingsLabelText}>Import Settings</Text></View>
        </LiftedBox>}
        {page === "details" && <View style={styles.courseTop}>
              <View ref={searchRef} collapsable={false} style={styles.searchHolder}>
                <Pressable accessibilityRole="button" accessibilityLabel="Search course" onPress={() => {
                  if (sim) return;
                  searchRef.current?.measureInWindow((_x, y) => router.push({ pathname: "/courses/search", params: { for: "import", fromPlay: "1", originY: String(y) } }));
                }} style={[styles.searchBar, glass && styles.searchGlass]}>
                  <GlassBacking radius={14} /><SymbolView name="magnifyingglass" size={19} tintColor={colors.cream} /><Text style={styles.searchText}>Search course</Text>
                </Pressable>
              </View>
              <View style={styles.selectedCourse}><View style={styles.courseText}><Text numberOfLines={1} style={styles.courseName}>{courseDisplayName(picked?.name) || "Select Course"}</Text>{picked?.place ? <Text numberOfLines={1} style={styles.coursePlace}>{picked.place}</Text> : null}{problem ? <Text numberOfLines={1} style={styles.courseError} accessibilityRole="alert">{problem}</Text> : null}</View>{loading && <ActivityIndicator color={colors.goldBright} />}</View>
              <DateRow value={dayDate(date)} onChange={(d) => setDate(dayText(d))} />
              <View style={styles.teeRow}>{course && course.tees.length > 0 ? <TeeDropdown course={course} teeIndex={teeIndex} onTee={(i) => setTee(course.tees[i]?.name ?? null)} /> : <View style={styles.teePlaceholder}><Text style={styles.teePlaceholderText}>Select Tees</Text></View>}</View>
            </View>}
        <ScrollView style={styles.flex} contentContainerStyle={styles.setup} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">

          {page === "enter" && course && (
            // Page 3 · How you'll enter it: the round card, then Totals / Hole By Hole / Hole By Hole With Stats.
            <>
              <RoundCard course={course} teeIndex={teeIndex} holes={holes} />
              <SetupSection title="How You'll Enter It">
                <PickList value={entry} options={ENTRY_OPTIONS} onPick={setEntry} />
              </SetupSection>
            </>
          )}

          {page === "totals" && course && (
            // Totals (simple for now; its own page later).
            <View style={styles.totals}>
              <RoundCard course={course} teeIndex={teeIndex} holes={holes} />
              <View style={styles.content}>
                <View style={styles.twoUp}>
                  {nineLabels.map((label, n) => (
                    <View key={label} style={styles.flex}>
                      <WizardField label={label} value={nines[n]} keyboard="number-pad" maxLength={3}
                        onChange={(text) => setNines((all) => (n === 0 ? [text.replace(/\D/g, ""), all[1]] : [all[0], text.replace(/\D/g, "")]))} />
                    </View>
                  ))}
                </View>
                <Text style={styles.total}>Total {total ?? "–"}</Text>
              </View>
            </View>
          )}
        </ScrollView>
        {page === "details" && <>
          <SetupSection title="Holes" titleStyle={styles.sectionTitle}><Segments label="Holes" value={holes === "18" ? "18" : "9"} options={nineHoleCourse(course) ? [{ value: "9", label: "9" }] : [{ value: "18", label: "18" }, { value: "9", label: "9" }, { value: "partial", label: "10–17", soon: true }]}
            onChange={(count) => { if (count === "18") { setStart18(startShown); setHoles("18"); } else if (count === "9") setHoles(holesFrom("9", startShown)); }} /></SetupSection>
          {!nineHoleCourse(course) && <SetupSection title="Starting Hole" titleStyle={styles.sectionTitle}><Segments label="Starting Hole" value={startShown} options={[{ value: 1, label: "Hole 1" }, { value: 10, label: "Hole 10" }]}
            onChange={(s) => { if (holes === "18") setStart18(s); else setHoles(holesFrom("9", s)); }} /></SetupSection>}
          <SetupSection title="Scoring" titleStyle={styles.sectionTitle} style={styles.entryChoices}><Segments label="Import entry method" value={entry} options={ENTRY_OPTIONS} onChange={setEntry} /></SetupSection>
        </>}
        <View style={styles.bottom}>
          {page === "totals" ? (
            <Pressable accessibilityRole="button" disabled={!ready || saving} onPress={() => void save()} style={[styles.save, (!ready || saving) && styles.saveOff]}>
              {saving ? <ActivityIndicator color={colors.page} /> : <Text style={styles.saveText}>Save Round</Text>}
            </Pressable>
          ) : page === "enter" ? (
            <Pressable accessibilityRole="button" onPress={() => { tap(); setStep(entry === "totals" ? "totals" : "scoring"); }} style={styles.save}>
              <Text style={styles.saveText}>Start Import</Text>
            </Pressable>
          ) : (
            <Pressable accessibilityRole="button" disabled={!course} onPress={() => { tap(); setStep(entry === "totals" ? "totals" : "scoring"); }} style={[styles.save, !course && styles.saveOff]}>
              <Text style={styles.saveText}>{course ? "Start Import" : "Pick A Course"}</Text>
            </Pressable>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  playerBox: { marginHorizontal: gutter, marginTop: 4, shadowColor: colors.gold, shadowOpacity: 0.2, shadowRadius: 18, shadowOffset: { width: 0, height: 7 } },
  playerBoxContent: { paddingTop: 14, paddingHorizontal: 14 },
  player: { alignItems: "center", gap: 4, paddingBottom: 4 },
  playerName: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  settingsLabel: { alignItems: "center", justifyContent: "center", minHeight: 49, marginTop: 14, marginHorizontal: -14, backgroundColor: withAlpha(colors.cream, 0.06), borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: withAlpha(colors.cream, 0.18) },
  settingsLabelText: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  page: { flex: 1, backgroundColor: colors.page },
  flex: { flex: 1 },
  setup: { paddingBottom: 32 },
  courseTop: { paddingTop: 6 },
  searchHolder: { marginHorizontal: gutter },
  searchBar: { minHeight: 46, borderRadius: radius.toast, overflow: "hidden", flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, backgroundColor: colors.wizardFill, borderWidth: 1, borderColor: colors.wizardLine },
  searchGlass: { backgroundColor: "transparent" },
  searchText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  selectedCourse: { height: 60, paddingHorizontal: gutter, flexDirection: "row", alignItems: "center", gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.wizardLine },
  courseText: { flex: 1 },
  courseName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  coursePlace: { fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
  courseError: { fontFamily: fonts.regular, fontSize: 12, color: colors.cream },
  teeRow: { height: 62, justifyContent: "center" },
  teePlaceholder: { minHeight: 46, justifyContent: "center", paddingHorizontal: gutter, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.wizardLine },
  teePlaceholderText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.wizardMuted },
  sectionTitle: { fontFamily: fonts.bold },
  totals: { gap: 8 },
  content: { gap: 12, paddingHorizontal: gutter, paddingTop: 16 },
  twoUp: { flexDirection: "row", gap: 8 },
  total: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream, textAlign: "right" },
  entryChoices: { paddingBottom: 8 },
  bottom: { paddingHorizontal: gutter, paddingTop: 10, paddingBottom: 6 },
  save: { minHeight: 52, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: colors.gold },
  saveOff: { opacity: 0.45 },
  saveText: { fontFamily: fonts.semibold, fontSize: 17, color: colors.page },
});
