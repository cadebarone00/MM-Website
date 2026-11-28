import { useCallback, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { AppState, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiGet } from "~/lib/api.ts";
import { yesterdayRound } from "~/lib/roundRecap.ts";
import { useAuth } from "~/lib/auth.tsx";
import type { MyProfileReply, ProfileHistoryRound } from "~/lib/profileTypes.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";

/** A private, once-per-device recap of the latest round played yesterday. */
export function RoundRecap() {
  const { session } = useAuth();
  const [round, setRound] = useState<ProfileHistoryRound | null>(null);
  const account = session?.user.id;
  useFocusEffect(useCallback(() => {
    if (!account) return;
    let active = true;
    let checking = false;
    const check = async () => {
      if (checking || AppState.currentState !== "active") return;
      checking = true;
      try {
        const reply = await apiGet<MyProfileReply>("/api/app/profile");
        if (!active || !reply.ok || reply.data?.page?.status !== "ok") return;
        const profile = reply.data.page.profile;
        if (profile.rounds.status !== "ok") return;
        const latest = yesterdayRound(profile.rounds.value, new Date());
        if (!latest) return;
        const seen = await AsyncStorage.getItem(`balata-round-recap:${account}`);
        if (active && seen !== latest.id) setRound(latest);
      } catch { /* A missing recap must never block the app. */ }
      finally { checking = false; }
    };
    void check();
    const subscription = AppState.addEventListener("change", (state) => { if (state === "active") void check(); });
    return () => { active = false; subscription.remove(); setRound(null); };
  }, [account]));

  const dismiss = (openRounds: boolean) => {
    if (!round || !account) return;
    void AsyncStorage.setItem(`balata-round-recap:${account}`, round.id).catch(() => {});
    setRound(null);
    if (openRounds) router.push({ pathname: "/profile", params: { tab: "rounds" } });
  };
  return <RoundRecapView round={round} onContinue={() => dismiss(false)} onViewRounds={() => dismiss(true)} />;
}

export function RoundRecapView({ round, onContinue, onViewRounds }: { round: Pick<ProfileHistoryRound, "course" | "total" | "holesPlayed"> | null; onContinue: () => void; onViewRounds: () => void }) {
  return (
    <Modal visible={!!round} animationType="fade" onRequestClose={onContinue}>
      <LinearGradient colors={["#5b222a", colors.maroon900, "#160307"]} locations={[0, 0.52, 1]} style={styles.page}>
        <SafeAreaView style={styles.safe}>
          <View style={styles.art} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View style={styles.outer}><View style={styles.inner}><Text style={styles.artNumber}>{round?.total}</Text><Text style={styles.artLabel}>STROKES</Text></View></View>
          </View>
          <View style={styles.copy}>
            <Text style={styles.eyebrow}>YOUR ROUND</Text>
            <Text style={styles.title}>A day well played.</Text>
            <Text style={styles.description}>Your round at {round?.course.name} is in the books.</Text>
            <View style={styles.divider} />
            <View style={styles.stats}><View style={styles.stat}><Text style={styles.statValue}>{round?.total}</Text><Text style={styles.statLabel}>SCORE</Text></View><View style={styles.stat}><Text style={styles.statValue}>{round?.holesPlayed}</Text><Text style={styles.statLabel}>HOLES</Text></View></View>
          </View>
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" onPress={onViewRounds} style={styles.primary}><Text style={styles.primaryText}>VIEW YOUR ROUNDS</Text></Pressable>
            <Pressable accessibilityRole="button" onPress={onContinue} style={styles.skip}><Text style={styles.skipText}>CONTINUE</Text></Pressable>
          </View>
        </SafeAreaView>
      </LinearGradient>
    </Modal>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1 }, safe: { flex: 1, paddingHorizontal: gutter + 8, paddingBottom: 12, justifyContent: "space-between" },
  art: { flex: 1, minHeight: 140, alignItems: "center", justifyContent: "center" }, outer: { width: 190, height: 190, borderRadius: 95, borderWidth: 1, borderColor: colors.wizardLine, alignItems: "center", justifyContent: "center" },
  inner: { width: 150, height: 150, borderRadius: 75, borderWidth: 1, borderColor: colors.gold, alignItems: "center", justifyContent: "center" },
  artNumber: { color: colors.cream, fontFamily: fonts.regular, fontSize: 64 }, artLabel: { color: colors.goldBright, fontFamily: fonts.capsSemibold, fontSize: 10, letterSpacing: 3 },
  copy: { alignItems: "center", paddingVertical: 18 }, eyebrow: { color: colors.goldBright, fontFamily: fonts.capsSemibold, fontSize: 12, letterSpacing: 3 },
  title: { color: colors.cream, fontFamily: fonts.regular, fontSize: 37, textAlign: "center", marginTop: 8 }, description: { color: colors.onMaroon, fontFamily: fonts.regular, fontSize: 18, textAlign: "center", marginTop: 8 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.gold, width: "72%", marginTop: 20 }, stats: { flexDirection: "row", gap: 60, marginTop: 14 }, stat: { alignItems: "center" },
  statValue: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 23 }, statLabel: { color: colors.goldBright, fontFamily: fonts.capsSemibold, fontSize: 10, letterSpacing: 2 },
  actions: { paddingTop: 10 }, primary: { minHeight: 54, borderWidth: 1, borderColor: colors.cream, alignItems: "center", justifyContent: "center" }, primaryText: { color: colors.cream, fontFamily: fonts.capsBold, fontSize: 13, letterSpacing: 2 }, skip: { minHeight: 50, alignItems: "center", justifyContent: "center" }, skipText: { color: colors.cream, fontFamily: fonts.capsSemibold, fontSize: 12, letterSpacing: 2 },
});
