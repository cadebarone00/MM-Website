import { useState } from "react";
import { RangeSwing } from "~/components/play/RangeSwing.tsx";
import { router } from "expo-router";
import { useMenuEdgeSwipe } from "~/lib/menuEdgeSwipe.ts";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ActiveBoard } from "~/components/play/ActiveBoard.tsx";
import { Feed } from "~/components/play/Feed.tsx";
import { useRoundInviteCount } from "~/components/play/RoundInvites.tsx";
import { RoundRecap } from "~/components/RoundRecap.tsx";
import { TAB_TOP_BAR_HEIGHT, TabTopBar } from "~/components/TabTopBar.tsx";
import { SymbolView } from "expo-symbols";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { colors, fonts, gutter, lift, radius } from "~/lib/theme.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";

/**
 * Play home (website PlatformHome, rebuilt natively — project_specs.md "Expo app Step 0 + Step 1", part 1a, and "Play
 * home: Invites + On The Range side by side, and the Feed"): Balata + M and the stats, the Play box, then Drills and
 * Achievements side by side (owner 2026-12-12), then On The Range, then the Feed.
 */
export default function PlayHome() {
  useLightStatusBar();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuSwipe = useMenuEdgeSwipe(() => setMenuOpen(true), !menuOpen);
  useRoundInviteCount(); // keeps the Play tab's invite badge up to date
  // The top part sits 10pt closer to the clock than the safe area (owner 2026-11-29).
  const insets = useSafeAreaInsets();
  const top = Math.max(0, insets.top - 10);
  // The live sky's top color (from the Play box): fills the gap that opens above the page when you pull it down.
  const [skyTop, setSkyTop] = useState<string>(lift.shineTop);
  // On The Range's grass sits 4pt above the glass tab bar when the page is scrolled to the top (owner 2026-12-12): a gap
  // above it takes whatever room is left on this phone.
  const [scrollHeight, setScrollHeight] = useState(0);
  const [halvesBottom, setHalvesBottom] = useState(0);
  const [rangeHeight, setRangeHeight] = useState(0);
  const tabBarTop = scrollHeight - insets.bottom - TAB_BAR_HEIGHT;
  // The top bar stays fixed (owner 2026-12-12): a dark fill fades in behind it once the page scrolls under it.
  const [scrollY] = useState(() => new Animated.Value(0));
  const fill = scrollY.interpolate({ inputRange: [0, 40], outputRange: [0, 1], extrapolate: "clamp" });
  const rangeGap = scrollHeight && halvesBottom && rangeHeight ? Math.max(0, tabBarTop - RANGE_ABOVE_TAB_BAR - halvesBottom - rangeHeight) : 0;
  return (
    <View style={styles.page} {...menuSwipe}>
      {/* Sky backdrop behind the see-through scroll area: pulling down shows sky, not a green gap (owner 2026-12-08). */}
      <View pointerEvents="none" style={[styles.skyBackdrop, { backgroundColor: skyTop }]} />
      <RoundRecap />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} onLayout={(e) => setScrollHeight(e.nativeEvent.layout.height)}
        onScroll={(e) => scrollY.setValue(e.nativeEvent.contentOffset.y)} scrollEventThrottle={16}>
        {/* The live sky runs up to the very top of the phone; the header starts below the clock (owner 2026-12-08). The
            header itself is the fixed TabTopBar below; the board keeps an empty space the same size where it sits. */}
        <ActiveBoard topInset={top} onSkyTop={setSkyTop} header={<View style={{ height: TAB_TOP_BAR_HEIGHT }} />} />
        {/* Drills (left) + Achievements (right), side by side above On The Range (owner 2026-12-12). Drills moved here from
            the ☰ menu; Achievements isn't built yet. */}
        {/* Each box comes out of its side of the screen (outer corners tucked off the edge) and sits on a dark slab with a
            deep shadow, so it reads thick and raised (owner 2026-12-12). */}
        <View style={styles.halves} onLayout={(e) => setHalvesBottom(e.nativeEvent.layout.y + e.nativeEvent.layout.height + HALVES_BELOW)}>
          <Pressable accessibilityRole="button" accessibilityLabel="Drills" onPress={() => router.push("/drills")} style={({ pressed }) => [styles.half, styles.halfLeft, pressed && styles.pressed]}>
            <View pointerEvents="none" style={styles.slab} />
            <LiftedBox outline="none" contentStyle={[styles.halfBox, styles.halfBoxLeft]}>
              <SymbolView name="target" size={22} tintColor={colors.goldBright} />
              <Text style={styles.halfTitle} numberOfLines={1}>Drills</Text>
            </LiftedBox>
          </Pressable>
          <View style={[styles.half, styles.halfRight]} accessible accessibilityLabel="Achievements, coming soon">
            <View pointerEvents="none" style={styles.slab} />
            <LiftedBox outline="none" contentStyle={[styles.halfBox, styles.halfBoxRight]}>
              <SymbolView name="medal.fill" size={22} tintColor={colors.goldBright} />
              <Text style={styles.halfTitle} numberOfLines={1}>Achievements</Text>
              <Text style={styles.soon}>Coming soon</Text>
            </LiftedBox>
          </View>
        </View>
        {/* On The Range (owner 2026-12-10): no box, edge to edge — the title on top, the little range under it. Tap anywhere
            on it to open On The Range. */}
        <View style={{ height: rangeGap }} />
        <Pressable accessibilityRole="button" accessibilityLabel="On The Range" onPress={() => router.push("/range")} onLayout={(e) => setRangeHeight(e.nativeEvent.layout.height)} style={({ pressed }) => [styles.range, pressed && styles.pressed]}>
          <Text style={[styles.halfTitle, styles.rangeTitle]}>On The Range</Text>
          <RangeSwing height={84} />
        </Pressable>
        <Feed />
      </ScrollView>
      <TabTopBar floating fill={fill} menuOpen={menuOpen} onMenuChange={setMenuOpen} />
    </View>
  );
}

/** How far the Drills / Achievements boxes run off the side of the screen (more than their corner rounding). */
const OFF_EDGE = 24;
/** Space under the Drills / Achievements row (the slab shows 6pt below the boxes). */
const HALVES_BELOW = 6;
/** iOS's glass tab bar height above the bottom safe area (it doesn't report its size); tune here if it's off on a phone. */
const TAB_BAR_HEIGHT = 49;
/** On The Range's grass bottom sits this far above the tab bar at the top of the page (owner 2026-12-12). */
const RANGE_ABOVE_TAB_BAR = 4;

const styles = StyleSheet.create({
  // Maroon page (owner 2026-11-29). The strip under the clock is the top board's flat top color (the board has no white glow here), so no line.
  page: { flex: 1, backgroundColor: colors.darkBackground },
  // See-through so the sky backdrop shows above the content when pulled down; the content keeps its own dark background.
  scroll: { backgroundColor: "transparent" },
  skyBackdrop: { position: "absolute", top: 0, left: 0, right: 0, height: "50%" },
  content: { paddingBottom: 32, backgroundColor: colors.darkBackground },
  // Two half-width boxes, 16pt from the screen edges, always the same height.
  halfTitle: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 24, color: colors.cream },
  // 12pt under the Play box scene (owner 2026-12-12); room under them for the slab.
  halves: { flexDirection: "row", gap: gutter, marginTop: 12, marginBottom: HALVES_BELOW },
  // A deeper shadow than a normal lifted box, on top of LiftedBox's own two.
  half: { flex: 1, shadowColor: "#000", shadowOpacity: 0.65, shadowRadius: 22, shadowOffset: { width: 0, height: 14 }, elevation: 14 },
  // Pushed past the screen edge so the outer rounded corners are hidden: the box looks like it comes out of the side.
  halfLeft: { marginLeft: -OFF_EDGE },
  halfRight: { marginRight: -OFF_EDGE },
  // The box's dark underside showing below it (its thickness).
  slab: { position: "absolute", left: 0, right: 0, top: 6, bottom: -6, borderRadius: radius.card, backgroundColor: "#1c0408" },
  // Both boxes the same height, whether or not one has the "Coming soon" line.
  halfBox: { height: 96, alignItems: "center", justifyContent: "center", gap: 4, paddingHorizontal: 8 },
  // Content centered on the part you can see.
  halfBoxLeft: { paddingLeft: OFF_EDGE + 8 },
  halfBoxRight: { paddingRight: OFF_EDGE + 8 },
  soon: { fontFamily: fonts.semibold, fontSize: 12, color: colors.searchMuted },
  range: { paddingTop: 10, gap: 2 },
  rangeTitle: { textAlign: "center" },
  pressed: { opacity: 0.85 },
});
