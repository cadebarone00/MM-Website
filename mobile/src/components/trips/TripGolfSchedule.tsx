
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { teeTimeLabel } from "@/lib/platform/codeTournaments";
import { roundDay } from "@/lib/platform/golfTab";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { tripTeeSheet } from "@/lib/platform/tripTeeSheet";
import { colors, fonts, gutter } from "~/lib/theme.ts";
import { TripAreaScreen } from "./TripAreaScreen.tsx";
import { FadeLine, GoldBox } from "./GoldBox.tsx";

export function TripGolfSchedule({ values, basis, names, competitive, available, onClose }: { values: Record<string, unknown>; basis: SetupBasis; names: string[]; competitive: boolean; available: boolean; onClose: () => void }) {
  let rounds: ReturnType<typeof tripTeeSheet> = [];
  let failed = !available;
  if (available) { try { rounds = tripTeeSheet(values, basis, names, competitive); } catch { failed = true; } }
  return <TripAreaScreen title="Golf Schedule" onClose={onClose}>
      <ScrollView contentContainerStyle={styles.content}>
        {failed ? <Text style={styles.muted}>Golf schedule is unavailable right now. Close and try again.</Text> : !rounds.length ? <Text style={styles.muted}>No golf rounds scheduled yet.</Text> : rounds.map((round) => <GoldBox key={round.key} style={styles.card}>
          <Text style={styles.eyebrow}>ROUND {round.number} · {roundDay(round.date)}</Text>
          <Text style={styles.course}>{round.course}</Text>
          {competitive && <Text style={styles.format}>{round.format || "Format not set"}</Text>}
          <FadeLine style={styles.divider} />
          {!round.groups.length ? <Text style={styles.muted}>Tee times and groups have not been set.</Text> : round.groups.map((group, index) => <View key={index} style={styles.group}>
            <Text style={styles.time}>{group.time ? teeTimeLabel(group.time) : "Tee time TBD"}</Text>
            <View style={styles.players}>{group.players.length ? group.players.map((name, i) => <Text key={`${i}-${name}`} style={styles.player}>{name}</Text>) : <Text style={styles.muted}>Players not assigned</Text>}</View>
          </View>)}
        </GoldBox>)}
      </ScrollView>
  </TripAreaScreen>;
}
const styles = StyleSheet.create({
  page: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, zIndex: 10, elevation: 10, backgroundColor: colors.maroon900 }, header: { minHeight: 52, flexDirection: "row", alignItems: "center", paddingHorizontal: gutter },
  back: { width: 44, height: 44, justifyContent: "center" }, backText: { color: colors.cream, fontSize: 36 }, title: { color: colors.cream, fontFamily: fonts.bold, fontSize: 22 },
  content: { paddingHorizontal: gutter, paddingTop: 12, paddingBottom: 48, gap: 16 }, card: { padding: 16 },
  eyebrow: { color: colors.tripGold, fontFamily: fonts.capsSemibold, fontSize: 12, letterSpacing: 1 }, course: { color: colors.cream, fontFamily: fonts.bold, fontSize: 22, marginTop: 4 },
  format: { color: colors.tripGold, fontFamily: fonts.semibold, fontSize: 15 }, divider: { marginVertical: 14 },
  group: { flexDirection: "row", gap: 12, paddingVertical: 8 }, time: { width: 100, color: colors.tripGold, fontFamily: fonts.semibold, fontSize: 15 }, players: { flex: 1, gap: 2 }, player: { color: colors.cream, fontFamily: fonts.regular, fontSize: 16 }, muted: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 15 },
});
