import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { Avatar } from "~/components/Avatar.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";
import { apiGet } from "~/lib/api.ts";
import type { MyProfileReply, ProfileHistoryRound } from "~/lib/profileTypes.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

type TripPlayer = { name: string; photo?: string | null; tripId: string; total?: string; position?: string; onClose: () => void };
export function TripPlayerProfile({ name, photo, tripId, total, position, onClose }: TripPlayer) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [profile, setProfile] = useState<MyProfileReply["page"] | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void apiGet<MyProfileReply>("/api/app/profile").then((reply) => { if (!active) return; if (reply.ok && reply.data.page?.status === "ok") setProfile(reply.data.page); else setFailed(true); });
    return () => { active = false; };
  }, []);
  const data = profile?.status === "ok" ? profile.profile : null;
  const available = data?.rounds.status === "ok";
  const all: ProfileHistoryRound[] = data?.rounds.status === "ok" ? data.rounds.value : [];
  const rounds = all.filter((round) => round.source === "trip" && round.tripId === tripId);
  const card = rounds.find((round) => round.id === selected) ?? rounds[0];
  const avg = all.length ? (all.reduce((sum, round) => sum + round.total, 0) / all.length).toFixed(1) : "—";
  const low = all.length ? String(Math.min(...all.map((round) => round.total))) : "—";
  const holes = rounds.flatMap((round) => round.holes);
  const puttRounds = rounds.filter((round) => round.holes.length > 0 && round.holes.every((hole) => hole.putts !== null));
  const putts = puttRounds.length ? (puttRounds.reduce((sum, round) => sum + round.holes.reduce((n, hole) => n + (hole.putts ?? 0), 0), 0) / puttRounds.length).toFixed(1) : "—";
  const fairways = holes.filter((hole) => hole.par !== 3 && hole.fairway !== null), greens = holes.filter((hole) => hole.green !== null);
  const percent = (total: number, hits: number) => total ? `${Math.round(hits / total * 100)}%` : "—";
  const stats = [["Rounds", String(rounds.length)], ["Avg", rounds.length ? (rounds.reduce((n, round) => n + round.total, 0) / rounds.length).toFixed(1) : "—"], ["Putts", putts], ["FWY", percent(fairways.length, fairways.filter((h) => h.fairway === "center").length)], ["GIR", percent(greens.length, greens.filter((h) => h.green === "center").length)]];
  return <SlideUp onClose={onClose}>
    <SafeAreaView style={styles.page} edges={["bottom"]}>
      <View style={styles.close}><SheetClose onPress={onClose} /></View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.person}><Avatar name={name} photoUrl={photo} size={90} /><View style={styles.grow}><Text style={styles.name}>{name}</Text><View style={styles.metrics}>{[["Handicap", data?.modernStats?.handicapIndex?.toString() ?? "—"], ["Sc. Avg.", avg], ["Career Low", low]].map(([label,value]) => <View key={label} style={styles.metric}><Text style={styles.value}>{value}</Text><Text style={styles.label}>{label}</Text></View>)}</View></View></View>
        {failed || (data && !available) ? <Text style={styles.muted}>Your rounds are unavailable right now.</Text> : !data ? <Text style={styles.muted}>Loading your trip profile…</Text> : !rounds.length ? <Text style={styles.muted}>No saved rounds for this trip yet.</Text> : <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rounds}>{rounds.map((round) => <Pressable key={round.id} accessibilityRole="tab" accessibilityState={{ selected: card?.id === round.id }} onPress={() => setSelected(round.id)} style={[styles.pill, card?.id === round.id && styles.pillOn]}><Text style={styles.pillText}>{round.datePlayed.slice(0, 10)}</Text></Pressable>)}</ScrollView>
          {card && <><Scorecard round={card} /><View style={styles.metrics}><View style={styles.tile}><Text style={styles.label}>Round score</Text><Text style={styles.value}>{card.total}</Text></View><View style={styles.tile}><Text style={styles.label}>Overall total</Text><Text style={styles.value}>{total || "—"}</Text></View>{position && <View style={styles.tile}><Text style={styles.label}>Position</Text><Text style={styles.value}>{position}</Text></View>}</View></>}
          <Text style={styles.section}>This trip</Text><View style={styles.metrics}>{stats.map(([label,value]) => <View key={label} style={styles.tile}><Text style={styles.label}>{label}</Text><Text style={styles.value}>{value}</Text></View>)}</View>
        </>}
      </ScrollView>
    </SafeAreaView>
  </SlideUp>;
}
function Scorecard({ round }: { round: ProfileHistoryRound }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const groups = [round.holes.slice(0, 9), round.holes.slice(9, 18)].filter((nine) => nine.length);
  return <View><Text style={styles.section}>{round.course.name}</Text>{!groups.length ? <Text style={styles.muted}>No hole-by-hole scorecard available.</Text> : groups.map((nine, index) => <View key={index} style={styles.nine}>
    {(["HOLE", "PAR", "SCORE"] as const).map((row) => <View key={row} style={styles.scoreRow}><Text style={styles.rowLabel}>{row}</Text>{nine.map((hole) => <Text key={hole.number} style={styles.cell}>{row === "HOLE" ? hole.number : row === "PAR" ? hole.par : hole.strokes}</Text>)}</View>)}
  </View>)}</View>;
}
const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 }, close: { paddingHorizontal: gutter, paddingTop: 12, alignItems: "flex-end" }, content: { paddingHorizontal: gutter, paddingBottom: 48, gap: 20 },
  person: { flexDirection: "row", alignItems: "center", gap: 16 }, grow: { flex: 1, minWidth: 0 }, name: { color: colors.cream, fontFamily: fonts.bold, fontSize: 23 }, metrics: { flexDirection: "row", gap: 6, marginTop: 12 }, metric: { flex: 1, alignItems: "center" }, value: { color: colors.cream, fontFamily: fonts.bold, fontSize: 19 }, label: { color: colors.tripGold, fontFamily: fonts.semibold, fontSize: 11, textAlign: "center" },
  rounds: { gap: 8 }, pill: { paddingHorizontal: 18, paddingVertical: 9, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: 999 }, pillOn: { borderColor: colors.goldBright }, pillText: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 14 },
  section: { color: colors.tripGold, fontFamily: fonts.bold, fontSize: 18 }, nine: { marginTop: 14, gap: 8 }, scoreRow: { flexDirection: "row", alignItems: "center" }, rowLabel: { color: colors.wizardMuted, width: 50, fontFamily: fonts.semibold, fontSize: 11 }, cell: { flex: 1, textAlign: "center", color: colors.cream, fontFamily: fonts.semibold, fontSize: 13 }, tile: { flex: 1, alignItems: "center", borderWidth: 1, borderColor: colors.wizardLine, borderRadius: 12, paddingVertical: 8 }, muted: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 15 },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
