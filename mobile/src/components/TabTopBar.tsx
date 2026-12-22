import { Animated, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppHeader } from "~/components/AppHeader.tsx";
import { useFriendsActivityBadge } from "~/lib/useFriendsActivityBadge.ts";
import { colors } from "~/lib/theme.ts";

/** The bar's own height (AppHeader's row). */
export const TAB_TOP_BAR_HEIGHT = 64;

/** Where the bar starts: 10pt closer to the clock than the safe area (owner 2026-11-29), on every main tab. */
export function useTabTopInset() {
  return Math.max(0, useSafeAreaInsets().top - 10);
}

/**
 * The main tabs' top bar (owner 2026-12-12): ☰ · Balata · Balata Live · Friends, fixed to the screen in the exact same
 * spot on Play, Golf Trips, Tourneys and Leagues. It never scrolls. `floating` (Play): it sits over the page's live sky
 * with no fill, and `fill` (0–1) fades a dark fill in behind it once the page scrolls under it.
 */
export function TabTopBar({ menuOpen, onMenuChange, floating = false, fill, clear = false }: { menuOpen: boolean; onMenuChange: (open: boolean) => void; floating?: boolean; fill?: Animated.Value | Animated.AnimatedInterpolation<number>;
  /** No fill, so the page's living light shows behind it (Golf Trips, Tourneys, Leagues; owner 2026-12-21). */
  clear?: boolean }) {
  const top = useTabTopInset();
  const friendsBadge = useFriendsActivityBadge();
  return (
    <View pointerEvents="box-none" style={[floating ? styles.floating : clear ? null : styles.inline, { paddingTop: top }]}>
      {floating && fill && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.fill, { opacity: fill }]} />}
      <AppHeader onBox showFriends friendsBadge={friendsBadge} menuOpen={menuOpen} onMenuChange={onMenuChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  inline: { backgroundColor: colors.darkBackground },
  floating: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 10 },
  fill: { backgroundColor: colors.darkBackground },
});
