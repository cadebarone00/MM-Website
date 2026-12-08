import { useCallback, useEffect, useRef, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { AppState, Pressable, RefreshControl, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import type { LiveRoundCard } from "@/lib/platform/liveRounds";
import { dayBadge } from "@/lib/platform/liveRoundDay";
import { PageHeader } from "~/components/PageHeader.tsx";
import { FairwayBackground } from "~/components/FairwayBackground.tsx";
import { CARD_SIDE, CARD_TOP, cardFrame, cardStyles } from "~/components/qr/cardFrame.ts";
import { JoinCard } from "~/components/qr/JoinCard.tsx";
import { PlayingCard } from "~/components/friends/PlayingCard.tsx";
import { LiveRoundSheet } from "~/components/friends/LiveRoundSheet.tsx";
import { RowFriendButton } from "~/components/profile/FriendButtons.tsx";
import { SearchBar, SearchNote, SearchProblem, SearchRow } from "~/components/Search.tsx";
import { apiGet, apiJson } from "~/lib/api.ts";
import { answerRequest, befriend, friendsCountLabel, matchesFriend, type FriendListItem, type FriendRequest, type GolferResult, type Relation } from "~/lib/friends.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";

type Tab = "friends" | "playing" | "suggested";
const TABS: { id: Tab; label: string }[] = [{ id: "friends", label: "Friends" }, { id: "playing", label: "Playing" }, { id: "suggested", label: "Suggested" }];
/** The Playing tab refreshes this often while it's open and the app is in front (spec: ~15 s). */
const PLAYING_POLL_MS = 15_000;
type Person = { id: string; name: string; username: string | null; photoUrl: string | null };

/**
 * My Friends page (spec 2026-12-06 friends live rounds): opened from Friends on my profile. Friends = requests on top,
 * then my friends (typing narrows them) · Playing = friends in a round right now · Suggested = "Suggested for you".
 */
export default function FriendsPage() {
  useLightStatusBar();
  const { height: screenHeight } = useWindowDimensions();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [mode, setMode] = useState<"friends" | "join">("friends");
  const [tab, setTab] = useState<Tab>(params.tab === "playing" || params.tab === "suggested" ? params.tab : "friends");
  const [query, setQuery] = useState("");
  // Whose live round is slid up (owner 2026-12-07: the standard slide-up, not a separate page).
  const [watching, setWatching] = useState<string | null>(null);
  const [friends, setFriends] = useState<FriendListItem[] | null>(null);
  const [incoming, setIncoming] = useState<FriendRequest[]>([]);
  const [suggested, setSuggested] = useState<GolferResult[] | null>(null);
  const [playing, setPlaying] = useState<LiveRoundCard[] | null>(null);
  const [playingProblem, setPlayingProblem] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const words = query.trim();

  useEffect(() => {
    apiJson<{ incoming?: FriendRequest[] }>("/api/profile/friends?requests=1").then((r) => { if (r.ok) setIncoming(r.body.incoming ?? []); });
    apiJson<{ golfers?: GolferResult[] }>("/api/profile/search?suggest=1").then((r) => setSuggested(r.ok ? r.body.golfers ?? [] : []));
    apiGet<{ status: string; friends?: FriendListItem[] }>("/api/app/profile?view=friends").then((r) => setFriends(r.ok && r.data.status === "ok" ? r.data.friends ?? [] : []));
  }, []);

  const loadPlaying = useCallback(async () => {
    // ?day=1: finished friends stay (gold FINAL) for the rest of the day (spec 2026-12-07 live final day status); a
    // round from before midnight on this phone drops off.
    const r = await apiGet<{ status: string; cards?: LiveRoundCard[] }>("/api/app/live-rounds/friends?day=1");
    // A failed refresh keeps the last list on screen with a note.
    if (r.ok) { setPlaying((r.data.cards ?? []).filter((c) => dayBadge({ status: c.status, finishedAt: c.finishedAt ?? null, day: c.day }) !== null)); setPlayingProblem(null); } else { setPlaying((list) => list ?? []); setPlayingProblem(r.error); }
  }, []);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useFocusEffect(useCallback(() => {
    // Friends tab polls too, so friends who are live float to the top with a LIVE tag (owner 2026-12-07).
    if (tab === "suggested") return;
    void loadPlaying();
    const start = () => { if (!timer.current) timer.current = setInterval(() => void loadPlaying(), PLAYING_POLL_MS); };
    const stop = () => { if (timer.current) clearInterval(timer.current); timer.current = null; };
    start();
    const sub = AppState.addEventListener("change", (state) => { if (state === "active") { void loadPlaying(); start(); } else stop(); });
    return () => { stop(); sub.remove(); };
  }, [tab, loadPlaying]));
  const refresh = async () => { setRefreshing(true); await loadPlaying(); setRefreshing(false); };

  const setRelation = (id: string, relation: Relation) => setSuggested((list) => list && list.map((g) => g.id === id ? { ...g, relation } : g));
  const addFriend = (f: Person) =>
    setFriends((list) => list && !list.some((x) => x.id === f.id) ? [...list, { ...f, tripMate: false }].sort((a, b) => a.name.localeCompare(b.name)) : list);

  async function add(golfer: GolferResult) {
    setBusy(golfer.id); setProblem(null);
    const reply = await befriend(golfer.id);
    setBusy(null);
    if (!reply.ok) { setProblem(reply.error); return; }
    setRelation(golfer.id, reply.relation);
    if (reply.relation === "friends") { setIncoming((list) => list.filter((r) => r.profileId !== golfer.id)); addFriend(golfer); }
  }
  async function answer(request: FriendRequest, accept: boolean) {
    setBusy(request.id); setProblem(null);
    const reply = await answerRequest(request.id, accept);
    setBusy(null);
    if (!reply.ok) { setProblem(reply.error ?? null); return; }
    setIncoming((list) => list.filter((r) => r.id !== request.id));
    setRelation(request.profileId, accept ? "friends" : "none");
    if (accept) addFriend({ id: request.profileId, name: request.name, username: request.username, photoUrl: request.photoUrl });
  }
  const openProfile = (username: string | null) => { if (username) router.push({ pathname: "/profile/[username]", params: { username } }); };
  const row = (g: Person, note?: string, end?: React.ReactNode) => (
    <SearchRow key={g.id} title={g.name} subtitle={[g.username ? `@${g.username}` : null, note].filter(Boolean).join(" · ") || undefined} goldSubtitle
      person={{ name: g.name, photoUrl: g.photoUrl }} onPress={() => openProfile(g.username)} end={end} />
  );
  // Red LIVE friends first (playing or between rounds), then gold FINAL (done for the day), then everyone else; A–Z
  // inside each group (owner 2026-12-07).
  const badges = new Map((playing ?? []).map((c) => [c.player.profileId, dayBadge({ status: c.status, finishedAt: c.finishedAt ?? null, day: c.day })]));
  const rank = (id: string) => badges.get(id) === "live" ? 0 : badges.get(id) === "final" ? 1 : 2;
  const shownFriends = friends?.filter((f) => matchesFriend(f, words)).sort((a, b) => rank(a.id) - rank(b.id)) ?? null;
  const liveTag = <Text style={styles.liveTag} accessibilityLabel="Playing now">● LIVE</Text>;
  const finalTag = <Text style={styles.finalTag} accessibilityLabel="Finished a round today">FINAL</Text>;

  return (
    <FairwayBackground>
      <SafeAreaView edges={["top"]} style={styles.header}><PageHeader title="Friends" back tone="dark" /></SafeAreaView>
      {/* QR Invites (spec 2026-12-08): Join swaps the card to my events' QR codes; Add Friends = my friend QR; camera = scan. */}
      <View style={[styles.actions, { top: screenHeight * CARD_TOP - ACTION_GAP - minTap }]}>
        <Pressable accessibilityRole="button" accessibilityState={{ selected: mode === "join" }} onPress={() => setMode((m) => m === "join" ? "friends" : "join")} style={[styles.action, mode === "join" && styles.actionOn]}>
          <Text style={[styles.actionText, mode === "join" && styles.actionTextOn]}>Join</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push("/profile/qr")} style={styles.action}>
          <Text style={styles.actionText}>Add Friends</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Scan a code" onPress={() => router.push("/qr-scan")} style={styles.camera}>
          <SymbolView name="camera.viewfinder" size={20} tintColor={colors.goldBright} />
        </Pressable>
      </View>
      <View style={[cardStyles.card, cardFrame(screenHeight)]}>
      {mode === "join" ? <JoinCard /> : <>
      <View style={styles.top}>
        {tab === "friends" && <SearchBar value={query} onChange={setQuery} onCancel={query ? () => setQuery("") : undefined} placeholder="Search friends" />}
        <View style={styles.tabs} accessibilityRole="tablist">
          {TABS.map((t) => (
            <Pressable key={t.id} accessibilityRole="tab" accessibilityState={{ selected: tab === t.id }} onPress={() => setTab(t.id)} style={[styles.tab, tab === t.id && styles.tabOn]}>
              <Text style={[styles.tabText, tab === t.id && styles.tabTextOn]}>{t.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        refreshControl={tab === "playing" ? <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.goldBright} /> : undefined}>
        {problem && <SearchProblem>{problem}</SearchProblem>}
        {tab === "friends" ? (
          <>
            {incoming.length > 0 && !words && (
              <>
                <Text style={styles.heading}>Friend requests</Text>
                {incoming.map((r) => row({ id: r.profileId, name: r.name, username: r.username, photoUrl: r.photoUrl }, undefined, (
                  <View style={styles.answers}>
                    <Pressable accessibilityRole="button" disabled={busy === r.id} onPress={() => void answer(r, true)} style={styles.accept}><Text style={styles.acceptText}>Accept</Text></Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Decline ${r.name}`} disabled={busy === r.id} onPress={() => void answer(r, false)} style={styles.decline}>
                      <SymbolView name="xmark" size={13} tintColor={colors.searchMuted} />
                    </Pressable>
                  </View>
                )))}
              </>
            )}
            {friends === null ? <SearchNote>Loading your friends…</SearchNote>
              : !friends.length ? <SearchNote>No friends yet. Golf on a trip together, or add golfers from Suggested.</SearchNote>
              : !shownFriends?.length ? <SearchNote>{`No friends match “${words}”.`}</SearchNote>
              : (
                <>
                  <Text style={styles.heading}>{words ? "Friends" : friendsCountLabel(friends.length)}</Text>
                  {shownFriends.map((f) => row(f, undefined, badges.get(f.id) === "live" ? liveTag : badges.get(f.id) === "final" ? finalTag : undefined))}
                </>
              )}
          </>
        ) : tab === "playing" ? (
          <>
            {playingProblem && <SearchProblem>{playingProblem}</SearchProblem>}
            {playing === null ? <SearchNote>Checking who's playing…</SearchNote>
              : !playing.length ? <SearchNote>None of your friends are playing right now.</SearchNote>
              : playing.map((card) => (
                <PlayingCard key={card.player.profileId} card={card} onPress={() => setWatching(card.player.profileId)} />
              ))}
          </>
        ) : (
          <>
            <Text style={styles.heading}>Suggested for you</Text>
            {suggested === null ? <SearchNote>Finding golfers…</SearchNote>
              : !suggested.length ? <SearchNote>No suggestions yet. Search for a golfer by name or @username.</SearchNote>
              : suggested.map((g) => row(g, g.mutuals ? `${g.mutuals} mutual friend${g.mutuals === 1 ? "" : "s"}` : "Suggested for you",
                <RowFriendButton relation={g.relation} busy={busy === g.id} onAdd={() => void add(g)} />))}
          </>
        )}
      </ScrollView>
      </>}
      </View>
      {watching && <LiveRoundSheet profileId={watching} onClose={() => setWatching(null)} />}
    </FairwayBackground>
  );
}

/** Space inside the Friends card. */
const CARD_PAD = 14;
/** Space between the Join / Add Friends / camera buttons and the card under them. */
const ACTION_GAP = 8;

const styles = StyleSheet.create({
  header: { paddingHorizontal: gutter },
  actions: { position: "absolute", left: CARD_SIDE, right: CARD_SIDE, height: minTap, flexDirection: "row", gap: 8 },
  action: { flex: 1, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: "rgba(18,60,45,0.88)", borderWidth: 1, borderColor: colors.tripBorder },
  actionOn: { backgroundColor: colors.goldBright, borderColor: colors.goldBright },
  actionText: { fontFamily: fonts.bold, fontSize: 15, color: colors.searchInk },
  actionTextOn: { color: colors.maroon900 },
  camera: { width: minTap, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: "rgba(18,60,45,0.88)", borderWidth: 1, borderColor: colors.tripBorder },
  top: { paddingHorizontal: CARD_PAD, paddingTop: CARD_PAD },
  tabs: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.searchLine },
  tab: { flex: 1, minHeight: minTap, alignItems: "center", justifyContent: "center", borderBottomWidth: 2, borderBottomColor: "transparent", marginBottom: -1 },
  tabOn: { borderBottomColor: colors.avatarGold },
  tabText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.searchMuted },
  tabTextOn: { color: colors.searchInk },
  liveTag: { fontFamily: fonts.capsBold, fontSize: 12, letterSpacing: 1, color: colors.liveRed },
  finalTag: { fontFamily: fonts.capsBold, fontSize: 12, letterSpacing: 1, color: colors.goldBright },
  content: { paddingHorizontal: CARD_PAD, paddingBottom: 24 },
  heading: { marginTop: 18, marginBottom: 6, fontFamily: fonts.bold, fontSize: 16, color: colors.searchInk },
  answers: { flexDirection: "row", alignItems: "center", gap: 6 },
  accept: { minHeight: 32, paddingHorizontal: 14, justifyContent: "center", borderRadius: 999, backgroundColor: colors.goldBright },
  acceptText: { fontFamily: fonts.bold, fontSize: 13, color: colors.maroon900 },
  decline: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
});
