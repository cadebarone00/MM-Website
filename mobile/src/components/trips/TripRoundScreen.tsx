import { useEffect, useState } from "react";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { SymbolView } from "expo-symbols";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { AppModal as Modal } from "~/components/AppModal.tsx";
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
import { WizardNote } from "~/components/setup/Wizard.tsx";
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
type Preview = { teeSets?: { name: string; totalYards?: number }[]; scorecard?: { number: number; par: number }[] };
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
  const [teeInfo, setTeeInfo] = useState<Record<string, { yards?: number; rating?: number | null; slope?: number | null }>>({});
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
    const [reply, scoringCourse] = await Promise.all([
      apiJson<{ course?: Preview }>(`/api/courses/${encodeURIComponent(ref)}`),
      apiJson<{ course?: { tees?: { name: string; rating: number | null; slope: number | null }[] } }>(`/api/rounds/course/${encodeURIComponent(ref)}`),
    ]);
    const preview = reply.ok ? reply.body.course : undefined;
    const info: Record<string, { yards?: number; rating?: number | null; slope?: number | null }> = {};
    for (const t of preview?.teeSets ?? []) info[t.name] = { yards: t.totalYards };
    for (const t of scoringCourse.ok ? scoringCourse.body.course?.tees ?? [] : []) info[t.name] = { ...info[t.name], rating: t.rating, slope: t.slope };
    setTeeInfo(info);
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

  const [sheet, setSheet] = useState<"date" | "tees" | "holes" | "pars" | null>(null);
  const [openSection, setOpenSection] = useState<"teeTimes" | "format" | "skins" | null>(null);
  const dateText = day === null ? "Pick a date" : roundDay(days.find((d) => d.index === day)?.date ?? "");
  const parTotal = pars.reduce<number>((t, p) => t + (p ?? 0), 0);
  const info = tee ? teeInfo[tee] : undefined;
  const teeLine = [parTotal ? `Par ${parTotal}` : null, info?.yards ? `${info.yards} yds` : null, info?.rating != null ? info.rating.toFixed(1) : null, info?.slope != null ? String(info.slope) : null].filter(Boolean).join(" / ");
  const toggle = (name: "teeTimes" | "format" | "skins") => setOpenSection((o) => (o === name ? null : name));

  // Layout (owner 2026-11-30, from a golf app's Round Setup screenshot): list rows with icons, the date + pencil on the
  // course bar, sections that open, one big button at the bottom. Balata's colors and fonts.
  return <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.top}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={searching && (slot || course) ? () => setSearching(false) : onClose} style={styles.back}>
          <SymbolView name="chevron.left" size={20} weight="semibold" tintColor={colors.gold} />
        </Pressable>
        <Text style={styles.heading} accessibilityRole="header">{slot ? `ROUND ${slot.number} SETUP` : "ROUND SETUP"}</Text>
      </View>
      {searching ? <CourseSearch onPick={pick} onByHand={byHand} onCancel={() => slot || course ? setSearching(false) : onClose()} /> : <>
        <ScrollView style={styles.flex} contentContainerStyle={styles.scroll}>
          {locked && <Text style={styles.lockText}>{locks?.reason ?? "This round has started, so it's locked."} Unlock it in Trip Settings → Golf Schedule to change it.</Text>}

          <View style={styles.bar}>
            <Text style={styles.barTitle}>GOLF COURSE</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`Date: ${dateText}. Change`} disabled={locked} onPress={() => setSheet("date")} style={styles.barDate}>
              <Text style={styles.barDateText}>{dateText}</Text>
              {!locked && <SymbolView name="pencil" size={16} tintColor={colors.gold} />}
            </Pressable>
          </View>

          <Row icon="flag" onPress={locked ? undefined : () => setSearching(true)} title={course?.name ?? "Search for a course"} placeholder={!course} />
          {course?.ref && <Row icon="square" iconColor={teeColor(tee)} onPress={locked || !tees?.length ? undefined : () => setSheet("tees")}
            title={tees === null ? "Loading tees…" : tee ?? (tees.length ? "Pick tees" : "No tees listed")} subtitle={teeLine || undefined} placeholder={!tee} />}
          <Row icon="flag.checkered" onPress={locked ? undefined : () => setSheet("holes")} title={`18 Holes  |  Starting Hole ${startHole}`} />
          {course && <Row icon="list.number" onPress={() => setSheet("pars")} title={parsSaved ? `Pars confirmed · Par ${parTotal}` : parsComplete ? `Check the pars · Par ${parTotal}` : "Enter the pars"} accent={!parsSaved} />}

          <View style={styles.sections}>
            <SectionRow title="TEE TIMES" detail={teeTimes.length ? `${teeTimes.length} ${teeTimes.length === 1 ? "group" : "groups"}` : "None yet"} open={openSection === "teeTimes"} onPress={() => toggle("teeTimes")} />
            {openSection === "teeTimes" && <View style={styles.sectionBody}>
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
                <Text style={styles.link}>＋ Add tee time</Text></Pressable>}
            </View>}
            {competitive && <SectionRow title="FORMAT" detail={format} open={openSection === "format"} onPress={() => toggle("format")} />}
            {competitive && openSection === "format" && <View style={[styles.sectionBody, styles.chips]}>{FORMAT_NAMES.map((name) => <Pressable key={name} accessibilityRole="radio" accessibilityState={{ checked: format === name, disabled: locked }} disabled={locked}
              onPress={() => setFormat(name)} style={[styles.chip, format === name && styles.chipOn]}><Text style={[styles.chipText, format === name && styles.chipTextOn]}>{name}</Text></Pressable>)}</View>}
            <SectionRow title="SKINS" detail={skins ? "On" : "Off"} open={openSection === "skins"} onPress={() => toggle("skins")} />
            {openSection === "skins" && <View style={styles.sectionBody}><PillToggle tone="dark" label="Skins this round" value={skins} onChange={setSkins} disabled={locked} /></View>}
            {slot && !locked && !locks?.lockable && <Pressable accessibilityRole="button" onPress={remove} style={styles.sectionRow}><Text style={styles.deleteText}>DELETE ROUND</Text></Pressable>}
          </View>
        </ScrollView>
        <View style={styles.foot}>
          {problem && <Text style={styles.problem}>{problem}</Text>}
          {!locked && !parsComplete && course && <Text style={styles.hint}>Enter all 18 pars to save.</Text>}
        </View>
        {!locked && <Pressable accessibilityRole="button" accessibilityState={{ disabled: !canSave, busy: !!busy }} disabled={!canSave} onPress={() => void save()} style={[styles.save, !canSave && styles.dim]}>
          <SafeAreaView edges={["bottom"]} style={styles.saveInner}>
            {busy ? <View style={styles.loading}><ActivityIndicator color={colors.maroon900} /><Text style={styles.saveText}>{busy}</Text></View> : <Text style={styles.saveText}>Save round</Text>}
          </SafeAreaView>
        </Pressable>}
      </>}

      {sheet === "date" && <PickSheet title="Date" onClose={() => setSheet(null)}
        options={days.map((d) => ({ key: String(d.index), label: roundDay(d.date), on: day === d.index }))}
        empty="Every golf day already has 2 rounds. Add golf days in Trip Settings first." onPick={(k) => { setDay(Number(k)); setSheet(null); }} />}
      {sheet === "tees" && <PickSheet title="Tees" onClose={() => setSheet(null)}
        options={(tees ?? []).map((name) => { const t = teeInfo[name]; return { key: name, label: name, on: tee === name, detail: [t?.yards ? `${t.yards} yds` : null, t?.rating != null ? t.rating.toFixed(1) : null, t?.slope != null ? String(t.slope) : null].filter(Boolean).join(" / ") || undefined, swatch: teeColor(name) }; })}
        onPick={(name) => { setTee(name); if (card[name] && source === "course") { setPars(card[name]); setParsSaved(false); } setSheet(null); }} />}
      {sheet === "holes" && <PickSheet title="Starting hole" onClose={() => setSheet(null)} note="Trip rounds are 18 holes. 9-hole rounds are coming next."
        options={[{ key: "1", label: "Hole 1", on: startHole === 1 }, { key: "10", label: "Hole 10", on: startHole === 10, detail: "Play 10 through 18, then 1 through 9" }]}
        onPick={(k) => { setStartHole(k === "10" ? 10 : 1); setSheet(null); }} />}
      {sheet === "pars" && <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSheet(null)}>
        <View style={styles.sheetTop}><Text style={styles.sheetTitle}>Pars</Text><SheetClose onPress={() => setSheet(null)} /></View>
        <ScrollView contentContainerStyle={styles.sheetBody} keyboardShouldPersistTaps="handled">
          <WizardNote>{parsSaved ? "Confirmed for this round. Scoring uses these." : editPars ? "Enter each hole's par (3–6) from the scorecard." : "From the course's scorecard. Check them, then Save round."}</WizardNote>
          {[0, 9].map((from) => <View key={from} style={styles.nine}>
            {pars.slice(from, from + 9).map((par, k) => <View key={from + k} style={styles.hole}>
              <Text style={styles.holeNumber}>{from + k + 1}</Text>
              {editPars && !locked ? <TextInput value={par === null ? "" : String(par)} onChangeText={(t) => setPar(from + k, t)} keyboardType="number-pad" maxLength={1}
                style={styles.parInput} accessibilityLabel={`Hole ${from + k + 1} par`} />
                : <Text style={styles.par}>{par ?? "–"}</Text>}
            </View>)}
          </View>)}
          <View style={styles.rowBetween}>
            <Text style={styles.muted}>Total par {parTotal || "—"}</Text>
            {!editPars && !locked && <Pressable accessibilityRole="button" onPress={() => setEditPars(true)}><Text style={styles.link}>Edit pars</Text></Pressable>}
          </View>
          <Pressable accessibilityRole="button" onPress={() => setSheet(null)} style={styles.done}><Text style={styles.saveText}>Done</Text></Pressable>
        </ScrollView>
      </Modal>}
    </SafeAreaView>
  </Modal>;
}

/** Tee names → the color of that tee box (the square next to the tees); unknown = outline only. */
function teeColor(name: string | null): string | null {
  const n = (name ?? "").toLowerCase();
  const table: [string, string][] = [["black", "#111111"], ["blue", "#2f6fd6"], ["white", "#ffffff"], ["red", "#d33b3b"], ["gold", "#d9b44a"], ["yellow", "#e8cf3a"], ["green", "#3c9a5f"], ["silver", "#b9bec4"], ["gray", "#8d939a"], ["grey", "#8d939a"], ["orange", "#e88a2e"], ["purple", "#7d4fc4"], ["copper", "#b87333"], ["tan", "#c8a97e"]];
  return table.find(([word]) => n.includes(word))?.[1] ?? null;
}

/** A list row: icon, title (+ subtitle); tappable when it has onPress. */
function Row({ icon, iconColor, title, subtitle, onPress, placeholder, accent }: {
  icon: "flag" | "square" | "flag.checkered" | "list.number"; iconColor?: string | null; title: string; subtitle?: string; onPress?: () => void; placeholder?: boolean; accent?: boolean;
}) {
  return <Pressable accessibilityRole={onPress ? "button" : "text"} disabled={!onPress} onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
    <View style={styles.rowIcon}>
      {icon === "square" ? <View style={[styles.swatch, iconColor ? { backgroundColor: iconColor } : null]} />
        : <SymbolView name={icon} size={22} tintColor={colors.gold} />}
    </View>
    <View style={styles.rowText}>
      <Text style={[styles.rowTitle, (placeholder || accent) && styles.rowTitleAccent]} numberOfLines={2}>{title}</Text>
      {subtitle ? <Text style={styles.rowSub}>{subtitle}</Text> : null}
    </View>
  </Pressable>;
}

/** A section header that opens and closes (TEE TIMES ›). */
function SectionRow({ title, detail, open, onPress }: { title: string; detail?: string; open: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onPress} style={styles.sectionRow}>
    <Text style={styles.sectionTitle}>{title}</Text>
    <SymbolView name={open ? "chevron.down" : "chevron.right"} size={14} weight="semibold" tintColor={colors.gold} />
    <View style={styles.flex} />
    {detail ? <Text style={styles.sectionDetail}>{detail}</Text> : null}
  </Pressable>;
}

/** An 85% slide-up with one choice per row (date, tees, starting hole). */
function PickSheet({ title, options, onPick, onClose, empty, note }: {
  title: string; options: { key: string; label: string; on: boolean; detail?: string; swatch?: string | null }[]; onPick: (key: string) => void; onClose: () => void; empty?: string; note?: string;
}) {
  return <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
    <View style={styles.sheetTop}><Text style={styles.sheetTitle}>{title}</Text><SheetClose onPress={onClose} /></View>
    <ScrollView contentContainerStyle={styles.sheetBody}>
      {note && <WizardNote>{note}</WizardNote>}
      {!options.length && empty && <WizardNote>{empty}</WizardNote>}
      {options.map((o) => <Pressable key={o.key} accessibilityRole="radio" accessibilityState={{ checked: o.on }} onPress={() => onPick(o.key)} style={({ pressed }) => [styles.option, o.on && styles.optionOn, pressed && styles.pressed]}>
        {o.swatch !== undefined && <View style={[styles.swatch, o.swatch ? { backgroundColor: o.swatch } : null]} />}
        <View style={styles.rowText}>
          <Text style={styles.rowTitle}>{o.label}</Text>
          {o.detail ? <Text style={styles.rowSub}>{o.detail}</Text> : null}
        </View>
        {o.on && <SymbolView name="checkmark" size={16} weight="semibold" tintColor={colors.gold} />}
      </Pressable>)}
    </ScrollView>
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
  top: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: gutter, minHeight: 64 },
  back: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.wizardFill },
  heading: { flex: 1, fontFamily: fonts.bold, fontSize: 21, letterSpacing: 0.5, color: colors.cream },
  flex: { flex: 1 },
  gutter: { paddingHorizontal: gutter },
  scroll: { paddingBottom: 32 },
  searchList: { paddingHorizontal: gutter, paddingBottom: 140 },
  credit: { marginTop: 14, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.searchFaint },
  lockText: { marginHorizontal: gutter, marginBottom: 10, padding: 12, borderRadius: radius.control, borderWidth: 1, borderColor: colors.gold, fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 52, paddingHorizontal: gutter, backgroundColor: "rgba(0,0,0,0.22)" },
  barTitle: { fontFamily: fonts.capsBold, fontSize: 15, letterSpacing: 1, color: colors.wizardMuted },
  barDate: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: minTap },
  barDateText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.gold },
  row: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 76, paddingHorizontal: gutter, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(220,196,149,0.25)", backgroundColor: colors.wizardFill },
  rowIcon: { width: 30, alignItems: "center" },
  rowText: { flex: 1, minWidth: 0, gap: 3 },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 18, color: colors.cream },
  rowTitleAccent: { color: colors.gold },
  rowSub: { fontFamily: fonts.regular, fontSize: 15, color: colors.wizardMuted },
  swatch: { width: 24, height: 24, borderRadius: 5, borderWidth: 2, borderColor: colors.cream },
  pressed: { opacity: 0.7 },
  sections: { paddingTop: 8 },
  sectionRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 50, paddingHorizontal: gutter },
  sectionTitle: { fontFamily: fonts.capsBold, fontSize: 16, letterSpacing: 1, color: colors.wizardMuted },
  sectionDetail: { fontFamily: fonts.regular, fontSize: 15, color: colors.wizardMuted },
  sectionBody: { gap: 10, paddingHorizontal: gutter, paddingBottom: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.gold, justifyContent: "center" },
  chipOn: { backgroundColor: colors.gold },
  chipText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  chipTextOn: { color: colors.maroon900 },
  teeRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: minTap },
  teeLabel: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  teeValue: { fontFamily: fonts.semibold, fontSize: 16, color: colors.wizardMuted },
  remove: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  add: { minHeight: minTap, justifyContent: "center" },
  link: { fontFamily: fonts.semibold, fontSize: 15, color: colors.gold },
  deleteText: { fontFamily: fonts.capsBold, fontSize: 16, letterSpacing: 1, color: "#ff9b9b" },
  loading: { flexDirection: "row", alignItems: "center", gap: 10 },
  foot: { paddingHorizontal: gutter, gap: 4 },
  save: { backgroundColor: colors.gold },
  saveInner: { minHeight: 64, alignItems: "center", justifyContent: "center" },
  saveText: { fontFamily: fonts.semibold, fontSize: 19, color: colors.maroon900 },
  dim: { opacity: 0.5 },
  hint: { textAlign: "center", fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted, paddingBottom: 6 },
  problem: { fontFamily: fonts.semibold, fontSize: 14, color: "#ff9b9b", textAlign: "center", paddingBottom: 6 },
  sheetTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: gutter },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  sheetBody: { paddingHorizontal: gutter, paddingBottom: 40, gap: 10 },
  option: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 60, paddingHorizontal: 14, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  optionOn: { borderWidth: 1, borderColor: colors.gold },
  nine: { flexDirection: "row", gap: 4 },
  hole: { flex: 1, alignItems: "center", gap: 4, paddingVertical: 6, borderRadius: 8, backgroundColor: colors.wizardFill },
  holeNumber: { fontFamily: fonts.capsSemibold, fontSize: 11, color: colors.wizardMuted },
  par: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  parInput: { width: "100%", textAlign: "center", fontFamily: fonts.bold, fontSize: 18, color: colors.cream, paddingVertical: 2 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  muted: { fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted },
  done: { minHeight: 52, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: colors.gold, marginTop: 8 },
});
