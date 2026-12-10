import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { BalataLogo } from "~/components/BalataLogo.tsx";
import { PlayMenu } from "~/components/play/PlayMenu.tsx";
import { colors, fonts, gutter } from "~/lib/theme.ts";

export function AppHeader({ menuOpen: controlledOpen, onMenuChange, onBox = false, showFriends = false, onFriends }: { menuOpen?: boolean; onMenuChange?: (open: boolean) => void; showFriends?: boolean; onFriends?: () => void;
  /** Inside a lifted box (Play's top board): no fill of its own, so the box's maroon runs up behind it. */
  onBox?: boolean } = {}) {
  const [localOpen, setLocalOpen] = useState(false);
  const menuOpen = controlledOpen ?? localOpen;
  const setMenuOpen = onMenuChange ?? setLocalOpen;
  return <>
    <View style={[styles.brand, onBox && styles.onBox]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Open Menu" accessibilityState={{ expanded: menuOpen }} onPress={() => setMenuOpen(true)} style={styles.menuButton}>
        <View style={styles.menuLine} /><View style={styles.menuLine} /><View style={styles.menuLine} />
      </Pressable>
      <BalataLogo light style={styles.logo} />
      <Pressable accessibilityRole="button" accessibilityLabel="Open Balata Live" onPress={() => router.push("/live")} style={styles.live}>
        <Text style={styles.liveText}>Balata Live</Text>
      </Pressable>
      {showFriends && <Pressable accessibilityRole="button" accessibilityLabel="Open Friends" onPress={onFriends ?? (() => router.push("/profile/friends"))} style={styles.friends}>
        <SymbolView name="person.2.fill" size={22} tintColor={colors.cream} />
      </Pressable>}
    </View>
    <PlayMenu visible={menuOpen} onClose={() => setMenuOpen(false)} />
  </>;
}

const styles = StyleSheet.create({
  brand: { flexDirection: "row", alignItems: "center", backgroundColor: colors.darkBackground, paddingHorizontal: gutter, minHeight: 64 },
  onBox: { backgroundColor: "transparent" },
  menuButton: { width: 44, height: 44, justifyContent: "center", gap: 3 },
  menuLine: { width: 20, height: 2, backgroundColor: colors.cream, borderRadius: 1 },
  logo: { width: 135, height: 45, marginLeft: -24, transform: [{ translateY: -1.5 }] },
  live: { marginLeft: "auto", minHeight: 36, justifyContent: "center", paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.cream },
  liveText: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 14 },
  friends: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginRight: -8 },
});
