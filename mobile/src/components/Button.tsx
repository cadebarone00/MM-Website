import * as Haptics from "expo-haptics";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, maroonMastersColors, fonts, minTap, radius } from "~/lib/theme.ts";
import { GlassBacking, useGlass } from "~/components/Glass.tsx";

import { useMaroonMastersMod } from "~/lib/tripModContext.ts";

type Variant = "primary" | "secondary" | "secondaryOnDark" | "danger" | "dark" | "glass";

/**
 * The one button. primary = gold, secondary = maroon outline, secondaryOnDark = gold outline (on maroon cards), danger = red, dark = maroon fill,
 * glass = the quiet-luxury long pill (owner 2026-12-21: Welcome, Log in, Sign up and the sign-up steps): Liquid Glass where the phone
 * has it, a soft see-through cream pill elsewhere, cream words.
 * Always the same height (loading swaps the label for a spinner without changing size); a light tap on press.
 */
export function Button({ label, onPress, variant = "primary", disabled = false, loading = false, style, icon }: {
  label: string; onPress: () => void; variant?: Variant; disabled?: boolean; loading?: boolean; style?: StyleProp<ViewStyle>; icon?: SFSymbol;
}) {
  const look = (useMaroonMastersMod() ? maroonLooks : looks)[variant];
  const nativeGlass = useGlass();
  const glass = variant === "glass";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); onPress(); }}
      style={({ pressed }) => [styles.base, look.box, glass && nativeGlass && styles.glassOn, pressed && styles.pressed, (disabled || loading) && styles.disabled, style]}
    >
      {glass && <GlassBacking radius={GLASS_HEIGHT / 2} />}
      {loading ? <ActivityIndicator color={look.text.color} /> : <View style={styles.row}>
        {icon && <SymbolView name={icon} size={18} weight="semibold" tintColor={look.text.color} />}
        <Text style={[styles.label, look.text]}>{label}</Text>
      </View>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { height: 52, minHeight: minTap, borderRadius: radius.control, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  label: { fontFamily: fonts.semibold, fontSize: 17 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.5 },
  glassOn: { backgroundColor: "transparent" },
});

const GLASS_HEIGHT = 54;

const makeLooks = (colors: typeof import("~/lib/theme.ts").colors): Record<Variant, { box: ViewStyle; text: { color: string } }> => ({
  primary: { box: { backgroundColor: colors.goldBright }, text: { color: colors.maroon900 } },
  secondary: { box: { backgroundColor: "transparent", borderWidth: 1.5, borderColor: colors.maroon700 }, text: { color: colors.maroon700 } },
  secondaryOnDark: { box: { backgroundColor: "transparent", borderWidth: 1.5, borderColor: colors.goldBright }, text: { color: colors.goldBright } },
  danger: { box: { backgroundColor: colors.error }, text: { color: colors.white } },
  dark: { box: { backgroundColor: colors.maroon900 }, text: { color: colors.onMaroon } },
  glass: { box: { height: GLASS_HEIGHT, borderRadius: GLASS_HEIGHT / 2, overflow: "hidden", backgroundColor: "rgba(251,248,241,0.12)",
    borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(251,248,241,0.35)" }, text: { color: colors.cream } },
});
const looks = makeLooks(colors);
const maroonLooks = makeLooks(maroonMastersColors as unknown as typeof colors);
