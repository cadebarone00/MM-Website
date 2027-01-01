import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { useState } from "react";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppModal as Modal } from "~/components/AppModal.tsx";

import { teeTimeLabel } from "@/lib/platform/codeTournaments";
import { courseShortName } from "@/lib/platform/courseShortName";
import { roundDay } from "@/lib/platform/golfTab";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { tripTeeSheet, roundCompParts, type RoundCompParts } from "@/lib/platform/tripTeeSheet";
import { roundBoxInfo, type RoundBoxInfo } from "@/lib/platform/roundBoxInfo";
import { defaultRoundComp, roundPointsAvailable, type RoundCompSettings } from "@/lib/platform/roundCompetition";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, withAlpha, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { TripAreaScreen } from "./TripAreaScreen.tsx";
import { GoldBox } from "./GoldBox.tsx";
import { TripRoundScreen, type RoundTab } from "./TripRoundScreen.tsx";
import { SearchBar } from "~/components/Search.tsx";
import { rundownFor } from "./CompetitionRundown.tsx";
import { useTripSetup } from "~/lib/useTripSetup.ts";
import { daysWithRoom } from "@/lib/platform/tripRoundSlots";
import { tripSchedule, type ScheduleSlot } from "@/lib/platform/tripScheduleView";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import type { TripRoundScoring } from "@/lib/platform/tripScoring";

/**
 * ☰ → Golf Schedule (owner 2026-12-31): the rounds list. Organizers and co-organizers change it right here, the same as
 * Trip Settings → Golf Schedule: the Add Round pill (straight to the course search) and tap a round to edit it. Everyone
 * else taps a round for a read-only copy of the same page (Course · Tee Times · Comp).
 */
export function TripGolfSchedule({ values, basis, names, competitive, available, onClose, trip, scoring, onChanged, onCompSettings, onTripControl }: {
  /** Organizer (owner 2026-12-31): a round here is only its course set-up; its tee times, comp, matches and scorecards
   *  are run in Trip Settings → Trip Control. This opens that round there. Missing = the round keeps all its tabs here. */
  onTripControl?: (roundKey: string) => void;
  values: Record<string, unknown>; basis: SetupBasis; names: string[]; competitive: boolean; available: boolean; onClose: () => void;
  trip: SavedGolfTrip; scoring: TripRoundScoring | null;
  /** Organizer / co-organizer: rounds can be added and changed here; called after a save to load the trip again. Missing = read-only. */
  onChanged?: () => void;
  /** Organizer: a round's Comp tab → Competition Settings (Trip Settings → Competition). Missing = no button. */
  onCompSettings?: () => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  let rounds: ReturnType<typeof tripTeeSheet> = [];
  let slots: ScheduleSlot[] = [];
  let failed = !available;
  if (available) { try { rounds = tripTeeSheet(values, basis, names, competitive); slots = tripSchedule(values, basis).slots; } catch { failed = true; } }
  const slot = slots.find((s) => s.key === openKey) ?? null;
  const players = Number(values.playerTotal) || names.length;
  const groupNames = slot ? rounds.find((r) => r.key === slot.key)?.groups.map((g) => g.players) : undefined;
  const tripInfo = { name: trip.trip.name, destination: trip.trip.destination ?? null, startDate: trip.trip.start_date, endDate: trip.trip.end_date };
  return <>
    {/* Owner 2026-12-31: the title sits in the top bar, right of Back, for everyone. */}
    <TripAreaScreen title="Golf Schedule" onClose={onClose}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Organizers add a round with the same Search courses bar as Trip Settings → Golf Schedule (owner 2026-12-31): tap it → the course search. */}
        {onChanged && available && !failed && daysWithRoom(values, basis).length > 0 &&
          <Pressable accessibilityRole="button" accessibilityLabel="Search courses to add a round" onPress={() => setAdding(true)}>
            <View pointerEvents="none"><SearchBar value="" onChange={() => {}} placeholder="Search courses" /></View>
          </Pressable>}
        {failed ? <Text style={styles.muted}>Golf schedule is unavailable right now. Close and try again.</Text> : !rounds.length ? <Text style={styles.muted}>No golf rounds scheduled yet.</Text>
          : <ScheduleRoundList rounds={rounds} info={(round) => roundBoxInfo(values, round.key)} onPress={setOpenKey} label={(round) => `${onChanged ? "Edit" : "Open"} round ${round.number}, ${round.course}`} />}
      </ScrollView>
    </TripAreaScreen>
    {slot && !onChanged && <TripRoundScreen readOnly tripId={trip.trip.id} slot={slot} values={values} basis={basis} tripInfo={tripInfo} groupNames={groupNames} writeMany={async () => false}
      competitive={competitive} players={players} scoring={scoring} onClose={() => setOpenKey(null)} onSaved={() => setOpenKey(null)} />}
    {(slot || adding) && onChanged && <EditRound tabs={onTripControl ? COURSE_ONLY : undefined} controlLink={onTripControl && slot ? () => onTripControl(slot.key) : undefined} key={slot?.key ?? "new-round"} slot={slot} groupNames={groupNames} onCompSettings={onCompSettings} values={values} basis={basis} trip={trip} scoring={scoring} competitive={competitive} players={players}
      onClose={() => { setAdding(false); setOpenKey(null); }} onSaved={() => { setAdding(false); setOpenKey(null); onChanged(); }} />}
  </>;
}
/** Organizers (owner 2026-12-31): add a round (no slot: straight to the course search) or change a saved one, the same page as Trip Settings → Golf Schedule. */
const COURSE_ONLY: RoundTab[] = [{ id: "course", label: "Course" }];
export function EditRound({ slot, groupNames, values, basis, trip, scoring, competitive, players, onClose, onSaved, onCompSettings, tabs, controlLink, title }: {
  /** Passed on to the round page (TripRoundScreen): which tabs, the link to Trip Control, the heading. */ tabs?: RoundTab[]; controlLink?: () => void; title?: string;
  slot: ScheduleSlot | null; groupNames?: string[][]; onCompSettings?: () => void; values: Record<string, unknown>; basis: SetupBasis; trip: SavedGolfTrip; scoring: TripRoundScoring | null; competitive: boolean; players: number; onClose: () => void; onSaved: () => void;
}) {
  const setup = useTripSetup(trip.trip.id, values);
  return <TripRoundScreen tabs={tabs} controlLink={controlLink} title={title} tripId={trip.trip.id} slot={slot} groupNames={groupNames} rundownFor={(round: number) => rundownFor(trip, setup.values, basis, round)} values={setup.values} basis={basis} writeMany={(patch) => setup.saveWith(() => patch)} saveWith={setup.saveWith} saveProblem={setup.lastProblem}
    tripInfo={{ name: trip.trip.name, destination: trip.trip.destination ?? null, startDate: trip.trip.start_date, endDate: trip.trip.end_date }}
    competitive={competitive} players={players} scoring={scoring} onClose={onClose} onSaved={onSaved} onCompSettings={onCompSettings} />;
}

/** One round on the Golf Schedule, as tripTeeSheet gives it. */
export type ScheduleRound = ReturnType<typeof tripTeeSheet>[number];

/**
 * The Golf Schedule's rounds (owner 2026-12-31): one rounded box with a plain row per round, the same look as Trip
 * Settings → Scorecards. Round n with the course under it; on the right the date, then the tees and rating / slope
 * under it when `info` is given (owner 2026-12-31). No dots between them.
 */
export function ScheduleRoundList<R extends { key: string; number: number; course: string; date: string }>({ rounds, onPress, label, disabled = false, info }: {
  rounds: R[]; onPress: (key: string) => void; label: (round: R) => string; disabled?: boolean; info?: (round: R) => RoundBoxInfo;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={styles.listBox}>
    {rounds.map((round) => <Pressable key={round.key} accessibilityRole="button" accessibilityLabel={label(round)} accessibilityState={{ disabled }} disabled={disabled}
      onPress={() => onPress(round.key)} style={({ pressed }) => [styles.listRow, pressed && styles.pressed]}>
      <View style={styles.headLeft}>
        <Text style={styles.listTitle}>Round {round.number}</Text>
        <Text style={styles.listSub} numberOfLines={1}>{courseDisplayName(round.course)}</Text>
        {/* Owner 2027-01-01: the comp word is back (Team / Indi / Team & Indi / Not in comp), under the course. */}
        {!!info?.(round).comp && <Text style={styles.compLabel} numberOfLines={1}>{info(round).comp}</Text>}
      </View>
      <View style={styles.listRight}>
        <Text style={styles.listSub}>{roundDay(round.date)}</Text>
        {!!info?.(round).tee && <Text style={styles.listSub} numberOfLines={1}>{info(round).tee}</Text>}
        {!!info?.(round).ratingSlope && <Text style={styles.listSub}>{info(round).ratingSlope}</Text>}
      </View>
    </Pressable>)}
  </View>;
}

/**
 * One round's box (owner layout 2026-11-30): no outline; course + date left, ROUND n + format line right (competition trips;
 * the line follows Trip Settings → Competition, owner 2026-12-01);
 * a Tee sheet pill (opens the 85% slide-up). Trip Settings → Competition uses the same box with its own rows. Also in Building blocks → "Golf Schedule round box".
 */
export function ScheduleRoundBox({ round, competitive, onTeeSheet, pillLabel = "Tee sheet", children, size = "page", comp, stackedComp = false, right, onPressHead, headHint }: {
  round: Pick<ScheduleRound, "course" | "date" | "number" | "formatLine">; competitive: boolean;
  /** The pill under the header; leave out for no pill (Trip Settings → Competition puts its own rows there). */
  onTeeSheet?: () => void; pillLabel?: string; children?: React.ReactNode;
  /** "settings" = inside Trip Settings: the Settings rows' font sizes (owner 2026-12-01); ☰ Golf Schedule keeps "page". */
  size?: "page" | "settings";
  /** Settings size: the round's competitions for the right side (COMP / Team · … / Indi · …); null = no competition. */
  comp?: RoundCompParts | null;
  /** Settings size: Team above its format and Indi above its type, not side by side (Match Selection settings, owner 2026-12-15). */
  stackedComp?: boolean;
  /** Settings size: something next to COMP (Team / Individual Competition's in/out switch). */
  right?: React.ReactNode;
  /** Settings size: tapping the top of the box (Team Competition: open the round's format sliders). */
  onPressHead?: () => void; headHint?: string;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const small = size === "settings";
  if (small) {
    // Compact rectangle (owner 2026-12-01): ROUND n / course / date left; COMP / Team · … / Indi · … right.
    // Owner 2026-12-01: "ROUND n  date" on top, course under it; a gold line a bit left of center; right of it the
    // switch at the top, then Team / Indi (left, against the line) with their format (right, against the box edge),
    // centered between the switch and the bottom. No COMP word.
    const line = (label: string, value: string) => stackedComp
      ? <View key={label} style={styles.compStacked}><Text style={styles.compLabel}>{label}</Text><Text style={[styles.formatSmall, styles.formatStacked]}>{value}</Text></View>
      : <View key={label} style={styles.compRow}>
        <Text style={styles.compLabel}>{label}</Text><Text style={styles.formatSmall} numberOfLines={1}>{value}</Text>
      </View>;
    const head = <View style={[styles.head, styles.headSmall]}>
      <View style={styles.headLeft}>
        <View style={styles.roundLine}>
          <Text style={styles.roundSmall}>Round {round.number}</Text>
          <Text style={styles.dateSmall}>{roundDay(round.date)}</Text>
        </View>
        <FitCourseName name={round.course} />
      </View>
      {(comp || right) && <View style={styles.compDivider} />}
      {(comp || right) && <View style={styles.compSide}>
        {right && <View style={styles.compTop}>{right}</View>}
        <View style={styles.compRows}>
          {comp && (comp.out ? <Text style={styles.compLabel}>Not in comp</Text> : <>
            {comp.team && line("Team", comp.team)}
            {comp.indi && line("Indi", comp.indi)}
          </>)}
        </View>
      </View>}
    </View>;
    return <GoldBox outline="none" corner={8} style={styles.cardSmall}>
      {onPressHead ? <Pressable accessibilityRole="button" accessibilityHint={headHint} onPress={onPressHead} style={({ pressed }) => pressed && styles.pressed}>{head}</Pressable> : head}
      {onTeeSheet && <Pressable accessibilityRole="button" accessibilityLabel={`${pillLabel} for round ${round.number}`} onPress={onTeeSheet} style={({ pressed }) => [styles.pill, styles.pillSmall, pressed && styles.pressed]}>
        <Text style={styles.pillText}>{pillLabel}</Text>
      </Pressable>}
      {children}
    </GoldBox>;
  }
  return <GoldBox outline="none" style={styles.card}>
    <View style={styles.head}>
      <View style={styles.headLeft}>
        <Text style={styles.course}>{courseDisplayName(round.course)}</Text>
        <Text style={styles.date}>{roundDay(round.date)}</Text>
      </View>
      <View style={styles.headRight}>
        <Text style={styles.eyebrow}>ROUND {round.number}</Text>
        {competitive && round.formatLine && <Text style={styles.format}>{round.formatLine}</Text>}
      </View>
    </View>
    {onTeeSheet && <Pressable accessibilityRole="button" accessibilityLabel={`${pillLabel} for round ${round.number}`} onPress={onTeeSheet} style={({ pressed }) => [styles.pill, pressed && styles.pressed]}>
      <Text style={styles.pillText}>{pillLabel}</Text>
    </Pressable>}
    {children}
  </GoldBox>;
}

/**
 * THE round box (owner 2026-12-16, project_specs.md "One round box everywhere"): Golf Schedule, Team Competition and
 * Individual Competition all show a round with this. Left: Round n, date, comp word (Team / Indi / Team & Indi).
 * Right, right-aligned: course, tees, rating / slope. Three fixed rows; a blank line keeps its space so every box is the same size.
 */
export function RoundBox({ number, date, course, info, children }: { number: number; date: string; course: string; info: RoundBoxInfo; children?: React.ReactNode }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const row = (left: string | null, right: string | null, leftStyle: object, rightStyle: object) => <View style={styles.boxRow}>
    <Text style={[styles.boxLeft, leftStyle]} numberOfLines={1}>{left ?? " "}</Text>
    <Text style={[styles.boxRight, rightStyle]} numberOfLines={1}>{right ?? " "}</Text>
  </View>;
  return <GoldBox outline="none" corner={8} style={styles.cardSmall}>
    <View accessible accessibilityLabel={[`Round ${number}`, roundDay(date), courseDisplayName(course), info.tee ? `${info.tee} tees` : null, info.ratingSlope ? `rating and slope ${info.ratingSlope}` : null, info.comp].filter(Boolean).join(", ")}>
      {row(`Round ${number}`, courseDisplayName(course), styles.roundSmall, styles.courseSmall)}
      {row(roundDay(date), info.tee, styles.dateSmall, styles.dateSmall)}
      {row(info.comp, info.ratingSlope, styles.compLabel, styles.dateSmall)}
    </View>
    {children}
  </GoldBox>;
}

/**
 * The course in a compact round box (owner 2026-12-01): the full name on up to 2 lines; when it needs more than 2, the
 * automatic short name instead ("Pinehurst Resort & Country Club – No. 2" → "Pinehurst No. 2"). An invisible copy of the
 * full name measures how many lines it takes, so the box never jumps.
 */
function FitCourseName({ name: fullName }: { name: string }) {
  const name = courseDisplayName(fullName);
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [tooLong, setTooLong] = useState(false);
  return <View style={styles.courseWrap}>
    <Text style={styles.courseSmall} numberOfLines={2}>{tooLong ? courseShortName(name) || name : name}</Text>
    <Text style={[styles.courseSmall, styles.measure]} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      onTextLayout={(e) => setTooLong(e.nativeEvent.lines.length > 2)}>{name}</Text>
  </View>;
}

/** The 85% slide-up: one round's tee times and who's in each. */
export function TeeSheet({ round, values, playerCount = 0, onClose }: { round: ScheduleRound; values?: Record<string, unknown>; playerCount?: number; onClose: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [tab, setTab] = useState<"Tee sheet" | "Team comp" | "Indi comp">("Tee sheet");
  const parts = values ? roundCompParts(values, round.key) : null;
  const types = values?.localCompetitionType as { team?: string | null; individual?: string | null } | undefined;
  const format = ((values?.compFormats as Record<string, RoundCompSettings> | undefined)?.[round.key]) ?? defaultRoundComp(Number(values?.playerTotal) || playerCount);
  const teamRows = parts?.out ? [["Status", "Not in the competition"]] : parts?.team ? [
    ["Competition", types?.team ?? "Not set"], ["Format", format.format], ["Match type", format.matchType],
    ["Scoring", format.scoring], ["Points per match", String(format.pointsPerMatch)], ["Nassau", format.nassau ? "On" : "Off"],
    ["Total points available", String(roundPointsAvailable(format, (values?.teeTimes as Record<string, string[]> | undefined)?.[round.key], (values?.groupSizes as Record<string, number[]> | undefined)?.[round.key]))],
  ] : [];
  const indiRows = parts?.out ? [["Status", "Not in the competition"]] : parts?.indi ? [["Competition", parts.indi]] : [];
  const rows = tab === "Team comp" ? teamRows : indiRows;
  return <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
    <SafeAreaView style={styles.sheet} edges={["bottom"]}>
      <View style={styles.sheetTop}>
        <View style={styles.headLeft}>
          <Text style={styles.sheetTitle}>Round {round.number}</Text>
          <Text style={styles.sheetCourse}>{courseDisplayName(round.course)}</Text>
          <Text style={styles.sheetFormat}>{round.formatLine || "No competition"}</Text>
        </View>
      </View>
      <View style={styles.sheetTabs} accessibilityRole="tablist" accessibilityLabel="Round details">
        {(["Tee sheet", "Team comp", "Indi comp"] as const).map((name) => <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: tab === name }} onPress={() => setTab(name)} style={styles.sheetTab}>
          <Text style={[styles.sheetTabText, tab === name && styles.sheetTabTextOn]}>{name}</Text>
          <View style={[styles.sheetTabLine, tab === name && styles.sheetTabLineOn]} />
        </Pressable>)}
      </View>
      <ScrollView contentContainerStyle={styles.sheetBody}>
        {tab === "Tee sheet" ? !round.groups.length ? <Text style={styles.muted}>Tee times and groups have not been set.</Text> : round.groups.map((group, index) => <View key={index} style={styles.group}>
          <Text style={styles.time}>{group.time ? teeTimeLabel(group.time) : "Tee time TBD"}</Text>
          {group.players.length > 0 && <View style={styles.players}>{group.players.map((name, i) => <Text key={`${i}-${name}`} style={styles.player}>{name}</Text>)}</View>}
        </View>) : rows.length ? rows.map(([label, value]) => <View key={label} style={styles.fact}><Text style={styles.muted}>{label}</Text><Text style={styles.player}>{value}</Text></View>)
          : <Text style={styles.muted}>{tab === "Team comp" ? "No team competition for this round." : "No individual competition for this round."}</Text>}
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  page: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, zIndex: 10, elevation: 10, backgroundColor: colors.page }, header: { minHeight: 52, flexDirection: "row", alignItems: "center", paddingHorizontal: gutter },
  back: { width: 44, height: 44, justifyContent: "center" }, backText: { color: colors.cream, fontSize: 36 }, title: { color: colors.cream, fontFamily: fonts.bold, fontSize: 22 },
  // Owner 2026-12-31: the page starts 16px under the Golf Schedule header.
  content: { paddingHorizontal: gutter, paddingTop: 16, paddingBottom: 48, gap: 16 }, card: { padding: 16 },
  // The rounds list: the same box and rows as Trip Settings → Scorecards.
  listBox: { overflow: "hidden", paddingHorizontal: 16, borderRadius: radius.sheet, backgroundColor: colors.wizardFill },
  listRow: { minHeight: 68, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 12 },
  listRight: { alignItems: "flex-end", maxWidth: "45%" },
  listTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  listSub: { fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted },
  eyebrow: { color: colors.tripGold, fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1 }, course: { color: colors.cream, fontFamily: fonts.bold, fontSize: 22 },
  add: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 34, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.tripGold },
  addText: { color: colors.page, fontFamily: fonts.semibold, fontSize: 14 },
  pressed: { opacity: 0.85 },
  head: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  headLeft: { flex: 1, minWidth: 0 },
  headRight: { alignItems: "flex-end", gap: 2 },
  date: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 15, marginTop: 2 },
  pill: { alignSelf: "flex-start", minHeight: 34, paddingHorizontal: 16, marginTop: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.tripGold, justifyContent: "center" },
  pillText: { color: colors.tripGold, fontFamily: fonts.semibold, fontSize: 14 },
  sheet: { flex: 1, backgroundColor: colors.page },
  sheetTop: { flexDirection: "row", alignItems: "center", gap: 10, padding: gutter },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  sheetCourse: { fontFamily: fonts.semibold, fontSize: 17, color: colors.cream, marginTop: 2 },
  sheetFormat: { fontFamily: fonts.regular, fontSize: 14, color: colors.tripGold, marginTop: 2 },
  sheetTabs: { flexDirection: "row", marginHorizontal: gutter, borderBottomWidth: 2, borderBottomColor: withAlpha(colors.cream, 0.18) },
  sheetTab: { flex: 1, height: 36, alignItems: "center", justifyContent: "space-between" },
  sheetTabText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.wizardMuted },
  sheetTabTextOn: { color: colors.cream },
  sheetTabLine: { height: 2, alignSelf: "stretch", backgroundColor: "transparent" },
  sheetTabLineOn: { backgroundColor: colors.tripGold },
  sheetBody: { paddingHorizontal: gutter, paddingTop: 16, paddingBottom: 40, gap: 4 },
  fact: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 8 },
  format: { color: colors.tripGold, fontFamily: fonts.semibold, fontSize: 14, textAlign: "right" },
  // Trip Settings size: the same as SettingsParts' row label / detail.
  // Owner 2026-12-01: a bit taller; ROUND + date 4px smaller, course 2px smaller (up to 2 lines), comp info 2px smaller.
  cardSmall: { paddingHorizontal: 12, paddingVertical: 16 },
  headSmall: { alignItems: "stretch" },
  // ROUND n + date tucked up into the top-left corner; the course a little lower (owner 2026-12-01).
  // Lined up with the course's left edge; Round n in our font (Spectral), the same size as the date (owner 2026-12-01).
  roundLine: { flexDirection: "row", alignItems: "baseline", gap: 8, marginTop: -8 },
  courseWrap: { marginTop: 6 },
  measure: { position: "absolute", left: 0, right: 0, top: 0, opacity: 0 },
  roundSmall: { color: colors.tripGold, fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16 },
  compSide: { width: "35%" }, // the line sits 35% in from the box's right side (owner 2026-12-01)
  compRows: { flex: 1, justifyContent: "center", gap: 2 },
  compStacked: { alignItems: "flex-start", gap: 0 },
  formatStacked: { textAlign: "left" },
  compRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 8 },
  compLabel: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16 },
  compDivider: { alignSelf: "stretch", width: StyleSheet.hairlineWidth * 2, backgroundColor: withAlpha(colors.avatarGold, 0.4) },
  courseSmall: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 14, lineHeight: 18 },
  dateSmall: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 12, lineHeight: 16 },
  formatSmall: { flexShrink: 1, color: colors.tripGold, fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, textAlign: "right" },
  compTop: { flexDirection: "row", justifyContent: "flex-end" },
  // RoundBox rows (owner 2026-12-16): left and right text on one baseline; the right side right-aligned.
  boxRow: { flexDirection: "row", alignItems: "baseline", gap: 12, minHeight: 20 },
  boxLeft: { flexShrink: 0, maxWidth: "45%" },
  boxRight: { flex: 1, minWidth: 0, textAlign: "right" },
  pillSmall: { marginTop: 8, minHeight: 30 },
  group: { gap: 4, paddingVertical: 8 }, time: { color: colors.tripGold, fontFamily: fonts.semibold, fontSize: 15 }, players: { gap: 2 }, player: { color: colors.cream, fontFamily: fonts.regular, fontSize: 16 }, muted: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 15 },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
