import { BackButton } from "~/components/BackButton.tsx";
import { useState, type ReactNode } from "react";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { BalataLogo } from "~/components/BalataLogo.tsx";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, minTap, withAlpha, radius } from "~/lib/theme.ts";

const COASTAL_LINKS = require("../../../assets/images/coastal-morning.webp");
/** How tall the photo strip is under the clock (owner 2026-12-21, quiet luxury). */
const STRIP_HEIGHT = 170;

/** Progress line on the sign-up screens, in the order they really come (website onboardingRoutes PROGRESS). */
const PROGRESS = ["sign-up", "verify", "password", "name", "birthday", "photo", "settings", "created"] as const;
export type ProgressStep = (typeof PROGRESS)[number];

/**
 * Every Sign up / Log in / onboarding screen (website /start/* and /onboarding/* designs). Quiet luxury (owner 2026-12-21,
 * same look as Welcome, no Christmas): a slim strip of the coastal links photo under the clock melting into the page
 * green, the Balata wordmark, an optional hairline progress line, the title, then the screen's boxes and glass pill button. Content sits at the top so the keyboard never
 * covers it (owner rule 2026-11-20: question pages all-at-top).
 */
export function AuthFrame({ title, subtitle, progress, back, onBack, children }: {
  title: string; subtitle?: string; progress?: ProgressStep; back?: boolean;
  /** Where the back arrow goes instead of the previous screen (the Account Creation simulator). */
  onBack?: () => void; children: ReactNode;
}) {
  useLightStatusBar();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.page}>
      <View pointerEvents="none" style={[styles.strip, { height: insets.top + STRIP_HEIGHT }]}>
        <Image source={COASTAL_LINKS} contentFit="cover" contentPosition="left" accessibilityIgnoresInvertColors style={StyleSheet.absoluteFill} />
        {/* A green wash keeps the wordmark readable on the bright mist, then the strip melts into the page green. */}
        <LinearGradient colors={[`${colors.darkBackground}8c`, `${colors.darkBackground}59`, `${colors.darkBackground}cc`, colors.darkBackground]}
          locations={[0, 0.35, 0.75, 1]} style={StyleSheet.absoluteFill} />
      </View>
    <SafeAreaView style={styles.fill} edges={["top", "bottom"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.top}>
            {back ? (
              <BackButton onPress={onBack ?? (() => router.back())} titleGap={0} />
            ) : <View style={styles.back} />}
            <BalataLogo light style={styles.logo} />
            <View style={styles.back} />
          </View>
          {progress && (
            <View style={styles.track} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <View style={[styles.fillBar, { width: `${((PROGRESS.indexOf(progress) + 1) / PROGRESS.length) * 100}%` }]} />
            </View>
          )}
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          <View style={styles.body}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
    </View>
  );
}

/** A labelled box (or just a placeholder). `password` adds the eye to show / hide it. */
export function AuthField({ label, password, ...input }: { label?: string; password?: boolean } & TextInputProps) {
  const [shown, setShown] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.box, focused && styles.boxFocused]}>
        <TextInput placeholderTextColor={colors.wizardMuted} autoCorrect={false} {...input} secureTextEntry={password && !shown}
          onFocus={(e) => { setFocused(true); input.onFocus?.(e); }} onBlur={(e) => { setFocused(false); input.onBlur?.(e); }}
          accessibilityLabel={label ?? input.placeholder} style={styles.input} />
        {password && (
          <Pressable accessibilityRole="button" accessibilityLabel={shown ? "Hide password" : "Show password"} onPress={() => setShown(!shown)} style={styles.eye}>
            <SymbolView name={shown ? "eye.slash" : "eye"} size={18} tintColor={colors.wizardMuted} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

/** Always two lines tall, so the button under it never moves when a message appears. */
export function AuthMessage({ error, notice }: { error?: string | null; notice?: string | null }) {
  return (
    <View style={styles.message}>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : notice ? <Text style={styles.notice}>{notice}</Text> : null}
    </View>
  );
}

export function AuthLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.link}>
      <Text style={styles.linkText}>{label}</Text>
    </Pressable>
  );
}

export const AuthSmall = ({ children }: { children: ReactNode }) => <Text style={styles.small}>{children}</Text>;

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  strip: { position: "absolute", top: 0, left: 0, right: 0 },
  fill: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: gutter, paddingBottom: 32 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 8 },
  back: { width: minTap, height: minTap, alignItems: "center", justifyContent: "center" },
  logo: { width: 150, height: 50 },
  track: { height: 2, marginTop: 14, borderRadius: 1, overflow: "hidden", backgroundColor: withAlpha(colors.cream, 0.15) },
  fillBar: { height: "100%", borderRadius: 1, backgroundColor: colors.goldBright },
  title: { marginTop: 72, fontFamily: fonts.semibold, fontSize: 30, color: colors.cream },
  subtitle: { marginTop: 6, fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.wizardMuted },
  body: { marginTop: 24, gap: 14 },
  field: { gap: 6 },
  label: { fontFamily: fonts.semibold, fontSize: 14, color: colors.wizardMuted },
  box: { minHeight: 54, flexDirection: "row", alignItems: "center", borderRadius: radius.card, borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.cream, 0.35), backgroundColor: withAlpha(colors.cream, 0.07) },
  boxFocused: { borderWidth: 1, borderColor: colors.goldBright },
  input: { flex: 1, minHeight: 50, paddingHorizontal: 14, fontFamily: fonts.regular, fontSize: 17, color: colors.cream },
  eye: { width: minTap, height: minTap, alignItems: "center", justifyContent: "center" },
  message: { minHeight: 42, justifyContent: "center" },
  error: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 19, color: colors.errorOnMaroon },
  notice: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 19, color: colors.goldBright },
  link: { minHeight: minTap, alignItems: "center", justifyContent: "center" },
  linkText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.wizardMuted, textAlign: "center" },
});
