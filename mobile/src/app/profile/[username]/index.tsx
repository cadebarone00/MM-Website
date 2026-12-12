import { useCallback, useEffect, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { FriendToggle } from "~/components/profile/FriendButtons.tsx";
import { InviteButton } from "~/components/profile/InviteButton.tsx";
import { ProfileHero, type ProfileTab } from "~/components/profile/ProfileHero.tsx";
import { ProfileBag } from "~/components/profile/ProfileBag.tsx";
import { OverviewTab, RoundsTab, StatsTab } from "~/components/profile/ProfileTabs.tsx";
import { StateSlot } from "~/components/StateSlot.tsx";
import { apiGet } from "~/lib/api.ts";
import type { Relation } from "~/lib/friends.ts";
import type { ProfileModel } from "~/lib/profileTypes.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, lift } from "~/lib/theme.ts";
import { MessageButton } from "~/components/messages/MessagesIcon.tsx";
import { useWatchRound } from "~/lib/useWatchRound.ts";
import { localDate } from "@/lib/platform/liveRoundDay";
import { LiveRoundSheet } from "~/components/friends/LiveRoundSheet.tsx";
import { dayBadge, type LiveRoundDay } from "@/lib/platform/liveRoundDay";

type Reply = { status: "not-found" } | { status: "self" } | { status: "ok"; profile: ProfileModel; friends: number | null; friendship?: { profileId: string; relation: Relation; tripMate: boolean }; liveNow?: boolean;
  /** Their round today: red LIVE / gold FINAL until midnight (spec 2026-12-07 live final day status). Older servers: missing. */
  liveDay?: { status: "live" | "final"; finishedAt: string | null; day?: LiveRoundDay } };
type Load = { status: "loading" } | { status: "error"; message: string } | Reply;

/**
 * Someone's profile (website /profile/<username>; project_specs.md "Expo app Step 3", part 3c): Back, @username, Rounds
 * · Friends · Handicap, name, bio, socials, Add friend + Compare; a Private profile shows its top only.
 */
export default function UserProfile() {
  useLightStatusBar();
  const { username, live } = useLocalSearchParams<{ username: string; live?: string }>();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  // Their live round, slid up (owner 2026-12-07): from the Live now badge, or straight away when a friend-round
  // notification opened this profile (/profile/<username>/live → live=1).
  const [watching, setWatching] = useState<string | null>(null);
  const [tab, setTab] = useState<ProfileTab>(live ? "rounds" : "overview");
  const [openSaved, setOpenSaved] = useState(live === "saved");
  const subject = load.status === "ok" ? load.friendship?.profileId ?? null : null;
  useEffect(() => {
    if (live !== "1" || !subject) return;
    setTab("rounds");
    setWatching(subject);
    router.setParams({ live: undefined });
  }, [live, subject]);
  // The Friends box on the name line is as wide as the Compare box right above it (owner 2026-12-01).
  const [compareWidth, setCompareWidth] = useState<number | null>(null);
  // Same top as Play home (owner 2026-11-29): a fixed strip under the clock in the head's flat top color, 10pt higher than the safe area.
  const top = Math.max(0, useSafeAreaInsets().top - 10);

  useFocusEffect(useCallback(() => {
    let live = true;
    apiGet<Reply>(`/api/app/profile?view=user&username=${encodeURIComponent(username)}`).then((r) => {
      if (!live) return;
      if (!r.ok) { setLoad({ status: "error", message: r.error }); return; }
      if (r.data.status === "self") { router.replace("/profile"); return; }
      setLoad(r.data);
    });
    return () => { live = false; };
  }, [username]));

  if (load.status !== "ok") {
    return (
      <SafeAreaView style={styles.plain} edges={["top"]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.back}><SymbolView name="chevron.left" size={24} tintColor={colors.cream} /></Pressable>
        <StateSlot height={240} tone="dark" state={load.status === "loading" ? { kind: "loading" }
          : load.status === "not-found" ? { kind: "empty", message: "That profile wasn't found." }
          : { kind: "error", message: load.status === "error" ? load.message : "Couldn't load that profile." }} />
      </SafeAreaView>
    );
  }

  const { profile, friends, friendship } = load;
  // Red LIVE (playing / between rounds) or gold FINAL (done for the day); an older server only says liveNow.
  const badge = load.liveDay ? dayBadge(load.liveDay) : load.liveNow ? "live" : null;
  const isPrivate = profile.access === "private";
  const hasSavedToday = profile.rounds.status === "ok" && profile.rounds.value.some(r => r.datePlayed.slice(0, 10) === localDate(new Date()));
  const actions = (friendship || !isPrivate) ? (
    <>
      {friendship && <InviteButton compact person={{ profileId: friendship.profileId, name: profile.identity.displayName, handicap: profile.modernStats?.handicapIndex ?? null }} />}
      {/* Messages (spec "Feature: Messages", 2026-12-01): anyone can message; non-friends land in Message Requests. */}
      {friendship && <MessageButton compact profileId={friendship.profileId} />}
      {!isPrivate && (
        <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/profile/[username]/compare", params: { username: profile.identity.username } })} style={styles.compare} onLayout={(e) => setCompareWidth(e.nativeEvent.layout.width)}>
          <SymbolView name="chart.bar" size={12} tintColor={colors.cream} /><Text style={styles.compareText} numberOfLines={1} adjustsFontSizeToFit>Compare</Text>
        </Pressable>
      )}
    </>
  ) : undefined;

  return (
    <View style={[styles.page, { paddingTop: top }]}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <ProfileHero profile={profile} friends={friends} tab={tab} onTab={setTab} actions={actions}
          nameAction={friendship ? <FriendToggle compact profileId={friendship.profileId} initial={friendship.relation} tripMate={friendship.tripMate} style={{ width: compareWidth ?? 96 }} /> : undefined}
          onFriends={isPrivate ? undefined : () => router.push({ pathname: "/profile/[username]/friends", params: { username: profile.identity.username } })}
          onLive={badge && friendship ? () => setWatching(friendship.profileId) : hasSavedToday && !isPrivate ? () => { setTab("rounds"); setOpenSaved(true); } : undefined} liveFinal={badge === "final" || (!badge && hasSavedToday)} />
        <View style={styles.body}>
          {isPrivate ? (
            <View style={styles.private}><Text style={styles.privateText}>Private Profile</Text></View>
          ) : (
            <>
              {tab === "overview" && <><ProfileBag username={profile.identity.username} /><OverviewTab profile={profile} /></>}
              {tab === "rounds" && (badge && friendship ? <RoundsWithLive profile={profile} profileId={friendship.profileId} openLatest={openSaved} onOpened={() => { setOpenSaved(false); router.setParams({ live: undefined }); }} onLive={() => setWatching(friendship.profileId)} /> : <RoundsTab profile={profile} openLatest={openSaved} onOpened={() => { setOpenSaved(false); router.setParams({ live: undefined }); }} />)}
              {tab === "stats" && <StatsTab profile={profile} />}
            </>
          )}
        </View>
      </ScrollView>
      {watching && <LiveRoundSheet profileId={watching} onClose={() => setWatching(null)} />}
    </View>
  );
}

function RoundsWithLive({ profile, profileId, openLatest, onOpened, onLive }: { profile: ProfileModel; profileId: string; openLatest: boolean; onOpened: () => void; onLive: () => void }) {
  const state = useWatchRound(profileId);
  return <RoundsTab profile={profile} openLatest={openLatest} onOpened={onOpened} liveRound={state.status === "live" ? state.round : undefined} onLive={onLive} />;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: lift.shineTop },
  scroll: { backgroundColor: colors.darkBackground },
  plain: { flex: 1, backgroundColor: colors.maroon900, paddingHorizontal: gutter },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginLeft: -8 },
  content: { paddingBottom: 48 },
  body: { paddingTop: 8 },
  // Small, in the top row next to Back (owner 2026-12-01).
  compare: { flex: 0, width: 80, minHeight: 32, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, paddingHorizontal: 4, borderRadius: 10, backgroundColor: "rgba(251,248,241,0.12)" },
  compareText: { fontFamily: fonts.bold, fontSize: 12, color: colors.cream },
  private: { alignItems: "center", gap: 8, paddingVertical: 40 },
  privateText: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
});
