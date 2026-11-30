import { useEffect, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SearchBar, SearchNote, SearchProblem, SearchRow } from "~/components/Search.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";
import { apiJson, apiRaw } from "~/lib/api.ts";
import { COURSE_DEBOUNCE_MS, courseLine, coursePlace, courseSearchError, isRecentCourse, RECENT_COURSES_KEY, type CourseResult } from "~/lib/courses.ts";
import { useRecents } from "~/lib/useRecents.ts";
import { colors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";

/**
 * Organizer: pick a trip round's course (project_specs.md "Pick a trip round's course with course search", 2026-11-29).
 * Course search → tees → the scorecard's 18 pars → "Use these pars" saves the course and confirms its pars in one go, so
 * the round can start (Start round waits for pars). Course not found / no scorecard → name + pars by hand.
 * Used by ☰ Golf Schedule and Trip Settings → Golf. Saves through the trip setup (pickedCourses + roundTees) and
 * /api/golf-trips/<id>/round-pars (confirm). No new server parts.
 */
type Save = (field: string, value: unknown) => Promise<boolean> | void;
type Step =
  | { kind: "search" }
  | { kind: "tees"; course: CourseResult; tees: string[] | null; problem: string | null }
  /** `typed`: the course was typed by hand (no search pick), so its name is saved here too. */
  | { kind: "pars"; name: string; pars: (number | null)[]; source: "course" | "manual"; note: string | null; typed: boolean }
  | { kind: "saving"; label: string };
type Search = { status: "idle" } | { status: "loading" } | { status: "done"; courses: CourseResult[]; attribution: string } | { status: "error"; message: string };

export function TripCoursePicker({ tripId, roundNumber, slotKey, roundLabel, current, values, write, onClose, onDone }: {
  tripId: string; roundNumber: number; slotKey: string; roundLabel: string; current: string;
  values: Record<string, unknown>; write: Save; onClose: () => void; onDone: () => void;
}) {
  const [step, setStep] = useState<Step>({ kind: "search" });
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<Search>({ status: "idle" });
  const [problem, setProblem] = useState<string | null>(null);
  const { recents, remember } = useRecents(RECENT_COURSES_KEY, isRecentCourse);
  const words = query.trim();
  const trip = encodeURIComponent(tripId);

  useEffect(() => {
    if (words.length < 2) { setSearch({ status: "idle" }); return; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearch({ status: "loading" });
      const reply = await apiJson<{ courses?: CourseResult[]; attribution?: string }>(`/api/courses/search?q=${encodeURIComponent(words)}`, { signal: controller.signal });
      if (!reply.ok && reply.code === "aborted") return;
      if (!reply.ok || !Array.isArray(reply.body.courses)) { setSearch({ status: "error", message: reply.ok ? courseSearchError(null) : reply.code ? courseSearchError(reply.code) : "Couldn't reach course search. Check your connection." }); return; }
      setSearch({ status: "done", courses: reply.body.courses, attribution: reply.body.attribution ?? "" });
    }, COURSE_DEBOUNCE_MS);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [words]);

  /** A course from search: load its tees (none listed = go straight to its pars). */
  const pickCourse = async (course: CourseResult) => {
    remember({ id: course.ref, ref: course.ref, name: course.name, city: course.city, state: course.state, par: course.par });
    setStep({ kind: "tees", course, tees: null, problem: null });
    const reply = await apiJson<{ course?: { teeSets?: { name: string }[] } }>(`/api/courses/${encodeURIComponent(course.ref)}`);
    const tees = reply.ok ? (reply.body.course?.teeSets ?? []).map((t) => t.name).filter(Boolean) : [];
    if (reply.ok && !tees.length) return saveCourse(course, null);
    setStep({ kind: "tees", course, tees, problem: reply.ok ? null : "Couldn't load this course's tees. Try again, or enter the pars by hand." });
  };

  /** Save the course + tee for this round, then read its scorecard pars to show. */
  const saveCourse = async (course: CourseResult, tee: string | null) => {
    setProblem(null);
    setStep({ kind: "saving", label: "Saving the course…" });
    const picked = { ...(values.pickedCourses as object ?? {}), [slotKey]: { ref: course.ref, name: course.name, place: coursePlace(course), par: course.par, ...(tee ? { settings: { tees: tee } } : {}) } };
    const tees = { ...(values.roundTees as object ?? {}), [slotKey]: { tee, perHole: false, holeTees: {} } };
    const ok = (await write("pickedCourses", picked)) !== false && (await write("roundTees", tees)) !== false;
    if (!ok) { setProblem("Couldn't save the course. Try again."); setStep({ kind: "tees", course, tees: tee ? [tee] : [], problem: null }); return; }
    setStep({ kind: "saving", label: "Loading the scorecard…" });
    const reply = await apiRaw<{ course?: { status: string; pars?: number[] }; installed?: boolean }>(`/api/golf-trips/${trip}/round-pars?round=${roundNumber}`);
    const loaded = reply.body?.course;
    if (reply.status === 200 && loaded?.status === "ok" && loaded.pars?.length === 18) {
      setStep({ kind: "pars", name: course.name, pars: loaded.pars, source: "course", note: tee ? `${tee} tees` : null, typed: false });
    } else {
      setStep({ kind: "pars", name: course.name, pars: Array(18).fill(null), source: "manual", note: "This course's scorecard isn't available. Enter its pars from the card.", typed: false });
    }
  };

  /** Hand-entered: keep just the name (no course ref), then confirm the typed pars. */
  const saveByHand = async (name: string) => {
    const clean = name.trim();
    if (!clean) return false;
    const picked = { ...(values.pickedCourses as object ?? {}), [slotKey]: { name: clean } };
    return (await write("pickedCourses", picked)) !== false;
  };

  const confirm = async (s: Extract<Step, { kind: "pars" }>) => {
    setProblem(null);
    if (s.typed && !(await saveByHand(s.name))) { setProblem("Couldn't save the course name. Try again."); return; }
    setStep({ kind: "saving", label: "Saving the pars…" });
    const reply = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${trip}/round-pars`, { method: "POST", body: { action: "confirm", round: roundNumber, source: s.source, pars: s.pars } });
    if (reply.status === 200 && reply.body?.ok !== false) { onDone(); return; }
    setStep(s);
    setProblem(reply.status === 0 ? "Couldn't reach Balata. Check your connection." : reply.body?.error ?? "Couldn't save the pars. Try again.");
  };

  return <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={styles.top}>
        <SheetClose onPress={onClose} />
        <Text style={styles.kicker} numberOfLines={1}>{roundLabel.toUpperCase()}</Text>
        <View style={{ width: 36 }} />
      </View>

      {step.kind === "search" && <>
        <View style={styles.gutter}><SearchBar value={query} onChange={setQuery} placeholder="Course, club, or city" autoFocus maxLength={100} /></View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          {current && current !== "Course TBD" && <Text style={styles.muted}>Now: {current}</Text>}
          {words.length >= 2 ? (search.status === "loading" ? <SearchNote>Searching…</SearchNote>
            : search.status === "error" ? <SearchProblem>{search.message}</SearchProblem>
            : search.status === "done" && !search.courses.length ? <SearchNote>{`No results for “${words}”. Try the club name or the city.`}</SearchNote>
            : search.status === "done" ? <>
              {search.courses.map((c) => <SearchRow key={c.ref} title={c.name} subtitle={courseLine(c)} icon="flag" onPress={() => void pickCourse(c)} />)}
              {search.attribution ? <Text style={styles.credit}>{search.attribution}</Text> : null}
            </> : null)
            : recents.length ? <>{recents.map((c) => <SearchRow key={c.id} title={c.name} subtitle={courseLine(c)} icon="flag" onPress={() => void pickCourse(c)} />)}</>
            : <SearchNote>Search for this round's course by name, club or city.</SearchNote>}
          {words.length >= 2 && search.status !== "loading" && <SearchRow title={`Enter “${words}” by hand`} subtitle="Type its 18 pars from the scorecard" icon="plus"
            onPress={() => setStep({ kind: "pars", name: words, pars: Array(18).fill(null), source: "manual", note: null, typed: true })} />}
        </ScrollView>
      </>}

      {step.kind === "tees" && <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{step.course.name}</Text>
        <Text style={styles.muted}>{courseLine(step.course)}</Text>
        <Text style={styles.label}>WHICH TEES?</Text>
        {step.tees === null ? <ActivityIndicator color={colors.avatarGold} style={{ marginTop: 16 }} />
          : step.tees.map((tee) => <Pressable key={tee} accessibilityRole="button" style={styles.option} onPress={() => void saveCourse(step.course, tee)}><Text style={styles.optionText}>{tee}</Text></Pressable>)}
        {(step.problem || problem) && <Text style={styles.problem}>{step.problem ?? problem}</Text>}
        <Pressable accessibilityRole="button" style={styles.link} onPress={() => setStep({ kind: "search" })}><Text style={styles.linkText}>Pick a different course</Text></Pressable>
      </ScrollView>}

      {step.kind === "saving" && <View style={styles.center}><ActivityIndicator color={colors.avatarGold} /><Text style={styles.muted}>{step.label}</Text></View>}

      {step.kind === "pars" && <ParsStep step={step} problem={problem} onChange={setStep} onConfirm={() => void confirm(step)} onBack={() => setStep({ kind: "search" })} />}
    </SafeAreaView>
  </Modal>;
}

/** The 18 pars: from the scorecard (check, then one tap) or typed (3–6 each). */
function ParsStep({ step, problem, onChange, onConfirm, onBack }: {
  step: Extract<Step, { kind: "pars" }>; problem: string | null; onChange: (s: Step) => void; onConfirm: () => void; onBack: () => void;
}) {
  const manual = step.source === "manual";
  const total = step.pars.reduce<number>((sum, p) => sum + (p ?? 0), 0);
  const complete = step.pars.every((p) => p !== null && p >= 3 && p <= 6) && step.name.trim().length > 0;
  const setPar = (i: number, text: string) => {
    const n = Number(text.replace(/\D/g, "").slice(-1));
    onChange({ ...step, pars: step.pars.map((p, j) => (j === i ? (n >= 3 && n <= 6 ? n : null) : p)) });
  };
  const nine = (from: number) => <View style={styles.nine}>
    {step.pars.slice(from, from + 9).map((par, k) => <View key={from + k} style={styles.hole}>
      <Text style={styles.holeNumber}>{from + k + 1}</Text>
      {manual ? <TextInput value={par === null ? "" : String(par)} onChangeText={(t) => setPar(from + k, t)} keyboardType="number-pad" maxLength={1}
        style={styles.parInput} accessibilityLabel={`Hole ${from + k + 1} par`} />
        : <Text style={styles.par}>{par}</Text>}
    </View>)}
  </View>;
  return <>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {step.typed ? <TextInput value={step.name} onChangeText={(name) => onChange({ ...step, name })} placeholder="Course name" placeholderTextColor={colors.searchFaint} style={styles.nameInput} accessibilityLabel="Course name" />
        : <Text style={styles.title}>{step.name}</Text>}
      {step.note && <Text style={styles.muted}>{step.note}</Text>}
      <Text style={styles.label}>{manual ? "ENTER EACH HOLE'S PAR" : "CHECK THE PARS"}</Text>
      {nine(0)}
      {nine(9)}
      <Text style={styles.muted}>Total par {total || "—"}</Text>
      {problem && <Text style={styles.problem}>{problem}</Text>}
    </ScrollView>
    <View style={styles.foot}>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: !complete }} disabled={!complete} style={[styles.button, !complete && styles.dim]} onPress={onConfirm}>
        <Text style={styles.buttonText}>{manual ? "Save course and pars" : "Use these pars"}</Text>
      </Pressable>
      {!manual && <Pressable accessibilityRole="button" style={styles.link} onPress={() => onChange({ ...step, source: "manual", note: "Fix any hole that's wrong, then save." })}><Text style={styles.linkText}>Something's wrong? Edit the pars</Text></Pressable>}
      <Pressable accessibilityRole="button" style={styles.link} onPress={onBack}><Text style={styles.linkText}>Pick a different course</Text></Pressable>
    </View>
  </>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, minHeight: 52 },
  kicker: { flex: 1, textAlign: "center", fontFamily: fonts.capsBold, fontSize: 12, letterSpacing: 1, color: colors.avatarGold },
  gutter: { paddingHorizontal: gutter },
  content: { paddingHorizontal: gutter, paddingBottom: 140, gap: 8 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.cream, marginTop: 8 },
  label: { fontFamily: fonts.capsBold, fontSize: 12, letterSpacing: 1, color: colors.avatarGold, marginTop: 16 },
  muted: { fontFamily: fonts.regular, fontSize: 15, color: colors.searchMuted },
  credit: { marginTop: 14, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.searchFaint },
  option: { minHeight: minTap + 4, justifyContent: "center", paddingHorizontal: 16, borderRadius: radius.control, borderWidth: 1, borderColor: "rgba(220,196,149,0.4)" },
  optionText: { fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  nine: { flexDirection: "row", gap: 4 },
  hole: { flex: 1, alignItems: "center", gap: 4, paddingVertical: 6, borderRadius: 8, backgroundColor: "rgba(0,0,0,0.22)" },
  holeNumber: { fontFamily: fonts.capsSemibold, fontSize: 11, color: colors.searchMuted },
  par: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  parInput: { width: "100%", textAlign: "center", fontFamily: fonts.bold, fontSize: 18, color: colors.cream, paddingVertical: 2 },
  nameInput: { minHeight: minTap + 4, paddingHorizontal: 14, borderRadius: radius.control, borderWidth: 1, borderColor: "rgba(220,196,149,0.4)", fontFamily: fonts.semibold, fontSize: 18, color: colors.cream, marginTop: 8 },
  problem: { fontFamily: fonts.semibold, fontSize: 14, color: "#ff9b9b", marginTop: 8 },
  foot: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 8, gap: 4 },
  button: { minHeight: 52, borderRadius: 999, backgroundColor: colors.avatarGold, alignItems: "center", justifyContent: "center" },
  buttonText: { fontFamily: fonts.bold, fontSize: 17, color: colors.maroon900 },
  dim: { opacity: 0.45 },
  link: { minHeight: minTap, alignItems: "center", justifyContent: "center" },
  linkText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.avatarGold },
});
