import { minusSign } from "~/lib/playBoxLook.ts";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { MatchGroupsSheet } from "./MatchGroupsSheet.tsx";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "~/components/Button.tsx";
import { router } from "expo-router";
import { HoldMenu, type HoldAction } from "~/components/HoldMenu.tsx";
import { toParLabel } from "@/lib/platform/teamWin";
import { teamStrokesLabel, type TeamStrokesShown } from "@/lib/platform/tripResults/preview";
import { Linking, Pressable, StyleSheet, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { useFonts, Spectral_500Medium_Italic } from "@expo-google-fonts/spectral";
import { SymbolView, type SFSymbol } from "expo-symbols";
import * as Haptics from "expo-haptics";
import { GlassBacking, useGlass } from "~/components/Glass.tsx";
import { halves, type BigBoardScore } from "@/lib/platform/bigBoard";
import type { HomeCompetitionSummary } from "@/lib/platform/homeCompetition";
import { homeRosterRoles, sortHomeRoster, type HomeRosterPlayer, type HomeTeamSlots } from "@/lib/platform/homeRoster";
import { countdownParts, countdownTarget, momNotes, nextRoundReminder, pickLine } from "@/lib/platform/momNotifications";
import { shownUsername } from "@/lib/platform/playerUsername";
import { competitionRoundFormats, roundStatsOn, type HomeSlide, type TripHomeView } from "@/lib/platform/tripHome";
import type { MomentumEvent } from "@/lib/platform/tripPush";
import { Avatar } from "~/components/Avatar.tsx";
import { InviteFriends } from "~/components/InviteFriendsSheet.tsx";
import { shareUrl } from "~/lib/api.ts";
import { shareLink, SHARE_ICON } from "~/lib/shareLink.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import type { InviteLinkState } from "~/lib/tripPage.ts";
import { resolveGolfFormat } from "@/lib/platform/formats";
import { rankLeaderboard } from "@/lib/platform/golfLeaderboardOrder";
import { parLabel } from "@/lib/platform/golfTab";
import { matchScoring, normalizeCompetitor, type GolfMatchPreview } from "@/lib/platform/golfTripPreviewFixture";
import { competitionMatchOffset } from "@/lib/platform/competitionMatchNumber";
import { mineTap, myGlow, type MySnapshot } from "@/lib/platform/mySnapshot";
import { roundTeamNames } from "@/lib/platform/matchTeamNames";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { TripHomeDrafts } from "./TripHomeDrafts.tsx";
import { BalataLiveViewer } from "./BalataLiveViewer.tsx";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { TripGolfBox } from "./TripGolfBox.tsx";
import { TripFollowersSheet } from "./TripFollowersSheet.tsx";
import { useTripFollowers } from "~/lib/useTripFollowers.ts";
import { followCountLabel } from "@/lib/platform/liveFollows";
import { MatchSheet } from "./TripGolf.tsx";
import { TripMyPerformance } from "./TripMyPerformance.tsx";
import { TripPlayerCard } from "./TripPlayerCard.tsx";
import type { TripStatsView } from "./TripStats.tsx";
import { TeamEditSheet, type TeamEdit } from "./TeamEditSheet.tsx";
import { TeamGrip, type DropTeam } from "./TeamDrag.tsx";
import { FadeLine, GoldBox } from "./GoldBox.tsx";
import { teamsAreSaved } from "@/lib/platform/teamsSaved";
import { teamPaint, type TeamPaint } from "./teamPaint.ts";
import { ChampionBox } from "./TripChampionBox.tsx";
import { arrivalView } from "~/lib/tripArrival.ts";
import { localDate } from "@/lib/platform/liveRoundDay";

/**
 * Trip Home (project_specs.md Golf Trips part 2c), drawn from the shared lib/platform/tripHome.ts view: the maroon head
 * (Your trip to … + dates, the Big Board), Balata Live, Players / Teams with the invite link, Competition.
 */
export function TripHome({ view, invite, setup, basis, playerStats = false, tripStats, onOpenItinerary, onOpenFlights, onSettings, onMatchSettings, onRoom, onOpenLive, startRound = null, startRoundReady = false, onStartRound, scoringRound = null, onOpenScoring, onCompetitionLayout, profileIdOf, roleActionsFor, onPlace, onEditTeam, onLockTeams, suspended = null, liveSettings = null }: {
  view: TripHomeView;
  /** Press-and-hold → Assign / Remove Captain, Co-captain, Co-Organizer (organizer + captains only; lib/useTripRoleMenu.ts). */
  roleActionsFor?: (name: string) => HoldAction[];
  /** Organizer: drag a player to a team, or off their team (null). True when it saved. */ onPlace?: (name: string, team: DropTeam) => Promise<boolean>;
  /** Organizer: lock / unlock the teams. True when it saved. */ onLockTeams?: (lock: boolean) => Promise<boolean>;
  /** Organizer: a team's name and color. True when it saved. */ onEditTeam?: (team: 0 | 1, edit: TeamEdit) => Promise<boolean>;
  /** A trip member's account id by name (press-and-hold → Message). */ profileIdOf?: (name: string) => string | null;
  /** The trip's Player Stats setting: the player card shows their trip and game numbers when it's on. */
  playerStats?: boolean;
  /** The trip's stats (blank until rounds are submitted), for the player card. */ tripStats?: TripStatsView;
  /** The trip's saved settings: its team colors light the leading team's corner on the Big Board. */
  setup?: Record<string, unknown>; /** The trip's schedule basis (with `setup`): My Performance's team format line. */ basis?: SetupBasis; invite: { state: InviteLinkState; fresh: () => Promise<{ url: string } | null>; tripId: string | null };
  onOpenItinerary: () => void; onOpenFlights: () => void; onSettings: () => void; onMatchSettings?: () => void; onRoom: (which: "draft" | "selection" | "mock", roundKey?: string) => void;
  /** Balata Live → View: the trip's live board in the app (the Golf tab), not the website. */
  onOpenLive: () => void; onCompetitionLayout?: (y: number) => void;
  /** My Day taps (owner 2026-12-14): straight to Start round / my live scoring, each only for the round it is for (else the Golf tab / my card). */
  startRound?: number | null; startRoundReady?: boolean; onStartRound?: () => void; scoringRound?: number | null; onOpenScoring?: () => void;
  /** Round Moments Step 5a: "Rain delay" etc. while play is suspended (golf box note line). */ suspended?: string | null;
  /** The organizer's Live Round settings gear, in the golf box (null for everyone else). */ liveSettings?: React.ReactNode;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [picked, setPicked] = useState<string | null>(null);
  const [grouping, setGrouping] = useState(false);
  // My Day (owner 2026-12-14): every tap goes straight to what it shows. A match opens its slide-up (the Golf tab's, reused).
  // The golf box's match (owner 2026-12-16) or My Day's: which round and which of its matches is open.
  const [matchOpen, setMatchOpen] = useState<{ round: number; matchIndex: number } | null>(null);
  const mine = view.mine;
  const openMine = () => {
    if (!mine) return;
    const tap = mineTap(mine, { startRound: onStartRound ? startRound : null, scoringRound: onOpenScoring ? scoringRound : null });
    if (tap === "match") setMatchOpen({ round: mine.round, matchIndex: mine.matchIndex ?? 0 });
    else if (tap === "start") onStartRound?.();
    else if (tap === "scoring") onOpenScoring?.();
    else if (tap === "golf") onOpenLive();
    else if (view.viewerName) setPicked(view.viewerName);
  };
  // The Balata Live row opens the trip's live page inside the app (owner 2026-12-22); no live link = the Golf tab as before.
  const [liveOpen, setLiveOpen] = useState(false);
  // Organizer tools fold once Round 1 has started (owner 2026-12-22): a live or finished round, any score in, or a
  // round date already gone by. Before that nothing changes.
  const today = localDate(new Date());
  const roundOneStarted = view.roundLive || view.golf.phase !== "before" || view.mom.afterRound > 0
    || view.match.leaderboard.some((row) => row.holes.some((strokes) => strokes !== null))
    || view.rounds.some((round) => !!round.date && round.date < today) || !!view.drafts?.match?.rounds.some((round) => round.played);
  // The lead haptic (Impeccable critique F20): only when the golf box's match leader turns to my side, not on first open.
  const golfMatch = view.golf.sections.find((section) => section.kind === "match");
  const iLead = golfMatch?.kind === "match" && !!golfMatch.view.leader && !!view.viewerName && golfMatch.view[golfMatch.view.leader].names.includes(view.viewerName);
  const ledBefore = useRef(iLead);
  useEffect(() => {
    if (iLead && !ledBefore.current) tapLead();
    ledBefore.current = iLead;
  }, [iLead]);
  const openPairing = matchOpen ? view.match.matches.filter((p) => (p.round ?? view.match.round) === matchOpen.round)[matchOpen.matchIndex] : undefined;
  // Press and hold a player (spec "Golf Trip Home, Apple look", Phase 3): Apple's menu.
  const playerActions = (player: HomeRosterPlayer): HoldAction[] => {
    const id = profileIdOf?.(player.name) ?? null;
    const me = player.name === view.viewerName;
    return [
      { label: "View trip card", icon: "person.text.rectangle", onPress: () => setPicked(player.name) },
      ...(player.username ? [{ label: "View profile", icon: "person.crop.circle" as const, onPress: () => router.push({ pathname: "/profile/[username]", params: { username: player.username! } }) }] : []),
      ...(id && !me ? [{ label: "Message", icon: "message" as const, onPress: () => router.push({ pathname: "/messages/[id]", params: { id } }) }] : []),
      ...(roleActionsFor?.(player.name) ?? []),
    ];
  };
  // After the last round (owner 2026-12-22, Impeccable critique F1): the golf box shows the champions and the final score
  // with "See results" (the Golf tab), instead of "No rounds scheduled yet".
  const finished = useMemo(() => {
    const a = arrivalView(view, localDate(new Date()));
    return a.phase === "after" && view.golf.state === "none" && a.champion ? a : null;
  }, [view]);
  return (
    <PlayerMenu.Provider value={playerActions}>
    <View>
      {/* "Your trip to …" + dates moved into the trip name's drop-down in the bar (owner 2026-12-13). */}
      <View style={styles.headSpace} />
      <BigBoard beforeLive={/* My Performance (owner 2026-12-14 from the Golf tab; 2026-12-16 above Balata Live). */
        <TripMyPerformance match={view.match} schedule={view.draft} structure={view.structure} viewerName={view.viewerName} setup={setup} basis={basis} tripStats={tripStats} showStats={playerStats} />}
        golf={finished ? <View style={{ gap: 10 }}><ChampionBox champion={finished.champion!} teams={finished.teams} />
          <Button label="See results" variant="glass" onPress={onOpenLive} /></View>
          : <View style={{ gap: 10 }}><TripGolfBox box={view.golf} paint={teamPaint(setup)} startRound={startRound} startReady={startRoundReady} onStartRound={onStartRound}
        scoringRound={scoringRound} onOpenScoring={onOpenScoring} onOpenMatch={(round, matchIndex) => setMatchOpen({ round, matchIndex })} suspended={suspended} gear={liveSettings} /></View>} score={null} mine={mine} onOpenMine={openMine} highlights={view.highlights} mom={view.mom} slides={view.slides} paint={teamPaint(setup)} startRound={startRoundReady ? startRound : null} onStartRound={onStartRound}
        onOpen={(slide) => slide.opens === "flights" ? onOpenFlights() : onOpenItinerary()} live={{ path: view.livePath, tripName: view.tripName, onView: view.livePath ? () => setLiveOpen(true) : onOpenLive, tripId: invite.tripId }} />
      {liveOpen && view.livePath && <BalataLiveViewer livePath={view.livePath} onClose={() => setLiveOpen(false)} />}
      {view.drafts && <TripHomeDrafts drafts={view.drafts} hasTeams={!!view.roster.teams} isOrganizer={view.runsTrip} onSettings={onSettings} onMatchSettings={onMatchSettings} onRoom={onRoom}
        onGroup={invite.tripId ? () => setGrouping(true) : undefined} />}
      {grouping && invite.tripId && view.drafts?.match && <MatchGroupsSheet tripId={invite.tripId} onClose={() => setGrouping(false)}
        rounds={view.drafts.match.rounds.map((r) => ({ key: r.key, number: r.number, course: r.course, date: r.date, box: r.box, locked: !!(r.played || r.locked || r.live), format: r.format }))} />}
      <Roster players={view.roster.players} teams={view.roster.slots} unassigned={view.roster.unassigned} allotted={view.roster.allotted} onPick={setPicked} onPlace={view.runsTrip && view.roster.slots?.length === 2 ? onPlace : undefined} onEditTeam={view.runsTrip && view.roster.slots?.length === 2 ? onEditTeam : undefined} paint={teamPaint(setup)}
        onLock={view.runsTrip && view.roster.slots?.length === 2 && (!setup?.teamSelection || setup.teamSelection === "Manual") ? onLockTeams : undefined} locked={teamsAreSaved(setup)}
        fold={view.runsTrip && roundOneStarted}
        invite={!view.roster.showInvite ? null : invite.state.status === "hidden" ? (invite.tripId ? <InviteFriends kind="trip" id={invite.tripId} /> : null)
          : <InviteBox state={invite.state} fresh={invite.fresh} tripName={view.tripName} tripId={invite.tripId} />} />
      {picked && <HomePlayerCard key={picked} match={view.match} name={picked} showStats={playerStats} tripStats={tripStats} onClose={() => setPicked(null)} />}
      {matchOpen && openPairing && <MatchSheet match={view.match} pairing={openPairing} number={competitionMatchOffset(view.match, matchOpen.round) + matchOpen.matchIndex + 1}
        net={matchScoring(view.match) === "Net"} teamNames={roundTeamNames(view.match, matchOpen.round)} paint={teamPaint(setup)} predictOn={view.predict.on} showStats={playerStats && roundStatsOn(setup, matchOpen.round)}
        roundStarted={view.golf.round === matchOpen.round ? view.golf.phase !== "before" : mine?.round === matchOpen.round ? mine.phase !== "before" : true} course={view.draft[`round${matchOpen.round}Course`] || view.match.course || null}
        format={(setup && basis ? competitionRoundFormats(setup, basis).get(matchOpen.round) : null) || view.draft[`round${matchOpen.round}Format`] || view.match.format || null} onClose={() => setMatchOpen(null)} />}
    </View>
    </PlayerMenu.Provider>
  );
}

/** Press-and-hold menu items for a roster row (none outside Trip Home). */
const PlayerMenu = createContext<(player: HomeRosterPlayer) => HoldAction[]>(() => []);

// ——— Apple touches (spec "Golf Trip Home, Apple look", Phase 1) ———

/** A light tap (Big Board swipes). */
const tapLight = () => { Haptics.selectionAsync().catch(() => {}); };
/** A stronger tap when a team takes the lead. Exported so the Trip simulator can play it. */
export const tapLead = () => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); };

// ——— Big Board ———

const BOARD_TOP = 92;

/**
 * The Big Board, "Hero + glass strip" (owner 2026-12-13: too many boxes): no box. The score (or Momentum / the Mom
 * section) sits straight on the page, the leading team's color a soft glow behind it. Under it one slim Liquid Glass strip:
 * the upcoming plans one at a time on the left (swipe; tap opens it), no header line (owner 2026-12-13: the icon says what
 * it is). Under the dots, Balata Live. Both are our gold-line box like Match Selection (owner 2026-12-16), not glass.
 */
export function BigBoard({ golf, beforeLive, score, mine = null, onOpenMine, strokes = null, highlights, mom, slides, paint, onOpen, live = null, startRound = null, onStartRound }: {
  /** The golf box (owner 2026-12-16): when given, it takes the hero's place (Trip Home); the rest below stays. */ golf?: React.ReactNode;
  /** Drawn between the plans and Balata Live, full width (owner 2026-12-16: My Performance above Balata Live). */ beforeLive?: React.ReactNode;
  /** "My Day" (owner 2026-12-14): what I am doing today. Drawn in the hero's place; tapping it goes straight to it. */ mine?: MySnapshot | null; onOpenMine?: () => void;
  /** Team wins by strokes (owner 2026-12-10): team totals to par instead of points. */ strokes?: TeamStrokesShown | null;
  score: BigBoardScore | null; highlights: MomentumEvent[]; mom: TripHomeView["mom"]; slides: HomeSlide[]; onOpen: (slide: HomeSlide) => void;
  /** Team colors: the leading team's side of the hero glows in its color (like Team standings on the Golf tab). */
  paint?: [TeamPaint, TeamPaint];
  /** Balata Live on the strip's right end (was its own box under the board). */
  live?: { path: string | null; tripName: string; onView: () => void; /** Its followers (owner 2026-12-16). */ tripId?: string | null } | null;
  startRound?: number | null; onStartRound?: () => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const { width } = useWindowDimensions();
  // One plan's width: the strip's plan area (measured; a first guess until then).
  const [pageWidth, setPageWidth] = useState(width - gutter * 2);
  const track = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const listKey = slides.map((s) => s.key).join("|");
  const [shown, setShown] = useState({ listKey, index: 0 });
  const index = shown.listKey === listKey ? Math.min(shown.index, slides.length - 1) : 0;
  // A new list of plans starts back at the first one.
  useEffect(() => { track.current?.scrollTo({ x: 0, animated: false }); }, [listKey]);
  const goTo = (target: number) => {
    const next = Math.max(0, Math.min(slides.length - 1, target));
    track.current?.scrollTo({ x: next * pageWidth, animated: true });
    if (next !== index) tapLight();
    setShown({ listKey, index: next });
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / pageWidth);
    if (next !== index) tapLight();
    setShown({ listKey, index: next });
  };
  // A stronger tap when a team takes the lead while you're watching (not when the page first opens). With the golf box
  // (Trip Home) the page plays it instead, only when the match leader turns to the viewer's side (F20).
  const glow = mine ? myGlow(mine, paint) : boardGlow(score, paint, strokes);
  const leader = glow?.corner ?? null;
  const lastLeader = useRef(leader);
  useEffect(() => {
    if (!golf && leader && lastLeader.current !== leader) tapLead();
    lastLeader.current = leader;
  }, [leader]);
  const [note, setNote] = useState("");
  const liveUrl = live?.path ? shareUrl(live.path) : null;
  const share = async () => {
    if (!liveUrl || !live) return;
    if (!await shareLink({ url: liveUrl, text: `Follow ${live.tripName} on Balata Live` })) setNote("Couldn't share the Balata Live link. Try again.");
  };
  return (
    // With the golf box (owner 2026-12-16): the same 12 under the tab line as the Golf tab's Board / Predict selector (headSpace 12, no extra).
    <View style={[styles.boardWrap, !!golf && { marginTop: 0 }]} accessibilityLabel="Big Board">
      {golf ? <View style={styles.golfSpot}>{golf}</View> : <View style={[styles.hero, startRound != null && { height: 154 }]}>
        {glow && <HeroGlow color={glow.color} side={glow.corner} />}
        {startRound != null ? <MomSection {...mom} startRound={startRound} onStartRound={onStartRound} /> : mine ? <MyDay mine={mine} highlights={highlights} onPress={onOpenMine} /> : score ? <ScoreTop score={score} strokes={strokes} highlights={highlights} /> : highlights.length ? <Highlights events={highlights} /> : <MomSection {...mom} />}
      </View>}
      {/* Our box, like Match Selection (owner 2026-12-16): the lifted maroon box with the thin gold line, not Liquid Glass. */}
      <GoldBox style={styles.strip}>
        <View style={{ flex: 1 }} onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width); if (w && w !== pageWidth) setPageWidth(w); }}>
          <ScrollView ref={track} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={onScroll} accessibilityLabel="Upcoming">
            {slides.map((slide, position) => (
              <Pressable key={slide.key} style={({ pressed }) => [styles.stripSlide, { width: pageWidth }, pressed && { opacity: 0.7 }]} accessibilityRole="button" accessibilityLabel={slide.ariaLabel}
                accessibilityElementsHidden={position !== index} onPress={() => onOpen(slide)}>
                <SymbolView name={slideIcon(slide)} size={17} tintColor={slide.live ? colors.tripLive : colors.tripGold} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.stripTitle} numberOfLines={1}>{slide.title}</Text>
                  {/* When and the detail side by side, no "·" between them (owner rule 2026-12-16). */}
                  <View style={styles.slideLine}><Text style={styles.slideDetail} numberOfLines={1}>{slide.when}</Text>{!!slide.detail && <Text style={[styles.slideDetail, { flexShrink: 1 }]} numberOfLines={1}>{slide.detail}</Text>}</View>
                </View>
                <SymbolView name="chevron.right" size={13} weight="semibold" tintColor={colors.tripLabel} />
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </GoldBox>
      {/* One dot per plan (the current one long and gold); the row keeps its height even with one plan. */}
      {/* Each dot is a 44pt-tall tap (Impeccable critique F10); the mark stays 6pt. */}
      <View style={styles.dots} accessibilityRole="tablist">
        {slides.map((slide, position) => (
          <Pressable key={slide.key} accessibilityRole="tab" accessibilityState={{ selected: position === index }} accessibilityLabel={`Plan ${position + 1}: ${slide.title}`}
            hitSlop={{ left: 4, right: 4 }} onPress={() => goTo(position)} style={styles.dotTap}>
            <View style={[styles.dot, position === index && slides.length > 1 && styles.dotOn]} />
          </Pressable>
        ))}
      </View>
      {/* Balata Live under the plans (owner 2026-12-13), one box (owner 2026-12-16; our gold-line box, not glass): Balata Live on top (tap opens it; the
          arrow top right shares the link), a line, then the live preview fading through the leaderboards underneath. */}
      {beforeLive ? <View style={{ marginHorizontal: -gutter }}>{beforeLive}</View> : null}
      {live && <GoldBox style={styles.liveBox}>
        <View style={styles.liveHeader}>
        <Pressable accessibilityRole="button" accessibilityLabel="Open Balata Live" onPress={live.onView} style={({ pressed }) => [styles.stripSlide, { flex: 1, minHeight: 56 }, pressed && { opacity: 0.7 }]}>
          <SymbolView name="dot.radiowaves.left.and.right" size={17} tintColor={colors.tripLive} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.stripTitle} numberOfLines={1}>Balata Live</Text>
            <Text style={styles.slideDetail} numberOfLines={1}>Watch the live board</Text>
          </View>
        </Pressable>
        {live.tripId ? <LiveFollowers tripId={live.tripId} /> : null}
        <View style={styles.stripSplit} />
        {/* Labelled by what it shares (Impeccable critique F6): the follow link, not the trip invite. */}
        <Pressable accessibilityRole="button" accessibilityLabel="Share live link" disabled={!liveUrl} onPress={() => void share()} hitSlop={6}
          style={({ pressed }) => [styles.liveShare, !liveUrl && { opacity: 0.4 }, pressed && { opacity: 0.7 }]}>
          <SymbolView name="dot.radiowaves.left.and.right" size={18} tintColor={colors.tripGold} />
        </Pressable>
        </View>
      </GoldBox>}
      {!!note && <Text style={styles.srNote} accessibilityLiveRegion="polite">{note}</Text>}
    </View>
  );
}

const STRIP_RADIUS = 18;

/**
 * Balata Live followers on the row's right, left of the line and Share (owner 2026-12-16): up to 3 overlapping faces of
 * followers with an account and the count of every follow. Nothing while loading, with none, or before it's switched on.
 * Tap = the followers list.
 */
function LiveFollowers({ tripId }: { tripId: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const followers = useTripFollowers(tripId);
  const [open, setOpen] = useState(false);
  if (!followers || followers === "off" || !followers.count) return null;
  const label = followCountLabel(followers.count);
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={`${followers.count} following on Balata Live`} accessibilityHint="Shows who" hitSlop={4}
      onPress={() => setOpen(true)} style={({ pressed }) => [styles.followers, pressed && { opacity: 0.7 }]}>
      {followers.people.length > 0 && <View style={styles.faces}>
        {followers.people.map((p, i) => <View key={p.profileId} style={[styles.face, i > 0 && { marginLeft: -8 }]}><Avatar name={p.name} photoUrl={p.photoUrl} size={24} /></View>)}
      </View>}
      <Text style={styles.followCount}>{label}</Text>
    </Pressable>
    {open && <TripFollowersSheet tripId={tripId} onClose={() => setOpen(false)} />}
  </>;
}
/** The leading team's color as a soft glow behind its side of the hero (no box, no outline). */
function HeroGlow({ color, side }: { color: string; side: "left" | "right" }) {
  return <Svg pointerEvents="none" style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none">
    <Defs><RadialGradient id="heroGlow" cx={side === "left" ? "22%" : "78%"} cy="45%" rx="45%" ry="70%">
      <Stop offset="0" stopColor={color} stopOpacity={0.32} /><Stop offset="1" stopColor={color} stopOpacity={0} />
    </RadialGradient></Defs>
    <Rect x="0" y="0" width="100" height="100" fill="url(#heroGlow)" />
  </Svg>;
}

/** The leading team's corner glow, or none (no team score yet, or level). */
function boardGlow(score: BigBoardScore | null, paint?: [TeamPaint, TeamPaint], strokes?: TeamStrokesShown | null) {
  if (!paint || !score || score.kind === "individual") return null;
  if (strokes) {
    const [a, b] = strokes.total;
    if (a === null || b === null || a === b) return null;
    return a < b ? { color: paint[0].glow, corner: "left" as const } : { color: paint[1].glow, corner: "right" as const };
  }
  if (score.left.points === score.right.points) return null;
  return score.left.points > score.right.points ? { color: paint[0].glow, corner: "left" as const } : { color: paint[1].glow, corner: "right" as const };
}

/**
 * Home's top, "My Day" (owner 2026-12-14): my match (me · status · opponent) or my own round (name · score to par · thru),
 * the round and format above, the course under (or the newest highlight). One fixed height in every state.
 */
function MyDay({ mine, highlights, onPress }: { mine: MySnapshot; highlights: MomentumEvent[]; onPress?: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const highlight = useHighlight(highlights);
  const mainColor = mine.lead === "me" ? styles.myMainAhead : mine.lead === "them" ? styles.myMainBehind : null;
  const summary = mine.kind === "match"
    ? `My match, ${mine.label}: ${mine.me} against ${mine.them}. ${mine.main} ${mine.sub}`.trim()
    : `My round, ${mine.label}: ${mine.me}. ${mine.main} ${mine.sub}`.trim();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={summary} accessibilityHint="Opens it" onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.myDay, pressed && { opacity: 0.7 }]}>
      <Text style={styles.myLabel} numberOfLines={1}>{mine.label.toUpperCase()}</Text>
      <View style={styles.myRow}>
        <Text style={[styles.myName, styles.myNameMe]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{mine.me}</Text>
        <View style={styles.myCenter}>
          <Text style={[styles.myMain, mainColor]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{mine.main}</Text>
          <Text style={styles.mySub} numberOfLines={1}>{mine.sub || " "}</Text>
        </View>
        {mine.kind === "match" ? <Text style={[styles.myName, styles.myNameThem]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{mine.them}</Text> : <View style={{ flex: 1 }} />}
      </View>
      <Text style={styles.myFoot} numberOfLines={1}>{highlight ? <><Text style={styles.bold}>{highlight.title}</Text> {highlight.detail}</> : courseDisplayName(mine.course)}</Text>
    </Pressable>
  );
}

// Outline icons, like TestFlight (the live round keeps a filled flag).
const ICONS: Partial<Record<string, SFSymbol>> = { flights: "airplane", itinerary: "calendar", teeTime: "flag", flight: "airplane", dinner: "fork.knife",
  lodging: "bed.double", transportation: "car", ride: "car", activity: "star" };
const slideIcon = (slide: HomeSlide): SFSymbol => slide.live ? "flag.fill" : ICONS[slide.icon] ?? "calendar";

/** The newest highlights, one at a time (every 10 seconds). */
function useHighlight(events: MomentumEvent[]) {
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (events.length < 2) return;
    const timer = setInterval(() => setTurn((t) => t + 1), 10_000);
    return () => clearInterval(timer);
  }, [events.length]);
  const shown = events.slice(0, 5);
  return shown.length ? shown[turn % shown.length] : null;
}

function Highlights({ events }: { events: MomentumEvent[] }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const highlight = useHighlight(events);
  if (!highlight) return null;
  return <View style={styles.center} accessibilityLiveRegion="polite">
    <Text style={styles.momLine}><Text style={styles.bold}>{highlight.title}</Text> {highlight.detail}</Text>
  </View>;
}

/** Scores: team points with TO WIN between them, the leader, or (Team & Individual) both side by side. */
function ScoreTop({ score, strokes, highlights }: { score: BigBoardScore; strokes: TeamStrokesShown | null; highlights: MomentumEvent[] }) {
  // Strokes (owner 2026-12-10): each team's total to par, and the middle says how it's won instead of TO WIN.
  const pts = (side: 0 | 1, points: number) => strokes ? minusSign(toParLabel(strokes.total[side])) : halves(points);
  const how = strokes ? teamStrokesLabel(strokes) : null;
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const highlight = useHighlight(highlights);
  // "PROJECTED 12–10" while a match is live (points trips). The row is always there so the board never changes size.
  const projectedText = !strokes && score.kind !== "individual" && score.projected ? `${halves(score.projected[0])}–${halves(score.projected[1])}` : "";
  const projectedRow = score.kind === "individual" ? null : <View style={styles.projectedRow} accessibilityLabel={projectedText ? `Projected ${projectedText}` : undefined} accessibilityElementsHidden={!projectedText}>
    {!!projectedText && <><Text style={styles.projectedLabel}>PROJECTED </Text><Text style={styles.projectedValue}>{projectedText}</Text></>}
  </View>;
  const line = <Text style={styles.scoreLine} numberOfLines={2}>{highlight ? <><Text style={styles.bold}>{highlight.title}</Text> {highlight.detail}</> : score.line}</Text>;
  if (score.kind === "both") return (
    <View style={styles.split}>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={styles.splitRow}><Text style={styles.teamName} numberOfLines={1}>{score.left.name}</Text><Text style={styles.splitPoints}>{pts(0, score.left.points)}</Text></View>
        <View style={styles.splitRow}><Text style={styles.teamName} numberOfLines={1}>{score.right.name}</Text><Text style={styles.splitPoints}>{pts(1, score.right.points)}</Text></View>
        <Text style={styles.toWinSmall}>{how ?? `TO WIN ${halves(score.toWin)}`}</Text>
        {projectedRow}
        {line}
      </View>
      <View style={styles.splitLine} />
      <View style={{ flex: 1, gap: 3 }} accessibilityLabel="Top standings including you">
        {score.top.map((p) => <View key={p.name} style={styles.splitRow}>
          <Text style={styles.topPlace}>{p.position}</Text><Text style={[styles.topName]} numberOfLines={1}>{p.name}</Text><Text style={styles.topTotal}>{p.total}</Text>
        </View>)}
      </View>
    </View>
  );
  return (
    <View style={styles.center}>
      {score.kind === "team" ? (
        // Same spacing as the Golf tab's team standings: names level with the middle of TO WIN, points underneath.
        <View>
          <View style={styles.teams}>
            <Text style={[styles.teamName, styles.teamCell]} numberOfLines={1}>{score.left.name}</Text>
            <View style={styles.toWin}><Text style={styles.toWinLabel}>{how ?? "TO WIN"}</Text>{!how && <Text style={styles.toWinValue}>{halves(score.toWin)}</Text>}</View>
            <Text style={[styles.teamName, styles.teamCell]} numberOfLines={1}>{score.right.name}</Text>
          </View>
          <View style={styles.teams}>
            <Text style={[styles.points, styles.teamCell]}>{pts(0, score.left.points)}</Text>
            <View style={styles.toWin} />
            <Text style={[styles.points, styles.teamCell]}>{pts(1, score.right.points)}</Text>
          </View>
          {projectedRow}
        </View>
      ) : (
        <View style={styles.leader}>
          <Text style={styles.toWinLabel}>LEADER</Text>
          <Text style={styles.leaderName} numberOfLines={1}>{score.leader}</Text>
          <Text style={styles.points}>{score.total} <Text style={styles.thru}>{score.thru}</Text></Text>
        </View>
      )}
      {line}
    </View>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");
const localStamp = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

/** The Mom section: my live notes (rotating every 10 s), else a countdown to arrival, else the next-round reminder, else nothing. */
function MomSection({ travel, arrivalDay, plans, rounds, afterRound, startRound, onStartRound }: TripHomeView["mom"] & { startRound?: number | null; onStartRound?: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [now, setNow] = useState(() => localStamp(new Date()));
  useEffect(() => { const timer = setInterval(() => setNow(localStamp(new Date())), 1000); return () => clearInterval(timer); }, []);
  const notes = travel ? momNotes(travel, now.slice(0, 16)) : [];
  if (notes.length) {
    const turn = Math.floor(Date.parse(`${now}Z`) / 10_000);
    const note = notes[turn % notes.length];
    return <View style={[styles.momBox, styles.center]} accessibilityLiveRegion="polite">
      <Text style={styles.momLine}>{pickLine(note, turn)}</Text>
      {note.action && <Pressable accessibilityRole="link" onPress={() => { Linking.openURL(note.action!.url).catch(() => {}); }} style={styles.momAction}><Text style={styles.momActionText}>{note.action.label}</Text></Pressable>}
      {startRound != null && <StartRoundAction round={startRound} onPress={onStartRound} />}
    </View>;
  }
  const target = countdownTarget(arrivalDay, plans);
  const parts = target ? countdownParts(target, now) : null;
  if (!parts) {
    const myTeeTimes = travel ? travel.items.filter((item) => item.kind === "teeTime" && travel.participants.some((p) => p.itemId === item.id && p.memberId === travel.meId && p.status === "going")).map((item) => item.startsAt) : [];
    const reminder = nextRoundReminder(rounds, now.slice(0, 10), afterRound, myTeeTimes);
    if (!reminder && startRound == null) return null;
    return <View style={[styles.momBox, styles.center]}>{reminder ? <><Text style={styles.momLine}>{reminder.line}</Text>{!!reminder.sub && <Text style={styles.momSub}>{reminder.sub}</Text>}</> : <Text style={styles.momLine}>Round {startRound} is ready to start</Text>}{startRound != null && <StartRoundAction round={startRound} onPress={onStartRound} />}</View>;
  }
  const units = [["Days", parts.days], ["Hrs", parts.hours], ["Min", parts.minutes], ["Sec", parts.seconds]] as const;
  // Labels above four flip-clock tiles (cream numbers split across the middle), in the middle 70% of the board.
  return (
    <View style={styles.momBox}>
      <View style={styles.countdown} accessibilityRole="timer" accessibilityLabel={`${parts.days} days, ${parts.hours} hours, ${parts.minutes} minutes until the trip`}>
        {units.map(([label, value]) => <View key={label} style={styles.unit}>
          <Text style={styles.unitLabel}>{label}</Text>
          <View style={styles.tile}>
            <LinearGradient colors={[colors.tripTileTop, colors.tripTileMid, colors.tripTileLow, colors.tripTileMid]} locations={[0, 0.5, 0.5, 1]} style={StyleSheet.absoluteFill} />
            <Text style={styles.tileText}>{pad(value)}</Text>
            <View style={styles.tileSplit} />
          </View>
        </View>)}
      </View>
      {startRound != null && <StartRoundAction round={startRound} onPress={onStartRound} />}
    </View>
  );
}

function StartRoundAction({ round, onPress }: { round: number; onPress?: () => void }) {
  const styles = useTripColors() === defaultColors ? defaultStyles : modStyles;
  return <Pressable accessibilityRole="button" accessibilityLabel={`Start round ${round}`} onPress={onPress} style={({ pressed }) => [styles.momStart, pressed && { opacity: 0.78 }]}>
    <Text style={styles.momStartText}>Start Round</Text>
  </Pressable>;
}

// ——— Balata Live ———

export function LiveCard({ path, tripName, onView }: { path: string | null; tripName: string; onView: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [note, setNote] = useState("");
  const glass = useGlass();
  const url = path ? shareUrl(path) : null;
  const share = async () => {
    if (!url) return;
    if (!await shareLink({ url, text: `Follow ${tripName} on Balata Live` })) setNote("Couldn't share. Press and hold the link to copy it.");
  };
  return (
    <GoldBox style={styles.liveCard} accessibilityLabel="Balata Live invite">
      <View style={styles.liveTop}>
        <Text style={styles.liveTitle}>Balata Live</Text>
        {/* View stays in the app: the live leaderboard, matches and stats are the Golf tab. Share sends the web link for people without the app. */}
        <Pressable accessibilityRole="button" accessibilityLabel="View Balata Live" onPress={onView} hitSlop={6} style={({ pressed }) => [styles.livePill, glass && styles.glassClear, pressed && { opacity: 0.8 }]}>
          <GlassBacking radius={999} />
          <Text style={styles.liveView}>View</Text>
        </Pressable>
      </View>
      <Text style={styles.liveText}>Invite your peers to follow along.</Text>
      <View style={[styles.inviteRow, styles.inviteBox]}>
        <Text style={styles.inviteLink} numberOfLines={1} selectable>{path ?? "Balata Live link unavailable"}</Text>
        <CopyButton label="Share" icon={SHARE_ICON} accessibilityLabel="Share Balata Live link" disabled={!url} onPress={() => void share()} />
      </View>
      {!!note && <Text style={styles.srNote} accessibilityLiveRegion="polite">{note}</Text>}
    </GoldBox>
  );
}

function CopyButton({ label, icon, disabled, onPress, accessibilityLabel }: { label?: string; icon: SFSymbol; disabled?: boolean; onPress: () => void; accessibilityLabel?: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const glass = useGlass();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} disabled={disabled} onPress={onPress} hitSlop={4}
      style={({ pressed }) => [styles.copy, glass && styles.glassClear, !label && styles.copySquare, disabled && { opacity: 0.45 }, pressed && { opacity: 0.8 }]}>
      <GlassBacking radius={9} tone="light" tint="rgba(251,248,241,0.82)" />
      <SymbolView name={icon} size={15} tintColor={colors.page} />
      {label && <Text style={styles.copyText}>{label}</Text>}
    </Pressable>
  );
}

// ——— Players / Teams + invite link ———

function InviteHalf({ children }: { children: React.ReactNode }) { return <View style={{ flex: 1, flexDirection: "row" }}>{children}</View>; }

/** The trip link and, beside it, a search box that invites players in the app (owner 2026-12-20). */
function InviteBox({ state, fresh, tripName, tripId }: { tripId?: string | null; state: InviteLinkState; fresh: () => Promise<{ url: string } | null>; tripName: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [failed, setFailed] = useState(false);
  const text = state.status === "ok" ? state.link.url : state.status === "loading" ? "Getting your link…" : state.status === "off" ? "The trip link isn't switched on yet" : state.status === "error" ? state.message : "";
  const share = async () => {
    const link = await fresh();
    if (!link) return;
    setFailed(!await shareLink({ url: link.url, text: `Join ${tripName} on Balata` }));
  };
  return (
    <View style={styles.inviteRow}>
    <View style={[styles.inviteBox, styles.inviteHalf]} accessibilityLabel="Invite players">
      <Text style={styles.inviteLink} numberOfLines={1} selectable>{text}</Text>
      <CopyButton label={failed ? "Hold link to copy" : "Invite to trip"} icon="person.badge.plus" accessibilityLabel="Invite to trip"
        disabled={state.status !== "ok"} onPress={() => void share()} />
    </View>
    {tripId && <InviteFriends kind="trip" id={tripId} Box={InviteHalf} trigger={(open) => <Pressable accessibilityRole="search" accessibilityLabel="Search players to invite" onPress={open} style={({ pressed }) => [styles.inviteBox, styles.inviteHalf, pressed && { opacity: 0.7 }]}>
      <SymbolView name="magnifyingglass" size={15} tintColor={colors.avatarGold} />
      <Text style={styles.inviteLink} numberOfLines={1}>Search players</Text>
    </Pressable>} />}
    </View>
  );
}

/** `half` = in a team's column: no number, and the role takes the second line. `gripped` leaves room for the drag handle. */
function PlayerRow({ player, index, onPick, half = false, gripped = false }: { player: HomeRosterPlayer; index: number; onPick: (name: string) => void; half?: boolean; gripped?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const actionsFor = useContext(PlayerMenu);
  const roles = homeRosterRoles(player), username = shownUsername(player.name, player.username);
  return (
    <HoldMenu actions={actionsFor(player)}>
    <Pressable style={({ pressed }) => [styles.player, half && styles.playerHalf, gripped && { paddingRight: half ? 24 : 40 }, pressed && { opacity: 0.7 }]} accessibilityRole="button" accessibilityLabel={[player.name, roles, username, "trip profile"].filter(Boolean).join(", ")} accessibilityHint="Press and hold for more" onPress={() => onPick(player.name)}>
      {!half && <Text style={styles.playerNumber}>{index + 1}</Text>}
      <Avatar name={player.name} photoUrl={player.avatarUrl} size={26} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.playerName} numberOfLines={1}>{player.name}{!half && roles ? <Text style={styles.captainMark}>  {roles}</Text> : null}</Text>
        {half ? <Text style={roles ? styles.captainMark : styles.playerUsername} numberOfLines={1}>{roles || username || " "}</Text>
          : username ? <Text style={styles.playerUsername} numberOfLines={1}>{username}</Text> : null}
      </View>
    </Pressable>
    </HoldMenu>
  );
}

/** The same trip profile card the Golf tab's leaderboard opens, with this round's numbers when they have any. */
function HomePlayerCard({ match, name, showStats, tripStats, onClose }: { match: GolfMatchPreview; name: string; showStats: boolean; tripStats?: TripStatsView; onClose: () => void }) {
  const stableford = resolveGolfFormat(match.formatDef?.key ?? match.format).scoringMethod === "stableford";
  const net = matchScoring(match) === "Net";
  const row = rankLeaderboard(match.leaderboard, { net, stableford }).find((r) => r.golfer.name === name);
  const golfer = row?.golfer ?? match.leaderboard.find((r) => r.golfer.name === name)?.golfer;
  return <TripPlayerCard match={match} name={name} avatarUrl={golfer?.avatarUrl} username={golfer?.username} net={net} stableford={stableford}
    holes={row?.holes ?? Array<null>(18).fill(null)} tripStats={tripStats} showStats={showStats} sample={false} onClose={onClose}
    snapshot={row ? { position: row.position, total: stableford && row.pointsTotal !== undefined ? `${row.pointsTotal} PTS` : parLabel(net ? row.netTotal : row.total),
      roundScore: parLabel(net ? row.netToday : row.today), thru: row.thru } : { position: "", total: "", roundScore: "", thru: "" }} />;
}

/** An empty team slot (owner 2026-12-01): the same height as a player row so the list never jumps when someone fills it. */
function OpenRow({ index, half = false }: { index: number; half?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return (
    <View style={[styles.player, half && styles.playerHalf]} accessibilityLabel={`Slot ${index + 1}, open`}>
      {!half && <Text style={styles.playerNumber}>{index + 1}</Text>}
      <View style={styles.openAvatar} />
      <View style={{ flex: 1, minWidth: 0 }}><Text style={styles.openName}>Open</Text><Text style={styles.playerUsername}> </Text></View>
    </View>
  );
}

function Roster({ players, teams: savedTeams, unassigned: savedUnassigned, allotted, invite: givenInvite, onPick, onPlace: givenPlace, onEditTeam: givenEditTeam, onLock: givenLock, locked, paint, fold = false }: {
  /** Organizer, once Round 1 has started (owner 2026-12-22): the team tools wait behind one "Edit teams" button. */ fold?: boolean; onLock?: (lock: boolean) => Promise<boolean>; locked: boolean; onPlace?: (name: string, team: DropTeam) => Promise<boolean>; onEditTeam?: (team: 0 | 1, edit: TeamEdit) => Promise<boolean>; paint: [TeamPaint, TeamPaint]; players: HomeRosterPlayer[]; teams: HomeTeamSlots[] | null; unassigned: HomeRosterPlayer[]; allotted: number | null; invite: React.ReactNode; onPick: (name: string) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  // Folded: pencils, drag grips, Lock Teams and the invite row hide until "Edit teams" is tapped (for this visit).
  const [unfolded, setUnfolded] = useState(false);
  const folded = fold && !unfolded && !!savedTeams;
  const onPlace = folded ? undefined : givenPlace, onEditTeam = folded ? undefined : givenEditTeam, onLock = folded ? undefined : givenLock;
  const invite = folded ? null : givenInvite;
  // Just dragged: shown in the new place straight away, until the saved trip says the same (or the save fails).
  const [moved, setMoved] = useState<Record<string, DropTeam>>({});
  const savedSpots = JSON.stringify(Object.fromEntries([...savedUnassigned.map((p) => [p.name, null]), ...(savedTeams ?? []).flatMap((team, t) => team.players.map((p) => [p.name, t]))]));
  useEffect(() => {
    const spots = JSON.parse(savedSpots) as Record<string, DropTeam>;
    setMoved((m) => Object.fromEntries(Object.entries(m).filter(([name, team]) => name in spots && spots[name] !== team)));
  }, [savedSpots]);
  const [locking, setLocking] = useState(false);
  const movers = [...savedUnassigned, ...(savedTeams ?? []).flatMap((team) => team.players)].filter((p) => moved[p.name] !== undefined).map((p) => ({ ...p, captain: false, coCaptain: false }));
  const unassigned = [...savedUnassigned.filter((p) => moved[p.name] === undefined), ...movers.filter((p) => moved[p.name] === null)];
  const teams = savedTeams?.map((team, t) => {
    const on = [...team.players.filter((p) => moved[p.name] === undefined), ...movers.filter((p) => moved[p.name] === t)];
    return { ...team, players: on, open: Math.max(0, team.open + team.players.length - on.length) };
  }) ?? null;
  const place = async (name: string, team: DropTeam) => {
    setMoved((m) => ({ ...m, [name]: team }));
    if (!(await onPlace!(name, team))) setMoved(({ [name]: _, ...rest }) => rest);
  };
  if (teams) {
    const drops = teams.slice(0, 2).map((team, t) => ({ name: team.name, color: paint[t].base, text: paint[t].text }));
    const row = (player: HomeRosterPlayer, index: number, from: DropTeam) => <View key={`${player.name}:${index}`}>
      <PlayerRow player={player} index={index} onPick={onPick} half={from !== null} gripped={!!onPlace} />
      {onPlace && <TeamGrip player={player} from={from} teams={drops} onPlace={(team) => void place(player.name, team)} />}
    </View>;
    return (
      <Section title="Teams" right={folded ? <Pressable accessibilityRole="button" accessibilityLabel="Edit teams" onPress={() => setUnfolded(true)}
          style={({ pressed }) => [styles.editTeams, pressed && { opacity: 0.7 }]}>
          <SymbolView name="pencil" size={13} tintColor={colors.goldBright} /><Text style={styles.editTeamsText}>Edit teams</Text>
        </Pressable> : undefined}>
        {invite}
        {/* The rows sit in one lifted box (Impeccable critique F19). */}
        <LiftedBox style={styles.rosterBox} contentStyle={styles.rosterInside}>
        {unassigned.length > 0 && <View style={{ marginBottom: 12 }}><Text style={styles.teamLabel}>Not yet on a team</Text>
          {sortHomeRoster(unassigned).map((player, index) => row(player, index, null))}
        </View>}
        <View style={styles.teamColumns}>
        {teams.map((team, i) => <View key={i} style={styles.teamColumn} accessibilityLabel={team.name}>
          {onEditTeam ? <TeamHeading name={team.name} color={paint[i].base} onSave={(edit) => onEditTeam(i as 0 | 1, edit)} /> : <Text style={styles.teamLabel}>{team.name}</Text>}
          {team.players.map((p, n) => row(p, n, i as 0 | 1))}
          {Array.from({ length: team.open }, (_, n) => <OpenRow key={`open-${n}`} index={team.players.length + n} half />)}
        </View>)}
        </View>
        </LiftedBox>
        {/* Organizer / co-organizers, once everyone is on a team (owner 2026-12-20). Locked: nobody can be dragged until Unlock. */}
        {onLock && (locked || (!unassigned.length && teams.every((team) => team.players.length > 0))) && <Pressable accessibilityRole="button" disabled={locking || Object.keys(moved).length > 0}
          onPress={() => { setLocking(true); void onLock(!locked).finally(() => setLocking(false)); }} style={({ pressed }) => [styles.lockTeams, (pressed || locking) && { opacity: 0.6 }]}>
          <SymbolView name={locked ? "lock.open" : "lock"} size={15} tintColor={colors.goldBright} />
          <Text style={styles.lockTeamsText}>{locked ? "Unlock Teams" : "Lock Teams"}</Text>
        </Pressable>}
      </Section>
    );
  }
  const sorted = sortHomeRoster(players);
  return (
    <Section title="Players" right={<Text style={styles.count} accessibilityLabel={allotted ? `${players.length} of ${allotted} players joined` : `${players.length} players joined`}>
      {allotted ? `${players.length}/${allotted}` : players.length}</Text>}>
      {invite}
      {sorted.length ? <LiftedBox style={styles.rosterBox} contentStyle={styles.rosterInside}>{sorted.map((p, n) => <PlayerRow key={p.name} player={p} index={n} onPick={onPick} />)}</LiftedBox>
        : <Text style={styles.muted}>Players show up here as they join the trip.</Text>}
    </Section>
  );
}

/** Organizer: the pencil by a team's name opens its name and color (owner 2026-12-20). */
function TeamHeading({ name, color, onSave }: { name: string; color: string; onSave: (edit: TeamEdit) => Promise<boolean> }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [open, setOpen] = useState(false);
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${name}`} hitSlop={10} onPress={() => setOpen(true)} style={styles.teamNameRow}>
      <Text style={[styles.teamLabel, { flexShrink: 1 }]} numberOfLines={1}>{name}</Text>
      <SymbolView name="pencil" size={13} tintColor={colors.avatarGold} />
    </Pressable>
    {open && <TeamEditSheet name={name} color={color} onSave={onSave} onClose={() => setOpen(false)} />}
  </>;
}

// ——— Competition ———

export function CompetitionCard({ summary }: { summary: HomeCompetitionSummary }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const facts: [string, string][] = [
    ["Type", summary.type],
    ...(summary.teamFormat ? [["Team format", summary.teamFormat], [summary.teamFormat === "2 Teams" ? "Your team" : "Teammates", summary.yourTeam || "Not on a team yet"]] as [string, string][] : []),
    ...(summary.individualFormat ? [["Individual", summary.individualFormat]] as [string, string][] : []),
    ["Days", String(summary.days)],
    ["Rounds", String(summary.rounds.length)],
  ];
  // TestFlight look: no box; small letter-spaced caps labels, values on the right, fading lines, two points tiles.
  const [italicReady] = useFonts({ Spectral_500Medium_Italic });
  const italic = italicReady ? { fontFamily: fonts.italic } : null;
  return (
    <View style={styles.compCard} accessibilityLabel="Competition details">
      {facts.map(([label, value]) => <View key={label} style={styles.fact}><Text style={styles.factLabel}>{label}</Text><Text style={styles.factValue} numberOfLines={1}>{value}</Text></View>)}
      {summary.rounds.length > 0 && <>
        <FadeLine style={styles.compDivider} />
        <Text style={styles.subhead}>Formats</Text>
        {summary.rounds.map((round) => <View key={round.number} style={styles.round}>
          <Text style={styles.factLabel}>Round {round.number}</Text>
          <View style={{ flex: 1, alignItems: "flex-end" }}>
            <Text style={[styles.roundFormat, round.format === "Format not set" && [styles.unsetFormat, italic]]} numberOfLines={1}>{round.format}</Text>
            <Text style={[styles.roundCourse, round.course === "Course TBD" && italic]} numberOfLines={1}>{courseDisplayName(round.course)}</Text>
          </View>
        </View>)}
      </>}
      {summary.totalPoints !== null && summary.toWin !== null && <>
        <FadeLine style={styles.compDivider} />
        <View style={styles.pointsRow}>
          <View style={styles.pointsCell}><Text style={styles.factLabel}>Total points</Text><Text style={styles.pointsBig}>{halves(summary.totalPoints)}</Text></View>
          <View style={styles.pointsCell}><Text style={styles.factLabel}>To win</Text><Text style={[styles.pointsBig, { color: colors.tripGold }]}>{halves(summary.toWin)}</Text></View>
        </View>
      </>}
    </View>
  );
}

function Section({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return (
    <View style={styles.section}>
      <View style={styles.sectionTop}><Text style={styles.heading} accessibilityRole="header">{title}</Text>{right}</View>
      {children}
    </View>
  );
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  head: { paddingHorizontal: gutter, paddingTop: 23 },
  headSpace: { height: 12 },
  label: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 31, color: colors.cream },
  destination: {},
  dates: { marginTop: 4, fontFamily: fonts.semibold, fontSize: 15, color: colors.avatarGold },
  boardWrap: { paddingHorizontal: gutter, marginTop: 23 },
  golfSpot: { marginBottom: 8 },
  hero: { height: BOARD_TOP + 18, justifyContent: "center" },
  strip: { minHeight: 68, marginTop: 6, flexDirection: "row", alignItems: "center", borderRadius: STRIP_RADIUS, overflow: "hidden" },
  stripPlain: { backgroundColor: withAlpha(colors.white, 0.06), borderWidth: StyleSheet.hairlineWidth, borderColor: colors.tripLineFaint },
  stripSlide: { minHeight: 68, flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 14, paddingRight: 10 },
  stripTitle: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 19, color: colors.cream },
  stripSplit: { width: StyleSheet.hairlineWidth, alignSelf: "stretch", marginVertical: 12, backgroundColor: colors.tripLineFaint },
  liveBox: { marginTop: 14, borderRadius: STRIP_RADIUS, overflow: "hidden" },
  liveHeader: { minHeight: 56, flexDirection: "row", alignItems: "center" },
  followers: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 6, paddingRight: 10 },
  faces: { flexDirection: "row" },
  face: { borderRadius: 13, borderWidth: 1, borderColor: colors.page },
  followCount: { fontFamily: fonts.bold, fontSize: 14, color: colors.cream },
  liveShare: { width: 52, height: minTap, alignItems: "center", justifyContent: "center" },
  slide: { height: 74, paddingHorizontal: 14, justifyContent: "center", gap: 4 },
  slideHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  slideKind: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.1, textTransform: "uppercase", color: colors.tripLabel },
  slideStatus: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.1, textTransform: "uppercase", color: colors.tripGold },
  slideLive: { color: colors.tripLive },
  slideWhen: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 19, color: colors.cream },
  slideLine: { flexDirection: "row", gap: 12, minWidth: 0 },
  slideDetail: { fontFamily: fonts.regular, fontSize: 12, color: withAlpha(colors.cream, 0.65) },
  slideTitle: { height: 36, paddingHorizontal: 48, paddingBottom: 4, textAlign: "center", textAlignVertical: "center", lineHeight: 32, fontFamily: fonts.bold, fontSize: 15, color: colors.tripInk },
  arrow: { position: "absolute", bottom: 6, width: 32, height: 32, borderRadius: 16, backgroundColor: colors.tripFillStrong, alignItems: "center", justifyContent: "center" },
  // 44 tall for the taps, pulled in top and bottom so the plans and what's under them sit where they did (16 tall, 8 above).
  dots: { height: minTap, marginTop: 8 - (minTap - 16) / 2, marginBottom: -(minTap - 16) / 2, alignSelf: "center", flexDirection: "row", justifyContent: "center", alignItems: "center" },
  dotTap: { height: minTap, paddingHorizontal: 3, justifyContent: "center" },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.tripDotOff },
  dotOn: { width: 18, backgroundColor: colors.tripGold },
  center: { alignItems: "center", justifyContent: "center" },
  momBox: { minHeight: 74, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.control, borderWidth: 1, borderColor: colors.tripGold, backgroundColor: withAlpha(colors.white, 0.045), gap: 6 },
  momStart: { minHeight: minTap, minWidth: 140, alignItems: "center", justifyContent: "center", alignSelf: "center", paddingHorizontal: 20, borderRadius: radius.pill, backgroundColor: colors.tripGold },
  momStartText: { fontFamily: fonts.bold, fontSize: 14, color: colors.page },
  bold: { fontFamily: fonts.bold },
  momLine: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 21, color: colors.cream, textAlign: "center" },
  momSub: { marginTop: 4, fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk, textAlign: "center" },
  momAction: { marginTop: 8, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorder },
  momActionText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.boardLink },
  countdown: { flexDirection: "row", gap: 8, width: "70%", alignSelf: "center" },
  unit: { flex: 1, alignItems: "center", gap: 5 },
  tile: { width: "100%", height: 44, borderRadius: radius.chip, overflow: "hidden", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: withAlpha(colors.white, 0.08) },
  unitLabel: { fontFamily: fonts.bold, fontSize: 13, letterSpacing: 1.5, color: colors.avatarGold, textTransform: "uppercase" },
  scoreLine: { marginTop: 6, fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk, textAlign: "center" },
  teams: { flexDirection: "row", alignItems: "center", gap: 10 },
  captainMark: { fontFamily: fonts.bold, fontSize: 12, color: colors.goldBright },
  teamName: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.boardInk },
  points: { fontFamily: fonts.bold, fontSize: 30, color: colors.cream, fontVariant: ["tabular-nums"] },
  toWin: { width: 64, alignItems: "center" },
  teamCell: { flex: 1, textAlign: "center" },
  toWinLabel: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.8, color: colors.boardGold },
  toWinValue: { marginTop: -2, fontFamily: fonts.bold, fontSize: 18, color: colors.goldBright },
  toWinSmall: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.8, color: colors.boardGold },
  projectedRow: { height: 14, flexDirection: "row", alignItems: "center", justifyContent: "center" },
  projectedLabel: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.8, color: colors.boardGold },
  projectedValue: { fontFamily: fonts.semibold, fontSize: 12, color: colors.boardInk, fontVariant: ["tabular-nums"] },
  myDay: { alignItems: "stretch", justifyContent: "center", gap: 4 },
  myLabel: { textAlign: "center", fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.8, color: colors.boardGold },
  myRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  myName: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  myNameMe: { textAlign: "right" },
  myNameThem: { textAlign: "left", color: colors.boardInk },
  myCenter: { width: 112, alignItems: "center" },
  myMain: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 32, color: colors.cream, fontVariant: ["tabular-nums"] },
  myMainAhead: { color: colors.goldBright },
  myMainBehind: { color: colors.boardInk },
  mySub: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.8, color: colors.boardGold },
  myFoot: { textAlign: "center", fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk },
  leader: { alignItems: "center" },
  leaderName: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  thru: { fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk },
  split: { flexDirection: "row", gap: 10, alignItems: "center" },
  splitRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  splitPoints: { marginLeft: "auto", fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  splitLine: { width: 1, alignSelf: "stretch", backgroundColor: colors.boardBorderSoft },
  topPlace: { width: 22, fontFamily: fonts.bold, fontSize: 12, color: colors.boardGold },
  topName: { flex: 1, fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  topTotal: { fontFamily: fonts.bold, fontSize: 13, color: colors.cream },
  liveCard: { marginTop: 6, marginBottom: 0, marginHorizontal: gutter, paddingVertical: 18, paddingHorizontal: 16, borderRadius: radius.card, borderWidth: 1, borderColor: colors.tripLineFaint, backgroundColor: colors.page },
  liveTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  liveTitle: { fontFamily: fonts.semibold, fontSize: 22, color: colors.avatarGold },
  liveView: { fontFamily: fonts.semibold, fontSize: 13, color: colors.avatarGold },
  liveText: { marginTop: 6, fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: colors.cream },
  inviteRow: { marginTop: 10, flexDirection: "row", alignItems: "center", gap: 8 },
  inviteBox: { height: 44, paddingLeft: 12, paddingRight: 4, borderRadius: radius.control, borderWidth: 1, borderColor: withAlpha(colors.avatarGold, 0.35), backgroundColor: colors.tripFill },
  inviteHalf: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 8 },
  inviteLink: { flex: 1, minWidth: 0, fontFamily: fonts.semibold, fontSize: 13, color: withAlpha(colors.cream, 0.8) },
  copy: { height: 36, paddingHorizontal: 12, borderRadius: 9, backgroundColor: colors.cream, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  copyText: { fontFamily: fonts.bold, fontSize: 13, color: colors.page },
  srNote: { marginTop: 6, fontFamily: fonts.regular, fontSize: 12, color: colors.boardInk },
  section: { paddingHorizontal: gutter, marginTop: 28 },
  sectionTop: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  heading: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  count: { fontFamily: fonts.bold, fontSize: 14, color: colors.avatarGold, fontVariant: ["tabular-nums"] },
  muted: { marginTop: 8, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.boardInk },
  // Teams side by side (owner 2026-12-20); a trip with more than two wraps, two to a line.
  teamColumns: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 16 },
  teamColumn: { width: "48%" },
  rosterBox: { marginTop: 12 },
  rosterInside: { paddingHorizontal: 12, paddingVertical: 6 },
  editTeams: { minHeight: minTap, flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: 8 },
  editTeamsText: { fontFamily: fonts.bold, fontSize: 14, color: colors.goldBright },
  lockTeams: { marginTop: 16, minHeight: minTap, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: radius.control, borderWidth: 1, borderColor: colors.goldBright },
  lockTeamsText: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  playerHalf: { gap: 8 },
  teamNameRow: { flexDirection: "row", alignItems: "center", gap: 7, alignSelf: "flex-start", maxWidth: "100%" },
  teamLabel: { fontFamily: fonts.bold, fontSize: 14, color: colors.avatarGold },
  player: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: withAlpha(colors.white, 0.08) },
  playerNumber: { width: 18, fontFamily: fonts.bold, fontSize: 13, color: colors.avatarGold, fontVariant: ["tabular-nums"] },
  playerName: { fontFamily: fonts.bold, fontSize: 15, color: colors.white },
  playerUsername: { fontFamily: fonts.regular, fontSize: 12, color: withAlpha(colors.white, 0.6) },
  openAvatar: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, borderStyle: "dashed", borderColor: withAlpha(colors.white, 0.3) },
  openName: { fontFamily: fonts.bold, fontSize: 15, color: withAlpha(colors.white, 0.4), transform: [{ translateY: 7 }] },
  compCard: { marginTop: 12, gap: 8 },
  fact: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 12 },
  factLabel: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, letterSpacing: 1.4, textTransform: "uppercase", color: colors.tripLabel },
  factValue: { flexShrink: 1, textAlign: "right", fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: colors.tripInk },
  roundCourse: { textAlign: "right", fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: withAlpha(colors.cream, 0.65) },
  compDivider: { marginVertical: 4 },
  subhead: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, letterSpacing: 1.4, textTransform: "uppercase", color: colors.tripGold },
  pointsRow: { flexDirection: "row", gap: 10 },
  pointsBig: { fontFamily: fonts.bold, fontSize: 30, color: colors.tripInk },
  slideKindRow: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1, minWidth: 0 },
  tileText: { fontFamily: fonts.bold, fontSize: 24, color: colors.cream, fontVariant: ["tabular-nums"] },
  tileSplit: { position: "absolute", left: 0, right: 0, top: "50%", height: 1, backgroundColor: withAlpha(colors.black, 0.45) },
  livePill: { minHeight: 32, paddingHorizontal: 13, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.tripPillLine, backgroundColor: withAlpha(colors.avatarGold, 0.08), justifyContent: "center" },
  copySquare: { width: 40, paddingHorizontal: 0 },
  // Liquid Glass on: the glass is the background (spec "Golf Trip Home, Apple look").
  glassClear: { backgroundColor: "transparent", borderColor: withAlpha(colors.cream, 0.18), overflow: "hidden" },
  round: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12 },
  roundFormat: { textAlign: "right", fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, color: colors.cream },
  unsetFormat: { color: withAlpha(colors.cream, 0.5) },
  pointsCell: { flex: 1, alignItems: "center", gap: 6, paddingVertical: 10, paddingHorizontal: 6, borderRadius: radius.control, backgroundColor: withAlpha(colors.cream, 0.06) },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
