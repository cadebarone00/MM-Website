import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "~/lib/theme.ts";

/**
 * A button painted on the fairway (owner 2026-12-08: Play + Import get the "on the grass" look). Put it in a row that is
 * tipped back (rotateX) so the paint lies flat on the turf like TV's on-field graphics. "gold" = a gold painted block with dark letters (Play); "white" = a
 * white painted outline with white letters (Import).
 */
export function GrassButton({ label, tone, onPress, disabled = false, accessibilityLabel }: {
  label: string; tone: "gold" | "white"; onPress: () => void; disabled?: boolean; accessibilityLabel?: string;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.hit, (pressed || disabled) && styles.dim]}>
      <View style={[styles.paint, tone === "gold" ? styles.gold : styles.white]}>
        <Text style={[styles.text, tone === "gold" ? styles.goldText : styles.whiteText]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{label.toUpperCase()}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: { flex: 1, height: 56, justifyContent: "center" },
  dim: { opacity: 0.6 },
  // Flat paint; the caller tips the row back so side-by-side buttons share one patch of grass and stay parallel.
  paint: { height: 54, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  // Paint is slightly see-through so the turf shows through it.
  gold: { backgroundColor: "rgba(241,231,168,0.86)" },
  white: { borderWidth: 3, borderColor: "rgba(255,255,255,0.85)", backgroundColor: "rgba(255,255,255,0.08)" },
  // Our font (Spectral) in caps — Barlow is only for tiny labels (owner font rule).
  text: { fontFamily: fonts.bold, fontSize: 30, letterSpacing: 3 },
  goldText: { color: colors.ink },
  whiteText: { color: "rgba(255,255,255,0.9)", textShadowColor: "rgba(0,40,10,0.35)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
});
