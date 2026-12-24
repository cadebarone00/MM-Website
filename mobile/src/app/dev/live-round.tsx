import { useEffect, useState } from "react";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { buildLiveRound, toParLabel, type LiveRoundKind } from "@/lib/platform/liveRounds";
import { withArticle } from "@/lib/notifications/friendRoundMoments";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { KINDS, MODES, sample, type Mode } from "~/lib/liveRoundSamples.ts";
import { SIM_PLAYER, startMockLiveRounds, stopMockLiveRounds, type SimAccess, type SimCommentsMix, type SimDay, type SimSheetState, type SimViewer } from "~/lib/mockLiveRoundServer.ts";
import type { EngagementSetting } from "@/lib/platform/liveRoundEngagement";
import { colors, fonts, withAlpha } from "~/lib/theme.ts";

/**
 * Dev only (Building blocks → Simulators → Live round simulator, project_specs.md "Live round sheet", owner 2026-12-07):
 * the REAL screens with made-up friends who are playing. It starts on a pretend lock screen with a "just teed off"
 * notification: tap it and the REAL profile opens with the live round sliding up, exactly like a real tap. SIM has the
 * round type, stage and sheet state, and opens the REAL Friends → Playing tab or the REAL profile. A pretend server in
 * the app (lib/mockLiveRoundServer.ts) answers only those screens' live round and profile calls while this is open.
 */
const ACCESS: [SimAccess, string][] = [["member", "I'm in it"], ["public", "Public"], ["link", "Link only"], ["private", "Private"]];
const ENGAGE: [EngagementSetting, string][] = [["everyone", "Everyone"], ["friends", "Friends only"], ["off", "Off"]];
const VIEWERS: [SimViewer, string][] = [["friend", "A friend"], ["stranger", "A stranger"], ["golfer", "The golfer"]];
const COMMENTS: [SimCommentsMix, string][] = [["tagged", "With holes"], ["pre", "With pre-round"], ["old", "Old (no holes)"], ["none", "None"]];
// The golfer's day (spec 2026-12-07 live final day status). Trip / Tourney show rounds 3 + 4 today.
const DAYS: [SimDay, string][] = [["one", "One round"], ["between", "Between rounds"], ["second", "Playing 2nd round"], ["done", "Done for the day"]];
// Round sheet top bar (owner 2026-12-23): Like + Follow Round counts, my taps, signed out, not switched on yet.
type SimCounts = "off" | "zero" | "some" | "lots";
// The paper plane's count (owner 2026-12-24): how many people the round was sent to.
type SimSends = 0 | 3 | 1200;
const SENDS: [SimSends, string][] = [[0, "Sent to no one"], [3, "Sent to 3"], [1200, "Sent to 1.2K"]];
const COUNTS: [SimCounts, string][] = [["some", "12 likes, 8 following"], ["zero", "None yet"], ["lots", "1.2K / 340"], ["off", "Not switched on"]];
const STATES: [SimSheetState, string][] = [["live", "Live"], ["refresh", "Can't refresh"], ["notLive", "After the day"], ["cantView", "Can't view"]];

export default function LiveRoundSimulator() {
  const [kind, setKind] = useState<LiveRoundKind>("play");
  const [mode, setMode] = useState<Mode>("mid");
  const [state, setState] = useState<SimSheetState>("live");
  const [friends, setFriends] = useState<0 | 2>(2);
  // Trip / Tourney / League: may I look inside the event? (member or Public = the event profile; otherwise just the round)
  const [access, setAccess] = useState<SimAccess>("member");
  // Reactions + comments (owner 2026-12-07): the golfer's setting and who I'm watching as.
  const [engage, setEngage] = useState<EngagementSetting>("everyone");
  const [viewer, setViewer] = useState<SimViewer>("friend");
  const [day, setDay] = useState<SimDay>("one");
  const [fakeFriends, setFakeFriends] = useState(true);
  // The round graph on the comments page (owner 2026-12-20): comments tagged with their holes, old untagged ones, none, or with pre-round ones.
  const [commentsMix, setCommentsMix] = useState<SimCommentsMix>("tagged");
  const [counts, setCounts] = useState<SimCounts>("some");
  const [liked, setLiked] = useState(false);
  const [following, setFollowing] = useState(false);
  const [signedIn, setSignedIn] = useState(true);
  const [sends, setSends] = useState<SimSends>(3);
  useEffect(() => {
    const n = counts === "zero" ? [0, 0] : counts === "lots" ? [1200, 340] : [12, 8];
    const social = counts === "off" ? "off" as const : { phase: mode === "final" ? "after" as const : "live" as const, signedIn, likes: n[0] + (liked ? 1 : 0), liked, follows: n[1] + (following ? 1 : 0), following, sends };
    startMockLiveRounds({ kind, mode, state, friends, access, engage, viewer, day, fakeFriends, commentsMix, social });
  }, [kind, mode, state, friends, access, engage, viewer, day, fakeFriends, commentsMix, counts, liked, following, signedIn, sends]);
  useEffect(() => () => stopMockLiveRounds(), []);

  const openProfile = (live: boolean) => router.push({ pathname: "/profile/[username]", params: { username: SIM_PLAYER.username, ...(live ? { live: "1" as const } : {}) } });
  const finished = mode === "final";
  // The finished notification's words, from the same sample round the sheet shows.
  const final = buildLiveRound(sample(kind, "final"));
  const carded = `${withArticle(final.holes.reduce((t, h) => t + (h.strokes ?? 0), 0))} (${toParLabel(final.toPar)})`;

  return (
    <SimulatorShell ownsSafeArea title="Live round simulator" background="#0b0b0f" controls={(
      <>
        <SimRow label="Round" items={KINDS} value={kind} onChange={setKind} />
        <SimRow label="Stage" items={MODES} value={mode} onChange={setMode} />
        <SimRow label="Today" items={DAYS} value={day} onChange={setDay} />
        <SimRow label="Event access" items={ACCESS} value={access} onChange={setAccess} />
        <SimRow label="Reactions & comments" items={ENGAGE} value={engage} onChange={setEngage} />
        <SimRow label="Comments" items={COMMENTS} value={commentsMix} onChange={setCommentsMix} />
        <SimRow label="Watching as" items={VIEWERS} value={viewer} onChange={setViewer} />
        <SimRow label="Sheet" items={STATES} value={state} onChange={setState} />
        <SimRow label="Likes & follows" items={COUNTS} value={counts} onChange={setCounts} />
        <SimRow label="I liked it" items={[[false, "No"], [true, "Yes"]]} value={liked} onChange={setLiked} />
        <SimRow label="I'm following" items={[[false, "No"], [true, "Yes"]]} value={following} onChange={setFollowing} />
        <SimRow label="Account" items={[[true, "Signed in"], [false, "Signed out"]]} value={signedIn} onChange={setSignedIn} />
        <SimRow label="Sent in Messages" items={SENDS} value={sends} onChange={setSends} />
        <SimRow label="Playing tab" items={[[2, "Two friends"], [0, "No one"]]} value={friends} onChange={setFriends} />
        <SimButton label="Open Friends → Playing" onPress={() => router.push({ pathname: "/profile/friends", params: { tab: "playing" } })} />
        <SimButton label="Open their profile" onPress={() => openProfile(false)} />
        <SimRow label="Friends list" items={[[true, "Made-up"], [false, "My real friends"]]} value={fakeFriends} onChange={setFakeFriends} />
        <SimButton label="Open Friends list" onPress={() => router.push({ pathname: "/profile/friends", params: { tab: "friends" } })} />
      </>
    )}>
      <View style={styles.lock}>
        <Text style={styles.date}>{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</Text>
        <Text style={styles.clock}>{new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M$/, "")}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={finished ? `${SIM_PLAYER.name} just carded ${carded}. Check out their round` : `${SIM_PLAYER.name} just teed off. Follow along`}
          onPress={() => openProfile(true)} style={({ pressed }) => [styles.notification, pressed && styles.pressed]}>
          <View style={styles.appIcon}><Text style={styles.appIconText}>B</Text></View>
          <View style={styles.text}>
            <View style={styles.titleRow}><Text style={styles.app}>BALATA</Text><Text style={styles.time}>now</Text></View>
            <Text style={styles.title}>{finished ? `${SIM_PLAYER.name} just carded ${carded}` : `${SIM_PLAYER.name} just teed off`}</Text>
            <Text style={styles.body}>{finished ? "Check out their round" : "Follow along"}</Text>
          </View>
        </Pressable>
        <Text style={styles.hint}>Tap the notification. Their profile opens and the live round slides up.{"\n"}SIM (top right) has the options and the Playing tab.</Text>
      </View>
    </SimulatorShell>
  );
}

const styles = StyleSheet.create({
  lock: { flex: 1, paddingHorizontal: 16, paddingTop: 72, alignItems: "center", backgroundColor: "#0b0b0f" },
  date: { fontFamily: fonts.semibold, fontSize: 18, color: withAlpha(colors.white, 0.85) },
  clock: { fontFamily: fonts.bold, fontSize: 84, lineHeight: 92, color: colors.white, marginBottom: 36 },
  notification: { alignSelf: "stretch", flexDirection: "row", gap: 10, padding: 12, borderRadius: 20, backgroundColor: "rgba(245,245,245,0.92)" },
  pressed: { opacity: 0.8 },
  appIcon: { width: 38, height: 38, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: colors.page },
  appIconText: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  text: { flex: 1 },
  titleRow: { flexDirection: "row", justifyContent: "space-between" },
  app: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.5, color: "#555555" },
  time: { fontSize: 12, color: "#555555" },
  title: { marginTop: 2, fontSize: 15, fontWeight: "600", color: "#111111" },
  body: { fontSize: 15, color: "#333333" },
  hint: { marginTop: 28, textAlign: "center", fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: withAlpha(colors.white, 0.6) },
});
