import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Text } from "~/components/Text.tsx";
import { GlassBacking, glassGoldTint, useGlass } from "~/components/Glass.tsx";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, withAlpha, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

const white = (a: number) => `rgba(255,255,255,${a})`;

/**
 * Apple Liquid Glass segmented control (owner 2026-12-13, iOS 26): a glass capsule with the chosen segment as a gold-tinted
 * glass thumb and gold text. Phones without Liquid Glass get the same capsule, see-through. Used by the Golf tab's
 * Board · Games · Stats · Predict and Team / Indi pills and by Predict's own switches. `small` = the % / × switch size.
 * `bare` = no capsule around the row, only the chosen one's glass pill (owner 2026-12-13, Golf sections). `corner` = the
 * chosen pill's corner radius (rounds: our rounded rectangle); `fit` = each one as wide as its words (a scrolling row).
 */
export function GlassSegments<T extends string>({ items, value, onPress, label, small = false, bare = false, corner = 999, fit = false, role = "tab", style, disabled = false }: {
  items: { id: T; text: ReactNode; expanded?: boolean; hint?: string }[]; value: T; onPress: (id: T) => void; label: string;
  small?: boolean; bare?: boolean; corner?: number; fit?: boolean; role?: "tab" | "radio"; style?: StyleProp<ViewStyle>; disabled?: boolean;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const glass = useGlass();
  return <View style={[styles.seg, !glass && !bare && styles.segPlain, disabled && styles.disabled, style]} pointerEvents={disabled ? "none" : "auto"} accessibilityRole={role === "radio" ? "radiogroup" : "tablist"} accessibilityLabel={label} accessibilityState={{ disabled }}>
    {!bare && <GlassBacking radius={999} />}
    {items.map(({ id, text, expanded, hint }) => {
      const on = id === value;
      return <Pressable key={id} disabled={disabled} accessibilityRole={role} accessibilityState={role === "radio" ? { checked: on, disabled } : { selected: on, expanded, disabled }} accessibilityHint={hint}
        hitSlop={small ? 8 : 0} onPress={() => onPress(id)}
        style={({ pressed }) => [styles.item, small && styles.itemSmall, fit && styles.itemFit, { borderRadius: corner }, on && !glass && styles.onPlain, pressed && { opacity: 0.75 }]}>
        {on && <GlassBacking radius={corner} tint={glassGoldTint} />}
        <Text style={[styles.text, small && styles.textSmall, on && styles.textOn]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{text}</Text>
      </Pressable>;
    })}
  </View>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  seg: { flexDirection: "row", marginHorizontal: gutter, padding: 3, borderRadius: radius.pill, overflow: "hidden" },
  segPlain: { backgroundColor: white(0.07), borderWidth: StyleSheet.hairlineWidth, borderColor: white(0.16) },
  disabled: { opacity: 0.5 },
  item: { flex: 1, minHeight: 34, paddingHorizontal: 8, borderRadius: radius.pill, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  itemFit: { flex: 0, paddingHorizontal: 20 },
  itemSmall: { flex: 0, minWidth: 30, minHeight: 24, paddingHorizontal: 9 },
  onPlain: { backgroundColor: withAlpha(colors.avatarGold, 0.16) },
  text: { fontFamily: fonts.bold, fontSize: 15, letterSpacing: 0.3, color: withAlpha(colors.cream, 0.7) },
  textSmall: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0 },
  textOn: { color: colors.avatarGold },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
