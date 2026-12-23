import { Pressable, StyleSheet } from "react-native";
import { Text } from "~/components/Text.tsx";
import { colors, fonts, minTap, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { GlassBacking, glassGoldTint } from "~/components/Glass.tsx";

/**
 * The top-right Save (owner 2026-11-30: every screen's Save matches Edit profile's): bold gold "Save" text, no pill,
 * dimmed until there's something to save; "Saving…" while it saves.
 */
export function SaveButton({ onPress, disabled = false, saving = false, label = "Save", glass = false }: { onPress: () => void; disabled?: boolean; saving?: boolean; label?: string; glass?: boolean }) {
  const off = disabled || saving;
  const tripColors = useTripColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: off, busy: saving }} disabled={off} onPress={onPress}
      style={({ pressed }) => [styles.button, glass && styles.glassButton, glass && { borderColor: withAlpha(tripColors.avatarGold, 0.45), backgroundColor: withAlpha(tripColors.avatarGold, 0.08) }, pressed && styles.pressed]}>
      {glass && <GlassBacking radius={radius.pill} tint={glassGoldTint} />}
      <Text style={[styles.text, { color: tripColors.goldBright }, off && styles.off]}>{saving ? "Saving…" : label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minWidth: minTap + 12, height: minTap, alignItems: "center", justifyContent: "center" },
  glassButton: { minWidth: 76, height: 38, paddingHorizontal: 14, borderRadius: radius.pill, overflow: "hidden", borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.avatarGold, 0.45), backgroundColor: withAlpha(colors.avatarGold, 0.08) },
  pressed: { opacity: 0.7 },
  text: { fontFamily: fonts.bold, fontSize: 16, color: colors.goldBright },
  off: { opacity: 0.4 },
});
