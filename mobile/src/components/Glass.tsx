import { createContext, useContext } from "react";
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import { Platform, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { colors, withAlpha } from "~/lib/theme.ts";

/** True on iPhones that can draw Apple's Liquid Glass (iOS 26+). Everyone else keeps the plain look. */
export const nativeGlass = Platform.OS === "ios" && isGlassEffectAPIAvailable() && isLiquidGlassAvailable();

/** Subtle gold highlight for selected Liquid Glass controls. */
export const glassGoldTint = withAlpha(colors.gold, 0.18);

/** Lets a simulator switch Liquid Glass off to compare (spec "Golf Trip Home, Apple look"). On everywhere else. */
export const GlassSwitch = createContext(true);

/** True when this screen should draw glass: the phone can, and the simulator hasn't switched it off. */
export function useGlass(): boolean {
  return useContext(GlassSwitch) && nativeGlass;
}

/**
 * Apple's Liquid Glass behind a button: drop it in as the first child of a rounded, overflow-hidden box and make that box's
 * background see-through when glass is on. `tint` colors the glass (e.g. cream for a light pill).
 */
export function GlassBacking({ radius, tone = "dark", tint, style }: { radius: number; tone?: "light" | "dark"; tint?: string; style?: StyleProp<ViewStyle> }) {
  if (!useGlass()) return null;
  return <GlassView pointerEvents="none" glassEffectStyle="regular" colorScheme={tone} tintColor={tint}
    style={[StyleSheet.absoluteFill, { borderRadius: radius }, style]} />;
}
