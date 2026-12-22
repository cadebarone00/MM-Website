import { useRef, useState, type ComponentRef } from "react";
﻿import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import { SymbolView } from "expo-symbols";
import { Platform, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { colors, minTap, withAlpha } from "~/lib/theme.ts";

const nativeGlass = Platform.OS === "ios" && isGlassEffectAPIAvailable() && isLiquidGlassAvailable();

/** Circular back control with native Liquid Glass where supported and a high-contrast fallback. */
// titleGap: extra room between the circle and whatever sits to its right, like a page title (owner 2026-12-21: titles were
// too close to the glass circle, +6). Rows that keep something centered between Back and a same-size spacer pass 0.
export function BackButton({ onPress, label = "Back", tone = "dark", titleGap = 6 }: { onPress: () => void; label?: string; tone?: "light" | "dark"; titleGap?: number }) {
  const anchor = useRef<ComponentRef<typeof View>>(null);
  const [offset, setOffset] = useState(0);
  const offsetRef = useRef(0);
  const { width } = useWindowDimensions();
  const align = (tries = 0) => anchor.current?.measureInWindow((x) => {
    // Still sliding in (owner 2026-12-15: App Settings from the side menu measured mid-slide and pushed Back off the
    // screen): measure again once the slide has settled.
    if ((x - offsetRef.current < -40 || x - offsetRef.current > width / 2) && tries < 5) { setTimeout(() => align(tries + 1), 150); return; }
    const next = 16 - (x - offsetRef.current) - (minTap - 40) / 2;
    if (Math.abs(next - offsetRef.current) > 0.5) { offsetRef.current = next; setOffset(next); }
  });
  return <View ref={anchor} collapsable={false} onLayout={() => align()} style={[styles.anchor, { marginLeft: offset, marginRight: -offset + titleGap }]} key={width}>
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.touch, pressed && styles.pressed]}>
    <View pointerEvents="none" style={[styles.circle, tone === "light" ? styles.light : styles.dark]}>
      {nativeGlass && <GlassView pointerEvents="none" glassEffectStyle="regular" colorScheme={tone} style={styles.glass} />}
      <SymbolView name="chevron.left" size={19} weight="semibold" tintColor={tone === "dark" ? colors.cream : colors.ink} />
    </View>
    </Pressable>
  </View>;
}
const styles = StyleSheet.create({
  anchor: { width: minTap, height: minTap },
  touch: { width: minTap, height: minTap, alignItems: "center", justifyContent: "center" },
  circle: { width: 40, height: 40, borderRadius: 20, overflow: "hidden", alignItems: "center", justifyContent: "center", borderWidth: StyleSheet.hairlineWidth },
  dark: { backgroundColor: withAlpha(colors.cream, 0.12), borderColor: withAlpha(colors.cream, 0.2) },
  light: { backgroundColor: withAlpha(colors.ink, 0.08), borderColor: withAlpha(colors.ink, 0.14) },
  glass: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, borderRadius: 20 },
  pressed: { opacity: 0.7 },
});
