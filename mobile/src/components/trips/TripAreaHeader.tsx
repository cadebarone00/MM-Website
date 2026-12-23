import { BackButton } from "~/components/BackButton.tsx";
﻿import type { ReactNode } from "react";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, spectralCapCenter } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/** Matches the trip name and menu row, replacing the menu with Back. */
export function TripAreaHeader({ title, onBack, backLabel = "Back", right }: { title: string; onBack: () => void; backLabel?: string; right?: ReactNode }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={styles.row}>
    <BackButton onPress={onBack} label={backLabel} />
    {title ? <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>{title}</Text> : <View style={styles.title} />}
    {right}
  </View>;
}
const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  row: { height: 44, flexDirection: "row", alignItems: "center", paddingHorizontal: gutter },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  title: { flex: 1, color: colors.cream, fontFamily: fonts.bold, fontSize: 24, letterSpacing: -0.4, ...spectralCapCenter(24) },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
