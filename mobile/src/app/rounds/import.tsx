import { useCallback, useEffect, useMemo, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { holeRange, type HolesChoice, type ScoringCourse } from "@/lib/platform/personalRound";
import { DateField } from "~/components/DateField.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { SelectField } from "~/components/SelectField.tsx";
import { SettingsSection } from "~/components/settings/SettingsParts.tsx";
import { WizardChoices, WizardField, WizardNote } from "~/components/setup/Wizard.tsx";
import { ScoringSheet } from "~/components/round/ScoringSheet.tsx";
import { emptyStats, type MyStats } from "~/lib/useRoundScoring.ts";
import { apiGet, apiJson } from "~/lib/api.ts";
import { takePickedCourse, type PickedCourse } from "~/lib/roundStore.ts";
import { dayDate, dayText } from "~/lib/setupHelpers.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

export type ImportEntry = "totals" | "holes" | "stats";
type Entry = ImportEntry;
/** Building blocks → Import Round simulator: where the page starts (a sample course picked, a type, scores). */
export type ImportSim = { course: ScoringCourse; entry: Entry; holes: HolesChoice; strokes: (number | null)[]; stats: MyStats; screen: "settings" | "scoring"; onDone: () => void };
/** settings → Start Import → the full Scoring page (hole by hole) or the Totals boxes. */
type Step = "settings" | "scoring" | "totals";
const score = (text: string) => { const n = Number(text); return text.trim() && Number.isInteger(n) ? n : null; };
/** "Cade Barone" → "Cade B." for the Card's name column (same as a Play round). */
const cardName = (name?: string) => {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (!parts.length) return "You";
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
};

/**
 * Profile → Rounds → Import Round (owner 2026-11-30): post a round already played. Date · Course · Tee · Holes ·
 * Totals, Hole By Hole, or Hole By Hole With Stats → Save (POST /api/rounds/import; rules in lib/platform/importRound.ts).
 * Owner 2026-12-06: settings page → Start Import. Hole By Hole (± stats) = you're "in a round" on THE Scoring page as a
 * full page (ScoringSheet `page`, no tuck): all 9 / 18 → Card → Submit & Save → back on Profile → Rounds. Totals = the
 * front / back 9 boxes (its own nicer page later).
 */
export default function ImportRound() {
  return <ImportRoundPage />;
}

/** The page itself; `sim` = the Import Round simulator's starting point (saves go to its pretend server). */
export function ImportRoundPage({ sim }: { sim?: ImportSim } = {}) {
  useLightStatusBar();
  const [importId] = useState(() => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
  const [date, setDate] = useState(() => dayText(new Date()));
  const [picked, setPicked] = useState<PickedCourse | null>(sim ? { ref: sim.course.ref, name: sim.course.name, place: sim.course.place } : null);
  const [course, setCourse] = useState<ScoringCourse | null>(sim?.course ?? null);
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState("");
  const [tee, setTee] = useState<string | null>(sim?.course.tees[0]?.name ?? null);
  const [holes, setHoles] = useState<HolesChoice>(sim?.holes ?? "18");
  const [entry, setEntry] = useState<Entry>(sim?.entry ?? "holes");
  const [strokes, setStrokes] = useState<(number | null)[]>(() => sim?.strokes ?? Array(18).fill(null));
  const [stats, setStats] = useState<MyStats>(() => sim?.stats ?? emptyStats());
  const statsOn = entry === "stats";
  const [step, setStep] = useState<Step>(sim?.screen === "scoring" ? (sim.entry === "totals" ? "totals" : "scoring") : "settings");
  const [myName, setMyName] = useState<string | undefined>(undefined);
  useEffect(() => { void apiGet<{ name?: string | null }>("/api/app/profile?view=settings").then((r) => { if (r.ok && r.data.name) setMyName(r.data.name); }); }, []);
  const [nines, setNines] = useState<[string, string]>(["", ""]);
  const [saving, setSaving] = useState(false);

  // Back from course search with a pick: load its scorecard (pars + tees).
  useFocusEffect(useCallback(() => {
    const next = takePickedCourse();
    if (!next) return;
    setPicked(next); setCourse(null); setTee(null); setProblem(""); setLoading(true);
    void apiJson<{ course?: ScoringCourse }>(`/api/rounds/course/${encodeURIComponent(next.ref)}`).then((reply) => {
      setLoading(false);
      if (reply.ok && reply.body.course) {
        const loaded = reply.body.course;
        setCourse(loaded);
        setTee(loaded.tees.find((t) => t.rating !== null)?.name ?? loaded.tees[0]?.name ?? null);
        return;
      }
      setProblem(!reply.ok && reply.code === "no_scorecard" ? "No scorecard on file for this course." : "Couldn't load this course. Try again.");
    });
  }, []));

  const [start, end] = holeRange(holes);
  const nineCount = (end - start) / 9;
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
    if (!reply.ok) { Alert.alert("Couldn't Save", reply.error || "Check your connection and try again."); return; }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    // Saved: back to Profile → Rounds (where Import Round was opened), where the round now shows.
    if (sim) { Alert.alert("Round Saved", "Simulator: pretend save, nothing was saved."); sim.onDone(); return; }
    router.back();
  }

  const nineLabels = holes === "18" ? ["Front 9", "Back 9"] : [holes === "front" ? "Front 9" : "Back 9"];
  const tap = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };

  // In the round: THE Scoring page as a full page (same file as Trips / Tourneys / Leagues / Play), just me on it.
  if (step === "scoring" && course) {
    return (
      <ScoringSheet page={{ onBack: () => setStep("settings") }} key={holes} open onOpenChange={() => {}} people={[{ key: "me", name: cardName(myName), strokes }]} meKey="me"
        par={course.par} range={[start, end]} stats={statsOn} myStats={stats} onMyStats={setStats}
        onStrokes={(_key, h, value) => setStrokes((all) => all.map((x, i) => (i === h ? value : x)))}
        onFinish={() => {}} holeAlert={() => false} game={null} gameFits sideGames={undefined} inputs={Array.from({ length: 18 }, () => ({}))} onPick={() => {}}
        onSubmit={() => void save()} submitting={saving} locked={false} myName={myName} parDefault />
    );
  }

  const totals = step === "totals" && course;
  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={styles.gutter}><PageHeader title="Import Round" back onBack={() => (totals ? setStep("settings") : router.back())} tone="dark" /></View>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          {totals ? (
            // Totals (simple for now; its own page later).
            <SettingsSection title="Totals">
              <View style={styles.group}>
                <Text style={styles.summary}>{course.name} · {holes === "18" ? "18 Holes" : nineLabels[0]}</Text>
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
            </SettingsSection>
          ) : (
            <>
              <DateField tone="dark" label="Date" value={dayDate(date)} maximumDate={new Date()} onChange={(d) => setDate(dayText(d))} />

              <SettingsSection title="Course">
                <View style={styles.group}>
                  <Pressable accessibilityRole="button" accessibilityLabel={picked ? `Course: ${picked.name}. Change` : "Search for a course"}
                    onPress={() => router.push({ pathname: "/courses/search", params: { for: "import" } })} style={picked ? styles.picked : styles.search}>
                    {picked ? (
                      <>
                        <View style={styles.flex}>
                          <Text style={styles.pickedName} numberOfLines={2}>{picked.name}</Text>
                          {picked.place ? <Text style={styles.pickedPlace}>{picked.place}</Text> : null}
                        </View>
                        <Text style={styles.change}>Change</Text>
                      </>
                    ) : (
                      <>
                        <SymbolView name="magnifyingglass" size={17} tintColor={colors.paperInkSoft} />
                        <Text style={styles.searchText}>Search For A Course</Text>
                      </>
                    )}
                  </Pressable>
                  {loading && <ActivityIndicator color={colors.goldBright} />}
                  {problem ? <WizardNote tone="error">{problem}</WizardNote> : null}
                  {course && course.tees.length > 0 && (
                    <SelectField tone="dark" label="Tee" value={tee} onChange={setTee}
                      options={course.tees.map((t) => ({ value: t.name, label: t.name, detail: [t.yards ? `${t.yards.toLocaleString()} yds` : null, t.rating !== null && t.slope !== null ? `${t.rating} / ${t.slope}` : null].filter(Boolean).join("      ") || undefined }))} />
                  )}
                </View>
              </SettingsSection>

              {course && (
                <SettingsSection title="Round">
                  <View style={styles.group}>
                    <WizardChoices hideLabel label="Holes" value={holes} options={[["18", "18 Holes"], ["front", "Front 9"], ["back", "Back 9"]]} onChange={setHoles} />
                    <WizardChoices hideLabel label="Enter" value={entry} options={[["totals", "Totals"], ["holes", "Hole By Hole"], ["stats", "Hole By Hole With Stats"]]} onChange={setEntry} />
                  </View>
                </SettingsSection>
              )}
            </>
          )}
        </ScrollView>
        <View style={styles.bottom}>
          {totals ? (
            <Pressable accessibilityRole="button" disabled={!ready || saving} onPress={() => void save()} style={[styles.save, (!ready || saving) && styles.saveOff]}>
              {saving ? <ActivityIndicator color={colors.maroon900} /> : <Text style={styles.saveText}>Save Round</Text>}
            </Pressable>
          ) : (
            <Pressable accessibilityRole="button" disabled={!course} onPress={() => { tap(); setStep(entry === "totals" ? "totals" : "scoring"); }} style={[styles.save, !course && styles.saveOff]}>
              <Text style={styles.saveText}>Start Import</Text>
            </Pressable>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  gutter: { paddingHorizontal: gutter },
  flex: { flex: 1 },
  content: { gap: 24, paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 32 },
  group: { gap: 10 },
  picked: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.gold, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  pickedName: { fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  pickedPlace: { fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
  change: { fontFamily: fonts.semibold, fontSize: 14, color: colors.gold, textDecorationLine: "underline" },
  search: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 15, borderWidth: 1, borderColor: colors.paperBorder, borderRadius: radius.control, backgroundColor: colors.paper },
  searchText: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.paperInkSoft },
  twoUp: { flexDirection: "row", gap: 8 },
  summary: { fontFamily: fonts.semibold, fontSize: 15, color: colors.wizardMuted },
  total: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream, textAlign: "right" },
  bottom: { paddingHorizontal: gutter, paddingTop: 10, paddingBottom: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.wizardLine },
  save: { minHeight: 52, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: colors.gold },
  saveOff: { opacity: 0.45 },
  saveText: { fontFamily: fonts.semibold, fontSize: 17, color: colors.maroon900 },
});
