import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { GlassBacking, useGlass } from "~/components/Glass.tsx";
import { statusWords } from "~/lib/onboardingFlow.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";

const COASTAL_LINKS = require("../../../assets/images/coastal-morning.webp");

/**
 * The Welcome screen (owner 2026-12-21, quiet luxury), shared by the real app (app/start.tsx) and the sign-up simulator: the misty coastal links photo (the website Clubhouse picture) runs down from
 * the top and melts into the page green, then "Welcome to Balata" and long Liquid Glass pills, 16pt from each edge:
 * Log in, Sign up with Email. Apple / Google pills come when that sign-in works in the app. Shown in every theme.
 * After an under-13 birthday it says why the account stopped.
 */
export function WelcomeView({ ineligibleNotice, onLogIn, onSignUp }: { ineligibleNotice: boolean; onLogIn: () => void; onSignUp: () => void }) {
  const ineligible = ineligibleNotice ? statusWords("ineligible") : null;
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const photoHeight = Math.round(height * 0.66);
  return (
    <View style={styles.page}>
      <View pointerEvents="none" style={[styles.photo, { height: photoHeight }]}>
        <Image source={COASTAL_LINKS} contentFit="cover" accessibilityIgnoresInvertColors style={StyleSheet.absoluteFill} />
        {/* The photo melts into the page green over its lower part, so there is no edge. */}
        <LinearGradient colors={[`${colors.darkBackground}00`, `${colors.darkBackground}00`, `${colors.darkBackground}b3`, colors.darkBackground]}
          locations={[0, 0.45, 0.78, 1]} style={StyleSheet.absoluteFill} />
      </View>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 24 }]}>
        <Text style={styles.title} accessibilityRole="header">Welcome to Balata</Text>
        {ineligible && (
          <View style={styles.notice} accessibilityRole="alert">
            <Text style={styles.noticeTitle}>{ineligible.title}</Text>
            <Text style={styles.noticeBody}>{ineligible.body}</Text>
          </View>
        )}
        <View style={styles.pills}>
          <GlassPill label="Log in" onPress={onLogIn} />
          <GlassPill label="Sign up with Email" onPress={onSignUp} />
        </View>
      </View>
    </View>
  );
}

/** A long, fully rounded Liquid Glass pill (a soft see-through cream pill where the phone has no Liquid Glass). */
function GlassPill({ label, onPress }: { label: string; onPress: () => void }) {
  const glass = useGlass();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.pill, !glass && styles.pillFallback, pressed && styles.pressed]}>
      <GlassBacking radius={PILL_HEIGHT / 2} />
      <Text style={styles.pillText}>{label}</Text>
    </Pressable>
  );
}

const PILL_HEIGHT = 54;

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  photo: { position: "absolute", top: 0, left: 0, right: 0 },
  bottom: { flex: 1, justifyContent: "flex-end", paddingHorizontal: gutter },
  title: { fontFamily: fonts.semibold, fontSize: 32, color: colors.cream, textAlign: "center", marginBottom: 28 },
  notice: { gap: 4, marginBottom: 20 },
  noticeTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream, textAlign: "center" },
  noticeBody: { fontFamily: fonts.regular, fontSize: 15, color: colors.wizardMuted, textAlign: "center" },
  pills: { gap: 12 },
  pill: { height: PILL_HEIGHT, borderRadius: PILL_HEIGHT / 2, overflow: "hidden", alignItems: "center", justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(251,248,241,0.35)" },
  pillFallback: { backgroundColor: "rgba(251,248,241,0.12)" },
  pressed: { opacity: 0.7 },
  pillText: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: 0.4, color: colors.cream },
});
