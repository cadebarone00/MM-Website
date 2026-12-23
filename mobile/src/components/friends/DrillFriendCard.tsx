import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import type { LiveDrillCard } from "@/lib/platform/liveDrills";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { Medal } from "~/components/DrillMedal.tsx";
import { aroundWorldResult } from "~/lib/aroundWorld.ts";
import { Avatar } from "~/components/Avatar.tsx";
import { colors, fonts, lift, radius } from "~/lib/theme.ts";

/**
 * A friend doing a drill (spec 2026-12-12 live drills): the live player card without the left hole box. Picture + name on
 * the left with the drill name under, the drill score on the right (— until the drill's scoring is built). Red outline
 * while live, gold once finished.
 */
export function DrillFriendCard({ card, onPress, statusOutline = true }: { card: LiveDrillCard; onPress: () => void; statusOutline?: boolean }) {
  const live = card.status === "live";
  const score = card.score ?? "—";
  return <Pressable accessibilityRole="button" accessibilityLabel={`${card.player.name}, ${live ? "doing" : "finished"} ${card.drillName}, score ${card.score ?? "not yet"}`} onPress={onPress}>
    <LiftedBox outline="none" corner={8} style={styles.box} contentStyle={styles.inside}>
      <Avatar name={card.player.name} photoUrl={card.player.photoUrl} size={36} />
      <View style={styles.names}>
        <Text style={styles.name} numberOfLines={1}>{card.player.name}</Text>
        <Text style={styles.drill} numberOfLines={1}>{card.drillName}</Text><Text style={styles.type} numberOfLines={1}>{card.section ?? "Drill"}</Text>
      </View>
      <View style={styles.medalGroup}>{card.difficulty && <View style={styles.pill}><Text style={styles.pillText}>{card.difficulty}</Text></View>}<Medal medal={card.bestScore == null ? "No medal" : aroundWorldResult(card.bestScore / 10)?.medal ?? "No medal"} width={42} /></View>
      {statusOutline && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius.chip, borderWidth: lift.goldWidth, borderColor: live ? colors.liveRed : lift.goldLine }]} />}
    </LiftedBox>
  </Pressable>;
}

const styles = StyleSheet.create({
  box: { marginTop: 8, marginHorizontal: -2 },
  inside: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 10, paddingLeft: 12, paddingRight: 14 },
  names: { flex: 1, minWidth: 0 },
  name: { color: colors.cream, fontFamily: fonts.bold, fontSize: 14, lineHeight: 17 },
  drill: { color: colors.avatarGold, fontFamily: fonts.semibold, fontSize: 12, lineHeight: 15 },
  type: { color: colors.searchMuted, fontFamily: fonts.regular, fontSize: 13, lineHeight: 15 },
  medalGroup: { flexDirection: "row", alignItems: "flex-start", gap: 4 },
  pill: { borderWidth: 1, borderColor: colors.wizardLine, borderRadius: radius.chip, paddingHorizontal: 5 },
  pillText: { fontFamily: fonts.semibold, color: colors.goldBright, fontSize: 11, lineHeight: 14, transform: [{ translateY: 1 }] },
  score: { minWidth: 40, textAlign: "right", color: colors.cream, fontFamily: fonts.bold, fontSize: 22 },
});
