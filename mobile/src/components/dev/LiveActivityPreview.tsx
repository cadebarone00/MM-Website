import { Image, Pressable, StyleSheet, View, type TextStyle } from "react-native";
import { Text } from "~/components/Text.tsx";
import { formatPoints, formatToPar, liveLeaderboard, LIVE_LOOKS, liveTeamText, matchMark, opponentLabel, pillStatus, resultTone, thruLabel } from "@/lib/notifications/format";
import { liveActivityState } from "@/lib/notifications/liveActivityState";
import type { LiveRoundActivity } from "@/lib/notifications/types";
import { colors, fonts, withAlpha } from "~/lib/theme.ts";

/**
 * Dev only: a DRAWING of the round's Live Activity — the Dynamic Island (compact, expanded, tiny circle) and the lock
 * screen card — the same look as the website's /dev → Notifications → Live Activity previews, in React Native, so the
 * Golf tab simulator can show it over the real screen. The real one is Swift (ActivityKit); see the spec
 * "Live Activity in Swift" in project_specs.md. Rules: lib/notifications/format.ts.
 */
const ICON = require("../../../assets/icon.png");
/** The card's colors (format.ts LIVE_LOOKS, same as the Swift widget): Balata by default, the Maroon Masters trip in MM colors. */
type Look = (typeof LIVE_LOOKS)["balata"];
const lookOf = (activity: LiveRoundActivity): Look => LIVE_LOOKS[activity.look ?? "balata"];
const parColor = (toPar: number, look: Look) => (toPar < 0 ? colors.scoreUnder : toPar === 0 ? look.gold : look.text);
const toneColor = (result: string, look: Look) => { const tone = resultTone(result); return tone === "win" ? look.gold : tone === "loss" ? "#9a9a9a" : look.text; };

export type IslandMode = "off" | "compact" | "expanded" | "tiny" | "lock";

/** The island over the phone's real camera cutout. Tap the compact pill to open it (like a long-press on the phone). */
export function DynamicIsland({ activity, nowLocal, mode, onPress }: { activity: LiveRoundActivity; nowLocal: string; mode: "compact" | "expanded" | "tiny"; onPress: () => void }) {
  if (mode === "tiny") return <Pressable accessibilityLabel="Dynamic Island, tiny circle" onPress={onPress} style={styles.tinyRow}>
    <View style={styles.tinyCamera} /><TinyCircle activity={activity} nowLocal={nowLocal} />
  </Pressable>;
  if (mode === "expanded") return <Pressable accessibilityLabel="Dynamic Island, expanded" onPress={onPress} style={styles.expanded}>
    <ActivityBody activity={activity} nowLocal={nowLocal} island />
  </Pressable>;
  return <Pressable accessibilityLabel="Dynamic Island, compact" onPress={onPress} style={styles.compact}><CompactInside activity={activity} nowLocal={nowLocal} /></Pressable>;
}

/** Left of the camera: team points (my team first), else my spot, else the logo. Right: my status for this step. */
export function CompactInside({ activity, nowLocal }: { activity: LiveRoundActivity; nowLocal: string }) {
  const status = pillStatus(activity, nowLocal);
  const mine = activity.leaderboard?.find((row) => row.me);
  const look = lookOf(activity);
  return <>
    <View style={styles.compactSide}>
      {activity.teams ? <>
        <Text style={[styles.compactPoints, { color: liveTeamText(activity.teams.mine.onDark, look.card) }]}>{activity.teams.mine.label ?? formatPoints(activity.teams.mine.points)}</Text>
        <Text style={[styles.compactPoints, { color: liveTeamText(activity.teams.other.onDark, look.card) }]}>{activity.teams.other.label ?? formatPoints(activity.teams.other.points)}</Text>
      </> : mine ? <View style={[styles.rank, styles.rankIsland, { borderColor: look.gold }]}><Text style={[styles.rankText, { color: colors.white }]}>{mine.position}</Text></View>
        : <Image source={ICON} style={styles.logo} />}
    </View>
    <View style={styles.compactSide}>
      {status.kind === "countdown" && <><Text style={styles.compactBig}>{status.minutes}</Text><Text style={styles.compactSmall}>{status.clock}</Text></>}
      {status.kind === "live" && <>{!activity.sharedBall && <Text style={[styles.compactBig, { color: parColor(activity.toPar, look) }]}>{status.toPar}</Text>}{status.mark && <Arrow mark={status.mark} style={styles.compactBig} gold={look.gold} />}<Text style={styles.compactSmall}>{thruLabel(activity) === "F" ? "F" : status.thru}</Text></>}
      {status.kind === "next" && <><Text style={styles.compactSmall}>Next</Text><Text style={styles.compactBig}>{status.clock}</Text></>}
      {status.kind === "result" && <Text style={[styles.compactBig, { color: toneColor(status.result, look) }]}>{status.result}</Text>}
    </View>
  </>;
}

/** When another app's Live Activity is also running: about 3 characters in a circle. */
export function TinyCircle({ activity, nowLocal }: { activity: LiveRoundActivity; nowLocal: string }) {
  const status = pillStatus(activity, nowLocal);
  const look = lookOf(activity);
  return <View style={styles.tiny}><Text style={[styles.tinyText, { color: look.gold }, status.kind === "result" && { color: toneColor(status.result, look) }]} numberOfLines={1} adjustsFontSizeToFit>{status.tiny}</Text></View>;
}

/** A locked iPhone: date, clock and the Live Activity card. Tap anywhere to unlock (close). */
export function LockScreen({ activity, nowLocal, onClose }: { activity: LiveRoundActivity; nowLocal: string; onClose: () => void }) {
  const date = new Date(`${nowLocal}:00Z`);
  const clock = `${date.getUTCHours() % 12 || 12}:${String(date.getUTCMinutes()).padStart(2, "0")}`;
  const day = date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
  return <Pressable accessibilityLabel="Locked iPhone preview. Tap to close." onPress={onClose} style={styles.lock}>
    <Text style={styles.lockIcon}>🔒</Text>
    <Text style={styles.lockDate}>{day}</Text>
    <Text style={styles.lockClock}>{clock}</Text>
    <View style={styles.lockCard}><ActivityBody activity={activity} nowLocal={nowLocal} /></View>
    <Text style={styles.lockHint}>Tap to close</Text>
  </Pressable>;
}

/** The card: teams (Both, Team) · 3-row leaderboard (Both, Individual) · my status pill (always). */
export function ActivityBody({ activity, nowLocal, island = false }: { activity: LiveRoundActivity; nowLocal: string; island?: boolean }) {
  const board = liveLeaderboard(activity.leaderboard ?? []);
  const header = !activity.teams;
  const look = lookOf(activity);
  return <View style={island ? undefined : [styles.card, { backgroundColor: look.card }]}>
    {header && <View style={styles.roundLine}><Image source={ICON} style={styles.roundIcon} /><Text style={[styles.roundName, { color: look.text }]} numberOfLines={1}>{activity.groupName}</Text></View>}
    {activity.teams && <View style={styles.teams}>
      {[activity.teams.mine, activity.teams.other].map((team, index) => <View key={index} style={[styles.team, index === 1 && styles.teamRight, !board.rows.length && styles.teamBig]}>
        <Text style={[styles.teamName, { color: liveTeamText(team.onDark, look.card) }, !board.rows.length && { fontSize: 15 }]} numberOfLines={1}>{team.name}</Text>
        <Text style={[styles.teamPoints, { color: liveTeamText(team.onDark, look.card) }, !board.rows.length && { fontSize: 26 }]}>{team.label ?? formatPoints(team.points)}</Text>
      </View>)}
    </View>}
    {board.rows.length > 0 && <View style={styles.board}>
      {board.rows.map((row) => <View key={row.name} style={styles.boardRow}>
        <View style={[styles.rank, { backgroundColor: look.badgeFill }, row.me && styles.rankMe, row.me && { borderColor: look.gold }]}><Text style={[styles.rankText, { color: look.badgeText }, row.me && { color: look.text }, row.me && styles.rankTextMe]}>{row.position}</Text></View>
        <Text style={[styles.boardName, { color: look.text }]} numberOfLines={1}>{row.name}</Text>
        <Text style={[styles.boardScore, { color: row.label ? look.text : parColor(row.toPar, look) }]}>{row.label ?? formatToPar(row.toPar)}</Text>
      </View>)}
    </View>}
    <StatusPill activity={activity} nowLocal={nowLocal} />
  </View>;
}

/**
 * The small tile (CarPlay Dashboard, Apple Watch; owner 2026-12-31): the teams on top (no teams: the trip's name and my
 * leaderboard spot), then one black line with the real one's own words (liveActivityState carLeft / carRight).
 */
export function CarTile({ activity, nowLocal }: { activity: LiveRoundActivity; nowLocal: string }) {
  const look = lookOf(activity);
  const state = liveActivityState(activity, nowLocal);
  const tone = (c: string) => (c === "gold" ? look.gold : c === "red" ? colors.scoreUnder : c === "gray" ? "#9a9a9a" : look.text);
  const line = (segs: typeof state.carLeft) => segs.map((seg, index) => <Text key={index} style={[seg.b && styles.pillBold, seg.s && styles.carSmall, { color: tone(seg.c), opacity: seg.c === "dim" ? 0.85 : seg.c === "faint" ? 0.65 : 1 }]}>{seg.t}</Text>);
  const mine = activity.leaderboard?.find((row) => row.me);
  return <View style={[styles.carTile, { backgroundColor: look.card }]}>
    {activity.teams ? <View style={styles.teams}>
      {[activity.teams.mine, activity.teams.other].map((team, index) => <View key={index} style={[styles.team, index === 1 && styles.teamRight]}>
        <Text style={[styles.teamName, { color: liveTeamText(team.onDark, look.card) }]} numberOfLines={1}>{team.name}</Text>
        <Text style={[styles.teamPoints, { color: liveTeamText(team.onDark, look.card) }]}>{team.label ?? formatPoints(team.points)}</Text>
      </View>)}
    </View> : <View style={styles.carHead}>
      <Text style={[styles.roundName, { color: look.text, fontSize: 14 }]} numberOfLines={1}>{activity.groupName}</Text>
      {mine && <View style={[styles.rank, styles.rankIsland, { borderColor: look.gold }]}><Text style={[styles.rankText, { color: look.text }]}>{mine.position}</Text></View>}
    </View>}
    <View style={[styles.pill, styles.carPill, { borderColor: look.gold }]}>
      <Text style={[styles.carText, { flexShrink: 1 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{line(state.carLeft)}</Text>
      <Text style={[styles.carText, { flexShrink: 1, textAlign: "right" }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{line(state.carRight)}</Text>
    </View>
  </View>;
}

/** My round, by step: popped up → tee time + opponent; live → match, score, thru; over → result + next tee; final → result. */
function StatusPill({ activity, nowLocal }: { activity: LiveRoundActivity; nowLocal: string }) {
  const status = pillStatus(activity, nowLocal);
  const look = lookOf(activity);
  const opponent = activity.match ? opponentLabel(activity.match.opponents) : "";
  const vs = opponent ? ` vs ${opponent}` : "";
  const bold = [styles.pillBold, { color: look.text }];
  const score = <Text style={[styles.pillBold, { color: parColor(activity.toPar, look) }]}>{formatToPar(activity.toPar)}</Text>;
  // "+2 Thru 15": the word Thru is smaller and tight to its number, so the score and the hole read as two things
  // without a separator (owner 2026-12-31).   = a thin space.
  const label = thruLabel(activity);
  const thru: React.ReactNode = label === "F" ? "Final" : label.startsWith("Thru ") ? <><Text style={styles.pillSmall}>Thru</Text>{` ${label.slice(5)}`}</> : label;
  // Tee times read "2:24 PM" then the course (owner 2026-12-31). teeTime is trip-local "YYYY-MM-DDTHH:mm".
  const meridiem = activity.teeTime ? (Number(activity.teeTime.slice(11, 13)) >= 12 ? " PM" : " AM") : "";
  let left: React.ReactNode = null;
  let right: React.ReactNode = null;
  if (status.kind === "countdown") {
    left = <>Tee <Text style={bold}>{status.clock}{meridiem}</Text>{opponent ? vs : ` ${activity.course}`}</>;
    right = <Text style={bold}>{status.minutes}</Text>;
  } else if (status.kind === "live" && activity.suspended) {
    left = <Text style={{ color: look.gold }}>Suspended: <Text style={[styles.pillBold, { color: look.gold }]}>{activity.suspended}</Text></Text>;
    right = activity.sharedBall ? thru : <>{score} {thru}</>;
  } else if (status.kind === "live") {
    left = activity.match ? <>{status.mark && <Arrow mark={status.mark} style={styles.pillBold} gold={look.gold} />}{vs}</> : `Round ${activity.round} ${activity.course}`;
    right = activity.sharedBall ? thru : <>{score} {thru}</>;
  } else if (status.kind === "next") {
    left = activity.result ? <><Text style={[styles.pillBold, { color: toneColor(activity.result, look) }]}>{activity.result}</Text>{vs}</> : <>Round {activity.round} {score}</>;
    right = <><Text style={bold}>{status.clock}{meridiem}</Text>{activity.nextCourse ? ` ${activity.nextCourse}` : ""}</>;
  } else {
    left = <><Text style={[styles.pillBold, { color: toneColor(status.result, look) }]}>{status.result}</Text>{vs}</>;
    right = "Final";
  }
  return <View style={[styles.pill, { borderColor: look.gold }]}>
    <Text style={[styles.pillText, { color: look.text, opacity: 0.85, flexShrink: 1 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{left}</Text>
    <Text style={[styles.pillText, { color: look.text, opacity: 0.85, flexShrink: 1, textAlign: "right" }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{right}</Text>
  </View>;
}

/** "3▲" = 3 up, "2▼" = 2 down, "AS" = all square; gold. */
function Arrow({ mark, style, gold }: { mark: NonNullable<ReturnType<typeof matchMark>>; style: TextStyle; gold: string }) {
  return <Text style={[style, { color: gold }]}>{mark.direction === "even" ? "AS" : `${mark.holes}${mark.direction === "up" ? "▲" : "▼"}`}</Text>;
}

const styles = StyleSheet.create({
  compact: { position: "absolute", top: 11, alignSelf: "center", width: 300, height: 37, borderRadius: 20, backgroundColor: colors.black, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, zIndex: 20 },
  compactSide: { flexDirection: "row", alignItems: "center", gap: 7 },
  compactPoints: { fontFamily: fonts.bold, fontSize: 16 },
  compactBig: { fontFamily: fonts.bold, fontSize: 15, color: colors.white },
  compactSmall: { fontFamily: fonts.semibold, fontSize: 13, color: withAlpha(colors.white, 0.65) },
  logo: { width: 22, height: 22, borderRadius: 6 },
  tinyRow: { position: "absolute", top: 11, alignSelf: "center", flexDirection: "row", gap: 8, zIndex: 20 },
  tinyCamera: { width: 126, height: 37, borderRadius: 20, backgroundColor: colors.black },
  tiny: { width: 37, height: 37, borderRadius: 19, backgroundColor: colors.black, alignItems: "center", justifyContent: "center", paddingHorizontal: 3 },
  tinyText: { fontFamily: fonts.bold, fontSize: 12 },
  expanded: { position: "absolute", top: 11, left: 10, right: 10, maxWidth: 372, alignSelf: "center", paddingTop: 50, paddingHorizontal: 16, paddingBottom: 16, borderRadius: 44, backgroundColor: colors.black, zIndex: 20 },
  lock: { ...StyleSheet.absoluteFill, zIndex: 30, backgroundColor: colors.boardBottom, alignItems: "center", paddingTop: 70, paddingHorizontal: 12 },
  lockIcon: { fontSize: 16, color: colors.white },
  lockDate: { marginTop: 6, fontSize: 19, fontWeight: "600", color: withAlpha(colors.white, 0.9) },
  lockClock: { fontSize: 88, fontWeight: "700", color: withAlpha(colors.white, 0.95), lineHeight: 96 },
  lockCard: { alignSelf: "stretch", marginTop: 24 },
  lockHint: { position: "absolute", bottom: 40, fontSize: 13, color: withAlpha(colors.white, 0.5) },
  card: { maxHeight: 160, padding: 10, borderRadius: 22, overflow: "hidden" },
  roundLine: { flexDirection: "row", alignItems: "center", gap: 8, height: 30 },
  roundIcon: { width: 24, height: 24, borderRadius: 6 },
  roundName: { fontFamily: fonts.bold, fontSize: 15, color: colors.white, flexShrink: 1 },
  teams: { flexDirection: "row", gap: 6 },
  team: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6, height: 30, paddingLeft: 2, paddingRight: 10 },
  teamRight: { flexDirection: "row-reverse", paddingLeft: 10, paddingRight: 2 },
  teamBig: { height: 50 },
  teamName: { fontFamily: fonts.bold, fontSize: 13, flexShrink: 1 },
  teamPoints: { fontFamily: fonts.bold, fontSize: 19 },
  board: { marginTop: 3, gap: 2 },
  boardRow: { flexDirection: "row", alignItems: "center", gap: 8, height: 20 },
  rank: { width: 19, height: 15, borderRadius: 4, backgroundColor: colors.cream, alignItems: "center", justifyContent: "center" },
  rankMe: { backgroundColor: colors.black, borderWidth: 1, borderColor: withAlpha(colors.avatarGold, 0.55) },
  rankIsland: { width: 22, height: 19, backgroundColor: colors.black, borderWidth: 1, borderColor: withAlpha(colors.avatarGold, 0.75) },
  rankText: { fontFamily: fonts.bold, fontSize: 10, color: colors.ink },
  // My row's badge has a 1px outline, which pushes the number down: lift it back to the middle (owner 2026-12-31).
  rankTextMe: { transform: [{ translateY: -1 }] },
  boardName: { flex: 1, fontFamily: fonts.bold, fontSize: 12, color: colors.white },
  boardScore: { fontFamily: fonts.bold, fontSize: 13 },
  pill: { marginTop: 6, height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: colors.black, borderWidth: 1, borderColor: withAlpha(colors.avatarGold, 0.45), flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  pillText: { fontFamily: fonts.semibold, fontSize: 14, color: withAlpha(colors.white, 0.85) },
  pillBold: { fontFamily: fonts.bold, color: colors.white },
  pillSmall: { fontSize: 11 },
  carTile: { width: 250, padding: 8, borderRadius: 16, gap: 6 },
  carHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, height: 30 },
  carPill: { marginTop: 0, height: 28, paddingHorizontal: 10 },
  carText: { fontFamily: fonts.semibold, fontSize: 13 },
  carSmall: { fontSize: 10 },
});
