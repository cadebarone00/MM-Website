import { Image } from "expo-image";
import { StyleSheet, type StyleProp, type ImageStyle } from "react-native";
import { appTheme, colors } from "~/lib/theme.ts";

const logo = require("../../assets/brand/balata.png");
// The transparent landing layer contains the complete Christmas wordmark, centered on its canvas.
const christmasLogo = require("../../assets/landing-christmas-wordmark.png");

export function BalataLogo({ light = false, style }: { light?: boolean; style?: StyleProp<ImageStyle> }) {
  const christmas = appTheme === "christmas-1";
  return <Image source={christmas ? christmasLogo : logo} contentFit={christmas ? "cover" : "contain"} accessibilityLabel="Balata" style={[styles.logo, !christmas && light && styles.light, style]} />;
}

const styles = StyleSheet.create({
  logo: { width: 280, height: 94 },
  light: { tintColor: colors.white },
});
