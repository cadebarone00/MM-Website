import { Pressable, StyleSheet, Text, View } from "react-native";
import type { LiveDrillCard } from "@/lib/platform/liveDrills";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { Avatar } from "~/components/Avatar.tsx";
import { colors, fonts, lift } from "~/lib/theme.ts";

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
        <Text style={styles.drill} numberOfLines={1}>{card.drillName}</Text>
      </View>
      <Text style={styles.score} numberOfLines={1}>{score}</Text>
      {statusOutline && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 8, borderWidth: lift.goldWidth, borderColor: live ? colors.liveRed : lift.goldLine }]} />}
    </LiftedBox>
  </Pressable>;
}

const styles = StyleSheet.create({
  box: { marginTop: 8, marginHorizontal: -2 },
  inside: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 10, paddingLeft: 12, paddingRight: 14 },
  names: { flex: 1, minWidth: 0 },
  name: { color: colors.cream, fontFamily: fonts.bold, fontSize: 14, lineHeight: 17 },
  drill: { color: colors.avatarGold, fontFamily: fonts.semibold, fontSize: 12, lineHeight: 15 },
  score: { minWidth: 40, textAlign: "right", color: colors.cream, fontFamily: fonts.bold, fontSize: 22 },
});
