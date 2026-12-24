import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { Text } from "~/components/Text.tsx";
import { Avatar } from "~/components/Avatar.tsx";
import { toParLabel } from "@/lib/platform/liveRounds";
import type { DmRoundCard } from "@/lib/platform/roundSend";
import { colors, fonts, radius, withAlpha } from "~/lib/theme.ts";

/**
 * A round sent from the round sheet's paper plane (owner 2026-12-24): the golfer, the course, the score as
 * "38 (+2)" ("thru 9" while live), LIVE red or FINAL gold. Same size and frame as the invite card.
 * Tap: a live round opens it on their profile; a finished one opens their profile (no saved-round link yet).
 */
export function RoundCard({ card }: { card: DmRoundCard }) {
  const live = card.status === "live";
  const score = card.total === null ? "No scores yet" : `${card.total}${card.toPar === null ? "" : ` (${toParLabel(card.toPar)})`}${live && card.thru < 18 ? ` thru ${card.thru}` : ""}`;
  const open = card.player.username ? () => {
    const username = card.player.username!;
    if (live) router.push({ pathname: "/profile/[username]", params: { username, live: "1" } });
    else router.push({ pathname: "/profile/[username]", params: { username } });
  } : undefined;
  return (
    <Pressable accessibilityRole={open ? "button" : undefined} accessibilityLabel={`${card.player.name}'s round at ${card.course}, ${score}, ${live ? "live" : "final"}`}
      disabled={!open} onPress={open} style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}>
      <View style={styles.top}>
        <Avatar name={card.player.name} photoUrl={card.player.photoUrl} size={36} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.name} numberOfLines={1}>{card.player.name}</Text>
          <Text style={styles.course} numberOfLines={1}>{card.course}</Text>
        </View>
        <Text style={[styles.tag, live ? styles.live : styles.final]}>{live ? "LIVE" : "FINAL"}</Text>
      </View>
      <Text style={styles.score}>{score}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { width: "82%", gap: 8, padding: 14, borderRadius: radius.card, borderWidth: 1, borderColor: colors.goldBright, backgroundColor: withAlpha(colors.goldBright, 0.08) },
  top: { flexDirection: "row", alignItems: "center", gap: 10 },
  name: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  course: { fontFamily: fonts.regular, fontSize: 13, color: colors.searchFaint },
  tag: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1 },
  live: { color: colors.liveText },
  final: { color: colors.goldBright },
  score: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
});
