import { StyleSheet, Text, View } from "react-native";
import { Image } from "react-native";
import type { BoardAd } from "@/lib/platform/boardAds";
import { colors, fonts } from "~/lib/theme.ts";

/** First-party banners for the Play scoreboard. The text faces the screen on each side. */
export function BalataBoardBanner({ side }: { side: "left" | "right" }) {
  const left = side === "left";
  return (
    <View accessible accessibilityLabel={left ? "Balata" : "Golf"} style={[styles.panel, { backgroundColor: left ? "#173e2f" : colors.maroon500 }]}>
      <Text numberOfLines={1} style={[styles.text, { color: "#ffffff", transform: [{ translateX: left ? 1 : -1 }, { rotate: left ? "-90deg" : "90deg" }] }]}>{left ? "Balata" : "Golf"}</Text>
    </View>
  );
}

export function balataBoardSponsors() {
  return { left: <BalataBoardBanner side="left" />, right: <BalataBoardBanner side="right" /> };
}

/** Event branding fills the same angled panels; team colors are used only when the event supplies them. */
export function EventBoardBanner({ side, name, color }: { side: "left" | "right"; name: string; color: string }) {
  const left = side === "left";
  return <View accessible accessibilityLabel={name} style={[styles.panel, { backgroundColor: color }]}>
    <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.65} style={[styles.text, { color: color.toLowerCase() === "#ffffff" || color.toLowerCase() === "#fff" ? "#50131d" : "#ffffff", transform: [{ translateX: left ? 1 : -1 }, { rotate: left ? "-90deg" : "90deg" }] }]}>{name}</Text>
  </View>;
}

export function AdBoardBanner({ ad, side }: { ad: BoardAd; side: "left" | "right" }) {
  const degrees = side === "left" ? "-90deg" : "90deg";
  return <View accessible accessibilityLabel={ad.text || "Sponsor"} style={[styles.panel, { backgroundColor: ad.background, overflow: "hidden" }]}>
    {!!ad.image && <Image source={{ uri: ad.image }} resizeMode="cover" style={StyleSheet.absoluteFill} />}
    <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.65} style={[styles.text, { color: ad.color, transform: [{ translateX: side === "left" ? 1 : -1 }, { rotate: degrees }] }]}>{ad.text}</Text>
  </View>;
}

const styles = StyleSheet.create({
  panel: { flex: 1, alignItems: "center", justifyContent: "center" },
  text: { width: 145, textAlign: "center", fontFamily: fonts.bold, fontSize: 16, lineHeight: 17, includeFontPadding: false, letterSpacing: 0.5 },
});
