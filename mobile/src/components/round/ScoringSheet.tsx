import { BackButton } from "~/components/BackButton.tsx";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Alert, LayoutAnimation, PanResponder, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { playOrder, trackedStats, type TrackedStats } from "@/lib/platform/personalRound";
import { buildLiveRound, type LiveRoundKind } from "@/lib/platform/liveRounds";
import type { HolePenalties, ShotResult } from "@/lib/platform/playerRounds";
import type { GameConfig, HoleInput } from "@/lib/platform/roundGames";
import { confirmedPressDecision, scorePressRound } from "@/lib/games/pressRound";
import { cardDone, holeStatsDone, nextPar, PUTT_CHOICES, puttLabel, runningStats, stepStrokes, thruAndToPar, toParText } from "@/lib/platform/roundScoring";
import type { SideGames } from "@/lib/platform/sideGames";
import { SimPillSlot } from "~/components/dev/SimulatorShell.tsx";
import { HoleGame } from "./HoleGame.tsx";
import { ScoringLiveProfile } from "~/components/friends/ScoringLiveProfile.tsx";
import { ScoreMark } from "~/components/round/Leaderboard.tsx";
import { RoundSummaryPage } from "./RoundSummaryPage.tsx";
import { TuckSheet } from "./TuckSheet.tsx";
import { allScoresEntered, inconsistentPuttHoles } from "~/lib/scoringCompleteness.ts";
import type { MyStats } from "~/lib/useRoundScoring.ts";
import { chipStatus, type RowStatus } from "@/lib/platform/holeStatus";
import { puttsStop, holeButton, holeStatsOf, holeToSubmit, holesToFinish, skippedHoles, withHoleStats, type HoleDraft, type HoleStats, type HoleSubmission } from "~/lib/holeSubmit.ts";
import { colors, maroonMastersColors, fonts, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { showToast } from "~/components/Toast.tsx";

type Person = { key: string; name: string; strokes: (number | null)[] };
const tap = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
const pick = () => { Haptics.selectionAsync().catch(() => {}); };
/** Score card label: first name, upper case (website ScoreCard). */
/** Play: how much of the tucked sheet shows above its handle, enough for the hole number and par. */
export const PLAY_PEEK = 56;
const isSide = (name: string) => name.includes(" / "); // a shared ball's side, "Cam / Drew": shown whole
const label = (name: string) => (isSide(name) ? name : name.trim().split(/\s+/)[0] || name).toUpperCase();
/** My score's label: "CAM L." (first name, last initial). */
const myLabel = (name?: string) => {
  const parts = name?.trim().split(/\s+/) ?? [];
  if (!parts[0]) return "MY SCORE";
  return (parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0]).toUpperCase();
};

/**
 * The scorekeeper's scoring sheet, tucked into the bottom of the round screen (website GolfTripScoring as Play uses it).
 * Scoring view: Thru · Hole + Par · To Par, hole chips, one row per player (label, − number +), Putts
 * 0–4+, FWY / GIR dials with PEN, the hole's game taps, and one button at the bottom.
 * Owner 2026-12-29: every hole starts at par; taps only change the screen until Submit Hole, which saves the hole and
 * moves on. The last hole's button is Finish Round, which opens the Round Summary (the "card" view: me and whoever I
 * score for), and Submit Round there is the real submit. No CARD button: top right is LIVE, top left is GPS (the 3D hole) when the round isn't GPS Scoring.
 * Only the stats the round tracks show (round setup's Stats switches); a round started on 10 plays 10→18, then 1→9.
 * The Scoring page IS a full page (owner 2026-12-06): Play / Trips / Tourneys / Leagues pull it up to the full screen
 * and tuck it away (TuckSheet); `page` shows the same page plainly, no tuck (Import Round: you're "in a round").
 */
export function ScoringSheet({ open, onOpenChange, people, meKey, par, range, stats, myStats, onMyStats, onStrokes, onFinish, holeAlert,
  game, gameFits, sideGames, inputs, onPick, onParChange, onSubmit, submitting, locked, referencePar = false, canSubmit = true, cardNotice, startHole, mustScore, myName, parDefault = true, cardPeople, gamePeople, wolves, holeExtra, photoOf, page, initialView = "scoring", yardage, liveProfile, simulatedLiveProfile, fieldPosition, statsEdit = false, gps, onSubmitHole, rows, lockedPeople }: {
  open: boolean; onOpenChange: (open: boolean) => void; people: Person[]; meKey: string; par: number[]; range: [number, number]; stats: boolean | TrackedStats;
  myStats: MyStats; onMyStats: (next: MyStats) => void; onStrokes: (key: string, hole: number, strokes: number) => void;
  onFinish: (hole: number) => void; holeAlert: (hole: number) => boolean; game: GameConfig | null; gameFits: boolean; sideGames: SideGames | undefined;
  inputs: HoleInput[]; onPick: (hole: number, next: HoleInput) => void; onParChange?: (hole: number, par: number) => void;
  /** `withoutStats`: Submit Without Stats (owner 2026-12-07): my optional stats were left out. */
  onSubmit: (opts?: { withoutStats?: boolean }) => void; submitting: boolean; locked: boolean; referencePar?: boolean; canSubmit?: boolean; cardNotice?: ReactNode; startHole?: number;
  /** More on each hole under the game taps: a trip's games (owner 2026-12-02: picks are made where scores go in). */
  holeExtra?: (hole: number) => ReactNode;
  /** A person's profile photo by key, for the game's pick buttons (none = the default picture). */
  photoOf?: (key: string) => string | null | undefined;
  /** Whose scores must be in to submit (Everyone round: just mine and my guests). Default: everyone on the sheet. */
  mustScore?: string[];
  /** The whole group in playing order, for game / side-game picks (owner 2026-12-07: greenies when everyone scores their own card); default `people`. */
  gamePeople?: { key: string; name: string }[];
  /** My full name, shown on my score as "CAM L." (owner 2026-11-30); "MY SCORE" when not known. */
  myName?: string;
  /** Empty scores show par, faded; tapping the number records it. */
  parDefault?: boolean;
  /** Who the Card shows (owner 2026-11-30): the whole group, even people scoring themselves. Default: `people`. */
  cardPeople?: Person[];
  /** Wolf: the Wolf on each hole (by hole index), when it isn't the plain rotation. */
  wolves?: number[];
  /** Show it as a plain full page (no tuck-away), with a back arrow top left (Import Round, owner 2026-12-06). */
  page?: { onBack: () => void };
  /** Starting screen for a freshly mounted sheet, including the development scorecard simulator. */
  initialView?: "scoring" | "card";
  yardage?: (number | null)[] | null;
  fieldPosition?: string | null;
  liveProfile?: { profileId: string; expectedKey: string };
  /** In-memory simulator content, never passed by a real round. */
  simulatedLiveProfile?: ReactNode;
  /** Edit my stats after submit (owner 2026-12-10): scores frozen, stats live; Next Hole moves freely; Save Stats = onSubmit. */
  statsEdit?: boolean;
  /** "view" = the course's 3D hole: the GPS button, top left opposite LIVE (owner 2026-12-29). "scoring" = GPS Scoring turned
   *  on for the round: a Plot Shots button under the scores opens the shot map; `required` = it takes the place of typing
   *  stats (owner 2026-12-31). Holes are 0-based. */
  gps?: { kind: "view" | "scoring"; required?: boolean; available(hole: number): boolean; scored?(hole: number): boolean; onOpen(hole: number): void };
  /** Submit Hole as one save (trips: my score and stats go in one entry). Default: onMyStats, then onStrokes for each new score. */
  onSubmitHole?: (hole: number, entry: HoleSubmission) => void;
  /** My card is already in (trips, leagues). The Round Summary button is on every hole now, so this changes nothing here; callers still pass it. */
  submitted?: boolean;
  /**
   * Each row's hole statuses, by person key (owner 2026-12-30, lib/platform/holeStatus.ts): green = saved and the other
   * phone agrees, red = the two phones differ, grey = not finished. Colours the hole chips and the Round Summary. Missing = no colours.
   */
  rows?: Record<string, RowStatus>;
  /** People (keys) whose score can't change while the sheet itself is still open for the others: my own card once it is submitted, while I can still fix the score I keep for my player (Tourneys). */
  lockedPeople?: string[];
}) {
  const insets = useSafeAreaInsets();
  const tripColors = useTripColors();
  const styles = useScoringStyles();
  const me = people.find((p) => p.key === meKey);
  const on = trackedStats(stats);
  const anyStat = on.putts || on.fairways || on.greens || on.penalties;
  const order = useMemo(() => playOrder(range, startHole), [range, startHole]);
  const firstOpen = useMemo(() => order.find((h) => me?.strokes[h] == null) ?? order[order.length - 1], [me, order]);
  const [hole, setHole] = useState(firstOpen);
  const [view, setView] = useState<"scoring" | "card">(initialView);
  const [expandedStat, setExpandedStat] = useState<"Fairway" | "Green" | null>(null);
  const touchedCompass = useRef(false);
  const closeStatChoices = () => {
    if (!expandedStat) return;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedStat(null);
  };
  useEffect(() => { setExpandedStat(null); }, [hole, open, view]);
  // LIVE (owner 2026-12-08): my live round in the standard 85% slide-up — the same sheet as watching someone else's
  // (top part and all, grab line top middle, X bottom right) — over everything; tuck it away to keep scoring.
  const [liveOpen, setLiveOpen] = useState(false);
  const hasLive = !!(liveProfile || simulatedLiveProfile);
  // Closing the sheet always goes back to scoring (owner 2026-11-30: it stayed on Card and the tucked peek broke).
  useEffect(() => { if (!open) setView("scoring"); }, [open]);
  const holes = order;
  const rowList = useMemo(() => Object.values(rows ?? {}), [rows]);
  const { thru, toPar } = thruAndToPar(me?.strokes ?? [], par, range);
  const go = (next: number) => { if (order.includes(next)) { pick(); setHole(next); } };
  /** The hole before / after this one in playing order. */
  const step = (from: number, by: 1 | -1) => order[order.indexOf(from) + by];
  const goRef = useRef((by: 1 | -1) => { void by; });
  goRef.current = (by) => { const next = step(hole, by); if (next !== undefined) go(next); };
  // A clear sideways swipe on the score cards: left = next hole, right = previous (website swipeHoles).
  const swipe = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 24 && Math.abs(g.dy) < 40,
    onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) > 60 && Math.abs(g.dy) < 40) goRef.current(g.dx < 0 ? 1 : -1); },
  })).current;

  const inconsistent = on.putts ? inconsistentPuttHoles(me?.strokes ?? [], myStats.putts, range) : [];
  const scoresIn = allScoresEntered(mustScore ? people.filter((p) => mustScore.includes(p.key)) : people, range);
  const statsIn = cardDone({ range, par, ...myStats, stats });
  const done = statsIn && scoresIn && inconsistent.length === 0;
  // A missing score → red rim and go back; a missing stat (stats on) → yellow rim, Go Back or Submit Without Stats.
  const scorers = mustScore ? people.filter((p) => mustScore.includes(p.key)) : people;
  const inRange = Array.from({ length: range[1] - range[0] }, (_, i) => range[0] + i);
  const missingScores = inRange.filter((h) => scorers.some((p) => p.strokes[h] == null));
  const missingStats = inRange.filter((h) => !holeStatsDone({ hole: h, par, ...myStats, stats }) || inconsistent.includes(h + 1));
  // Submit Round waits for everything (owner 2026-12-29): every score, and every stat the round asks for.
  const roundReady = scoresIn && (!anyStat || done);
  // Holes I went past with something missing get the red square; holes I haven't reached never do.
  const holeComplete = (h: number) => !missingScores.includes(h) && !(anyStat && missingStats.includes(h));
  const toFinish = holesToFinish(order, (h) => me?.strokes[h] != null, holeComplete, hole).sort((a, b) => a - b);
  const skipped = statsEdit ? [] : skippedHoles(order, (h) => me?.strokes[h] != null, holeComplete);
  const backTo = (h: number) => { go(h); setView("scoring"); };
  const holePar = par[hole];
  // GPS required (owner 2026-12-31): my score on this hole comes from Plot Shots, so no − / + and no stat rows for me. Whoever I attest keeps theirs.
  const plotOnly = gps?.kind === "scoring" && !!gps.required && gps.available(hole) && !locked && !statsEdit;
  // What I've tapped on each hole and not submitted yet (kept while the sheet is up; never saved or sent).
  const [drafts, setDrafts] = useState<Record<number, HoleDraft>>({});
  const draft = drafts[hole];
  const editDraft = (part: HoleDraft) => setDrafts((all) => ({ ...all, [hole]: { ...all[hole], ...part } }));
  const dropDraft = (h: number) => setDrafts((all) => { if (!(h in all)) return all; const next = { ...all }; delete next[h]; return next; });
  // Edit Stats (after submit) has no Submit Hole: its stat taps go straight in.
  const holeStats: HoleStats = statsEdit ? holeStatsOf(myStats, hole) : draft?.stats ?? holeStatsOf(myStats, hole);
  const setStat = (part: { putts?: number | null; fairway?: ShotResult | null; green?: ShotResult | null; penalty?: keyof HolePenalties }) => {
    const next: HoleStats = { ...holeStats };
    if ("putts" in part) next.putts = part.putts ?? null;
    if ("fairway" in part) next.fairway = part.fairway ?? null;
    if ("green" in part) next.green = part.green ?? null;
    if (part.penalty) { const now = holeStats.penalties ?? { fairway: false, green: false }; next.penalties = { ...now, [part.penalty]: !now[part.penalty] }; }
    if (statsEdit) onMyStats(withHoleStats(myStats, hole, next)); else editDraft({ stats: next });
  };
  /** Balata Press sides (two equal teams), or null when the group doesn't fit. */
  const pressSides = () => {
    const group = (gamePeople ?? people).map(p => (cardPeople ?? people).find(q => q.key === p.key));
    const teams = group.length === 2 ? [0, 1] : (game?.teams ?? [0, 0, 1, 1]);
    const ok = !group.some(p => !p) && [2, 4].includes(group.length) && teams.filter(t => t === 0).length === group.length / 2 && teams.filter(t => t === 1).length === group.length / 2;
    return ok ? { group: group as Person[], teams } : null;
  };
  /** Submit Hole: save this hole as it shows (par when untouched), with my stats and the game picks. */
  const submitHole = () => {
    // A hole that has to be plotted: my score only ever comes from the shots.
    const entry = holeToSubmit(plotOnly ? people.filter((p) => p.key !== meKey) : people, hole, holePar, draft, myStats);
    if (onSubmitHole) onSubmitHole(hole, entry);
    else {
      if (entry.statsChanged) onMyStats(entry.stats);
      for (const key of entry.changed) onStrokes(key, hole, entry.strokes[key]);
    }
    if (draft?.pick) onPick(hole, draft.pick);
    dropDraft(hole);
    return entry.strokes;
  };
  /** An impossible hole (putts equal to or above my score, or a green ticked hit that the score and putts rule out): a small haptic and the words, and the hole doesn't go in until it is fixed (owner 2026-12-30). */
  const puttsStopped = () => {
    // Trips and leagues too (review 2026-12-31): their par is the course's own, so it is as real as a Play round's.
    const greenChecked = on.greens;
    const stop = on.putts && !plotOnly ? puttsStop(draft?.strokes?.[meKey] ?? me?.strokes[hole] ?? holePar, holeStats.putts, greenChecked ? holePar : null, greenChecked ? holeStats.green : null) : null;
    if (!stop) return false;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    showToast(stop);
    return true;
  };
  const pressSubmitHole = () => {
    if (puttsStopped()) return;
    tap();
    const sent = submitHole();
    // Balata Press: a won hole asks Bank 1 or Press before the next one, so stay here until it's chosen.
    if (game?.id === "balata_press" && gameFits) {
      const sides = pressSides();
      const values = sides?.group.map(p => sent[p.key] ?? p.strokes[hole] ?? null) ?? [];
      if (sides && values.every(v => v != null)) {
        const low = (team: number) => Math.min(...(values as number[]).filter((_, i) => sides.teams[i] === team));
        if (low(0) !== low(1) && confirmedPressDecision(inputs[hole]?.balataPress, values, sides.teams) === undefined) return;
      }
    }
    const next = step(hole, 1);
    if (next !== undefined) setHole(next);
  };
  /** Finish Round (last hole): save the hole, then the Round Summary. The hole just sent isn't in `people` yet, so it isn't "missing". */
  const pressFinish = () => {
    if (puttsStopped()) return;
    tap();
    submitHole();
    setView("card");
  };
  /** Submit Round, on the Round Summary: the real submit. */
  const submitRound = () => {
    tap();
    if (game?.id === "balata_press" && gameFits) {
      const sides = pressSides();
      if (!sides) { showToast("Check teams. Balata Press needs two equal sides."); return; }
      const result = scorePressRound({ holes: order, scores: sides.group.map(p => p.strokes), teams: sides.teams, decisions: inputs.map(i => i?.balataPress) });
      if (result.awaiting) { Alert.alert(result.awaiting === "decision" ? "Choose bank or press" : "Missing scores", `Complete hole ${result.nextHole! + 1} before finishing.`, [{ text: "Go Back", onPress: () => backTo(result.nextHole!) }]); return; }
    }
    if (!roundReady) return; // the button is greyed out until then
    // The last check (owner 2026-12-29): one pop-up before the round really goes in.
    Alert.alert("Are You Sure?", "This submits your round.", [
      { text: "Keep Editing", style: "cancel" },
      { text: "Submit Round", onPress: () => onSubmit() },
    ]);
  };
  const pen = holeStats.penalties ?? { fairway: false, green: false };
  // The stat strip adds up the holes played before this one (owner 2026-12-16): on hole 7, holes 1-6.
  const sofar = runningStats({ before: order.slice(0, Math.max(0, order.indexOf(hole))), par, ...myStats });
  const shown = (n: number | null, suffix = "") => n === null ? "-" : `${n}${suffix}`;

  // Simulator controls float independently; the inline slot renders nothing.
  // Top right: LIVE only (owner 2026-12-29: no CARD button); nothing there on a round with no live sheet.
  const cardPill = (
    <View style={styles.topRight}>
      <SimPillSlot />
      {hasLive && <Pressable accessibilityRole="button" accessibilityLabel="Open live sheet" onPress={() => { pick(); setLiveOpen(true); }} style={styles.cardPill}>
        <LiftedBox outline="none" corner={10} style={styles.cardBox} contentStyle={styles.cardBoxContent}>
          <Text style={styles.cardPillText}>LIVE</Text>
        </LiftedBox>
      </Pressable>}
    </View>
  );
  // Top left, mirroring LIVE: GPS (the 3D hole). Nothing there on a GPS Scoring round (owner 2026-12-31).
  const gpsPill = gps?.kind === "view" && gps.available(hole) ? (
    <Pressable accessibilityRole="button" accessibilityLabel={`Open GPS for hole ${hole + 1}`} onPress={() => { pick(); gps.onOpen(hole); }} style={styles.cardPill}>
      <LiftedBox outline="none" corner={10} style={styles.cardBox} contentStyle={styles.cardBoxContent}>
        <Text style={styles.cardPillText}>GPS</Text>
      </LiftedBox>
    </Pressable>
  ) : null;
  // GPS Scoring: Plot Shots, under the scores. When the round requires it, it replaces the stat rows (the shots fill them in).
  const plotLabel = gps?.scored?.(hole) ? "Edit Shots" : "Plot Shots";
  const plotShots = gps?.kind === "scoring" && gps.available(hole) && !locked && !statsEdit ? (
    <Pressable accessibilityRole="button" accessibilityLabel={`${plotLabel} for hole ${hole + 1}`}
      // The shot map fills the hole in itself, so what I tapped here for this hole is dropped.
      onPress={() => { pick(); dropDraft(hole); gps.onOpen(hole); }} style={({ pressed }) => [styles.plotShots, pressed && styles.pressed]}>
      <LiftedBox corner={radius.control} style={styles.cardBox} contentStyle={styles.cardBoxContent}>
        <Text style={styles.finishText}>{plotLabel}</Text>
      </LiftedBox>
    </Pressable>
  ) : null;
  const content = (
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={styles.scoreboard}>
            <View style={styles.boardHole}>
              <Text style={styles.boardHoleNumber} accessibilityLabel={`Hole ${hole + 1}`}>{hole + 1}</Text>
              {onParChange && !locked
                ? <Pressable accessibilityRole="button" accessibilityLabel={`Par ${holePar} for hole ${hole + 1}. Tap to change`} onPress={() => { tap(); onParChange(hole, nextPar(holePar)); }}><Text style={styles.boardDetail}>PAR {holePar}  |  {yardage?.[hole] != null ? `${yardage[hole]} YDS` : "- YDS"}  EDIT</Text></Pressable>
                : <Text style={styles.boardDetail}>PAR {holePar}  |  {yardage?.[hole] != null ? `${yardage[hole]} YDS` : "- YDS"}</Text>}
            </View>
            {(anyStat || fieldPosition) && <View style={styles.boardExtras}>
              {anyStat && <View style={styles.boardStats} accessibilityLabel="Round statistics so far">
                {[
                  ...(on.putts ? [{ label: "PUTTS", value: shown(sofar.putts) }] : []),
                  ...(on.fairways ? [{ label: "FWY", value: shown(sofar.fwyPct, "%") }] : []),
                  ...(on.greens ? [{ label: "GIR", value: shown(sofar.girPct, "%") }] : []),
                  ...(on.penalties ? [{ label: "PEN", value: shown(sofar.pen) }] : []),
                ].map((item, index) => <View key={item.label} style={[styles.boardStatColumn, index > 0 && styles.boardStatDivider]}>
                  <Text style={styles.boardStatLabel}>{item.label}</Text><Text style={styles.boardStatValue}>{item.value}</Text>
                </View>)}
              </View>}
              {fieldPosition && <Text style={[styles.boardPositionValue, !anyStat && { marginTop: "auto" }]} accessibilityLabel={"Position " + fieldPosition}>{fieldPosition}</Text>}
            </View>}
            <View style={styles.boardScore}>
              <Text style={styles.boardScoreValue} accessibilityLabel={`To par ${toPar !== null && thru ? toParText(toPar) : "not available"}`}>{toPar !== null && thru ? toParText(toPar) : "-"}</Text>
              <Text style={styles.boardThru}>THRU {thru}</Text>
            </View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {holes.map((h) => {
              const filled = me?.strokes[h] != null;
              // Both phones agree on every row I keep (green), or disagree on one (red rim). A skipped hole keeps its red square.
              const state = filled ? chipStatus(rowList, h) : null;
              return (
                <Pressable hitSlop={1} key={h} accessibilityRole="button" accessibilityLabel={`Hole ${h + 1}${skipped.includes(h) ? ", missing information" : ""}${holeAlert(h) ? ", game pick missing" : ""}${state === "agreed" ? ", scores match" : state === "mismatch" ? ", scores don't match" : ""}`} accessibilityState={{ selected: h === hole }}
                  onPress={() => go(h)} style={[styles.chip, filled && styles.chipFilled, state === "agreed" && styles.chipAgreed, h === hole && styles.chipActive, state === "mismatch" && styles.chipMismatch, skipped.includes(h) && styles.chipMissing, holeAlert(h) && styles.chipAlert]}>
                  <Text style={[styles.chipText, filled && !skipped.includes(h) && state !== "mismatch" && styles.chipTextFilled]}>{h + 1}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View {...swipe.panHandlers} style={[styles.scoreSplit, people.length === 1 && styles.scoreSplitOne]}>
            {people.map((person) => (
              <ScoreCard key={person.key} solo={people.length === 1} parDefault label={person.key === meKey && !isSide(person.name) ? myLabel(myName) : label(person.name)} plotted={plotOnly && person.key === meKey} strokes={plotOnly && person.key === meKey ? person.strokes[hole] ?? null : draft?.strokes?.[person.key] ?? person.strokes[hole] ?? holePar} par={holePar} disabled={locked || statsEdit || !!lockedPeople?.includes(person.key)} referencePar={referencePar}
                setPar={() => editDraft({ strokes: { ...draft?.strokes, [person.key]: holePar } })}
                step={(delta) => editDraft({ strokes: { ...draft?.strokes, [person.key]: stepStrokes(draft?.strokes?.[person.key] ?? person.strokes[hole], holePar, delta) } })} />
            ))}
          </View>

          {plotShots}
          {anyStat && !plotOnly && (
            <View style={[styles.statsRows, styles.statsRowsNoSwitch]}>
              {(on.fairways || on.penalties) && <View style={styles.statRow}>
                <Text style={styles.statRowLabel}>Fairway</Text>
                <Compass key={`fairway-${hole}`} label="Fairway" expanded={expandedStat === "Fairway"} onExpandedChange={(expanded) => setExpandedStat(expanded ? "Fairway" : null)} onTouch={() => { touchedCompass.current = true; if (expandedStat === "Green") closeStatChoices(); }} value={holeStats.fairway} enabled={on.fairways} disabled={locked || holePar === 3} onChange={(fairway) => setStat({ fairway })} penalty={on.penalties ? { selected: pen.fairway, onToggle: () => setStat({ penalty: "fairway" }) } : undefined} />
              </View>}
              {(on.greens || on.penalties) && <View style={styles.statRow}>
                <Text style={styles.statRowLabel}>Green</Text>
                <Compass key={`green-${hole}`} label="Green" expanded={expandedStat === "Green"} onExpandedChange={(expanded) => setExpandedStat(expanded ? "Green" : null)} onTouch={() => { touchedCompass.current = true; if (expandedStat === "Fairway") closeStatChoices(); }} value={holeStats.green} enabled={on.greens} disabled={locked} onChange={(green) => setStat({ green })} penalty={on.penalties ? { selected: pen.green, onToggle: () => setStat({ penalty: "green" }) } : undefined} />
              </View>}
              {on.putts && <View style={styles.statRow}>
                <Text style={styles.statRowLabel}>Putts</Text>
                <View style={styles.putts}>
                  {PUTT_CHOICES.map((value) => (
                    <Pressable hitSlop={2} key={value} accessibilityRole="button" accessibilityLabel={`${puttLabel(value)} putts`} accessibilityState={{ selected: holeStats.putts === value }} disabled={locked}
                      onPress={() => { pick(); setStat({ putts: holeStats.putts === value ? null : value }); }} style={[styles.putt, holeStats.putts === value && styles.puttOn]}>
                      <Text style={[styles.puttText, holeStats.putts === value && styles.puttTextOn]}>{puttLabel(value)}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>}
            </View>
          )}

          <View style={{ backgroundColor: colors.sheetTop, borderRadius: radius.control }}><HoleGame wolf={wolves?.[hole]} photos={(gamePeople ?? people).map((p) => photoOf?.(p.key))} game={game} gameFits={gameFits} sideGames={sideGames} hole={hole} range={range} par={par} names={(gamePeople ?? people).map((p) => p.name)} input={draft?.pick ?? inputs[hole] ?? {}}
            onChange={(next) => editDraft({ pick: next })} locked={locked} /></View>
          {game?.id === "balata_press" && gameFits && (() => {
            const group = (gamePeople ?? people).map(p => (cardPeople ?? people).find(q => q.key === p.key));
            const teams = group.length === 2 ? [0, 1] : (game.teams ?? [0, 0, 1, 1]);
            const values = group.map(p => p?.strokes[hole] ?? null);
            if (![2, 4].includes(group.length) || teams.filter(t => t === 0).length !== group.length / 2 || teams.filter(t => t === 1).length !== group.length / 2) return <Text style={{ color: colors.cream }}>Choose two equal sides in setup.</Text>;
            if (values.some(v => v == null)) return <Text style={{ color: colors.cream }}>Enter and submit all scores to choose bank or press.</Text>;
            const a = values.filter((_, i) => teams[i] === 0) as number[], b = values.filter((_, i) => teams[i] === 1) as number[];
            const lowA = Math.min(...a), lowB = Math.min(...b);
            if (lowA === lowB) return <Text style={{ color: colors.cream }}>Hole tied ? no press.</Text>;
            const winner = lowA < lowB ? 0 : 1;
            const margin = winner === 0 ? Math.max(...b) - lowA : Math.max(...a) - lowB;
            const name = group.filter((_, i) => teams[i] === winner).map(p => p!.name).join(" & ");
            if (hole === order[order.length - 1]) return <Text style={{ color: colors.cream }}>{name} banks 1 point on the final hole.</Text>;
            const chosen = confirmedPressDecision(inputs[hole]?.balataPress, values, teams);
            return <View style={{ backgroundColor: colors.sheetTop, padding: 14, borderRadius: radius.control, gap: 8 }}><Text style={{ color: tripColors.ink, fontFamily: fonts.bold }}>{name} won ? bank 1 or press for {margin}</Text><Text style={{ color: tripColors.ink, fontFamily: fonts.regular }}>Win the next hole to claim {margin}; tie for 0, or lose and the other side gets 1.</Text><View style={{ flexDirection: "row", gap: 10 }}>{([false, true] as const).map(press => <Pressable key={String(press)} disabled={locked} accessibilityRole="button" accessibilityState={{ selected: chosen === press }} onPress={() => onPick(hole, { ...inputs[hole], balataPress: { press, scores: values as number[], teams: [...teams] } })} style={{ padding: 12, borderRadius: radius.chip, backgroundColor: chosen === press ? tripColors.gold : colors.line }}><Text style={{ color: tripColors.ink, fontFamily: fonts.bold }}>{press ? "Press" : "Bank 1"}</Text></Pressable>)}</View></View>;
          })()}
          {holeExtra && <View style={{ backgroundColor: colors.sheetTop, borderRadius: radius.control }}>{holeExtra(hole)}</View>}

        </ScrollView>
      );
  // Round Summary (owner 2026-12-29): the entire page, over the holes (view "card" = it is up).
  // Me first (with my stats rows when the round tracks them), then whoever I score for, with no stats.
  const summaryPeople = [...people.filter((p) => p.key === meKey), ...people.filter((p) => p.key !== meKey)];
  const summary = !statsEdit && (
    <RoundSummaryPage shotSource={gps?.kind === "scoring" && liveProfile ? { kind: "player", profileId: liveProfile.profileId, key: liveProfile.expectedKey } : null} visible={view === "card"} people={summaryPeople} meKey={meKey} par={par} range={range} tracked={on} myStats={myStats} rows={rows} notice={cardNotice}
      onKeepEditing={() => { pick(); setView("scoring"); }} onSubmit={locked ? undefined : submitRound} submitting={submitting} canSubmit={canSubmit && roundReady}
      // "Hole 4, 7": holes I am on or went past that aren't complete, in number order; never holes still to come.
      missing={toFinish.length ? `Hole ${toFinish.map((h) => h + 1).join(", ")}` : null} />
  );

  // The bottom buttons: Submit Hole (Round Summary on the last hole, which saves that hole first), plus a Round Summary
  // button on every other hole (owner 2026-12-30: get to it easily). That one only opens the summary; it never saves or submits.
  // Edit Stats keeps Next Hole + Save Stats.
  const nextHole = () => { tap(); const next = step(hole, 1); if (next !== undefined) setHole(next); };
  const button = (text: string, onPress: () => void, disabled = false) => (
    <Pressable key={text} accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.next, disabled && styles.finishDisabled, pressed && styles.pressed]}>
      <Text style={styles.nextText}>{text}</Text>
    </Pressable>
  );
  const holeLabel = holeButton(order, hole);
  const actions = <View style={styles.actions}>
    {statsEdit ? <>
      {inconsistent.length > 0 && <Text style={[styles.hint, { color: colors.cream }]}>{`Putts exceed total strokes on hole ${inconsistent.join(", ")}. Check the score and putts.`}</Text>}
      {button("Next Hole", nextHole, step(hole, 1) === undefined)}
      {button(submitting ? "Saving..." : "Save Stats", () => onSubmit(), submitting || inconsistent.length > 0)}
    </> : <>
      {!locked && (holeLabel === "Round Summary" ? (
        // The last hole's button stands off the page (owner 2026-12-29: more depth): the lifted box with its gold line and shadows.
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: submitting }} disabled={submitting} onPress={pressFinish}
          style={({ pressed }) => [styles.finish, submitting && styles.finishDisabled, pressed && styles.pressed]}>
          <LiftedBox corner={radius.control} style={styles.cardBox} contentStyle={styles.cardBoxContent}>
            <Text style={styles.finishText}>Round Summary</Text>
          </LiftedBox>
        </Pressable>
      ) : button(holeLabel, pressSubmitHole, submitting))}
      {(locked || holeLabel !== "Round Summary") && button("Round Summary", () => { pick(); setView("card"); })}
    </>}
  </View>;
  const screen = <View style={styles.page} onTouchStartCapture={() => { touchedCompass.current = false; }} onTouchEndCapture={() => { if (!touchedCompass.current) closeStatChoices(); }}>{content}{actions}</View>;
  const liveSheet = liveOpen && hasLive ? (
    <SlideUp onClose={() => setLiveOpen(false)} flushTop>
      {simulatedLiveProfile ?? (liveProfile ? <ScoringLiveProfile {...liveProfile} localRound={buildLiveRound({
        kind: liveProfile.expectedKey.split(":")[0] as LiveRoundKind, sourceId: liveProfile.expectedKey.slice(liveProfile.expectedKey.indexOf(":") + 1),
        player: { profileId: liveProfile.profileId, name: myName ?? me?.name ?? "You", username: null, photoUrl: photoOf?.(meKey) ?? null },
        course: "", tee: null, order: order.map(h => h + 1), par, yards: yardage ?? null,
        scores: order.map(h => ({ hole: h + 1, strokes: me?.strokes[h] ?? null, putts: myStats.putts[h] ?? null, fairway: myStats.fairways[h] ?? null, green: myStats.greens[h] ?? null })),
        tracked: on, startedAt: new Date().toISOString(), finishedAt: null, event: null,
      })} /> : null)}
    </SlideUp>
  ) : null;

  if (page) {
    return (
      <View style={styles.page}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: tripColors.darkBackground }]} />
        <View style={[styles.pageHead, { paddingTop: insets.top + 8 }]}>
          <View style={styles.pageSide}>
            <BackButton onPress={() => { pick(); page.onBack(); }} />
          </View>
          <LiftedBox outline="none" corner={10} style={styles.pagePill} contentStyle={styles.cardBoxContent}><Text style={styles.cardPillText}>{statsEdit ? "EDIT STATS" : "SCORING"}</Text></LiftedBox>
          <View style={[styles.pageSide, styles.pageRight]}>{cardPill}</View>
        </View>
        <View style={[styles.page, { paddingBottom: insets.bottom }]}>{screen}</View>
        {liveSheet}
        {summary}
      </View>
    );
  }
  return (
    <TuckSheet open={open} onOpenChange={onOpenChange} label="Scorecard" topLeft={gpsPill} darkBackground={tripColors.darkBackground} peek={parDefault && !referencePar ? PLAY_PEEK : 0} tuckedScore={!parDefault || referencePar ? { score: thru > 0 && toPar !== null ? toParText(toPar) : "E", thru: `Thru ${thru}` } : null}
      topRight={cardPill}>
      {screen}
      {liveSheet}
      {summary}
    </TuckSheet>
  );
}

export function Stat({ label: text, value }: { label: string; value: string }) {
  const styles = useScoringStyles();
  return <View style={styles.stat}><Text style={styles.statLabel}>{text}</Text><Text style={styles.statValue}>{value}</Text></View>;
}

/** The number shown is what Submit Hole saves: an untouched hole shows par, full strength (owner 2026-12-29: not greyed out). */
export function ScoreCard({ label: text, strokes, par, step, setPar, disabled, solo = false, parDefault = false, plotted = false }: { /** Read only: the score its plotted shots made, "-" until then. */ plotted?: boolean; label: string; strokes: number | null; par: number; step: (delta: number) => void; setPar: () => void; disabled: boolean; referencePar: boolean; solo?: boolean; parDefault?: boolean }) {
  const styles = useScoringStyles();
  if (plotted) return (
    <View style={[styles.scoreCard, solo && styles.scoreCardSolo]} accessible accessibilityLabel={`${text}: ${strokes ?? "not plotted yet"}`}>
      <Text style={styles.scoreLabel} numberOfLines={1}>{text}</Text>
      {/* As wide as a − number + row, so the score lines up with the row I attest. */}
      <View style={[styles.stepper, styles.plotted]}><View style={styles.strokesBox}>{strokes != null
        ? <ScoreMark value={strokes} par={par} size={30} fontSize={24} lift={-0.7} color={styles.strokes.color as string} /> : <Text style={styles.strokes}>-</Text>}</View></View>
    </View>
  );
  return (
    <View style={[styles.scoreCard, solo && styles.scoreCardSolo]}>
      <Text style={styles.scoreLabel} numberOfLines={1} adjustsFontSizeToFit={isSide(text)} minimumFontScale={0.6}>{text}</Text>
      <View style={styles.stepper}>
        <Pressable accessibilityRole="button" accessibilityLabel={`One less stroke for ${text}`} hitSlop={2} disabled={disabled} onPress={() => { tap(); step(-1); }} style={[styles.stepButton, disabled && styles.off]}>
          <Text style={styles.stepText}>{"\u2212"}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Set par ${par} for ${text}`} disabled={disabled} onPress={() => { tap(); setPar(); }}><View style={styles.strokesBox} accessibilityLiveRegion="polite" accessibilityLabel={`${strokes ?? (parDefault ? par : "no score")}`}>{strokes != null
          ? <ScoreMark value={strokes} par={par} size={30} fontSize={24} lift={-0.7} color={styles.strokes.color as string} />
          : <Text style={[styles.strokes, parDefault && { opacity: 0.35 }]}>{parDefault ? par : "-"}</Text>}</View></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`One more stroke for ${text}`} hitSlop={2} disabled={disabled} onPress={() => { tap(); step(1); }} style={[styles.stepButton, disabled && styles.off]}>
          <Text style={styles.stepText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Choose a hit or expand the miss button to choose its direction. */
export function Compass({ label: text, value, onChange, disabled, enabled = true, penalty, expanded, onExpandedChange, onTouch }: { label: string; value: ShotResult | null; onChange: (value: ShotResult | null) => void; disabled: boolean; enabled?: boolean; penalty?: { selected: boolean; onToggle: () => void }; expanded: boolean; onExpandedChange: (expanded: boolean) => void; onTouch: () => void }) {
  const styles = useScoringStyles();
  const setExpanded = onExpandedChange;
  const animate = () => LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  const arrows: { direction: Exclude<ShotResult, "center">; symbol: string; name: string }[] = [
    { direction: "left", symbol: "\u2190", name: "left" }, { direction: "right", symbol: "\u2192", name: "right" },
    { direction: "up", symbol: "\u2191", name: "long" }, { direction: "down", symbol: "\u2193", name: "short" },
  ];
  const miss = value !== null && value !== "center";
  return <View onTouchStart={onTouch} style={styles.shotScroll}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shotChoices}>
    {!expanded && enabled && <Pressable hitSlop={2} accessibilityRole="button" accessibilityLabel={text + " hit"} accessibilityState={{ selected: value === "center", disabled }} disabled={disabled}
      onPress={() => { pick(); animate(); setExpanded(false); onChange(value === "center" ? null : "center"); }} style={[styles.putt, value === "center" && styles.puttOn, disabled && styles.off]}>
      <Text style={[styles.puttText, value === "center" && styles.puttTextOn]}>{"\u2713"}</Text>
    </Pressable>}
    {!expanded && <Pressable hitSlop={2} accessibilityRole="button" accessibilityLabel={text + (miss ? " missed " + arrows.find(item => item.direction === value)?.name : " missed") + ", choose direction"} accessibilityState={{ selected: miss, expanded, disabled }} disabled={disabled}
      onPress={() => { pick(); animate(); setExpanded(!expanded); }} style={[styles.putt, (miss || penalty?.selected) && styles.shotMiss, disabled && styles.off]}>
      <Text style={[styles.puttText, (miss || penalty?.selected) && styles.shotMissText]}>{miss ? arrows.find(item => item.direction === value)?.symbol : "X"}</Text>
    </Pressable>}
    {enabled && expanded && arrows.map(item => <Pressable hitSlop={2} key={item.direction} accessibilityRole="button" accessibilityLabel={text + " missed " + item.name} accessibilityState={{ selected: value === item.direction, disabled }} disabled={disabled}
      onPress={() => { pick(); animate(); onChange(item.direction); setExpanded(false); }} style={[styles.putt, value === item.direction && styles.shotMiss, disabled && styles.off]}>
      <Text style={[styles.puttText, value === item.direction && styles.shotMissText]}>{item.symbol}</Text>
    </Pressable>)}
    {expanded && penalty && <Pressable hitSlop={2} accessibilityRole="button" accessibilityLabel={text + " penalty"} accessibilityState={{ selected: penalty.selected, disabled }} disabled={disabled}
      onPress={() => { pick(); animate(); penalty.onToggle(); setExpanded(false); }} style={[styles.putt, penalty.selected && styles.shotMiss, disabled && styles.off]}>
      <Text style={[styles.penText, penalty.selected && styles.shotMissText]}>PEN</Text>
    </Pressable>}
  </ScrollView></View>;
}

export function CardRow({ head, cells, total, faint = false }: { head: string; cells: string[]; total: string; faint?: boolean }) {
  const styles = useScoringStyles();
  return (
    <View style={styles.cardRow}>
      <Text style={[styles.cardHead, faint && styles.faint]} numberOfLines={1}>{head}</Text>
      {cells.map((c, i) => <Text key={i} style={[styles.cell, faint && styles.faint]}>{c}</Text>)}
      <Text style={[styles.cell, styles.cellTotal, faint && styles.faint]}>{total}</Text>
    </View>
  );
}

const DIAL = 140;
/** The scoring sheet's styles (Import Round now uses ScoringSheet itself, owner 2026-12-06). */
const makeScoringStyles = (theme: typeof colors) => {
  const colors = { ...theme, sheetTop: theme.boardTop, sheetBottom: theme.darkBackground, sheetInk: theme.cream, sheetMuted: theme.tripMuted, sheetLine: theme.tripBorder, sheetLineSoft: theme.tripLineFaint, sheetGlass: theme.raised };
  return StyleSheet.create({
  body: { paddingHorizontal: 16, paddingBottom: 24, gap: 14 },
  page: { flex: 1 },
  actions: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, gap: 8, alignItems: "center" },
  topRight: { flexDirection: "row", alignItems: "center" },
  pageHead: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 10 },
  pageSide: { flex: 1 },
  pageRight: { alignItems: "flex-end" },
  pageBack: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.sheetLineSoft, backgroundColor: colors.sheetGlass },
  pagePill: { width: 119, height: 40 },
  cardPill: { width: 96, height: 42 },
  plotShots: { alignSelf: "stretch", height: 50, marginTop: 6 },
  cardBox: { width: "100%", height: "100%" },
  cardBoxContent: { alignItems: "center", justifyContent: "center" },
  cardPillText: { fontFamily: fonts.bold, fontSize: 14, letterSpacing: 0.8, color: colors.avatarGold },
  scoreboard: { flexDirection: "row", minHeight: 94, overflow: "hidden", borderRadius: radius.control, borderWidth: 1, borderColor: colors.boardBorder, backgroundColor: colors.boardBottom, elevation: 4 },
  boardScore: { width: 82, paddingVertical: 6, alignItems: "center", justifyContent: "center", backgroundColor: colors.boardTop, borderLeftWidth: 1, borderColor: withAlpha(colors.avatarGold, 0.3) },
  boardLabel: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: colors.avatarGold },
  boardScoreValue: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 34, color: colors.sheetNumber },
  boardThru: { fontFamily: fonts.bold, fontSize: 11, color: colors.sheetDetail },
  boardHole: { flex: 1, alignItems: "flex-start", justifyContent: "center", paddingVertical: 6, paddingLeft: 16 },
  boardHoleNumber: { fontFamily: fonts.bold, fontSize: 34, lineHeight: 40, color: colors.sheetNumber },
  boardDetail: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.4, color: colors.sheetDetail },
  boardExtras: { alignItems: "flex-end", justifyContent: "space-between", paddingVertical: 8, paddingRight: 8 },
  boardStats: { flexDirection: "row", alignItems: "center" },
  boardStatColumn: { minWidth: 31, paddingHorizontal: 4, alignItems: "center" },
  boardStatDivider: { borderLeftWidth: StyleSheet.hairlineWidth, borderColor: colors.tripLineFaint },
  boardStatLabel: { fontFamily: fonts.bold, fontSize: 11, color: colors.avatarGold },
  boardStatValue: { fontFamily: fonts.bold, fontSize: 13, color: colors.cream },
  boardStat: { fontFamily: fonts.semibold, fontSize: 11, color: colors.tripMuted },
  boardPositionValue: { fontFamily: fonts.bold, fontSize: 23, color: colors.sheetNumber },
  holeHeader: { flexDirection: "row", alignItems: "center", marginTop: 6 },
  stat: { flex: 1, alignItems: "center" },
  statLabel: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.7, color: colors.sheetMuted },
  statValue: { marginTop: 6, fontFamily: fonts.bold, fontSize: 20, color: colors.sheetInk },
  holeTitle: { alignItems: "center", gap: 2 },
  holeNumber: { fontFamily: fonts.bold, fontSize: 28, color: colors.sheetInk },
  holePar: { fontFamily: fonts.semibold, fontSize: 15, color: colors.sheetMuted },
  parEdit: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.sheetLineSoft },
  chips: { gap: 8, paddingVertical: 2 },
  chip: { width: 42, height: 42, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.sheetLineSoft, backgroundColor: colors.sheetTop },
  chipFilled: { backgroundColor: colors.gold, borderColor: colors.gold },
  chipActive: { borderWidth: 2, borderColor: colors.gold },
  // Attest status (owner 2026-12-30): green = both phones agree on this hole, red rim = they differ. Same size as every chip.
  chipAgreed: { backgroundColor: colors.gainOnDark, borderColor: colors.gainOnDark },
  chipMismatch: { borderWidth: 2, borderColor: colors.missingScore, backgroundColor: withAlpha(colors.missingScore, 0.28) },
  chipAlert: { borderWidth: 2, borderColor: colors.missingScore },
  // A hole I went past with a score or stat missing: a see-through red square round the number (owner 2026-12-29).
  chipMissing: { borderWidth: 2, borderColor: colors.missingScore, backgroundColor: withAlpha(colors.missingScore, 0.28) },
  chipText: { fontFamily: fonts.bold, fontSize: 15, color: colors.sheetInk },
  chipTextFilled: { color: colors.ink },
  scoreSplit: { flexDirection: "column", rowGap: 18, alignSelf: "center", width: "100%", paddingVertical: 4 },
  scoreSplitOne: { width: "100%" },
  scoreCard: { width: "100%", flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  scoreCardSolo: { width: "100%" },
  scoreLabel: { flex: 1, minWidth: 0, fontFamily: fonts.bold, fontSize: 23, letterSpacing: 0.3, color: colors.sheetInk },
  stepper: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  stepButton: { width: 40, height: 40, borderRadius: 10, backgroundColor: colors.control, alignItems: "center", justifyContent: "center" },
  stepText: { fontFamily: fonts.bold, fontSize: 25, lineHeight: 28, textAlign: "center", includeFontPadding: false, transform: [{ translateY: 4 }], textShadowColor: colors.sheetInk, textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 0.3, color: colors.sheetInk },
  strokes: { minWidth: 44, textAlign: "center", fontFamily: fonts.bold, fontSize: 24, color: colors.sheetInk, fontVariant: ["lining-nums", "tabular-nums"] },
  /** Same size as the plain number always was (owner 2026-12-13: the scorecard sizing stays); the shape just draws around it. */
  strokesBox: { minWidth: 44, height: 40, alignItems: "center", justifyContent: "center", overflow: "visible" },
  plotted: { width: 140 },
  strokesDefault: { opacity: 0.4 },
  statsRows: { gap: 22 },
  statsRowsNoSwitch: { marginTop: 14 },
  statRow: { width: "100%", flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  statRowLabel: { flex: 1, minWidth: 0, fontFamily: fonts.bold, fontSize: 21, color: colors.sheetInk },
  smallCaps: { fontFamily: fonts.bold, fontSize: 13, letterSpacing: 1, color: colors.sheetMuted },
  putts: { flexDirection: "row", justifyContent: "flex-end", gap: 8 },
  shotScroll: { flexShrink: 1, flexGrow: 0 },
  shotChoices: { flexDirection: "row", justifyContent: "flex-end", gap: 8 },
  shotMiss: { backgroundColor: colors.shotMiss, borderColor: colors.shotMiss },
  shotMissText: { color: colors.white },
  putt: { width: 40, height: 40, alignItems: "center", justifyContent: "center", borderRadius: 10, backgroundColor: colors.control },
  puttOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  puttText: { fontFamily: fonts.bold, fontSize: 15, color: colors.sheetInk },
  puttTextOn: { color: colors.ink },
  compassRow: { flexDirection: "row", justifyContent: "center", alignItems: "flex-start", gap: 2 },
  compass: { width: DIAL, alignItems: "center", gap: 6 },
  compassGap: { width: DIAL },
  dial: { width: DIAL, height: DIAL },
  dialButton: { position: "absolute", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.sheetLine, backgroundColor: colors.sheetGlass },
  dialCenter: { position: "absolute", width: 48, height: 48, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.sheetLine, backgroundColor: colors.sheetGlass, zIndex: 1 },
  up: { top: 0, left: DIAL / 2 - 22, width: 44, height: 47, borderTopLeftRadius: 10, borderTopRightRadius: 10 },
  down: { bottom: 0, left: DIAL / 2 - 22, width: 44, height: 47, borderBottomLeftRadius: 10, borderBottomRightRadius: 10 },
  left: { left: 0, top: DIAL / 2 - 22, width: 47, height: 44, borderTopLeftRadius: 10, borderBottomLeftRadius: 10 },
  right: { right: 0, top: DIAL / 2 - 22, width: 47, height: 44, borderTopRightRadius: 10, borderBottomRightRadius: 10 },
  center: { left: DIAL / 2 - 24, top: DIAL / 2 - 24 },
  dialOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  dialText: { fontFamily: fonts.bold, fontSize: 18, color: colors.sheetInk },
  dialTextOn: { color: colors.ink },
  penColumn: { width: 40, alignItems: "center", gap: 6 },
  penButtons: { flexDirection: "row", gap: 8 },
  penButton: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.sheetLine, backgroundColor: withAlpha(colors.white, 0.22) },
  penText: { fontFamily: fonts.bold, fontSize: 11, color: colors.sheetInk },
  hint: { textAlign: "center", fontFamily: fonts.regular, fontSize: 13, color: colors.sheetMuted },
  // Owner 2026-12-29: the bottom buttons run the full width of the sheet (inside the 16pt gutter).
  next: { alignSelf: "stretch", height: 46, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: colors.control },
  nextText: { fontFamily: fonts.bold, fontSize: 14, color: colors.cream },
  finish: { alignSelf: "stretch", height: 50 },
  finishText: { fontFamily: fonts.bold, fontSize: 15, letterSpacing: 0.4, color: colors.avatarGold },
  off: { opacity: 0.4 },
  // Disabled = the same button at half strength (DESIGN.md: disabled 0.5), not a grey.
  finishDisabled: { opacity: 0.5 },
  pressed: { opacity: 0.85 },
  card: { borderRadius: radius.control, borderWidth: 1, borderColor: colors.sheetLineSoft, backgroundColor: colors.sheetGlass },
  cardRow: { flexDirection: "row", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.sheetLineSoft },
  cardHead: { width: 64, paddingVertical: 8, paddingLeft: 8, fontFamily: fonts.semibold, fontSize: 13, color: colors.sheetInk },
  cell: { width: 30, paddingVertical: 8, textAlign: "center", fontFamily: fonts.regular, fontSize: 13, color: colors.sheetInk },
  cellTotal: { width: 40, fontFamily: fonts.bold },
  faint: { opacity: 0.6 },
  });
};
export const scoringStyles = makeScoringStyles(colors);
const mastersScoringStyles = makeScoringStyles(maroonMastersColors as unknown as typeof colors);
function useScoringStyles() { return useTripColors() === colors ? scoringStyles : mastersScoringStyles; }
