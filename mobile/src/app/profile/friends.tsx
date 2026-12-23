import * as Haptics from "expo-haptics";
import { InvitePicker } from "~/components/setup/InvitePicker.tsx";
import type { RoundPlayer } from "@/lib/platform/personalRound";
import { useCallback, useEffect, useRef, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { LinearGradient } from "expo-linear-gradient";
import { Animated, AppState, Keyboard, Pressable, RefreshControl, StyleSheet, useWindowDimensions, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { toParLabel, type LiveRoundCard } from "@/lib/platform/liveRounds";
import { dayBadge, localDate } from "@/lib/platform/liveRoundDay";
import { PageHeader } from "~/components/PageHeader.tsx";
import { FairwayBackground } from "~/components/FairwayBackground.tsx";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { Avatar } from "~/components/Avatar.tsx";
import { CARD_SIDE, CARD_TOP, cardFrame, cardStyles } from "~/components/qr/cardFrame.ts";
import { JoinCard } from "~/components/qr/JoinCard.tsx";
import { PlayingFriendCard } from "~/components/friends/PlayingFriendCard.tsx";
import { PlayingCard } from "~/components/friends/PlayingCard.tsx";
import { DrillFriendCard } from "~/components/friends/DrillFriendCard.tsx";
import { chooseFriendActivity, drillShowsToday, type LiveDrillCard } from "@/lib/platform/liveDrills";
import { LiveRoundSheet } from "~/components/friends/LiveRoundSheet.tsx";
import { RowFriendButton } from "~/components/profile/FriendButtons.tsx";
import { GuestBar, SearchBar, SearchNote, SearchProblem, SearchRow } from "~/components/Search.tsx";
import { apiGet, apiJson } from "~/lib/api.ts";
import { answerRequest, befriend, matchesFriend, type FriendListItem, type FriendRequest, type GolferResult, type Relation } from "~/lib/friends.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, lift, minTap, motion, radius } from "~/lib/theme.ts";
import { formatHandicapIndex } from "@/lib/handicap/format";
import type { ProfileModel } from "~/lib/profileTypes.ts";
import { friendRoundSummary } from "@/lib/profile/friendRoundSummary";

type Tab = "friends" | "playing" | "suggested";
/** The Playing tab refreshes this often while it's open and the app is in front (spec: ~15 s). */
const PLAYING_POLL_MS = 60_000; // docs/architecture/scaling.md: the live round itself updates on its own signal
type Person = { id: string; name: string; username: string | null; photoUrl: string | null };

function lastPlayedLabel(date: string | null | undefined): string {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return "—";
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.floor((today - Date.parse(`${date}T00:00:00Z`)) / 86400000);
  if (!Number.isFinite(days) || days < 0) return "—";
  return days === 0 ? "Today" : days === 1 ? "Yesterday" : `${days} Days Ago`;
}

/**
 * My Friends page (spec 2026-12-06 friends live rounds): opened from Friends on my profile. Friends = requests on top,
 * then my friends (typing narrows them) · Playing = friends in a round right now · Suggested = "Suggested for you".
 */
export type FriendsSimulation = { friends: FriendListItem[]; playing: LiveRoundCard[]; drills?: LiveDrillCard[]; onBack: () => void };
export default function FriendsPage({ simulation, invite }: { simulation?: FriendsSimulation; invite?: { taken: string[]; onClose: () => void; onInvite: (player: RoundPlayer, photo?: string | null) => Promise<boolean>; onGuest: (name: string) => void } } = {}) {
  useLightStatusBar();
  const { height: screenHeight } = useWindowDimensions();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [inviteSearch, setInviteSearch] = useState(false);
  const [inviteSelection, setInviteSelection] = useState<FriendListItem | null>(null);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [mode, setMode] = useState<"friends" | "join">("friends");
  const [tab] = useState<Tab>(!invite && (params.tab === "playing" || params.tab === "suggested") ? params.tab : "friends");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"activity" | "name">("activity");
  const [lookup, setLookup] = useState(false);
  // Whose live round is slid up (owner 2026-12-07: the standard slide-up, not a separate page).
  const [watching, setWatching] = useState<string | null>(null);
  const [friends, setFriends] = useState<FriendListItem[] | null>(null);
  const [incoming, setIncoming] = useState<FriendRequest[]>([]);
  const [suggested, setSuggested] = useState<GolferResult[] | null>(null);
  const [playing, setPlaying] = useState<LiveRoundCard[] | null>(null);
  // Friends doing a drill (spec 2026-12-12 live drills), from the same request as `playing`.
  const [drills, setDrills] = useState<LiveDrillCard[]>([]);
  const [playingProblem, setPlayingProblem] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const words = query.trim();

  useEffect(() => {
    if (simulation) { setFriends(simulation.friends); setPlaying(simulation.playing); setDrills(simulation.drills ?? []); return; }
    let active = true;
    apiJson<{ incoming?: FriendRequest[] }>("/api/profile/friends?requests=1").then((r) => { if (r.ok) setIncoming(r.body.incoming ?? []); });
    apiJson<{ golfers?: GolferResult[] }>("/api/profile/search?suggest=1").then((r) => setSuggested(r.ok ? r.body.golfers ?? [] : []));
    void (async () => {
      const reply = await apiGet<{ status: string; friends?: FriendListItem[] }>("/api/app/profile?view=friends");
      if (!active) return;
      const list = reply.ok && reply.data.status === "ok" ? reply.data.friends ?? [] : [];
      setFriends(list);
      // Older servers return identities only. Read the same profile screen the player can already open.
      const missing = list.filter((f) => f.username && (f.lastPlayed === undefined || f.handicap === undefined || f.lastToPar === undefined || f.lastCourse === undefined));
      for (let i = 0; i < missing.length && active; i += 5) {
        const results = await Promise.all(missing.slice(i, i + 5).map(async (friend) => {
          const result = await apiGet<{ status: string; profile?: ProfileModel }>(`/api/app/profile?view=user&username=${encodeURIComponent(friend.username!)}`);
          if (!result.ok || result.data.status !== "ok" || !result.data.profile) return null;
          const profile = result.data.profile;
          return { id: friend.id, ...friendRoundSummary(profile.rounds.status === "ok" ? profile.rounds.value : []), handicap: profile.modernStats?.handicapIndex ?? null };
        }));
        if (!active) return;
        setFriends((current) => current?.map((friend) => {
          const values = results.find((result) => result?.id === friend.id);
          return values ? { ...friend, lastPlayed: values.lastPlayed, lastToPar: values.lastToPar, lastCourse: values.lastCourse, handicap: values.handicap } : friend;
        }) ?? current);
      }
    })();
    return () => { active = false; };
  }, [simulation]);

  const loadPlaying = useCallback(async () => {
    // ?day=1: finished friends stay (gold FINAL) for the rest of the day (spec 2026-12-07 live final day status); a
    // round from before midnight on this phone drops off.
    const r = await apiGet<{ status: string; cards?: LiveRoundCard[]; drills?: LiveDrillCard[] }>("/api/app/live-rounds/friends?day=1");
    // A failed refresh keeps the last list on screen with a note.
    if (r.ok) setDrills((r.data.drills ?? []).filter((d) => drillShowsToday(d)));
    if (r.ok) { setPlaying((r.data.cards ?? []).filter((c) => dayBadge({ status: c.status, finishedAt: c.finishedAt ?? null, day: c.day }) !== null)); setPlayingProblem(null); } else { setPlaying((list) => list ?? []); setPlayingProblem(r.error); }
  }, []);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useFocusEffect(useCallback(() => {
    if (simulation) return;
    // Friends tab polls too, so friends who are live float to the top with a LIVE tag (owner 2026-12-07).
    if (tab === "suggested") return;
    void loadPlaying();
    const start = () => { if (!timer.current) timer.current = setInterval(() => void loadPlaying(), PLAYING_POLL_MS); };
    const stop = () => { if (timer.current) clearInterval(timer.current); timer.current = null; };
    start();
    const sub = AppState.addEventListener("change", (state) => { if (state === "active") { void loadPlaying(); start(); } else stop(); });
    return () => { stop(); sub.remove(); };
  }, [tab, loadPlaying, simulation]));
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
  const chooseFriend = (friend: FriendListItem) => { if (invite && !invite.taken.includes(friend.id)) { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); setInviteSelection(friend); } };
  const openProfile = (username: string | null) => { if (username && !simulation) router.push({ pathname: "/profile/[username]", params: { username } }); };
  const row = (g: Person, note?: string, end?: React.ReactNode, compact = false) => (
    <SearchRow key={g.id} title={g.name} subtitle={[g.username ? `@${g.username}` : null, note].filter(Boolean).join(" · ") || undefined} goldSubtitle
      person={{ name: g.name, photoUrl: g.photoUrl }} onPress={() => { const friend = friends?.find(f => f.id === g.id); if (invite && friend) chooseFriend(friend); else openProfile(g.username); }} end={end} compact={compact} />
  );
  const allRounds = new Map((playing ?? []).map((c) => [c.player.profileId, c]));
  const allDrills = new Map(drills.map((d) => [d.player.profileId, d]));
  const chosen = new Map((friends ?? []).map((f) => [f.id, chooseFriendActivity(allRounds.get(f.id), allDrills.get(f.id), f.lastPlayed === localDate(new Date()))]));
  const cardsByPlayer = new Map([...allRounds].filter(([id]) => chosen.get(id) === "round"));
  const drillsByPlayer = new Map([...allDrills].filter(([id]) => chosen.get(id) === "drill"));
  // Two headers only (owner 2026-12-22): Live = anyone golfing today (playing now, teeing off later, or finished: the card
  // shows F and the final score), Friends = everyone else. No separate "Played" header.
  const todayOrder = (friend: FriendListItem) => {
    const round = cardsByPlayer.get(friend.id);
    const drill = drillsByPlayer.get(friend.id);
    if ((round?.status === "live" && !round.teeTime) || drill?.status === "live") return 0;
    if (round?.teeTime) return 1;
    if (round || drill || friend.lastPlayed === localDate(new Date())) return 2;
    return null;
  };
  const groupOf = (friend: FriendListItem) => todayOrder(friend) === null ? "Friends" : "Live";
  const shownFriends = friends?.filter((f) => matchesFriend(f, words) && (!invite || !invite.taken.includes(f.id))) ?? null;
  const groups = (["Live", "Friends"] as const).map((title) => ({
    title, people: (shownFriends ?? []).filter((f) => groupOf(f) === title).sort((a, b) =>
      (title === "Live" ? (todayOrder(a) ?? 3) - (todayOrder(b) ?? 3) : 0)
      || (sort === "activity" ? (b.lastPlayed ?? "").localeCompare(a.lastPlayed ?? "") : 0) || a.name.localeCompare(b.name)),
  })).filter((group) => group.people.length > 0);

  if (invite && inviteSearch) return <InvitePicker searchOnly taken={invite.taken} onClose={() => setInviteSearch(false)} onInvite={invite.onInvite} onGuest={invite.onGuest} />;
  return (
    <FairwayBackground friendsCut>
      <SafeAreaView edges={["top"]} style={styles.header}><PageHeader title="Friends" back onBack={invite?.onClose ?? simulation?.onBack} tone="dark" /></SafeAreaView>
      {/* QR Invites (spec 2026-12-08): Join swaps the card to my events' QR codes; Add Friends = my friend QR; camera = scan. */}
      <View style={[styles.actions, { top: screenHeight * CARD_TOP + 24 - ACTION_GAP - minTap }]}>
        {!invite && <Pressable accessibilityRole="button" accessibilityState={{ selected: mode === "join" }} onPress={() => setMode((m) => m === "join" ? "friends" : "join")} style={[styles.action, mode === "join" && styles.actionOn]}>
          <LinearGradient pointerEvents="none" colors={[colors.control, colors.raised]} style={styles.actionFace} />
          <Text style={[styles.actionText, mode === "join" && styles.actionTextOn]}>Join Session</Text>
        </Pressable>}
        <Pressable accessibilityRole="button" onPress={() => invite ? setInviteSearch(true) : setLookup(true)} style={styles.action}>
          <LinearGradient pointerEvents="none" colors={[colors.control, colors.raised]} style={styles.actionFace} />
          <Text style={styles.actionText}>{invite ? "Search Players" : "Player Lookup"}</Text>
        </Pressable>
        {!invite && <Pressable accessibilityRole="button" accessibilityLabel="Scan a code" onPress={() => { if (!simulation) router.push("/qr-scan"); }} style={styles.camera}>
          <LinearGradient pointerEvents="none" colors={[colors.control, colors.raised]} style={styles.actionFace} />
          <SymbolView name="camera.viewfinder" size={20} tintColor={colors.goldBright} />
        </Pressable>}
      </View>
      {mode === "friends" && tab === "friends" && <View style={[styles.search, { top: screenHeight * CARD_TOP + 24 }]}>
        {/* Adding players to a round (owner 2026-12-17): the bar splits, Search friends | Add Guest. */}
        {invite ? <View style={styles.splitBars}>
          <View style={{ flex: 1 }}><SearchBar value={query} onChange={setQuery} placeholder="Search friends" /></View>
          <View style={{ flex: 1 }}><GuestBar onAdd={invite.onGuest} /></View>
        </View> : <SearchBar value={query} onChange={setQuery} onCancel={query ? () => setQuery("") : undefined} placeholder="Search friends" />}
      </View>}
      <View style={[cardStyles.card, cardFrame(screenHeight), { top: screenHeight * CARD_TOP + 24 }, mode === "friends" && tab === "friends" && { top: screenHeight * CARD_TOP + SEARCH_SPACE + 24, height: screenHeight * 0.6 - SEARCH_SPACE }]}>
      {mode === "join" ? (simulation ? <SearchNote>No sample join codes.</SearchNote> : <JoinCard />) : <>
      {tab === "friends" && <View style={styles.listHeader}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Sort friends: ${sort === "activity" ? "activity" : "name"}. Change sort order`} onPress={() => setSort((s) => s === "activity" ? "name" : "activity")} hitSlop={10} style={styles.sort}>
          <Text style={styles.sortText}>Sort: {sort === "activity" ? "Activity" : "A–Z"}</Text>
          <SymbolView name="arrow.up.arrow.down" size={12} tintColor={colors.ink} />
        </Pressable>
      </View>}
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        refreshControl={tab === "playing" ? <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.goldBright} /> : undefined}>
        {problem && <SearchProblem>{problem}</SearchProblem>}
        {tab === "friends" ? (
          <>
            {!invite && incoming.length > 0 && !words && (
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
                  {groups.map((group) => <View key={group.title}>
                    <View style={styles.sectionHeadingWrap}>
                      <View style={[styles.sectionHeading, group.title !== "Friends" ? styles.headingLive : styles.headingFriends]}>
                        <Text style={styles.sectionHeadingText}>{group.title}</Text>
                      </View>
                    </View>
                    {group.people.map((f) => <InviteFriendRow key={f.id} selected={!!invite && inviteSelection?.id === f.id} busy={inviteBusy} onInvite={() => { if (!invite || inviteBusy) return; setInviteBusy(true); void invite.onInvite({ name: f.name, profileId: f.id, handicap: null }, f.photoUrl).finally(() => setInviteBusy(false)); }}>{progress => group.title !== "Friends" && drillsByPlayer.has(f.id) ? <DrillFriendCard card={drillsByPlayer.get(f.id)!} onPress={() => invite ? chooseFriend(f) : openProfile(f.username)} />
                      : group.title !== "Friends" ? <PlayingFriendCard key={f.id} friend={f} card={cardsByPlayer.get(f.id)} onPress={() => { if (invite) { chooseFriend(f); return; } if (f.username && !simulation) router.push({ pathname: "/profile/[username]", params: { username: f.username, live: cardsByPlayer.has(f.id) ? "1" : "saved" } }); }} /> : <LiftedBox key={f.id} outline="none" corner={8} style={styles.friendBox} contentStyle={styles.friendBoxContent}>
                      {row(f, undefined, <Animated.View accessibilityElementsHidden={!!invite && inviteSelection?.id === f.id} importantForAccessibility={invite && inviteSelection?.id === f.id ? "no-hide-descendants" : "auto"} style={{ width: progress.interpolate({ inputRange: [0, 1], outputRange: [122, 0] }), overflow: "hidden" }}><Animated.View style={[styles.friendStats, { width: 122, transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, 80] }) }] }]}>
                        <View style={group.title === "Friends" ? styles.playedColumn : undefined}>
                          {group.title === "Friends" && <Text style={styles.friendStatLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>Played</Text>}
                          <View accessible accessibilityLabel={`Last played: ${lastPlayedLabel(f.lastPlayed)}`} style={[styles.friendStat, group.title === "Friends" && styles.statFill]}><LinearGradient pointerEvents="none" colors={[colors.control, colors.raised]} style={styles.friendStatFace} /><Text style={styles.friendStatValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{lastPlayedLabel(f.lastPlayed)}</Text></View>
                        </View>
                        <View style={group.title === "Friends" ? styles.handicapColumn : undefined}>
                          {group.title === "Friends" && <Text style={styles.friendStatLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>Handicap</Text>}
                          <View accessible accessibilityLabel={`Handicap: ${formatHandicapIndex(f.handicap)}`} style={[styles.friendStat, group.title === "Friends" && styles.statFill]}><LinearGradient pointerEvents="none" colors={[colors.control, colors.raised]} style={styles.friendStatFace} /><Text style={styles.friendStatValue}>{formatHandicapIndex(f.handicap)}</Text></View>
                        </View>
                      </Animated.View></Animated.View>, true)}
                    </LiftedBox>}</InviteFriendRow>)}
                  </View>)}
                </>
              )}
          </>
        ) : tab === "playing" ? (
          <>
            {playingProblem && <SearchProblem>{playingProblem}</SearchProblem>}
            {playing === null ? <SearchNote>Checking who's playing…</SearchNote>
              : !playing.length && !drillsByPlayer.size ? <SearchNote>None of your friends are playing right now.</SearchNote>
              : <>
                {[...cardsByPlayer.values()].map((card) => (
                  <PlayingCard key={card.player.profileId} card={card} onPress={() => setWatching(card.player.profileId)} />
                ))}
                {[...drillsByPlayer.values()].map((d) => <DrillFriendCard key={d.sessionId} card={d} onPress={() => openProfile(d.player.username)} />)}
              </>}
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
      {lookup && <PlayerLookup friends={friends ?? []} simulation={!!simulation} startTop={screenHeight * CARD_TOP - ACTION_GAP - minTap} onClose={() => setLookup(false)} />}
    </FairwayBackground>
  );
}


/** Reveal the round action beside the selected existing friend card. */
function InviteFriendRow({ children, selected, busy, onInvite }: { children: (progress: Animated.Value) => React.ReactNode; selected: boolean; busy: boolean; onInvite: () => void }) {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(progress, { toValue: selected ? 1 : 0, duration: motion.base, useNativeDriver: false }).start(); }, [progress, selected]);
  return <View style={styles.inviteRow}>
    <View style={styles.inviteCard}>{children(progress)}{selected && <View pointerEvents="none" style={styles.selectedOutline} />}</View>
    <Animated.View style={[styles.inviteReveal, { width: progress.interpolate({ inputRange: [0, 1], outputRange: [0, 116] }), opacity: progress }]}>
      {selected && <Pressable accessibilityRole="button" accessibilityLabel="Send round invitation" accessibilityState={{ disabled: busy, busy }} disabled={busy} onPress={onInvite} style={styles.inviteAction}><Text style={styles.inviteActionText}>{busy ? "Sending" : "Invite"}</Text><View style={styles.inviteArrow}><SymbolView name="arrow.right" size={15} weight="semibold" tintColor={colors.goldBright} /></View></Pressable>}
    </Animated.View>
  </View>;
}

function PlayerLookup({ friends, simulation, startTop, onClose }: { friends: FriendListItem[]; simulation: boolean; startTop: number; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GolferResult[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  const words = query.trim();
  useEffect(() => {
    const animation = Animated.timing(progress, { toValue: 1, duration: 260, useNativeDriver: true });
    animation.start(({ finished }) => { if (finished) setReady(true); });
    return () => animation.stop();
  }, [progress]);
  useEffect(() => {
    setResults([]); setProblem(null); setSearching(false);
    if (words.length < 2 || simulation) return;
    const controller = new AbortController();
    setSearching(true);
    const timer = setTimeout(async () => {
      const reply = await apiJson<{ golfers?: GolferResult[] }>(`/api/profile/search?q=${encodeURIComponent(words)}`, { signal: controller.signal });
      if (controller.signal.aborted) return;
      setSearching(false);
      if (reply.ok) setResults(reply.body.golfers ?? []); else setProblem(reply.error);
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [words, simulation]);
  const local = words ? friends.filter((friend) => matchesFriend(friend, words)).map((friend): GolferResult => ({ ...friend, relation: "friends", isPrivate: false })) : [];
  const ids = new Set(local.map((friend) => friend.id));
  const others = results.filter((person) => !ids.has(person.id));
  const found = [...local, ...others.filter((person) => person.relation === "friends"), ...others.filter((person) => person.relation !== "friends")];
  const close = () => { Keyboard.dismiss(); setReady(false); Animated.timing(progress, { toValue: 0, duration: 200, useNativeDriver: true }).start(({ finished }) => { if (finished) onClose(); }); };
  async function add(person: GolferResult) {
    if (simulation) return;
    setBusy(person.id); setProblem(null);
    const reply = await befriend(person.id);
    setBusy(null);
    if (!reply.ok) { setProblem(reply.error); return; }
    setResults((items) => items.map((item) => item.id === person.id ? { ...item, relation: reply.relation } : item));
  }
  return <View style={styles.lookupOverlay}>
    <Animated.View style={[StyleSheet.absoluteFill, styles.lookupBackdrop, { opacity: progress }]} />
    <Animated.View style={[styles.lookupBar, { top: insets.top, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [startTop - insets.top, 0] }) }], opacity: progress.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 1] }) }]}>
      <SearchBar key={ready ? "focused" : "moving"} value={query} onChange={setQuery} onCancel={close} placeholder="Search players" autoFocus={ready} />
    </Animated.View>
    {ready && <Animated.View style={[styles.lookupResults, { top: insets.top + 55, opacity: progress }]}>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.lookupContent}>
        {problem && <SearchProblem>{problem}</SearchProblem>}
        {!words ? <SearchNote>Search players by name or @username.</SearchNote> : <>
          {found.map((person) => <SearchRow key={person.id} title={person.name} subtitle={person.username ? `@${person.username}` : undefined} goldSubtitle person={{ name: person.name, photoUrl: person.photoUrl }}
            onPress={() => { if (!simulation && person.username) router.push({ pathname: "/profile/[username]", params: { username: person.username } }); }}
            end={<RowFriendButton relation={person.relation} busy={busy === person.id} onAdd={() => void add(person)} />} />)}
          {searching ? <SearchNote>Searching players…</SearchNote> : words.length < 2 ? <SearchNote>Enter two characters to search all players.</SearchNote> : !found.length && !problem ? <SearchNote>No players found.</SearchNote> : null}
        </>}
      </ScrollView>
    </Animated.View>}
  </View>;
}

/** Space inside the Friends card. */
const CARD_PAD = 14;
/** Space between the Join / Add Friends / camera buttons and the card under them. */
const ACTION_GAP = 8;
const SEARCH_SPACE = 50;

const styles = StyleSheet.create({
  splitBars: { flexDirection: "row", gap: 8 },
  inviteRow: { flexDirection: "row", alignItems: "stretch" },
  inviteCard: { flex: 1, minWidth: 0 },
  selectedOutline: { position: "absolute", top: 8, bottom: 0, left: -2, right: -2, borderRadius: radius.chip, borderWidth: 1.5, borderColor: colors.goldBright },
  inviteReveal: { overflow: "hidden", justifyContent: "center", paddingTop: 8 },
  inviteAction: { width: 116, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, minHeight: 48 },
  inviteActionText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  inviteArrow: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  header: { paddingHorizontal: gutter },
  lookupOverlay: { ...StyleSheet.absoluteFill, zIndex: 20 },
  lookupBackdrop: { backgroundColor: colors.darkBackground },
  lookupBar: { position: "absolute", left: gutter, right: gutter },
  lookupResults: { position: "absolute", left: 0, right: 0, bottom: 0 },
  lookupContent: { paddingHorizontal: gutter, paddingBottom: 40 },
  actions: { position: "absolute", left: CARD_SIDE, right: CARD_SIDE, height: minTap, flexDirection: "row", gap: 8 },
  search: { position: "absolute", left: CARD_SIDE, right: CARD_SIDE },
  action: { flex: 1, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: colors.control, ...lift.wideShadow },
  actionOn: { opacity: 0.8 },
  actionFace: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, borderRadius: radius.control },
  actionText: { fontFamily: fonts.bold, fontSize: 15, color: colors.searchInk },
  actionTextOn: { color: colors.goldBright },
  camera: { width: minTap, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: colors.control, ...lift.wideShadow },
  listHeader: { height: 24, backgroundColor: colors.goldBright, alignItems: "flex-end", justifyContent: "center", paddingHorizontal: 10 },
  sort: { flexDirection: "row", alignItems: "center", gap: 4 },
  sortText: { color: colors.ink, fontFamily: fonts.semibold, fontSize: 12 },
  liveTag: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.liveRed },
  finalTag: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.goldBright },
  content: { paddingHorizontal: CARD_PAD, paddingTop: 0, paddingBottom: 24 },
  sectionHeadingWrap: { alignItems: "stretch", marginTop: 12, marginHorizontal: -2 },
  sectionHeading: { alignItems: "center", borderRadius: 4, paddingHorizontal: 8, paddingVertical: 1 },
  headingLive: { backgroundColor: colors.liveRed },
  headingFriends: { backgroundColor: colors.white },
  sectionHeadingText: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  friendBox: { marginTop: 8, marginHorizontal: -2 },
  friendBoxContent: { paddingHorizontal: 10 },
  playingFriend: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 8, paddingRight: 8 },
  playingHole: { width: 54, alignSelf: "stretch", alignItems: "center", justifyContent: "center", backgroundColor: colors.control, borderTopRightRadius: radius.chip, borderBottomRightRadius: radius.chip, paddingHorizontal: 3 },
  playingHoleNumber: { alignSelf: "stretch", textAlign: "center", color: colors.cream, fontFamily: fonts.bold, fontSize: 25, lineHeight: 28 },
  teeTime: { fontSize: 14, lineHeight: 18 },
  holeNudge: { top: 4 },
  playingHoleDetails: { textAlign: "center", color: colors.searchMuted, fontFamily: fonts.semibold, fontSize: 11 },
  teePeriod: { marginTop: -2 },
  holeDetailsRow: { alignSelf: "stretch", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 3, marginTop: -2 },
  playingPerson: { flex: 1, minWidth: 0, justifyContent: "center", transform: [{ translateY: -5 }] },
  playingIdentity: { flexDirection: "row", alignItems: "center", gap: 6 },
  playingAvatar: { transform: [{ translateY: -1 }] },
  playingNames: { flex: 1, minWidth: 0 },
  playingName: { color: colors.cream, fontFamily: fonts.bold, fontSize: 12, lineHeight: 14 },
  playingUsername: { color: colors.avatarGold, fontFamily: fonts.semibold, fontSize: 11, lineHeight: 13 },
  playingCourse: { position: "absolute", left: 62, right: 56, bottom: 2, color: colors.searchMuted, fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14 },
  playingScore: { right: 6, fontFamily: fonts.bold, fontSize: 22, minWidth: 40, textAlign: "right" },
  friendStats: { flexDirection: "row", gap: 4 },
  scoreUnder: { color: colors.scoreUnder },
  scoreEven: { color: colors.goldBright },
  scoreOver: { color: colors.white },
  playedColumn: { width: 72 },
  handicapColumn: { width: 46 },
  friendStatLabel: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 11, textAlign: "center" },
  friendStat: { minWidth: 61, alignItems: "center", justifyContent: "center", paddingHorizontal: 4, paddingVertical: 3, borderRadius: 4, backgroundColor: colors.control, ...lift.tightShadow },
  statFill: { minWidth: 0, width: "100%" },
  friendStatFace: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, borderRadius: 4 },
  friendStatValue: { color: colors.cream, fontFamily: fonts.bold, fontSize: 11 },
  heading: { marginTop: 18, marginBottom: 6, fontFamily: fonts.bold, fontSize: 16, color: colors.searchInk },
  answers: { flexDirection: "row", alignItems: "center", gap: 6 },
  accept: { minHeight: 32, paddingHorizontal: 14, justifyContent: "center", borderRadius: radius.pill, backgroundColor: colors.goldBright },
  acceptText: { fontFamily: fonts.bold, fontSize: 13, color: colors.page },
  decline: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
});
