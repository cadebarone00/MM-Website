import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import type { Rundown } from "@/lib/platform/competitionLock";
import { roundCountsForHandicap } from "@/lib/platform/predictBets";
import { teamWinOf } from "@/lib/platform/teamWin";
import { GlassSegments } from "./GlassSegments.tsx";
import { sideGameOnRound } from "@/lib/platform/tripSideGames";
import { BackButton } from "~/components/BackButton.tsx";
import { DRAFT_TRIP_ID } from "~/lib/draftTripServer.ts";
import { AddDateTime } from "~/components/AddDateTime.tsx";
import { useEffect, useRef, useState } from "react";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { SymbolView } from "expo-symbols";
import { Alert, Animated, Easing, Modal as NativeModal, Pressable, StyleSheet, Switch, Text, TextInput, useWindowDimensions, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { roundDay } from "@/lib/platform/golfTab";
import { defaultRoundComp, type RoundCompSettings } from "@/lib/platform/roundCompetition";
import { roundLocks } from "@/lib/platform/roundLocks";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { addRoundSlot, daysWithRoom, moveRoundSlot, removeRoundSlot } from "@/lib/platform/tripRoundSlots";
import { tripSchedule, type ScheduleSlot } from "@/lib/platform/tripScheduleView";
import type { TripRoundScoring } from "@/lib/platform/tripScoring";
import { SearchBar, SearchNote, SearchProblem, SearchRow } from "~/components/Search.tsx";
import { WizardNote } from "~/components/setup/Wizard.tsx";
import { PAIR_FORMATS, RoundFormat, RoundUnlock, StartGroups } from "./TripSetupEditors.tsx";
import { stablefordMixError } from "@/lib/platform/countingScores";
import { useDragToClose } from "~/components/dragToClose.ts";
import { GlassBacking, useGlass } from "~/components/Glass.tsx";
import { StartRoundPage, YourRoundBox } from "~/components/round/StartRoundPage.tsx";
import { tripRoundPreviewData } from "~/lib/startRoundData.ts";
import { SheetGrabber } from "~/components/SheetGrabber.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";
import { SaveButton } from "~/components/SaveButton.tsx";
import { apiJson, apiRaw } from "~/lib/api.ts";
import { COURSE_DEBOUNCE_MS, courseLine, coursePlace, courseSearchError, isRecentCourse, RECENT_COURSES_KEY, type CourseResult } from "~/lib/courses.ts";
import { useRecents } from "~/lib/useRecents.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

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
type Preview = { teeSets?: { name: string; totalYards?: number }[]; scorecard?: { number: number; par: number; yards?: Record<string, number> }[] };
const blankPars = (): (number | null)[] => Array(18).fill(null);
const pad = (n: number) => String(n).padStart(2, "0");
const timeLabel = (t: string) => { const [h, m] = t.split(":").map(Number); return Number.isFinite(h) ? `${h % 12 || 12}:${pad(m)} ${h < 12 ? "AM" : "PM"}` : t; };
const bump = (t: string) => { const [h, m] = t.split(":").map(Number); const total = (h * 60 + m + 10) % (24 * 60); return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`; };

export function TripRoundScreen({ tripId, slot, values, basis, writeMany, competitive, players, scoring, onClose, onSaved, onEditCompetition, saveWith, tripInfo, rundownFor }: {
  /** The competition rundown before turning on a round that locks it (Round Moments Step 5d). */ rundownFor?: (round: number) => Rundown | null;
  tripId: string; slot: ScheduleSlot | null; values: Record<string, unknown>; basis: SetupBasis; writeMany: WriteMany;
  saveWith?: (build: (latest: Record<string, unknown>) => Record<string, unknown> | null) => Promise<boolean>;
  competitive: boolean; players: number; scoring: TripRoundScoring | null; onClose: () => void; onSaved: () => void;
  /** Edit next to a competition: leaves this screen for Trip Settings → Team / Individual Competition, where it's changed. */
  onEditCompetition?: (kind: "team" | "individual") => void;
  /** The trip, for the Round Preview's top (name, place, dates). */
  tripInfo?: { name: string; destination: string | null; startDate: string; endDate: string };
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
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
  const [yards, setYards] = useState<Record<string, (number | null)[]>>({}); // tee → each hole's yards
  const [pars, setPars] = useState<(number | null)[]>(blankPars());
  const [source, setSource] = useState<"course" | "manual">("course");
  const [parsSaved, setParsSaved] = useState(false); // the round already has confirmed pars, unchanged
  const [editPars, setEditPars] = useState(false);
  const [startHole, setStartHole] = useState<1 | 10>(key && (values.roundStartHoles as Record<string, number> | undefined)?.[key] === 10 ? 10 : 1);
  const [teeTimes, setTeeTimes] = useState<string[]>(slot?.teeTimes ?? []);
  const comp = key ? (values.compFormats as Record<string, RoundCompSettings> | undefined)?.[key] : undefined;
  // The round's team comp is changed right here on the Comp tab and saved with the round (owner 2026-12-16, replacing the
  // 2026-11-30 "only in Trip Settings → Team Competition"). A new round still saves with a format so it's ready.
  const comps = values.localCompetitionType as { individual?: string | null; team?: string | null } | undefined;
  const [compDraft, setCompDraft] = useState<RoundCompSettings>(() => comp ?? defaultRoundComp(players));
  const [inComp, setInComp] = useState(!key || (values.compRounds as Record<string, boolean> | undefined)?.[key] !== false);
  const format = compDraft.format;
  const teamCompEdits = competitive && !!comps?.team;
  // Team won on strokes (owner 2026-12-16): a round only needs whether it counts and Gross or Net; no match settings.
  const strokesComp = teamCompEdits && teamWinOf(values).by !== "points";
  // Same rule as the Games tab (lib/platform/tripSkins.ts): with Skins on, a round is in unless switched off.
  const [skins, setSkins] = useState<boolean>(!!key && values.skinsOn === true && (values.skinsRounds as Record<string, boolean> | undefined)?.[key] !== false);
  // Longest Drive / Closest to the Pin, per round (owner 2026-12-16).
  const [drive, setDrive] = useState<boolean>(sideGameOnRound(values, "drive", key));
  const [pin, setPin] = useState<boolean>(sideGameOnRound(values, "pin", key));
  const [searching, setSearching] = useState(!slot);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  // An existing round: its confirmed pars (if any) and its course's tees.
  useEffect(() => {
    if (!slot) return;
    void apiRaw<{ snapshot?: { pars?: number[] } | null }>(`/api/golf-trips/${encodeURIComponent(tripId)}/round-pars?round=${slot.number}`).then((r) => {
      const saved = r.body?.snapshot?.pars;
      if (saved?.length === 18) { setPars(saved); setParsSaved(true); }
      setParsChecked(true);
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
    const holes = [...(preview?.scorecard ?? [])].sort((a, b) => a.number - b.number) as { yards?: Record<string, number> }[];
    setYards(Object.fromEntries(names.map((name) => [name, holes.map((h) => h.yards?.[name] ?? null)])));
    if (fresh) {
      const first = names[0] ?? null;
      setTee(first);
      if (scorecard.length === 18) { setPars(scorecard); setSource("course"); setEditPars(false); }
      else { setPars(blankPars()); setSource("manual"); setEditPars(true); }
      setParsSaved(false);
    }
    if (!reply.ok) setProblem("Couldn't load this course's scorecard. You can enter the pars by hand.");
  }

  // Picking a course (owner 2026-12-16, like Play): the round's settings pull up from the bottom.
  const { height: screenHeight } = useWindowDimensions();
  const rise = useRef(new Animated.Value(0)).current;
  const pullUp = () => { rise.setValue(1); Animated.timing(rise, { toValue: 0, duration: 340, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); };
  const pick = (c: CourseResult) => {
    setCourse({ ref: c.ref, name: c.name, place: coursePlace(c), par: c.par });
    setSearching(false); setProblem(null); pullUp();
    void loadCourse(c.ref, true);
  };
  const byHand = (name: string) => {
    setCourse({ ref: null, name, place: "", par: null });
    setSearching(false); setTees([]); setTee(null); setPars(blankPars()); setSource("manual"); setEditPars(true); setParsSaved(false); pullUp();
  };
  const setPar = (i: number, text: string) => {
    const n = Number(text.replace(/\D/g, "").slice(-1));
    setPars((p) => p.map((v, j) => (j === i ? (n >= 3 && n <= 6 ? n : null) : v)));
    setSource("manual"); setParsSaved(false);
  };

  const parsComplete = pars.every((p) => p !== null && p >= 3 && p <= 6);
  // Save button (owner 2026-11-30, same as Trip Settings): grey "Saved" when nothing changed, gold "Save" once something
  // has. A new round always has something to save; an existing one compares against how it opened, plus its pars.
  const current = JSON.stringify({ day, ref: course?.ref ?? null, name: course?.name ?? null, tee, startHole, teeTimes, compDraft, inComp, skins, drive, pin });
  const [opened] = useState(current);
  const [parsChecked, setParsChecked] = useState(!slot); // the saved-pars check has answered (no "Save" flash while it loads)
  const dirty = !slot || current !== opened || (parsChecked && !parsSaved);
  const canSave = !locked && dirty && day !== null && !!course?.name.trim() && parsComplete && !busy;
  // Trip builder (owner 2026-12-16): no Save button; leaving the page saves the round. A round that can't be saved yet
  // (no course, pars missing) asks to keep editing or discard.
  const autoSave = tripId === DRAFT_TRIP_ID;
  const leave = (go: () => void) => {
    if (!autoSave || !dirty || locked || busy) return go();
    if (canSave) { void save().then((ok) => { if (ok) go(); }); return; }
    if (!(slot ? current !== opened : !!course)) return go();
    Alert.alert("Round not finished", undefined, [{ text: "Keep editing", style: "cancel" }, { text: "Discard", style: "destructive", onPress: go }]);
  };
  // Edit next to a competition leaves for Trip Settings; changes typed here would be lost, so ask first.
  const editComp = (kind: "team" | "individual") => {
    const go = () => { onClose(); onEditCompetition?.(kind); };
    if (autoSave) return leave(go);
    if (!(slot ? current !== opened : !!course)) return go();
    Alert.alert("Leave without saving?", "Your changes to this round won't be saved. Save first to keep them.", [{ text: "Keep editing", style: "cancel" }, { text: "Leave", style: "destructive", onPress: go }]);
  };

  async function save(): Promise<boolean> {
    if (!canSave || day === null || !course) return false;
    setBusy("Saving the round…"); setProblem(null);
    // 1. Where the round goes: a new slot, the same one, or a new day (settings carried).
    let target = key;
    let savedValues = values;
    let noRoom = false;
    const build = (latest: Record<string, unknown>) => {
      let patch: Record<string, unknown> = {};
      target = key;
      if (!key) {
        const added = addRoundSlot(latest, basis, day);
        if (!added) { noRoom = true; return null; }
        target = added.key; patch = added.patch;
      } else if (day !== slot!.day) {
        const moved = moveRoundSlot(latest, basis, key, day);
        if (!moved) { noRoom = true; return null; }
        target = moved.key; patch = moved.patch;
      }
      const merged = { ...latest, ...patch };
      const field = (name: string) => ({ ...((merged[name] as object) ?? {}) });
      patch.pickedCourses = { ...field("pickedCourses"), [target!]: course.ref ? { ref: course.ref, name: course.name.trim(), place: course.place, par: course.par, ...(tee ? { settings: { tees: tee } } : {}) } : { name: course.name.trim() } };
      // The tee's rating and slope go with it, for the round box (owner 2026-12-16); kept from before when not looked up this time.
      const before = (latest.roundTees as Record<string, { tee?: string | null; rating?: number | null; slope?: number | null }> | undefined)?.[key ?? ""];
      const looked = tee ? teeInfo[tee] : undefined;
      const rating = looked?.rating ?? (before?.tee === tee ? before?.rating : null) ?? null;
      const slope = looked?.slope ?? (before?.tee === tee ? before?.slope : null) ?? null;
      patch.roundTees = { ...field("roundTees"), [target!]: { tee, perHole: false, holeTees: {}, ...(rating != null ? { rating } : {}), ...(slope != null ? { slope } : {}) } };
      patch.teeTimes = { ...field("teeTimes"), [target!]: teeTimes };
      patch.roundStartHoles = { ...field("roundStartHoles"), [target!]: startHole };
      if (teamCompEdits) {
        // The Comp tab's settings: in the competition = its format saved; "None" = left out (same as Team Competition's round box).
        const formats = field("compFormats") as Record<string, RoundCompSettings>;
        // Won on strokes: everyone plays their own ball, so a team-ball format left from before (Scramble, Alt Shot)
        // becomes Singles stroke play (owner 2026-12-16: the format picker is hidden in this mode).
        const draft = strokesComp && !roundCountsForHandicap(compDraft.format) ? { ...compDraft, format: "Singles" as const, matchType: "Stroke Play" as const } : compDraft;
        if (inComp) formats[target!] = draft; else delete formats[target!];
        patch.compFormats = formats;
        patch.compRounds = { ...field("compRounds"), [target!]: inComp };
      } else if (competitive) patch.compFormats = { ...field("compFormats"), [target!]: { ...((latest.compFormats as Record<string, RoundCompSettings> | undefined)?.[key ?? ""] ?? defaultRoundComp(players)), format } };
      // Turning Skins on for the first round (owner 2026-12-17): only this round, so every other round is set off
      // (a round with no setting counts as on once Skins is on).
      const firstSkins = skins && latest.skinsOn !== true;
      const others = firstSkins ? Object.fromEntries(tripSchedule(latest, basis).slots.filter((s) => s.key !== target).map((s) => [s.key, false])) : {};
      patch.skinsRounds = { ...(firstSkins ? others : field("skinsRounds")), [target!]: skins };
      if (firstSkins) patch.skinsOn = true;
      patch.driveRounds = { ...field("driveRounds"), [target!]: drive };
      patch.pinRounds = { ...field("pinRounds"), [target!]: pin };
      savedValues = { ...latest, ...patch };
      return patch;
    };
    const patch = saveWith ? null : build(values);
    const ok = saveWith ? await saveWith(build) : patch ? await writeMany(patch) : false;
    if (noRoom) { setBusy(null); setProblem("That day already has 2 rounds. Pick another day."); return false; }
    if (!ok) { setBusy(null); setProblem("Couldn't save the round. Check your connection and try again."); return false; }

    // 2. Its pars (the round must be saved first: the server checks course pars against the saved course + tees).
    if (!parsSaved) {
      setBusy("Saving the pars…");
      const number = tripSchedule(savedValues, basis).slots.find((s) => s.key === target)?.number;
      const confirm = (from: "course" | "manual") => apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/round-pars`,
        { method: "POST", body: { action: "confirm", round: number, source: from, pars } });
      let reply = await confirm(course.ref ? source : "manual");
      if (reply.status === 409 && source === "course") reply = await confirm("manual"); // scorecard didn't match exactly: keep these pars as typed
      if (reply.status !== 200) { setBusy(null); setProblem(`The round saved, but its pars didn't: ${reply.body?.error ?? "try again"}.`); return false; }
    }
    setBusy(null);
    onSaved();
    return true;
  }

  function remove() {
    if (!key) return;
    Alert.alert(`Delete Round ${slot!.number}?`, undefined, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete round", style: "destructive", onPress: async () => {
        setBusy("Deleting…");
        const ok = await writeMany(removeRoundSlot(values, basis, key));
        setBusy(null);
        if (ok) onSaved(); else setProblem("Couldn't delete the round. A round that has opened for scoring can't be deleted.");
      } },
    ]);
  }

  const [sheet, setSheet] = useState<"date" | "tees" | "holes" | "scorecard" | null>(null);
  const [teeTimesOpen, setTeeTimesOpen] = useState(false);
  const dateText = day === null ? "Pick a date" : roundDay(days.find((d) => d.index === day)?.date ?? "");
  const parTotal = pars.reduce<number>((t, p) => t + (p ?? 0), 0);
  const info = tee ? teeInfo[tee] : undefined;
  const teeLine = [parTotal ? `Par ${parTotal}` : null, info?.yards ? `${info.yards} yds` : null, info?.rating != null ? info.rating.toFixed(1) : null, info?.slope != null ? String(info.slope) : null].filter(Boolean).join(" / ");

  // Play's new setup (owner 2026-12-16): a lifted box on top with Course · Tee Times · Comp tabs under it. Play's box is
  // the lobby; a trip round's is the Round Preview: the Start Round page players will see (tap → full screen).
  const [tab, setTab] = useState<"course" | "tees" | "comp">("course");
  const [previewOpen, setPreviewOpen] = useState(false);
  const schedule = tripSchedule(values, basis);
  const roundCount = schedule.slots.length + (slot ? 0 : 1);
  const roundNumber = slot ? slot.number : schedule.slots.filter((s) => day !== null && s.day <= day).length + 1;
  const firstTee = [...teeTimes].filter(Boolean).sort()[0] ?? null;
  const preview = tripRoundPreviewData({
    trip: tripInfo ?? { name: "Your trip", destination: null, startDate: basis.startDate, endDate: basis.endDate },
    roundNumber, roundCount, date: days.find((d) => d.index === day)?.date ?? null, firstTee,
    course: course ? courseDisplayName(course.name) : null, place: course?.place || null,
    tee: tee ? { name: tee, yards: info?.yards ?? null, rating: info?.rating ?? null, slope: info?.slope ?? null } : null,
    startHole, teamComp: competitive ? comps?.team ?? null : null, individualComp: competitive ? comps?.individual ?? null : null, format, inComp,
  });

  // Layout (owner 2026-11-30): rows for date, course, tees, holes + starting hole, scorecard; then Tee times (opens),
  // Competition (shown, with Edit → Trip Settings), Skins (on / off); Save round top right.
  return <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={() => leave(onClose)}>
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.top}>
        <BackButton onPress={searching && (slot || course) ? () => setSearching(false) : () => leave(onClose)} />
        <Text style={styles.heading} accessibilityRole="header">{slot ? `ROUND ${slot.number} SETUP` : "ROUND SETUP"}</Text>
        {/* Save sits top right; the same Save as Edit profile (owner 2026-11-30). */}
        {!searching && !locked && !autoSave && <SaveButton onPress={() => void save()} disabled={!canSave} saving={!!busy && busy !== "Deleting…"} label={busy === "Deleting…" ? busy : "Save"} />}
      </View>
      {searching ? <CourseSearch onPick={pick} onByHand={byHand} onCancel={() => slot || course ? setSearching(false) : onClose()} /> : <>
        <Animated.View style={[styles.flex, { transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [0, screenHeight * 0.6] }) }] }]}>
        {/* Round Preview (owner 2026-12-16): its title above, then exactly the Your Round card players get; the tabs on their own under it. */}
        <View style={styles.previewArea}>
          <View style={styles.previewHead}>
            <Text style={styles.previewLabel} accessibilityRole="header">ROUND PREVIEW</Text>
            <Pressable accessibilityRole="button" onPress={() => setPreviewOpen(true)} hitSlop={8}><Text style={styles.previewOpen}>See what players see ›</Text></Pressable>
          </View>
          {preview.round.type !== "none" && <Pressable accessibilityRole="button" accessibilityLabel="Round preview. Opens what players will see." onPress={() => setPreviewOpen(true)}
            style={({ pressed }) => pressed && { opacity: 0.85 }}><YourRoundBox round={preview.round} /></Pressable>}
        </View>
        <SetupTabs value={tab} onChange={setTab} />
        <ScrollView style={styles.flex} contentContainerStyle={styles.scroll}>
          {locked && <Text style={styles.lockText}>{locks?.reason ?? "This round has started, so it's locked."} Unlock it below to change it.</Text>}
          {/* Organizer controls that used to sit in Trip Settings → Golf Schedule (owner 2026-11-30: Golf Schedule is the ☰ menu now). */}
          {slot && locks?.lockable && <View style={styles.gutter}><RoundUnlock unlocked={locks.unlocked} round={slot.number}
            onChange={(open) => void writeMany({ unlockedRounds: { ...((values.unlockedRounds as object) ?? {}), [slot.key]: open } })} /></View>}
          {slot && scoring && slot.date === today && scoring.roundNumber === slot.number && <View style={[styles.gutter, { paddingVertical: 8 }]}>
            <StartGroups tripId={tripId} scoring={scoring} organizer onStarted={onSaved} rundownFor={rundownFor} /></View>}

          {tab === "course" && <>
            <Row icon="calendar" onPress={locked ? undefined : () => setSheet("date")} title={dateText} placeholder={day === null} />
          <Row icon="flag" onPress={locked ? undefined : () => setSearching(true)} title={courseDisplayName(course?.name) || "Search for a course"} placeholder={!course} />
          {course?.ref && <Row icon="square" iconColor={teeColor(tee)} onPress={locked || !tees?.length ? undefined : () => setSheet("tees")}
            title={tees === null ? "Loading tees…" : tee ?? (tees.length ? "Pick tees" : "No tees listed")} subtitle={teeLine || undefined} placeholder={!tee} />}
          <Row icon="flag.checkered" onPress={locked ? undefined : () => setSheet("holes")} title={`18 Holes  |  Starting Hole ${startHole}`} />
          {course && <Row icon="tablecells" onPress={() => setSheet("scorecard")} title="Scorecard"
            subtitle={parsSaved ? `Pars confirmed · Par ${parTotal}` : parsComplete ? `Par ${parTotal}` : "Enter the pars"} accent={!parsComplete} />}
            <View style={styles.sections}>{slot && !locked && !locks?.lockable && <Pressable accessibilityRole="button" onPress={remove} style={styles.sectionRow}><Text style={styles.deleteText}>DELETE ROUND</Text></Pressable>}</View>
          </>}
          {tab === "tees" && <View style={styles.sections}>
            <Text style={styles.tabHeading}>Tee Times</Text>
            <View style={styles.teeList}>
              {teeTimes.map((t, i) => {
                const fixed = locked || !!locks?.tee(i);
                return <View key={i} style={styles.teeRow}>
                  {fixed ? <Text style={styles.teeValue}>{t ? timeLabel(t) : "Time TBD"}</Text>
                    : !t ? <AddDateTime kind="time" label={`Tee time ${i + 1}`} onPress={() => setTeeTimes((list) => list.map((x, j) => (j === i ? "08:00" : x)))} />
                    : <DateTimePicker value={new Date(2000, 0, 1, Number(t.split(":")[0]) || 8, Number(t.split(":")[1]) || 0)} mode="time" display="compact" minuteInterval={5}
                      onChange={(e: DateTimePickerEvent, d?: Date) => { if (e.type === "set" && d) setTeeTimes((list) => list.map((x, j) => (j === i ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : x))); }}
                      themeVariant="dark" accentColor={colors.gold} accessibilityLabel={`Tee time ${i + 1}`} />}
                  <Text style={styles.teeLabel}>Group {i + 1}</Text>
                  {/* A slot added on the Tee Sheet with no time yet (owner 2026-12-09). */}
                  {!fixed && !t && <Pressable accessibilityRole="button" accessibilityLabel={`Set tee time ${i + 1}`} onPress={() => setTeeTimes((list) => { const before = list.slice(0, i).filter(Boolean).at(-1); return list.map((x, j) => (j === i ? (before ? bump(before) : "08:00") : x)); })}>
                    <Text style={styles.link}>Set time</Text></Pressable>}
                  {!fixed && <Pressable accessibilityRole="button" accessibilityLabel={`Remove tee time ${i + 1}`} onPress={() => setTeeTimes((list) => list.filter((_, j) => j !== i))} style={styles.remove}>
                    <SymbolView name="xmark" size={14} tintColor={colors.wizardMuted} /></Pressable>}
                </View>;
              })}
              {!locked && teeTimes.length < 16 && <Pressable accessibilityRole="button" onPress={() => setTeeTimes((list) => [...list, list.at(-1) ? bump(list.at(-1)!) : "08:00"])} style={styles.add}>
                <Text style={styles.link}>＋ Add tee time</Text></Pressable>}
              <WizardNote>Each tee time is one group.</WizardNote>
            </View>
          </View>}
          {tab === "comp" && <View style={styles.sections}>
            {competitive && <>
              <CompLine title="TEAM COMP" value={!comps?.team ? "Off" : !inComp ? "Not in the competition" : comps.team} onEdit={onEditCompetition && (() => editComp("team"))} />
              {/* This round's team comp, changed right here (owner 2026-12-16): the same selectors as Team Competition's round box. */}
              {strokesComp && <View style={[styles.gutter, { gap: 8 }]}>
                <View style={styles.sideRowFlush}>
                  <Text style={styles.sideName}>Counts For Team</Text>
                  <View style={styles.flex} />
                  <Switch value={inComp} onValueChange={setInComp} disabled={locked} trackColor={{ true: colors.gold, false: "rgba(251,248,241,0.2)" }} accessibilityLabel="Counts for the team this round" />
                </View>
                {inComp && <>
                  <Text style={styles.compHeading}>Handicapped?</Text>
                  <GlassSegments role="radio" label="Handicapped?" items={[{ id: "Gross", text: "Gross" }, { id: "Net", text: "Net" }]} disabled={locked}
                    value={compDraft.scoring === "Gross" ? "Gross" : "Net"} onPress={(scoring) => setCompDraft((d) => ({ ...d, scoring: scoring as RoundCompSettings["scoring"], matchType: "Stroke Play" }))} />
                </>}
              </View>}
              {teamCompEdits && !strokesComp && <View style={styles.gutter}>
                <RoundFormat value={compDraft} inComp={inComp} disabled={locked} hideSave nassauFirst liquidGlassSelectors
                  headings={{ format: "Match Format", matchType: "Match Decided By", scoring: "Handicapped?" }}
                  formats={comps?.team === "Pairs" ? PAIR_FORMATS : undefined}
                  stablefordBlocked={stablefordMixError({ teamWinBy: values.teamWinBy, compFormats: { x: { format: "Counting Scores", countBy: "stableford" } } })}
                  onSave={async () => true} onChange={(next, on) => { setCompDraft(next); setInComp(on); }} />
              </View>}
              {/* Its own section (owner 2026-12-16), so it doesn't get lost under the team selectors. */}
              <View style={styles.compDivider} />
              <CompLine title="INDIVIDUAL COMP" value={comps?.individual ?? "Off"} onEdit={onEditCompetition && (() => editComp("individual"))} />
            </>}
            {!competitive && <Text style={styles.tabNote}>This trip has no competition. Turn one on in Trip Settings → Competition.</Text>}
            {/* Side Games (owner 2026-12-16): Skins, Longest Drive and Closest to the Pin, one per row, lined up. */}
            <View style={styles.compDivider} />
            <View style={styles.sectionRow}><Text style={styles.sectionTitle} accessibilityRole="header">SIDE GAMES</Text></View>
            {([["Skins", skins, setSkins], ["Longest Drive", drive, setDrive], ["Closest to the Pin", pin, setPin]] as const).map(([title, on, set]) => <View key={title} style={styles.sideRow}>
              <Text style={styles.sideName}>{title}</Text>
              <View style={styles.flex} />
              <Switch value={on} onValueChange={set} disabled={locked} trackColor={{ true: colors.gold, false: "rgba(251,248,241,0.2)" }} accessibilityLabel={`${title} this round`} />
            </View>)}
          </View>}
        </ScrollView>
        </Animated.View>
        <View style={styles.foot}>
          {problem && <Text style={styles.problem}>{problem}</Text>}
          {!locked && !parsComplete && course && <Text style={styles.hint}>Enter all 18 pars on the scorecard to save.</Text>}
        </View>
        <SafeAreaView edges={["bottom"]} />
      </>}

      {previewOpen && <NativeModal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setPreviewOpen(false)}>
        <StartRoundPage data={preview} onBack={() => setPreviewOpen(false)} onStart={() => Alert.alert("Preview", "This is what players see. They start the round from here on the day.")} />
        <View pointerEvents="none" style={styles.previewTag}><Text style={styles.previewTagText}>PREVIEW</Text></View>
      </NativeModal>}
      {sheet === "date" && <PickSheet title="Date" onClose={() => setSheet(null)}
        options={days.map((d) => ({ key: String(d.index), label: roundDay(d.date), on: day === d.index }))}
        empty="Every golf day already has 2 rounds. Add golf days in Trip Settings first." onPick={(k) => { setDay(Number(k)); setSheet(null); }} />}
      {sheet === "tees" && <PickSheet title="Tees" onClose={() => setSheet(null)}
        options={(tees ?? []).map((name) => { const t = teeInfo[name]; return { key: name, label: name, on: tee === name, detail: [t?.yards ? `${t.yards} yds` : null, t?.rating != null ? t.rating.toFixed(1) : null, t?.slope != null ? String(t.slope) : null].filter(Boolean).join(" / ") || undefined, swatch: teeColor(name) }; })}
        onPick={(name) => { setTee(name); if (card[name] && source === "course") { setPars(card[name]); setParsSaved(false); } setSheet(null); }} />}
      {sheet === "holes" && <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSheet(null)}>
        <View style={styles.sheetTop}><Text style={styles.sheetTitle}>Holes</Text></View>
        <ScrollView contentContainerStyle={styles.sheetBody}>
          <Text style={styles.sheetLabel}>HOW MANY HOLES</Text>
          <Pressable accessibilityRole="radio" accessibilityState={{ checked: true }} style={[styles.option, styles.optionOn]}>
            <View style={styles.rowText}><Text style={styles.rowTitle}>18 holes</Text></View>
            <SymbolView name="checkmark" size={16} weight="semibold" tintColor={colors.gold} />
          </Pressable>
          <View accessibilityRole="radio" accessibilityState={{ disabled: true }} style={[styles.option, styles.dim]}>
            <View style={styles.rowText}><Text style={styles.rowTitle}>9 holes</Text><Text style={styles.rowSub}>Coming soon (front or back nine)</Text></View>
          </View>
          <Text style={styles.sheetLabel}>STARTING HOLE</Text>
          {([1, 10] as const).map((h) => <Pressable key={h} accessibilityRole="radio" accessibilityState={{ checked: startHole === h }} onPress={() => setStartHole(h)} style={({ pressed }) => [styles.option, startHole === h && styles.optionOn, pressed && styles.pressed]}>
            <View style={styles.rowText}><Text style={styles.rowTitle}>Hole {h}</Text>{h === 10 && <Text style={styles.rowSub}>Play 10 through 18, then 1 through 9</Text>}</View>
            {startHole === h && <SymbolView name="checkmark" size={16} weight="semibold" tintColor={colors.gold} />}
          </Pressable>)}
        </ScrollView>
      </Modal>}
      {sheet === "scorecard" && course && <ScorecardSheet course={courseDisplayName(course.name)} tee={tee} pars={pars} yards={tee ? yards[tee] ?? null : null} confirmed={parsSaved}
        editing={editPars && !locked} canEdit={!locked} onEdit={() => setEditPars(true)} onPar={setPar} onClose={() => setSheet(null)} />}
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
  icon: "calendar" | "flag" | "square" | "flag.checkered" | "tablecells"; iconColor?: string | null; title: string; subtitle?: string; onPress?: () => void; placeholder?: boolean; accent?: boolean;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <Pressable accessibilityRole={onPress ? "button" : "text"} disabled={!onPress} onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
    <View style={styles.rowIcon}>
      {icon === "square" ? <View style={[styles.swatch, iconColor ? { backgroundColor: iconColor } : null]} />
        : <SymbolView name={icon} size={19} tintColor={colors.gold} />}
    </View>
    <View style={styles.rowText}>
      <Text style={[styles.rowTitle, placeholder && styles.rowTitleAccent]} numberOfLines={2}>{title}</Text>
      {subtitle ? <Text style={[styles.rowSub, accent && styles.rowTitleAccent]}>{subtitle}</Text> : null}
    </View>
  </Pressable>;
}

/** One competition on the round screen: what it is, and Edit (it's changed in Trip Settings). */
/** Course · Tee Times · Comp, the same glass tabs as Play's setup (rounds/new.tsx settingsTabs). */
function SetupTabs({ value, onChange }: { value: "course" | "tees" | "comp"; onChange: (tab: "course" | "tees" | "comp") => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const glass = useGlass();
  return <View style={styles.setupTabs} accessibilityRole="tablist">
    {([["course", "Course"], ["tees", "Tee Times"], ["comp", "Comp"]] as const).map(([key, label]) => {
      const on = value === key;
      return <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(key)}
        style={({ pressed }) => [styles.setupTab, on && !glass && styles.setupTabOn, pressed && { opacity: 0.7 }]}>
        {on && <GlassBacking radius={10} />}
        <Text style={[styles.setupTabText, on && styles.setupTabTextOn]}>{label}</Text>
        {on && <View pointerEvents="none" style={styles.setupTabLine} />}
      </Pressable>;
    })}
  </View>;
}

function CompLine({ title, value, onEdit }: { title: string; value: string; onEdit?: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={styles.sectionRow}>
    <Text style={styles.sectionTitle}>{title}</Text>
    <View style={styles.flex} />
    <Text style={styles.sectionDetail} numberOfLines={1}>{value}</Text>
    {onEdit && <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${title.toLowerCase()}`} onPress={onEdit} hitSlop={8} style={({ pressed }) => [styles.editPill, pressed && styles.pressed]}>
      <Text style={styles.editText}>Edit</Text>
    </Pressable>}
  </View>;
}

/**
 * The scorecard check: a short pull-up (about 30% of the screen) with the round's card as it will look on profiles:
 * Hole, Yds (the chosen tees) and Par, front 9 + OUT, back 9 + IN, TOT. Edit pars turns the Par row into boxes.
 */
function ScorecardSheet({ course, tee, pars, yards, confirmed, editing, canEdit, onEdit, onPar, onClose }: {
  course: string; tee: string | null; pars: (number | null)[]; yards: (number | null)[] | null; confirmed: boolean; editing: boolean; canEdit: boolean;
  onEdit: () => void; onPar: (i: number, text: string) => void; onClose: () => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const { height } = useWindowDimensions();
  const [scorecardHeight, setScorecardHeight] = useState(height * (editing ? 0.6 : 0.45));
  const drag = useDragToClose(onClose, scorecardHeight);
  const sum = (list: (number | null)[], from: number, to: number) => { const part = list.slice(from, to); return part.every((v) => v !== null) ? part.reduce<number>((t, v) => t + (v ?? 0), 0) : null; };
  const hasYards = !!yards && yards.some((y) => y !== null);
  const cells = (list: (number | null)[] | null, from: number, label: string, total: number | null, editRow = false) => <View style={styles.cardLine}>
    <Text style={styles.cardHead}>{label}</Text>
    {Array.from({ length: 9 }, (_, k) => from + k).map((i) => editRow
      ? <TextInput key={i} value={pars[i] === null ? "" : String(pars[i])} onChangeText={(t) => onPar(i, t)} keyboardType="number-pad" maxLength={1} style={[styles.cardCell, styles.cardInput]} accessibilityLabel={`Hole ${i + 1} par`} />
      : <Text key={i} style={styles.cardCell}>{list?.[i] ?? "–"}</Text>)}
    <Text style={[styles.cardCell, styles.cardTotal]}>{total ?? "–"}</Text>
  </View>;
  const nine = (from: number, total: string) => <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.card}>
    <View>
      <View style={styles.cardLine}><Text style={styles.cardHead}>Hole</Text>{Array.from({ length: 9 }, (_, k) => <Text key={k} style={[styles.cardCell, styles.cardFaint]}>{from + k + 1}</Text>)}<Text style={[styles.cardCell, styles.cardFaint, styles.cardTotal]}>{total}</Text></View>
      {hasYards && cells(yards, from, "Yds", sum(yards!, from, from + 9))}
      {cells(pars, from, "Par", sum(pars, from, from + 9), editing)}
    </View>
  </ScrollView>;
  return <NativeModal visible transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
      <Animated.View onLayout={(event) => setScorecardHeight(event.nativeEvent.layout.height)} style={[styles.shortSheet, { minHeight: height * 0.3, maxHeight: height * (editing ? 0.6 : 0.45), transform: [{ translateY: drag.y }] }]}>
        <View style={{ minHeight: 32 }} />
        <View style={styles.shortTop}>
          <View style={styles.rowText}>
            <Text style={styles.sheetTitle}>Scorecard</Text>
            <Text style={styles.rowSub} numberOfLines={1}>{[course, tee ? `${tee} tees` : null].filter(Boolean).join(" · ")}</Text>
          </View>
          {canEdit && !editing && <Pressable accessibilityRole="button" onPress={onEdit}><Text style={styles.link}>Edit pars</Text></Pressable>}
          <SheetClose onPress={onClose} />
        </View>
        <ScrollView contentContainerStyle={styles.shortBody} keyboardShouldPersistTaps="handled">
          {nine(0, "OUT")}
          {nine(9, "IN")}
          <Text style={styles.muted}>Total par {sum(pars, 0, 18) ?? "—"}{hasYards ? ` · ${sum(yards!, 0, 18) ?? "—"} yds` : ""}{confirmed ? " · Confirmed" : ""}</Text>
        </ScrollView>
        <SheetGrabber drag={drag} />
      </Animated.View>
    </View>
  </NativeModal>;
}

/** An 85% slide-up with one choice per row (date, tees). */
function PickSheet({ title, options, onPick, onClose, empty, note }: {
  title: string; options: { key: string; label: string; on: boolean; detail?: string; swatch?: string | null }[]; onPick: (key: string) => void; onClose: () => void; empty?: string; note?: string;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
    <View style={styles.sheetTop}><Text style={styles.sheetTitle}>{title}</Text></View>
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
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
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

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  top: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: gutter, minHeight: 64 },
  back: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.wizardFill },
  heading: { flex: 1, fontFamily: fonts.bold, fontSize: 18, letterSpacing: 0.5, color: colors.cream },
  flex: { flex: 1 },
  gutter: { paddingHorizontal: gutter },
  scroll: { paddingBottom: 32 },
  // The Round Preview (title above, the Your Round card) and the tabs under it, on their own.
  previewArea: { marginHorizontal: gutter, marginTop: 4, gap: 8 },
  previewHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  previewLabel: { fontFamily: fonts.capsBold, fontSize: 11, letterSpacing: 1.1, color: colors.tripLabel },
  previewOpen: { fontFamily: fonts.semibold, fontSize: 12, color: colors.avatarGold },
  setupTabs: { flexDirection: "row", marginTop: 14, marginBottom: 4, marginHorizontal: gutter, padding: 4, borderRadius: 14, backgroundColor: "rgba(20,4,6,0.20)", borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(251,248,241,0.18)" },
  setupTab: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 49, borderRadius: 10, overflow: "hidden" },
  setupTabOn: { backgroundColor: "rgba(251,248,241,0.06)" },
  setupTabText: { fontFamily: fonts.semibold, fontSize: 15, color: "rgba(251,248,241,0.65)" },
  setupTabTextOn: { fontFamily: fonts.bold, color: colors.cream },
  setupTabLine: { position: "absolute", bottom: 0, width: "60%", height: 2, borderRadius: 1, backgroundColor: colors.goldBright, opacity: 0.6 },
  tabHeading: { marginHorizontal: gutter, marginBottom: 4, fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  tabNote: { marginHorizontal: gutter, marginVertical: 8, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.boardInk },
  previewTag: { position: "absolute", top: 58, right: gutter, paddingHorizontal: 12, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.goldBright },
  previewTagText: { fontFamily: fonts.capsBold, fontSize: 11, letterSpacing: 1.2, color: colors.maroon900 },
  searchList: { paddingHorizontal: gutter, paddingBottom: 140 },
  credit: { marginTop: 14, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.searchFaint },
  lockText: { marginHorizontal: gutter, marginBottom: 10, padding: 12, borderRadius: radius.control, borderWidth: 1, borderColor: colors.gold, fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 60, paddingHorizontal: gutter, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(220,196,149,0.25)", backgroundColor: colors.wizardFill },
  rowIcon: { width: 26, alignItems: "center" },
  rowText: { flex: 1, minWidth: 0, gap: 3 },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  rowTitleAccent: { color: colors.gold },
  rowSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
  swatch: { width: 20, height: 20, borderRadius: 5, borderWidth: 2, borderColor: colors.cream },
  pressed: { opacity: 0.7 },
  sections: { paddingTop: 12, gap: 4 },
  sectionRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, paddingHorizontal: gutter },
  compDivider: { height: StyleSheet.hairlineWidth, backgroundColor: "rgba(251,248,241,0.15)", marginHorizontal: gutter, marginTop: 18, marginBottom: 6 },
  sideRow: { flexDirection: "row", alignItems: "center", minHeight: 46, paddingHorizontal: gutter },
  sideRowFlush: { flexDirection: "row", alignItems: "center", minHeight: 46 },
  compHeading: { marginTop: 10, marginLeft: 2, fontFamily: fonts.capsSemibold, fontSize: 12, letterSpacing: 0.6, color: colors.boardGold, textTransform: "uppercase" },
  sideName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  sectionTitle: { fontFamily: fonts.capsBold, fontSize: 14, letterSpacing: 1, color: colors.wizardMuted },
  sectionLabel: { paddingHorizontal: gutter, paddingTop: 10, paddingBottom: 8 },
  sectionDetail: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  teeList: { gap: 4, paddingHorizontal: gutter, paddingBottom: 12, alignItems: "flex-start" },
  teeRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: minTap },
  teeLabel: { fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
  teeValue: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream, minWidth: 90 },
  remove: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  add: { minHeight: minTap, justifyContent: "center" },
  link: { fontFamily: fonts.semibold, fontSize: 14, color: colors.gold },
  editPill: { minHeight: 30, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.gold, alignItems: "center", justifyContent: "center" },
  editText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.gold },
  deleteText: { fontFamily: fonts.capsBold, fontSize: 14, letterSpacing: 1, color: "#ff9b9b" },
  foot: { paddingHorizontal: gutter, gap: 4 },
  dim: { opacity: 0.5 },
  hint: { textAlign: "center", fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted, paddingBottom: 6 },
  problem: { fontFamily: fonts.semibold, fontSize: 14, color: "#ff9b9b", textAlign: "center", paddingBottom: 6 },
  sheetTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: gutter },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  sheetBody: { paddingHorizontal: gutter, paddingBottom: 40, gap: 10 },
  sheetLabel: { fontFamily: fonts.capsBold, fontSize: 12, letterSpacing: 1, color: colors.wizardMuted, marginTop: 8 },
  option: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 52, paddingHorizontal: 14, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  optionOn: { borderWidth: 1, borderColor: colors.gold },
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: colors.sheetBackdrop },
  shortSheet: { backgroundColor: colors.maroon900, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 24 },
  grabber: { alignSelf: "center", width: 36, height: 4, borderRadius: 2, backgroundColor: colors.wizardMuted, marginTop: 8 },
  shortTop: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 10 },
  shortBody: { paddingHorizontal: gutter, gap: 10 },
  card: { borderRadius: radius.control, backgroundColor: colors.wizardFill, paddingVertical: 6 },
  cardLine: { flexDirection: "row", alignItems: "center", height: 30 },
  cardHead: { width: 44, paddingLeft: 10, fontFamily: fonts.capsSemibold, fontSize: 12, color: colors.wizardMuted },
  cardCell: { width: 30, textAlign: "center", fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  cardInput: { height: 26, borderRadius: 6, backgroundColor: "rgba(0,0,0,0.25)", padding: 0 },
  cardFaint: { color: colors.wizardMuted, fontSize: 13 },
  cardTotal: { width: 44, fontFamily: fonts.bold },
  muted: { fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
