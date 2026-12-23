import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { Pressable, StyleSheet } from "react-native";
import { Text } from "~/components/Text.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { LitEdges } from "~/components/LivingLight.tsx";
import { colors, fonts, radius } from "~/lib/theme.ts";

/**
 * Create / Join at the top of Golf Trips, Tourneys and Leagues (owner 2026-11-30): the match box look, the same lifted
 * depth and no outline. Two sit side by side, each taking half the row. On a LivingLight page (owner 2026-12-21) their gold
 * edge catches the drifting light (LitEdges); anywhere else they look exactly as before.
 */
export function ActionBox({ icon, label, onPress }: { icon: SymbolViewProps["name"]; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.press, pressed && styles.pressed]}>
      <GoldBox outline="none" style={styles.box}>
        <SymbolView name={icon} size={17} tintColor={colors.avatarGold} weight="bold" />
        <Text style={styles.text}>{label}</Text>
      </GoldBox>
      <LitEdges radius={radius.card} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  press: { flex: 1 },
  pressed: { opacity: 0.7 },
  box: { minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  text: { fontFamily: fonts.bold, fontSize: 17, color: colors.avatarGold },
});
