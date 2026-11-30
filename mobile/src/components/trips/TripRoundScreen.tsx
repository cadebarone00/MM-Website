import { useEffect, useState } from "react";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { SymbolView } from "expo-symbols";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { roundDay } from "@/lib/platform/golfTab";
import { defaultRoundComp, type RoundCompSettings } from "@/lib/platform/roundCompetition";
import { roundLocks } from "@/lib/platform/roundLocks";
import { FORMAT_NAMES, type SetupBasis } from "@/lib/platform/savedTripSetup";
import { addRoundSlot, daysWithRoom, moveRoundSlot, removeRoundSlot } from "@/lib/platform/tripRoundSlots";
import { tripSchedule, type ScheduleSlot } from "@/lib/platform/tripScheduleView";
import type { TripRoundScoring } from "@/lib/platform/tripScoring";
import { PillToggle } from "~/components/PillToggle.tsx";
import { SearchBar, SearchNote, SearchProblem, SearchRow } from "~/components/Search.tsx";
import { SettingsSection } from "~/components/settings/SettingsParts.tsx";
import { WizardChoices, WizardNote } from "~/components/setup/Wizard.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";
import { apiJson, apiRaw } from "~/lib/api.ts";
import { COURSE_DEBOUNCE_MS, courseLine, coursePlace, courseSearchError, isRecentCourse, RECENT_COURSES_KEY, type CourseResult } from "~/lib/courses.ts";
import { useRecents } from "~/lib/useRecents.ts";
import { colors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";

/**
 * Golf Schedule → ＋ Add Round, or tap a round's box (project_specs.md "Golf Schedule — Add Round + a round screen",
 * 2026-11-29). Organizer only. Play's setup look: date, course (search), tees, the scorecard's 18 pars (check, edit or
 * type), starting hole, tee times, format and skins, then Save round. One save writes every setting of the round
 * (useTripSetup.writeMany), then the pars are confirmed (round-pars), so the round is ready to start. Delete round for a
 * round that hasn't started. A started round is locked (organizer can unlock in Trip Settings).
 */
type WriteMany = (patch: Record<string, unknown>) => Promise<boolean>;
type Course = { ref: string | null; name: string; place: string; par: number | null };
type Search = { status: "idle" } | { status: "loading" } | { status: "done"; courses: CourseResult[]; attribution: string } | { status: "error"; message: string };
type Preview = { teeSets?: { name: string }[]; scorecard?: { number: number; par: number }[] };
const blankPars = (): (number | null)[] => Array(18).fill(null);
const pad = (n: number) => String(n).padStart(2, "0");
const timeLabel = (t: string) => { const [h, m] = t.split(":").map(Number); return Number.isFinite(h) ? `${h % 12 || 12}:${pad(m)} ${h < 12 ? "AM" : "PM"}` : t; };
const bump = (t: string) => { const [h, m] = t.split(":").map(Number); const total = (h * 60 + m + 10) % (24 * 60); return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`; };

export function TripRoundScreen({ tripId, slot, values, basis, writeMany, competitive, players, scoring, onClose, onSaved }: {
  tripId: string; slot: ScheduleSlot | null; values: Record<string, unknown>; basis: SetupBasis; writeMany: WriteMany;
  competitive: boolean; players: number; scoring: TripRoundScoring | null; onClose: () => void; onSaved: () => void;
}) {
  const key = slot?.key ?? null;
  const picked = key ? (values.pickedCourses as Record<string, { ref?: string; name?: string; place?: string; par?: number | null; settings?: { tees?: string } }> | undefined)?.[key] : undefined;
  const today = new Date().toLocaleDateString("en-CA");
  const locks = slot ? roundLocks(slot, today, scoring, values.unlockedRounds as Record<string, boolean> | undefined) : null;
  const locked = !!locks?.round;
  const room = daysWithRoom(values, basis);
  const days = tripSchedule(values, basis).days.filter((d) => d.index === slot?.day || room.some((r) => r.index === d.index));

  const [day, setDay] = useState<number | null>(slot?.day ?? room[0]?.index ?? null);
  const [course, setCourse] = useState<Course | null>(slot && slot.course !== "Course TBD" ? { ref: picked?.ref ?? null, name: slot.course, place: picked?.place ?? "", par: picked?.par ?? null } : null);
  const [tees, setTees] = useState<string[] | null>(null);
  const [tee, setTee] = useState<string | null>((key && (values.roundTees as Record<string, { tee?: string | null }> | undefined)?.[key]?.tee) ?? picked?.settings?.tees ?? null);
  const [card, setCard] = useState<Record<string, number[]>>({}); // tee → pars from the scorecard
  const [pars, setPars] = useState<(number | null)[]>(blankPars());
  const [source, setSource] = useState<"course" | "manual">("course");
  const [parsSaved, setParsSaved] = useState(false); // the round already has confirmed pars, unchanged
  const [editPars, setEditPars] = useState(false);
  const [startHole, setStartHole] = useState<1 | 10>(key && (values.roundStartHoles as Record<string, number> | undefined)?.[key] === 10 ? 10 : 1);
  const [teeTimes, setTeeTimes] = useState<string[]>(slot?.teeTimes ?? []);
  const comp = key ? (values.compFormats as Record<string, RoundCompSettings> | undefined)?.[key] : undefined;
  const [format, setFormat] = useState<string>(comp?.format ?? "Singles");
  const [skins, setSkins] = useState<boolean>(!!(key && (values.skinsRounds as Record<string, boolean> | undefined)?.[key]));
  const [searching, setSearching] = useState(!slot);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  // An existing round: its confirmed pars (if any) and its course's tees.
  useEffect(() => {
    if (!slot) return;
    void apiRaw<{ snapshot?: { pars?: number[] } | null }>(`/api/golf-trips/${encodeURIComponent(tripId)}/round-pars?round=${slot.number}`).then((r) => {
      const saved = r.body?.snapshot?.pars;
      if (saved?.length === 18) { setPars(saved); setParsSaved(true); }
    });
    if (picked?.ref) void loadCourse(picked.ref, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** A course's tees + scorecard pars. `fresh` = just picked: use its pars (else keep the round's saved ones). */
  async function loadCourse(ref: string, fresh: boolean) {
    setTees(null);
    const reply = await apiJson<{ course?: Preview }>(`/api/courses/${encodeURIComponent(ref)}`);
    const preview = reply.ok ? reply.body.course : undefined;
    const names = (preview?.teeSets ?? []).map((t) => t.name).filter(Boolean);
    const scorecard = [...(preview?.scorecard ?? [])].sort((a, b) => a.number - b.number).map((h) => h.par);
    setTees(names);
    const byTee: Record<string, number[]> = {};
    if (scorecard.length === 18) for (const name of names.length ? names : [""]) byTee[name] = scorecard;
    setCard(byTee);
    if (fresh) {
      const first = names[0] ?? null;
      setTee(first);
      if (scorecard.length === 18) { setPars(scorecard); setSource("course"); setEditPars(false); }
      else { setPars(blankPars()); setSource("manual"); setEditPars(true); }
      setParsSaved(false);
    }
    if (!reply.ok) setProblem("Couldn't load this course's scorecard. You can enter the pars by hand.");
  }

  const pick = (c: CourseResult) => {
    setCourse({ ref: c.ref, name: c.name, place: coursePlace(c), par: c.par });
    setSearching(false); setProblem(null);
    void loadCourse(c.ref, true);
  };
  const byHand = (name: string) => {
    setCourse({ ref: null, name, place: "", par: null });
    setSearching(false); setTees([]); setTee(null); setPars(blankPars()); setSource("manual"); setEditPars(true); setParsSaved(false);
  };
  const setPar = (i: number, text: string) => {
    const n = Number(text.replace(/\D/g, "").slice(-1));
    setPars((p) => p.map((v, j) => (j === i ? (n >= 3 && n <= 6 ? n : null) : v)));
    setSource("manual"); setParsSaved(false);
  };

  const parsComplete = pars.every((p) => p !== null && p >= 3 && p <= 6);
  const canSave = !locked && day !== null && !!course?.name.trim() && parsComplete && !busy;

  async function save() {
    if (!canSave || day === null || !course) return;
    setBusy("Saving the round…"); setProblem(null);
    // 1. Where the round goes: a new slot, the same one, or a new day (settings carried).
    let target = key;
    let patch: Record<string, unknown> = {};
    if (!key) {
      const added = addRoundSlot(values, basis, day);
      if (!added) { setBusy(null); setProblem("That day already has 2 rounds. Pick another day."); return; }
      target = added.key; patch = added.patch;
    } else if (day !== slot!.day) {
      const moved = moveRoundSlot(values, basis, key, day);
      if (!moved) { setBusy(null); setProblem("That day already has 2 rounds. Pick another day."); return; }
      target = moved.key; patch = moved.patch;
    }
    const merged = { ...values, ...patch };
    const field = (name: string) => ({ ...((merged[name] as object) ?? {}) });
    patch.pickedCourses = { ...field("pickedCourses"), [target!]: course.ref ? { ref: course.ref, name: course.name.trim(), place: course.place, par: course.par, ...(tee ? { settings: { tees: tee } } : {}) } : { name: course.name.trim() } };
    patch.roundTees = { ...field("roundTees"), [target!]: { tee, perHole: false, holeTees: {} } };
    patch.teeTimes = { ...field("teeTimes"), [target!]: teeTimes };
    patch.roundStartHoles = { ...field("roundStartHoles"), [target!]: startHole };
    if (competitive) patch.compFormats = { ...field("compFormats"), [target!]: { ...(comp ?? defaultRoundComp(players)), format } };
    patch.skinsRounds = { ...field("skinsRounds"), [target!]: skins };
    if (skins && values.skinsOn !== true) patch.skinsOn = true;
    if (!(await writeMany(patch))) { setBusy(null); setProblem("Couldn't save the round. Check your connection and try again."); return; }

    // 2. Its pars (the round must be saved first: the server checks course pars against the saved course + tees).
    if (!parsSaved) {
      setBusy("Saving the pars…");
      const number = tripSchedule({ ...values, ...patch }, basis).slots.find((s) => s.key === target)?.number;
      const confirm = (from: "course" | "manual") => apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/round-pars`,
        { method: "POST", body: { action: "confirm", round: number, source: from, pars } });
      let reply = await confirm(course.ref ? source : "manual");
      if (reply.status === 409 && source === "course") reply = await confirm("manual"); // scorecard didn't match exactly: keep these pars as typed
      if (reply.status !== 200) { setBusy(null); setProblem(`The round saved, but its pars didn't: ${reply.body?.error ?? "try again"}.`); return; }
    }
    setBusy(null);
    onSaved();
  }

  function remove() {
    if (!key) return;
    Alert.alert(`Delete Round ${slot!.number}?`, `${slot!.course} on ${roundDay(slot!.date)} comes off the schedule, with its tee times and settings.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete round", style: "destructive", onPress: async () => {
        setBusy("Deleting…");
        const ok = await writeMany(removeRoundSlot(values, basis, key));
        setBusy(null);
        if (ok) onSaved(); else setProblem("Couldn't delete the round. A round that has opened for scoring can't be deleted.");
      } },
    ]);
  }

  const title = slot ? `Round ${slot.number}` : "Add Round";
  return <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={styles.top}>
        <SheetClose onPress={onClose} />
        <Text style={styles.heading} accessibilityRole="header">{title}</Text>
        <View style={{ width: 36 }} />
      </View>
      {searching ? <CourseSearch onPick={pick} onByHand={byHand} onCancel={() => slot || course ? setSearching(false) : onClose()} /> : <>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
            {locked && <View style={styles.lock}><Text style={styles.lockText}>{locks?.reason ?? "This round has started, so it's locked."} Unlock it in Trip Settings → Golf Schedule to change it.</Text></View>}

            <SettingsSection title="Date">
              <View style={styles.chips}>
                {days.map((d) => <Pressable key={d.index} accessibilityRole="radio" accessibilityState={{ checked: day === d.index, disabled: locked }} disabled={locked}
                  onPress={() => setDay(d.index)} style={[styles.chip, day === d.index && styles.chipOn]}>
                  <Text style={[styles.chipText, day === d.index && styles.chipTextOn]}>{roundDay(d.date)}</Text>
                </Pressable>)}
                {!days.length && <WizardNote>Every golf day already has 2 rounds. Add golf days in Trip Settings first.</WizardNote>}
              </View>
            </SettingsSection>

            <SettingsSection title="Course">
              {course ? <View style={styles.picked}>
                <View style={styles.pickedText}>
                  <Text style={styles.pickedName} numberOfLines={2}>{course.name}</Text>
                  {course.place ? <Text style={styles.pickedPlace}>{course.place}</Text> : null}
                </View>
                {!locked && <Pressable accessibilityRole="button" accessibilityLabel="Change course" onPress={() => setSearching(true)}><Text style={styles.change}>Change</Text></Pressable>}
              </View> : <Pressable accessibilityRole="button" onPress={() => setSearching(true)} style={styles.search}>
                <SymbolView name="magnifyingglass" size={17} tintColor={colors.paperInkSoft} />
                <Text style={styles.searchText}>Search for a course</Text>
              </Pressable>}
            </SettingsSection>

            {course?.ref && <SettingsSection title="Tees">
              {tees === null ? <View style={styles.loading}><ActivityIndicator color={colors.goldBright} /><WizardNote>Loading the scorecard…</WizardNote></View>
                : tees.length ? <View style={styles.chips}>{tees.map((name) => <Pressable key={name} accessibilityRole="radio" accessibilityState={{ checked: tee === name, disabled: locked }} disabled={locked}
                  onPress={() => { setTee(name); if (card[name] && source === "course") { setPars(card[name]); setParsSaved(false); } }} style={[styles.chip, tee === name && styles.chipOn]}>
                  <Text style={[styles.chipText, tee === name && styles.chipTextOn]}>{name}</Text></Pressable>)}</View>
                : <WizardNote>No tees listed for this course.</WizardNote>}
            </SettingsSection>}

            {course && <SettingsSection title="Pars">
              <View style={styles.group}>
                <WizardNote>{parsSaved ? "Confirmed for this round. Scoring uses these." : editPars ? "Enter each hole's par (3–6) from the scorecard." : "From the course's scorecard. Check them before saving."}</WizardNote>
                {[0, 9].map((from) => <View key={from} style={styles.nine}>
                  {pars.slice(from, from + 9).map((par, k) => <View key={from + k} style={styles.hole}>
                    <Text style={styles.holeNumber}>{from + k + 1}</Text>
                    {editPars && !locked ? <TextInput value={par === null ? "" : String(par)} onChangeText={(t) => setPar(from + k, t)} keyboardType="number-pad" maxLength={1}
                      style={styles.parInput} accessibilityLabel={`Hole ${from + k + 1} par`} />
                      : <Text style={styles.par}>{par ?? "–"}</Text>}
                  </View>)}
                </View>)}
                <View style={styles.rowBetween}>
                  <Text style={styles.muted}>Total par {pars.reduce<number>((s, p) => s + (p ?? 0), 0) || "—"}</Text>
                  {!editPars && !locked && <Pressable accessibilityRole="button" onPress={() => setEditPars(true)}><Text style={styles.change}>Edit pars</Text></Pressable>}
                </View>
              </View>
            </SettingsSection>}

            <SettingsSection title="Starting hole">
              <View style={styles.group}>
                <WizardChoices label="Tee off on" value={startHole} options={[[1, "Hole 1"], [10, "Hole 10"]]} onChange={(h) => !locked && setStartHole(h)} />
                {startHole === 10 && <WizardNote>Groups play 10 through 18, then 1 through 9.</WizardNote>}
              </View>
            </SettingsSection>

            <SettingsSection title="Tee times">
              <View style={styles.group}>
                <WizardNote>Each tee time is one group.</WizardNote>
                {teeTimes.map((t, i) => {
                  const fixed = locked || !!locks?.tee(i);
                  return <View key={i} style={styles.teeRow}>
                    <Text style={styles.teeLabel}>Group {i + 1}</Text>
                    {fixed ? <Text style={styles.teeValue}>{timeLabel(t)}</Text>
                      : <DateTimePicker value={new Date(2000, 0, 1, Number(t.split(":")[0]) || 8, Number(t.split(":")[1]) || 0)} mode="time" display="compact" minuteInterval={5}
                        onChange={(e: DateTimePickerEvent, d?: Date) => { if (e.type === "set" && d) setTeeTimes((list) => list.map((x, j) => (j === i ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : x))); }}
                        themeVariant="dark" accentColor={colors.gold} accessibilityLabel={`Group ${i + 1} tee time`} />}
                    {!fixed && <Pressable accessibilityRole="button" accessibilityLabel={`Remove group ${i + 1}`} onPress={() => setTeeTimes((list) => list.filter((_, j) => j !== i))} style={styles.remove}>
                      <SymbolView name="xmark" size={14} tintColor={colors.wizardMuted} /></Pressable>}
                  </View>;
                })}
                {!locked && teeTimes.length < 16 && <Pressable accessibilityRole="button" onPress={() => setTeeTimes((list) => [...list, list.at(-1) ? bump(list.at(-1)!) : "08:00"])} style={styles.add}>
                  <Text style={styles.change}>＋ Add tee time</Text></Pressable>}
              </View>
            </SettingsSection>

            {competitive && <SettingsSection title="Format">
              <View style={styles.chips}>{FORMAT_NAMES.map((name) => <Pressable key={name} accessibilityRole="radio" accessibilityState={{ checked: format === name, disabled: locked }} disabled={locked}
                onPress={() => setFormat(name)} style={[styles.chip, format === name && styles.chipOn]}><Text style={[styles.chipText, format === name && styles.chipTextOn]}>{name}</Text></Pressable>)}</View>
            </SettingsSection>}

            <SettingsSection title="Skins">
              <PillToggle tone="dark" label="Skins this round" value={skins} onChange={setSkins} disabled={locked} />
            </SettingsSection>

            {slot && !locked && !locks?.lockable && <Pressable accessibilityRole="button" onPress={remove} style={styles.delete}><Text style={styles.deleteText}>Delete round</Text></Pressable>}
          </ScrollView>
        </KeyboardAvoidingView>
        <View style={styles.foot}>
          {problem && <Text style={styles.problem}>{problem}</Text>}
          {!locked && <Pressable accessibilityRole="button" accessibilityState={{ disabled: !canSave, busy: !!busy }} disabled={!canSave} onPress={() => void save()} style={[styles.save, !canSave && styles.dim]}>
            {busy ? <View style={styles.loading}><ActivityIndicator color={colors.maroon900} /><Text style={styles.saveText}>{busy}</Text></View> : <Text style={styles.saveText}>Save round</Text>}
          </Pressable>}
          {!locked && !parsComplete && course && <Text style={styles.hint}>Enter all 18 pars to save.</Text>}
        </View>
      </>}
    </SafeAreaView>
  </Modal>;
}

/** Course search (standard search look): recents before typing, results after 2 letters, or enter a course by hand. */
function CourseSearch({ onPick, onByHand, onCancel }: { onPick: (c: CourseResult) => void; onByHand: (name: string) => void; onCancel: () => void }) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<Search>({ status: "idle" });
  const { recents, remember } = useRecents(RECENT_COURSES_KEY, isRecentCourse);
  const words = query.trim();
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
  const choose = (c: CourseResult) => { remember({ id: c.ref, ref: c.ref, name: c.name, city: c.city, state: c.state, par: c.par }); onPick(c); };
  return <>
    <View style={styles.gutter}><SearchBar value={query} onChange={setQuery} onBack={onCancel} placeholder="Course, club, or city" autoFocus maxLength={100} /></View>
    <ScrollView contentContainerStyle={styles.searchList} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      {words.length >= 2 ? (search.status === "loading" ? <SearchNote>Searching…</SearchNote>
        : search.status === "error" ? <SearchProblem>{search.message}</SearchProblem>
        : search.status === "done" && !search.courses.length ? <SearchNote>{`No results for “${words}”. Try the club name or the city.`}</SearchNote>
        : search.status === "done" ? <>
          {search.courses.map((c) => <SearchRow key={c.ref} title={c.name} subtitle={courseLine(c)} icon="flag" onPress={() => choose(c)} />)}
          {search.attribution ? <Text style={styles.credit}>{search.attribution}</Text> : null}
        </> : null)
        : recents.length ? <>{recents.map((c) => <SearchRow key={c.id} title={c.name} subtitle={courseLine(c)} icon="flag" onPress={() => choose(c)} />)}</>
        : <SearchNote>Search for the round's course by name, club or city.</SearchNote>}
      {words.length >= 2 && search.status !== "loading" && <SearchRow title={`Enter “${words}” by hand`} subtitle="Type its 18 pars from the scorecard" icon="plus" onPress={() => onByHand(words)} />}
    </ScrollView>
  </>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, minHeight: 52 },
  heading: { flex: 1, textAlign: "center", fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  flex: { flex: 1 },
  gutter: { paddingHorizontal: gutter },
  content: { gap: 24, paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 32 },
  searchList: { paddingHorizontal: gutter, paddingBottom: 140 },
  credit: { marginTop: 14, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.searchFaint },
  group: { gap: 10 },
  lock: { padding: 12, borderRadius: radius.control, borderWidth: 1, borderColor: colors.gold, backgroundColor: colors.wizardFill },
  lockText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.gold, justifyContent: "center" },
  chipOn: { backgroundColor: colors.gold },
  chipText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  chipTextOn: { color: colors.maroon900 },
  picked: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.gold, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  pickedText: { flex: 1, minWidth: 0 },
  pickedName: { fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  pickedPlace: { fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
  change: { fontFamily: fonts.semibold, fontSize: 14, color: colors.gold, textDecorationLine: "underline" },
  search: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 15, borderWidth: 1, borderColor: colors.paperBorder, borderRadius: radius.control, backgroundColor: colors.paper },
  searchText: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.paperInkSoft },
  loading: { flexDirection: "row", alignItems: "center", gap: 10 },
  nine: { flexDirection: "row", gap: 4 },
  hole: { flex: 1, alignItems: "center", gap: 4, paddingVertical: 6, borderRadius: 8, backgroundColor: colors.wizardFill },
  holeNumber: { fontFamily: fonts.capsSemibold, fontSize: 11, color: colors.wizardMuted },
  par: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  parInput: { width: "100%", textAlign: "center", fontFamily: fonts.bold, fontSize: 18, color: colors.cream, paddingVertical: 2 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  muted: { fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted },
  teeRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: minTap },
  teeLabel: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  teeValue: { fontFamily: fonts.semibold, fontSize: 16, color: colors.wizardMuted },
  remove: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  add: { minHeight: minTap, justifyContent: "center" },
  delete: { minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: radius.control, borderWidth: 1, borderColor: "#ff9b9b" },
  deleteText: { fontFamily: fonts.semibold, fontSize: 16, color: "#ff9b9b" },
  foot: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 8, gap: 6 },
  save: { minHeight: 52, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: colors.gold },
  saveText: { fontFamily: fonts.semibold, fontSize: 17, color: colors.maroon900 },
  dim: { opacity: 0.45 },
  hint: { textAlign: "center", fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
  problem: { fontFamily: fonts.semibold, fontSize: 14, color: "#ff9b9b", textAlign: "center" },
});
