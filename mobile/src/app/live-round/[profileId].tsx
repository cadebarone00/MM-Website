import { useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { toParLabel, type LiveRound } from "@/lib/platform/liveRounds";
import { Avatar } from "~/components/Avatar.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { StateSlot } from "~/components/StateSlot.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { useWatchRound } from "~/lib/useWatchRound.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";

/**
 * A friend's live round (spec 2026-12-06 friends live rounds; approved layout): name + LIVE, course · tees · yards,
 * score to par with pace and thru, the event block for Trip / Tourney / League, the scorecard, then the stats they
 * track. Refreshes every few seconds; "Final" after they submit.
 */
export default function LiveRoundPage() {
  useLightStatusBar();
  const { profileId } = useLocalSearchParams<{ profileId: string }>();
  const state = useWatchRound(profileId);

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.gutter}><PageHeader title="Live round" back tone="dark" /></View>
      {state.status !== "live" ? (
        <StateSlot height={240} tone="dark" state={state.status === "loading" ? { kind: "loading" }
          : state.status === "not-live" ? { kind: "empty", message: "This round isn't live anymore." }
          : { kind: "error", message: state.message }} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {state.problem && <Text accessibilityRole="alert" style={styles.problem}>{state.problem}</Text>}
          <RoundView round={state.round} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

export function RoundView({ round }: { round: LiveRound }) {
  const live = round.status === "live";
  const where = [round.tee ? `${round.tee} tees` : null, round.totalYards ? `${round.totalYards.toLocaleString()} yds` : null].filter(Boolean).join(" · ");
  const extra = round.event?.extra;
  const stats = [
    round.stats.fairways ? `Fairways ${round.stats.fairways}` : null,
    round.stats.greens ? `Greens ${round.stats.greens}` : null,
    round.stats.putts !== null ? `Putts ${round.stats.putts}` : null,
  ].filter(Boolean) as string[];
  const hasYards = round.holes.some((h) => h.yards !== null);

  return (
    <>
      <View style={styles.who}>
        <Avatar name={round.player.name} photoUrl={round.player.photoUrl} size={48} />
        <Text style={styles.name} numberOfLines={1}>{round.player.name}</Text>
        <Text style={[styles.status, live && styles.live]}>{live ? "● LIVE" : "FINAL"}</Text>
      </View>
      <Text style={styles.course}>{round.course}</Text>
      {where ? <Text style={styles.muted}>{where}</Text> : null}

      <GoldBox style={styles.scoreBox}>
        <Text style={styles.toPar}>{toParLabel(round.toPar)}</Text>
        <View>
          <Text style={styles.scoreLine}>{round.thru === 0 ? "Teeing off" : live ? `Thru ${round.thru}` : `${round.holes.reduce((sum, h) => sum + (h.strokes ?? 0), 0)} strokes`}</Text>
          {live && round.pace !== null && <Text style={styles.muted}>{`${round.pace} pace`}</Text>}
          {live && round.currentHole && <Text style={styles.muted}>{`Now on ${round.currentHole.hole}${round.currentHole.yards ? ` · ${round.currentHole.yards}y` : ""}`}</Text>}
        </View>
      </GoldBox>

      {round.event && (
        <GoldBox style={styles.eventBox}>
          <Text style={styles.eventName}>{round.event.name}</Text>
          {extra?.kind === "trip" && (extra.match || extra.team) ? <Text style={styles.muted}>{[extra.team, extra.match].filter(Boolean).join(" · ")}</Text> : null}
          {(extra?.kind === "tourney" || extra?.kind === "league") && extra.place ? <Text style={styles.muted}>{`${extra.place} on the leaderboard`}</Text> : null}
        </GoldBox>
      )}

      <Text style={styles.heading}>Scorecard</Text>
      <View style={styles.card}>
        <View style={[styles.cardRow, styles.cardHead]}>
          <Text style={styles.cell}>Hole</Text><Text style={styles.cell}>Par</Text>{hasYards && <Text style={styles.cell}>Yds</Text>}<Text style={styles.cell}>Score</Text>
        </View>
        {round.holes.map((h) => {
          const diff = h.strokes === null ? null : h.strokes - h.par;
          return (
            <View key={h.hole} style={[styles.cardRow, round.currentHole?.hole === h.hole && styles.current]}>
              <Text style={styles.cell}>{h.hole}</Text>
              <Text style={styles.cell}>{h.par}</Text>
              {hasYards && <Text style={styles.cell}>{h.yards ?? "—"}</Text>}
              <Text style={[styles.cell, styles.bold, diff !== null && diff < 0 && styles.under]}>{h.strokes ?? "—"}</Text>
            </View>
          );
        })}
      </View>

      {stats.length > 0 && (
        <>
          <Text style={styles.heading}>Stats</Text>
          <Text style={styles.statsLine}>{stats.join("   ·   ")}</Text>
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  gutter: { paddingHorizontal: gutter },
  content: { paddingHorizontal: gutter, paddingBottom: 140 },
  problem: { marginTop: 8, fontFamily: fonts.semibold, fontSize: 13, color: colors.goldBright },
  who: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 12 },
  name: { flex: 1, fontFamily: fonts.bold, fontSize: 22, color: colors.searchInk },
  status: { fontFamily: fonts.capsBold, fontSize: 12, letterSpacing: 1, color: colors.searchMuted },
  live: { color: colors.goldBright },
  course: { marginTop: 12, fontFamily: fonts.bold, fontSize: 18, color: colors.searchInk },
  muted: { fontFamily: fonts.regular, fontSize: 14, color: colors.searchMuted },
  scoreBox: { marginTop: 14, padding: 16, flexDirection: "row", alignItems: "center", gap: 18 },
  toPar: { fontFamily: fonts.bold, fontSize: 40, color: colors.searchInk },
  scoreLine: { fontFamily: fonts.semibold, fontSize: 16, color: colors.searchInk },
  eventBox: { marginTop: 10, padding: 14, gap: 2 },
  eventName: { fontFamily: fonts.bold, fontSize: 16, color: colors.avatarGold },
  heading: { marginTop: 20, marginBottom: 6, fontFamily: fonts.bold, fontSize: 16, color: colors.searchInk },
  card: { borderTopWidth: 1, borderTopColor: colors.searchLine },
  cardRow: { flexDirection: "row", paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: colors.searchLine },
  cardHead: { paddingVertical: 6 },
  current: { backgroundColor: "rgba(227,194,127,0.12)" },
  cell: { flex: 1, textAlign: "center", fontFamily: fonts.regular, fontSize: 14, color: colors.searchInk },
  bold: { fontFamily: fonts.bold },
  under: { color: colors.goldBright },
  statsLine: { fontFamily: fonts.semibold, fontSize: 14, color: colors.searchInk },
});
