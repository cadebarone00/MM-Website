import { useEffect, useState } from "react";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { LoadingScreen } from "~/components/LoadingScreen.tsx";
import { ChristmasLanding } from "~/components/dev/ChristmasLanding.tsx";
import { appTheme, colors, fonts, radius } from "~/lib/theme.ts";
import { APP_ICON_LIBRARY, type AppIconId } from "@/lib/branding/appIconLibrary";

const ICON = require("../../../assets/icon-green.png");
const ICONS: Record<AppIconId, number> = { "general-1": ICON, "christmas-1": require("../../../assets/icon-christmas-green.png") };
const LOGO_3D = require("../../../assets/brand/balata-3d.png");
const OTHER_APPS = ["Clock", "Notes", "Music", "Maps", "Mail", null, "Camera", "Wallet"] as const;
const LAUNCH_MS = 1200;

/**
 * Dev only (Building blocks → Screens): the Balata home-screen icon (owner 2026-11-30: full "Balata" on maroon), and
 * what tapping it looks like: the phone's own launch screen (app.json expo-splash-screen: same white Balata on the
 * page maroon), then the app's LoadingScreen. Tap the icon to play it.
 */
export function AppLaunchPreview() {
  const [phase, setPhase] = useState<"off" | "launch" | "loading" | "landing">("off");
  const [selected, setSelected] = useState<AppIconId>(appTheme === "christmas-1" ? "christmas-1" : "general-1");
  useEffect(() => {
    if (phase !== "launch") return;
    const timer = setTimeout(() => setPhase("loading"), LAUNCH_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  return (
    <View style={styles.wrap}>
      {(["General", "Christmas"] as const).map((category) => <View key={category} style={styles.group}>
        <Text style={styles.groupTitle}>{category}</Text>
        <View style={styles.choices}>{APP_ICON_LIBRARY.filter((item) => item.category === category).map((item) => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={item.label} accessibilityState={{ selected: selected === item.id }} onPress={() => setSelected(item.id)} style={[styles.choice, selected === item.id && styles.choiceActive]}>
          <Image source={ICONS[item.id]} style={styles.libraryIcon} /><Text style={styles.choiceText}>{item.label}</Text>
        </Pressable>)}</View>
      </View>)}
      <LinearGradient colors={["#2a466e", "#4a5a5c", "#626c50"]} style={styles.home}>
        {OTHER_APPS.map((name, i) => name ? (
          <View key={name} style={styles.app}>
            <View style={[styles.tile, { backgroundColor: ["#5c5c60", "#c67a3e", "#46955a"][i % 3] }]} />
            <Text style={styles.label}>{name}</Text>
          </View>
        ) : (
          <Pressable key="balata" accessibilityRole="button" accessibilityLabel="Open Balata (launch preview)" onPress={() => setPhase("launch")} style={styles.app}>
            <Image source={ICONS[selected]} style={styles.tile} />
            <Text style={styles.label}>Balata</Text>
          </Pressable>
        ))}
      </LinearGradient>
      <Text style={styles.hint}>Tap the Balata icon to see the app launch.</Text>
      <Pressable accessibilityRole="button" onPress={() => setPhase("landing")} style={styles.landingButton}><Text style={styles.landingButtonText}>View {selected === "christmas-1" ? "Christmas 1" : "General 1"} landing page</Text></Pressable>
      <View style={styles.sizes}>
        <View style={styles.size}><Image source={ICONS[selected]} style={styles.iphone} /><Text style={styles.sizeText}>iPhone</Text></View>
        <View style={styles.size}><Image source={ICONS[selected]} style={styles.android} /><Text style={styles.sizeText}>Android</Text></View>
      </View>
      <Modal visible={phase !== "off"} animationType="fade" onRequestClose={() => setPhase("off")}>
        <View style={styles.fill}>
          {phase !== "off" && selected === "christmas-1" && (phase === "landing" || phase === "loading") ? <ChristmasLanding loading={phase === "loading"} /> : phase === "launch" ? <View style={styles.splash}><Image source={selected === "christmas-1" ? ICONS[selected] : LOGO_3D} contentFit="contain" style={selected === "christmas-1" ? styles.christmasSplash : styles.logo} /></View> : <LoadingScreen theme="general" landing={phase === "landing"} />}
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
  group: { gap: 8 },
  groupTitle: { fontFamily: fonts.semibold, fontSize: 17, color: colors.ink },
  choices: { flexDirection: "row", gap: 8 },
  choice: { padding: 6, borderRadius: radius.toast, borderWidth: 2, borderColor: "transparent", gap: 5 },
  choiceActive: { borderColor: colors.ink },
  libraryIcon: { width: 100, height: 100, borderRadius: 20 },
  choiceText: { fontFamily: fonts.semibold, color: colors.ink },
  home: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 18, padding: 20, borderRadius: radius.sheet },
  app: { width: "22%", alignItems: "center", gap: 6 },
  tile: { width: "100%", aspectRatio: 1, borderRadius: radius.card },
  label: { fontFamily: fonts.semibold, fontSize: 12, color: colors.white },
  hint: { fontFamily: fonts.regular, fontSize: 14, color: colors.ink, opacity: 0.7 },
  landingButton: { alignSelf: "flex-start", borderRadius: 18, backgroundColor: colors.ink, paddingHorizontal: 16, paddingVertical: 10 },
  landingButtonText: { fontFamily: fonts.semibold, color: colors.white },
  sizes: { flexDirection: "row", gap: 24 },
  size: { alignItems: "center", gap: 6 },
  iphone: { width: 88, height: 88, borderRadius: 20 },
  android: { width: 88, height: 88, borderRadius: 44 },
  sizeText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  fill: { flex: 1 },
  logo: { width: 280, height: 94 },
  christmasSplash: { width: 280, height: 280 },
  splash: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.darkBackground },
  close: { position: "absolute", top: 55, right: 16, width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  closeText: { color: colors.cream, fontSize: 32 },
});
