
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { teeTimeLabel } from "@/lib/platform/codeTournaments";
import { roundDay } from "@/lib/platform/golfTab";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { tripTeeSheet } from "@/lib/platform/tripTeeSheet";
import { tripSchedule, type ScheduleSlot } from "@/lib/platform/tripScheduleView";
import { roundLocks } from "@/lib/platform/roundLocks";
import type { TripRoundScoring } from "@/lib/platform/tripScoring";
import { useTripSetup } from "~/lib/useTripSetup.ts";
import { TripCoursePicker } from "./TripCoursePicker.tsx";
import { colors, fonts, gutter } from "~/lib/theme.ts";
import { TripAreaScreen } from "./TripAreaScreen.tsx";
import { FadeLine, GoldBox } from "./GoldBox.tsx";

/**
 * ☰ Golf Schedule: every round's course, format, tee times and groups. The organizer can change a round's course here
 * (course search → tees → pars, spec "Pick a trip round's course with course search"), unless a group has started it.
 */
export function TripGolfSchedule({ tripId, organizer = false, scoring = null, onChanged, values: initial, basis, names, competitive, available, onClose }: {
  tripId?: string; organizer?: boolean; scoring?: TripRoundScoring | null; onChanged?: () => void;
  values: Record<string, unknown>; basis: SetupBasis; names: string[]; competitive: boolean; available: boolean; onClose: () => void;
}) {
  const setup = useTripSetup(tripId ?? "", initial);
  const canEdit = organizer && !!tripId && available;
  const values = canEdit ? setup.values : initial;
  const [picking, setPicking] = useState<ScheduleSlot | null>(null);
  let rounds: ReturnType<typeof tripTeeSheet> = [];
  let slots: ScheduleSlot[] = [];
  let failed = !available;
  if (available) { try { rounds = tripTeeSheet(values, basis, names, competitive); slots = tripSchedule(values, basis).slots; } catch { failed = true; } }
  const today = new Date().toLocaleDateString("en-CA");
  return <TripAreaScreen title="Golf Schedule" onClose={onClose}>
      <ScrollView contentContainerStyle={styles.content}>
        {failed ? <Text style={styles.muted}>Golf schedule is unavailable right now. Close and try again.</Text> : !rounds.length ? <Text style={styles.muted}>No golf rounds scheduled yet.</Text> : rounds.map((round) => <GoldBox key={round.key} style={styles.card}>
          <Text style={styles.eyebrow}>ROUND {round.number} · {roundDay(round.date)}</Text>
          <Text style={styles.course}>{round.course}</Text>
          {canEdit && (() => {
            const slot = slots.find((x) => x.key === round.key);
            if (!slot) return null;
            const locked = roundLocks(slot, today, scoring, values.unlockedRounds as Record<string, boolean> | undefined).round;
            return locked ? <Text style={styles.muted}>A group has started, so the course is locked. Unlock it in Trip Settings to change it.</Text>
              : <Pressable accessibilityRole="button" style={styles.edit} onPress={() => setPicking(slot)}><Text style={styles.editText}>{round.course === "Course TBD" ? "Pick a course" : "Edit course"}</Text></Pressable>;
          })()}
          {competitive && <Text style={styles.format}>{round.format || "Format not set"}</Text>}
          <FadeLine style={styles.divider} />
          {!round.groups.length ? <Text style={styles.muted}>Tee times and groups have not been set.</Text> : round.groups.map((group, index) => <View key={index} style={styles.group}>
            <Text style={styles.time}>{group.time ? teeTimeLabel(group.time) : "Tee time TBD"}</Text>
            <View style={styles.players}>{group.players.length ? group.players.map((name, i) => <Text key={`${i}-${name}`} style={styles.player}>{name}</Text>) : <Text style={styles.muted}>Players not assigned</Text>}</View>
          </View>)}
        </GoldBox>)}
      </ScrollView>
      {picking && tripId && <TripCoursePicker tripId={tripId} roundNumber={picking.number} slotKey={picking.key} roundLabel={`Round ${picking.number} · ${roundDay(picking.date)}`}
        current={picking.course} values={values} write={setup.write} onClose={() => setPicking(null)} onDone={() => { setPicking(null); onChanged?.(); }} />}
  </TripAreaScreen>;
}
const styles = StyleSheet.create({
  page: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, zIndex: 10, elevation: 10, backgroundColor: colors.maroon900 }, header: { minHeight: 52, flexDirection: "row", alignItems: "center", paddingHorizontal: gutter },
  back: { width: 44, height: 44, justifyContent: "center" }, backText: { color: colors.cream, fontSize: 36 }, title: { color: colors.cream, fontFamily: fonts.bold, fontSize: 22 },
  content: { paddingHorizontal: gutter, paddingTop: 12, paddingBottom: 48, gap: 16 }, card: { padding: 16 },
  eyebrow: { color: colors.tripGold, fontFamily: fonts.capsSemibold, fontSize: 12, letterSpacing: 1 }, course: { color: colors.cream, fontFamily: fonts.bold, fontSize: 22, marginTop: 4 },
  edit: { alignSelf: "flex-start", minHeight: 36, paddingHorizontal: 14, marginTop: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.tripGold, justifyContent: "center" },
  editText: { color: colors.tripGold, fontFamily: fonts.semibold, fontSize: 14 },
  format: { color: colors.tripGold, fontFamily: fonts.semibold, fontSize: 15 }, divider: { marginVertical: 14 },
  group: { flexDirection: "row", gap: 12, paddingVertical: 8 }, time: { width: 100, color: colors.tripGold, fontFamily: fonts.semibold, fontSize: 15 }, players: { flex: 1, gap: 2 }, player: { color: colors.cream, fontFamily: fonts.regular, fontSize: 16 }, muted: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 15 },
});
