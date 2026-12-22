import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";
import { colors, withAlpha } from "~/lib/theme.ts";

/** Shared green launch background with a soft white glow. */
export function LaunchBackdrop() {
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <LinearGradient colors={["#205440", colors.darkBackground, "#0e3023"]} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />
    <LinearGradient colors={[withAlpha(colors.white, 0), withAlpha(colors.white, 0.08), withAlpha(colors.white, 0.3)]} locations={[0, 0.55, 1]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "64%" }} />
  </View>;
}
