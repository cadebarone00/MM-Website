import { useState } from "react";
import { router } from "expo-router";
import { useMenuEdgeSwipe } from "~/lib/menuEdgeSwipe.ts";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ActiveBoard } from "~/components/play/ActiveBoard.tsx";
import { RoundInvites } from "~/components/play/RoundInvites.tsx";
import { RoundRecap } from "~/components/RoundRecap.tsx";
import { AppHeader } from "~/components/AppHeader.tsx";
import { JoinCodeCard } from "~/components/play/JoinCodeCard.tsx";
import { colors, fonts, gutter, sectionShadow } from "~/lib/theme.ts";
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
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <ActiveBoard header={<AppHeader menuOpen={menuOpen} onMenuChange={setMenuOpen} />} />
        <View style={styles.join}>
          <Text style={styles.feedTitle}>Invites</Text>
          <View style={styles.invites}><RoundInvites /></View>
          <JoinCodeCard compact style={styles.joinCode} />
        </View>
        <Pressable accessibilityRole="button" onPress={() => router.push("/range")} style={styles.rangeCard}><Text style={styles.feedTitle}>On The Range</Text><Text style={styles.range}>Explore ?</Text></Pressable>
        <View style={styles.feedCard}><View style={styles.feed}><Text style={styles.feedTitle}>Feed</Text></View></View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  scroll: { backgroundColor: colors.darkBackground },
  content: { paddingBottom: 32, backgroundColor: colors.rangePage },
  rangeCard: { ...sectionShadow, marginTop: 8, paddingHorizontal: 20, paddingVertical: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: colors.darkBackground, borderRadius: 8 },
  feedCard: { ...sectionShadow, marginTop: 8, backgroundColor: colors.darkBackground, borderRadius: 8 },
  feed: { paddingHorizontal: 20, paddingVertical: 20, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  range: { fontFamily: fonts.semibold, fontSize: 14, color: colors.homeCream },
  invites: { paddingVertical: 2 },
  joinCode: { borderWidth: 0, borderRadius: 8, backgroundColor: colors.darkBackground, padding: 0, gap: 2 },
  feedTitle: { fontFamily: fonts.bold, fontSize: 24, color: colors.cream },
  join: { ...sectionShadow, paddingHorizontal: gutter, paddingVertical: 12, backgroundColor: colors.darkBackground, borderRadius: 8, gap: 6 },
});
