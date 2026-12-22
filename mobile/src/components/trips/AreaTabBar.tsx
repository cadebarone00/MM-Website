import { useState } from "react";
import { AccessibilityInfo, Animated, Pressable, StyleSheet, View } from "react-native";
import { colors, fonts, gutter, withAlpha } from "~/lib/theme.ts";

/**
 * Home · Golf · Venue · Itinerary (TestFlight look): plain words, the chosen one cream with a soft glow and a gold line
 * under it, a faint line edge to edge under all of them. A tap gives a small bump (none with Reduce Motion). Shared by the
 * trip page and the league page (owner 2026-12-12: leagues look exactly like trips, just Home · Golf).
 */
export function AreaTabBar<T extends string>({ tabs, tab, onChange, progress, label }: { tabs: readonly T[]; tab: T; onChange: (tab: T) => void; progress: Animated.Value; label: string }) {
  // Tucked: a little shorter (31 → 26) with slightly smaller words (15 → 13); 6pt of room above the row.
  const height = progress.interpolate({ inputRange: [0, 1], outputRange: [31, 26] });
  const fontSize = progress.interpolate({ inputRange: [0, 1], outputRange: [15, 13] });
  const [bump] = useState(() => new Animated.Value(1));
  const [bumped, setBumped] = useState<T | null>(null);
  const press = async (name: T) => {
    onChange(name);
    if (await AccessibilityInfo.isReduceMotionEnabled()) return;
    setBumped(name);
    bump.setValue(1);
    Animated.sequence([Animated.timing(bump, { toValue: 1.05, duration: 110, useNativeDriver: true }), Animated.timing(bump, { toValue: 1, duration: 110, useNativeDriver: true })]).start();
  };
  return (
    <Animated.View style={[styles.tabs, { marginTop: 6 }]} accessibilityRole="tablist" accessibilityLabel={label}>
      {tabs.map((name) => (
        <Animated.View key={name} style={{ flex: 1, transform: [{ scale: bumped === name ? bump : 1 }] }}>
          <Pressable accessibilityRole="tab" accessibilityState={{ selected: tab === name }} onPress={() => void press(name)} hitSlop={{ top: 4, bottom: 4 }}>
            <Animated.View style={[styles.tab, { height }]}>
              <Animated.Text style={[styles.tabText, tab === name && styles.tabTextOn, { fontSize }]}>{name}</Animated.Text>
              <View style={[styles.tabLine, tab === name && styles.tabLineOn]} />
            </Animated.View>
          </Pressable>
        </Animated.View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // The faint line runs edge to edge; the gold line of the chosen tab sits right on top of it.
  tabs: { flexDirection: "row", paddingHorizontal: gutter, borderBottomWidth: 2, borderBottomColor: withAlpha(colors.cream, 0.18) },
  tab: { alignItems: "center", justifyContent: "flex-start", marginBottom: -2 },
  tabText: { fontFamily: fonts.capsBold, fontSize: 15, lineHeight: 18, letterSpacing: 0.3, color: withAlpha(colors.white, 0.55) },
  tabTextOn: { color: colors.cream, textShadowColor: withAlpha(colors.cream, 0.55), textShadowRadius: 12, textShadowOffset: { width: 0, height: 0 } },
  tabLine: { position: "absolute", left: 0, right: 0, bottom: 0, height: 2, backgroundColor: "transparent" },
  tabLineOn: { backgroundColor: colors.avatarGold },
});
