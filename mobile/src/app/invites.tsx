import { useCallback, useEffect, useState } from "react";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { JoinCodeCard } from "~/components/play/JoinCodeCard.tsx";
import { RoundInvites } from "~/components/play/RoundInvites.tsx";
import { EventInvites } from "~/components/play/EventInvites.tsx";
import { useTabBadges } from "~/lib/tabBadges.tsx";
import { colors, fonts, gutter } from "~/lib/theme.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";

/**
 * Invites (from Play home's Invites box; project_specs.md "Play home: Invites + On The Range side by side, and the Feed"):
 * friends' round invites (Join / Decline) and the Join a Round code box, moved here off Play home. Friends' Trip /
 * Tourney / League invites (Accept / Decline) go first (spec "Invite friends …", 2026-12-01). The Play tab badge = both.
 */
export default function InvitesScreen() {
  useLightStatusBar();
  const { setPlay } = useTabBadges();
  const [counts, setCounts] = useState<{ rounds: number | null; events: number | null }>({ rounds: null, events: null });
  const onRounds = useCallback((rounds: number) => setCounts((c) => ({ ...c, rounds })), []);
  const onEvents = useCallback((events: number) => setCounts((c) => ({ ...c, events })), []);
  useEffect(() => { if (counts.rounds !== null) setPlay(counts.rounds + (counts.events ?? 0)); }, [counts, setPlay]);
  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to Play" onPress={() => router.back()} style={styles.back}>
          <SymbolView name="arrow.left" size={20} tintColor={colors.cream} />
        </Pressable>
        <Text style={styles.headerTitle} accessibilityRole="header">Invites</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <EventInvites onCount={onEvents} />
        <RoundInvites onCount={onRounds} />
        <JoinCodeCard />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  header: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 12 },
  back: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontFamily: fonts.bold, fontSize: 26, color: colors.cream },
  content: { paddingHorizontal: gutter, paddingBottom: 48, gap: 16 },
});
