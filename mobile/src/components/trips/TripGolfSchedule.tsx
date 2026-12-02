import { useState } from "react";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";

import { teeTimeLabel } from "@/lib/platform/codeTournaments";
import { roundDay } from "@/lib/platform/golfTab";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { tripTeeSheet } from "@/lib/platform/tripTeeSheet";
import { daysWithRoom } from "@/lib/platform/tripRoundSlots";
import { tripSchedule, type ScheduleSlot } from "@/lib/platform/tripScheduleView";
import type { TripRoundScoring } from "@/lib/platform/tripScoring";
import { useTripSetup } from "~/lib/useTripSetup.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";
import { TripAreaScreen } from "./TripAreaScreen.tsx";
import { GoldBox } from "./GoldBox.tsx";
import { TripRoundScreen } from "./TripRoundScreen.tsx";

/**
 * ☰ Golf Schedule: every round's course, format, tee times and groups, one box per round. The organizer gets ＋ Add Round
 * (top right) and can tap any box to change that round (project_specs.md "Golf Schedule — Add Round + a round screen",
 * 2026-11-29). Everyone else sees the same boxes, read only.
 */
export function TripGolfSchedule({ tripId, organizer = false, scoring = null, onChanged, values: initial, basis, names, competitive, available, onClose, onEditCompetition }: {
  tripId?: string; organizer?: boolean; scoring?: TripRoundScoring | null; onChanged?: () => void;
  /** A round's competition Edit: opens Trip Settings → Team / Individual Competition (where it's changed). */
  onEditCompetition?: (kind: "team" | "individual") => void;
  values: Record<string, unknown>; basis: SetupBasis; names: string[]; competitive: boolean; available: boolean; onClose: () => void;
}) {
  const canEdit = organizer && !!tripId && available;
  const setup = useTripSetup(canEdit ? tripId! : "", initial);
  const values = canEdit ? setup.values : initial;
  // null = closed; "new" = Add Round; a slot = that round's screen.
  const [open, setOpen] = useState<ScheduleSlot | "new" | null>(null);
  // The 85% Tee sheet slide-up for one round.
  const [teeSheetKey, setTeeSheetKey] = useState<string | null>(null);
  let rounds: ReturnType<typeof tripTeeSheet> = [];
  let slots: ScheduleSlot[] = [];
  let failed = !available;
  if (available) { try { rounds = tripTeeSheet(values, basis, names, competitive); slots = tripSchedule(values, basis).slots; } catch { failed = true; } }
  const canAdd = canEdit && !failed && daysWithRoom(values, basis).length > 0;
  const addPill = canAdd ? <Pressable accessibilityRole="button" accessibilityLabel="Add round" onPress={() => setOpen("new")} style={({ pressed }) => [styles.add, pressed && styles.pressed]}>
    <SymbolView name="plus" size={13} weight="bold" tintColor={colors.maroon900} /><Text style={styles.addText}>Add Round</Text>
  </Pressable> : undefined;

  return <>
    <TripAreaScreen title="Golf Schedule" onClose={onClose} right={addPill}>
      <ScrollView contentContainerStyle={styles.content}>
        {failed ? <Text style={styles.muted}>Golf schedule is unavailable right now. Close and try again.</Text> : !rounds.length ? <Text style={styles.muted}>{canEdit ? "No rounds yet. Tap Add Round to plan one." : "No golf rounds scheduled yet."}</Text> : rounds.map((round) => {
          const slot = slots.find((x) => x.key === round.key);
          const box = <ScheduleRoundBox round={round} competitive={competitive} onTeeSheet={() => setTeeSheetKey(round.key)} />;
          return canEdit && slot
            ? <Pressable key={round.key} accessibilityRole="button" accessibilityLabel={`Round ${round.number}, ${round.course}. Change this round`} onPress={() => setOpen(slot)} style={({ pressed }) => pressed && styles.pressed}>{box}</Pressable>
            : <View key={round.key}>{box}</View>;
        })}
      </ScrollView>
    </TripAreaScreen>
    {(() => {
      const round = rounds.find((r) => r.key === teeSheetKey);
      return round ? <TeeSheet round={round} onClose={() => setTeeSheetKey(null)} /> : null;
    })()}
    {open && tripId && <TripRoundScreen tripId={tripId} slot={open === "new" ? null : open} values={values} basis={basis} writeMany={setup.writeMany}
      competitive={competitive} players={names.length} scoring={scoring} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); onChanged?.(); }} onEditCompetition={onEditCompetition} />}
  </>;
}
/** One round on the Golf Schedule, as tripTeeSheet gives it. */
export type ScheduleRound = ReturnType<typeof tripTeeSheet>[number];

/**
 * One round's box (owner layout 2026-11-30): no outline; course + date left, ROUND n + format line right (competition trips;
 * the line follows Trip Settings → Competition, owner 2026-12-01);
 * a Tee sheet pill (opens the 85% slide-up). Trip Settings → Competition uses the same box with its own rows. Also in Building blocks → "Golf Schedule round box".
 */
export function ScheduleRoundBox({ round, competitive, onTeeSheet, pillLabel = "Tee sheet", children, size = "page" }: {
  round: Pick<ScheduleRound, "course" | "date" | "number" | "formatLine">; competitive: boolean;
  /** The pill under the header; leave out for no pill (Trip Settings → Competition puts its own rows there). */
  onTeeSheet?: () => void; pillLabel?: string; children?: React.ReactNode;
  /** "settings" = inside Trip Settings: the Settings rows' font sizes (owner 2026-12-01); ☰ Golf Schedule keeps "page". */
  size?: "page" | "settings";
}) {
  const small = size === "settings";
  return <GoldBox outline="none" style={styles.card}>
    <View style={styles.head}>
      <View style={styles.headLeft}>
        <Text style={[styles.course, small && styles.courseSmall]}>{round.course}</Text>
        <Text style={[styles.date, small && styles.dateSmall]}>{roundDay(round.date)}</Text>
      </View>
      <View style={styles.headRight}>
        <Text style={styles.eyebrow}>ROUND {round.number}</Text>
        {competitive && round.formatLine && <Text style={[styles.format, small && styles.formatSmall]}>{round.formatLine}</Text>}
      </View>
    </View>
    {onTeeSheet && <Pressable accessibilityRole="button" accessibilityLabel={`${pillLabel} for round ${round.number}`} onPress={onTeeSheet} style={({ pressed }) => [styles.pill, pressed && styles.pressed]}>
      <Text style={styles.pillText}>{pillLabel}</Text>
    </Pressable>}
    {children}
  </GoldBox>;
}

/** The 85% slide-up: one round's tee times and who's in each. */
export function TeeSheet({ round, onClose }: { round: ScheduleRound; onClose: () => void }) {
  return <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
    <SafeAreaView style={styles.sheet} edges={["bottom"]}>
      <View style={styles.sheetTop}>
        <View style={styles.headLeft}>
          <Text style={styles.sheetTitle}>Tee sheet</Text>
          <Text style={styles.date}>Round {round.number} · {round.course} · {roundDay(round.date)}</Text>
        </View>
        <SheetClose onPress={onClose} />
      </View>
      <ScrollView contentContainerStyle={styles.sheetBody}>
        {!round.groups.length ? <Text style={styles.muted}>Tee times and groups have not been set.</Text> : round.groups.map((group, index) => <View key={index} style={styles.group}>
          <Text style={styles.time}>{group.time ? teeTimeLabel(group.time) : "Tee time TBD"}</Text>
          <View style={styles.players}>{group.players.length ? group.players.map((name, i) => <Text key={`${i}-${name}`} style={styles.player}>{name}</Text>) : <Text style={styles.muted}>Players not assigned</Text>}</View>
        </View>)}
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}

const styles = StyleSheet.create({
  page: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, zIndex: 10, elevation: 10, backgroundColor: colors.maroon900 }, header: { minHeight: 52, flexDirection: "row", alignItems: "center", paddingHorizontal: gutter },
  back: { width: 44, height: 44, justifyContent: "center" }, backText: { color: colors.cream, fontSize: 36 }, title: { color: colors.cream, fontFamily: fonts.bold, fontSize: 22 },
  content: { paddingHorizontal: gutter, paddingTop: 12, paddingBottom: 48, gap: 16 }, card: { padding: 16 },
  eyebrow: { color: colors.tripGold, fontFamily: fonts.capsSemibold, fontSize: 12, letterSpacing: 1 }, course: { color: colors.cream, fontFamily: fonts.bold, fontSize: 22 },
  add: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 34, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.tripGold },
  addText: { color: colors.maroon900, fontFamily: fonts.semibold, fontSize: 14 },
  pressed: { opacity: 0.85 },
  head: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  headLeft: { flex: 1, minWidth: 0 },
  headRight: { alignItems: "flex-end", gap: 2 },
  date: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 15, marginTop: 2 },
  pill: { alignSelf: "flex-start", minHeight: 34, paddingHorizontal: 16, marginTop: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.tripGold, justifyContent: "center" },
  pillText: { color: colors.tripGold, fontFamily: fonts.semibold, fontSize: 14 },
  sheet: { flex: 1, backgroundColor: colors.maroon900 },
  sheetTop: { flexDirection: "row", alignItems: "center", gap: 10, padding: gutter },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  sheetBody: { paddingHorizontal: gutter, paddingBottom: 40, gap: 4 },
  format: { color: colors.tripGold, fontFamily: fonts.semibold, fontSize: 14, textAlign: "right" },
  // Trip Settings size: the same as SettingsParts' row label / detail.
  courseSmall: { fontFamily: fonts.semibold, fontSize: 16 }, dateSmall: { fontSize: 14 }, formatSmall: { fontFamily: fonts.regular },
  group: { flexDirection: "row", gap: 12, paddingVertical: 8 }, time: { width: 100, color: colors.tripGold, fontFamily: fonts.semibold, fontSize: 15 }, players: { flex: 1, gap: 2 }, player: { color: colors.cream, fontFamily: fonts.regular, fontSize: 16 }, muted: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 15 },
});
