import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, withAlpha } from "~/lib/theme.ts";

/**
 * Apple's stepper (native iOS step 2, owner 2026-12-16): one grey rounded pill split into − | +, like iPhone Settings.
 * The number it changes is shown next to it by the caller. A light tap on each press; an end that can't go further dims.
 */
export function AppleStepper({ label, onMinus, onPlus, minusDisabled = false, plusDisabled = false, disabled = false, small = false, style }: {
  label: string; onMinus: () => void; onPlus: () => void; minusDisabled?: boolean; plusDisabled?: boolean; disabled?: boolean;
  /** A shorter pill for tight rows. */ small?: boolean; style?: StyleProp<ViewStyle> }) {
  const press = (go: () => void) => () => { void Haptics.selectionAsync().catch(() => undefined); go(); };
  const half = (sign: "minus" | "plus", off: boolean, go: () => void) =>
    <Pressable accessibilityRole="button" accessibilityLabel={`${sign === "minus" ? "Less" : "More"} ${label}`} accessibilityState={{ disabled: disabled || off }}
      disabled={disabled || off} hitSlop={small ? { top: 8, bottom: 8 } : { top: 6, bottom: 6 }} onPress={press(go)} style={({ pressed }) => [styles.half, small && styles.halfSmall, pressed && styles.pressed]}>
      <SymbolView name={sign} size={small ? 13 : 15} weight="semibold" tintColor={disabled || off ? DIM : colors.cream} />
    </Pressable>;
  return <View style={[styles.pill, small && styles.pillSmall, disabled && styles.dim, style]}>
    {half("minus", minusDisabled, onMinus)}
    <View style={[styles.divider, small && styles.dividerSmall]} />
    {half("plus", plusDisabled, onPlus)}
  </View>;
}

const DIM = withAlpha(colors.cream, 0.3);
const styles = StyleSheet.create({
  // Apple's stepper: 94 × 32, 8pt corners, grey fill, a thin line between the halves.
  pill: { flexDirection: "row", alignItems: "center", width: 94, height: 32, borderRadius: 8, backgroundColor: "rgba(118,118,128,0.24)", overflow: "hidden" },
  pillSmall: { width: 80, height: 28 },
  half: { flex: 1, height: 32, alignItems: "center", justifyContent: "center" },
  halfSmall: { height: 28 },
  pressed: { backgroundColor: withAlpha(colors.white, 0.12) },
  divider: { width: StyleSheet.hairlineWidth * 2, height: 18, backgroundColor: withAlpha(colors.cream, 0.25) },
  dividerSmall: { height: 15 },
  dim: { opacity: 0.5 },
});
