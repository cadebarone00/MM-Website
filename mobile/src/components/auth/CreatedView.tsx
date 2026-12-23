import { useEffect, useState } from "react";
import * as Haptics from "expo-haptics";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { BalataLogo } from "~/components/BalataLogo.tsx";
import { Button } from "~/components/Button.tsx";
import { LivingLight } from "~/components/LivingLight.tsx";
import { colors, fonts, gutter } from "~/lib/theme.ts";

/**
 * Profile Created! (website ProfileCreatedScreen), shared by the real app (onboarding/created) and the sign-up simulator.
 * The wordmark grows in while the phone buzzes, then the words and Let's go. Quiet luxury (owner 2026-12-21): the living
 * light drifts softly behind it, like a quiet celebration, and Let's go is the glass pill.
 */
export function CreatedView({ onGo, busy = false }: { onGo: () => void; busy?: boolean }) {
  const [grow] = useState(() => new Animated.Value(0));
  const [done, setDone] = useState(false);

  useEffect(() => {
    const buzz = setInterval(() => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); }, 300);
    Animated.timing(grow, { toValue: 1, duration: 2400, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => {
      clearInterval(buzz);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setDone(true);
    });
    return () => clearInterval(buzz);
  }, [grow]);

  return (
    <View style={styles.page}>
      <LivingLight>
        <SafeAreaView style={styles.fill} edges={["top", "bottom"]}>
          <View style={styles.middle}>
            <Animated.View style={{ opacity: grow, transform: [{ scale: grow.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}>
              <BalataLogo light style={styles.logo} />
            </Animated.View>
            <View style={[styles.words, !done && styles.hidden]}>
              <Text accessibilityRole="header" style={styles.title}>Profile Created!</Text>
              <Text style={styles.subtitle}>Time to play some golf</Text>
            </View>
          </View>
          <View style={[styles.bottom, !done && styles.hidden]}>
            <Button variant="glass" label="Let's go" onPress={onGo} disabled={!done || busy} loading={busy} />
          </View>
        </SafeAreaView>
      </LivingLight>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  fill: { flex: 1, paddingHorizontal: gutter },
  middle: { flex: 1, alignItems: "center", justifyContent: "center", gap: 24 },
  logo: { width: 280, height: 94 },
  words: { alignItems: "center", gap: 6 },
  title: { fontFamily: fonts.semibold, fontSize: 32, color: colors.cream },
  subtitle: { fontFamily: fonts.regular, fontSize: 17, color: colors.wizardMuted },
  bottom: { paddingBottom: 24 },
  hidden: { opacity: 0 },
});
