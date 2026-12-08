import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { lift } from "~/lib/theme.ts";

/**
 * Hanging panel (owner 2026-12-08: "save that outline style, might want to use it"): a see-through black box that hangs
 * from the top edge of whatever it's in. Flat on top (no top line), curved bottom corners, thin gold outline down the sides
 * and along the bottom, a touch darker at the top. First tried as the Play box scoreboard; not used anywhere right now.
 * Place it with `style` (it's absolute at the top by default: pass left / right / height).
 */
export function HangingPanel({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.panel, style]}>
      <LinearGradient pointerEvents="none" colors={["rgba(0,0,0,0.66)", "rgba(0,0,0,0.5)"]} style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { position: "absolute", top: 0, left: 18, right: 18, height: 124, paddingHorizontal: 14, alignItems: "center", justifyContent: "center", gap: 4,
    overflow: "hidden", borderWidth: 1, borderTopWidth: 0, borderColor: lift.goldLine, borderBottomLeftRadius: 14, borderBottomRightRadius: 14 },
});
