import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { ActivityBody, CarTile, CompactInside, TinyCircle } from "~/components/dev/LiveActivityPreview.tsx";
import { endLiveActivities, liveActivitySupported, startLiveActivity } from "~/lib/liveActivity.ts";
import { setSimulatorOwnsIsland } from "~/lib/liveActivityNudge.ts";
import { SAMPLE_BY_TYPE, SAMPLE_LIVE_TOP3, SAMPLE_LOCAL_NOW, SAMPLE_LOST, SAMPLE_PAIRS, SAMPLE_TEAM_STEPS } from "@/lib/dev/sampleNotifications";
import type { LiveRoundActivity } from "@/lib/notifications/types";
import { courseDisplayName } from "@/lib/platform/courseShortName";
import { colors, fonts, gutter, lift, radius } from "~/lib/theme.ts";

/**
 * Dev only (Profile → Building blocks → Live Activity designs, owner 2026-12-31): every Live Activity on one page, to
 * design them on the phone. Each sample shows the lock screen card, the Dynamic Island (pill, long-press, tiny circle)
 * and the small tile CarPlay and Apple Watch show.
 * These are DRAWINGS (components/dev/LiveActivityPreview.tsx); "Show the real one" puts that sample on the real lock
 * screen through the Swift widget, to compare. Sample data only: nothing is saved, no round is touched.
 */
const PLAY: LiveRoundActivity = {
  groupId: "play-sample", groupName: "Play Round", round: 1, course: "Pebble Beach", playerName: "Cade Barone", toPar: 1, thru: 7, holes: 18,
  position: null, match: null, leaderboard: [], teams: null, state: "live", teeTime: null, result: null, updatedAt: "2026-10-16T21:39:00.000Z",
};

const LONG_COURSE = courseDisplayName("Mission Hills CC Dinah Shore Tournament");

const GROUPS:[string, [string, LiveRoundActivity][]][] = [
  ["Trip · teams + leaderboard", [
    ["Before the round (13 min to tee)", SAMPLE_TEAM_STEPS.pre],
    ["Live, I'm 6th", SAMPLE_TEAM_STEPS.live],
    ["Live, I'm 2nd", SAMPLE_LIVE_TOP3],
    ["Live, pairs match", SAMPLE_PAIRS.live],
    ["Play suspended", { ...SAMPLE_TEAM_STEPS.live, suspended: "Rain delay" }],
    ["Round over, next tee time", SAMPLE_TEAM_STEPS.over],
    ["After the last round, won", SAMPLE_TEAM_STEPS.final],
    ["After the last round, lost", SAMPLE_LOST],
  ]],
  ["Trip · other competition types", [
    ["Individual only, live", SAMPLE_BY_TYPE.individual],
    ["Team only, live", SAMPLE_BY_TYPE.team],
    ["No competition, live", SAMPLE_BY_TYPE.none],
  ]],
  // Owner 2026-12-31: Stableford shows points, a trip won by strokes shows each team's total to par, alternate shot has no score of my own.
  ["Other scoring", [
    ["Stableford board (points)", { ...SAMPLE_TEAM_STEPS.live, leaderboard: SAMPLE_TEAM_STEPS.live.leaderboard?.map((row, i) => ({ ...row, label: String(72 - i * 3) })) }],
    ["Team won by strokes (total to par)", { ...SAMPLE_TEAM_STEPS.live, match: null, teams: SAMPLE_TEAM_STEPS.live.teams && { mine: { ...SAMPLE_TEAM_STEPS.live.teams.mine, label: "+6" }, other: { ...SAMPLE_TEAM_STEPS.live.teams.other, label: "-2" } } }],
    ["Alternate shot (no score of my own)", { ...SAMPLE_PAIRS.live, sharedBall: true, toPar: 0 }],
    ["Withdrawn + no score yet", { ...SAMPLE_BY_TYPE.individual, leaderboard: [{ position: "1", name: "Cade Barone", toPar: -3, me: true }, { position: "—", name: "Jake Parker", toPar: 0, me: false, label: "—" }, { position: "WD", name: "Mike Chen", toPar: 0, me: false, label: "WD" }] }],
  ]],
  // What the app's short-name rule (lib/platform/courseShortName.ts) makes of a long course name, in the tightest spots.
  ["Long course name", [
    ["Before the round, no match", { ...SAMPLE_BY_TYPE.none, state: "pre", toPar: 0, thru: 0, teeTime: "2026-10-16T14:24", course: LONG_COURSE }],
    ["Live, no match", { ...SAMPLE_BY_TYPE.none, course: LONG_COURSE }],
    ["Round over, next course", { ...SAMPLE_TEAM_STEPS.over, nextCourse: LONG_COURSE }],
  ]],
  ["Play round", [
    ["Scheduled, 13 min to tee", { ...PLAY, state: "pre", toPar: 0, thru: 0, teeTime: "2026-10-16T14:24" }],
    ["Live", PLAY],
    ["Under par", { ...PLAY, toPar: -2, thru: 12 }],
    ["Final (60 min after submit)", { ...PLAY, state: "final", toPar: 4, thru: 18 }],
  ]],
];

type LookPick = "balata" | "maroonMasters";

export default function LiveActivityDesigns() {
  const [look, setLook] = useState<LookPick>("balata");
  const [real, setReal] = useState<string | null>(null);
  const [note, setNote] = useState("");
  // Leaving the page: the sample comes off the lock screen and the real round gets the island back.
  useEffect(() => () => { void endLiveActivities().catch(() => undefined); setSimulatorOwnsIsland(false); }, []);

  const showReal = async (label: string, activity: LiveRoundActivity) => {
    if (!liveActivitySupported()) return setNote("This iPhone can't show it: needs iOS 17.2+, Live Activities on in Settings → Balata, and a real build (not Expo Go).");
    try {
      setSimulatorOwnsIsland(true); // my real round waits until End
      await endLiveActivities();
      await startLiveActivity(activity, SAMPLE_LOCAL_NOW);
      setReal(label);
      setNote("Started. Lock the phone or go home to see it.");
    } catch (error) { setSimulatorOwnsIsland(false); setReal(null); setNote(error instanceof Error ? error.message : "Couldn't start it."); }
  };
  const endReal = async () => { await endLiveActivities().catch(() => undefined); setSimulatorOwnsIsland(false); setReal(null); setNote("Ended."); };

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.header}><PageHeader title="Live Activity designs" back tone="dark" /></View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.note}>Drawings of every Live Activity. Tap "Show the real one" to put a sample on your real lock screen and compare.</Text>
        <View style={styles.choices}>
          {([["balata", "Balata"], ["maroonMasters", "Maroon Masters"]] as const).map(([value, text]) => (
            <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: look === value }} onPress={() => setLook(value)} style={[styles.choice, look === value && styles.choiceOn]}>
              <Text style={[styles.choiceText, look === value && styles.choiceTextOn]}>{text}</Text>
            </Pressable>
          ))}
        </View>
        {!!note && <Text style={styles.status}>{note}</Text>}
        {real && <Pressable accessibilityRole="button" onPress={endReal} style={styles.end}><Text style={styles.endText}>End the real one ({real})</Text></Pressable>}

        {GROUPS.map(([title, samples]) => (
          <View key={title}>
            <Text style={styles.heading}>{title}</Text>
            {samples.map(([label, sample]) => {
              const activity = { ...sample, look };
              return (
                <View key={label} style={styles.sample}>
                  <Text style={styles.label}>{label}</Text>
                  <View style={styles.wallpaper}><ActivityBody activity={activity} nowLocal={SAMPLE_LOCAL_NOW} /></View>
                  <View style={styles.islands}>
                    <View style={styles.compact}><CompactInside activity={activity} nowLocal={SAMPLE_LOCAL_NOW} /></View>
                    <TinyCircle activity={activity} nowLocal={SAMPLE_LOCAL_NOW} />
                  </View>
                  <View style={styles.expanded}><ActivityBody activity={activity} nowLocal={SAMPLE_LOCAL_NOW} island /></View>
                  <Text style={styles.sub}>In the car and on Apple Watch</Text>
                  <CarTile activity={activity} nowLocal={SAMPLE_LOCAL_NOW} />
                  <Pressable accessibilityRole="button" onPress={() => showReal(label, activity)} style={styles.realButton}>
                    <Text style={styles.realText}>{real === label ? "Showing on your lock screen" : "Show the real one"}</Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: lift.page },
  header: { paddingHorizontal: gutter },
  scroll: { paddingHorizontal: gutter, paddingBottom: 48, gap: 10 },
  note: { fontFamily: fonts.regular, fontSize: 14, color: colors.tripMuted },
  status: { fontFamily: fonts.semibold, fontSize: 13, color: colors.tripGold },
  heading: { fontFamily: fonts.bold, fontSize: 20, color: colors.tripInk, marginTop: 22 },
  sample: { marginTop: 14, gap: 8 },
  sub: { fontFamily: fonts.regular, fontSize: 12, color: colors.tripMuted },
  label: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1, color: colors.tripLabel, textTransform: "uppercase" },
  // The lock screen behind the card.
  wallpaper: { padding: 8, borderRadius: 28, backgroundColor: colors.boardBottom },
  islands: { flexDirection: "row", alignItems: "center", gap: 8 },
  compact: { flex: 1, maxWidth: 300, height: 37, borderRadius: 20, backgroundColor: colors.black, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14 },
  expanded: { paddingTop: 18, paddingHorizontal: 16, paddingBottom: 16, borderRadius: 44, backgroundColor: colors.black },
  realButton: { alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.tripPillLine },
  realText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.tripInk },
  end: { alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.tripGold },
  endText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.page },
  choices: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  choice: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.tripPillLine },
  choiceOn: { backgroundColor: colors.tripGold, borderColor: colors.tripGold },
  choiceText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.tripInk },
  choiceTextOn: { color: colors.page },
});
