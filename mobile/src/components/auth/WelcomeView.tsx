import { StyleSheet, View, useWindowDimensions } from "react-native";
import { Text } from "~/components/Text.tsx";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Button } from "~/components/Button.tsx";
import { statusWords } from "~/lib/onboardingFlow.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";

const COASTAL_LINKS = require("../../../assets/images/coastal-morning.webp");

/**
 * The Welcome screen (owner 2026-12-21, quiet luxury), shared by the real app (app/start.tsx) and the sign-up simulator: the misty coastal links photo (the website Clubhouse picture) runs down from
 * the top and melts into the page green, then "Welcome to Balata" and long Liquid Glass pills, 16pt from each edge:
 * Log in, Sign up with Email, then Continue with Apple / Google when they are switched on (owner 2026-12-21). Shown in
 * every theme.
 * After an under-13 birthday it says why the account stopped.
 */
export function WelcomeView({ ineligibleNotice, onLogIn, onSignUp, onApple, onGoogle, busy = false, error = null }: {
  ineligibleNotice: boolean; onLogIn: () => void; onSignUp: () => void;
  /** Continue with Apple / Google (owner 2026-12-21): each pill shows only when its handler is given. */
  onApple?: () => void; onGoogle?: () => void;
  /** An Apple / Google sign-in is running: every pill waits. */
  busy?: boolean; error?: string | null;
}) {
  const ineligible = ineligibleNotice ? statusWords("ineligible") : null;
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Zoomed out (owner 2026-12-21: "more ocean"): the photo shows PHOTO_SHARE of the picture's width, from its left edge
  // (the sea), so the box is only as tall as that keeps it: about one screen-width tall.
  const photoHeight = Math.round(width / PHOTO_SHARE / PHOTO_ASPECT);
  return (
    <View style={styles.page}>
      {/* Down a hair (owner 2026-12-21): the photo starts PHOTO_DROP below the top and melts in from the green there too. */}
      <View pointerEvents="none" style={[styles.photo, { top: PHOTO_DROP, height: photoHeight }]}>
        <Image source={COASTAL_LINKS} contentFit="cover" contentPosition="left" accessibilityIgnoresInvertColors style={StyleSheet.absoluteFill} />
        {/* The photo melts into the page green over its lower part, so there is no edge. */}
        <LinearGradient colors={[`${colors.darkBackground}00`, `${colors.darkBackground}00`, `${colors.darkBackground}b3`, colors.darkBackground]}
          locations={[0, 0.55, 0.82, 1]} style={StyleSheet.absoluteFill} />
        <LinearGradient colors={[colors.darkBackground, `${colors.darkBackground}00`]} style={styles.topFade} />
      </View>
      {/* "Welcome to Balata" sits just under the break from picture to green, near the middle of the screen, and the pills
          follow right under it (owner 2026-12-21). Room below for Apple + Google when they come (four pills). */}
      <View style={[styles.stack, { top: PHOTO_DROP + photoHeight + TITLE_GAP, paddingBottom: insets.bottom + 24 }]}>
        <Text style={styles.title} accessibilityRole="header">Welcome to Balata</Text>
        {ineligible && (
          <View style={styles.notice} accessibilityRole="alert">
            <Text style={styles.noticeTitle}>{ineligible.title}</Text>
            <Text style={styles.noticeBody}>{ineligible.body}</Text>
          </View>
        )}
        <View style={styles.pills}>
          <Button variant="glass" label="Log in" onPress={onLogIn} disabled={busy} />
          <Button variant="glass" label="Sign up with Email" onPress={onSignUp} disabled={busy} />
          {onApple && <Button variant="glass" icon="apple.logo" label="Continue with Apple" onPress={onApple} disabled={busy} />}
          {onGoogle && <Button variant="glass" icon="g.circle" label="Continue with Google" onPress={onGoogle} disabled={busy} />}
        </View>
        {/* One quiet line, always the same height, so nothing moves when it appears. */}
        {(onApple || onGoogle) && <Text style={styles.error} accessibilityRole={error ? "alert" : undefined}>{error ?? ""}</Text>}
      </View>
    </View>
  );
}

/** How far below the top of the screen the photo starts. */
const PHOTO_DROP = 28;
/** Space between the bottom of the photo (fully green there) and "Welcome to Balata". */
const TITLE_GAP = 4;
/** The picture is 1920 × 1080. */
const PHOTO_ASPECT = 1920 / 1080;
/** How much of the picture's width shows across the phone (bigger = more zoomed out). */
const PHOTO_SHARE = 0.58;

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  photo: { position: "absolute", left: 0, right: 0 },
  topFade: { position: "absolute", top: 0, left: 0, right: 0, height: 36 },
  stack: { position: "absolute", left: gutter, right: gutter },
  title: { fontFamily: fonts.semibold, fontSize: 32, color: colors.cream, textAlign: "center", marginBottom: 24 },
  notice: { gap: 4, marginBottom: 20 },
  noticeTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream, textAlign: "center" },
  noticeBody: { fontFamily: fonts.regular, fontSize: 15, color: colors.wizardMuted, textAlign: "center" },
  pills: { gap: 12 },
  error: { minHeight: 20, marginTop: 10, fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted, textAlign: "center" },
});
