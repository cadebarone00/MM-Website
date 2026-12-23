import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { toParLabel, type LiveRoundCard } from "@/lib/platform/liveRounds";
import { dayLine } from "@/lib/platform/liveRoundDay";
import { Avatar } from "~/components/Avatar.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { colors, fonts } from "~/lib/theme.ts";

/**
 * One friend on the course (Friends → Playing; spec 2026-12-06 friends live rounds). Approved layout:
 *   (CB) Cade Barone            ● LIVE
 *   Pebble Beach · Blue tees
 *   +3  thru 11        Now on: 12 · 390y
 * Trip / Tourney / League rounds add the event's name. Tap → their live round page.
 */
export function PlayingCard({ card, onPress }: { card: LiveRoundCard; onPress: () => void }) {
  const live = card.status === "live";
  // Between two rounds the same day they stay red LIVE (spec 2026-12-07 live final day status).
  const red = card.day ? card.day.state !== "final" : live;
  const today = dayLine(card.day);
  const where = [courseDisplayName(card.course), card.tee ? `${card.tee} tees` : null].filter(Boolean).join(" · ");
  const now = card.currentHole ? `Now on: ${card.currentHole.hole}${card.currentHole.yards ? ` · ${card.currentHole.yards}y` : ""}` : null;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${card.player.name}, ${live ? "playing now" : today ?? "final"}, ${toParLabel(card.toPar)} thru ${card.thru}`} onPress={onPress}>
      <GoldBox style={styles.card}>
        <View style={styles.row}>
          <Avatar name={card.player.name} photoUrl={card.player.photoUrl} size={36} />
          <Text style={styles.name} numberOfLines={1}>{card.player.name}</Text>
          <Text style={[styles.status, red && styles.live]}>{red ? "● LIVE" : "FINAL"}</Text>
        </View>
        {card.eventName && <Text style={styles.event} numberOfLines={1}>{card.eventName}</Text>}
        <Text style={styles.where} numberOfLines={1}>{where}</Text>
        <View style={styles.row}>
          <Text style={styles.score}>{toParLabel(card.toPar)}</Text>
          <Text style={styles.thru} numberOfLines={1}>{today ?? (card.thru === 0 ? "Teeing off" : `thru ${card.thru}`)}</Text>
          {live && now && <Text style={styles.now}>{now}</Text>}
        </View>
      </GoldBox>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, gap: 6, marginTop: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  name: { flex: 1, fontFamily: fonts.bold, fontSize: 17, color: colors.searchInk },
  status: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: colors.searchMuted },
  live: { color: colors.goldBright },
  event: { fontFamily: fonts.semibold, fontSize: 14, color: colors.avatarGold },
  where: { fontFamily: fonts.regular, fontSize: 14, color: colors.searchMuted },
  score: { fontFamily: fonts.bold, fontSize: 22, color: colors.searchInk },
  thru: { fontFamily: fonts.semibold, fontSize: 14, color: colors.searchInk },
  now: { marginLeft: "auto", fontFamily: fonts.semibold, fontSize: 14, color: colors.searchMuted },
});
