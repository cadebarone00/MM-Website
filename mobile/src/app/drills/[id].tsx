import { useEffect, useState } from "react";
import * as Haptics from "expo-haptics";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { PageHeader } from "~/components/PageHeader.tsx";
import { StartRoundPage, type StartRoundData } from "~/components/round/StartRoundPage.tsx";
import { apiGet, apiJson } from "~/lib/api.ts";
import { drillById, type Drill } from "~/lib/drills.ts";
import type { MyProfileReply } from "~/lib/profileTypes.ts";
import { firstNameOf } from "~/lib/startRoundData.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

/**
 * Drills → a drill → its start page (owner 2026-12-12): the Start Round page, but the top box is the drill (not a course +
 * tee), then my card, then Start Drill. Start Drill makes me live to my friends (spec 2026-12-12 live drills); Finish Drill
 * turns it gold FINAL. Each drill's rules + scoring come later (the score is sent with PATCH { score } then).
 */
export default function DrillStart() {
  useLightStatusBar();
  const { id } = useLocalSearchParams<{ id: string }>();
  const drill = drillById(id);
  const [me, setMe] = useState<{ name: string; photo: string | null }>({ name: "You", photo: null });
  const [session, setSession] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void apiGet<MyProfileReply>("/api/app/profile").then((reply) => {
      if (!live || !reply.ok || reply.data?.page?.status !== "ok") return;
      const { displayName, avatarSrc } = reply.data.page.profile.identity;
      setMe({ name: displayName || "You", photo: avatarSrc ?? null });
    });
    return () => { live = false; };
  }, []);

  // An unknown drill (old link): back to the list.
  useEffect(() => { if (!drill) router.back(); }, [drill]);
  if (!drill) return null;

  async function start(d: Drill) {
    setBusy(true); setProblem(null);
    const reply = await apiJson<{ sessionId?: string }>("/api/app/drills", { method: "POST", body: { drillId: d.id, drillName: d.name, section: d.section } });
    setBusy(false);
    if (reply.ok && reply.body.sessionId) setSession(reply.body.sessionId);
    else setProblem(reply.ok ? "Couldn't start the drill. Try again." : reply.error);
  }

  async function finish(sessionId: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setBusy(true); setProblem(null);
    const reply = await apiJson(`/api/app/drills/${sessionId}`, { method: "PATCH", body: { finish: true } });
    setBusy(false);
    if (reply.ok) router.back();
    else setProblem(reply.error);
  }

  if (session) {
    return (
      <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
        <View style={styles.gutter}><PageHeader title={drill.name} tone="dark" /></View>
        <View style={styles.body}>
          <Text style={styles.live}>● LIVE</Text>
          <Text style={styles.note}>Your friends can see you're doing {drill.name}.</Text>
          <Text style={styles.quiet}>Rules and scoring for this drill are coming soon.</Text>
          {problem ? <Text style={styles.problem} accessibilityRole="alert">{problem}</Text> : null}
        </View>
        <View style={styles.bottom}>
          <Pressable accessibilityRole="button" accessibilityState={{ busy }} disabled={busy} onPress={() => void finish(session)} style={({ pressed }) => [styles.finish, pressed && styles.pressed]}>
            {busy ? <ActivityIndicator color={colors.maroon900} /> : <Text style={styles.finishText}>Finish Drill</Text>}
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const data: StartRoundData = {
    firstName: firstNameOf(me.name),
    kind: "drill",
    snapshot: { title: drill.name, subtitle: drill.summary, lines: drill.lines, chips: drill.chips },
    round: { type: "none" },
    me: { name: me.name, photo: me.photo, line: drill.section, teeTime: "", hole: "" },
  };
  return <StartRoundPage data={data} busy={busy} problem={problem} onBack={() => router.back()} onStart={() => void start(drill)} />;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  gutter: { paddingHorizontal: gutter },
  body: { flex: 1, paddingHorizontal: gutter, alignItems: "center", justifyContent: "center", gap: 10 },
  live: { fontFamily: fonts.capsBold, fontSize: 14, letterSpacing: 1, color: colors.liveRed },
  note: { textAlign: "center", fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  quiet: { textAlign: "center", fontFamily: fonts.regular, fontSize: 15, color: colors.searchMuted },
  problem: { textAlign: "center", fontFamily: fonts.semibold, fontSize: 14, color: colors.errorOnMaroon },
  bottom: { paddingHorizontal: gutter, paddingBottom: 6 },
  finish: { minHeight: 54, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: colors.gold },
  finishText: { fontFamily: fonts.semibold, fontSize: 17, color: colors.maroon900 },
  pressed: { opacity: 0.85 },
});
