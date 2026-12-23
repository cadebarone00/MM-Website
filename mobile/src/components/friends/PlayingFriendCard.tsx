import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { toParLabel, type LiveRoundCard } from "@/lib/platform/liveRounds";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { Avatar } from "~/components/Avatar.tsx";
import { colors, fonts, lift, radius } from "~/lib/theme.ts";

export function PlayingFriendCard({ friend, card, onPress, statusOutline = false, cardHeight }: { friend: { name: string; username: string | null; photoUrl: string | null; lastToPar?: number | null; lastStrokes?: number | null; lastCourse?: string | null }; card?: LiveRoundCard; onPress: () => void; statusOutline?: boolean; cardHeight?: number }) {
  const upcoming = !!card?.teeTime;
  const live = !upcoming && card?.status === "live";
  const hole = live ? card?.currentHole : null;
  const par = card?.currentHolePar != null ? `P${card.currentHolePar}` : null;
  const yards = hole?.yards != null ? `${hole.yards}` : null;
  const details = [par, yards].filter(Boolean).join(" ");
  const teeParts = card?.teeTime?.match(/^\s*(.*?)\s*(AM|PM)\s*$/i);
  const score = upcoming ? 0 : card?.toPar ?? friend.lastToPar;
  const strokes = card ? card.strokes : friend.lastStrokes;
  const scoreText = score == null ? "—" : !upcoming && !live && strokes ? `${strokes} (${toParLabel(score)})` : toParLabel(score);
  const panel = upcoming ? teeParts?.[1] ?? card?.teeTime ?? "—" : live ? String(hole?.hole ?? "—") : "F";
  const sub = upcoming ? teeParts?.[2]?.toUpperCase() ?? "" : "";
  const course = courseDisplayName(card?.course || friend.lastCourse);
  return <Pressable accessibilityRole="button" accessibilityLabel={`${friend.name}, ${upcoming ? `tee time ${card?.teeTime}` : live ? `hole ${panel}${details ? `, ${details}` : ""}` : "final"}, ${score == null ? "score unavailable" : scoreText}${course ? `, ${course}` : ""}`} onPress={onPress}>
    <LiftedBox outline="none" corner={8} style={styles.friendBox} contentStyle={[styles.playingFriend, cardHeight != null && { minHeight: cardHeight }]}>
      <View style={styles.playingHole}>
        <Text style={[styles.playingHoleNumber, upcoming ? styles.teeTime : styles.holeNudge]} numberOfLines={1} adjustsFontSizeToFit>{panel}</Text>
        {upcoming && !!sub && <Text style={[styles.playingHoleDetails, styles.teePeriod]} numberOfLines={1}>{sub}</Text>}
        {live && !!details && <View style={styles.holeDetailsRow}>{par && <Text style={styles.playingHoleDetails}>{par}</Text>}{yards && <Text style={styles.playingHoleDetails}>{yards}</Text>}</View>}
      </View>
      <View style={styles.playingPerson}>
        <View style={styles.playingIdentity}>
          <View style={styles.playingAvatar}><Avatar name={friend.name} photoUrl={friend.photoUrl} size={28} /></View>
          <View style={styles.playingNames}><Text style={styles.playingName} numberOfLines={1}>{friend.name}</Text>{friend.username ? <Text style={styles.playingUsername} numberOfLines={1}>@{friend.username}</Text> : null}</View>
        </View>
      </View>
      <Text style={[styles.playingScore, score != null && (score < 0 ? styles.scoreUnder : score === 0 ? styles.scoreEven : styles.scoreOver)]} numberOfLines={1}>{scoreText}</Text>
      {course ? <Text style={styles.playingCourse} numberOfLines={1}>{course}</Text> : null}
      {statusOutline && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius.chip, borderWidth: lift.goldWidth, borderColor: upcoming ? colors.white : live ? colors.liveRed : lift.goldLine }]} />}
    </LiftedBox>
  </Pressable>;
}


const styles = StyleSheet.create({
  friendBox: { marginTop: 8, marginHorizontal: -2 },
  playingFriend: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 8, paddingRight: 8 },
  playingHole: { width: 54, alignSelf: "stretch", alignItems: "center", justifyContent: "center", backgroundColor: colors.control, borderTopRightRadius: radius.chip, borderBottomRightRadius: radius.chip, paddingHorizontal: 3 },
  playingHoleNumber: { alignSelf: "stretch", textAlign: "center", color: colors.cream, fontFamily: fonts.bold, fontSize: 25, lineHeight: 28 },
  teeTime: { fontSize: 14, lineHeight: 18 },
  holeNudge: { top: 4 },
  playingHoleDetails: { textAlign: "center", color: colors.searchMuted, fontFamily: fonts.semibold, fontSize: 11 },
  teePeriod: { marginTop: -2 },
  holeDetailsRow: { alignSelf: "stretch", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 3, marginTop: -2 },
  playingPerson: { flex: 1, minWidth: 0, justifyContent: "center", transform: [{ translateY: -5 }] },
  playingIdentity: { flexDirection: "row", alignItems: "center", gap: 6 },
  playingAvatar: { transform: [{ translateY: -1 }] },
  playingNames: { flex: 1, minWidth: 0 },
  playingName: { color: colors.cream, fontFamily: fonts.bold, fontSize: 12, lineHeight: 14 },
  playingUsername: { color: colors.avatarGold, fontFamily: fonts.semibold, fontSize: 11, lineHeight: 13 },
  playingCourse: { position: "absolute", left: 62, right: 56, bottom: 2, color: colors.searchMuted, fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14 },
  playingScore: { right: 6, fontFamily: fonts.bold, fontSize: 22, minWidth: 40, textAlign: "right" },
  scoreUnder: { color: colors.scoreUnder },
  scoreEven: { color: colors.goldBright },
  scoreOver: { color: colors.white },
});
