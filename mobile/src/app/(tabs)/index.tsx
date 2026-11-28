import { useState } from "react";
import { router } from "expo-router";
import { useMenuEdgeSwipe } from "~/lib/menuEdgeSwipe.ts";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ActiveBoard } from "~/components/play/ActiveBoard.tsx";
import { RoundInvites } from "~/components/play/RoundInvites.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { RoundRecap } from "~/components/RoundRecap.tsx";
import { AppHeader } from "~/components/AppHeader.tsx";
import { JoinCodeCard } from "~/components/play/JoinCodeCard.tsx";
import { colors, fonts, gutter } from "~/lib/theme.ts";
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
  return (
    <SafeAreaView style={styles.page} edges={["top"]} {...menuSwipe}>
      <RoundRecap />
      <AppHeader menuOpen={menuOpen} onMenuChange={setMenuOpen} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <ActiveBoard />
        <View style={styles.join}>
          <Text style={styles.feedTitle}>Invites</Text>
          <GoldBox><View style={styles.invites}><RoundInvites /></View></GoldBox>
          <JoinCodeCard />
        </View>
        <View style={styles.feed}><Text style={styles.feedTitle}>Feed</Text><Pressable accessibilityRole="button" onPress={() => router.push("/range")}><Text style={styles.range}>On The Range →</Text></Pressable></View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  scroll: { backgroundColor: colors.darkBackground },
  content: { paddingTop: 12, paddingBottom: 32 }, // a little room under the top bar now the profile snapshot is gone
  feed: { paddingHorizontal: gutter, paddingVertical: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  range: { fontFamily: fonts.semibold, fontSize: 14, color: colors.homeCream },
  invites: { padding: 20 },
  feedTitle: { fontFamily: fonts.bold, fontSize: 24, color: colors.cream },
  join: { paddingHorizontal: gutter, marginTop: 4, gap: 12 },
});
