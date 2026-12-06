import { useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { LiveRoundView } from "~/components/friends/LiveRoundView.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { StateSlot } from "~/components/StateSlot.tsx";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { useWatchRound } from "~/lib/useWatchRound.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";

/** A friend's live round (spec 2026-12-06 friends live rounds): refreshes every few seconds; "Final" after they submit. */
export default function LiveRoundPage() {
  useLightStatusBar();
  const { profileId } = useLocalSearchParams<{ profileId: string }>();
  const state = useWatchRound(profileId);

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.gutter}><PageHeader title="Live round" back tone="dark" /></View>
      {state.status !== "live" ? (
        <StateSlot height={240} tone="dark" state={state.status === "loading" ? { kind: "loading" }
          : state.status === "not-live" ? { kind: "empty", message: "This round isn't live anymore." }
          : { kind: "error", message: state.message }} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {state.problem && <Text accessibilityRole="alert" style={styles.problem}>{state.problem}</Text>}
          <LiveRoundView round={state.round} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  gutter: { paddingHorizontal: gutter },
  content: { paddingHorizontal: gutter, paddingBottom: 140 },
  problem: { marginTop: 8, fontFamily: fonts.semibold, fontSize: 13, color: colors.goldBright },
});
