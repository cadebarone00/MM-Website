import * as Haptics from "expo-haptics";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Text } from "~/components/Text.tsx";
import { colors, maroonMastersColors, fonts, minTap, withAlpha } from "~/lib/theme.ts";
import { GlassBacking, glassGoldTint, useGlass } from "~/components/Glass.tsx";

import { useMaroonMastersMod } from "~/lib/tripModContext.ts";

type Variant = "primary" | "secondary" | "secondaryOnDark" | "danger" | "dark" | "glass" | "glassLight" | "glassGold";

/**
 * The one button. Quiet luxury (owner 2026-12-21): every button is a long, fully rounded pill.
 * - glass (and the older primary / secondaryOnDark names): on dark pages. Liquid Glass where the phone has it, a soft
 *   see-through cream pill elsewhere, cream words.
 * - glassLight (and the older dark / secondary names): on cream or white. A light frosted pill with dark words.
 * - glassGold: on dark pages, the gold-tinted glass with gold words (course page Create Round, owner 2026-12-23).
 * - danger: stays red, so delete / leave still stands out.
 * Always 52pt tall (loading swaps the label for a spinner without changing size); a light tap on press.
 */
export function Button({ label, onPress, variant = "primary", disabled = false, loading = false, style, icon }: {
  label: string; onPress: () => void; variant?: Variant; disabled?: boolean; loading?: boolean; style?: StyleProp<ViewStyle>; icon?: SFSymbol;
}) {
  const look = (useMaroonMastersMod() ? maroonLooks : looks)[variant];
  const nativeGlass = useGlass();
  const glass = look.glass !== undefined;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); onPress(); }}
      style={({ pressed }) => [styles.base, look.box, glass && nativeGlass && styles.glassOn, pressed && styles.pressed, (disabled || loading) && styles.disabled, style]}
    >
      {glass && <GlassBacking radius={PILL_HEIGHT / 2} tone={look.glass} tint={look.tint} />}
      {loading ? <ActivityIndicator color={look.text.color} /> : <View style={styles.row}>
        {icon && <SymbolView name={icon} size={18} weight="semibold" tintColor={look.text.color} />}
        <Text style={[styles.label, look.text]}>{label}</Text>
      </View>}
    </Pressable>
  );
}

const PILL_HEIGHT = 52;

const styles = StyleSheet.create({
  base: { height: PILL_HEIGHT, minHeight: minTap, borderRadius: PILL_HEIGHT / 2, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  label: { fontFamily: fonts.semibold, fontSize: 17 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.5 },
  glassOn: { backgroundColor: "transparent" },
});

type Look = { box: ViewStyle; text: { color: string }; glass?: "dark" | "light"; tint?: string };

const makeLooks = (colors: typeof import("~/lib/theme.ts").colors): Record<Variant, Look> => {
  const glass: Look = { glass: "dark", box: { overflow: "hidden", backgroundColor: withAlpha(colors.cream, 0.12), borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.cream, 0.35) },
    text: { color: colors.cream } };
  const glassLight: Look = { glass: "light", box: { overflow: "hidden", backgroundColor: `${colors.darkBackground}0f`, borderWidth: StyleSheet.hairlineWidth, borderColor: `${colors.darkBackground}47` },
    text: { color: colors.darkBackground } };
  const glassGold: Look = { glass: "dark", tint: glassGoldTint, box: { overflow: "hidden", backgroundColor: withAlpha(colors.avatarGold, 0.1), borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.avatarGold, 0.5) },
    text: { color: colors.goldBright } };
  return {
    glass, primary: glass, secondaryOnDark: glass, glassGold,
    glassLight, dark: glassLight, secondary: glassLight,
    danger: { box: { backgroundColor: colors.error }, text: { color: colors.white } },
  };
};
const looks = makeLooks(colors);
const maroonLooks = makeLooks(maroonMastersColors as unknown as typeof colors);
