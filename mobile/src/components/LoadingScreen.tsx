import { useEffect, useRef } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import Constants from "expo-constants";
import { ChristmasLanding } from "~/components/dev/ChristmasLanding.tsx";
import { colors } from "~/lib/theme.ts";

// The 3D Balata word (owner 2026-11-30: match the app icon's depth look). Same canvas as brand/balata.png, so it sits
// exactly where the phone's own launch screen (app.json expo-splash-screen, same image, 280 wide) drew it.
const LOGO_3D = require("../../assets/brand/balata-3d.png");

/** `preview`: drawn inside a box on another page (Building blocks), so it leaves that page's status bar alone. */
export function LoadingScreen({ preview = false, landing = false, theme }: { preview?: boolean; landing?: boolean; theme?: "general" | "christmas-1" }) {
  const christmas = (theme ?? Constants.expoConfig?.extra?.launchTheme ?? (__DEV__ ? "christmas-1" : "general")) === "christmas-1";
  if (christmas) return <View style={styles.christmas}>{!preview && <StatusBar style="light" />}<ChristmasLanding loading={!landing} /></View>;
  return <GeneralLoadingScreen preview={preview} landing={landing} />;
}

function GeneralLoadingScreen({ preview, landing }: { preview: boolean; landing: boolean }) {
  const shimmer = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(shimmer, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(shimmer, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [shimmer]);
  return (
    <View style={styles.page}>
      {!preview && <StatusBar style="light" />}
      {/* Lit from the top like the app icon; the middle is the page maroon so the launch screen hands over without a jump. */}
      <LinearGradient pointerEvents="none" colors={["#4a131b", colors.darkBackground, "#2e060a"]} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />
      <Animated.View pointerEvents="none" style={[styles.glow, { opacity: shimmer.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1] }), transform: [{ translateY: shimmer.interpolate({ inputRange: [0, 1], outputRange: [24, -18] }) }] }]}>
        <LinearGradient colors={["rgba(201,168,110,0)", "rgba(201,168,110,0.10)", "rgba(201,168,110,0.34)"]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Image source={LOGO_3D} contentFit="contain" accessibilityLabel="Balata" style={[styles.logo, landing && styles.landingLogo]} />
    </View>
  );
}

const styles = StyleSheet.create({
  christmas: { flex: 1, backgroundColor: "#3a0b11" },
  page: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.darkBackground, overflow: "hidden" },
  glow: { position: "absolute", left: 0, right: 0, bottom: -24, height: "64%" },
  logo: { width: 280, height: 94 },
  landingLogo: { width: "64%", maxWidth: 260 },
});
