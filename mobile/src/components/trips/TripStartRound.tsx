import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { Avatar } from "~/components/Avatar.tsx";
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

/**
 * Start round (project_specs.md "Start round", design claude.ai/artifact/UbAs6YhpdpzjrJPPEteBNP, screens 1 + 2): the only
 * way into a trip round's scoring. Shows the round, my group and who I score. Round Moments Step 2 (owner 2026-12-17):
 * the organizer turns the round on, then each player presses Start; my scorecard opens right after MY Start, and the
 * group counts as started once all but one pressed. The organizer's own Start turns the round on too. While it's open and not started, a teammate's Start shows here the moment the server says so ("trip" signal,
 * docs/architecture/scaling.md); it also checks every minute, or every 5 seconds while the signal isn't connected.
 */
const CHECK_MS = 15_000;

export function TripStartRound({ view, tripId, onClose, onRefresh, onOpenScorecard, photoOf, runsRounds = false, rundown = null }: {
  view: StartRoundView; /** The organizer or a co-organizer: their Start also turns the round on. */ runsRounds?: boolean;
  /** Their Start would turn on the round that locks the competition: show this rundown first (Step 5d). */ rundown?: Rundown | null; tripId: string; onClose: () => void; onRefresh: () => Promise<void> | void; onOpenScorecard: () => void;
  /** A player's profile photo by profile id (owner 2026-12-02: photos, not initials). */ photoOf?: (profileId: string) => string | null | undefined;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const started = view.started;

  const signalled = useTripLive(started ? null : tripId, "trip", () => void onRefresh());
  const every = checkEveryMs(signalled, CHECK_MS);
  useEffect(() => {
    if (started) return;
    const timer = setInterval(() => void onRefresh(), every);
    return () => clearInterval(timer);
  }, [started, onRefresh, every]);

  const [showRundown, setShowRundown] = useState(false);
  const start = async (confirmed = false) => {
    if (!confirmed && rundown && runsRounds && !view.turnedOn) { setShowRundown(true); return; }
    setBusy(true); setProblem(null);
    const reply = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/scoring/start`, { method: "POST", body: { groupId: view.groupId } });
    if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) {
      nudgeMyLiveActivity(); // the island goes live
      await onRefresh();
    } else {
      setProblem(reply.status === 0 ? "Couldn't reach Balata. Check your connection." : reply.body?.error || "Couldn't start the round. Try again.");
    }
    setBusy(false);
  };

  const startedClock = started ? new Date(started.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "";
  const me = view.players.find((p) => p.me);
  const canStart = view.ready && (view.turnedOn || runsRounds);

  return <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
    {showRundown && rundown && <CompetitionRundown rundown={rundown} round={view.round} onBack={() => setShowRundown(false)}
      onStart={() => { setShowRundown(false); void start(true); }} />}
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={styles.top}>
        <SheetClose onPress={onClose} />
        <Text style={styles.kicker} numberOfLines={1}>{view.tripName.toUpperCase()} · ROUND {view.round}</Text>
        <View style={{ width: 36 }} />
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {started ? <View style={styles.hero}>
          <View style={styles.check}><Text style={styles.checkMark}>✓</Text></View>
          <Text style={styles.title} accessibilityRole="header">Your round has started</Text>
          <Text style={styles.sub}>Started by <Text style={styles.strong}>{started.by}</Text> at {startedClock}</Text>
          {view.pressed && view.pressed.count < view.pressed.of && <Text style={styles.sub}>{`${view.pressed.count} of ${view.pressed.of} in your group pressed Start`}</Text>}
        </View> : <View style={styles.hero}>
          <Text style={styles.label}>{view.teeClock ? "YOUR TEE TIME" : "YOUR ROUND"}</Text>
          <Text style={styles.clock}>{view.teeClock ?? "Ready"}</Text>
          <Text style={styles.sub}>{view.groupLabel}</Text>
        </View>}

        <View style={styles.card}>
          <Text style={styles.course}>{courseDisplayName(view.course)}</Text>
          <View style={styles.grid}>
            {view.format && <Fact label="FORMAT" value={view.format} />}
            <Fact label="SCORING" value={view.scoring === "Both" ? "Gross & Net" : view.scoring} />
            <Fact label="START" value={`Hole ${view.startHole}`} />
            {view.alsoOn.length > 0 && <Fact label="ALSO ON" value={view.alsoOn.join(" · ")} />}
          </View>
          {view.match && <>
            <View style={styles.rule} />
            <View style={styles.matchRow}>
              <Text style={styles.text}><Text style={styles.dim}>Your match </Text><Text style={styles.strong}>vs {view.match.opponents}</Text></Text>
              {view.match.team && <Text style={styles.team}>{view.match.team.toUpperCase()}</Text>}
            </View>
          </>}
        </View>

        <Text style={styles.label}>YOUR GROUP</Text>
        <View style={styles.players}>
          {view.players.map((p) => <View key={p.name} style={styles.player}>
            <Avatar name={p.name} photoUrl={photoOf?.(p.profileId)} size={44} />
            <Text style={[styles.playerName, p.me && styles.strong]} numberOfLines={1}>{p.name}</Text>
          </View>)}
        </View>

        <View style={styles.keep}>
          <Text style={styles.text}>You're scoring: <Text style={styles.strong}>{me ? "you" : ""}{view.attestee ? ` + ${view.attestee}` : ""}</Text></Text>
          {view.attester && <Text style={styles.text}><Text style={styles.strong}>{view.attester}</Text> checks your card</Text>}
        </View>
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
  </Modal>;
}

function Fact({ label, value }: { label: string; value: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={styles.fact}><Text style={styles.factLabel}>{label}</Text><Text style={styles.factValue}>{value}</Text></View>;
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
