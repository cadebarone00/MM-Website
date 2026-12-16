import { Pressable, StyleSheet, Text } from "react-native";
import { colors, fonts, minTap } from "~/lib/theme.ts";
import { GlassBacking, glassGoldTint } from "~/components/Glass.tsx";

/**
 * The top-right Save (owner 2026-11-30: every screen's Save matches Edit profile's): bold gold "Save" text, no pill,
 * dimmed until there's something to save; "Saving…" while it saves.
 */
export function SaveButton({ onPress, disabled = false, saving = false, label = "Save", glass = false }: { onPress: () => void; disabled?: boolean; saving?: boolean; label?: string; glass?: boolean }) {
  const off = disabled || saving;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: off, busy: saving }} disabled={off} onPress={onPress}
      style={({ pressed }) => [styles.button, glass && styles.glassButton, pressed && styles.pressed]}>
      {glass && <GlassBacking radius={999} tint={glassGoldTint} />}
      <Text style={[styles.text, off && styles.off]}>{saving ? "Saving…" : label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minWidth: minTap + 12, height: minTap, alignItems: "center", justifyContent: "center" },
  glassButton: { minWidth: 76, height: 38, paddingHorizontal: 14, borderRadius: 999, overflow: "hidden", borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(220,196,149,0.45)", backgroundColor: "rgba(220,196,149,0.08)" },
  pressed: { opacity: 0.7 },
  text: { fontFamily: fonts.bold, fontSize: 16, color: colors.goldBright },
  off: { opacity: 0.4 },
});
