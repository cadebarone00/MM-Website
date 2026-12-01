import { useCallback, useMemo, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { holeRange, type HolesChoice, type ScoringCourse } from "@/lib/platform/personalRound";
import { DateField } from "~/components/DateField.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { SelectField } from "~/components/SelectField.tsx";
import { SettingsSection } from "~/components/settings/SettingsParts.tsx";
import { WizardChoices, WizardField, WizardNote } from "~/components/setup/Wizard.tsx";
import { apiJson } from "~/lib/api.ts";
import { takePickedCourse, type PickedCourse } from "~/lib/roundStore.ts";
import { dayDate, dayText } from "~/lib/setupHelpers.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

type Entry = "holes" | "totals";
const score = (text: string) => { const n = Number(text); return text.trim() && Number.isInteger(n) ? n : null; };

/**
 * Profile → Rounds → Import Round (owner 2026-11-30): post a round already played. Date · Course · Tee · Holes ·
 * Hole By Hole or Totals → Save (POST /api/rounds/import; rules in lib/platform/importRound.ts).
 */
export default function ImportRound() {
  useLightStatusBar();
  const [importId] = useState(() => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
  const [date, setDate] = useState(() => dayText(new Date()));
  const [picked, setPicked] = useState<PickedCourse | null>(null);
  const [course, setCourse] = useState<ScoringCourse | null>(null);
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState("");
  const [tee, setTee] = useState<string | null>(null);
  const [holes, setHoles] = useState<HolesChoice>("18");
  const [entry, setEntry] = useState<Entry>("holes");
  const [strokes, setStrokes] = useState<string[]>(() => Array(18).fill(""));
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
    const values = entry === "holes" ? strokes.slice(start, end).map(score) : nines.slice(0, nineCount).map(score);
    return values.every((v) => v !== null) ? values.reduce<number>((a, v) => a + (v ?? 0), 0) : null;
  }, [entry, strokes, nines, start, end, nineCount]);
  const ready = Boolean(course) && total !== null;

  async function save() {
    if (!course || !ready) return;
    setSaving(true);
    const body = {
      importId, datePlayed: date, holes, tee: chosenTee,
      course: { ref: course.ref, name: course.name, place: course.place, par: course.par },
      ...(entry === "holes" ? { strokes: strokes.slice(start, end).map((s) => score(s)) } : { nines: nines.slice(0, nineCount).map((s) => score(s)) }),
    };
    const reply = await apiJson<{ round?: { countsForHandicap?: boolean } }>("/api/rounds/import", { method: "POST", body });
    setSaving(false);
    if (!reply.ok) { Alert.alert("Couldn't Save", reply.error || "Check your connection and try again."); return; }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    router.back();
  }

  const nineLabels = holes === "18" ? ["Front 9", "Back 9"] : [holes === "front" ? "Front 9" : "Back 9"];
  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={styles.gutter}><PageHeader title="Import Round" back onBack={() => router.back()} tone="dark" /></View>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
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
            <SettingsSection title="Scores">
              <View style={styles.group}>
                <WizardChoices hideLabel label="Holes" value={holes} options={[["18", "18 Holes"], ["front", "Front 9"], ["back", "Back 9"]]} onChange={setHoles} />
                <WizardChoices hideLabel label="Enter" value={entry} options={[["holes", "Hole By Hole"], ["totals", "Totals"]]} onChange={setEntry} />
                {entry === "holes" ? nineLabels.map((label, n) => {
                  const first = holes === "back" ? 9 : n * 9;
                  return (
                    <View key={label} style={styles.nine}>
                      {Array.from({ length: 9 }, (_, i) => first + i).map((h) => (
                        <View key={h} style={styles.hole}>
                          <Text style={styles.holeNum}>{h + 1}</Text>
                          <TextInput value={strokes[h]} keyboardType="number-pad" maxLength={2} accessibilityLabel={`Hole ${h + 1}, par ${course.par[h]}`}
                            onChangeText={(text) => setStrokes((all) => all.map((s, i) => (i === h ? text.replace(/\D/g, "") : s)))} style={styles.holeInput} />
                          <Text style={styles.holePar}>{course.par[h]}</Text>
                        </View>
                      ))}
                    </View>
                  );
                }) : (
                  <View style={styles.twoUp}>
                    {nineLabels.map((label, n) => (
                      <View key={label} style={styles.flex}>
                        <WizardField label={label} value={nines[n]} keyboard="number-pad" maxLength={3}
                          onChange={(text) => setNines((all) => (n === 0 ? [text.replace(/\D/g, ""), all[1]] : [all[0], text.replace(/\D/g, "")]))} />
                      </View>
                    ))}
                  </View>
                )}
                <Text style={styles.total}>Total {total ?? "–"}</Text>
              </View>
            </SettingsSection>
          )}
        </ScrollView>
        <View style={styles.bottom}>
          <Pressable accessibilityRole="button" disabled={!ready || saving} onPress={() => void save()} style={[styles.save, (!ready || saving) && styles.saveOff]}>
            {saving ? <ActivityIndicator color={colors.maroon900} /> : <Text style={styles.saveText}>Save Round</Text>}
          </Pressable>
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
  nine: { flexDirection: "row", gap: 3 },
  hole: { flex: 1, alignItems: "center", gap: 3 },
  holeNum: { fontFamily: fonts.semibold, fontSize: 12, color: colors.wizardMuted },
  holeInput: { alignSelf: "stretch", height: 40, textAlign: "center", fontFamily: fonts.semibold, fontSize: 17, color: colors.cream, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: 8, backgroundColor: colors.wizardFill },
  holePar: { fontFamily: fonts.regular, fontSize: 11, color: colors.wizardMuted },
  twoUp: { flexDirection: "row", gap: 8 },
  total: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream, textAlign: "right" },
  bottom: { paddingHorizontal: gutter, paddingTop: 10, paddingBottom: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.wizardLine },
  save: { minHeight: 52, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: colors.gold },
  saveOff: { opacity: 0.45 },
  saveText: { fontFamily: fonts.semibold, fontSize: 17, color: colors.maroon900 },
});
