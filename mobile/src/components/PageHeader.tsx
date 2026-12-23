import type { ReactNode } from "react";
import { BackButton } from "~/components/BackButton.tsx";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { colors, fonts, minTap } from "~/lib/theme.ts";

/** A page's top row: optional back arrow, the title, optional gear on the right. Always the same height. */
export function PageHeader({ title, back = false, onBack, onSettings, tone = "light", center, right }: {
  title: string; back?: boolean; onBack?: () => void; onSettings?: () => void; tone?: "light" | "dark";
  /** Something in the middle instead of the title (course page: Create Round, owner 2026-12-23). */ center?: ReactNode;
  /** Something on the right instead of the gear (course page: the favorite star). */ right?: ReactNode;
}) {
  const ink = tone === "dark" ? colors.onMaroon : colors.ink;
  return (
    <View style={styles.row}>
      <View style={styles.side}>
        {back && (
          <BackButton onPress={onBack ?? (() => router.back())} tone={tone} />
        )}
      </View>
      {center ? <View style={styles.center}>{center}</View> : <Text style={[styles.title, { color: ink }]} numberOfLines={1} accessibilityRole="header">{title}</Text>}
      <View style={[styles.side, styles.right]}>
        {right}
        {!right && onSettings && (
          <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={onSettings} style={styles.icon}>
            <SymbolView name="gearshape" size={20} tintColor={ink} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: 52, flexDirection: "row", alignItems: "center" },
  side: { width: 60, height: minTap, justifyContent: "center" },
  right: { alignItems: "flex-end" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  icon: { width: minTap, height: minTap, alignItems: "center", justifyContent: "center" },
  title: { flex: 1, textAlign: "center", fontFamily: fonts.bold, fontSize: 22 },
});
