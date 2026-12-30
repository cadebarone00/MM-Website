import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { BackButton } from "~/components/BackButton.tsx";
import { useRef, useState, type ComponentRef, type ReactNode } from "react";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as Haptics from "expo-haptics";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, useWindowDimensions, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { Text } from "~/components/Text.tsx";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { HolesChoice, ScoringCourse } from "@/lib/platform/personalRound";
import { SCORE_TYPE_LABELS, type ScoreType } from "@/lib/platform/playerRounds";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { GlassBacking, useGlass } from "~/components/Glass.tsx";
import { WizardChoices, WizardNote } from "~/components/setup/Wizard.tsx";
import { ShotgunHolePicker } from "~/components/setup/ShotgunHolePicker.tsx";
import { startChoiceOf, startHoleNote } from "~/lib/startHoleChoice.ts";
import { colors, fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";

/**
 * Round Setup look (project_specs.md "Round Setup look: Play + Import the same", owner 2026-12-06): Play's setup page and
 * Import Round's settings page share this top block, in this order:
 *   header (round back button + CAPS title) · GOLF COURSE band with the date (✎) · course row · tee row · holes row.
 * Each row is tappable and opens our standard slide-up (grab line + X). The pages add their own rows / chevron rows below.
 */
/** The tee drop-down's glass, tinted the lighter tile green (owner 2026-12-23). */
const DROP_GLASS_TINT = withAlpha(colors.tripTileTop, 0.7);
/** The ivory version (course page, owner 2026-12-23): ivory-tinted glass with dark green words. */
const DROP_GLASS_IVORY = withAlpha(colors.cream, 0.75);
const pick = () => { Haptics.selectionAsync().catch(() => {}); };

export function SetupHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={styles.header}>
      <BackButton onPress={onBack} />
      <Text style={styles.headerTitle} accessibilityRole="header">{title.toUpperCase()}</Text>
    </View>
  );
}

/** A grey-ish full-width band with a CAPS title (and something on the right, e.g. the date). */
export function SetupBand({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View style={styles.band}>
      <Text style={styles.bandTitle}>{title.toUpperCase()}</Text>
      {right}
    </View>
  );
}

/** One tappable row: an icon (or anything, e.g. the tee's color square), a title and an optional line under it. */
export function SetupRow({ icon, title, detail, onPress, link = false, label, compact = false, raised = false, right, line = true }: {
  icon: ReactNode; title: string; detail?: string | null; onPress: () => void; link?: boolean; label?: string; right?: ReactNode;
  /** Course + date rows (owner 2026-12-10): 40% shorter, text 2px smaller. */ compact?: boolean;
  /** Date row: icon + text sit 2px higher so they look centered (owner 2026-12-10). */ raised?: boolean;
  /** The thin line under the row; the course page turns it off (owner 2026-12-23). */ line?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label ?? [title, detail].filter(Boolean).join(", ")} onPress={() => { pick(); onPress(); }}
      style={({ pressed }) => [styles.row, compact && styles.rowCompact, raised && styles.rowRaised, !line && styles.rowNoLine, pressed && styles.pressed]}>
      <View style={styles.rowIcon}>{icon}</View>
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, compact && styles.rowTitleCompact, link && styles.rowLink]} numberOfLines={2}>{title}</Text>
        {detail ? <Text style={[styles.rowDetail, compact && styles.rowDetailCompact]} numberOfLines={1}>{detail}</Text> : null}
      </View>
      {right}
    </Pressable>
  );
}

export const SetupIcon = ({ name }: { name: SFSymbol }) => <SymbolView name={name} size={22} tintColor={colors.gold} />;

/** A CAPS row with a chevron, in the lower band (Play: WHO'S PLAYING ›, COMPETITION ›). */
export function ChevronRow({ title, note, onPress }: { title: string; note?: string | null; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[title, note].filter(Boolean).join(", ")} onPress={() => { pick(); onPress(); }}
      style={({ pressed }) => [styles.chevronRow, pressed && styles.pressed]}>
      <Text style={styles.chevronTitle}>{title.toUpperCase()}</Text>
      <SymbolView name="chevron.right" size={15} tintColor={colors.gold} />
      {note ? <Text style={styles.chevronNote} numberOfLines={1}>{note}</Text> : null}
    </Pressable>
  );
}

/** Our standard slide-up with a title and a scrolling body (keyboard-safe, e.g. $ boxes). */
export function SetupSheet({ title, onClose, children, scrollEnabled = true }: { title: string; onClose: () => void; children: ReactNode; scrollEnabled?: boolean }) {
  return (
    <SlideUp onClose={onClose}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Text style={styles.sheetTitle}>{title}</Text>
        <ScrollView style={styles.flex} contentContainerStyle={styles.sheetBody} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" scrollEnabled={scrollEnabled}>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SlideUp>
  );
}

/** A pick-one list (check on the pick), on a page or inside a slide-up. */
export function PickList<T extends string | number>({ options, value, onPick }: { options: { value: T; label: string; detail?: string }[]; value: T | null; onPick: (value: T) => void }) {
  return (
    <View style={styles.list}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={String(o.value)} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => { pick(); onPick(o.value); }} style={[styles.option, on && styles.optionOn]}>
            <View style={styles.rowText}>
              <Text style={styles.optionLabel}>{o.label}</Text>
              {o.detail ? <Text style={styles.rowDetail}>{o.detail}</Text> : null}
            </View>
            {on && <SymbolView name="checkmark" size={16} tintColor={colors.gold} />}
          </Pressable>
        );
      })}
    </View>
  );
}

/** A row that opens a pick-one slide-up (Import: Totals / Hole By Hole / Hole By Hole With Stats). */
export function SetupPickRow<T extends string>({ icon, title, value, options, onChange }: {
  icon: ReactNode; title: string; value: T; options: { value: T; label: string; detail?: string }[]; onChange: (value: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const chosen = options.find((o) => o.value === value);
  return (
    <>
      <SetupRow icon={icon} title={chosen?.label ?? title} detail={chosen?.detail} label={`${title}: ${chosen?.label ?? "Choose"}`} onPress={() => setOpen(true)} />
      {open && <SetupSheet title={title} onClose={() => setOpen(false)}><PickList options={options} value={value} onPick={(v) => { onChange(v); setOpen(false); }} /></SetupSheet>}
    </>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dateText = (d: Date) => `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;

/** The band's date: "Dec 6, 2026 ✎", tap → a calendar in a slide-up (no future dates). */
function DateButton({ value, onChange }: { value: Date; onChange: (date: Date) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`Date played: ${dateText(value)}. Change`} hitSlop={8} onPress={() => { pick(); setOpen(true); }} style={styles.date}>
        <Text style={styles.dateText}>{dateText(value)}</Text>
        <SymbolView name="pencil" size={16} tintColor={colors.goldBright} />
      </Pressable>
      {open && (
        <SetupSheet title="Date Played" onClose={() => setOpen(false)}>
          <DateTimePicker value={value} mode="date" display={Platform.OS === "ios" ? "inline" : "default"} maximumDate={new Date()} themeVariant="dark" accentColor={colors.gold}
            onChange={(event, date) => { if (date && event.type !== "dismissed") onChange(date); if (Platform.OS !== "ios") setOpen(false); }} />
        </SetupSheet>
      )}
    </>
  );
}

/** The tee's color as a little square (common tee names; anything else is grey). */
const TEE_COLORS: Record<string, string> = {
  black: "#111111", blue: "#5b8bd6", white: "#f5f2ea", red: "#c8372d", gold: colors.gold, yellow: "#e8cf3a", green: "#3f8a4f",
  silver: "#b9bcc2", grey: "#9a9a9a", gray: "#9a9a9a", orange: "#e0802e", purple: "#7d4fa8", copper: "#b87333", tan: "#d2b48c", jade: "#3fa58a",
};
function teeColor(name: string | undefined): string {
  const first = name?.toLowerCase().match(/[a-z]+/g)?.find((w) => TEE_COLORS[w]);
  return first ? TEE_COLORS[first] : "#9a9a9a";
}
const TeeSquare = ({ name }: { name?: string }) => <View style={styles.teeSquare}><View style={[styles.teeFill, { backgroundColor: teeColor(name) }]} /></View>;

/** "Par 71 / 6,317 yds / 71.4 / 131" (parts the course doesn't have are left out). */
function teeLine(course: ScoringCourse, tee: ScoringCourse["tees"][number] | undefined): string {
  const par = course.par.reduce((a, b) => a + b, 0);
  return [`Par ${par}`, tee?.yards ? `${tee.yards.toLocaleString()} yds` : null, tee?.rating ?? null, tee?.slope ?? null].filter((x) => x !== null).join(" / ");
}

const holesTitle = (holes: HolesChoice, startHole?: number) =>
  holes === "18" ? (startHole ? `18 Holes | Starting Hole ${startHole}` : "18 Holes") : holes === "front" ? "Front 9" : "Back 9";

/**
 * The shared block: GOLF COURSE band (date ✎) · course · tee · holes. `course` = the loaded scorecard (null while there's
 * none); `picked` = the course name shown before it loads. `customTee` = the rating / slope boxes for a scorecard built
 * by hand (no tees on file). Starting hole only shows when the page passes it (Play).
 */
export function RoundSetupTop({ date, onDate, picked, onCourse, course, teeIndex, onTee, customTee, holes, onHoles, startHole, onStartHole, children }: {
  date: Date; onDate: (date: Date) => void;
  picked: { name: string; place?: string } | null; onCourse: () => void;
  course: ScoringCourse | null; teeIndex: number | null; onTee: (index: number) => void; customTee?: ReactNode;
  holes: HolesChoice; onHoles: (holes: HolesChoice) => void; startHole?: number; onStartHole?: (start: number) => void;
  /** Under the course row (loading / no scorecard notes). */
  children?: ReactNode;
}) {
  const [sheet, setSheet] = useState<null | "tee" | "holes">(null);
  const [shotgun, setShotgun] = useState(false);
  const tee = course && teeIndex !== null ? course.tees[teeIndex] : undefined;
  return (
    <View>
      <SetupBand title="Golf Course" right={<DateButton value={date} onChange={onDate} />} />
      <SetupRow icon={<SetupIcon name="figure.golf" />} title={picked?.name ?? "Search For A Course"} detail={picked?.place} link={!picked}
        label={picked ? `Course: ${picked.name}. Change` : "Search for a course"} onPress={onCourse} />
      {children ? <View style={styles.notes}>{children}</View> : null}
      {course && (
        course.custom
          ? <SetupRow icon={<TeeSquare />} title="Tees" detail="Course Rating / Slope" onPress={() => setSheet("tee")} />
          : course.tees.length > 0 && <SetupRow icon={<TeeSquare name={tee?.name} />} title={tee?.name ?? "Pick A Tee"} detail={teeLine(course, tee)} onPress={() => setSheet("tee")} />
      )}
      {course && <SetupRow icon={<SetupIcon name="flag" />} title={holesTitle(holes, holes === "18" && onStartHole ? startHole ?? 1 : undefined)} onPress={() => setSheet("holes")} />}

      {sheet === "tee" && course && (
        <SetupSheet title="Tees" onClose={() => setSheet(null)}>
          {course.custom ? customTee : (
            <PickList value={teeIndex} onPick={(i) => { onTee(i); setSheet(null); }}
              options={course.tees.map((t, i) => ({ value: i, label: t.name, detail: teeLine(course, t) }))} />
          )}
        </SetupSheet>
      )}
      {sheet === "holes" && (
        <SetupSheet title="Holes" onClose={() => setSheet(null)}>
          <WizardChoices hideLabel label="Holes" value={holes} options={[["18", "18 Holes"], ["front", "Front 9"], ["back", "Back 9"]]} onChange={onHoles} />
          {holes === "18" && onStartHole && (
            <>
              <Text style={styles.sheetLabel}>Starting Hole</Text>
              <WizardChoices hideLabel label="Starting Hole" value={startChoiceOf(startHole)}
                options={[["1", "Hole 1"], ["10", "Hole 10"], ["shotgun", startChoiceOf(startHole) === "shotgun" ? `Shotgun ${startHole}` : "Shotgun"]]}
                onChange={(choice) => { if (choice === "shotgun") setShotgun(true); else onStartHole(choice === "10" ? 10 : 1); }} />
              {startHoleNote(startHole) && <WizardNote>{startHoleNote(startHole)}</WizardNote>}
              <ShotgunHolePicker visible={shotgun} hole={startHole} onClose={() => setShotgun(false)} onDone={(hole) => { onStartHole(hole); setShotgun(false); }} />
            </>
          )}
        </SetupSheet>
      )}
    </View>
  );
}

/* ---------- Round Setup flow (owner 2026-12-06): search → Round details → Group / How you'll enter it ---------- */

/** Holes on Round details: 18 · 9 · 10–17 (a partial round; not built yet). */
export type HolesCount = "18" | "9" | "partial";
/** The round's holes from the count + starting hole: 9 from hole 1 = front nine, from hole 10 = back nine. */
export const holesFrom = (count: "18" | "9", start: 1 | 10): HolesChoice => (count === "18" ? "18" : start === 10 ? "back" : "front");
export const holesText = (holes: HolesChoice) => (holes === "18" ? "18 Holes" : holes === "front" ? "9 Holes · Front 9" : "9 Holes · Back 9");

/** Handicap score type (owner 2026-12-06): saved with the round (supabase/player_round_score_type.sql). */
export type { ScoreType };
export const SCORE_TYPES = (Object.keys(SCORE_TYPE_LABELS) as ScoreType[]).map((t): [ScoreType, string] => [t, SCORE_TYPE_LABELS[t]]);

/** A labelled part of a setup page (CAPS label, then its control), inside the 16px gutter. */
/** A group of setup rows; no title = no heading (Your Group, owner 2026-12-10). */
export function SetupSection({ title, children, style, titleStyle }: { title?: string; children: ReactNode; style?: StyleProp<ViewStyle>; titleStyle?: StyleProp<TextStyle> }) {
  return (
    <View style={[styles.section, style]}>
      {title ? <Text style={[styles.sectionTitle, titleStyle]}>{title.toUpperCase()}</Text> : null}
      {children}
    </View>
  );
}

/** Pick-one pills in a row; an option can be "soon" (shown greyed with Soon, can't be picked). */
export function Segments<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string; soon?: boolean }[]; onChange: (value: T) => void;
}) {
  return (
    <View style={styles.segments} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={String(o.value)} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: o.soon }} accessibilityLabel={o.soon ? `${o.label}, coming soon` : o.label}
            disabled={o.soon} onPress={() => { pick(); onChange(o.value); }} style={[styles.segment, on && styles.segmentOn, o.soon && styles.segmentSoon]}>
            <Text style={[styles.segmentText, on && styles.segmentTextOn]}>{o.label}</Text>
            {o.soon && <Text style={styles.soon}>SOON</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

/** The date as a row (calendar icon + "Dec 6, 2026"), tap → calendar slide-up (no future dates). */
export function DateRow({ value, onChange, allowFuture = false, right }: { value: Date; onChange: (date: Date) => void; allowFuture?: boolean; right?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <SetupRow icon={<SetupIcon name="calendar" />} title={dateText(value)} label={`Date: ${dateText(value)}. Change`} onPress={() => setOpen(true)} compact raised right={right} />
      {open && (
        <SetupSheet title={allowFuture ? "Round Date" : "Date Played"} onClose={() => setOpen(false)}>
          <DateTimePicker value={value} mode="date" display={Platform.OS === "ios" ? "inline" : "default"} maximumDate={allowFuture ? undefined : new Date()} minimumDate={allowFuture ? new Date(new Date().setHours(0, 0, 0, 0)) : undefined} themeVariant="dark" accentColor={colors.gold}
            onChange={(event, date) => { if (date && event.type !== "dismissed") onChange(date); if (Platform.OS !== "ios") setOpen(false); }} />
        </SetupSheet>
      )}
    </>
  );
}

/** The course's tees listed right on the page (name, then par / yards / rating / slope); tap one to pick it. */
export function TeeOptions({ course, teeIndex, onTee }: { course: ScoringCourse; teeIndex: number | null; onTee: (index: number) => void }) {
  return <PickList value={teeIndex} onPick={onTee} options={course.tees.map((t, i) => ({ value: i, label: t.name, detail: teeLine(course, t) }))} />;
}

/**
 * Play setup's tee row: a profile-style list opens upward (or downward, the course page), bounded by the safe area and
 * scrollable when needed. The list is Apple Liquid Glass on phones that have it (owner 2026-12-23).
 */
export function TeeDropdown({ course, teeIndex, onTee, opens = "up", line = true, arrow = false, ivory = false }: {
  course: ScoringCourse; teeIndex: number | null; onTee: (index: number) => void; opens?: "up" | "down"; line?: boolean;
  /** A small arrow on the right showing it drops down (course page, owner 2026-12-23). */ arrow?: boolean;
  /** The open list in ivory glass instead of green (course page, owner 2026-12-23). */ ivory?: boolean;
}) {
  const holder = useRef<ComponentRef<typeof View>>(null);
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const glass = useGlass();
  const [spot, setSpot] = useState<{ top?: number; bottom?: number; maxHeight: number } | null>(null);
  const tee = teeIndex !== null ? course.tees[teeIndex] : undefined;
  const close = () => setSpot(null);
  const open = () => holder.current?.measureInWindow((_x, y, _w, height) => {
    if (opens === "down") {
      const top = y + height + 4;
      setSpot({ top, maxHeight: Math.max(0, Math.min(280, screenHeight - top - insets.bottom - 8)) });
    } else setSpot({ bottom: Math.max(0, screenHeight - y + 4), maxHeight: Math.max(0, Math.min(280, y - insets.top - 8)) });
  });
  return (
    <View ref={holder} collapsable={false}>
      <SetupRow compact line={line} icon={<TeeSquare name={tee?.name} />} title={tee?.name ?? "Pick A Tee"} detail={tee ? teeLine(course, tee) : null}
        label={tee ? `Tee: ${tee.name}. Change` : "Pick a tee"} onPress={open}
        right={arrow ? <SymbolView name={opens === "down" ? (spot ? "chevron.up" : "chevron.down") : (spot ? "chevron.down" : "chevron.up")} size={14} weight="semibold" tintColor={colors.wizardMuted} /> : undefined} />
      <Modal visible={spot !== null} transparent animationType="fade" onRequestClose={close}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close tees" onPress={close} style={StyleSheet.absoluteFill} />
        {spot && <View accessibilityLabel="Tees" style={[styles.dropList, ivory && styles.dropListIvory, glass && styles.dropListGlass, { top: spot.top, bottom: spot.bottom, maxHeight: spot.maxHeight, left: gutter, width: screenWidth - gutter * 2 }]}>
          <GlassBacking radius={10} tone={ivory ? "light" : "dark"} tint={ivory ? DROP_GLASS_IVORY : DROP_GLASS_TINT} />
          <ScrollView bounces={false} contentContainerStyle={styles.dropOptions}>
            {course.tees.map((t, i) => <Pressable key={`${t.name}-${i}`} accessibilityRole="radio" accessibilityState={{ checked: teeIndex === i }}
              onPress={() => { pick(); onTee(i); close(); }} style={[styles.dropOption, ivory && styles.dropOptionIvory, i === course.tees.length - 1 && styles.dropOptionLast]}>
              <TeeSquare name={t.name} />
              <View style={styles.rowText}>
                <Text style={[styles.dropOptionText, ivory && styles.dropOptionTextIvory, teeIndex === i && (ivory ? styles.dropOptionOnIvory : styles.dropOptionOn)]} numberOfLines={1}>{t.name}</Text>
                <Text style={[styles.dropOptionDetail, ivory && styles.dropOptionDetailIvory]} numberOfLines={1}>{teeLine(course, t)}</Text>
              </View>
              {teeIndex === i && <SymbolView name="checkmark" size={13} tintColor={ivory ? colors.sheetInk : colors.goldBright} />}
            </Pressable>)}
          </ScrollView>
        </View>}
      </Modal>
    </View>
  );
}

/** The round at a glance (Group / How you'll enter it): course · tee with yards, rating / slope · holes. */
export function RoundCard({ course, teeIndex, holes }: { course: ScoringCourse; teeIndex: number | null; holes: HolesChoice }) {
  const tee = teeIndex !== null ? course.tees[teeIndex] : undefined;
  const teeBits = [tee?.yards ? `${tee.yards.toLocaleString()} yds` : null, tee?.rating != null && tee?.slope != null ? `${tee.rating} / ${tee.slope}` : null].filter(Boolean).join(" · ");
  return (
    <View style={styles.card}>
      <Text style={styles.cardCourse} numberOfLines={2}>{courseDisplayName(course.name)}</Text>
      {course.place ? <Text style={styles.rowDetail}>{course.place}</Text> : null}
      <View style={styles.cardLine} />
      {tee ? (
        <View style={styles.cardTee}>
          <TeeSquare name={tee.name} />
          <View style={styles.rowText}>
            <Text style={styles.cardTeeName}>{tee.name}</Text>
            {teeBits ? <Text style={styles.rowDetail}>{teeBits}</Text> : null}
          </View>
        </View>
      ) : null}
      <Text style={styles.cardHoles}>{holesText(holes)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingHorizontal: gutter, paddingTop: 18, gap: 10 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 13, letterSpacing: 1, color: colors.wizardMuted },
  segments: { flexDirection: "row", gap: 8 },
  segment: { flex: 1, minHeight: 46, alignItems: "center", justifyContent: "center", paddingHorizontal: 6, borderRadius: radius.control, borderWidth: 1, borderColor: colors.wizardLine, backgroundColor: colors.wizardFill },
  segmentOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  segmentSoon: { opacity: 0.45 },
  segmentText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  segmentTextOn: { color: colors.page },
  soon: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.8, color: colors.wizardMuted },
  card: { marginHorizontal: gutter, marginTop: 12, padding: 16, gap: 4, borderRadius: radius.card, borderWidth: 1, borderColor: colors.wizardLine, backgroundColor: colors.wizardFill },
  cardCourse: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  cardLine: { height: StyleSheet.hairlineWidth, backgroundColor: colors.wizardLine, marginVertical: 10 },
  cardTee: { flexDirection: "row", alignItems: "center", gap: 12 },
  cardTeeName: { fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  cardHoles: { marginTop: 10, fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  header: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: gutter, paddingVertical: 10 },
  back: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", backgroundColor: colors.wizardFill, borderWidth: 1, borderColor: colors.wizardLine },
  headerTitle: { fontFamily: fonts.bold, fontSize: 20, letterSpacing: 1, color: colors.cream },
  band: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, paddingVertical: 14, backgroundColor: colors.wizardFill },
  bandTitle: { fontFamily: fonts.bold, fontSize: 15, letterSpacing: 1, color: colors.wizardMuted },
  date: { flexDirection: "row", alignItems: "center", gap: 8 },
  dateText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.goldBright },
  row: { minHeight: 76, flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: gutter, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.wizardLine },
  rowCompact: { minHeight: 46, paddingVertical: 8 },
  rowNoLine: { borderBottomWidth: 0 },
  // Tee drop-down list: the profile Rounds filter list look (no outline, dark fill, rounded).
  // A lighter green than the page (owner 2026-12-23) so the open list stands apart from what's behind it.
  dropList: { position: "absolute", borderRadius: 10, backgroundColor: colors.tripTileTop, overflow: "hidden" },
  // Liquid Glass phones: see-through, the glass behind it does the backing.
  dropListGlass: { backgroundColor: "transparent" },
  dropOptions: { paddingHorizontal: 12 },
  dropOption: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.wizardLine },
  dropOptionLast: { borderBottomWidth: 0 },
  // Ivory list (no glass on this phone = a solid ivory list).
  dropListIvory: { backgroundColor: colors.cream },
  dropOptionIvory: { borderColor: colors.sheetLineSoft },
  dropOptionTextIvory: { color: colors.sheetInk },
  dropOptionOnIvory: { fontFamily: fonts.bold, color: colors.sheetInk },
  dropOptionDetailIvory: { color: colors.sheetMuted },
  dropOptionText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  dropOptionOn: { color: colors.goldBright },
  dropOptionDetail: { fontFamily: fonts.regular, fontSize: 12, color: colors.wizardMuted },
  rowRaised: { paddingTop: 6, paddingBottom: 10 },
  rowTitleCompact: { fontSize: 16 },
  rowDetailCompact: { fontSize: 13 },
  rowIcon: { width: 30, alignItems: "center" },
  rowText: { flex: 1, minWidth: 0, gap: 3 },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 18, color: colors.cream },
  rowLink: { color: colors.goldBright },
  rowDetail: { fontFamily: fonts.regular, fontSize: 15, color: colors.wizardMuted },
  notes: { paddingHorizontal: gutter, paddingVertical: 10, gap: 10 },
  teeSquare: { width: 26, height: 26, borderRadius: 6, borderWidth: 2, borderColor: colors.cream, padding: 3 },
  teeFill: { flex: 1, borderRadius: 3 },
  chevronRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: gutter, paddingVertical: 14 },
  chevronTitle: { fontFamily: fonts.bold, fontSize: 17, letterSpacing: 0.8, color: colors.cream },
  chevronNote: { flex: 1, textAlign: "right", fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted },
  sheetTitle: { paddingHorizontal: gutter, paddingBottom: 8, fontFamily: fonts.bold, fontSize: 15, letterSpacing: 1, color: colors.wizardMuted, textTransform: "uppercase" },
  sheetBody: { paddingHorizontal: gutter, paddingBottom: 96, gap: 12 },
  sheetLabel: { marginTop: 8, fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  list: { gap: 8 },
  option: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.control, borderWidth: 1, borderColor: colors.wizardLine, backgroundColor: colors.wizardFill },
  optionOn: { borderColor: colors.gold },
  optionLabel: { fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
});
