import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import type { GolfBox } from "@/lib/platform/golfBox";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { PlayerCard } from "~/components/round/StartRoundPage.tsx";
import { Section } from "./TripGolfBox.tsx";
import { greeting, tripDateRange } from "~/lib/startRoundData.ts";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import type { StartRoundView } from "@/lib/platform/startRoundView";
import { SheetClose } from "~/components/SheetClose.tsx";
import { apiRaw } from "~/lib/api.ts";
import { nudgeMyLiveActivity } from "~/lib/liveActivityNudge.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { useTripLive } from "~/lib/tripLive.ts";
import { checkEveryMs } from "@/lib/platform/liveSignals";
import type { Rundown } from "@/lib/platform/competitionLock";
import { CompetitionRundown } from "./CompetitionRundown.tsx";
import { mockScoringPractice } from "~/lib/mockTripServer.ts";

/**
 * Start round (project_specs.md "Start round", design claude.ai/artifact/UbAs6YhpdpzjrJPPEteBNP, screens 1 + 2): the only
 * way into a trip round's scoring. Shows the round, my group and who I score. Round Moments Step 2 (owner 2026-12-17):
 * the organizer turns the round on, then each player presses Start; my scorecard opens right after MY Start, and the
 * group counts as started once all but one pressed. The organizer's own Start turns the round on too. While it's open and not started, a teammate's Start shows here the moment the server says so ("trip" signal,
 * docs/architecture/scaling.md); it also checks every minute, or every 5 seconds while the signal isn't connected.
 */
const CHECK_MS = 15_000;

export function TripStartRound({ view, tripId, onClose, onRefresh, onOpenScorecard, photoOf, runsRounds = false, rundown = null, viewerName, destination, startDate, endDate, roundCount, golf, simulator = false }: {
  /** Render inline and use the supplied callback without network access in the development simulator. */
  simulator?: boolean;
  viewerName?: string | null; destination?: string | null; startDate: string; endDate: string; roundCount: number; golf?: GolfBox | null;
  view: StartRoundView; /** The organizer or a co-organizer: their Start also turns the round on. */ runsRounds?: boolean;
  /** Their Start would turn on the round that locks the competition: show this rundown first (Step 5d). */ rundown?: Rundown | null; tripId: string; onClose: () => void; onRefresh: () => Promise<void> | void; onOpenScorecard: () => void;
  /** A player's profile photo by profile id (owner 2026-12-02: photos, not initials). */ photoOf?: (profileId: string) => string | null | undefined;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const started = view.started;

  const signalled = useTripLive(started || simulator || mockScoringPractice(tripId) ? null : tripId, "trip", () => void onRefresh());
  const every = checkEveryMs(signalled, CHECK_MS);
  useEffect(() => {
    if (started || simulator) return;
    const timer = setInterval(() => void onRefresh(), every);
    return () => clearInterval(timer);
  }, [started, onRefresh, every, simulator]);

  const [showRundown, setShowRundown] = useState(false);
  const start = async (confirmed = false) => {
    if (simulator) { onOpenScorecard(); return; }
    if (!confirmed && rundown && runsRounds && !view.turnedOn) { setShowRundown(true); return; }
    setBusy(true); setProblem(null);
    const reply = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/scoring/start`, { method: "POST", body: { groupId: view.groupId } });
    if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) {
      if (!mockScoringPractice(tripId)) nudgeMyLiveActivity(); // the island goes live
      await onRefresh();
      onOpenScorecard();
    } else {
      setProblem(reply.status === 0 ? "Couldn't reach Balata. Check your connection." : reply.body?.error || "Couldn't start the round. Try again.");
    }
    setBusy(false);
  };

  const startedClock = started ? new Date(started.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "";
  const me = view.players.find((p) => p.me);
  const canStart = view.ready && (view.turnedOn || runsRounds);

  const content = <>
    {showRundown && rundown && <CompetitionRundown rundown={rundown} round={view.round} onBack={() => setShowRundown(false)}
      onStart={() => { setShowRundown(false); void start(true); }} />}
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={styles.top}>
        <SheetClose onPress={onClose} />
        <Text style={styles.kicker} numberOfLines={1}>{view.tripName.toUpperCase()} · ROUND {view.round}</Text>
        <View style={{ width: 36 }} />
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.greeting} accessibilityRole="header">{greeting(new Date())} {(viewerName || "there").split(" ")[0]}</Text>
        <View style={styles.tripDetails}>
          <Text style={styles.tripName}>{view.tripName}</Text>
          {!!destination && <Text style={styles.sub}>{destination}</Text>}
          <Text style={styles.sub}>{tripDateRange(startDate, endDate)}</Text>
          <Text style={styles.sub}>Round {view.round} of {roundCount}</Text>
        </View>
        <Text style={styles.sectionTitle}>Your Round</Text>
        <LiftedBox outline="none" contentStyle={styles.roundBox}>
          <View style={styles.roundHead}>
            <View style={styles.roundCourse}><Text style={styles.factLabel}>COURSE</Text><Text style={styles.course}>{courseDisplayName(view.course)}</Text></View>
            <View><Text style={styles.factLabel}>TEE TIME</Text><Text style={styles.teeTime}>{view.teeClock ?? "TBD"}</Text></View>
          </View>
          {golf?.round === view.round && golf.sections.map((section, i) => <View key={i} style={styles.competition}><Section section={section} /></View>)}
        </LiftedBox>
        {me && <PlayerCard player={{ name: viewerName || "You", photo: photoOf?.(me.profileId), teeTime: view.teeClock ?? "TBD", hole: String(view.startHole) }} />}
        {view.attestee && <><Text style={styles.sectionTitle}>Marking For</Text><PlayerCard player={{ name: view.attestee, photo: photoOf?.(view.players.find((p) => p.name === view.attestee)?.profileId ?? ""), teeTime: view.teeClock ?? "TBD", hole: String(view.startHole) }} /></>}
        {started && <Text style={styles.sub}>Started by {started.by} at {startedClock}</Text>}
        {started && <Text style={styles.note}>Your group's tee time and players are locked. Only the organizer can change them now.</Text>}
      </ScrollView>

      <View style={styles.foot}>
        {problem && <Text style={styles.problem}>{problem}</Text>}
        {started
          ? <Pressable accessibilityRole="button" style={styles.button} onPress={onOpenScorecard}><Text style={styles.buttonText}>Open scorecard</Text></Pressable>
          : <>
            <Pressable accessibilityRole="button" accessibilityState={{ busy, disabled: !canStart }} disabled={busy || !canStart} style={[styles.button, (busy || !canStart) && styles.busy]} onPress={() => void start()}>
              {busy ? <ActivityIndicator color={colors.page} /> : <Text style={styles.buttonText}>{!view.ready ? "Waiting for the course" : !view.turnedOn && !runsRounds ? "Waiting for the organizer" : "Start round"}</Text>}
            </Pressable>
            {/* Owner rule 2026-11-29: no start until the round's course (its pars) is set. This screen checks every 5 s, so it unlocks by itself. */}
            <Text style={styles.note}>{!view.ready ? "The organizer needs to pick this round's course in Trip Settings first. This unlocks by itself once they do."
              : !view.turnedOn ? runsRounds ? `Starts your round and turns Round ${view.round} on for everyone.` : `The organizer turns Round ${view.round} on. This unlocks by itself once they do.`
              : view.pressed ? "Your scorecard opens right away. Everyone in your group presses Start on their own phone."
              : "Starts it for your whole group and locks the group's tee time."}</Text>
            <Pressable accessibilityRole="button" style={styles.later} onPress={onClose}><Text style={styles.laterText}>Not yet</Text></Pressable>
          </>}
      </View>
    </SafeAreaView>
  </>;
  return simulator ? content : <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>{content}</Modal>;
}

/** How much of the page bottom the Start round bar covers (its 64pt + 24pt off the bottom + a little room). */
export const START_BAR_SPACE = 64 + 24 + 8;

/** Where the scorecard sheet sits until my group starts: one bar that opens the Start round screen. */
export function StartRoundBar({ label, onPress }: { label: string; onPress: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={styles.barWrap} pointerEvents="box-none">
    <Pressable accessibilityRole="button" style={styles.bar} onPress={onPress}>
      <Text style={styles.buttonText}>Start round</Text>
      <Text style={styles.barSub}>{label}</Text>
    </Pressable>
  </View>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  greeting: { fontFamily: fonts.bold, fontSize: 28, color: colors.tripInk },
  tripDetails: { gap: 3 },
  tripName: { fontFamily: fonts.bold, fontSize: 20, color: colors.tripInk },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.tripInk, marginTop: 4 },
  roundBox: { padding: 14, gap: 10 },
  roundHead: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  roundCourse: { flex: 1, minWidth: 0 },
  teeTime: { fontFamily: fonts.bold, fontSize: 20, color: colors.tripGold },
  competition: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.tripLineFaint, paddingTop: 10 },
  page: { flex: 1, backgroundColor: colors.darkBackground },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, paddingTop: 8 },
  kicker: { flex: 1, textAlign: "center", fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1.4, color: colors.tripLabel, marginHorizontal: 8 },
  body: { paddingHorizontal: gutter, paddingTop: 18, paddingBottom: 24, gap: 16 },
  hero: { alignItems: "center", gap: 6 },
  label: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1.4, color: colors.tripLabel },
  clock: { fontFamily: fonts.bold, fontSize: 56, lineHeight: 62, color: colors.tripGold },
  title: { fontFamily: fonts.bold, fontSize: 30, color: colors.tripInk, textAlign: "center" },
  sub: { fontFamily: fonts.semibold, fontSize: 16, color: colors.tripMuted },
  check: { width: 64, height: 64, borderRadius: 32, borderWidth: 1.5, borderColor: colors.tripGold, backgroundColor: withAlpha(colors.gold, 0.18), alignItems: "center", justifyContent: "center" },
  checkMark: { fontFamily: fonts.bold, fontSize: 30, color: colors.tripGold },
  card: { borderWidth: 1, borderColor: colors.tripBorder, borderRadius: radius.card, backgroundColor: colors.tripFill, padding: 16, gap: 12 },
  course: { fontFamily: fonts.semibold, fontSize: 22, color: colors.tripInk },
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: 10 },
  fact: { width: "50%", gap: 2 },
  factLabel: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.2, color: colors.tripLabel },
  factValue: { fontFamily: fonts.semibold, fontSize: 15, color: colors.tripInk },
  rule: { height: 1, backgroundColor: colors.tripLineFaint },
  matchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  team: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.tripGold },
  text: { fontFamily: fonts.regular, fontSize: 16, color: colors.tripInk },
  dim: { color: colors.tripMuted },
  strong: { fontFamily: fonts.bold, color: colors.tripInk },
  players: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  player: { width: "23%", alignItems: "center", gap: 6 },
  avatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: colors.avatarRing, backgroundColor: colors.avatarFill, alignItems: "center", justifyContent: "center" },
  avatarMe: { borderWidth: 2, borderColor: colors.tripGold },
  initials: { fontFamily: fonts.bold, fontSize: 17, color: colors.avatarGold },
  playerName: { fontFamily: fonts.regular, fontSize: 13, color: colors.tripMuted },
  keep: { borderRadius: radius.toast, backgroundColor: colors.boardTop, padding: 14, gap: 8 },
  note: { fontFamily: fonts.regular, fontSize: 14, color: colors.tripMuted, textAlign: "center" },
  foot: { paddingHorizontal: gutter, paddingBottom: 8, gap: 10 },
  problem: { fontFamily: fonts.semibold, fontSize: 15, color: colors.errorOnMaroon, textAlign: "center" },
  button: { minHeight: 58, borderRadius: radius.card, backgroundColor: colors.tripGold, alignItems: "center", justifyContent: "center" },
  busy: { opacity: 0.7 },
  buttonText: { fontFamily: fonts.bold, fontSize: 21, color: colors.page },
  later: { minHeight: minTap, alignItems: "center", justifyContent: "center" },
  laterText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.tripLabel },
  barWrap: { position: "absolute", left: gutter, right: gutter, bottom: 24 },
  bar: { minHeight: 64, borderRadius: radius.card, backgroundColor: colors.tripGold, alignItems: "center", justifyContent: "center", paddingVertical: 8 },
  barSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.raised },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
