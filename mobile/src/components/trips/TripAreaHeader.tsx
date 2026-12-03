import type { ReactNode } from "react";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts, gutter, spectralCapCenter } from "~/lib/theme.ts";

/** Matches the trip name and menu row, replacing the menu with Back. */
export function TripAreaHeader({ title, onBack, backLabel = "Back", right }: { title: string; onBack: () => void; backLabel?: string; right?: ReactNode }) {
  return <View style={styles.row}>
    <Pressable accessibilityRole="button" accessibilityLabel={backLabel} onPress={onBack} style={styles.back}><SymbolView name="chevron.left" size={22} tintColor={colors.cream} /></Pressable>
    {title ? <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>{title}</Text> : <View style={styles.title} />}
    {right}
  </View>;
}
const styles = StyleSheet.create({
  row: { height: 44, flexDirection: "row", alignItems: "center", paddingHorizontal: gutter },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  title: { flex: 1, color: colors.cream, fontFamily: fonts.bold, fontSize: 24, letterSpacing: -0.4, ...spectralCapCenter(24) },
});
