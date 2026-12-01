import { useEffect, useState } from "react";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { LoadingScreen } from "~/components/LoadingScreen.tsx";
import { colors, fonts } from "~/lib/theme.ts";

const ICON = require("../../../assets/icon.png");
const LOGO_3D = require("../../../assets/brand/balata-3d.png");
const OTHER_APPS = ["Clock", "Notes", "Music", "Maps", "Mail", null, "Camera", "Wallet"] as const;
const LAUNCH_MS = 1200;

/**
 * Dev only (Building blocks → Screens): the Balata home-screen icon (owner 2026-11-30: full "Balata" on maroon), and
 * what tapping it looks like: the phone's own launch screen (app.json expo-splash-screen: same white Balata on the
 * page maroon), then the app's LoadingScreen. Tap the icon to play it.
 */
export function AppLaunchPreview() {
  const [phase, setPhase] = useState<"off" | "launch" | "loading">("off");
  useEffect(() => {
    if (phase !== "launch") return;
    const timer = setTimeout(() => setPhase("loading"), LAUNCH_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  return (
    <View style={styles.wrap}>
      <LinearGradient colors={["#2a466e", "#4a5a5c", "#626c50"]} style={styles.home}>
        {OTHER_APPS.map((name, i) => name ? (
          <View key={name} style={styles.app}>
            <View style={[styles.tile, { backgroundColor: ["#5c5c60", "#c67a3e", "#46955a"][i % 3] }]} />
            <Text style={styles.label}>{name}</Text>
          </View>
        ) : (
          <Pressable key="balata" accessibilityRole="button" accessibilityLabel="Open Balata (launch preview)" onPress={() => setPhase("launch")} style={styles.app}>
            <Image source={ICON} style={styles.tile} />
            <Text style={styles.label}>Balata</Text>
          </Pressable>
        ))}
      </LinearGradient>
      <Text style={styles.hint}>Tap the Balata icon to see the app launch.</Text>
      <View style={styles.sizes}>
        <View style={styles.size}><Image source={ICON} style={styles.iphone} /><Text style={styles.sizeText}>iPhone</Text></View>
        <View style={styles.size}><Image source={ICON} style={styles.android} /><Text style={styles.sizeText}>Android</Text></View>
      </View>
      <Modal visible={phase !== "off"} animationType="fade" onRequestClose={() => setPhase("off")}>
        <View style={styles.fill}>
          {phase === "launch" ? <View style={styles.splash}><Image source={LOGO_3D} contentFit="contain" style={styles.logo} /></View> : <LoadingScreen />}
          <Pressable accessibilityRole="button" accessibilityLabel="Close launch preview" onPress={() => setPhase("off")} style={styles.close}>
            <Text style={styles.closeText}>×</Text>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  home: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 18, padding: 20, borderRadius: 24 },
  app: { width: "22%", alignItems: "center", gap: 6 },
  tile: { width: "100%", aspectRatio: 1, borderRadius: 16 },
  label: { fontFamily: fonts.semibold, fontSize: 12, color: "#ffffff" },
  hint: { fontFamily: fonts.regular, fontSize: 14, color: colors.ink, opacity: 0.7 },
  sizes: { flexDirection: "row", gap: 24 },
  size: { alignItems: "center", gap: 6 },
  iphone: { width: 88, height: 88, borderRadius: 20 },
  android: { width: 88, height: 88, borderRadius: 44 },
  sizeText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  fill: { flex: 1 },
  logo: { width: 280, height: 94 },
  splash: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.darkBackground },
  close: { position: "absolute", top: 55, right: 16, width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  closeText: { color: colors.cream, fontSize: 32 },
});
