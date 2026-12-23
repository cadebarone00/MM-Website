import { useEffect, useState, useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { PlayerSwitcher } from "~/components/dev/PlayerSwitcher.tsx";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { RoundInvites } from "~/components/play/RoundInvites.tsx";
import { SharedRoundScreen } from "~/app/rounds/[id].tsx";
import { NewRoundPage } from "~/app/rounds/new.tsx";
import { useAuth } from "~/lib/auth.tsx";
import { createTwoPlayerRound, nextTwoPlayerRoundId, resetTwoPlayer, setTwoPlayerSaveFails, setTwoPlayerViewer, SIM_CAM_ID, startTwoPlayer, stopTwoPlayer,
  subscribeTwoPlayer, twoPlayerState, type TwoPlayerState, type Who } from "~/lib/mockTwoPlayer.ts";
import { SAMPLE_SCORING_COURSE } from "~/lib/scoringSamples.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

/**
 * Dev only (Building blocks → Simulators → Play: 2 Players, project_specs.md "Two-player Play simulator", owner 2026-12-07):
 * one pretend round with friends played from both phones on this one phone. The floating switcher picks whose phone the
 * screen is — Cade (the host: the real setup pages → Start Round → the real round) or Cam (the invited friend: the real
 * invite card → Join → the real round). The round lives in the pretend server (lib/mockTwoPlayer.ts), so whatever one
 * enters the other sees, attesting and all. Nothing reaches the real server.
 */
const CAM = { profileId: SIM_CAM_ID, name: "Cam Latto", handicap: 8 };
const PLAYERS: { value: Who; label: string; color: string }[] = [
  { value: "cade", label: "Cade", color: colors.raised },
  { value: "cam", label: "Cam", color: "#2f5d8a" },
];

export default function PlayTwoSimulator() {
  const cadeId = useAuth().session?.user.id ?? "me";
  const state: TwoPlayerState | null = useSyncExternalStore(subscribeTwoPlayer, twoPlayerState);
  const [saveFails, setSaveFails] = useState(false);
  const [setupKey, setSetupKey] = useState(1);
  useEffect(() => {
    startTwoPlayer(cadeId);
    return () => stopTwoPlayer();
  }, [cadeId]);
  useEffect(() => { setTwoPlayerSaveFails(saveFails); }, [saveFails]);

  const viewer = state?.viewer ?? "cade";
  const roundId = state?.roundId ?? null;
  const camIn = state?.camStatus === "joined";
  /** Cade's Start Round (after You're Scoring For, when attesting): the pretend round starts, Cam is invited. */
  const start = async (setup: Parameters<typeof createTwoPlayerRound>[0]) => {
    const id = nextTwoPlayerRoundId();
    // Cade already started from the Start Round page on the setup pages, like the real Start Round.
    if (id) await AsyncStorage.setItem(`balata-start-round:${id}:${cadeId}`, "1").catch(() => {});
    createTwoPlayerRound(setup);
  };
  return (
    <SimulatorShell ownsSafeArea title="Play: 2 Players" overlay={<PlayerSwitcher value={viewer} options={PLAYERS} onChange={setTwoPlayerViewer} />}
      controls={(
        <>
          <SimRow label="Phone" items={PLAYERS.map((p): [Who, string] => [p.value, p.label])} value={viewer} onChange={setTwoPlayerViewer} />
          <SimRow label="Save" items={[[false, "Works"], [true, "Fails"]]} value={saveFails} onChange={setSaveFails} />
          <SimButton label="Reset round" onPress={() => { resetTwoPlayer(); setSetupKey((n) => n + 1); }} />
        </>
      )}>
      {/* Cade's setup pages stay put while Cam's phone is showing (his choices are kept). */}
      {!roundId && (
        <View style={[styles.fill, viewer !== "cade" && styles.hidden]}>
          <NewRoundPage key={`setup:${setupKey}`} sim={{ course: SAMPLE_SCORING_COURSE, page: "details", players: [CAM], onStart: (setup) => void start(setup) }} />
        </View>
      )}
      {viewer === "cade" && roundId && <SharedRoundScreen key={`cade:${roundId}`} id={roundId} localKey={`${roundId}:cade`} />}
      {viewer === "cam" && (roundId && camIn
        ? <SharedRoundScreen key={`cam:${roundId}`} id={roundId} localKey={`${roundId}:cam`} />
        : <CamHome key={`cam-home:${roundId ?? "none"}:${state?.camStatus ?? ""}`} waiting={!roundId} />)}
    </SimulatorShell>
  );
}

/** Cam's phone before he's in the round: the real invite card (Join / Decline), or a note while Cade sets up. */
function CamHome({ waiting }: { waiting: boolean }) {
  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <Text style={styles.title}>CAM&apos;S PLAY</Text>
      <View style={styles.box}>
        <Text style={styles.boxTitle}>Round Invites</Text>
        {waiting ? <Text style={styles.note}>No round invites yet. Switch to Cade and start a round with Cam in the group.</Text>
          : <RoundInvites onCount={() => {}} onJoined={() => {}} />}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  hidden: { display: "none" },
  page: { flex: 1, backgroundColor: colors.page },
  title: { paddingHorizontal: gutter, paddingVertical: 18, fontFamily: fonts.bold, fontSize: 20, letterSpacing: 1, color: colors.cream },
  box: { marginHorizontal: gutter, padding: 16, gap: 10, borderRadius: radius.card, backgroundColor: colors.cream },
  boxTitle: { fontFamily: fonts.bold, fontSize: 13, letterSpacing: 1, color: colors.raised, textTransform: "uppercase" },
  note: { fontFamily: fonts.regular, fontSize: 14, color: colors.page },
});
