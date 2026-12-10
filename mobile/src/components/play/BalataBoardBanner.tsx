import { StyleSheet, Text, View } from "react-native";
import Svg, { Polygon } from "react-native-svg";
import { Image } from "react-native";
import type { BoardAd } from "@/lib/platform/boardAds";
import { colors, fonts } from "~/lib/theme.ts";

/** First-party banners for the Play scoreboard. The text faces the screen on each side. */
export function BalataBoardBanner({ side }: { side: "left" | "right" }) {
  const left = side === "left";
  return (
    <View accessible accessibilityLabel={left ? "Balata" : "Golf"} style={styles.panel}>
      <Svg pointerEvents="none" width="100%" height="100%" viewBox="0 0 40 166" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Polygon points={left ? "0,0 40,3 40,166 0,163" : "0,3 40,0 40,163 0,166"} fill={left ? "#173e2f" : colors.maroon500} />
      </Svg>
      <Text numberOfLines={1} style={[styles.text, { color: "#ffffff", transform: [{ rotate: left ? "90deg" : "-90deg" }] }]}>{left ? "Balata" : "Golf"}</Text>
    </View>
  );
}

export function balataBoardSponsors() {
  return { left: <BalataBoardBanner side="left" />, right: <BalataBoardBanner side="right" /> };
}

/** Event branding fills the same angled panels; team colors are used only when the event supplies them. */
export function EventBoardBanner({ side, name, color }: { side: "left" | "right"; name: string; color: string }) {
  const left = side === "left";
  return <View accessible accessibilityLabel={name} style={styles.panel}>
    <Svg pointerEvents="none" width="100%" height="100%" viewBox="0 0 40 166" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
      <Polygon points={left ? "0,0 40,3 40,166 0,163" : "0,3 40,0 40,163 0,166"} fill={color} />
    </Svg>
    <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.65} style={[styles.text, { color: color.toLowerCase() === "#ffffff" || color.toLowerCase() === "#fff" ? "#50131d" : "#ffffff", transform: [{ rotate: left ? "90deg" : "-90deg" }] }]}>{name}</Text>
  </View>;
}

export function AdBoardBanner({ ad }: { ad: BoardAd }) {
  const degrees = ad.rotation === "clockwise" ? "90deg" : ad.rotation === "counterclockwise" ? "-90deg" : "0deg";
  return <View accessible accessibilityLabel={ad.text || "Sponsor"} style={[styles.panel, { backgroundColor: ad.background, overflow: "hidden" }]}>
    {!!ad.image && <Image source={{ uri: ad.image }} resizeMode="cover" style={StyleSheet.absoluteFill} />}
    <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.65} style={[styles.text, { color: ad.color, transform: [{ rotate: degrees }] }]}>{ad.text}</Text>
  </View>;
}

const styles = StyleSheet.create({
  panel: { flex: 1, alignItems: "center", justifyContent: "center" },
  text: { width: 145, textAlign: "center", fontFamily: fonts.bold, fontSize: 16, letterSpacing: 0.5 },
});
