import { useState } from "react";
import { SymbolView } from "expo-symbols";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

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
import { FadeLine, GoldBox } from "./GoldBox.tsx";
import { TripRoundScreen } from "./TripRoundScreen.tsx";

/**
 * ☰ Golf Schedule: every round's course, format, tee times and groups, one box per round. The organizer gets ＋ Add Round
 * (top right) and can tap any box to change that round (project_specs.md "Golf Schedule — Add Round + a round screen",
 * 2026-11-29). Everyone else sees the same boxes, read only.
 */
export function TripGolfSchedule({ tripId, organizer = false, scoring = null, onChanged, values: initial, basis, names, competitive, available, onClose }: {
  tripId?: string; organizer?: boolean; scoring?: TripRoundScoring | null; onChanged?: () => void;
  values: Record<string, unknown>; basis: SetupBasis; names: string[]; competitive: boolean; available: boolean; onClose: () => void;
}) {
  const canEdit = organizer && !!tripId && available;
  const setup = useTripSetup(canEdit ? tripId! : "", initial);
  const values = canEdit ? setup.values : initial;
  // null = closed; "new" = Add Round; a slot = that round's screen.
  const [open, setOpen] = useState<ScheduleSlot | "new" | null>(null);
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
          const box = <GoldBox style={styles.card}>
            <Text style={styles.eyebrow}>ROUND {round.number} · {roundDay(round.date)}</Text>
            <Text style={styles.course}>{round.course}</Text>
            {competitive && <Text style={styles.format}>{round.format || "Format not set"}</Text>}
            <FadeLine style={styles.divider} />
            {!round.groups.length ? <Text style={styles.muted}>Tee times and groups have not been set.</Text> : round.groups.map((group, index) => <View key={index} style={styles.group}>
              <Text style={styles.time}>{group.time ? teeTimeLabel(group.time) : "Tee time TBD"}</Text>
              <View style={styles.players}>{group.players.length ? group.players.map((name, i) => <Text key={`${i}-${name}`} style={styles.player}>{name}</Text>) : <Text style={styles.muted}>Players not assigned</Text>}</View>
            </View>)}
            {canEdit && <Text style={styles.tap}>Tap to change this round</Text>}
          </GoldBox>;
          return canEdit && slot
            ? <Pressable key={round.key} accessibilityRole="button" accessibilityLabel={`Round ${round.number}, ${round.course}. Change this round`} onPress={() => setOpen(slot)} style={({ pressed }) => pressed && styles.pressed}>{box}</Pressable>
            : <View key={round.key}>{box}</View>;
        })}
      </ScrollView>
    </TripAreaScreen>
    {open && tripId && <TripRoundScreen tripId={tripId} slot={open === "new" ? null : open} values={values} basis={basis} writeMany={setup.writeMany}
      competitive={competitive} players={names.length} scoring={scoring} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); onChanged?.(); }} />}
  </>;
}
const styles = StyleSheet.create({
  page: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, zIndex: 10, elevation: 10, backgroundColor: colors.maroon900 }, header: { minHeight: 52, flexDirection: "row", alignItems: "center", paddingHorizontal: gutter },
  back: { width: 44, height: 44, justifyContent: "center" }, backText: { color: colors.cream, fontSize: 36 }, title: { color: colors.cream, fontFamily: fonts.bold, fontSize: 22 },
  content: { paddingHorizontal: gutter, paddingTop: 12, paddingBottom: 48, gap: 16 }, card: { padding: 16 },
  eyebrow: { color: colors.tripGold, fontFamily: fonts.capsSemibold, fontSize: 12, letterSpacing: 1 }, course: { color: colors.cream, fontFamily: fonts.bold, fontSize: 22, marginTop: 4 },
  add: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 34, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.tripGold },
  addText: { color: colors.maroon900, fontFamily: fonts.semibold, fontSize: 14 },
  pressed: { opacity: 0.85 },
  tap: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 13, marginTop: 10 },
  format: { color: colors.tripGold, fontFamily: fonts.semibold, fontSize: 15 }, divider: { marginVertical: 14 },
  group: { flexDirection: "row", gap: 12, paddingVertical: 8 }, time: { width: 100, color: colors.tripGold, fontFamily: fonts.semibold, fontSize: 15 }, players: { flex: 1, gap: 2 }, player: { color: colors.cream, fontFamily: fonts.regular, fontSize: 16 }, muted: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 15 },
});
