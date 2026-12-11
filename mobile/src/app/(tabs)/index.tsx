import { useState } from "react";
import { RangeSwing } from "~/components/play/RangeSwing.tsx";
import { router } from "expo-router";
import { useMenuEdgeSwipe } from "~/lib/menuEdgeSwipe.ts";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ActiveBoard } from "~/components/play/ActiveBoard.tsx";
import { Feed } from "~/components/play/Feed.tsx";
import { useRoundInviteCount } from "~/components/play/RoundInvites.tsx";
import { RoundRecap } from "~/components/RoundRecap.tsx";
import { AppHeader } from "~/components/AppHeader.tsx";
import { colors, fonts, lift } from "~/lib/theme.ts";
import { useFriendsActivityBadge } from "~/lib/useFriendsActivityBadge.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";

/**
 * Play home (website PlatformHome, rebuilt natively — project_specs.md "Expo app Step 0 + Step 1", part 1a, and "Play
 * home: Invites + On The Range side by side, and the Feed"): Balata + M and the stats, the Play box, then Invites and
 * On The Range side by side (same height), then the Feed.
 */
export default function PlayHome() {
  useLightStatusBar();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuSwipe = useMenuEdgeSwipe(() => setMenuOpen(true), !menuOpen);
  useRoundInviteCount(); // keeps the Play tab's invite badge up to date
  const friendsBadge = useFriendsActivityBadge();
  // The top part sits 10pt closer to the clock than the safe area (owner 2026-11-29).
  const top = Math.max(0, useSafeAreaInsets().top - 10);
  // The live sky's top color (from the Play box): fills the gap that opens above the page when you pull it down.
  const [skyTop, setSkyTop] = useState<string>(lift.shineTop);
  return (
    <View style={styles.page} {...menuSwipe}>
      {/* Sky backdrop behind the see-through scroll area: pulling down shows sky, not a green gap (owner 2026-12-08). */}
      <View pointerEvents="none" style={[styles.skyBackdrop, { backgroundColor: skyTop }]} />
      <RoundRecap />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {/* The live sky runs up to the very top of the phone; the header starts below the clock (owner 2026-12-08). */}
        <ActiveBoard topInset={top} onSkyTop={setSkyTop} header={<AppHeader onBox showFriends friendsBadge={friendsBadge} menuOpen={menuOpen} onMenuChange={setMenuOpen} />} />
        {/* On The Range (owner 2026-12-10): no box, edge to edge — the title on top, the little range under it. Tap anywhere
            on it to open On The Range. */}
        <Pressable accessibilityRole="button" accessibilityLabel="On The Range" onPress={() => router.push("/range")} style={({ pressed }) => [styles.range, pressed && styles.pressed]}>
          <Text style={[styles.halfTitle, styles.rangeTitle]}>On The Range</Text>
          <RangeSwing height={84} />
        </Pressable>
        <Feed />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Maroon page (owner 2026-11-29). The strip under the clock is the top board's flat top color (the board has no white glow here), so no line.
  page: { flex: 1, backgroundColor: colors.darkBackground },
  // See-through so the sky backdrop shows above the content when pulled down; the content keeps its own dark background.
  scroll: { backgroundColor: "transparent" },
  skyBackdrop: { position: "absolute", top: 0, left: 0, right: 0, height: "50%" },
  content: { paddingBottom: 32, backgroundColor: colors.darkBackground },
  // Two half-width boxes, 16pt from the screen edges, always the same height.
  halfTitle: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 24, color: colors.cream },
  range: { paddingTop: 10, gap: 2 },
  rangeTitle: { textAlign: "center" },
  pressed: { opacity: 0.85 },
});
