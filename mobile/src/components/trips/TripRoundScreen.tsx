import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { parsFromScorecard } from "~/lib/tripRoundParsFill.ts";
import type { Rundown } from "@/lib/platform/competitionLock";
import { teamWinOf } from "@/lib/platform/teamWin";
import { GlassSegments } from "./GlassSegments.tsx";
import { BackButton } from "~/components/BackButton.tsx";
import { DRAFT_TRIP_ID } from "~/lib/draftTripServer.ts";
import { AddDateTime } from "~/components/AddDateTime.tsx";
import { AppleStepper } from "~/components/AppleStepper.tsx";
import { useEffect, useRef, useState } from "react";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { SymbolView } from "expo-symbols";
import { Alert, Animated, Easing, Platform, Pressable, StyleSheet, Switch, TextInput, useWindowDimensions, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { roundDay } from "@/lib/platform/golfTab";
import { GROUP_SIZES, groupRoomLeft, groupSizeOf, type RoundCompSettings } from "@/lib/platform/roundCompetition";
import { roundLocks } from "@/lib/platform/roundLocks";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { daysWithRoom, removeRoundSlot } from "@/lib/platform/tripRoundSlots";
import { roundSaveDefaults, roundSavePatch } from "@/lib/platform/tripRoundSave";
import { INDI_FORMAT_NOTE, INDI_OUT_NOTE, indiRoundStateOf } from "@/lib/platform/indiRounds";
import { tripSchedule, type ScheduleSlot } from "@/lib/platform/tripScheduleView";
import type { TripRoundScoring } from "@/lib/platform/tripScoring";
import { SearchBar, SearchNote, SearchProblem, SearchRow } from "~/components/Search.tsx";
import { WizardNote } from "~/components/setup/Wizard.tsx";
import { ShotgunHolePicker } from "~/components/setup/ShotgunHolePicker.tsx";
import { startChoiceOf, startHoleNote } from "~/lib/startHoleChoice.ts";
import { validStartHole } from "@/lib/platform/personalRound";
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
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { showToast } from "~/components/Toast.tsx";

/**
 * Golf Schedule → ＋ Add Round, or tap a round's box (project_specs.md "Golf Schedule — Add Round + a round screen",
 * 2026-11-29). Organizer only. Play's setup look: date, course (search), tees, the course's scorecard (to look at),
 * starting hole, tee times, format and skins, then Save round. One save writes every setting of the round
 * (useTripSetup.writeMany). Owner rule 2026-12-24: the pars come from the course's scorecard by themselves (the server
 * copies them on every save); only a course with no scorecard on file has its pars typed here. Delete round for a
 * round that hasn't started. A started round is locked (organizer can unlock in Trip Settings).
 */
type WriteMany = (patch: Record<string, unknown>) => Promise<boolean>;
type Course = { ref: string | null; name: string; place: string; par: number | null };
type Search = { status: "idle" } | { status: "loading" } | { status: "done"; courses: CourseResult[]; attribution: string } | { status: "error"; message: string };
type Preview = { teeSets?: { name: string; totalYards?: number }[]; scorecard?: { number: number; par: number; yards?: Record<string, number> }[] };
const blankPars = (): (number | null)[] => Array(18).fill(null);
const pad = (n: number) => String(n).padStart(2, "0");
const timeLabel = (t: string) => { const [h, m] = t.split(":").map(Number); return Number.isFinite(h) ? `${h % 12 || 12}:${pad(m)} ${h < 12 ? "AM" : "PM"}` : t; };
/** One player's line in a group's names box. */
const NAME_LINE = 44;
const bump = (t: string) => { const [h, m] = t.split(":").map(Number); const total = (h * 60 + m + 10) % (24 * 60); return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`; };

/**
 * One tab of the round page. "course" / "tees" / "comp" are this page's own; any other id is drawn by whoever opened the
 * page (`node`). Owner 2026-12-31: Golf Schedule opens it with the Course tab only (setting the course up), and Trip
 * Settings → Trip Control opens it with Round · Tee Times · Comp · Matches · Scorecards (running the round), so a tee
 * time or a format is changed in one place only.
 */
export type RoundTab = { id: string; label: string; node?: React.ReactNode };
const OWN_TABS: RoundTab[] = [{ id: "course", label: "Course" }, { id: "tees", label: "Tee Times" }, { id: "comp", label: "Comp" }];

export function TripRoundScreen({ tripId, slot, values, basis, writeMany, competitive, players, scoring, onClose, onSaved, onEditCompetition, saveWith, tripInfo, rundownFor, groupNames, readOnly = false, onCompSettings, saveProblem, tabs = OWN_TABS, controlLink, title, aboveTabs, onPlayerCard, teesTop, teesBottom, previewAttesting, attesting, compBottom }: {
  /** Drawn at the bottom of the Comp tab (Trip Control: a Counting Scores round's Groups, owner 2027-01-02). */ compBottom?: React.ReactNode;
  /** The tabs to show, in order (default: Course · Tee Times · Comp). */ tabs?: RoundTab[];
  /** Golf Schedule: under the Course tab, a button to this round's page in Trip Control (tee times, comp, matches, scorecards). */ controlLink?: () => void;
  /** The heading in place of "ROUND n SETUP" (Trip Control: "ROUND n"). */ title?: string;
  /** Drawn at the top of the Tee Times tab, above the groups (Trip Control: the round's Scoring Type). */ teesTop?: React.ReactNode;
  /** Drawn at the bottom of the Tee Times tab, under the groups. */ teesBottom?: React.ReactNode;
  /**
   * Trip Control, an Attesting round (owner 2027-01-01): an "Att." column between the names box and the Scorecard
   * buttons. Each player's gold number is the row number, in the same group, of the player they attest for (keep score
   * for). Tapping a row says who attests for who. `pairs` is by player name; `onChange` (the organizer) opens the editor.
   */
  attesting?: { pairs: Record<string, { attests: string | null; by: string | null }>; onChange?: () => void } | null;
  /** An Attesting round (owner 2027-01-01): the Round Preview shows the Marking For card players get on Start Round.
   *  `marking` = who (the real player when the pairs are made, else a stand-in); `me` = the name on My Card. */ previewAttesting?: { me?: string | null; marking: string } | null;
  /** Drawn between the round's card and the tabs (Trip Control: Turn On / End Round and the round's settings wheel). */ aboveTabs?: React.ReactNode;
  /** Trip Control: a Scorecard button to the right of each player's name on Tee Times (outside the names box); opens that player's card. */ onPlayerCard?: (name: string) => void;
  /** Why the last save was refused, in the server's words (useTripSetup's lastProblem); null = not reached / unknown. */ saveProblem?: () => string | null;
  /** Organizer: the Comp tab's Competition Settings button (to Trip Settings → Competition). Missing = no button (players). */ onCompSettings?: () => void;
  /** ☰ Golf Schedule for players (owner 2026-12-31): the same page with nothing changeable. */ readOnly?: boolean;
  /** The saved round's groups, each one's player names (owner 2026-12-31); a group nobody is in yet is empty. */ groupNames?: string[][];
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
  const locked = readOnly || !!locks?.round;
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
  const [cardMissing, setCardMissing] = useState(false); // the picked course loaded, and it has no 18-hole scorecard on file
  // Hole 1, Hole 10 or a Shotgun hole (any hole, owner 2026-12-30).
  const [startHole, setStartHole] = useState<number>(() => { const saved = key ? (values.roundStartHoles as Record<string, number> | undefined)?.[key] : undefined; return validStartHole(saved) ? saved : 1; });
  const [shotgunOpen, setShotgunOpen] = useState(false);
  const [teeTimes, setTeeTimes] = useState<string[]>(slot?.teeTimes ?? []);
  // Groups (owner 2026-12-31): each group is a 2-some, 3-some or 4-some, and the groups decide the round's matches.
  // One size per group, in the same order as the tee times; a group saved before sizes existed is a 4-some.
  const [groupSizes, setGroupSizes] = useState<number[]>(() => (slot?.teeTimes ?? []).map((_, group) => groupSizeOf(key ? (values.groupSizes as Record<string, number[]> | undefined)?.[key] : undefined, group)));
  // Which saved group each row is (null = added just now), so a row keeps its players' names while groups are added or removed.
  const [groupOrigins, setGroupOrigins] = useState<(number | null)[]>(() => (slot?.teeTimes ?? []).map((_, group) => group));
  // Owner 2026-12-31: all the groups together never hold more players than the trip is set up for (Trip Settings → Players).
  const roomLeft = groupRoomLeft(teeTimes.map((_, group) => groupSizeOf(groupSizes, group)), players);
  const addGroup = () => { if (roomLeft < 1) return; setTeeTimes((list) => [...list, list.at(-1) ? bump(list.at(-1)!) : ""]); setGroupSizes((list) => [...teeTimes.map((_, j) => groupSizeOf(list, j)), Math.min(4, roomLeft)]); setGroupOrigins((list) => [...list, null]); };
  const removeGroup = (group: number) => {
    setTeeTimes((list) => list.filter((_, j) => j !== group)); setGroupSizes((list) => list.filter((_, j) => j !== group)); setGroupOrigins((list) => list.filter((_, j) => j !== group));
  };
  const setGroupSize = (group: number, size: number) => setGroupSizes((list) => teeTimes.map((_, j) => (j === group ? size : groupSizeOf(list, j))));
  // The round's team comp is changed right here on the Comp tab and saved with the round (owner 2026-12-16, replacing the
  // 2026-11-30 "only in Trip Settings → Team Competition"). A new round still saves with a format so it's ready.
  const comps = values.localCompetitionType as { individual?: string | null; team?: string | null } | undefined;
  const [opening] = useState(() => roundSaveDefaults(values, key, players));
  const [compDraft, setCompDraft] = useState<RoundCompSettings>(opening.comp);
  const [inComp, setInComp] = useState(opening.inComp);
  const [inIndi, setInIndi] = useState(opening.inIndi);
  const format = compDraft.format;
  const teamCompEdits = competitive && !!comps?.team;
  // Team won on strokes (owner 2026-12-16): a round only needs whether it counts and Gross or Net; no match settings.
  const strokesComp = teamCompEdits && teamWinOf(values).by !== "points";
  // "Counts for Individual" (owner 2026-12-29): the same rule results use, on this screen's unsaved picks. Won on strokes
  // = everyone plays their own ball (the save turns a left-over team-ball format into Singles), so no format blocks it.
  const indiState = indiRoundStateOf({ hasIndi: competitive && !!comps?.individual, hasTeam: teamCompEdits && !strokesComp, inComp, format, switchOn: inIndi });
  // Same rule as the Games tab (lib/platform/tripSkins.ts): with Skins on, a round is in unless switched off.
  const [skins, setSkins] = useState<boolean>(opening.skins);
  // Longest Drive / Closest to the Pin, per round (owner 2026-12-16).
  const [drive, setDrive] = useState<boolean>(opening.drive);
  const [pin, setPin] = useState<boolean>(opening.pin);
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
    setTees(null); setCardMissing(false);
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
    setCardMissing(reply.ok && scorecard.length !== 18);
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
    } else {
      // An existing round with no pars yet takes the scorecard's (owner 2026-12-23); saved pars still win when they arrive.
      setPars((current) => { const filled = parsFromScorecard(current, scorecard); if (filled) setSource("course"); return filled ?? current; });
    }
    if (!reply.ok) setProblem("Couldn't load this course's scorecard right now. The round can still be saved.");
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
  // Owner rule 2026-12-24: pars come from the course's scorecard by themselves (the server copies them when the round
  // saves). Only a course with no scorecard on file (typed by hand, or its card has no 18 holes) has pars to type.
  const typedCard = !!course && (!course.ref || cardMissing);
  // Save button (owner 2026-11-30, same as Trip Settings): grey "Saved" when nothing changed, gold "Save" once something
  // has. A new round always has something to save; an existing one compares against how it opened, plus its pars.
  const current = JSON.stringify({ day, ref: course?.ref ?? null, name: course?.name ?? null, tee, startHole, teeTimes, groupSizes, compDraft, inComp, inIndi, skins, drive, pin });
  const [opened] = useState(current);
  const [parsChecked, setParsChecked] = useState(!slot); // the saved-pars check has answered (no "Save" flash while it loads)
  const dirty = !slot || current !== opened || (parsChecked && !parsSaved && typedCard);
  const canSave = !locked && dirty && day !== null && !!course?.name.trim() && (parsComplete || !typedCard) && !busy;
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

  // Competition Settings (owner 2026-12-31) leaves for Trip Settings → Competition; changes typed here would be lost, so ask first.
  const openCompSettings = () => {
    const go = () => { onClose(); onCompSettings?.(); };
    if (readOnly) return go();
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
      target = key;
      const out = roundSavePatch(latest, basis, { key, day, course, tee, teeFacts: tee ? teeInfo[tee] : undefined, teeTimes, groupSizes, startHole, competitive, players, comp: compDraft, inComp, inIndi, skins, drive, pin });
      if (!out) { noRoom = true; return null; }
      target = out.key;
      savedValues = { ...latest, ...out.patch };
      return out.patch;
    };
    const patch = saveWith ? null : build(values);
    const ok = saveWith ? await saveWith(build) : patch ? await writeMany(patch) : false;
    if (noRoom) { setBusy(null); setProblem("That day already has 2 rounds. Pick another day."); return false; }
    if (!ok) { setBusy(null); setProblem(saveProblem?.() ?? "Couldn't save the round. Check your connection and try again."); return false; }

    // 2. A course with a scorecard: the server already copied its pars with the save above; this only hands it the same
    //    card sooner and never stops the save. A course typed by hand: the pars typed here are the only ones there are.
    if (!parsSaved && parsComplete) {
      const number = tripSchedule(savedValues, basis).slots.find((s) => s.key === target)?.number;
      const confirm = (from: "course" | "manual") => apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/round-pars`,
        { method: "POST", body: { action: "confirm", round: number, source: from, pars } });
      let reply = await confirm(course.ref ? source : "manual");
      if (reply.status === 409 && source === "course") reply = await confirm("manual"); // scorecard didn't match exactly: keep these pars as typed
      if (reply.status !== 200 && typedCard) { setBusy(null); setProblem(`The round saved, but its scorecard didn't: ${reply.body?.error ?? "try again"}.`); return false; }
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
  /** The group whose tee time picker is up (owner 2026-12-31); null = none. */
  const [timeFor, setTimeFor] = useState<number | null>(null);
  const [teeTimesOpen, setTeeTimesOpen] = useState(false);
  const dateText = day === null ? "Pick a date" : roundDay(days.find((d) => d.index === day)?.date ?? "");
  const parTotal = pars.reduce<number>((t, p) => t + (p ?? 0), 0);
  const info = tee ? teeInfo[tee] : undefined;
  const teeLine = [parTotal ? `Par ${parTotal}` : null, info?.yards ? `${info.yards} yds` : null, info?.rating != null ? info.rating.toFixed(1) : null, info?.slope != null ? String(info.slope) : null].filter(Boolean).join(" / ");

  /** Who attests for who, for one player (the Apple pop-up from a Tee Times row). */
  const whoAttests = (name: string) => {
    const pair = attesting?.pairs[name];
    if (!attesting) return;
    const lines = [pair?.attests ? `${name} attests for ${pair.attests}.` : `${name} has nobody to attest for yet.`, pair?.by ? `${pair.by} attests for ${name}.` : `Nobody attests for ${name} yet.`];
    Alert.alert(name, lines.join("\n"), [...(attesting.onChange ? [{ text: "Change Attesters", onPress: attesting.onChange }] : []), { text: "OK", style: "cancel" as const }]);
  };
  // Play's new setup (owner 2026-12-16): a lifted box on top with Course · Tee Times · Comp tabs under it. Play's box is
  // the lobby; a trip round's is the Round Preview: the Start Round page players will see (tap → full screen).
  const [tab, setTab] = useState<string>(tabs[0]?.id ?? "course");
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
    startHole, teamComp: competitive ? comps?.team ?? null : null, individualComp: indiState === "on" ? comps?.individual ?? null : null, format, inComp,
  });

  // Layout (owner 2026-11-30): rows for date, course, tees, holes + starting hole, scorecard; then Tee times (opens),
  // Competition (shown, with Edit → Trip Settings), Skins (on / off); Save round top right.
  return <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={() => leave(onClose)}>
    <SafeAreaView style={styles.page} edges={["top"]}>
      {/* Owner 2026-12-31: the course search has no ROUND SETUP title or Back up here (its search bar has its own back arrow); they show once a course is picked. */}
      {!searching && <View style={styles.top}>
        <BackButton onPress={() => leave(onClose)} />
        <Text style={styles.heading} accessibilityRole="header">{title ?? (slot ? (readOnly ? `ROUND ${slot.number}` : `ROUND ${slot.number} SETUP`) : "ROUND SETUP")}</Text>
        {/* Save sits top right; the same Save as Edit profile (owner 2026-11-30). */}
        {!locked && !autoSave && <SaveButton onPress={() => void save()} disabled={!canSave} saving={!!busy && busy !== "Deleting…"} label={busy === "Deleting…" ? busy : "Save"} glass />}
      </View>}
      {searching ? <CourseSearch onPick={pick} onByHand={byHand} onCancel={() => slot || course ? setSearching(false) : onClose()} /> : <>
        <Animated.View style={[styles.flex, { transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [0, screenHeight * 0.6] }) }] }]}>
        {/* Round Preview (owner 2026-12-16): its title above, then exactly the Your Round card players get; the tabs on their own under it. */}
        <View style={styles.previewArea}>
          <View style={styles.previewHead}>
            <Text style={styles.previewLabel} accessibilityRole="header">ROUND PREVIEW</Text>
            {!readOnly && <Pressable accessibilityRole="button" onPress={() => setPreviewOpen(true)} hitSlop={8}><Text style={styles.previewOpen}>See what players see ›</Text></Pressable>}
          </View>
          {preview.round.type !== "none" && <Pressable accessibilityRole="button" accessibilityLabel="Round preview. Opens what players will see." onPress={() => setPreviewOpen(true)}
            style={({ pressed }) => pressed && { opacity: 0.85 }}><YourRoundBox round={preview.round} /></Pressable>}
        </View>
        {aboveTabs}
        {tabs.length > 1 && <SetupTabs tabs={tabs} value={tab} onChange={setTab} />}
        <ScrollView style={styles.flex} contentContainerStyle={styles.scroll}>
          {locked && !readOnly && <Text style={styles.lockText}>{locks?.reason ?? "This round has started, so it's locked."} Unlock it below to change it.</Text>}
          {/* Organizer controls that used to sit in Trip Settings → Golf Schedule (owner 2026-11-30: Golf Schedule is the ☰ menu now). */}
          {slot && !readOnly && locks?.lockable && <View style={styles.gutter}><RoundUnlock unlocked={locks.unlocked} round={slot.number}
            onChange={(open) => void writeMany({ unlockedRounds: { ...((values.unlockedRounds as object) ?? {}), [slot.key]: open } })} /></View>}
          {slot && !readOnly && scoring && slot.date === today && scoring.roundNumber === slot.number && <View style={[styles.gutter, { paddingVertical: 8 }]}>
            <StartGroups tripId={tripId} scoring={scoring} organizer onStarted={onSaved} rundownFor={rundownFor} /></View>}

          {/* A tab drawn by whoever opened the page (Trip Control's Round, Matches and Scorecards). */}
          {tabs.find((t) => t.id === tab)?.node}
          {tab === "course" && <>
            <Row icon="calendar" onPress={locked ? undefined : () => setSheet("date")} title={dateText} placeholder={day === null} />
          <Row icon="flag" onPress={locked ? undefined : () => setSearching(true)} title={courseDisplayName(course?.name) || "Search for a course"} placeholder={!course} />
          {course?.ref && <Row icon="square" iconColor={teeColor(tee)} onPress={locked || !tees?.length ? undefined : () => setSheet("tees")}
            title={tees === null ? "Loading tees…" : tee ?? (tees.length ? "Pick tees" : "No tees listed")} subtitle={teeLine || undefined} placeholder={!tee} />}
          <Row icon="flag.checkered" onPress={locked ? undefined : () => setSheet("holes")} title={`18 Holes  |  Starting Hole ${startHole}`} />
          {course && <Row icon="tablecells" onPress={() => setSheet("scorecard")} title="Scorecard"
            subtitle={parsComplete ? `Par ${parTotal}` : typedCard ? "Type the scorecard" : undefined} accent={typedCard && !parsComplete} />}
            <View style={styles.sections}>{slot && !locked && !locks?.lockable && <Pressable accessibilityRole="button" onPress={remove} style={styles.sectionRow}><Text style={styles.deleteText}>DELETE ROUND</Text></Pressable>}</View>
          </>}
          {tab === "tees" && <View style={styles.sections}>
            {teesTop}
            <Text style={styles.tabHeading}>Tee Times</Text>
            <View style={styles.teeList}>
              {teeTimes.map((t, i) => {
                const fixed = locked || !!locks?.tee(i);
                const size = groupSizeOf(groupSizes, i);
                const origin = groupOrigins[i];
                const names = origin != null ? groupNames?.[origin] ?? [] : [];
                const least = GROUP_SIZES[0], most = GROUP_SIZES[GROUP_SIZES.length - 1];
                // A group (owner 2026-12-31), no box around it: its tee time on the left; on the right the player amount
                // (the Players setting's − / +, 1 to 5) and the x that removes it. Under them, the box its players' names go
                // in: one numbered row per spot (1, 2, 3, 4), each waiting for a name until its player is picked.
                return <View key={i} style={styles.groupBlock} accessibilityLabel={`Group ${i + 1}`}>
                  <View style={styles.teeRow}>
                    {/* Owner 2026-12-31: the tee time is big gold text; tap it (or Add Time) and the time picker pulls up straight away. */}
                    {fixed ? <Text style={styles.teeValue}>{t ? timeLabel(t) : "Time TBD"}</Text>
                      : !t ? <AddDateTime kind="time" label={`Tee time ${i + 1}`} onPress={() => { setTeeTimes((list) => { const before = list.slice(0, i).filter(Boolean).at(-1); return list.map((x, j) => (j === i ? (before ? bump(before) : "08:00") : x)); }); setTimeFor(i); }} />
                      : <Pressable accessibilityRole="button" accessibilityLabel={`Tee time ${i + 1}, ${timeLabel(t)}. Change`} onPress={() => setTimeFor(i)} hitSlop={8} style={({ pressed }) => pressed && { opacity: 0.6 }}>
                        <Text style={styles.teeValue}>{timeLabel(t)}</Text></Pressable>}
                    <View style={styles.flex} />
                    {!readOnly && <Text style={styles.sizeValue} accessibilityLiveRegion="polite">{size}</Text>}
                    {!readOnly && <AppleStepper label={`players in group ${i + 1}`} disabled={fixed} minusDisabled={size <= least} plusDisabled={size >= most || roomLeft < 1}
                      onMinus={() => setGroupSize(i, size - 1)} onPlus={() => setGroupSize(i, size + 1)} />}
                    {!fixed && <Pressable accessibilityRole="button" accessibilityLabel={`Remove group ${i + 1}`} onPress={() => removeGroup(i)} style={styles.remove}>
                      <SymbolView name="xmark" size={14} tintColor={colors.wizardMuted} /></Pressable>}
                  </View>
                  <View style={styles.namesAndCards}>
                  <View style={styles.namesBox} accessibilityLabel={names.length ? `Players: ${names.join(", ")}` : `${size} ${size === 1 ? "spot" : "spots"}, players not picked yet`}>
                    {Array.from({ length: Math.max(size, names.length) }, (_, n) => <Pressable key={n} accessibilityRole={attesting && names[n] ? "button" : "text"} disabled={!attesting || !names[n]} onPress={() => names[n] && whoAttests(names[n])} style={styles.nameRow}>
                      <Text style={styles.nameNumber}>{n + 1}</Text>
                      <Text style={styles.namesText} numberOfLines={1}>{names[n] ?? ""}</Text>
                    </Pressable>)}
                  </View>
                  {/* Att. (owner 2027-01-01): the row number of the player this one attests for; tap for who attests for who. */}
                  {attesting && <View style={styles.attColumn}>
                    <Text style={styles.attLabel}>Att.</Text>
                    {Array.from({ length: Math.max(size, names.length) }, (_, n) => {
                      const attests = names[n] ? attesting.pairs[names[n]]?.attests ?? null : null;
                      const row = attests ? names.indexOf(attests) : -1;
                      return <Pressable key={n} accessibilityRole="button" accessibilityLabel={names[n] ? (attests ? `${names[n]} attests for ${attests}` : `${names[n]} has nobody to attest for yet`) : undefined}
                        disabled={!names[n]} onPress={() => names[n] && whoAttests(names[n])} style={styles.attRow}>
                        <Text style={styles.attNumber}>{names[n] ? (row >= 0 ? row + 1 : "–") : ""}</Text>
                      </Pressable>;
                    })}
                  </View>}
                  {/* Trip Control (owner 2027-01-01): each player's Scorecard button, level with their name, in the open
                      room right of the box. */}
                  {onPlayerCard && <View style={styles.cardButtons}>
                    {Array.from({ length: Math.max(size, names.length) }, (_, n) => <View key={n} style={styles.cardButtonRow}>
                      {!!names[n] && <Pressable accessibilityRole="button" accessibilityLabel={`${names[n]}'s scorecard`} onPress={() => onPlayerCard(names[n])} hitSlop={6}
                        style={({ pressed }) => [styles.cardButton, pressed && { opacity: 0.6 }]}><Text style={styles.cardButtonText}>Scorecard</Text></Pressable>}
                    </View>)}
                  </View>}
                  </View>
                </View>;
              })}
              {!locked && teeTimes.length < 16 && roomLeft > 0 && <Pressable accessibilityRole="button" onPress={addGroup} style={styles.add}>
                <Text style={styles.link}>＋ Add group</Text></Pressable>}
            </View>
            {teesBottom}
          </View>}
          {tab === "comp" && <View style={styles.sections}>
            {/* Owner 2026-12-31: organizers jump straight to Trip Settings → Competition from here (right-aligned, with an arrow); no competition = "No comp selected". */}
            {onCompSettings && <View style={styles.compSettings}><SaveButton glass label="Competition Settings ›" onPress={openCompSettings} /></View>}
            {!competitive && <Text style={styles.tabNote}>No comp selected</Text>}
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
              {/* Owner 2026-12-29: this round on / off for the Individual. Off and greyed on a format where you don't
                  play your own ball the whole way (Scramble, Alternate Shot, Chapman, Shamble). */}
              {indiState !== "none" && <View style={styles.gutter}>
                <View style={styles.sideRowFlush}>
                  <Text style={styles.sideName}>Counts For Individual</Text>
                  <View style={styles.flex} />
                  <Switch value={indiState === "on"} onValueChange={setInIndi} disabled={locked || indiState === "format" || indiState === "out"}
                    trackColor={{ true: colors.gold, false: "rgba(251,248,241,0.2)" }} accessibilityLabel="Counts for the individual this round" />
                </View>
                {(indiState === "format" || indiState === "out") && <Text style={styles.indiNote}>{indiState === "format" ? INDI_FORMAT_NOTE : INDI_OUT_NOTE}</Text>}
              </View>}
            </>}
            {/* Side Games (owner 2026-12-16): Skins, Longest Drive and Closest to the Pin, one per row, lined up. */}
            <View style={styles.compDivider} />
            <View style={styles.sectionRow}><Text style={styles.sectionTitle} accessibilityRole="header">SIDE GAMES</Text></View>
            {([["Skins", skins, setSkins], ["Longest Drive", drive, setDrive], ["Closest to the Pin", pin, setPin]] as const).map(([title, on, set]) => <View key={title} style={styles.sideRow}>
              <Text style={styles.sideName}>{title}</Text>
              <View style={styles.flex} />
              <Switch value={on} onValueChange={set} disabled={locked} trackColor={{ true: colors.gold, false: "rgba(251,248,241,0.2)" }} accessibilityLabel={`${title} this round`} />
            </View>)}
            {compBottom && <View style={styles.gutter}>{compBottom}</View>}
          </View>}
        </ScrollView>
        </Animated.View>
        <View style={styles.foot}>
          {/* Golf Schedule sets the course up; everything else about the round is run in Trip Control (owner 2026-12-31). */}
          {controlLink && slot && <Pressable accessibilityRole="button" accessibilityLabel={`Tee times, comp, matches and scorecards for round ${slot.number}, in Trip Control`} onPress={() => leave(controlLink)}
            style={({ pressed }) => [styles.controlLink, pressed && { opacity: 0.8 }]}><Text style={styles.controlLinkText}>Tee Times, Comp, Matches and Scorecards ›</Text></Pressable>}
          {problem && <Text style={styles.problem}>{problem}</Text>}
          {!locked && !parsComplete && typedCard && <Text style={styles.hint}>This course has no scorecard on file. Type each hole's par on the Scorecard to save.</Text>}
        </View>
        <SafeAreaView edges={["bottom"]} />
      </>}

      {previewOpen && <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setPreviewOpen(false)}>
        <StartRoundPage data={previewAttesting ? { ...preview, me: { ...preview.me, name: previewAttesting.me || preview.me.name }, marking: { ...preview.me, name: previewAttesting.marking, line: "You keep their card too" } } : preview} onBack={() => setPreviewOpen(false)} onStart={() => showToast("Preview only. Players start the round from here on the day.")} />
        <View pointerEvents="none" style={styles.previewTag}><Text style={styles.previewTagText}>PREVIEW</Text></View>
      </Modal>}
      {timeFor !== null && teeTimes[timeFor] !== undefined && (() => {
        const t = teeTimes[timeFor] || "08:00";
        const picker = <DateTimePicker value={new Date(2000, 0, 1, Number(t.split(":")[0]) || 0, Number(t.split(":")[1]) || 0)} mode="time" display="spinner"
          onChange={(e: DateTimePickerEvent, d?: Date) => {
            if (e.type === "set" && d) setTeeTimes((list) => list.map((x, j) => (j === timeFor ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : x)));
            if (Platform.OS !== "ios") setTimeFor(null); // Android shows its own pop-up: one answer and it is gone
          }}
          themeVariant="dark" textColor={colors.cream} accentColor={colors.gold} accessibilityLabel={`Tee time ${timeFor + 1}`} />;
        if (Platform.OS !== "ios") return picker;
        return <Modal visible transparent animationType="slide" onRequestClose={() => setTimeFor(null)}>
          <View style={styles.timeOverlay}>
            <Pressable accessibilityRole="button" accessibilityLabel="Done" onPress={() => setTimeFor(null)} style={StyleSheet.absoluteFill} />
            <View style={styles.timeSheet}>
              <View style={styles.sheetTop}>
                <Text style={styles.sheetTitle}>Tee Time</Text>
                <Pressable accessibilityRole="button" onPress={() => setTimeFor(null)} hitSlop={8}><Text style={styles.timeDone}>Done</Text></Pressable>
              </View>
              {picker}
            </View>
          </View>
        </Modal>;
      })()}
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
          <Pressable accessibilityRole="radio" accessibilityState={{ checked: startChoiceOf(startHole) === "shotgun" }} onPress={() => setShotgunOpen(true)} style={({ pressed }) => [styles.option, startChoiceOf(startHole) === "shotgun" && styles.optionOn, pressed && styles.pressed]}>
            <View style={styles.rowText}><Text style={styles.rowTitle}>{startChoiceOf(startHole) === "shotgun" ? `Shotgun, Hole ${startHole}` : "Shotgun"}</Text>
              <Text style={styles.rowSub}>{startChoiceOf(startHole) === "shotgun" ? startHoleNote(startHole)?.replace("You'll play", "Play").replace(/\.$/, "") : "Pick any hole to start on"}</Text></View>
            {startChoiceOf(startHole) === "shotgun" && <SymbolView name="checkmark" size={16} weight="semibold" tintColor={colors.gold} />}
          </Pressable>
          <ShotgunHolePicker visible={shotgunOpen} hole={startHole} onClose={() => setShotgunOpen(false)} onDone={(hole) => { setStartHole(hole); setShotgunOpen(false); }} />
        </ScrollView>
      </Modal>}
      {sheet === "scorecard" && course && <ScorecardSheet course={courseDisplayName(course.name)} tee={tee} pars={pars} yards={tee ? yards[tee] ?? null : null} confirmed={parsSaved}
        editing={editPars && !locked && typedCard} canEdit={!locked && typedCard} onEdit={() => setEditPars(true)} onPar={setPar} onClose={() => setSheet(null)} />}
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
function SetupTabs({ tabs, value, onChange }: { tabs: RoundTab[]; value: string; onChange: (tab: string) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const glass = useGlass();
  return <View style={styles.setupTabs} accessibilityRole="tablist">
    {tabs.map(({ id: key, label }) => {
      const on = value === key;
      return <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(key)}
        style={({ pressed }) => [styles.setupTab, on && !glass && styles.setupTabOn, pressed && { opacity: 0.7 }]}>
        {on && <GlassBacking radius={10} />}
        <Text style={[styles.setupTabText, on && styles.setupTabTextOn]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{label}</Text>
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
  return <Modal visible transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
      <Animated.View onLayout={(event) => setScorecardHeight(event.nativeEvent.layout.height)} style={[styles.shortSheet, { minHeight: height * 0.3, maxHeight: height * (editing ? 0.6 : 0.45), transform: [{ translateY: drag.y }] }]}>
        <View style={{ minHeight: 32 }} />
        <View style={styles.shortTop}>
          <View style={styles.rowText}>
            <Text style={styles.sheetTitle}>Scorecard</Text>
            <Text style={styles.rowSub} numberOfLines={1}>{[course, tee ? `${tee} tees` : null].filter(Boolean).join(" · ")}</Text>
          </View>
          {canEdit && !editing && <Pressable accessibilityRole="button" onPress={onEdit}><Text style={styles.link}>Type scorecard</Text></Pressable>}
          <SheetClose onPress={onClose} />
        </View>
        <ScrollView contentContainerStyle={styles.shortBody} keyboardShouldPersistTaps="handled">
          {nine(0, "OUT")}
          {nine(9, "IN")}
          <Text style={styles.muted}>Total par {sum(pars, 0, 18) ?? "—"}{hasYards ? ` · ${sum(yards!, 0, 18) ?? "—"} yds` : ""}</Text>
        </ScrollView>
        <SheetGrabber drag={drag} />
      </Animated.View>
    </View>
  </Modal>;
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
      {words.length >= 2 && search.status !== "loading" && <SearchRow title={`Enter “${words}” by hand`} subtitle="No scorecard on file, so you type it once" icon="plus" onPress={() => onByHand(words)} />}
    </ScrollView>
  </>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  top: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: gutter, minHeight: 64 },
  back: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.wizardFill },
  heading: { flex: 1, fontFamily: fonts.bold, fontSize: 18, letterSpacing: 0.5, color: colors.cream },
  flex: { flex: 1 },
  gutter: { paddingHorizontal: gutter },
  scroll: { paddingBottom: 32 },
  // The Round Preview (title above, the Your Round card) and the tabs under it, on their own.
  previewArea: { marginHorizontal: gutter, marginTop: 4, gap: 8 },
  previewHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  previewLabel: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.1, color: colors.tripLabel },
  previewOpen: { fontFamily: fonts.semibold, fontSize: 12, color: colors.avatarGold },
  setupTabs: { flexDirection: "row", marginTop: 14, marginBottom: 4, marginHorizontal: gutter, padding: 4, borderRadius: radius.toast, backgroundColor: (colors.darkBackground as string) === maroonMastersColors.darkBackground ? "rgba(20,4,6,0.20)" : "rgba(3,16,11,0.20)", borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.cream, 0.18) },
  setupTab: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 49, borderRadius: radius.close, overflow: "hidden" },
  setupTabOn: { backgroundColor: withAlpha(colors.cream, 0.06) },
  controlLink: { minHeight: 46, marginHorizontal: gutter, marginBottom: 8, borderRadius: radius.control, borderWidth: 1, borderColor: colors.goldBright, alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
  controlLinkText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  setupTabText: { fontFamily: fonts.semibold, fontSize: 15, color: withAlpha(colors.cream, 0.7) },
  setupTabTextOn: { fontFamily: fonts.bold, color: colors.cream },
  setupTabLine: { position: "absolute", bottom: 0, width: "60%", height: 2, borderRadius: 1, backgroundColor: colors.goldBright, opacity: 0.6 },
  tabHeading: { marginHorizontal: gutter, marginBottom: 4, fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  compSettings: { marginHorizontal: gutter, marginBottom: 8, alignItems: "flex-end" },
  tabNote: { marginHorizontal: gutter, marginVertical: 8, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.boardInk },
  previewTag: { position: "absolute", top: 58, right: gutter, paddingHorizontal: 12, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.goldBright },
  previewTagText: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.2, color: colors.page },
  searchList: { paddingHorizontal: gutter, paddingBottom: 140 },
  credit: { marginTop: 14, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.searchFaint },
  lockText: { marginHorizontal: gutter, marginBottom: 10, padding: 12, borderRadius: radius.control, borderWidth: 1, borderColor: colors.gold, fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 60, paddingHorizontal: gutter, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: withAlpha(colors.avatarGold, 0.25), backgroundColor: colors.wizardFill },
  rowIcon: { width: 26, alignItems: "center" },
  rowText: { flex: 1, minWidth: 0, gap: 3 },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  rowTitleAccent: { color: colors.gold },  rowSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
  swatch: { width: 20, height: 20, borderRadius: 5, borderWidth: 2, borderColor: colors.cream },
  pressed: { opacity: 0.7 },
  sections: { paddingTop: 12, gap: 4 },
  sectionRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, paddingHorizontal: gutter },
  compDivider: { height: StyleSheet.hairlineWidth, backgroundColor: withAlpha(colors.cream, 0.15), marginHorizontal: gutter, marginTop: 18, marginBottom: 6 },
  sideRow: { flexDirection: "row", alignItems: "center", minHeight: 46, paddingHorizontal: gutter },
  indiNote: { marginBottom: 8, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.boardInk },
  sideRowFlush: { flexDirection: "row", alignItems: "center", minHeight: 46 },
  compHeading: { marginTop: 10, marginLeft: 2, fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.6, color: colors.boardGold, textTransform: "uppercase" },
  sideName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 14, letterSpacing: 1, color: colors.wizardMuted },
  sectionLabel: { paddingHorizontal: gutter, paddingTop: 10, paddingBottom: 8 },
  sectionDetail: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  teeList: { gap: 4, paddingHorizontal: gutter, paddingBottom: 12, alignItems: "flex-start" },
  teeRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: minTap },
  groupBlock: { alignSelf: "stretch", gap: 6, paddingBottom: 12 },
  // The Players setting's number (TripSetupEditors scorecardStepValue).
  sizeValue: { minWidth: 36, textAlign: "center", fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  // The group's players: the light see-through box (the Done button on Trip Settings' Edit Trip pop-up), always there,
  // empty until they are picked.
  // Owner 2026-12-31: the Scorecards tee sheet look (TripScorecards): a gold tee time over a rounded box, one 44pt row per player. The box stops 60% across from the left, not the full width.
  namesBox: { width: "60%", paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.sheet, backgroundColor: colors.wizardFill },
  nameRow: { height: NAME_LINE, flexDirection: "row", alignItems: "center", gap: 12 },
  namesAndCards: { flexDirection: "row", alignItems: "flex-start" },
  // The same top padding and row height as the names box, so each number sits level with its player.
  attColumn: { width: 44, paddingVertical: 8, alignItems: "center" },
  attLabel: { position: "absolute", top: -9, fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.6, color: colors.wizardMuted },
  attRow: { height: NAME_LINE, width: 44, alignItems: "center", justifyContent: "center" },
  attNumber: { fontFamily: fonts.bold, fontSize: 17, color: colors.goldBright, fontVariant: ["tabular-nums"] },
  // The same top padding and row height as the names box, so each button sits level with its name.
  cardButtons: { flex: 1, paddingVertical: 8, alignItems: "flex-end" },
  cardButtonRow: { height: NAME_LINE, justifyContent: "center" },
  cardButton: { minHeight: 32, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  cardButtonText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.goldBright },
  nameNumber: { width: 16, fontFamily: fonts.semibold, fontSize: 15, color: colors.wizardMuted },
  namesText: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  teeValue: { fontFamily: fonts.semibold, fontSize: 20, color: colors.tripGold, minWidth: 90 },
  remove: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  add: { minHeight: minTap, justifyContent: "center" },
  link: { fontFamily: fonts.semibold, fontSize: 14, color: colors.gold },
  editPill: { minHeight: 30, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.gold, alignItems: "center", justifyContent: "center" },
  editText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.gold },
  deleteText: { fontFamily: fonts.bold, fontSize: 14, letterSpacing: 1, color: colors.errorOnMaroon },
  foot: { paddingHorizontal: gutter, gap: 4 },
  dim: { opacity: 0.5 },
  hint: { textAlign: "center", fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted, paddingBottom: 6 },
  problem: { fontFamily: fonts.semibold, fontSize: 14, color: colors.errorOnMaroon, textAlign: "center", paddingBottom: 6 },
  sheetTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: gutter },
  timeOverlay: { flex: 1, justifyContent: "flex-end", backgroundColor: colors.sheetBackdrop },
  timeSheet: { backgroundColor: colors.page, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingBottom: 28 },
  timeDone: { fontFamily: fonts.bold, fontSize: 16, color: colors.goldBright },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  sheetBody: { paddingHorizontal: gutter, paddingBottom: 40, gap: 10 },
  sheetLabel: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.wizardMuted, marginTop: 8 },
  option: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 52, paddingHorizontal: 14, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  optionOn: { borderWidth: 1, borderColor: colors.gold },
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: colors.sheetBackdrop },
  shortSheet: { backgroundColor: colors.page, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingBottom: 24 },
  grabber: { alignSelf: "center", width: 36, height: 4, borderRadius: 2, backgroundColor: colors.wizardMuted, marginTop: 8 },
  shortTop: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 10 },
  shortBody: { paddingHorizontal: gutter, gap: 10 },
  card: { borderRadius: radius.control, backgroundColor: colors.wizardFill, paddingVertical: 6 },
  cardLine: { flexDirection: "row", alignItems: "center", height: 30 },
  cardHead: { width: 44, paddingLeft: 10, fontFamily: fonts.semibold, fontSize: 12, color: colors.wizardMuted },
  cardCell: { width: 30, textAlign: "center", fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  cardInput: { height: 26, borderRadius: 6, backgroundColor: withAlpha(colors.black, 0.25), padding: 0 },
  cardFaint: { color: colors.wizardMuted, fontSize: 13 },
  cardTotal: { width: 44, fontFamily: fonts.bold },
  muted: { fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
