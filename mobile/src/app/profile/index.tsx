import { useCallback, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Alert, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "~/components/Button.tsx";
import { ProfileChecklist } from "~/components/profile/ProfileChecklist.tsx";
import { ProfileHero, type ProfileTab } from "~/components/profile/ProfileHero.tsx";
import { OverviewTab, RoundsTab, StatsTab } from "~/components/profile/ProfileTabs.tsx";
import { StateSlot } from "~/components/StateSlot.tsx";
import { apiGet, apiJson } from "~/lib/api.ts";
import { useAuth } from "~/lib/auth.tsx";
import { setDeveloper, useBuildingBlocks } from "~/lib/devAccess.ts";
import { forgetIslandTokens } from "~/lib/myLiveActivity.ts";
import type { MyProfileReply, ProfileModel } from "~/lib/profileTypes.ts";
import { turnOffPush } from "~/lib/push.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { supabase } from "~/lib/supabase.ts";
import { colors, fonts, gutter, lift } from "~/lib/theme.ts";

/** Log out (owner 2026-11-30), same steps as Settings: this phone stops getting that person's notifications, then the
 *  app goes back to the login / sign-up screen on its own (signed-out screens in app/_layout.tsx). */
function confirmLogOut() {
  Alert.alert("Log out?", undefined, [
    { text: "Cancel", style: "cancel" },
    { text: "Log out", style: "destructive", onPress: () => {
      void (async () => {
        try { await turnOffPush(); await forgetIslandTokens(); } catch { /* still log out */ }
        const { error } = await supabase.auth.signOut();
        if (error) Alert.alert("Couldn't log out. Try again.");
      })();
    } },
  ]);
}

type Load = { status: "loading" } | { status: "ok"; profile: ProfileModel; friends: number | null; gameMoney: NonNullable<MyProfileReply["gameMoney"]> } | { status: "setup"; name: string } | { status: "error"; message: string };

/**
 * My profile (website ProfileView; project_specs.md "Expo app Step 3 — Profile", part 3a): the maroon top, then
 * Overview · Rounds · Stats. Loads again whenever the tab is shown; pull down to refresh.
 */
export default function Profile() {
  useLightStatusBar();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [requests, setRequests] = useState(0);
  // Someone's Compare button lands here with ?compare=<username>: open my Stats with them picked.
  const { compare, tab: requestedTab } = useLocalSearchParams<{ compare?: string; tab?: string }>();
  const [tab, setTab] = useState<ProfileTab>(compare || requestedTab === "stats" ? "stats" : requestedTab === "rounds" ? "rounds" : "overview");
  const [refreshing, setRefreshing] = useState(false);
  const userId = useAuth().session?.user.id;
  const buildingBlocks = useBuildingBlocks(userId);
  // Same top as Play home (owner 2026-11-29): a fixed strip under the clock in the head's flat top color, 10pt higher than the safe area.
  const top = Math.max(0, useSafeAreaInsets().top - 10);

  const fetchProfile = useCallback(async () => {
    const [reply, friendReqs] = await Promise.all([apiGet<MyProfileReply>("/api/app/profile"), apiJson<{ count?: number }>("/api/profile/friends")]);
    if (friendReqs.ok) setRequests(Number(friendReqs.body.count) || 0);
    if (!reply.ok) { setLoad({ status: "error", message: reply.error }); return; }
    setDeveloper(userId, reply.data?.developer === true);
    const page = reply.data?.page;
    if (page?.status === "ok") setLoad({ status: "ok", profile: page.profile, friends: reply.data.friends ?? null, gameMoney: reply.data.gameMoney ?? [] });
    else if (page?.status === "no-profile") setLoad({ status: "setup", name: page.displayName });
    else setLoad({ status: "error", message: "You're signed out. Sign in again." });
  }, [userId]);
  useFocusEffect(useCallback(() => { void fetchProfile(); }, [fetchProfile]));
  const refresh = async () => { setRefreshing(true); await fetchProfile(); setRefreshing(false); };
  const back = <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.canGoBack() ? router.back() : router.replace("/")} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable>;

  if (load.status !== "ok") {
    return (
      <SafeAreaView style={styles.plain} edges={["top"]}>
        {back}
        <StateSlot height={240} tone="dark" state={load.status === "loading" ? { kind: "loading" }
          : load.status === "setup" ? { kind: "empty", message: "Finish setting up your profile on the website to see it here." }
          : { kind: "error", message: load.message, onRetry: () => { setLoad({ status: "loading" }); void fetchProfile(); } }} />
        {load.status !== "loading" && <Button label="Log out" variant="secondaryOnDark" onPress={confirmLogOut} />}
      </SafeAreaView>
    );
  }

  return (
    <View style={[styles.page, { paddingTop: top }]}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.goldBright} />}>
        <ProfileHero profile={load.profile} friends={load.friends} requests={requests} onBack={() => router.canGoBack() ? router.back() : router.replace("/")} tab={tab} onTab={setTab}
          onFriends={() => router.push({ pathname: "/profile/search", params: { tab: "friends" } })} />
        <View style={styles.body}>
          {tab === "overview" && <><ProfileChecklist profile={load.profile} friends={load.friends} /><OverviewTab profile={load.profile} /></>}
          {tab === "rounds" && <RoundsTab profile={load.profile} mine />}
          {tab === "stats" && <StatsTab profile={load.profile} compareWith={compare ?? null} gameMoney={load.gameMoney} />}
        </View>
        <View style={styles.logOut}><Button label="Log out" variant="secondaryOnDark" onPress={confirmLogOut} /></View>
        {buildingBlocks && <Text style={styles.dev} onPress={() => router.push("/dev/blocks")}>Building blocks (dev)</Text>}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: lift.shineTop },
  scroll: { backgroundColor: colors.darkBackground },
  back: { width: 44, height: 44, justifyContent: "center" },
  backText: { color: colors.cream, fontSize: 36 },
  plain: { flex: 1, backgroundColor: colors.maroon900, paddingHorizontal: gutter },
  content: { paddingBottom: 48 },
  body: { paddingTop: 8 },
  logOut: { marginTop: 32, paddingHorizontal: gutter },
  dev: { marginTop: 24, textAlign: "center", fontFamily: fonts.semibold, fontSize: 14, color: colors.avatarGold, textDecorationLine: "underline" },
});
