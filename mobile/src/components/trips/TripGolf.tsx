import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, AppState, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { SlideUp } from "~/components/SlideUp.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";
import * as SecureStore from "expo-secure-store";
import { SymbolView } from "expo-symbols";
import { LinearGradient } from "expo-linear-gradient";
import type { TeamStrokesSetup, TripMatch } from "@/lib/platform/predictBets";
import { byStrokes, teamWinOf, toParLabel, type TeamWin } from "@/lib/platform/teamWin";
import { halves } from "@/lib/platform/bigBoard";
import { roundStatsOn } from "@/lib/platform/tripHome";
import { matchDraftStatus } from "@/lib/platform/matchDraftStatus";
import { competitionMatchOffset } from "@/lib/platform/competitionMatchNumber";
import { courseOverviewName } from "@/lib/platform/courseShortName";
import { resolveGolfFormat } from "@/lib/platform/formats";
import { golfDayAssignment, golfDayDateLabel, golfDayMatchNames, golfDayRounds, golfDaySummary } from "@/lib/platform/golfDay";
import { rankLeaderboard } from "@/lib/platform/golfLeaderboardOrder";
import { holesDone, pairingStatus, playerPoints, parColor, parLabel, roundDay, sideScore, teeSheet, teeTimeLabel } from "@/lib/platform/golfTab";
import { plannedRounds, type GolfTripDraft } from "@/lib/platform/golfTripDraft";
import { golfSections, type CompetitionStructure, type GolfTripSection } from "@/lib/platform/golfTripNavigation";
import { matchScoring, matchWinPct, normalizeCompetitor, type GolfMatchPreview, type GolfMatchSide } from "@/lib/platform/golfTripPreviewFixture";
import { standingsFormat as describeStandingsFormat } from "@/lib/platform/historicalTripStandings";
import { withHoleStandings } from "@/lib/platform/matchCenter";
import { shownUsername } from "@/lib/platform/playerUsername";
import { teamPoints } from "@/lib/platform/teamPoints";
import { skinsCount } from "@/lib/platform/tripSkins";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import { roundFormatLine } from "@/lib/platform/tripTeeSheet";
import { Avatar } from "~/components/Avatar.tsx";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { GoldBox } from "./GoldBox.tsx";
import { MatchSelectionBoard } from "./MatchSelectionBoard.tsx";
import { TripPlayerCard } from "./TripPlayerCard.tsx";
import { TripGames, type TripGamesContext } from "./TripGames.tsx";
import { TripMatchDetail } from "./TripMatchDetail.tsx";
import { glowOf, teamPaint, type TeamPaint } from "./teamPaint.ts";
import { TripPredict } from "./TripPredict.tsx";
import { TripStats, type TripStatsView } from "./TripStats.tsx";
import { CountingScoresCard, useTeamStrokes, useCountingRounds, type CountingRoundView } from "./CountingScoresCard.tsx";
import { pairName, type PairRow, type PairsMode } from "@/lib/platform/pairsStandings";
import { apiRaw } from "~/lib/api.ts";
import { countOf, isCountingScores, type RoundCompSettings } from "@/lib/platform/roundCompetition";
import { useTripScroll } from "~/lib/tripScroll.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

const COLLAPSED_KEY = "golfDayBoardCollapsed";
const readCollapsed = () => { try { return SecureStore.getItem(COLLAPSED_KEY) === "1"; } catch { return false; } };
const storeCollapsed = (value: boolean) => { try { SecureStore.setItem(COLLAPSED_KEY, value ? "1" : "0"); } catch { /* kept for this visit */ } };

type Slot = GolfTripSection | "Predict";

/**
 * The trip's Golf tab (project_specs.md Golf Trips part 2d, slice 1a): the golf-day board, the section pill (Board ·
 * Games · Stats · Predict), Team / Indi, round pills, the leaderboard or tee sheet, team points and the round's matches.
 * Everything is worked out by the website's shared lib/ code. Match details, player and team cards: slice 1b; Games,
 * Stats and Predict (Predict's wallet on the account): slice 2.
 */
export function TripGolf({ match: source, schedule, structure, viewerName, roundLive, playerStats, predict, games, notice, spectator = false, tripStats, setup, basis, sample = false, onMatchSelection, selectionRounds, predictMatches, predictTeamStrokes, countingRounds, openBet }: {
  /** An imported past trip's Counting Scores rounds (a live trip loads its own from the server). */
  countingRounds?: CountingRoundView[];
  /** A tapped Predict notification: open Predict on this bet. */
  openBet?: { key: string; outcome: number } | null;
  match: GolfMatchPreview; schedule: GolfTripDraft; structure: CompetitionStructure; viewerName: string | null; roundLive: boolean;
  playerStats: boolean; predict: { on: boolean; off: string[] }; games: TripGamesContext | null;
  /** A real trip's matches by round, for Predict's match bets (savedTripMatchesByName). */
  predictMatches?: Record<number, TripMatch[]> | null;
  /** Team wins by strokes (owner 2026-12-10, predictFromSaved savedTeamStrokes). */
  predictTeamStrokes?: TeamStrokesSetup | null;
  /** Why today's scoring sheet isn't open yet (no confirmed pars, no attestee), or null. */
  notice?: string | null;
  /** Read only (an imported past trip): no Games or Predict; Stats shows the trip's recorded stats. */
  spectator?: boolean; tripStats?: TripStatsView;
  /** The trip's saved settings: a round with no matches shows its Match Draft (or "No Match Draft has been set"). */
  setup?: Record<string, unknown>;
  /** The trip's saved schedule basis: with `setup`, Team's line under the course shows that round's team format. */
  basis?: SetupBasis;
  /** Building blocks → Golf tab simulator: a made-up trip, so Predict keeps its coins on this phone instead of the server. */
  sample?: boolean;
  onMatchSelection?: (round: number) => void;
  selectionRounds?: number[];
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const predictOn = predict.on && !spectator && !!games;
  const paint = useMemo(() => teamPaint(setup), [setup]);
  const tripScroll = useTripScroll(); // tucks the trip header away while scrolling down
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const fold = (value: boolean) => { storeCollapsed(value); setCollapsed(value); };
  // The golf day follows your finger (owner 2026-11-30): drag the handle and it opens or folds as far as you pull, then
  // settles open or shut when you let go (a flick wins, otherwise past halfway). A tap opens or folds it.
  const reveal = useRef(new Animated.Value(collapsed ? 0 : 1)).current; // 0 = folded, 1 = open
  const [dayHeight, setDayHeight] = useState(0); // the golf day's full height, measured
  const heightRef = useRef(0); heightRef.current = dayHeight;
  const collapsedRef = useRef(collapsed); collapsedRef.current = collapsed;
  const foldRef = useRef(fold); foldRef.current = fold;
  const [dragging, setDragging] = useState(false); // the page holds still while the handle is held
  const [drag] = useState(() => {
    const settle = (open: boolean) => {
      Animated.spring(reveal, { toValue: open ? 1 : 0, useNativeDriver: false, bounciness: 0, speed: 16 }).start();
      foldRef.current(!open);
    };
    const clamp = (value: number) => Math.min(1, Math.max(0, value));
    let start = 0;
    const finish = (dx: number, dy: number, vy: number) => {
      setDragging(false);
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return settle(start < 0.5); // a tap flips it
      const h = heightRef.current;
      const now = h ? clamp(start + dy / h) : dy > 0 ? 1 : 0;
      settle(vy > 0.3 ? true : vy < -0.3 ? false : now >= 0.5);
    };
    return {
      toggle: () => settle(collapsedRef.current),
      panHandlers: PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: () => { setDragging(true); reveal.stopAnimation((value) => { start = value; }); },
        onPanResponderMove: (_e, g) => { const h = heightRef.current; if (h) reveal.setValue(clamp(start + g.dy / h)); },
        onPanResponderTerminationRequest: () => false,
        onPanResponderRelease: (_e, g) => finish(g.dx, g.dy, g.vy),
        onPanResponderTerminate: (_e, g) => finish(g.dx, g.dy, g.vy),
      }).panHandlers,
    };
  });
  const toggle = drag.toggle;
  const dayClip = useMemo(() => dayHeight ? { height: reveal.interpolate({ inputRange: [0, 1], outputRange: [0, dayHeight] }) } : collapsed ? { height: 0 } : null,
    [dayHeight, reveal, collapsed]);
  const noComp = !structure.individual && !structure.team;
  const teamOnly = structure.team && !structure.individual;
  const both = structure.individual && structure.team;
  const sections = golfSections(structure, playerStats || spectator).filter((s) => !(teamOnly && s.id === "Overview") && !(spectator && s.id === "Games")).map((s) => s.id === "Competition" ? { ...s, label: "Board" } : s);
  const slots: { id: Slot; label: string }[] = [...sections, ...(predictOn && !noComp ? [{ id: "Predict" as const, label: "Predict" }] : [])];
  const pillTabs = slots.filter(({ id }) => !(both && id === "Competition"));
  // Which section is open (Board / Games / Stats / Predict) and, on Board, which leaderboard (Team or Indi) are kept apart:
  // coming back to Board from another section always opens the team board when the trip has teams.
  const homeBoard: "Competition" | "Overview" = structure.team ? "Competition" : "Overview";
  const [area, setArea] = useState<"Board" | "Games" | "Stats" | "Predict">("Board");
  // A tapped Predict notification opens Predict (on that bet).
  useEffect(() => { if (openBet && predictOn) setArea("Predict"); }, [openBet, predictOn]);
  const [board, setBoard] = useState<"Competition" | "Overview">(homeBoard);
  const active: Slot = area === "Board" ? board : area;
  const boardActive = area === "Board";
  const openSection = (id: Slot) => {
    if (id === "Overview" || id === "Competition") { if (area !== "Board") setBoard(homeBoard); else if (!both) setBoard(id); setArea("Board"); }
    else setArea(id as "Games" | "Stats" | "Predict");
  };

  // Rounds: a pill per round; an earlier round shows its own saved standings and matches.
  const rounds = useMemo(() => plannedRounds(schedule), [schedule]);
  // Team's line under the course = the team format set for that round in Trip Settings → Team Competition (owner 2026-12-01).
  const slotKeys = useMemo(() => setup && basis ? new Map(tripSchedule(setup, basis).slots.map((slot) => [slot.number, slot.key])) : null, [setup, basis]);
  const teamFormatOf = (round: number) => {
    const key = slotKeys?.get(round);
    return key && setup ? roundFormatLine(setup, key) : null;
  };
  // A round's competition settings (null when it's left out): Games leaves out games that clash with it (owner 2026-12-10).
  const roundComp = (round: number) => {
    const key = slotKeys?.get(round);
    if (!key || (setup?.compRounds as Record<string, boolean> | undefined)?.[key] === false) return null;
    return (setup?.compFormats as Record<string, RoundCompSettings> | undefined)?.[key] ?? null;
  };
  const [chosenRound, setChosenRound] = useState<number | null>(null);
  const selected = rounds.find((r) => r.number === chosenRound) ?? rounds.find((r) => r.number === source.round);
  const match = useMemo(() => {
    if (!selected || selected.number === source.round) return source;
    const snapshot = source.roundStandings?.find((row) => row.round === selected.number);
    return { ...source, round: selected.number, roundDate: selected.date, course: schedule[`round${selected.number}Course`] || "Course TBD",
      format: schedule[`round${selected.number}Format`] || "Format not set", formatDef: undefined,
      matches: source.matches.filter((p) => p.round === selected.number), leaderboard: snapshot?.leaderboard ?? [], par: snapshot?.par ?? source.par };
  }, [source, selected, schedule]);
  // Counting Scores rounds (owner 2026-12-08): their results come from the server; their points join the team points.
  const countingSettings = (round: number): RoundCompSettings | null => {
    const key = slotKeys?.get(round), comp = key ? (setup?.compFormats as Record<string, RoundCompSettings> | undefined)?.[key] : undefined;
    return comp && isCountingScores(comp) ? comp : null;
  };
  const fetched = useCountingRounds(!countingRounds && rounds.some((r) => countingSettings(r.number)) && !sample && games ? games.tripId : null);
  const counting = countingRounds ?? fetched;
  const hasCounting = !!countingRounds?.length || rounds.some((r) => countingSettings(r.number));
  const countingPoints: [number, number] = [counting.reduce((a, r) => a + r.result.points[0], 0), counting.reduce((a, r) => a + r.result.points[1], 0)];
  // Team wins by strokes (owner 2026-12-10): the team box shows each team's strokes to par instead of points.
  const strokesWin = setup && byStrokes(teamWinOf(setup)) ? teamWinOf(setup) : null;
  const teamStrokes = useTeamStrokes(strokesWin && !sample && games ? games.tripId : null);
  // Pairs (owner 2026-12-08): a pairs leaderboard (match play points or score) instead of the 2-team box and matches.
  const isPairs = (setup?.localCompetitionType as { team?: string | null } | undefined)?.team === "Pairs";
  const pairs = usePairsStandings(isPairs && !sample && games ? games.tripId : null);
  // Stats on / off per round (owner 2026-12-09): the shown round's putts / fairways / greens only when it has stats.
  const statsHere = playerStats && roundStatsOn(setup, match.round);
  const countingHere = countingSettings(match.round) ?? (countingRounds?.some((r) => r.round === match.round) ? { count: countingRounds.find((r) => r.round === match.round)!.count } : null);
  const { label: standingsLabel, sharedBall } = describeStandingsFormat(source.format);
  const standingsRound = source.roundStandings?.find((row) => row.round === source.round)?.standingsRound ?? source.round;
  const leaderboardMatch = sharedBall && standingsRound !== source.round
    ? { ...source, round: standingsRound, format: schedule[`round${standingsRound}Format`] ?? source.format, formatDef: undefined } : source;

  return (
    <ScrollView scrollEnabled={!dragging} onScroll={tripScroll} scrollEventThrottle={16} contentContainerStyle={styles.scroll}>
      <View style={styles.tray}>
        <LinearGradient pointerEvents="none" colors={["transparent", "rgba(201,168,110,0.08)"]} style={StyleSheet.absoluteFill} />
        {/* The golf day sits in a clipping box whose height follows the handle; the inner box keeps its full height so it can be measured. */}
        <Animated.View style={[styles.dayClip, dayClip]}>
          <View onLayout={(e) => setDayHeight(Math.round(e.nativeEvent.layout.height))}>
            <DayBoard match={source} schedule={schedule} structure={structure} viewerName={viewerName} spectator={spectator} formatOf={teamFormatOf} tripStats={tripStats} showStats={statsHere} sample={sample} />
          </View>
        </Animated.View>
        <View style={styles.pill} accessibilityRole="tablist" accessibilityLabel="Golf sections">
          {pillTabs.map(({ id, label }) => {
            const on = id === "Overview" || id === "Competition" ? boardActive : id === area;
            return <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => openSection(id)} style={[styles.pillTab, on && styles.pillTabOn]}>
              <Text style={[styles.pillText, on && styles.pillTextOn]}>{label}</Text>
            </Pressable>;
          })}
        </View>
        {/* The pull bar, inside the tray at the bottom middle (owner 2026-11-29: no lip under it): tap, or drag down to open / up to fold. */}
        {/* A full-width row that centers the bar, so it sits in the middle of the screen whatever pills are above it (owner 2026-11-30). */}
        <View pointerEvents="box-none" style={styles.handleRow}>
          <View {...drag.panHandlers} accessible accessibilityRole="button" accessibilityLabel={collapsed ? "Expand golf overview" : "Collapse golf overview"}
            accessibilityHint="Tap, or drag down to open and up to fold" accessibilityState={{ expanded: !collapsed }} onAccessibilityTap={toggle} hitSlop={{ top: 6, bottom: 14, left: 40, right: 40 }} style={styles.handle}>
            <View style={styles.handleBar} />
          </View>
        </View>
      </View>
      {notice && <View style={styles.notice} accessibilityRole="summary"><Text style={styles.noticeText}>{notice}</Text></View>}

      {/* Team / Indi: two even pills reaching the 16px gutter (owner 2026-11-29), the chosen one gold like the Board / Predict pills. */}
      {both && boardActive && <View style={styles.boardTabs} accessibilityRole="radiogroup" accessibilityLabel="Leaderboard type">
        {(["Competition", "Overview"] as const).map((id) => <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: active === id }} onPress={() => setBoard(id)} style={[styles.boardTab, active === id && styles.pillTabOn]}>
          <Text style={[styles.pillText, active === id && styles.pillTextOn]}>{id === "Competition" ? "Team" : "Indi"}</Text></Pressable>)}
      </View>}

      {active === "Competition" && isPairs && <PairsLeaderboard standings={pairs} avatarOf={(name) => source.leaderboard.find((e) => e.golfer.name === name)?.golfer.avatarUrl ?? null} />}
      {active === "Competition" && structure.team && !isPairs && <TeamSummary match={match} predictOn={predictOn} showStats={statsHere} paint={paint} extra={hasCounting ? countingPoints : undefined} strokes={strokesWin ? teamStrokes ?? { win: strokesWin, total: [null, null] } : undefined} />}
      {active === "Competition" && !isPairs && rounds.length > 0 && <View style={styles.rounds}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: gutter }} accessibilityRole="tablist" accessibilityLabel="Rounds">
          {rounds.map((r) => <Pressable key={r.number} accessibilityRole="tab" accessibilityState={{ selected: r.number === match.round }} onPress={() => setChosenRound(r.number)}
            style={[styles.roundPill, r.number === match.round && styles.roundPillOn]}><Text style={[styles.roundText, r.number === match.round && styles.roundTextOn]}>Round {r.number}</Text></Pressable>)}
        </ScrollView>
        <Text style={styles.roundCourse}>{schedule[`round${match.round}Course`] || match.course || "Course TBD"}</Text>
        <Text style={styles.roundFormat}>{teamFormatOf(match.round) || schedule[`round${match.round}Format`] || match.format || "Format not set"}</Text>
      </View>}

      {active === "Overview" && !noComp && !teamOnly && sharedBall && <View style={styles.notice} accessibilityRole="summary">
        <Text style={styles.noticeTitle}>Standings after Round {standingsRound}</Text>
        <Text style={styles.noticeText}>{standingsLabel} being played in Round {source.round}</Text>
      </View>}

      {/* No competition and scores aren't kept in the app (Settings → In-app scoring off): nothing under the board (website). */}
      {active === "Overview" && (teamOnly ? <TeeSheet match={match} /> : noComp && setup?.inAppScoring === false ? null : <Leaderboard match={leaderboardMatch} byToday={noComp} tripStats={tripStats} showStats={statsHere} sample={sample} />)}
      {active === "Competition" && !isPairs && countingHere && <CountingScoresCard view={counting.find((r) => r.round === match.round) ?? null} teamNames={[source.sides[0].name, source.sides[1].name]} count={countOf(countingHere)} />}
      {active === "Competition" && !isPairs && !countingHere && <Matches full={source} match={match} roundStarted={roundLive && match.round === source.round} showStats={statsHere} predictOn={predictOn} paint={paint} setup={setup} onMatchSelection={selectionRounds?.includes(match.round) ? onMatchSelection : undefined} />}
      {active === "Games" && games && <View style={styles.section}><TripGames match={source} saved={games}
        rounds={rounds.map((r) => ({ number: r.number, date: r.date, course: schedule[`round${r.number}Course`] || undefined, comp: roundComp(r.number) }))} /></View>}
      {/* Live trips have no recorded-round stats yet (same as the website); imported trips bring theirs in part 2g. */}
      {active === "Stats" && <View style={styles.section}><TripStats stats={tripStats} spectator={spectator} /></View>}
      {active === "Predict" && games && <View style={styles.section}><TripPredict tripId={games.tripId} match={source} structure={structure} off={predict.off} sample={sample} saved={predictMatches ?? null} teamStrokes={predictTeamStrokes ?? null} me={viewerName} openBet={openBet ?? null} roundDays={rounds.map((r) => r.dayNumber)} /></View>}
    </ScrollView>
  );
}

/** Your golf day: you (name, @username, TOT · POS · points earned), the round's date, then each round's tee time @ course and match. */
function DayBoard({ match, schedule, structure, viewerName, spectator, formatOf, tripStats, showStats, sample }: { match: GolfMatchPreview; schedule: GolfTripDraft; structure: CompetitionStructure; viewerName: string | null; spectator: boolean; formatOf: (round: number) => string | null; tripStats?: TripStatsView; showStats: boolean; sample: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [profileOpen, setProfileOpen] = useState(false);
  const rounds = golfDayRounds(match, schedule);
  // An imported past trip (read only): nobody's own day, so no standings line and "See tee sheet" instead of a tee time (website GolfDayBoard).
  const summary = golfDaySummary(match, viewerName, structure, spectator);
  const me = golfDayAssignment(match, viewerName, spectator).player;
  const stableford = resolveGolfFormat(match.formatDef?.key ?? match.format).scoringMethod === "stableford";
  const net = matchScoring(match) === "Net";
  const row = rankLeaderboard(match.leaderboard, { net, stableford }).find((entry) => entry.golfer.name === viewerName);
  return (
    <View style={styles.day} accessibilityLabel="Your golf day">
      {(viewerName || summary) && <View style={styles.profile}>
        {viewerName && <Pressable accessibilityRole="button" accessibilityLabel="Open your trip profile" onPress={() => setProfileOpen(true)} style={styles.identity}>
          <Avatar name={viewerName} photoUrl={me?.avatarUrl} size={36} />
          <View style={{ flex: 1, minWidth: 0 }}><Text style={styles.name} numberOfLines={1}>{viewerName}</Text><Text style={styles.username} numberOfLines={1}>{shownUsername(viewerName, me?.username)}</Text></View>
        </Pressable>}
        {summary && <View style={styles.summary} accessibilityLabel="Your trip standings">
          <Stat label="TOT" value={summary.total} />
          {structure.individual && <Stat label="POS" value={summary.position.split("/")[0].trim()} />}
          {structure.team && <Stat label="Pts Ern" value={summary.points == null ? "—" : String(summary.points)} />}
        </View>}
      </View>}
      {profileOpen && viewerName && <TripPlayerCard match={match} name={viewerName} avatarUrl={row?.golfer.avatarUrl ?? me?.avatarUrl} username={row?.golfer.username ?? me?.username}
        net={net} stableford={stableford} holes={row?.holes ?? Array<null>(18).fill(null)} tripStats={tripStats} showStats={showStats} sample={sample}
        snapshot={row ? { position: row.position, total: stableford && row.pointsTotal !== undefined ? `${row.pointsTotal} PTS` : parLabel(net ? row.netTotal : row.total),
          roundScore: parLabel(net ? row.netToday : row.today), thru: row.thru } : { position: "", total: "", roundScore: "", thru: "" }} onClose={() => setProfileOpen(false)} />}
      <Text style={styles.date}>{golfDayDateLabel(match.roundDate)}</Text>
      {rounds.length ? rounds.map((round) => {
        const { player, ownSide } = golfDayAssignment(round, viewerName, spectator);
        const course = courseOverviewName(player?.course || ownSide?.course || round.course || "Course not set", round.course);
        const format = formatOf(round.round) || round.format || "Format not set";
        const matchup = golfDayMatchNames(round, viewerName);
        return <View key={round.round} accessibilityLabel={`Round ${round.round} overview`} style={{ marginTop: 6 }}>
          <Text style={styles.dayCourse}>{spectator ? "See tee sheet" : player?.teeTime || ownSide?.teeTime || "TBD"} @ {course}</Text>
          <Text style={styles.dayMatch}>{matchup === "No match assigned" ? `${format} · ${matchup}` : matchup}</Text>
        </View>;
      }) : <Text style={styles.muted}>Round not set</Text>}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={{ alignItems: "center", minWidth: 44 }}><Text style={styles.statLabel}>{label}</Text><Text style={styles.statValue}>{value}</Text></View>;
}

/** Individual leaderboard: POS · player · (HCP when net) · TOT / PTS · (SKINS) · THRU · TDY, best first; Gross / Net when both count. */
function Leaderboard({ match, byToday, tripStats, showStats, sample }: { match: GolfMatchPreview; byToday: boolean; tripStats?: TripStatsView; showStats: boolean; sample: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [net, setNet] = useState(false);
  const stableford = resolveGolfFormat(match.formatDef?.key ?? match.format).scoringMethod === "stableford";
  const scoring = matchScoring(match);
  const showNet = scoring === "Net" || (scoring === "Both" && net);
  const ranked = rankLeaderboard(match.leaderboard, { net: showNet, stableford, today: byToday });
  // Before anyone has a score (owner 2026-12-01): everyone in the order they joined, POS 1–n, TOT E (0 points for
  // Stableford), THRU and TDY blank.
  const fresh = ranked.every((r) => r.position === "—");
  const rows = fresh ? match.leaderboard.map((r, i) => ({ ...r, position: String(i + 1) })) : ranked;
  const skins = skinsCount(match);
  const [picked, setPicked] = useState<string | null>(null);
  const card = rows.find((r) => r.golfer.name === picked);
  if (!rows.length) return <Empty text="Your leaderboard and round scores will show here" />;
  // TestFlight look (website GolfTripLeaderboard, no player dividers): straight on the page, gold places, Spectral names,
  // one line under the column labels; under par red, E gold. Gross / Net sits over the score columns.
  const scoreCols = 3 + (skins ? 1 : 0);
  return (
    <View style={styles.leaderboard}>
      {scoring !== "Gross" && <View style={[styles.lbScoring, { width: scoreCols * 34 + (scoreCols - 1) * 8 + 24 }]}>
        {scoring === "Net" ? <Text style={styles.netLabel}>NET SCORING</Text> : <GrossNetSlider net={net} onNet={setNet} />}
      </View>}
      <View style={styles.lbHead} accessibilityElementsHidden>
        <Text style={[styles.lbCol, styles.lbPos]}>POS</Text><Text style={[styles.lbCol, { flex: 1, textAlign: "left", paddingLeft: 38 }]}>PLAYER</Text>
        {showNet && <Text style={[styles.lbCol, styles.lbHcp]}>HCP</Text>}
        <Text style={[styles.lbCol, styles.lbNum]}>{stableford ? "PTS" : "TOT"}</Text>
        {skins && <Text style={[styles.lbCol, styles.lbSkins]}>SKINS</Text>}
        <Text style={[styles.lbCol, styles.lbNum]} numberOfLines={1}>THRU</Text><Text style={[styles.lbCol, styles.lbNum]}>TDY</Text>
      </View>
      {rows.map(({ position, golfer, total, thru, today, netTotal, netToday, pointsTotal, pointsToday }) => {
        const tot = fresh ? (stableford ? "0" : "E") : stableford ? (pointsTotal !== undefined ? `${pointsTotal}` : total) : parLabel(showNet ? netTotal : total);
        const tdy = fresh ? "" : stableford ? (pointsToday !== undefined ? `${pointsToday}` : today) : parLabel(showNet ? netToday : today);
        return <View key={golfer.name} style={styles.lbRow}>
          <Text style={[styles.lbRank, styles.lbPos]}>{position}</Text>
          <Pressable style={styles.player} accessibilityRole="button" accessibilityLabel={`${golfer.name} public trip profile`} onPress={() => setPicked(golfer.name)}>
            <Avatar name={golfer.name} photoUrl={golfer.avatarUrl} size={30} />
            <View style={{ flex: 1, minWidth: 0 }}><Text style={styles.lbName} numberOfLines={1}>{golfer.name}</Text><Text style={styles.lbUser} numberOfLines={1}>{shownUsername(golfer.name, golfer.username)}</Text></View>
          </Pressable>
          {showNet && <Text style={[styles.lbValue, styles.lbHcp]} accessibilityLabel={`Handicap ${golfer.hcp}`}>{golfer.hcp}</Text>}
          <Text style={[styles.lbValue, styles.lbNum, scoreColor(stableford ? undefined : parColor(tot), colors)]} accessibilityLabel={`Total ${tot}`}>{tot}</Text>
          {skins && <Text style={[styles.lbValue, styles.lbSkins]}>{skins.has(golfer.name) ? skins.get(golfer.name) : "—"}</Text>}
          <Text style={[styles.lbValue, styles.lbNum]} accessibilityLabel={fresh ? "Not started" : `Thru ${thru}`}>{fresh ? "" : thru}</Text>
          <Text style={[styles.lbValue, styles.lbNum, scoreColor(stableford ? undefined : parColor(tdy), colors)]} accessibilityLabel={`Today ${tdy}`}>{tdy}</Text>
        </View>;
      })}
      {card && <TripPlayerCard key={match.round + card.golfer.name} match={match} name={card.golfer.name} avatarUrl={card.golfer.avatarUrl} username={card.golfer.username}
        net={showNet} stableford={stableford} holes={card.holes} tripStats={tripStats} showStats={showStats} sample={sample}
        snapshot={{ position: card.position, total: stableford && card.pointsTotal !== undefined ? `${card.pointsTotal} PTS` : parLabel(showNet ? card.netTotal : card.total),
          roundScore: parLabel(showNet ? card.netToday : card.today), thru: card.thru }} onClose={() => setPicked(null)} />}
    </View>
  );
}

/** A Pairs trip's standings from the server (GET pairs-standings), refreshed every 30 seconds while open. */
function usePairsStandings(tripId: string | null): { mode: PairsMode; rows: PairRow[] } | null | undefined {
  const [standings, setStandings] = useState<{ mode: PairsMode; rows: PairRow[] } | null | undefined>(undefined);
  useEffect(() => {
    if (!tripId) { setStandings(undefined); return; }
    let live = true;
    const load = async () => {
      const r = await apiRaw<{ standings?: { mode: PairsMode; rows: PairRow[] } | null }>(`/api/golf-trips/${tripId}/pairs-standings`);
      if (live && r.status === 200 && r.body && "standings" in r.body) setStandings(r.body.standings ?? null);
    };
    void load();
    const timer = setInterval(() => { if (AppState.currentState === "active") void load(); }, 30_000);
    return () => { live = false; clearInterval(timer); };
  }, [tripId]);
  return standings;
}

/**
 * The pairs leaderboard (owner 2026-12-08: "like a normal leaderboard but pairs instead of just singles"): POS · PAIR ·
 * PTS · W-L-H (match play) or TOT · THRU · TDY (score). Tap a pair for its rounds.
 */
function PairsLeaderboard({ standings, avatarOf }: { standings: { mode: PairsMode; rows: PairRow[] } | null | undefined; avatarOf: (name: string) => string | null }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [open, setOpen] = useState<number | null>(null);
  if (standings === undefined) return null;
  if (!standings || !standings.rows.length) return <Empty text="Set the pairs in Settings → Teams" />;
  const match = standings.mode === "match";
  const toPar = (n: number | null) => n === null ? "" : n === 0 ? "E" : n > 0 ? `+${n}` : String(n);
  const nameOf = (pair: number | null) => pair === null ? "" : pairName(standings.rows.find((r) => r.pair === pair)?.names ?? []);
  return (
    <View style={styles.leaderboard}>
      <View style={styles.lbHead} accessibilityElementsHidden>
        <Text style={[styles.lbCol, styles.lbPos]}>POS</Text><Text style={[styles.lbCol, { flex: 1, textAlign: "left", paddingLeft: 38 }]}>PAIR</Text>
        {match ? <><Text style={[styles.lbCol, styles.lbNum]}>PTS</Text><Text style={[styles.lbCol, styles.pairRecord]}>W-L-H</Text></>
          : <><Text style={[styles.lbCol, styles.lbNum]}>TOT</Text><Text style={[styles.lbCol, styles.lbNum]} numberOfLines={1}>THRU</Text><Text style={[styles.lbCol, styles.lbNum]}>TDY</Text></>}
      </View>
      {standings.rows.map((row) => {
        const tot = toPar(row.toPar), tdy = toPar(row.today);
        return <View key={row.pair}>
          <Pressable style={styles.lbRow} accessibilityRole="button" accessibilityState={{ expanded: open === row.pair }} accessibilityLabel={`${pairName(row.names)}: ${match ? `${halves(row.points)} points` : tot || "no score"}`}
            onPress={() => setOpen(open === row.pair ? null : row.pair)}>
            <Text style={[styles.lbRank, styles.lbPos]}>{row.place === null ? "—" : String(row.place)}</Text>
            <View style={styles.player}>
              <View style={styles.pairAvatars}>{row.names.map((n, i) => <View key={n} style={i ? styles.pairAvatarBack : null}><Avatar name={n} photoUrl={avatarOf(n)} size={24} /></View>)}</View>
              <Text style={[styles.lbName, { flex: 1 }]} numberOfLines={2}>{pairName(row.names)}</Text>
            </View>
            {match ? <><Text style={[styles.lbValue, styles.lbNum]}>{halves(row.points)}</Text><Text style={[styles.lbValue, styles.pairRecord]}>{`${row.won}-${row.lost}-${row.halved}`}</Text></>
              : <><Text style={[styles.lbValue, styles.lbNum, scoreColor(parColor(tot), colors)]}>{tot}</Text>
                <Text style={[styles.lbValue, styles.lbNum]}>{row.thru === null ? "" : row.thru === 18 ? "F" : String(row.thru)}</Text>
                <Text style={[styles.lbValue, styles.lbNum, scoreColor(parColor(tdy), colors)]}>{tdy}</Text></>}
          </Pressable>
          {open === row.pair && <View style={styles.pairRounds}>
            {row.rounds.length === 0 ? <Text style={styles.muted}>No rounds yet</Text> : row.rounds.map((r) => <View key={r.round} style={styles.teePlayer}>
              <Text style={styles.playerName} numberOfLines={1}>Round {r.round}{match ? (r.vs === null ? "" : ` vs ${nameOf(r.vs)}`) : ""}</Text>
              <Text style={styles.statValue}>{match ? (r.vs === null ? "No match" : r.result ? `${r.result === "won" ? "Won" : r.result === "lost" ? "Lost" : "Halved"}${r.status && r.status !== "Halved" ? ` ${r.status}` : ""}` : r.status ?? "") : `${toPar(r.toPar) || "—"}${r.thru && r.thru < 18 ? ` (${r.thru})` : ""}`}</Text>
            </View>)}
          </View>}
        </View>;
      })}
    </View>
  );
}

/** Gross / Net on the leaderboard (website slidingSelector): gold-edged track, the chosen half outlined in gold. */
function GrossNetSlider({ net, onNet }: { net: boolean; onNet: (net: boolean) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={styles.slider} accessibilityRole="radiogroup" accessibilityLabel="Scoring">
    {[false, true].map((value) => <Pressable key={String(value)} accessibilityRole="radio" accessibilityState={{ checked: net === value }} onPress={() => onNet(value)}
      style={[styles.sliderTab, net === value && styles.sliderTabOn]}><Text style={[styles.sliderText, net === value && styles.sliderTextOn]}>{value ? "Net" : "Gross"}</Text></Pressable>)}
  </View>;
}

/** Gross / Net above the matches (website ScoringSwitch): a small pill, the chosen side filled cream. */
function GrossNetPill({ net, onNet }: { net: boolean; onNet: (net: boolean) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={styles.pillSwitch} accessibilityRole="radiogroup" accessibilityLabel="Scoring">
    {[false, true].map((value) => <Pressable key={String(value)} accessibilityRole="radio" accessibilityState={{ checked: net === value }} onPress={() => onNet(value)}
      style={[styles.pillSwitchTab, net === value && styles.pillSwitchOn]}><Text style={[styles.pillSwitchText, net === value && styles.pillSwitchTextOn]}>{value ? "NET" : "GROSS"}</Text></Pressable>)}
  </View>;
}

/** Website leaderboard colors: under par red, E in our gold. */
const scoreColor = (kind: ReturnType<typeof parColor>, colors: typeof defaultColors) => kind === "under" ? { color: "#ef4444" } : kind === "even" ? { color: colors.avatarGold } : null;

/** Team only: the tee sheet — each tee time, its players with handicaps. */
function TeeSheet({ match }: { match: GolfMatchPreview }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const times = teeSheet(match);
  return (
    <LiftedBox style={styles.boardLifted} contentStyle={styles.boardInside}>
      <Text style={styles.cardTitle}>Tee Sheet</Text>
      <Text style={styles.muted}>{match.course} • {match.roundDate ? roundDay(match.roundDate) : "Date TBD"} • Round {match.round}</Text>
      {times.length ? times.map(([time, golfers]) => <View key={time} style={styles.teeRow}>
        <Text style={styles.teeTime}>{time}</Text>
        <View style={{ flex: 1 }}>{golfers.map((g) => <View key={g.name} style={styles.teePlayer}><Text style={styles.playerName}>{g.name}</Text><Text style={styles.username}>HCP {g.hcp}</Text></View>)}</View>
      </View>) : <Text style={styles.muted}>No one is playing this round yet.</Text>}
    </LiftedBox>
  );
}

/** The two teams, their points (from the organizer's round settings) and TO WIN between them. */
/** `extra`: points won outside matches (Counting Scores rounds, owner 2026-12-08), added to each team. */
/** `strokes` (owner 2026-12-10): the team comp is won on strokes — each team's total to par, lower leads, no points. */
export function TeamSummary({ match, predictOn, showStats, paint, extra, strokes }: { match: GolfMatchPreview; predictOn: boolean; showStats: boolean; paint: [TeamPaint, TeamPaint]; extra?: [number, number];
  strokes?: { win: TeamWin; total: [number | null, number | null] } }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [left, right] = match.sides;
  const team = teamPoints(match);
  // Tapping the box drops down every player's match points, best first.
  const [open, setOpen] = useState(false);
  const ranking = open ? playerPoints(withHoleStandings(match)) : [];
  // PPG is a placeholder; FWY and GIR show recorded values once play starts.
  const started = match.matches.some((m) => [m.left, m.right].some((c) => c && normalizeCompetitor(c).golfers.some((g) => holesDone(g.thru) > 0)));
  const teamStats = (side: GolfMatchSide): [string, string | undefined][] => [["PPG", "0.00"], ["FWY", started ? side.fairwayPct : undefined], ["GIR", started ? side.greenPct : undefined]];
  const score = (i: 0 | 1) => strokes ? toParLabel(strokes.total[i]) : team ? halves(team.points[i] + (extra?.[i] ?? 0)) : match.sides[i].score || "—";
  return (
    <Pressable onPress={() => { if (!strokes) setOpen(!open); }} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={strokes ? "Team strokes" : "Points by player"}>
    {/* Both team corners glow in their colors throughout the trip, including before play and when tied. */}
    <LiftedBox glow={{ color: paint[0].glow, corner: "left" }} secondGlow={{ color: paint[1].glow, corner: "right" }} topStop={36} style={styles.teamBoxLifted}>
      <View style={styles.teamTop} accessibilityLabel="Tournament standings">
        <Text style={[styles.teamName, styles.teamSide]} numberOfLines={2}>{left.name}</Text>
        {strokes
          ? <View style={styles.toWinBox} accessibilityLabel="Won on strokes"><Text style={styles.toWinLabel}>{strokes.win.by === "counting" ? `BEST ${strokes.win.count}` : "STROKES"}</Text></View>
          : <View style={styles.toWinBox} accessibilityLabel="Points to win"><Text style={styles.toWinLabel}>TO WIN</Text><Text style={styles.toWin}>{team ? halves(team.available / 2 + 0.5) : "—"}</Text></View>}
        <Text style={[styles.teamName, styles.teamSide]} numberOfLines={2}>{right.name}</Text>
      </View>
      <View style={styles.teamScores}>
        <Text style={[styles.teamScore, styles.teamSide]}>{score(0)}</Text>
        <View style={styles.toWinGap} />
        <Text style={[styles.teamScore, styles.teamSide]}>{score(1)}</Text>
      </View>
      {open && <View style={styles.pointsOpen}>
        {(["left", "right"] as const).map((side) => <View key={side} style={{ flex: 1 }} accessibilityLabel={`${side === "left" ? left.name : right.name} points by player`}>
          {ranking.filter((r) => r.side === side).map((r) => <View key={r.name} style={styles.teePlayer}><Text style={styles.playerName} numberOfLines={1}>{r.name}</Text><Text style={styles.statValue}>{halves(r.points)}</Text></View>)}
        </View>)}
      </View>}
      {predictOn && <WinBar left={left.winPct ?? 50} right={right.winPct ?? 50} paint={paint} />}
      {showStats && <View style={styles.teamStats}>
        {(["left", "right"] as const).map((side) => {
          const stats = teamStats(side === "left" ? left : right);
          return <View key={side} style={[styles.teamStatsSide, side === "left" && styles.teamStatsLeft]} accessibilityLabel={`${side === "left" ? left.name : right.name} team stats`}>
            {(side === "right" ? [...stats].reverse() : stats).map(([label, value]) => <View key={label} style={styles.roundStat}>
              <Text style={styles.teamStatLabel}>{label}</Text>
              <Text style={styles.roundStatValue}>{!value?.trim() || /^(?:[-\u2014\u2013?]|\?%)$/.test(value.trim()) ? (label === "PPG" ? "0.00" : "0%") : value}</Text>
            </View>)}
          </View>;
        })}
      </View>}
    </LiftedBox>
    </Pressable>
  );
}

/**
 * Win chance (Predict on): the leader's % and a thin bar split by the odds (owner 2026-12-09: 93% fills 93% of the whole
 * bar). Left team from the left edge, right team from the right edge; any tie chance is the empty track between. Also on
 * the My Trips cards and the match cards.
 */
export function WinBar({ left, right, paint, compact = false }: { left: number; right: number; paint: [TeamPaint, TeamPaint]; compact?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const fill = (pct: number) => `${Math.min(Math.max(pct, 0), 100)}%` as const;
  const leader = left > right ? "left" : right > left ? "right" : null;
  return (
    <View style={[styles.win, compact && styles.winCompact]} accessibilityRole="image" accessibilityLabel={`Win probability ${left}% to ${right}%`}>
      <Text style={[styles.winPct, compact && { fontSize: 11 }, leader === "left" && { color: paint[0].onDark }, leader === "right" && { color: paint[1].onDark }]}>{leader === "left" ? "‹ " : ""}{leader === "right" ? right : left}%{leader === "right" ? " ›" : ""}</Text>
      <View style={[styles.winBar, compact && { height: 4 }]}>
        <View style={{ width: fill(left), height: "100%", backgroundColor: paint[0].onDark }} />
        <View style={{ flex: 1 }} />
        <View style={{ width: fill(right), height: "100%", backgroundColor: paint[1].onDark }} />
      </View>
    </View>
  );
}

/** One side's round stats under a match (website RoundStats): FWY GREEN PUTTS SCORE, mirrored on the right. */
function RoundStats({ side, align }: { side?: GolfMatchSide; align: "left" | "right" }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const stats: [string, string | undefined][] = [["FWY", side?.fairwayPct], ["GREEN", side?.greenPct], ["PUTTS", side?.putts], ["SCORE", side?.score]];
  return (
    <View style={[styles.roundStats, align === "left" && styles.roundStatsLeft]} accessibilityLabel={`${side?.name ?? "Side"} round stats`}>
      {(align === "right" ? [...stats].reverse() : stats).map(([label, value]) => <View key={label} style={styles.roundStat}>
        <Text style={styles.roundStatLabel}>{label}</Text>
        {/* A dash or "?" means no number yet: the slot stays, empty. */}
        <Text style={styles.roundStatValue}>{/^(?:[-—?]|\?%)$/.test(value?.trim() ?? "") ? "" : value ?? ""}</Text>
      </View>)}
    </View>
  );
}

/** The round's matches: Match n, each side and its score, the status (tee time / THRU / final) in the middle. */
function Matches({ full, match, roundStarted, showStats, predictOn, paint, setup, onMatchSelection }: { full: GolfMatchPreview; match: GolfMatchPreview; roundStarted: boolean; showStats: boolean; predictOn: boolean; paint: [TeamPaint, TeamPaint]; setup?: Record<string, unknown>; onMatchSelection?: (round: number) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [net, setNet] = useState(false);
  const [opened, setOpened] = useState<number | null>(null);
  const scoring = matchScoring(match);
  const showNet = scoring === "Net" || (scoring === "Both" && net);
  const scored = withHoleStandings({ ...full, matches: full.matches });
  const pairings = scored.matches.filter((p) => (p.round ?? full.round) === match.round);
  const original = full.matches.filter((p) => (p.round ?? full.round) === match.round);
  const offset = competitionMatchOffset(full, match.round);
  // The two teams: the matches' own side names when every match is the same two, else the competition's two sides.
  const sideNames = pairings.map((m) => [normalizeCompetitor(m.left).name, m.right ? normalizeCompetitor(m.right).name : undefined]);
  const same = sideNames.length > 0 && !!sideNames[0][0] && !!sideNames[0][1] && sideNames.every(([l, r]) => l === sideNames[0][0] && r === sideNames[0][1]);
  const teamNames: [string, string] = same ? [sideNames[0][0]!, sideNames[0][1]!] : [match.sides[0]?.name ?? "Team A", match.sides[1]?.name ?? "Team B"];
  if (!pairings.length) return setup ? <MatchDraftLine setup={setup} match={match} onOpen={onMatchSelection ? () => onMatchSelection(match.round) : undefined} /> : <Empty text="Your matchups will show here" />;
  return (
    <View style={{ gap: 10, marginTop: 12 }}>
      {scoring === "Both" && <View style={styles.matchScoring}><GrossNetPill net={net} onNet={setNet} /></View>}
      {scoring === "Net" && <View style={styles.matchScoring}><Text style={[styles.netLabel, { fontSize: 9 }]}>NET SCORING</Text></View>}
      {pairings.map((pairing, i) => {
        const left = normalizeCompetitor(pairing.left);
        const right = pairing.right ? normalizeCompetitor(pairing.right) : undefined;
        const standing = (showNet ? pairing.net : pairing.gross) ?? null;
        const status = pairingStatus(left, right, standing, pairing.result, roundStarted);
        // Before it starts there's no leader, so no glow.
        const shown = status.kind === "tee" ? null : standing;
        const leader = shown?.leader === "left" || shown?.leader === "right" ? shown.leader : null;
        // Win chance (website GolfMatchup): the match's own numbers when it has them (gross), else from its standing.
        const holes = status.kind === "thru" ? status.holes : status.kind === "final" ? 18 : 0;
        const leftPct = !showNet && pairing.sides ? pairing.sides[0].winPct : matchWinPct(standing, holes, status.kind === "final");
        return <MatchCard key={i} number={offset + i + 1} status={status} leader={leader} paint={paint} onPress={() => setOpened(i)}
          left={{ names: left.golfers.map((g) => g.name), fallback: left.name, score: sideScore(status, shown, "left") }}
          right={{ names: right?.golfers.map((g) => g.name) ?? [], fallback: right?.name ?? "—", score: sideScore(status, shown, "right") }}
          winPct={predictOn ? leftPct : null} stats={showStats ? pairing.sides ?? [undefined, undefined] : null} />;
      })}
      {opened !== null && original[opened] && <TripMatchDetail match={full} pairing={original[opened]} number={offset + opened + 1} round={match.round}
        net={showNet} teamNames={teamNames} showStats={showStats} paint={paint} onClose={() => setOpened(null)} />}
    </View>
  );
}

type MatchCardSide = { names: string[]; fallback?: string; score: string };
/** About half the width of the centered "MATCH n" title: the leader's top line has faded out by its first letter. */
const MATCH_TITLE_HALF = 26;

/**
 * One match box (TestFlight look, website GolfMatchup compact): MATCH n on top; each side's player(s) against its edge
 * with the match score toward the middle; tee time / THRU n / F in the middle; the leader's top corner glowing in its
 * team color; then the win % bar (Predict on) and FWY GREEN PUTTS SCORE (Player Stats on).
 */
export function MatchCard({ number, status, leader, paint, left, right, winPct, stats, onPress, lifted = true }: {
  number: number; status: ReturnType<typeof pairingStatus>; leader: "left" | "right" | null; paint: [TeamPaint, TeamPaint];
  left: MatchCardSide; right: MatchCardSide; winPct: number | null; stats: [GolfMatchSide | undefined, GolfMatchSide | undefined] | null; onPress: () => void;
  /** Lifted look (project_specs.md "Lifted boxes + corner glow", owner approved 2026-11-29). false = the old flat box, kept for /dev/depth's comparison. */
  lifted?: boolean;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const body = <MatchCardBody number={number} status={status} leader={leader} paint={paint} left={left} right={right} winPct={winPct} stats={stats} />;
  if (lifted) return (
    <Pressable style={styles.matchCardLifted} accessibilityRole="button" accessibilityLabel={`Open match ${number}`} onPress={onPress}>
      <LiftedBox outline="none" topStop={MATCH_TITLE_HALF} glow={leader ? { color: paint[leader === "left" ? 0 : 1].glow, corner: leader } : null} contentStyle={styles.matchCardInside}>{body}</LiftedBox>
    </Pressable>
  );
  return (
    <Pressable style={styles.matchCard} accessibilityRole="button" accessibilityLabel={`Open match ${number}`} onPress={onPress}>
      {leader && <LinearGradient pointerEvents="none" colors={[glowOf(paint[leader === "left" ? 0 : 1].glow), "transparent"]}
        start={{ x: leader === "left" ? 0 : 1, y: 0 }} end={{ x: leader === "left" ? 0.55 : 0.45, y: 0.85 }} style={StyleSheet.absoluteFill} />}
      {body}
    </Pressable>
  );
}

function MatchCardBody({ number, status, leader, paint, left, right, winPct, stats }: {
  number: number; status: ReturnType<typeof pairingStatus>; leader: "left" | "right" | null; paint: [TeamPaint, TeamPaint];
  left: MatchCardSide; right: MatchCardSide; winPct: number | null; stats: [GolfMatchSide | undefined, GolfMatchSide | undefined] | null;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return (
    <>
      <Text style={styles.matchNumber}>MATCH {number}</Text>
      <View style={styles.matchRow}>
        <MatchCardHalf side={left} align="left" leading={leader === "left"} />
        {/* The middle value (holes / tee time / F) sits on the row's center line, level with the match score and the
            middle of the names; its small label (THRU / TEE TIME) floats just above it. */}
        <View style={styles.matchMiddle}>
          {status.kind === "final" ? <Text style={styles.matchStatus} accessibilityLabel={`Final ${status.text}`}>F</Text>
            : status.kind === "thru" ? <View><Text style={[styles.matchThru, styles.matchAbove]}>THRU</Text><Text style={styles.matchStatus}>{status.holes || " "}</Text></View>
            : <View accessibilityLabel={`Tees off ${teeTimeLabel(status.time) || "time not set"}`}>
                <Text style={[styles.matchThru, styles.matchAbove]} numberOfLines={1}>TEE TIME</Text>
                <Text style={styles.matchStatus} numberOfLines={1} adjustsFontSizeToFit>{teeTimeLabel(status.time) || "TBD"}</Text>
              </View>}
        </View>
        <MatchCardHalf side={right} align="right" leading={leader === "right"} />
      </View>
      {winPct !== null && <WinBar left={winPct} right={100 - winPct} paint={paint} compact />}
      {/* Player Stats on: the labels always show; before the match tees off they're empty. */}
      {stats && <View style={styles.matchStats}><RoundStats side={status.kind === "tee" ? undefined : stats[0]} align="left" /><RoundStats side={status.kind === "tee" ? undefined : stats[1]} align="right" /></View>}
    </>
  );
}

function MatchCardHalf({ side, align, leading }: { side: MatchCardSide; align: "left" | "right"; leading: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const names = side.names.length ? side.names : [side.fallback ?? "TBD"];
  return (
    <View style={[styles.matchHalf, align === "right" && { flexDirection: "row-reverse" }]}>
      <View style={[styles.matchNames, align === "right" && { alignItems: "flex-end" }]}>
        {names.map((n) => <Text key={n} style={[styles.matchName, align === "right" && { textAlign: "right" }, leading && styles.onGlow]} numberOfLines={names.length > 1 ? 1 : 2}>{n}</Text>)}
      </View>
      <Text style={[styles.matchScore, leading && styles.onGlow]}>{side.score}</Text>
    </View>
  );
}

/** No matches in this round yet (website MatchDraftStatus): its Match Draft and a countdown, or "No Match Draft has been set." */
function MatchDraftLine({ setup, match, onOpen }: { setup: Record<string, unknown>; match: GolfMatchPreview; onOpen?: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const draft = matchDraftStatus(setup, match.round);
  const when = draft ? new Date(draft.target).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : null;
  return <View style={{ marginHorizontal: gutter, marginTop: 14, gap: 10 }}>
    <Text style={styles.draftTitle}>Match Selection</Text>
    <MatchSelectionBoard number={match.round} course={match.course} format={match.format} when={when} target={draft?.target ?? null} onOpen={onOpen} />
  </View>;
}

function Empty({ text }: { text: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <LiftedBox style={styles.boardLifted} contentStyle={[styles.boardInside, { alignItems: "center", paddingVertical: 28 }]}><Text style={styles.muted}>{text}</Text></LiftedBox>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  scroll: { paddingBottom: 48 },
  section: { marginTop: 14 },
  day: { marginTop: 6, paddingVertical: 8 }, // your golf day sits straight on the tray, no box of its own (owner 2026-11-27)
  profile: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
  identity: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minWidth: 0 },
  name: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  username: { fontFamily: fonts.regular, fontSize: 12, color: "rgba(255,255,255,0.6)" },
  summary: { flexDirection: "row", gap: 8 },
  statLabel: { fontFamily: fonts.capsBold, fontSize: 10, letterSpacing: 0.8, color: colors.boardGold, textTransform: "uppercase" },
  statValue: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  date: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  dayCourse: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  dayMatch: { fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk },
  navRow: { flexDirection: "row", alignItems: "center", marginTop: 12, marginHorizontal: gutter, gap: 8 },
  pill: { flexDirection: "row", marginTop: 4 },
  pillTab: { flex: 1, height: 34, marginHorizontal: 2, borderRadius: radius.control, borderWidth: 1.5, borderColor: "transparent", alignItems: "center", justifyContent: "center" },
  pillTabOn: { borderColor: colors.avatarGold, backgroundColor: "rgba(220,196,149,0.08)" },
  pillText: { fontFamily: fonts.capsBold, fontSize: 15, color: "rgba(251,248,241,0.6)" },
  pillTextOn: { color: colors.avatarGold },
  dayClip: { overflow: "hidden" },
  handleRow: { position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center" },
  handle: { width: 60, height: 18, alignItems: "center", justifyContent: "center" },
  handleBar: { width: 16, height: 2, borderRadius: 1, backgroundColor: "rgba(251,248,241,0.6)" },
  switch: { flexDirection: "row", marginHorizontal: gutter, marginTop: 10, padding: 3, borderRadius: 999, borderWidth: 1, borderColor: colors.avatarRing },
  switchTab: { flex: 1, height: 30, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  switchOn: { backgroundColor: colors.goldBright },
  switchText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.boardInk },
  switchTextOn: { color: colors.maroon900 },
  rounds: { marginTop: 14, alignItems: "center", gap: 2 },
  roundPill: { minHeight: minTap, paddingHorizontal: 22, justifyContent: "center" },
  roundPillOn: {},
  roundText: { fontFamily: fonts.capsBold, fontSize: 15, color: "rgba(251,248,241,0.6)" },
  roundTextOn: { color: colors.avatarGold, textShadowColor: "rgba(220,196,149,0.25)", textShadowRadius: 8, textShadowOffset: { width: 0, height: 0 } },
  roundCourse: { marginTop: 6, fontFamily: fonts.semibold, fontSize: 15, color: colors.cream, textAlign: "center", paddingHorizontal: gutter },
  roundFormat: { fontFamily: fonts.regular, fontSize: 13, color: colors.avatarGold },
  notice: { marginHorizontal: gutter, marginTop: 12, padding: 12, borderRadius: radius.control, backgroundColor: colors.inviteFill, borderWidth: 1, borderColor: colors.avatarRing },
  noticeTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  noticeText: { fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk },
  row: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  headRow: { borderTopWidth: 0, paddingVertical: 4 },
  colLabel: { fontFamily: fonts.capsBold, fontSize: 10, letterSpacing: 0.8, color: colors.boardGold },
  pos: { width: 30 },
  num: { width: 38, textAlign: "center" },
  num2: { width: 38, textAlign: "center", fontFamily: fonts.bold, fontSize: 14, color: colors.cream, fontVariant: ["tabular-nums"] },
  rank: { fontFamily: fonts.bold, fontSize: 13, color: colors.avatarGold },
  player: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 },
  playerName: { fontFamily: fonts.bold, fontSize: 14, color: colors.white },
  muted: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.boardInk },
  cardTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  teeRow: { flexDirection: "row", gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  teeTime: { width: 84, fontFamily: fonts.bold, fontSize: 14, color: colors.avatarGold },
  teePlayer: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  teamBoxLifted: { marginHorizontal: gutter, marginTop: 12 },
  boardLifted: { marginHorizontal: gutter, marginTop: 12 },
  boardInside: { padding: 12 },
  teamSide: { flex: 1, textAlign: "center" },
  teamName: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 21, color: colors.cream, textAlign: "center", textShadowColor: "rgba(0,0,0,0.35)", textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } },
  teamScore: { fontFamily: fonts.bold, fontSize: 32, color: colors.cream, fontVariant: ["tabular-nums"] },
  toWin: { marginTop: -2, fontFamily: fonts.bold, fontSize: 16, color: colors.tripGold },
  // Match box (website .matchBoardRow .boardBox): gold edge, 16 radius, maroon a touch lighter than the page.
  matchCard: { marginHorizontal: gutter, paddingTop: 5, paddingBottom: 10, borderRadius: 16, borderWidth: 1, borderColor: colors.tripBorder, backgroundColor: "#2d0a09", overflow: "hidden" },
  matchCardLifted: { marginHorizontal: gutter },
  matchCardInside: { paddingTop: 5, paddingBottom: 10 },
  matchNumber: { alignSelf: "center", fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.6, color: colors.tripGold },
  matchRow: { flexDirection: "row", alignItems: "center", minHeight: 41, paddingHorizontal: 10 },
  matchHalf: { flex: 1, flexDirection: "row", alignItems: "center", gap: 6, minWidth: 0 },
  // Nudged down 2px: with their tight lineHeight the names sat a touch above the match score / middle value.
  matchNames: { flex: 1, minWidth: 0, gap: 1, transform: [{ translateY: 2 }] },
  matchName: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 17, color: colors.white },
  matchScore: { fontFamily: fonts.bold, fontSize: 14, color: colors.white },
  onGlow: { color: colors.cream, textShadowColor: "rgba(36,0,1,0.8)", textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } },
  matchMiddle: { width: 64, alignItems: "center", justifyContent: "center" },
  matchAbove: { position: "absolute", bottom: "100%", left: -12, right: -12, marginBottom: 1, textAlign: "center" },
  matchThru: { fontFamily: fonts.capsBold, fontSize: 9, letterSpacing: 1, color: colors.white },
  matchStatus: { fontFamily: fonts.bold, fontSize: 14, color: colors.white },
  winCompact: { paddingTop: 0, paddingBottom: 6, gap: 3, borderBottomWidth: 0 },
  matchStats: { flexDirection: "row", marginHorizontal: 14, marginTop: 1 },
  roundStats: { flex: 1, flexDirection: "row", justifyContent: "space-around" },
  roundStatsLeft: { paddingRight: 8, marginRight: 8, borderRightWidth: 1, borderRightColor: "rgba(201,168,110,0.5)" },
  // Label and number as tight as a pair of names on the match box (their gap 1).
  roundStat: { alignItems: "center", gap: 1, minWidth: 0 },
  roundStatLabel: { fontFamily: fonts.capsBold, fontSize: 9, letterSpacing: 1.1, color: colors.tripLabel },
  roundStatValue: { fontFamily: fonts.bold, fontSize: 14, minHeight: 17, color: colors.tripInk },
  // 16px under the Team / Indi pills (owner 2026-12-01).
  leaderboard: { marginHorizontal: gutter, marginTop: 16, paddingBottom: 5 },
  lbScoring: { alignSelf: "flex-end", alignItems: "center", marginBottom: 6 },
  netLabel: { fontFamily: fonts.capsBold, fontSize: 12, letterSpacing: 1, color: colors.avatarGold },
  // Labels sit 6px above the line (owner 2026-12-01).
  lbHead: { flexDirection: "row", alignItems: "flex-end", gap: 8, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.3)" },
  lbCol: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.6, color: "rgba(255,255,255,0.6)", textAlign: "center" },
  lbPos: { width: 30, textAlign: "center" },
  lbNum: { width: 34, textAlign: "center" },
  lbHcp: { width: 28, textAlign: "center" },
  lbSkins: { width: 42, textAlign: "center" },
  lbRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 14 },
  pairRecord: { width: 52, textAlign: "center" },
  pairAvatars: { flexDirection: "row", width: 38 },
  pairAvatarBack: { marginLeft: -10 },
  pairRounds: { paddingLeft: 38, paddingBottom: 10, gap: 2 },
  lbRank: { fontFamily: fonts.bold, fontSize: 13, color: colors.avatarGold },
  lbName: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 19, color: colors.white },
  lbUser: { fontFamily: fonts.regular, fontSize: 12, color: "rgba(255,255,255,0.6)" },
  lbValue: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white, fontVariant: ["tabular-nums"] },
  slider: { flexDirection: "row", width: 132, padding: 2, borderRadius: 12, borderWidth: 1, borderColor: "rgba(201,168,110,0.6)", backgroundColor: colors.maroon900 },
  sliderTab: { flex: 1, minHeight: 26, borderRadius: 9, borderWidth: 1, borderColor: "transparent", alignItems: "center", justifyContent: "center" },
  sliderTabOn: { borderColor: "rgba(220,196,149,0.8)", backgroundColor: "rgba(220,196,149,0.1)" },
  sliderText: { fontFamily: fonts.capsBold, fontSize: 11, color: "rgba(251,248,241,0.6)" },
  sliderTextOn: { color: colors.cream },
  matchScoring: { marginHorizontal: gutter, alignItems: "flex-start" },
  pillSwitch: { flexDirection: "row", padding: 1, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" },
  pillSwitchTab: { minHeight: 26, paddingHorizontal: 12, borderRadius: 999, justifyContent: "center" },
  pillSwitchOn: { backgroundColor: colors.cream },
  pillSwitchText: { fontFamily: fonts.capsBold, fontSize: 10, letterSpacing: 0.6, color: "rgba(255,255,255,0.7)" },
  pillSwitchTextOn: { color: colors.maroon900 },
  boardTabs: { flexDirection: "row", gap: 8, marginHorizontal: gutter, marginTop: 12 },
  boardTab: { flex: 1, height: 34, borderRadius: radius.control, borderWidth: 1.5, borderColor: "rgba(220,196,149,0.25)", alignItems: "center", justifyContent: "center" },
  cardCell: { flex: 1, alignItems: "center", gap: 2 },
  cardHole: { fontFamily: fonts.capsSemibold, fontSize: 10, color: colors.boardGold },
  cardPar: { fontFamily: fonts.regular, fontSize: 12, color: colors.boardInk },
  cardScore: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream, minHeight: 20 },
  matchResult: { fontFamily: fonts.bold, fontSize: 14, color: colors.goldBright },
  // 1pt wider than the screen on each side, so the straight side lines sit just off screen: only the bottom line and its
  // curves up into the screen edges show (owner 2026-11-27).
  tray: { marginHorizontal: -1, paddingTop: 6, paddingBottom: 20, paddingHorizontal: gutter + 1, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, borderWidth: 1, borderTopWidth: 0, borderColor: "rgba(201,168,110,0.45)", overflow: "hidden" },
  // Team names centered on the TO WIN block; the scores sit in their own row underneath.
  teamTop: { flexDirection: "row", alignItems: "center", paddingTop: 10, paddingHorizontal: 14 },
  teamScores: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingBottom: 4 },
  toWinGap: { width: 80 },
  toWinBox: { width: 80, alignItems: "center" },
  toWinLabel: { fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.1, color: colors.tripLabel },
  pointsOpen: { flexDirection: "row", gap: 12, paddingHorizontal: 14, paddingBottom: 8 },
  win: { alignItems: "center", gap: 6, paddingHorizontal: 14, paddingTop: 8, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: "rgba(201,168,110,0.35)", marginHorizontal: 14 },
  winPct: { fontFamily: fonts.bold, fontSize: 13, color: colors.white },
  winBar: { width: "100%", height: 5, borderRadius: 5, flexDirection: "row", overflow: "hidden", backgroundColor: "rgba(255,255,255,0.12)" },
  teamStats: { flexDirection: "row", paddingTop: 4, paddingBottom: 12, paddingHorizontal: 14 },
  teamStatsSide: { flex: 1, flexDirection: "row", justifyContent: "space-around" },
  teamStatsLeft: { borderRightWidth: 1, borderRightColor: "rgba(201,168,110,0.35)" },
  teamStatLabel: { fontFamily: fonts.capsBold, fontSize: 11, letterSpacing: 1.4, color: "rgba(255,255,255,0.6)" },
  draftLine: { marginHorizontal: gutter, marginTop: 14, paddingVertical: 24, gap: 8, alignItems: "center", borderTopWidth: 1, borderTopColor: "rgba(220,196,149,0.33)" },
  draftTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream, textAlign: "center" },
  draftSub: { fontFamily: fonts.capsSemibold, fontSize: 14, color: colors.avatarGold, textAlign: "center" },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
