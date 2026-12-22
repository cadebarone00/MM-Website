import { type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors as defaultColors } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { glowColor } from "~/lib/predictGlow.ts";

/** Predict's glow color: Balata green, maroon on a Maroon Masters trip. */
export function usePredictGlowColor(): string {
  return glowColor(useTripColors() !== defaultColors);
}

/** A hex color at an opacity, as #rrggbbaa. */
const alpha = (hex: string, a: number) => `${hex}${Math.round(Math.min(1, Math.max(0, a)) * 255).toString(16).padStart(2, "0")}`;

/**
 * The still green glow (owner 2026-12-21, reference "analytics" app). "box": rises from a box's bottom edge, gone before
 * the middle. "sheet": a slide-up fades from dark at the top into green at the bottom, so the color flows all the way down.
 * Put it first inside something that clips (overflow hidden); it never takes taps.
 */
export function GlowBackdrop({ mode, strength }: { mode: "box" | "sheet"; strength?: number }) {
  const color = usePredictGlowColor();
  const a = strength ?? (mode === "box" ? 0.55 : 0.7);
  const stops = mode === "box"
    ? { colors: [alpha(color, 0), alpha(color, a * 0.35), alpha(color, a)] as const, locations: [0.45, 0.75, 1] as const }
    : { colors: [alpha(color, 0), alpha(color, a * 0.45), alpha(color, a)] as const, locations: [0.3, 0.7, 1] as const };
  return <LinearGradient pointerEvents="none" colors={stops.colors} locations={stops.locations} style={StyleSheet.absoluteFill} />;
}

/** A frosted glass tile sitting in the glow (reference's left phones): light see-through fill and a hairline light edge. */
export function GlassTile({ style, children }: { style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return <View style={[styles.tile, style]}>{children}</View>;
}

/**
 * A Predict bet box (reference's right phone): dark glass with the green glow rising from its bottom edge. Margins,
 * padding and gap come from `style`; the box's look (fill, edge, corners) is its own.
 */
export function PredictCard({ style, children, accessibilityLabel }: { style?: StyleProp<ViewStyle>; children?: ReactNode; accessibilityLabel?: string }) {
  return <View accessibilityLabel={accessibilityLabel} style={[style, styles.card]}>
    <GlowBackdrop mode="box" />
    {children}
  </View>;
}

const styles = StyleSheet.create({
  tile: { backgroundColor: "rgba(255,255,255,0.07)", borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(255,255,255,0.16)", borderRadius: 16, overflow: "hidden" },
  card: { backgroundColor: "rgba(0,0,0,0.28)", borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(255,255,255,0.14)", borderRadius: 18, overflow: "hidden" },
});
