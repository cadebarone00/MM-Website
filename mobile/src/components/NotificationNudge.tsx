import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { SymbolView } from "expo-symbols";
import { Linking, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { afterChoice, NUDGE_KEY, readNudge, shouldNudge } from "~/lib/notificationNudge.ts";
import { pushState, turnOnPush } from "~/lib/push.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";

const DELAY_MS = 4000; // never right on launch

/**
 * "You're missing the action" (owner request 2026-11-28, like Kalshi's): a full-screen ask to turn phone notifications on,
 * the first time they aren't on, then 7 days after "Not now" or after they were turned off, never after "No thanks"
 * (lib/notificationNudge.ts). Same look as the other full-screen moments (RoundRecap). Off in iPhone Settings → the
 * button opens the phone's settings. `preview` (Building blocks → Notifications): shows now and remembers nothing.
 */
export function NotificationNudge({ active, preview = false, onClose }: { active: boolean; preview?: boolean; onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    if (!active) return;
    if (preview) { setOpen(true); return; }
    let live = true;
    const timer = setTimeout(() => {
      void (async () => {
        const state = await pushState().catch(() => "unsupported" as const);
        let saved: string | null = null;
        try { saved = await AsyncStorage.getItem(NUDGE_KEY); } catch { /* never asked */ }
        if (live && shouldNudge(state, readNudge(saved), Date.now())) { setDenied(state === "denied"); setOpen(true); }
      })();
    }, DELAY_MS);
    return () => { live = false; clearTimeout(timer); };
  }, [active, preview]);

  async function choose(choice: "later" | "never" | "on") {
    if (!preview) { try { await AsyncStorage.setItem(NUDGE_KEY, JSON.stringify(afterChoice(choice, Date.now()))); } catch { /* asks again next time */ } }
    setOpen(false);
    onClose?.();
  }
  async function turnOn() {
    if (denied) { void Linking.openSettings(); await choose("on"); return; }
    const answer = await turnOnPush(true);
    if (answer.state === "denied") { setDenied(true); void Linking.openSettings(); }
    await choose("on");
  }

  return (
    <Modal visible={open} animationType="fade" onRequestClose={() => void choose("later")}>
      <LinearGradient colors={["#5b222a", colors.maroon900, "#160307"]} locations={[0, 0.52, 1]} style={styles.page}>
        <SafeAreaView style={styles.safe}>
          <View style={styles.art} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View style={styles.outer}><View style={styles.inner}><SymbolView name="bell.badge.fill" size={58} tintColor={colors.goldBright} /></View></View>
          </View>
          <View style={styles.copy}>
            <Text style={styles.eyebrow}>NOTIFICATIONS ARE OFF</Text>
            <Text style={styles.title} accessibilityRole="header">You&apos;re missing the action.</Text>
            <Text style={styles.description}>Birdie streaks, match swings, your turn to pick and tee times, the moment they happen.</Text>
            {denied && <Text style={styles.hint}>Turn them on for this app in your iPhone&apos;s Settings → Notifications.</Text>}
          </View>
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" onPress={() => void turnOn()} style={styles.primary}><Text style={styles.primaryText}>{denied ? "OPEN SETTINGS" : "TURN ON NOTIFICATIONS"}</Text></Pressable>
            <Pressable accessibilityRole="button" onPress={() => void choose("later")} style={styles.skip}><Text style={styles.skipText}>NOT NOW</Text></Pressable>
            <Pressable accessibilityRole="button" onPress={() => void choose("never")} style={styles.never}><Text style={styles.neverText}>No thanks, I don&apos;t want them</Text></Pressable>
          </View>
        </SafeAreaView>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  safe: { flex: 1, paddingHorizontal: gutter + 8, paddingBottom: 12, justifyContent: "space-between" },
  art: { flex: 1, minHeight: 140, alignItems: "center", justifyContent: "center" },
  outer: { width: 190, height: 190, borderRadius: 95, borderWidth: 1, borderColor: colors.wizardLine, alignItems: "center", justifyContent: "center" },
  inner: { width: 150, height: 150, borderRadius: 75, borderWidth: 1, borderColor: colors.gold, alignItems: "center", justifyContent: "center" },
  copy: { alignItems: "center", paddingVertical: 18 },
  eyebrow: { color: colors.goldBright, fontFamily: fonts.capsSemibold, fontSize: 12, letterSpacing: 3 },
  title: { color: colors.cream, fontFamily: fonts.regular, fontSize: 34, textAlign: "center", marginTop: 8 },
  description: { color: colors.onMaroon, fontFamily: fonts.regular, fontSize: 17, lineHeight: 24, textAlign: "center", marginTop: 10 },
  hint: { color: colors.goldBright, fontFamily: fonts.regular, fontSize: 14, textAlign: "center", marginTop: 12 },
  actions: { paddingTop: 10 },
  primary: { minHeight: 54, borderWidth: 1, borderColor: colors.cream, alignItems: "center", justifyContent: "center" },
  primaryText: { color: colors.cream, fontFamily: fonts.capsBold, fontSize: 13, letterSpacing: 2 },
  skip: { minHeight: 50, alignItems: "center", justifyContent: "center" },
  skipText: { color: colors.cream, fontFamily: fonts.capsSemibold, fontSize: 12, letterSpacing: 2 },
  never: { minHeight: 40, alignItems: "center", justifyContent: "center" },
  neverText: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 13, textDecorationLine: "underline" },
});
