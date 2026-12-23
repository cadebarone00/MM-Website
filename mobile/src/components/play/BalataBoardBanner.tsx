import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import type { BoardAd } from "@/lib/platform/boardAds";
import { colors, fonts } from "~/lib/theme.ts";

/** First-party banners for the Play scoreboard. The text faces the screen on each side. */
export function BalataBoardBanner({ side }: { side: "left" | "right" }) {
  const left = side === "left";
  return (
    <View accessible accessibilityLabel={left ? "Balata" : "Golf"} style={[styles.panel, { backgroundColor: left ? "#173e2f" : colors.control }]}>
      <BannerText side={side} color={colors.white} text={left ? "Balata" : "Golf"} />
    </View>
  );
}

export function balataBoardSponsors() {
  return { left: <BalataBoardBanner side="left" />, right: <BalataBoardBanner side="right" /> };
}

/** Event branding fills the same angled panels; team colors are used only when the event supplies them. */
export function EventBoardBanner({ side, name, color }: { side: "left" | "right"; name: string; color: string }) {
  return <View accessible accessibilityLabel={name} style={[styles.panel, { backgroundColor: color }]}>
    <BannerText side={side} color={color.toLowerCase() === colors.white || color.toLowerCase() === colors.white ? "#50131d" : colors.white} text={name} />
  </View>;
}

export function AdBoardBanner({ ad, side }: { ad: BoardAd; side: "left" | "right" }) {
  return <View accessible accessibilityLabel={ad.text || "Sponsor"} style={[styles.panel, { backgroundColor: ad.background, overflow: "hidden" }]}>
    {!!ad.image && <Image source={{ uri: ad.image }} contentFit="cover" cachePolicy="memory-disk" style={StyleSheet.absoluteFill} />}
    <BannerText side={side} color={ad.color} text={ad.text} />
  </View>;
}

/** Measure in a wide box before rotating; shrink long names until they fit two lines. */
function BannerText({ side, color, text }: { side: "left" | "right"; color: string; text: string }) {
  const [size, setSize] = useState(14);
  useEffect(() => { setSize(14); }, [text]);
  return <View pointerEvents="none" style={[styles.textBox, { transform: [{ rotate: side === "left" ? "-90deg" : "90deg" }] }]}>
    <Text allowFontScaling={false} onTextLayout={event => {
      if (event.nativeEvent.lines.length > 2 && size > 1) setSize(current => Math.max(1, current - 1));
    }} style={[styles.text, { color, fontSize: size, lineHeight: size * 1.2 }]}>{text}</Text>
  </View>;
}

const styles = StyleSheet.create({
  panel: { flex: 1, alignItems: "center", justifyContent: "center" },
  textBox: { position: "absolute", width: 140, height: 36, left: "50%", top: "50%", marginLeft: -70, marginTop: -18, justifyContent: "center" },
  text: { width: 140, textAlign: "center", fontFamily: fonts.bold, includeFontPadding: false },
});
