import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { BalataLogo } from "~/components/BalataLogo.tsx";
import { GlassBacking, useGlass } from "~/components/Glass.tsx";
import { PlayMenu } from "~/components/play/PlayMenu.tsx";
import type { FriendsActivityBadge } from "~/lib/friendsActivityBadge.ts";
import { colors, fonts, gutter, withAlpha } from "~/lib/theme.ts";

export function AppHeader({ menuOpen: controlledOpen, onMenuChange, onBox = false, showFriends = false, onFriends, friendsBadge }: { menuOpen?: boolean; onMenuChange?: (open: boolean) => void; showFriends?: boolean; onFriends?: () => void; friendsBadge?: FriendsActivityBadge;
  /** Inside a lifted box (Play's top board): no fill of its own, so the box's maroon runs up behind it. */
  onBox?: boolean } = {}) {
  const [localOpen, setLocalOpen] = useState(false);
  const glass = useGlass();
  const menuOpen = controlledOpen ?? localOpen;
  const setMenuOpen = onMenuChange ?? setLocalOpen;
  return <>
    <View style={[styles.brand, onBox && styles.onBox]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Open Menu" accessibilityState={{ expanded: menuOpen }} onPress={() => setMenuOpen(true)} style={styles.menuButton}>
        <View pointerEvents="none" style={styles.circle}>{glass && <GlassBacking radius={20} />}<View style={styles.menuLine} /><View style={styles.menuLine} /><View style={styles.menuLine} /></View>
      </Pressable>
      <BalataLogo light style={styles.logo} />
      <Pressable accessibilityRole="button" accessibilityLabel="Open Balata Live" onPress={() => router.push("/live")} style={styles.live}>
        <Text style={styles.liveText}>Balata Live</Text>
      </Pressable>
      {/* Friends + Profile share one glass pill (owner 2026-12-21): Friends on the left, Profile (the golfer) on the right,
          each its own tap. */}
      {showFriends && <View style={styles.pillSpot}>
        <View pointerEvents="none" style={styles.pill}>{glass && <GlassBacking radius={20} />}</View>
        <Pressable accessibilityRole="button" accessibilityLabel={friendsBadge ? `Open Friends, ${friendsBadge.count} ${friendsBadge.tone === "live" ? "playing live" : "playing today"}` : "Open Friends"} onPress={onFriends ?? (() => router.push("/profile/friends"))} style={({ pressed }) => [styles.pillHalf, pressed && styles.pressed]}>
          <SymbolView name="person.2.fill" size={20} tintColor={colors.cream} />
          {friendsBadge && <View style={[styles.badge, { backgroundColor: `${friendsBadge.tone === "live" ? colors.liveRed : colors.gold}cc` }]}><Text style={[styles.badgeText, { color: friendsBadge.tone === "live" ? colors.white : colors.darkBackground }]}>{friendsBadge.count}</Text></View>}
        </Pressable>
        <View pointerEvents="none" style={styles.pillDivider} />
        <Pressable accessibilityRole="button" accessibilityLabel="Open Your Profile" onPress={() => router.navigate("/profile")} style={({ pressed }) => [styles.pillHalf, pressed && styles.pressed]}>
          <SymbolView name="figure.golf" size={21} tintColor={colors.cream} />
        </Pressable>
      </View>}
    </View>
    <PlayMenu visible={menuOpen} onClose={() => setMenuOpen(false)} />
  </>;
}

const styles = StyleSheet.create({
  brand: { flexDirection: "row", alignItems: "center", backgroundColor: colors.darkBackground, paddingHorizontal: gutter, minHeight: 64 },
  onBox: { backgroundColor: "transparent" },
  menuButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  circle: { width: 40, height: 40, borderRadius: 20, overflow: "hidden", alignItems: "center", justifyContent: "center", gap: 3, backgroundColor: withAlpha(colors.cream, 0.12), borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.cream, 0.2) },
  menuLine: { width: 20, height: 2, backgroundColor: colors.cream, borderRadius: 1 },
  logo: { width: 115, height: 45, marginLeft: 2, transform: [{ translateY: -1.5 }] },
  live: { right: 10, marginLeft: "auto", minHeight: 36, justifyContent: "center", paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.cream },
  liveText: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 14 },
  badge: { position: "absolute", top: 0, right: 0, minWidth: 19, height: 19, paddingHorizontal: 4, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  badgeText: { color: colors.white, fontFamily: fonts.bold, fontSize: 11 },
  pillSpot: { right: 4, marginRight: -8, height: 44, flexDirection: "row", alignItems: "center" },
  pill: { position: "absolute", left: 0, right: 0, top: 2, height: 40, borderRadius: 20, overflow: "hidden", backgroundColor: withAlpha(colors.cream, 0.12), borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.cream, 0.2) },
  pillHalf: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  pillDivider: { width: StyleSheet.hairlineWidth, height: 20, backgroundColor: withAlpha(colors.cream, 0.28) },
  pressed: { opacity: 0.6 },
});
