import { useEffect, useMemo, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { useMenuEdgeSwipe } from "~/lib/menuEdgeSwipe.ts";
import { SymbolView } from "expo-symbols";
import { Alert, Animated, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { cardOf, groupOrder, leaderboard, type League, type LeagueGroup } from "@/lib/platform/leagues";
import type { HoleInput } from "@/lib/platform/roundGames";
import { LeagueSettings } from "~/components/leagues/LeagueSettings.tsx";
import { NoSwipeBack } from "~/components/NoSwipeBack.tsx";
import { PlayMenu } from "~/components/play/PlayMenu.tsx";
import { groupGame } from "~/components/leagues/LeagueViews.tsx";
import { LeagueHome, type LeagueSection } from "~/components/leagues/LeagueHome.tsx";
import { LeagueGolf } from "~/components/leagues/LeagueGolf.tsx";
import { AreaTabBar } from "~/components/trips/AreaTabBar.tsx";
import { TripFeed } from "~/components/trips/TripFeed.tsx";
import { TripChat } from "~/components/trips/TripChat.tsx";
import { useTripCollapse } from "~/lib/tripScroll.ts";
import { Button } from "~/components/Button.tsx";
import { LiveRoundSheet } from "~/components/friends/LiveRoundSheet.tsx";
import { ScoringSheet } from "~/components/round/ScoringSheet.tsx";
import { RoundRecapFor } from "~/components/RoundRecap.tsx";
import { leagueGameRecap, leagueMatchRecap } from "@/lib/platform/roundRecap";
import { recapIds } from "~/lib/roundRecap.ts";
import { StateSlot } from "~/components/StateSlot.tsx";
import type { ScoreDraft } from "~/lib/durableScoreDrafts.ts";
import type { LeagueScoreValue } from "~/lib/leagueDraftTransport.ts";
import { firstName, placeLabel } from "~/lib/leaguesUi.ts";
import { apiJson } from "~/lib/api.ts";
import { postLeague, useLeague, type Act } from "~/lib/useLeague.ts";
import { emptyStats } from "~/lib/useRoundScoring.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { showToast } from "~/components/Toast.tsx";
import { colors, fonts, gutter, minTap, spectralCapCenter } from "~/lib/theme.ts";

const TABS = ["Home", "Golf"] as const;
type Tab = (typeof TABS)[number];
// The trip page's header row (app/trips/[id].tsx): the 44pt buttons.
const HEADER_HEIGHT = 44;

/**
 * A league (owner 2026-12-12: looks exactly like a Golf Trip, minus Venue + Itinerary): ☰ · name · Feed · Chat · ⚙,
 * the underlined Home · Golf tabs, Home (LeagueHome) and Golf (LeagueGolf: Leaderboard · Skins · Pairs · Group · Tee
 * Times), and League Settings in the Trip Settings look. Still today's league data (website LeagueHome; project_specs.md
 * "Expo app Step 5"). The group's scorer keeps the whole group's card in the Play tuck-in scoring sheet (par is reference
 * only); everyone else sees who keeps it. Refreshes every 5 seconds while open.
 */
export default function LeagueScreen() {
  useLightStatusBar();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { league, meId, problem, setProblem, load, act, scoreBlocked, scoreDrafts } = useLeague(id);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scoringOpen, setScoringOpen] = useState(false);
  const [liveOpen, setLiveOpen] = useState(false);
  const [sheet, setSheet] = useState<"feed" | "chat" | null>(null);
  const menuSwipe = useMenuEdgeSwipe(() => setMenuOpen(true), !menuOpen && !settingsOpen && !scoringOpen && !sheet);
  const [tab, setTab] = useState<Tab>("Home");
  const [section, setSection] = useState<LeagueSection>("Leaderboard");
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };
  // Scroll down on either tab: the top row tucks away (the trip page's header).
  const collapse = useTripCollapse();
  const { expand } = collapse;
  useEffect(() => { expand(); }, [tab, expand]);
  const headerHeight = collapse.progress.interpolate({ inputRange: [0, 1], outputRange: [HEADER_HEIGHT, 0] });
  const headerOpacity = collapse.progress.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: "clamp" });

  if (!league || meId === null) {
    return (
      <SafeAreaView style={styles.page} edges={["top"]} {...menuSwipe}>
        <NoSwipeBack onBack={() => setMenuOpen(true)} />
        <View style={[styles.gutter, styles.header]}><MenuButton onPress={() => setMenuOpen(true)} /><Text style={styles.headerTitle} numberOfLines={1}>League</Text></View>
        <PlayMenu visible={menuOpen} onClose={() => setMenuOpen(false)} exit={{ label: "Exit League", onPress: () => { setMenuOpen(false); router.back(); } }} />
        <View style={styles.gutter}><StateSlot height={240} tone="dark" state={problem ? { kind: "error", message: problem, onRetry: () => void load() } : { kind: "loading" }} /></View>
      </SafeAreaView>
    );
  }

  const isOrganizer = league.organizer === meId;
  const myGroup = league.groups.find((g) => g.players.includes(meId)) ?? null;
  const live = league.status === "live";
  const settings = (next: Partial<Pick<League, "scoring" | "skins" | "pairs">>) => act({ action: "settings", scoring: next.scoring ?? league.scoring, skins: next.skins ?? league.skins, pairs: next.pairs ?? league.pairs });
  const scorer = live && myGroup?.scorer === meId ? myGroup : null;
  const openGolf = (next: LeagueSection) => { setSection(next); setTab("Golf"); };
  // A player (not the organizer) leaves: off their list, nothing changes for anyone else (project_specs.md, "Leave a Tourney or League").
  const leave = () => {
    setMenuOpen(false);
    Alert.alert("Leave this league?", "It comes off your Leagues. You can rejoin with the code. Rounds you've submitted stay on your profile.", [
      { text: "Cancel", style: "cancel" },
      { text: "Leave", style: "destructive", onPress: () => void (async () => {
        const reply = await apiJson(`/api/leagues/${encodeURIComponent(id)}/leave`, { method: "POST" });
        if (reply.ok) router.back();
        else showToast(`Couldn't leave the league. ${reply.error || "Try again."}`);
      })() }]);
  };
  // Under both tabs: saved score drafts, and who keeps my group's card (same as before).
  const footer = <>
    {problem && <Text style={styles.problem} accessibilityRole="alert">{problem}</Text>}
    {!scorer && scoreDrafts.drafts.length > 0 && <View>
      <Text style={styles.sheetNote}>Saved score drafts for this league remain on this device.</Text>
      <LeagueDraftNotices league={league} drafts={scoreDrafts.drafts} resolveDraft={scoreDrafts.resolve} />
    </View>}
    {live && myGroup && myGroup.scorer !== meId && (
      <View><Text style={styles.keeps}>{`${league.players.find((p) => p.profileId === myGroup.scorer)?.name ?? "Your scorer"} keeps your group's card.`}</Text><Button label="Open live sheet" onPress={() => setLiveOpen(true)} /></View>
    )}
  </>;
  const scrollProps = {
    contentContainerStyle: [styles.scroll, scorer && styles.roomForSheet], onScroll: collapse.onScroll, scrollEventThrottle: 16,
    refreshControl: <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.goldBright} />,
  };
  const others = league.players.filter((p) => p.profileId !== meId).map((p) => p.name);

  return (
    <View style={styles.page} {...menuSwipe}>
      <NoSwipeBack onBack={() => setMenuOpen(true)} />
      <SafeAreaView edges={["top"]}>
        <View style={styles.gutter}>
          <Animated.View style={[styles.header, { height: headerHeight, opacity: headerOpacity }]}>
            <MenuButton onPress={() => setMenuOpen(true)} />
            <Text style={styles.headerTitle} numberOfLines={1} accessibilityRole="header">{league.name}</Text>
            <View style={styles.headerSide}>
              <HeaderIcon icon="newspaper" label="League feed" onPress={() => setSheet("feed")} />
              <HeaderIcon icon="message" label="League chat" onPress={() => setSheet("chat")} />
              <HeaderIcon icon="gearshape" label="League settings" onPress={() => setSettingsOpen(true)} />
            </View>
          </Animated.View>
        </View>
        <AreaTabBar tabs={TABS} tab={tab} onChange={setTab} progress={collapse.progress} label="League sections" />
      </SafeAreaView>
      <PlayMenu visible={menuOpen} onClose={() => setMenuOpen(false)} exit={{ label: "Exit League", onPress: () => { setMenuOpen(false); router.back(); } }}
        leave={isOrganizer ? undefined : { label: "Leave League", onPress: leave }} />
      {tab === "Home" ? (
        <ScrollView {...scrollProps}>
          <LeagueHome league={league} meId={meId} onOpen={openGolf} onOpenLive={() => openGolf("Leaderboard")} />
          <View style={[styles.gutter, styles.homeFooter]}>{footer}</View>
        </ScrollView>
      ) : (
        <ScrollView {...scrollProps}>
          <LeagueGolf league={league} meId={meId} isOrganizer={isOrganizer} section={section} onSection={setSection} footer={footer}
            onCarryover={(carryover) => void settings({ skins: { ...league.skins, carryover } })}
            onGame={(group, game) => void act({ action: "game", group, game, inputs: [] })} />
        </ScrollView>
      )}
      <TripFeed open={sheet === "feed"} onClose={() => setSheet(null)} />
      <TripChat open={sheet === "chat"} onClose={() => setSheet(null)} tripName={league.name} members={others} />
      {liveOpen && <LiveRoundSheet profileId={meId} expectedKey={`league:${league.id}`} onClose={() => setLiveOpen(false)} />}
      {scorer && <GroupScoring onVisibilityChange={setScoringOpen} key={scorer.number} league={league} group={scorer} act={act} scoreBlocked={scoreBlocked} scoreReady={scoreDrafts.ready} scoreProblem={problem} drafts={scoreDrafts.drafts} resolveDraft={scoreDrafts.resolve} />}
      {/* After-round recap: once my group's card is in, for the scorer and everyone in the group (once per phone). */}
      <RoundRecapFor roundId={myGroup?.submitted ? recapIds.league(league.id) : null} extra={myGroup?.submitted ? { match: leagueMatchRecap(league, meId), games: [leagueGameRecap(league, meId)].filter((g) => g !== null), format: league.scoring === "Net" ? "Net stroke play" : "Stroke play" } : undefined} onlyIfUnseen />
      <LeagueSettings open={settingsOpen} onClose={() => setSettingsOpen(false)} league={league} isOrganizer={isOrganizer} problem={problem} onSettings={settings} act={act} onLeave={leave}
        onLive={async (next) => {
          const reply = await postLeague(id, { action: "visibility", ...next });
          setProblem(reply.ok ? null : reply.message ?? "Couldn't change who can watch. Try again.");
          void load(); return reply;
        }}
        onCopy={async (date) => {
          const reply = await postLeague(id, { action: "copy", date });
          if (!reply.ok || typeof reply.id !== "string") return reply.message ?? "Couldn't copy the league. Try again.";
          setSettingsOpen(false);
          router.replace({ pathname: "/leagues/[id]", params: { id: reply.id } });
          return null;
        }}
        onDelete={async () => {
          const reply = await apiJson(`/api/leagues/${encodeURIComponent(id)}`, { method: "DELETE" });
          if (!reply.ok) return reply.error || "Couldn't delete the league. Try again.";
          setSettingsOpen(false);
          router.back();
          return null;
        }} />
    </View>
  );
}

function MenuButton({ onPress }: { onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel="Open Menu" onPress={onPress} style={styles.headerIcon}>
    <View style={styles.menuLine} /><View style={styles.menuLine} /><View style={styles.menuLine} />
  </Pressable>;
}

function HeaderIcon({ icon, label, onPress }: { icon: "newspaper" | "message" | "gearshape"; label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.headerIcon}><SymbolView name={icon} size={24} tintColor={colors.white} /></Pressable>;
}

/**
 * The scorer keeps the whole group's card (website GroupScoring): everyone in the group in the Play scoring sheet, the
 * group game's taps per hole, then Submit on the Card (the group's scores lock).
 */
/** `light`: inside the cream scoring sheet (light pills); otherwise on the green page (glass pills). */
function LeagueDraftNotices({ league, drafts, resolveDraft, light = false }: { league: League; drafts: ScoreDraft<LeagueScoreValue>[]; resolveDraft: (key: string, choice: "saved" | "mine") => Promise<void>; light?: boolean }) {
  const variant = light ? "glassLight" : "glass";
  return <View>
    {drafts.filter(draft => draft.status !== "pending").map(draft => <View key={draft.key}><Text style={styles.sheetProblem}>{draft.status === "conflict" ? `${league.players.find(player => player.profileId === draft.value.player)?.name ?? "Player"}, hole ${draft.value.hole}: your score ${draft.value.strokes ?? "empty"}; saved score ${draft.serverValue?.strokes ?? "empty"}.` : `${league.players.find(player => player.profileId === draft.value.player)?.name ?? "Player"}, hole ${draft.value.hole}: this draft could not be applied.`}</Text><Button variant={variant} label="Use saved score" onPress={() => void resolveDraft(draft.key, "saved")} />{draft.status === "conflict" && <Button variant={variant} label="Keep my score" onPress={() => void resolveDraft(draft.key, "mine")} />}</View>)}
    {drafts.some(draft => draft.status === "pending") && <Text style={styles.sheetNote}>Scores saved on this device are waiting to sync.</Text>}
  </View>;
}

function GroupScoring({ league, group, act, scoreBlocked, scoreReady, scoreProblem, drafts, resolveDraft, onVisibilityChange }: { league: League; group: LeagueGroup; act: Act; scoreBlocked: boolean; scoreReady: boolean; scoreProblem: string | null; drafts: ScoreDraft<LeagueScoreValue>[]; resolveDraft: (key: string, choice: "saved" | "mine") => Promise<void>; onVisibilityChange: (open: boolean) => void }) {
  const [open, setOpen] = useState(false);
  useEffect(() => { onVisibilityChange(open); return () => onVisibilityChange(false); }, [open, onVisibilityChange]);
  const [submitting, setSubmitting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [stats, setStats] = useState(emptyStats);
  const order = groupOrder(group);
  const people = useMemo(() => order.map((id) => ({ key: id, name: firstName(league.players.find((p) => p.profileId === id)?.name ?? "Player"), strokes: cardOf(league, id) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [league, group]);
  const board = leaderboard(league, league.scoring);
  const position = placeLabel(board.find(row => row.profileId === group.scorer)?.position ?? null, board.map(row => row.position));
  const game = groupGame(league, group);
  const inputs = group.inputs ?? [];
  const setPick = (hole: number, next: HoleInput) => {
    const all = Array.from({ length: 18 }, (_, h) => (h === hole ? { ...inputs[h], ...next } : inputs[h] ?? {}));
    void act({ action: "game", group: group.number, game: group.game ?? null, inputs: all });
  };
  async function submit() {
    setSubmitting(true); setProblem(null);
    const reply = await act({ action: "submit", group: group.number });
    setSubmitting(false);
    if (!reply.ok) setProblem(reply.message ?? "Couldn't submit. Try again.");
    else setOpen(false);
  }
  return (
    <ScoringSheet fieldPosition={position} liveProfile={{ profileId: group.scorer, expectedKey: `league:${league.id}` }} open={open} onOpenChange={setOpen} people={people} meKey={group.scorer} par={league.course.par} range={[0, 18]} startHole={group.hole} stats={false}
      myStats={stats} onMyStats={setStats} onStrokes={(key, hole, strokes) => void act({ action: "strokes", player: key, hole: hole + 1, strokes })}
      onFinish={() => {}} holeAlert={() => false} game={game?.config ?? null} gameFits={!!game} sideGames={undefined} inputs={inputs} onPick={setPick}
      onSubmit={() => void submit()} submitting={submitting} locked={Boolean(group.submitted) || !scoreReady} canSubmit={!scoreBlocked} referencePar
      cardNotice={<View>
        {(problem || (scoreBlocked && scoreProblem)) && <Text style={styles.sheetProblem}>{problem ?? scoreProblem}</Text>}
        <LeagueDraftNotices light league={league} drafts={drafts} resolveDraft={resolveDraft} />
        {group.submitted && <Text style={styles.sheetNote}>Card in. The group&apos;s scores are locked.</Text>}
      </View>} />
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  gutter: { paddingHorizontal: gutter },
  // The trip page's header (app/trips/[id].tsx).
  header: { height: HEADER_HEIGHT, flexDirection: "row", alignItems: "center", overflow: "hidden" },
  headerSide: { width: minTap * 3, flexDirection: "row", alignItems: "center" },
  headerIcon: { width: minTap, height: minTap, alignItems: "center", justifyContent: "center", gap: 4 },
  menuLine: { width: 20, height: 2, borderRadius: 1, backgroundColor: colors.white },
  headerTitle: { flex: 1, textAlign: "left", fontFamily: fonts.bold, fontSize: 24, letterSpacing: -0.4, color: colors.white, ...spectralCapCenter(24) },
  scroll: { paddingBottom: 48 },
  roomForSheet: { paddingBottom: 160 },
  homeFooter: { marginTop: 16, gap: 12 },
  problem: { fontFamily: fonts.semibold, fontSize: 14, color: colors.errorOnMaroon },
  keeps: { fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted, textAlign: "center" },
  sheetProblem: { fontFamily: fonts.semibold, fontSize: 14, color: colors.error },
  sheetNote: { fontFamily: fonts.regular, fontSize: 14, color: colors.inkMuted },
});
