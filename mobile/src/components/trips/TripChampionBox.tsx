import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { fonts } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import type { ArrivalTeams } from "~/lib/tripArrival.ts";

/** Champions + final score (also Trip Home's golf box once the trip is over). */
export function ChampionBox({ champion, teams }: { champion: string; teams: ArrivalTeams | null }) {
  const colors = useTripColors();
  const corner = teams?.leader ?? "left";
  return (
    <LiftedBox glass glow={{ color: colors.avatarGold, corner }} outline="none" contentStyle={styles.champion}>
      <Text style={[styles.label, { color: colors.avatarGold }]}>CHAMPIONS</Text>
      <Text style={[styles.championName, { color: colors.cream }]} numberOfLines={1} adjustsFontSizeToFit>{champion}</Text>
      {teams && <View style={styles.finalScore}>
        <Text style={[styles.score, { color: colors.cream }]}>{teams.leader === "right" ? teams.right.points : teams.left.points}</Text>
        <Text style={[styles.score, { color: colors.boardInk }]}>{teams.leader === "right" ? teams.left.points : teams.right.points}</Text>
      </View>}
    </LiftedBox>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1.5 },
  champion: { alignItems: "center", gap: 2, paddingVertical: 18, paddingHorizontal: 16 },
  championName: { fontFamily: fonts.bold, fontSize: 26 },
  finalScore: { flexDirection: "row", alignItems: "baseline", gap: 14, marginTop: 4 },
  score: { fontFamily: fonts.bold, fontSize: 30, fontVariant: ["tabular-nums"] },
});
