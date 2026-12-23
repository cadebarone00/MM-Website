import { useEffect } from "react";
import { showToast } from "~/components/Toast.tsx";
import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { LiveRoundView } from "~/components/friends/LiveRoundView.tsx";
import { LiveRoundSheet } from "~/components/friends/LiveRoundSheet.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { StateSlot } from "~/components/StateSlot.tsx";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { useWatchRound } from "~/lib/useWatchRound.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";

/**
 * Old live round link (/live-round/<profile id>, from notifications sent before 2026-12-07). The live round is now a
 * slide-up on the player's profile (owner 2026-12-07), so once the round says whose profile it is, this hands off to
 * /profile/<username> with the sheet up. Without a username it shows the round here as before.
 * `mine` (/live-round/<me>/mine, the reactions & comments summary, owner 2026-12-07): my own round's sheet right here.
 */
export default function LiveRoundPage() {
  useLightStatusBar();
  const { profileId, mine } = useLocalSearchParams<{ profileId: string; mine?: string }>();
  if (mine === "1") return <View style={styles.page}><LiveRoundSheet profileId={profileId} onClose={() => router.back()} /></View>;
  return <FriendRound profileId={profileId} />;
}

function FriendRound({ profileId }: { profileId: string }) {
  const state = useWatchRound(profileId);
  const username = state.status === "live" ? state.round.player.username : null;

  useEffect(() => {
    if (username) router.replace({ pathname: "/profile/[username]", params: { username, live: "1" } });
  }, [username]);
  // An old link to a round that's over (owner 2026-12-08: no "not live anymore"): back out with a short toast.
  const over = state.status === "not-live";
  useEffect(() => {
    if (!over) return;
    showToast("This round has finished");
    if (router.canGoBack()) router.back(); else router.replace("/");
  }, [over]);

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.gutter}><PageHeader title="Live round" back tone="dark" /></View>
      {state.status !== "live" || username ? (
        <StateSlot height={240} tone="dark" state={state.status === "live" || state.status === "loading" || state.status === "not-live" ? { kind: "loading" }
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
  page: { flex: 1, backgroundColor: colors.page },
  gutter: { paddingHorizontal: gutter },
  content: { paddingHorizontal: gutter, paddingBottom: 140 },
  problem: { marginTop: 8, fontFamily: fonts.semibold, fontSize: 13, color: colors.goldBright },
});
