import { useState } from "react";
import { router } from "expo-router";
import { useMenuEdgeSwipe } from "~/lib/menuEdgeSwipe.ts";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ActiveBoard } from "~/components/play/ActiveBoard.tsx";
import { RoundInvites } from "~/components/play/RoundInvites.tsx";
import { RoundRecap } from "~/components/RoundRecap.tsx";
import { AppHeader } from "~/components/AppHeader.tsx";
import { JoinCodeCard } from "~/components/play/JoinCodeCard.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { colors, fonts, gutter, lift } from "~/lib/theme.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";

/**
 * Play home (website PlatformHome, rebuilt natively — project_specs.md "Expo app Step 0 + Step 1", part 1a):
 * Balata + M, your active board (round in progress / search for a course, round invites,
 * On The Range), Feed, and Join a Round.
 */
export default function PlayHome() {
  useLightStatusBar();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuSwipe = useMenuEdgeSwipe(() => setMenuOpen(true), !menuOpen);
  // The top part sits 10pt closer to the clock than the safe area (owner 2026-11-29).
  const top = Math.max(0, useSafeAreaInsets().top - 10);
  return (
    <View style={[styles.page, { paddingTop: top }]} {...menuSwipe}>
      <RoundRecap />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <ActiveBoard header={<AppHeader onBox menuOpen={menuOpen} onMenuChange={setMenuOpen} />} />
        <GoldBox outline="none" style={styles.join}>
          <Text style={styles.feedTitle}>Invites</Text>
          <View style={styles.invites}><RoundInvites /></View>
          <JoinCodeCard compact flat style={styles.joinCode} />
        </GoldBox>
        <Pressable accessibilityRole="button" onPress={() => router.push("/range")} style={styles.rangeTap}><GoldBox outline="none" style={styles.rangeCard}><Text style={styles.feedTitle}>On The Range</Text><Text style={styles.range}>Explore ?</Text></GoldBox></Pressable>
        <GoldBox outline="none" style={styles.feedCard}><View style={styles.feed}><Text style={styles.feedTitle}>Feed</Text></View></GoldBox>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Maroon page (owner 2026-11-29). The strip under the clock is the top board's flat top color (the board has no white glow here), so no line.
  page: { flex: 1, backgroundColor: lift.shineTop },
  scroll: { backgroundColor: colors.darkBackground },
  content: { paddingBottom: 32, backgroundColor: colors.darkBackground },
  rangeTap: { marginTop: 8 },
  rangeCard: { paddingHorizontal: 20, paddingVertical: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  feedCard: { marginTop: 8 },
  feed: { paddingHorizontal: 20, paddingVertical: 20, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  range: { fontFamily: fonts.semibold, fontSize: 14, color: colors.homeCream },
  invites: { paddingVertical: 2 },
  joinCode: { padding: 0, gap: 2 },
  feedTitle: { fontFamily: fonts.bold, fontSize: 24, color: colors.cream },
  join: { paddingHorizontal: gutter, paddingVertical: 12, gap: 6 },
});
