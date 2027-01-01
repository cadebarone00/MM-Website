import { playerBoardStats, teamPuttsPerGreen } from "@/lib/platform/teamCardStats";
import { createContext, Fragment, useContext, useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { AppState, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { useTripLive } from "~/lib/tripLive.ts";
import { checkEveryMs } from "@/lib/platform/liveSignals";
import { SafeAreaView } from "react-native-safe-area-context";
import { SlideUp } from "~/components/SlideUp.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";
import { LinearGradient } from "expo-linear-gradient";
import { SymbolView } from "expo-symbols";
import { GlassBacking, useGlass } from "~/components/Glass.tsx";
import { GlassSegments } from "./GlassSegments.tsx";
import type { Market, TeamStrokesSetup, TripMatch } from "@/lib/platform/predictBets";
import { byStrokes, teamWinOf, toParLabel } from "@/lib/platform/teamWin";
import { halves } from "@/lib/platform/bigBoard";
import { roundStatsOn } from "@/lib/platform/tripHome";
import { matchDraftRounds, type MatchDraftRound } from "@/lib/platform/matchDraft";
import { plannedMatchBoxes } from "@/lib/platform/plannedMatchBoxes";
import { competitionMatchOffset } from "@/lib/platform/competitionMatchNumber";
import { resolveGolfFormat } from "@/lib/platform/formats";
import { preTripOrder, rankLeaderboard } from "@/lib/platform/golfLeaderboardOrder";
import { holesDone, pairingStatus, playerPoints, parColor, parLabel, roundDay, teeMinutes, teeSheet, teeTimeLabel, thruStartMark } from "@/lib/platform/golfTab";
import { formatToPar, minusSign } from "~/lib/playBoxLook.ts";
import { plannedRounds, type GolfTripDraft } from "@/lib/platform/golfTripDraft";
import { golfSections, type CompetitionStructure, type GolfTripSection } from "@/lib/platform/golfTripNavigation";
import { matchScoring, normalizeCompetitor, type GolfMatchPairing, type GolfMatchPreview, type GolfMatchSide } from "@/lib/platform/golfTripPreviewFixture";
import { roundTeamNames } from "@/lib/platform/matchTeamNames";
import { standingsFormat as describeStandingsFormat } from "@/lib/platform/historicalTripStandings";
import { withHoleStandings } from "@/lib/platform/matchCenter";
import { shownUsername } from "@/lib/platform/playerUsername";
import { dayTeamPoints, teamPoints, toWinOf } from "@/lib/platform/teamPoints";
import { engineTeamStrokes, teamStrokesLabel, type TeamStrokesShown } from "@/lib/platform/tripResults/preview";
import { sitOutCounts, sitOutLine } from "@/lib/platform/tripResults/sitOuts";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import { roundFormatLine } from "@/lib/platform/tripTeeSheet";
import { Avatar } from "~/components/Avatar.tsx";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { GoldBox } from "./GoldBox.tsx";
import { MatchSelectionCard } from "./TripHomeDrafts.tsx";
import { TripPlayerCard, TripPlayerLive, setPlayerCardMatchSheet } from "./TripPlayerCard.tsx";
import { TripGames, type TripGamesContext } from "./TripGames.tsx";
import { sideGameOnRound, sideGamesOn } from "@/lib/platform/tripSideGames";
import { TripMatchDetail } from "./TripMatchDetail.tsx";
import { matchBoxSummary, matchBoxView, type MatchBoxView } from "@/lib/platform/matchBoxView";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { MATCH_COMMENT_FACES, commentCountLabel, matchCommentSummary, shortCount, type MatchCommentSummary } from "@/lib/platform/matchComments";
import { useMatchComments } from "~/lib/useMatchComments.ts";
import { matchSideStats, type MatchSideStats } from "@/lib/platform/matchSideStats";
import { glowOf, teamPaint, type TeamPaint } from "./teamPaint.ts";
import { TripPredict } from "./TripPredict.tsx";
import { TripStats, type TripStatsView } from "./TripStats.tsx";
import { CountingScoresCard, useTeamStrokes, useCountingRounds, type CountingRoundView } from "./CountingScoresCard.tsx";
import { pairName, pairsModeOf, type PairRow, type PairsMode } from "@/lib/platform/pairsStandings";
import { apiRaw } from "~/lib/api.ts";
import { teamProjected, winLineLabel, winLineValue, winLinesByName } from "@/lib/platform/predictWinOdds";
import { usePredictMoney } from "~/lib/predictMoney.ts";
import { countOf, isCountingScores, type RoundCompSettings } from "@/lib/platform/roundCompetition";
import { useTripScroll } from "~/lib/tripScroll.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap, radius, withAlpha } from "~/lib/theme.ts";
import { Button } from "~/components/Button.tsx";
import { useStoryShare } from "~/components/share/useStoryShare.tsx";
import { SHARE_ICON } from "~/lib/shareLink.ts";
import { firstName, matchWinner, scoreWinner } from "~/lib/storySticker.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

type Slot = GolfTripSection | "Predict";

/**
 * The trip's Golf tab (project_specs.md Golf Trips part 2d, slice 1a): the golf-day board, the section pill (Board ·
 * Games · Stats · Predict), Team / Indi, round pills, the leaderboard or tee sheet, team points and the round's matches.
 * Everything is worked out by the website's shared lib/ code. Match details, player and team cards: slice 1b; Games,
 * Stats and Predict (Predict's wallet on the account): slice 2.
 */
export function TripGolf({ tripName, match: source, schedule, structure, viewerName, roundLive, playerStats, predict, games, notice, spectator = false, watching = false, tripStats, setup, basis, sample = false, onMatchSelection, selectionRounds, predictMatches, predictTeamStrokes, countingRounds, openBet, teams = null, manager = false, onCompSettings, bottomPad = 0 }: {
  /** Room under the last box for the tucked scorecard bar: the list itself runs to the bottom of the screen (owner 2026-12-31). */ bottomPad?: number;
  /** The trip's name (Predict's bet screen names a whole-trip bet by it). */
  tripName?: string;
  /** With `spectator`: Balata Live's watch screen (owner 2026-12-22) — the normal section pill with only Board and Stats, then Team / Indi. */
  watching?: boolean;
  /** An imported past trip's Counting Scores rounds (a live trip loads its own from the server). */
  countingRounds?: CountingRoundView[];
  /** A tapped Predict notification: open Predict on this bet. */
  openBet?: { key: string; outcome: number } | null;
  match: GolfMatchPreview; schedule: GolfTripDraft; structure: CompetitionStructure; viewerName: string | null; roundLive: boolean;
  /** Organizer or co-organizer: can clear a wrong Longest Drive / Closest to the Pin distance on Games. */ manager?: boolean;
  /** Organizer or co-organizer (owner 2026-12-31): the gear by the round's course and format opens the competition settings. */
  onCompSettings?: () => void;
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
  onMatchSelection?: (round: number, mock?: boolean) => void;
  selectionRounds?: number[];
  /** Each team's players (Home's team roster), for the team board's points pop-up (owner 2026-12-13). */
  teams?: TeamRoster[] | null;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const predictOn = predict.on && !spectator && !!games;
  // The server's saved Predict odds (owner 2026-12-21), only with Predict on: the Indi board's win % (unless Individual
  // Winner is switched off) and the team box's PROJECTED (each team's average final points).
  const oddsMarkets = useWinMarkets(predictOn && !sample ? games!.tripId : null);
  const winMarkets = predict.off.includes("individualWinner") ? null : oddsMarkets;
  const projectedTotal = useMemo(() => teamPoints(source)?.available ?? null, [source]);
  const projectedFinal = useMemo(() => oddsMarkets ? teamProjected(oddsMarkets, projectedTotal) : null, [oddsMarkets, projectedTotal]);
  const paint = useMemo(() => teamPaint(setup), [setup]);
  const glass = useGlass();
  const tripScroll = useTripScroll(); // tucks the trip header away while scrolling down
  const noComp = !structure.individual && !structure.team;
  const teamOnly = structure.team && !structure.individual;
  const both = structure.individual && structure.team;
  const sections = golfSections(structure, true).filter((s) => !(teamOnly && s.id === "Overview") && !(spectator && s.id === "Games")).map((s) => s.id === "Competition" || (watching && s.id === "Overview") ? { ...s, label: "Board" } : s);
  const slots: { id: Slot; label: string }[] = [...sections, ...(predictOn && !noComp ? [{ id: "Predict" as const, label: "Predict" }] : [])];
  const pillTabs = slots.filter(({ id }) => !(both && id === "Competition"));
  // Which section is open (Board / Games / Stats / Predict) and, on Board, which leaderboard (Team or Indi) are kept apart:
  // coming back to Board from another section always opens the team board when the trip has teams.
  const homeBoard: "Competition" | "Overview" = structure.team ? "Competition" : "Overview";
  const [area, setArea] = useState<"Board" | "Games" | "Stats" | "Predict">("Board");
  // A tapped Predict notification opens Predict (on that bet).
  useEffect(() => { if (openBet && predictOn) setArea("Predict"); }, [openBet, predictOn]);
  // A win line tapped on the Indi leaderboard: Predict opens on that pick. Forgotten on leaving Predict, so the next tap opens again.
  const [pickedBet, setPickedBet] = useState<{ key: string; outcome: number } | null>(null);
  useEffect(() => { if (area !== "Predict") setPickedBet(null); }, [area]);
  const [board, setBoard] = useState<"Competition" | "Overview">(homeBoard);
  const active: Slot = area === "Board" ? board : area;
  const boardActive = area === "Board";
  const openSection = (id: Slot) => {
    if (id === "Overview" || id === "Competition") { if (area !== "Board") setBoard(homeBoard); else if (!both) setBoard(id); setArea("Board"); }
    else setArea(id as "Games" | "Stats" | "Predict");
  };

  // Rounds: a pill per round; an earlier round shows its own saved standings and matches.
  const rounds = useMemo(() => plannedRounds(schedule), [schedule]);
  const configuredMatches = useMemo(() => setup ? matchDraftRounds(setup, rounds.map((r) => ({
    ...r, course: schedule[`round${r.number}Course`] || "", format: schedule[`round${r.number}Format`],
  })), source.leaderboard.length).filter((r) => !r.groups) : [], [setup, rounds, schedule, source.leaderboard.length]);
  // Today's points (owner 2026-12-21): the rounds on the same day as the round being played now.
  const todayRounds = useMemo(() => {
    const day = rounds.find((r) => r.number === source.round)?.dayNumber;
    return day === undefined ? undefined : rounds.filter((r) => r.dayNumber === day).map((r) => r.number);
  }, [rounds, source.round]);
  // Team's line under the course = the team format set for that round in Trip Settings → Team Competition (owner 2026-12-01).
  const slotKeys = useMemo(() => setup && basis ? new Map(tripSchedule(setup, basis).slots.map((slot) => [slot.number, slot.key])) : null, [setup, basis]);
  // Each round's date and its first tee time (Settings > Golf), for the dates on Predict's bet pages (owner 2026-12-22).
  const roundStarts = useMemo(() => rounds.map((r) => {
    const key = slotKeys?.get(r.number), times = key ? ((setup?.teeTimes ?? {}) as Record<string, string[]>)[key] ?? [] : [];
    const tee = times.map(teeTimeLabel).filter(Boolean).sort((a, b) => teeMinutes(a) - teeMinutes(b))[0] ?? "";
    return { date: r.date, tee };
  }), [rounds, slotKeys, setup]);
  const teamFormatOf = (round: number) => {
    const key = slotKeys?.get(round);
    // Team and Indi together read "Fourball & Stroke Play" here (owner 2026-12-31: no dot).
    return key && setup ? roundFormatLine(setup, key)?.replace(" · ", " & ") ?? null : null;
  };
  // A round's competition settings (null when it's left out): Games leaves out games that clash with it (owner 2026-12-10).
  const roundComp = (round: number) => {
    const key = slotKeys?.get(round);
    if (!key || (setup?.compRounds as Record<string, boolean> | undefined)?.[key] === false) return null;
    return (setup?.compFormats as Record<string, RoundCompSettings> | undefined)?.[key] ?? null;
  };
  const [chosenRound, setChosenRound] = useState<number | null>(null);
  // The team board's open pop-up (owner 2026-12-24): the page grows to this length so you can scroll down to its end.
  const [popupRoom, setPopupRoom] = useState(0);
  const selected = rounds.find((r) => r.number === chosenRound) ?? rounds.find((r) => r.number === source.round);
  const match = useMemo(() => {
    if (!selected || selected.number === source.round) return source;
    const snapshot = source.roundStandings?.find((row) => row.round === selected.number);
    return { ...source, round: selected.number, roundDate: selected.date, course: schedule[`round${selected.number}Course`] || "Course TBD",
      format: schedule[`round${selected.number}Format`] || snapshot?.format || "Format not set", formatDef: undefined,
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
  // Pairs by Total strokes uses the pairs leaderboard (below), not the 2-team strokes box.
  const strokesWin = setup && byStrokes(teamWinOf(setup)) && (setup.localCompetitionType as { team?: string | null } | undefined)?.team !== "Pairs" ? teamWinOf(setup) : null;
  // The engine's team totals when the board has them (every screen the same numbers); else the server's /team-strokes.
  const engineStrokes = strokesWin ? engineTeamStrokes(source, strokesWin) : null;
  const teamStrokes = useTeamStrokes(strokesWin && !engineStrokes && !sample && games ? games.tripId : null);
  // Pairs (owner 2026-12-08): a pairs leaderboard (match play points or score) instead of the 2-team box and matches.
  const isPairs = (setup?.localCompetitionType as { team?: string | null } | undefined)?.team === "Pairs";
  // The organizer's (and co-organizers') way into the competition settings from the team board (owner 2026-12-31).
  const compGear = manager && !!onCompSettings && !sample;
  const pairs = usePairsStandings(isPairs && !sample && games ? games.tripId : null);
  // Pairs Matches (owner 2026-12-16): pairs aren't teams, so both sides of a match box are our neutral gold.
  const pairsPaint = useMemo((): [TeamPaint, TeamPaint] => { const gold = teamPaint(undefined)[0]; return [gold, gold]; }, []);
  const pairsByScore = isPairs && (pairs?.mode ?? pairsModeOf(setup)) === "score";
  // Stats on / off per round (owner 2026-12-09): the shown round's putts / fairways / greens only when it has stats.
  const statsHere = playerStats && roundStatsOn(setup, match.round);
  const countingHere = countingSettings(match.round) ?? (countingRounds?.some((r) => r.round === match.round) ? { count: countingRounds.find((r) => r.round === match.round)!.count } : null);
  const { label: standingsLabel, sharedBall } = describeStandingsFormat(source.format);
  const standingsRound = source.roundStandings?.find((row) => row.round === source.round)?.standingsRound ?? source.round;
  const leaderboardMatch = sharedBall && standingsRound !== source.round
    ? { ...source, round: standingsRound, format: schedule[`round${standingsRound}Format`] ?? source.format, formatDef: undefined } : source;

  return (
    <PastTrip.Provider value={spectator}>
    <ScrollView onScroll={tripScroll} scrollEventThrottle={16} scrollIndicatorInsets={{ bottom: bottomPad }} contentContainerStyle={[styles.scroll, bottomPad > 0 && { paddingBottom: 48 + bottomPad }, popupRoom > 0 && { minHeight: popupRoom }]}>
      {/* Board · Games · Stats · Predict (owner 2026-12-14): a slider only, like Team / Indi; the golf day moved to Home → My Performance. */}
      {(!spectator || watching) && <GlassSegments label="Golf sections" style={styles.boardTabs} value={(pillTabs.find(({ id }) => id === "Overview" || id === "Competition" ? boardActive : id === area)?.id ?? pillTabs[0]?.id) as Slot}
        onPress={openSection} items={pillTabs.map(({ id, label }) => ({ id, text: label }))} />}
      {notice && <View style={styles.notice} accessibilityRole="summary"><Text style={styles.noticeText}>{notice}</Text></View>}

      {/* Team / Indi: two even pills reaching the 16px gutter (owner 2026-11-29), the chosen one gold like the Board / Predict pills. */}
      {/* Team / Indi (owner 2026-12-13): the same glass segmented control as the section pill above. */}
      {both && boardActive && (!spectator || watching) && <GlassSegments role="radio" label="Leaderboard type" style={styles.boardTabs} value={active as "Competition" | "Overview"} onPress={setBoard}
        items={[{ id: "Competition", text: "Team" }, { id: "Overview", text: "Indi" }]} />}
      {/* A past trip (owner 2026-12-14): one pill only — Team · Indi · Stats — with no Board / Stats pill above it. */}
      {spectator && !watching && <GlassSegments role="radio" label="Leaderboard type" style={styles.boardTabs} value={(area === "Stats" ? "Stats" : active) as "Competition" | "Overview" | "Stats"}
        onPress={(id) => { if (id === "Stats") setArea("Stats"); else { setBoard(id); setArea("Board"); } }}
        items={[...(structure.team ? [{ id: "Competition" as const, text: "Team" }] : []), ...(structure.individual || noComp ? [{ id: "Overview" as const, text: "Indi" }] : []),
          ...(sections.some((x) => x.id === "Stats") ? [{ id: "Stats" as const, text: "Stats" }] : [])]} />}

      {active === "Competition" && isPairs && <PairsLeaderboard standings={pairs} avatarOf={(name) => source.leaderboard.find((e) => e.golfer.name === name)?.golfer.avatarUrl ?? null} />}
      {active === "Competition" && structure.team && !isPairs && <TeamSummary onPopupRoom={setPopupRoom} match={match} all={source} teams={teams} predictOn={predictOn} showStats={statsHere} paint={paint} extra={hasCounting && !source.teamResult ? countingPoints : undefined} strokes={strokesWin ? engineStrokes ?? teamStrokes ?? { win: strokesWin, total: [null, null] } : undefined} todayRounds={todayRounds} projectedFinal={projectedFinal} retain={setup?.teamTieBreaker === "retain"} />}
      {/* Pairs (owner 2026-12-16): the leaderboard on top, then Matches: the same round slider, course and format as 2 Teams. */}
      {active === "Competition" && isPairs && rounds.length > 0 && <Text style={styles.pairsMatchesTitle} accessibilityRole="header">{pairsByScore ? "Groups" : "Matches"}</Text>}
      {active === "Competition" && rounds.length > 0 && <View style={styles.rounds}>
        {/* Rounds (owner 2026-12-13): the same glass selection as Board · Games · Stats · Predict, in our rounded rectangle. */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: gutter }}>
          <GlassSegments bare fit corner={radius.control} label="Rounds" style={styles.roundRow} value={String(match.round)} onPress={(id) => setChosenRound(Number(id))}
            items={rounds.map((r) => ({ id: String(r.number), text: `Round ${r.number}` }))} />
        </ScrollView>
        {/* The course and format stay centred; the organizer's gear sits at the right edge and moves nothing (owner 2026-12-31). */}
        <View style={styles.roundInfo}>
          <Text style={[styles.roundCourse, compGear && styles.roundInfoWithGear]} numberOfLines={1}>{courseDisplayName(schedule[`round${match.round}Course`] || match.course) || "Course TBD"}</Text>
          <Text style={styles.roundFormat}>{teamFormatOf(match.round) || schedule[`round${match.round}Format`] || match.format || "Format not set"}</Text>
          {compGear && <Pressable accessibilityRole="button" accessibilityLabel="Competition settings" onPress={onCompSettings} hitSlop={8} style={styles.roundGear}>
            <SymbolView name="gearshape.fill" size={20} tintColor={colors.tripGold} />
          </Pressable>}
        </View>
      </View>}

      {active === "Overview" && !noComp && !teamOnly && sharedBall && <View style={styles.notice} accessibilityRole="summary">
        <Text style={styles.noticeTitle}>Standings after Round {standingsRound}</Text>
        <Text style={styles.noticeText}>{standingsLabel} being played in Round {source.round}</Text>
      </View>}

      {/* No competition and scores aren't kept in the app (Settings → In-app scoring off): nothing under the board (website). */}
      {active === "Overview" && (teamOnly ? <TeeSheet match={match} /> : noComp && setup?.inAppScoring === false ? null : <Leaderboard match={leaderboardMatch} byToday={noComp} tripStats={tripStats} showStats={statsHere} sample={sample} winMarkets={winMarkets} onPredict={predictOn ? (bet) => { setPickedBet(bet); setArea("Predict"); } : undefined} />)}
      {active === "Competition" && !isPairs && countingHere && <CountingScoresCard view={counting.find((r) => r.round === match.round) ?? null} teamNames={[source.sides[0].name, source.sides[1].name]} count={countOf(countingHere)} />}
      {active === "Competition" && pairsByScore && <PairsGroups setup={setup} slotKey={slotKeys?.get(match.round) ?? null} round={match.round} standings={pairs} />}
      {active === "Competition" && (isPairs ? !pairsByScore : !countingHere) && <Matches configured={isPairs || spectator ? [] : configuredMatches} pairs={isPairs} full={source} match={match} course={schedule[`round${match.round}Course`] || match.course || null} format={teamFormatOf(match.round) || schedule[`round${match.round}Format`] || match.format || null} roundStarted={roundLive && match.round === source.round} showStats={statsHere} predictOn={predictOn} paint={isPairs ? pairsPaint : paint} setup={setup} onMatchSelection={selectionRounds?.includes(match.round) ? onMatchSelection : undefined} />}
      {active === "Games" && games && <View style={styles.section}><TripGames match={source} saved={games} roundLive={roundLive} manager={manager} sideGames={sideGamesOn(setup)} sideOnRound={(n, kind) => sideGameOnRound(setup, kind, slotKeys?.get(n) ?? null)}
        rounds={rounds.map((r) => ({ number: r.number, date: r.date, course: schedule[`round${r.number}Course`] || undefined, comp: roundComp(r.number) }))} /></View>}
      {/* Live trips have no recorded-round stats yet (same as the website); imported trips bring theirs in part 2g. */}
      {active === "Stats" && <View style={styles.section}><TripStats stats={tripStats} /></View>}
      {active === "Predict" && games && <View style={styles.section}><TripPredict tripId={games.tripId} tripName={tripName} match={source} structure={structure} off={predict.off} sample={sample} saved={predictMatches ?? null} teamStrokes={predictTeamStrokes ?? null} me={viewerName} openBet={pickedBet ?? openBet ?? null} teamColors={[paint[0].onDark, paint[1].onDark]} roundDays={rounds.map((r) => r.dayNumber)} roundStarts={roundStarts} /></View>}
    </ScrollView>
    </PastTrip.Provider>
  );
}

/** The THRU column already says it (owner 2026-12-20): "Thru 12" → "12" (F stays F). */
const holesThru = (thru: string) => thru.replace(/^Thru\s*/i, "");

/**
 * Individual leaderboard: POS · player · (HCP when net), then three fixed columns on the right: TOT / PTS · THRU · TDY, best
 * first; Gross / Net when both count. Owner 2026-12-24: TOT = every round so far, to par. THRU = holes played in the round
 * being played (5, 17); once that round is finished it shows the round's score (75). TDY = that round to par (+3). A new
 * round starts THRU and TDY over. Skins is not a column: it lives on the player's round sheet, under Games.
 */
function Leaderboard({ match, byToday, tripStats, showStats, sample, winMarkets = null, onPredict }: { match: GolfMatchPreview; byToday: boolean; tripStats?: TripStatsView; showStats: boolean; sample: boolean; winMarkets?: Market[] | null;
  /** The win line under a name is a Predict line (owner 2026-12-24): tapping it opens that player's Individual Winner pick in Predict. */ onPredict?: (bet: { key: string; outcome: number }) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [net, setNet] = useState(false);
  const stableford = resolveGolfFormat(match.formatDef?.key ?? match.format).scoringMethod === "stableford";
  const scoring = matchScoring(match);
  const showNet = scoring === "Net" || (scoring === "Both" && net);
  const ranked = rankLeaderboard(match.leaderboard, { net: showNet, stableford, today: byToday });
  const winLines = useMemo(() => winLinesByName(winMarkets ?? [], showNet ? "net" : "gross"), [winMarkets, showNet]);
  const [money] = usePredictMoney(); // % or × : the same choice as the Predict screen
  // Before anyone has a score (owner 2026-12-01): POS 1–n, TOT E (0 points for Stableford), THRU and TDY blank.
  // Their order then (owner 2026-12-30): best chance to win on top; Predict off (no odds) = A to Z by last name. The
  // first score of the trip switches the board to score order.
  const fresh = ranked.every((r) => r.position === "—");
  const rows = fresh ? preTripOrder(match.leaderboard, new Map([...winLines].map(([name, line]) => [name, line.chance] as const))).map((r, i) => ({ ...r, position: String(i + 1) })) : ranked;
  const [picked, setPicked] = useState<string | null>(null);
  // A finished round's THRU is its score: the strokes on the card, or net (par plus the net score to par) when net shows.
  const holeCount = match.par.length || 18;
  const parTotal = match.par.length ? match.par.reduce((a, b) => a + b, 0) : null;
  const roundScore = (holes: (number | null)[], toPar: string): string | null => {
    const played = holes.filter((h): h is number => typeof h === "number");
    if (played.length < holeCount) return null; // still playing, or marked final with holes missing (picked up): no score to show
    const gross = played.reduce((a, b) => a + b, 0);
    if (!showNet || parTotal === null) return String(gross);
    const net = /^e$/i.test(toPar.trim()) ? 0 : Number(toPar.replace("−", "-"));
    return Number.isFinite(net) ? String(parTotal + net) : String(gross);
  };
  const card = rows.find((r) => r.golfer.name === picked);
  if (!rows.length) return <Empty text="Your leaderboard and round scores will show here" />;
  // TestFlight look (website GolfTripLeaderboard, no player dividers): straight on the page, gold places, Spectral names,
  // one line under the column labels; under par red, E gold. Gross / Net sits over the score columns.
  const scoreCols = 3;
  return (
    <View style={styles.leaderboard}>
      {scoring !== "Gross" && <View style={[styles.lbScoring, { width: scoreCols * 34 + (scoreCols - 1) * 8 + 24 }]}>
        {scoring === "Net" ? <Text style={styles.netLabel}>NET SCORING</Text> : <GrossNetSlider net={net} onNet={setNet} />}
      </View>}
      <View style={styles.lbHead} accessibilityElementsHidden>
        <Text style={[styles.lbCol, styles.lbPos]}>POS</Text><Text style={[styles.lbCol, { flex: 1, textAlign: "left", paddingLeft: 38 }]}>PLAYER</Text>
        {showNet && <Text style={[styles.lbCol, styles.lbHcp]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>HCP</Text>}
        <Text style={[styles.lbCol, styles.lbNum]}>{stableford ? "PTS" : "TOT"}</Text>
        <Text style={[styles.lbCol, styles.lbNum, styles.lbThruHead]} numberOfLines={1}>THRU</Text><Text style={[styles.lbCol, styles.lbNum]}>TDY</Text>
      </View>
      {rows.map(({ position, golfer, total, thru, today, netTotal, netToday, pointsTotal, pointsToday, inContention, holes, startHole, current }, rowIndex) => {
        const tot = fresh ? (stableford ? "0" : "E") : stableford ? (pointsTotal !== undefined ? `${pointsTotal}` : total) : parLabel(showNet ? netTotal : total);
        // Owner 2027-01-01: the row follows the PLAYER's own round (`current`, from the results engine). TDY is the round
        // being played, never the calendar day. THRU is never blank: their tee time ("7:49 AM", or -:-- with none set)
        // until hole 1 is in, then the holes done, then the round's score. TDY is E until hole 1 is in.
        const waiting = !!current && current.holes === 0;
        const tdy = waiting ? (stableford ? "0" : "E") : fresh ? "" : stableford ? (pointsToday !== undefined ? `${pointsToday}` : today) : parLabel(showNet ? netToday : today);
        const finished = current ? (current.strokes === null ? null : String(showNet && current.netStrokes !== null ? current.netStrokes : current.strokes))
          : fresh ? null : roundScore(holes, parLabel(showNet ? netToday : today));
        const teeText = waiting ? (current!.teeTime ? teeTimeLabel(current!.teeTime) : "-:--") : null;
        const thruText = teeText ?? (current ? finished ?? String(current.holes) : fresh ? "" : finished ?? holesThru(thru));
        // Holes completed, with a small mark at the top right while they play (owner 2026-12-30): * = started on 10, s = shotgun.
        const thruMark = !fresh && !teeText && !finished && /\d/.test(thruText) ? thruStartMark(startHole) : "";
        // Players who can't win the trip's individual prize (missed a round) sit under their own header (trip results engine).
        const firstOut = inContention === false && rows[rowIndex - 1]?.inContention !== false;
        const winLine = winLines.get(golfer.name);
        return <Fragment key={golfer.name}>
        {firstOut && (rows[rowIndex].dnf ? <View style={styles.dnfLine} accessibilityLabel="Did not finish" /> : <Text style={styles.notInContention} accessibilityRole="header">NOT IN CONTENTION</Text>)}
        <View style={styles.lbRow}>
          <View style={styles.lbRankChip}><Text style={styles.lbRank}>{position}</Text></View>
          <Pressable style={styles.player} accessibilityRole="button" accessibilityLabel={`${golfer.name} public trip profile`} onPress={() => setPicked(golfer.name)}>
            <Avatar name={golfer.name} photoUrl={golfer.avatarUrl} size={30} />
            <View style={{ flex: 1, minWidth: 0 }}><Text style={styles.lbName} numberOfLines={1}>{golfer.name}</Text>{shownUsername(golfer.name, golfer.username) ? <Text style={styles.lbUser} numberOfLines={1}>{shownUsername(golfer.name, golfer.username)}</Text> : null}{winLine && winLineLabel(winLine.chance, money) ? <Pressable accessibilityRole="button" accessibilityLabel={`${golfer.name}, ${winLineLabel(winLine.chance, money)}. Opens this pick in Predict.`} disabled={!onPredict} hitSlop={6}
              onPress={() => onPredict?.({ key: winLine.key, outcome: winLine.outcome })} style={({ pressed }) => [styles.lbWinLine, showNet && styles.lbWinLineHcp, pressed && { opacity: 0.6 }]}>
              {/* A Predict line (owner 2026-12-30): the number, left, over a line that starts at the name's left edge. A full
                  line (100%) ends 24 from the next column; the gold part is this player's chance. */}
              <Text style={styles.lbWin} numberOfLines={1}>{winLineValue(winLine.chance, money)}</Text>
              <View style={styles.lbWinTrack}><View style={[styles.lbWinFill, { width: `${Math.min(100, Math.max(0, winLine.chance * 100))}%` }]} /></View>
            </Pressable> : null}</View>
          </Pressable>
          {showNet && <Text style={[styles.lbValue, styles.lbHcp]} accessibilityLabel={`Handicap ${golfer.hcp}`}>{golfer.hcp}</Text>}
          <Text style={[styles.lbValue, styles.lbNum, scoreColor(stableford ? undefined : parColor(tot), colors)]} accessibilityLabel={`Total ${tot}`}>{minusSign(tot)}</Text>
          {thruMark ? <View style={styles.lbThru} accessible accessibilityLabel={`Thru ${holesThru(thru)}, ${thruMark === "*" ? "started on hole 10" : "shotgun start"}`}>
            {/* The same mark, unseen, on the left keeps the number in the middle of its column. */}
            <Text style={[styles.lbMark, { opacity: 0 }]}>{thruMark}</Text><Text style={styles.lbValue}>{thruText}</Text><Text style={[styles.lbMark, thruMark === "s" && styles.lbMarkS]}>{thruMark}</Text>
          </View>
            // A tee time is wider than the column: it stays on ONE line (owner 2027-01-01) and shrinks to fit, never wraps.
            : <Text style={[styles.lbValue, styles.lbNum, teeText ? styles.lbTee : null]} numberOfLines={1} adjustsFontSizeToFit={!!teeText} minimumFontScale={0.5} accessibilityLabel={teeText ? (current?.teeTime ? `Tee time ${teeText}` : "Tee time not set") : fresh ? "Not started" : finished ? `Round score ${finished}` : `Thru ${thruText}`}>{thruText}</Text>}
          <Text style={[styles.lbValue, styles.lbNum, scoreColor(stableford ? undefined : parColor(tdy), colors)]} accessibilityLabel={`Today ${tdy}`}>{minusSign(tdy)}</Text>
        </View>
        </Fragment>;
      })}
      {card && <TripPlayerCard key={match.round + card.golfer.name} match={match} name={card.golfer.name} avatarUrl={card.golfer.avatarUrl} username={card.golfer.username}
        net={showNet} stableford={stableford} holes={card.holes} tripStats={tripStats} showStats={showStats} sample={sample}
        snapshot={{ position: card.position, total: stableford && card.pointsTotal !== undefined ? `${card.pointsTotal} PTS` : parLabel(showNet ? card.netTotal : card.total),
          roundScore: parLabel(showNet ? card.netToday : card.today), thru: card.thru }} onClose={() => setPicked(null)} />}
    </View>
  );
}

/**
 * The server's saved Predict odds for the Indi board's win % (owner 2026-12-21): the same predict-odds download Predict
 * uses, again whenever the server says the odds changed. Null trip = off. The phone works nothing out.
 */
function useWinMarkets(tripId: string | null): Market[] | null {
  const [markets, setMarkets] = useState<Market[] | null>(null);
  const loadRef = useRef<(() => Promise<void>) | null>(null);
  useTripLive(tripId, "odds", () => void loadRef.current?.());
  useEffect(() => {
    if (!tripId) { setMarkets(null); return; }
    let live = true, have: string | null = null;
    const load = async () => {
      const r = await apiRaw<{ same?: boolean; snapshot?: { markets?: unknown; computedAt?: string } | null }>(`/api/golf-trips/${tripId}/predict-odds${have ? `?have=${encodeURIComponent(have)}` : ""}`);
      if (!live || r.status !== 200 || !r.body || r.body.same) return;
      const snap = r.body.snapshot;
      if (snap && Array.isArray(snap.markets)) { have = snap.computedAt ?? null; setMarkets(snap.markets as Market[]); }
    };
    loadRef.current = load;
    void load();
    const sub = AppState.addEventListener("change", (state) => { if (state === "active") void load(); });
    return () => { live = false; loadRef.current = null; sub.remove(); };
  }, [tripId]);
  return markets;
}

/** A Pairs trip's standings from the server (GET pairs-standings), refreshed every 30 seconds while open. */
function usePairsStandings(tripId: string | null): { mode: PairsMode; rows: PairRow[] } | null | undefined {
  const [standings, setStandings] = useState<{ mode: PairsMode; rows: PairRow[] } | null | undefined>(undefined);
  const loadRef = useRef<(() => Promise<void>) | null>(null);
  // Scores changed: the "round" signal (docs/architecture/scaling.md). Every minute as a backup (30 s without a signal).
  const every = checkEveryMs(useTripLive(tripId, "round", () => void loadRef.current?.()), 30_000);
  useEffect(() => {
    if (!tripId) { setStandings(undefined); return; }
    let live = true;
    const load = async () => {
      const r = await apiRaw<{ standings?: { mode: PairsMode; rows: PairRow[] } | null }>(`/api/golf-trips/${tripId}/pairs-standings`);
      if (live && r.status === 200 && r.body && "standings" in r.body) setStandings(r.body.standings ?? null);
    };
    loadRef.current = load;
    void load();
    const timer = setInterval(() => { if (AppState.currentState === "active") void load(); }, every);
    return () => { live = false; loadRef.current = null; clearInterval(timer); };
  }, [tripId, every]);
  return standings;
}

/**
 * Pairs by Score (owner 2026-12-16): no matches, so the round shows its groups: which pairs play together (setup
 * teePlayers → submittedTeams), each pair's names stacked with its score that round.
 */
function PairsGroups({ setup, slotKey, round, standings }: { setup?: Record<string, unknown>; slotKey: string | null; round: number; standings: { mode: PairsMode; rows: PairRow[] } | null | undefined }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const pairsList = (Array.isArray(setup?.submittedTeams) ? setup.submittedTeams : []) as number[][];
  const groups = slotKey ? Object.entries(((setup?.teePlayers ?? {}) as Record<string, Record<string, (number | null)[]>>)[slotKey] ?? {}) : [];
  const times = slotKey ? ((setup?.teeTimes ?? {}) as Record<string, string[]>)[slotKey] ?? [] : [];
  const toPar = (n: number | null) => n === null ? "" : formatToPar(n);
  const shown = groups.map(([g, players]) => ({ group: Number(g), time: times[Number(g)] ?? "",
    pairs: [...new Set(players.flatMap((pl) => pl === null ? [] : [pairsList.findIndex((pair) => pair.includes(pl))]).filter((i) => i >= 0))]
      .map((i) => standings?.rows.find((r) => r.pair === i)).filter((r): r is PairRow => !!r) }))
    .filter((g) => g.pairs.length).sort((a, b) => a.group - b.group);
  if (!shown.length) return <Empty text="Groups will show here" />;
  return <View style={{ gap: 10, marginTop: 12 }}>
    {shown.map((g, i) => <View key={g.group} style={styles.pairsGroup}>
      <Text style={styles.pairsGroupHead}>{`GROUP ${i + 1}${g.time ? `   ${g.time}` : ""}`}</Text>
      {g.pairs.map((row) => {
        const line = row.rounds.find((r) => r.round === round);
        return <View key={row.pair} style={styles.pairsGroupRow}>
          <View style={{ flex: 1 }}>{row.names.map((n) => <Text key={n} style={styles.lbName} numberOfLines={1}>{n}</Text>)}</View>
          <Text style={[styles.lbValue, styles.lbNum]}>{line ? toPar(line.toPar) || "—" : "—"}</Text>
          <Text style={[styles.lbValue, styles.lbNum]}>{line && line.thru ? (line.thru === 18 ? "F" : String(line.thru)) : ""}</Text>
        </View>;
      })}
    </View>)}
  </View>;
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
  const toPar = (n: number | null) => n === null ? "" : formatToPar(n);
  const nameOf = (pair: number | null) => pair === null ? "" : pairName(standings.rows.find((r) => r.pair === pair)?.names ?? []);
  return (
    <View style={styles.leaderboard}>
      <View style={styles.lbHead} accessibilityElementsHidden>
        <Text style={[styles.lbCol, styles.lbPos]}>POS</Text><Text style={[styles.lbCol, { flex: 1, textAlign: "left", paddingLeft: 38 }]}>PAIR</Text>
        {match ? <><Text style={[styles.lbCol, styles.lbNum]}>PTS</Text><Text style={[styles.lbCol, styles.pairRecord]}>W-L-H</Text></>
          : <><Text style={[styles.lbCol, styles.lbNum]}>TOT</Text><Text style={[styles.lbCol, styles.lbNum, styles.lbThruHead]} numberOfLines={1}>THRU</Text><Text style={[styles.lbCol, styles.lbNum]}>TDY</Text></>}
      </View>
      {standings.rows.map((row) => {
        const tot = toPar(row.toPar), tdy = toPar(row.today);
        return <View key={row.pair}>
          <Pressable style={styles.lbRow} accessibilityRole="button" accessibilityState={{ expanded: open === row.pair }} accessibilityLabel={`${pairName(row.names)}: ${match ? `${halves(row.points)} points` : tot || "no score"}`}
            onPress={() => setOpen(open === row.pair ? null : row.pair)}>
            <View style={styles.lbRankChip}><Text style={styles.lbRank}>{row.place === null ? "—" : String(row.place)}</Text></View>
            <View style={styles.player}>
              <View style={styles.pairAvatars}>{row.names.map((n, i) => <View key={n} style={i ? styles.pairAvatarBack : null}><Avatar name={n} photoUrl={avatarOf(n)} size={24} /></View>)}</View>
              {/* Owner 2026-12-16: one name on top of the other, no "&". */}
              <View style={{ flex: 1 }}>{row.names.map((n) => <Text key={n} style={styles.lbName} numberOfLines={1}>{n}</Text>)}</View>
            </View>
            {match ? <><Text style={[styles.lbValue, styles.lbNum]}>{halves(row.points)}</Text><Text style={[styles.lbValue, styles.pairRecord]}>{`${row.won}-${row.lost}-${row.halved}`}</Text></>
              : <><Text style={[styles.lbValue, styles.lbNum, scoreColor(parColor(tot), colors)]}>{minusSign(tot)}</Text>
                <Text style={[styles.lbValue, styles.lbNum]}>{row.thru === null ? "" : row.thru === 18 ? "F" : String(row.thru)}</Text>
                <Text style={[styles.lbValue, styles.lbNum, scoreColor(parColor(tdy), colors)]}>{minusSign(tdy)}</Text></>}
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
const scoreColor = (kind: ReturnType<typeof parColor>, colors: typeof defaultColors) => kind === "under" ? { color: colors.scoreUnder } : kind === "even" ? { color: colors.scoreEven } : null;

/** Team only: the tee sheet — each tee time, its players with handicaps. */
function TeeSheet({ match }: { match: GolfMatchPreview }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const times = teeSheet(match);
  return (
    <LiftedBox style={styles.boardLifted} contentStyle={styles.boardInside}>
      <Text style={styles.cardTitle}>Tee Sheet</Text>
      <Text style={styles.muted}>{courseDisplayName(match.course)} • {match.roundDate ? roundDay(match.roundDate) : "Date TBD"} • Round {match.round}</Text>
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
export function TeamSummary({ match, all = match, teams = null, predictOn, showStats, paint, extra, strokes, todayRounds, projectedFinal = null, onPopupRoom }: { /** The page length the open pop-up needs, from the top of the page (0 = closed). The page grows to it so you can scroll to the pop-up's end. */ onPopupRoom?: (height: number) => void; match: GolfMatchPreview; /** The whole trip's data (the Projected line follows every round's live matches, not just the shown round's). */ all?: GolfMatchPreview; teams?: TeamRoster[] | null; predictOn: boolean; showStats: boolean; paint: [TeamPaint, TeamPaint]; extra?: [number, number];
  strokes?: TeamStrokesShown; /** The rounds on the same day as the round being played (Today's points, owner 2026-12-21). */ todayRounds?: number[];
  /** PROJECTED (owner 2026-12-21): each team's points when the whole competition is over, from Predict (null = Predict off). */ projectedFinal?: [number, number] | null;
  /** Tie breaker = Retain. Not shown on the board (owner 2026-12-30: only TO WIN, centered, even with Retain picked). */ retain?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [left, right] = match.sides;
  const team = teamPoints(match);
  // Tapping the box (owner 2026-12-13): a glass pop-up under it, like the trip name's, with each team's players and the
  // points they've earned, best first. Tap anywhere to close.
  // Owner 2026-12-24: the pop-up hangs off the board on the page itself (not a window over it), so scrolling moves the
  // whole screen and you can scroll down to read a long list. `onPopupRoom` asks the page for enough length to reach its end.
  const [open, setOpen] = useState(false);
  const [boardBottom, setBoardBottom] = useState(0);
  const [popupHeight, setPopupHeight] = useState(0);
  const room = open && popupHeight ? boardBottom + 8 + popupHeight + 40 : 0;
  useEffect(() => { onPopupRoom?.(room); }, [room, onPopupRoom]);
  useEffect(() => () => onPopupRoom?.(0), [onPopupRoom]);
  const show = () => setOpen(true);
  // Owner 2026-12-17: real numbers, from the scored holes. PPG = putts per green over the whole trip (owner 2026-12-31).
  const putts = useMemo(() => ([0, 1] as const).map((i) => teamPuttsPerGreen(all, i, teams?.[i]?.players.map((p) => p.name))), [all, teams]);
  const teamStats = (side: GolfMatchSide): [string, string | undefined][] => {
    const i = side === left ? 0 : 1;
    // Owner 2026-12-24: same order as the match boxes. FWY outside, GIR middle, PPG inside (the right side is mirrored).
    return [["FWY", side.fairwayPct || "—"], ["GIR", side.greenPct || "—"], ["PPG", putts[i]]];
  };
  const score = (i: 0 | 1) => strokes ? toParLabel(strokes.total[i]) : team ? halves(team.points[i] + (extra?.[i] ?? 0)) : match.sides[i].score || "—";
  // PROJECTED (owner 2026-12-21): Predict's average final points for the whole competition (not "if live matches end now").
  const live = strokes ? null : projectedFinal;
  // Today's points (owner 2026-12-21): every round on today's day, in the space between the big numbers.
  const today = !strokes && team && todayRounds ? dayTeamPoints(all, todayRounds) : null;
  const projected = live ? `${halves(live[0])}–${halves(live[1])}` : "";
  return (
    <Pressable onPress={() => { if (!strokes) show(); }} onLayout={(e) => setBoardBottom(e.nativeEvent.layout.y + e.nativeEvent.layout.height)} style={open && styles.popupHost}
      accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={strokes ? "Team strokes" : "Points by player"}>
    {/* Both team corners glow in their colors throughout the trip, including before play and when tied. */}
    <LiftedBox glow={{ color: paint[0].glow, corner: "left" }} secondGlow={{ color: paint[1].glow, corner: "right" }} topStop={36} style={styles.teamBoxLifted}>
      <View style={styles.teamTop} accessibilityLabel="Tournament standings">
        <Text style={[styles.teamName, styles.teamSide]} numberOfLines={2}>{left.name}</Text>
        {strokes
          ? <View style={styles.toWinBox} accessibilityLabel="Won on strokes"><Text style={styles.toWinLabel}>{teamStrokesLabel(strokes)}</Text></View>
          : <View style={styles.toWinBox}>
              {/* Only TO WIN, centered (owner 2026-12-30): no RETAIN beside it, even when the tie breaker is Retain. */}
              <View style={styles.toWinPart} accessibilityLabel="Points to win"><Text style={styles.toWinLabel}>TO WIN</Text><Text style={styles.toWin}>{toWinOf(team) !== null ? halves(toWinOf(team)!) : "—"}</Text></View>
            </View>}
        <Text style={[styles.teamName, styles.teamSide]} numberOfLines={2}>{right.name}</Text>
      </View>
      <View style={styles.teamScores}>
        <Text style={[styles.teamScore, styles.teamSide]}>{minusSign(score(0))}</Text>
        <View style={styles.toWinGap} />
        <Text style={[styles.teamScore, styles.teamSide]}>{minusSign(score(1))}</Text>
        {/* "3½ TODAY 2½" (owner 2026-12-21): today's points beside the word, in the middle of the two big numbers. Laid
            over the row so the big numbers don't move. */}
        {today && <View style={styles.todayMid} pointerEvents="none" accessibilityLabel={`Today ${halves(today[0])} to ${halves(today[1])}`}>
          <Text style={[styles.todayNum, styles.todayLift]}>{halves(today[0])}</Text><Text style={styles.toWinLabel}>TODAY</Text><Text style={[styles.todayNum, styles.todayLift]}>{halves(today[1])}</Text>
        </View>}
      </View>
      {/* "3½ TODAY 2½" (owner 2026-12-21): today's points, each team's number beside the word on its side. */}
      {/* "12 PROJECTED 10": each team's points when the competition is over (Predict's average), right over the win %; the
          row is always here so the box never changes size. */}
      {/* Like "3½ TODAY 2½" (owner 2026-12-21): the TO WIN label's font, the numbers beside the word, white, Today's size. */}
      {!strokes && <View style={styles.projectedMid} accessibilityLabel={live ? `Projected ${projected}` : undefined} accessibilityElementsHidden={!live}>
        {/* The word dead center: each number in an even half beside it, so "12½" and "9½" don't push it off (owner 2026-12-21). */}
        {!!live && <><View style={styles.projectedHalfLeft}><Text style={[styles.todayNum, styles.projectedNum]}>{halves(live[0])}</Text></View><Text style={[styles.toWinLabel, styles.projectedWord]}>PROJECTED</Text><View style={styles.projectedHalfRight}><Text style={[styles.todayNum, styles.projectedNum]}>{halves(live[1])}</Text></View></>}
      </View>}
      {predictOn && <WinBar left={left.winPct ?? 50} right={right.winPct ?? 50} paint={paint} teamBox />}
      {showStats && <View style={styles.teamStats}>
        {(["left", "right"] as const).map((side) => {
          const stats = teamStats(side === "left" ? left : right);
          return <View key={side} style={[styles.teamStatsSide, side === "left" && styles.teamStatsLeft]} accessibilityLabel={`${side === "left" ? left.name : right.name} team stats`}>
            {(side === "right" ? [...stats].reverse() : stats).map(([label, value]) => <View key={label} style={styles.roundStat}>
              <Text style={styles.teamStatLabel}>{label}</Text>
              <Text style={styles.roundStatValue}>{!value?.trim() || /^(?:[-\u2014\u2013?]|\?%)$/.test(value.trim()) ? (label === "PPG" ? "—" : "0%") : value}</Text>
            </View>)}
          </View>;
        })}
      </View>}
    </LiftedBox>
    {open && <TeamPointsPopup match={match} all={all} showStats={showStats} teams={teams} paint={paint} scores={[score(0), score(1)]} onHeight={setPopupHeight} onClose={() => setOpen(false)}
      finished={!!team && team.available > 0 && team.points[0] + team.points[1] >= team.available} />}
    </Pressable>
  );
}

/** A team's players for the points pop-up (Home's team roster). */
export type TeamRoster = { name: string; players: { name: string; avatarUrl?: string | null }[] };

/**
 * The team board's pop-up (owner 2026-12-13, "like when you click the name of the trip"): a Liquid Glass panel just under
 * the board, each team side by side in its color with its score, then every player on it (no points yet = 0) with the
 * match points they've earned, best first. Players found only in the matches (no roster) still show on their side.
 */
type BoardStat = "pts" | "fwy" | "gir" | "ppg";
/** The pop-up's selector: id, the tab's words, the spoken name. */
const BOARD_STATS: [BoardStat, string, string][] = [["pts", "Pts Ern", "points earned"], ["fwy", "FWY", "fairways hit"], ["gir", "GIR", "greens in regulation"], ["ppg", "PPG", "putts per green"]];

function TeamPointsPopup({ match, all, showStats, teams, paint, scores, onHeight, finished, onClose }: { /** The pop-up's height once laid out (the page makes room for it). */ onHeight: (height: number) => void; match: GolfMatchPreview; /** The whole trip (FWY / GIR / PPG count every round). */ all: GolfMatchPreview; /** Player Stats on: FWY and GIR are in the selector. */ showStats: boolean; teams: TeamRoster[] | null; paint: [TeamPaint, TeamPaint];
  scores: [string, string]; /** Every team point is decided: Share shows (spec "Integrations pack"). */ finished: boolean; onClose: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const glass = useGlass();
  const earned = playerPoints(withHoleStandings(match));
  // The selector (owner 2026-12-24): Pts Ern / FWY / GIR / PPG, each list best first, so the leader of each stat is on
  // top. FWY / GIR / PPG are whole-trip numbers like the board's own row, only with Player Stats on. PPG = putts per green, so the fewest is on top.
  const [stat, setStat] = useState<BoardStat>("pts");
  const tabs = BOARD_STATS.filter(([id]) => showStats || id === "pts");
  const tripStats = useMemo(() => playerBoardStats(all), [all]);
  const valueOf = (name: string): number | null => {
    if (stat === "pts") return earned.find((e) => e.name === name)?.points ?? 0;
    return tripStats.get(name)?.[stat] ?? null;
  };
  const shown = (value: number | null) => value === null ? "—" : stat === "pts" ? halves(value) : stat === "ppg" ? value.toFixed(2) : `${Math.round(value)}%`;
  const avatars = new Map(teams?.flatMap((t) => t.players.map((p) => [p.name, p.avatarUrl ?? null] as const)) ?? []);
  const columns = ([0, 1] as const).map((i) => {
    const side = i ? "right" : "left";
    const names = new Set([...(teams?.[i]?.players.map((p) => p.name) ?? []), ...earned.filter((e) => e.side === side && !teams?.some((t) => t.players.some((p) => p.name === e.name))).map((e) => e.name)]);
    const rows = [...names].map((name) => ({ name, value: valueOf(name) }))
      .sort((a, b) => (stat === "ppg" ? (a.value ?? 99) - (b.value ?? 99) : (b.value ?? -1) - (a.value ?? -1)) || a.name.localeCompare(b.name));
    return { name: teams?.[i]?.name || match.sides[i].name, rows };
  });
  const statName = BOARD_STATS.find(([id]) => id === stat)![2];
  const story = useStoryShare();
  const shareStandings = () => story.share({
    kind: "standings", eyebrow: "Team competition", scores, winner: scoreWinner(scores),
    teams: [{ name: columns[0].name, color: paint[0].onDark, base: paint[0].base }, { name: columns[1].name, color: paint[1].onDark, base: paint[1].base }],
  });
  // Owner 2026-12-24: the box hangs right under the board, on the page, as long as its players need. It moves with the
  // page when you scroll (no scrolling of its own). Tap it, the board or anywhere on the page around it to close.
  return <>
      <Pressable accessibilityRole="button" accessibilityLabel="Close points by player" onPress={onClose} style={styles.popupBackdrop} />
      <Pressable onPress={onClose} onLayout={(e) => onHeight(e.nativeEvent.layout.height)} style={[styles.popup, styles.popupHang, glass ? styles.popupGlass : [styles.popupSolid, { backgroundColor: colors.page }]]}>
        <GlassBacking radius={20} />
        {/* Predict's Overall / Matches look (owner 2026-12-24): plain words, a gold line under the chosen one. */}
        <View style={styles.popupTabs} accessibilityRole="tablist" accessibilityLabel="Stat">
          {tabs.map(([id, label, name]) => <Pressable key={id} accessibilityRole="tab" accessibilityLabel={name} accessibilityState={{ selected: stat === id }} onPress={() => setStat(id)} hitSlop={8}
            style={[styles.popupTab, stat === id && styles.popupTabOn]}><Text style={[styles.popupTabText, stat === id && styles.popupTabTextOn]}>{label}</Text></Pressable>)}
        </View>
        <View style={styles.popupColumns}>
          {columns.map((team, i) => <View key={i} style={{ flex: 1, minWidth: 0 }} accessibilityLabel={team.name}>
            {/* Owner 2026-12-24: no team total up here any more (the board already shows it); the selector took its place. */}
            <View style={[styles.popupTeamHead, { borderBottomColor: paint[i].onDark }]}>
              <Text style={[styles.popupTeam, { color: paint[i].onDark }]} numberOfLines={1}>{team.name}</Text>
            </View>
            {team.rows.length ? team.rows.map((row) => <View key={row.name} style={styles.popupRow} accessibilityLabel={`${row.name}, ${statName} ${row.value === null ? "none yet" : shown(row.value)}`}>
              <Avatar name={row.name} photoUrl={avatars.get(row.name) ?? null} size={24} />
              <Text style={styles.popupName} numberOfLines={1}>{row.name}</Text>
              <Text style={[styles.popupPoints, !row.value && styles.popupZero]}>{shown(row.value)}</Text>
            </View>) : <Text style={styles.muted}>No players yet</Text>}
          </View>)}
        </View>
        {finished && <Button label="Share final standings" icon={SHARE_ICON} variant="primary" disabled={story.busy} onPress={shareStandings} style={{ marginTop: 12 }} />}
      </Pressable>
      {story.element}
  </>;
}

/**
 * Win chance (Predict on): the leader's % and a thin bar split by the odds (owner 2026-12-09: 93% fills 93% of the whole
 * bar). Left team from the left edge, right team from the right edge; any tie chance is the empty track between. Also on
 * the My Trips cards and the match cards.
 */
export function WinBar({ left, right, paint, compact = false, teamBox = false }: { left: number; right: number; paint: [TeamPaint, TeamPaint]; compact?: boolean;
  /** The team box (owner 2026-12-21): the % in Today's number size (16), tucked right under PROJECTED. */ teamBox?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const fill = (pct: number) => `${Math.min(Math.max(pct, 0), 100)}%` as const;
  const leader = left > right ? "left" : right > left ? "right" : null;
  return (
    <View style={[styles.win, compact && styles.winCompact, teamBox && styles.winTeamBox]} accessibilityRole="image" accessibilityLabel={`Win probability ${left}% to ${right}%`}>
      <Text style={[styles.winPct, compact && { fontSize: 11 }, teamBox && { fontSize: 16 }, leader === "left" && { color: paint[0].onDark }, leader === "right" && { color: paint[1].onDark }]}>{leader === "left" ? "‹ " : ""}{leader === "right" ? right : left}%{leader === "right" ? " ›" : ""}</Text>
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

/**
 * The round the organizer has turned on (Round Moments Step 2), from the trip page; null = none. Its matches that haven't
 * teed off show "STARTING" over the tee time instead of "TEE TIME".
 */
export const TurnedOnRound = createContext<number | null>(null);
/** Inside one round's matches: is that round turned on? (MatchCardBody reads it.) */
const MatchesStarting = createContext(false);
/** An imported past trip (owner 2026-12-17): every match is finished, so no "F" in the middle. */
const PastTrip = createContext(false);

/** The round's matches: Match n, each side and its score, the status (tee time / THRU / final) in the middle. */
function Matches({ configured, full, match, course, format, roundStarted, showStats, predictOn, paint, setup, onMatchSelection, pairs = false }: { configured: MatchDraftRound[]; /** A Pairs trip: each side is a pair, not a team. */ pairs?: boolean; full: GolfMatchPreview; match: GolfMatchPreview; /** The round's course and format line, as the round header shows them. */ course: string | null; format: string | null; roundStarted: boolean; showStats: boolean; predictOn: boolean; paint: [TeamPaint, TeamPaint]; setup?: Record<string, unknown>; onMatchSelection?: (round: number, mock?: boolean) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [net, setNet] = useState(false);
  const [opened, setOpened] = useState<number | null>(null);
  const scoring = matchScoring(match);
  const showNet = scoring === "Net" || (scoring === "Both" && net);
  const scored = withHoleStandings({ ...full, matches: full.matches });
  const pairings = scored.matches.filter((p) => (p.round ?? full.round) === match.round);
  const original = full.matches.filter((p) => (p.round ?? full.round) === match.round);
  const pending = !pairings.length ? plannedMatchBoxes(configured.find((r) => r.number === match.round)) : [];
  const offset = competitionMatchOffset(full, match.round) + configured.filter((r) => r.number < match.round && !full.matches.some((p) => (p.round ?? full.round) === r.number)).reduce((sum, r) => sum + plannedMatchBoxes(r).length, 0);
  // The two teams (one rule for the Golf tab and Home's match slide-up): lib/platform/matchTeamNames.ts.
  const teamNames = roundTeamNames({ ...scored, sides: match.sides }, match.round);
  // Trip results engine: team players in no match this round ("1 Maroon player sits out").
  const sitOut = pairs ? null : sitOutLine(sitOutCounts(full.sitOuts, match.round), [teamNames[0], teamNames[1]]);
  // Pairs: the slide-up names each side by its pair's first names ("Parker / Reese"), not Team 1 / Team 2.
  const pairNames = (pairing: GolfMatchPairing): [string, string] => [pairing.left, pairing.right].map((side) =>
    (side && "golfers" in side ? side.golfers.map((g) => g.name.split(" ")[0]).join(" / ") : "") || side?.name || "Pair") as [string, string];
  const views = pairings.length ? pairings.map((pairing) => matchBoxView(pairing, { net: showNet, roundStarted, predictOn, showStats })) : pending;
  const starting = useContext(TurnedOnRound) === match.round;
  // The bottom row (owner 2026-12-16): each side's FWY % / GIR % / PPG from this round's leaderboard, a team's players
  // averaged. Player Stats off for the round = the labels with no numbers.
  const sideStatsOf = (view: MatchBoxView): [MatchSideStats, MatchSideStats] | null =>
    showStats ? [matchSideStats(view.left.names, match.leaderboard), matchSideStats(view.right.names, match.leaderboard)] : null;
  if (!pairings.length && pairs) return <Empty text="Matchups will show here" />;
  if (!views.length) return setup ? <View style={{ marginTop: 12 }}><MatchDraftLine match={match} onMock={onMatchSelection ? () => onMatchSelection(match.round, true) : undefined} onOpen={onMatchSelection ? () => onMatchSelection(match.round) : undefined} /></View> : <Empty text="Your matchups will show here" />;
  return (
    <MatchesStarting.Provider value={starting && !pending.length}>
    <View style={{ gap: 10, marginTop: 12 }}>
      {/* Owner 2026-12-24: once the round's matches are picked, the Match Selection box goes away and only the match boxes stay. */}
      {!pairs && setup && !pairings.length && configured.some((r) => r.number === match.round) && <MatchDraftLine match={match} onMock={onMatchSelection ? () => onMatchSelection(match.round, true) : undefined} onOpen={onMatchSelection ? () => onMatchSelection(match.round) : undefined} />}
      {scoring === "Both" && <View style={styles.matchScoring}><GrossNetPill net={net} onNet={setNet} /></View>}
      {scoring === "Net" && <View style={styles.matchScoring}><Text style={[styles.netLabel, { fontSize: 11 }]}>NET SCORING</Text></View>}
      {!pending.length && !!sitOut && <Text style={styles.sitOutLine} accessibilityRole="summary">{sitOut}</Text>}
      {views.map((view, i) =>
        // What each box shows comes from lib/platform/matchBoxView.ts (also the match slide-up's top box).
        // A match with no players yet opens too (owner 2026-12-30): the same slide-up, blank and waiting for the players.
        <MatchCard key={i} number={offset + i + 1} status={view.status} leader={view.leader} paint={paint} onPress={() => setOpened(i)}
          left={view.left} right={view.right} winPct={view.winPct} stats={view.stats} sideStats={pending.length ? null : sideStatsOf(view)} />)}
      {opened !== null && original[opened] && <MatchSheet match={full} pairing={original[opened]} number={offset + opened + 1} net={showNet} teamNames={pairs ? pairNames(original[opened]) : teamNames}
        paint={paint} predictOn={predictOn} showStats={showStats} roundStarted={roundStarted} course={course} format={format} onClose={() => setOpened(null)} />}
      {/* No players yet: nobody's scores, and only this round's own pars (the round being played); another round's stay blank. */}
      {opened !== null && pending[opened] && <MatchSheet waiting={pending[opened]} pairing={{ left: { name: "TBD", golfers: [] }, right: { name: "TBD", golfers: [] }, gross: null, net: null, round: match.round }}
        match={{ ...full, round: match.round, matches: [], leaderboard: [], par: match.round === full.round && full.par.length ? full.par : Array<number>(18).fill(0) }}
        number={offset + opened + 1} net={showNet} teamNames={teamNames} paint={paint} predictOn={false} showStats={false} roundStarted={false} course={course} format={format} onClose={() => setOpened(null)} />}
    </View>
    </MatchesStarting.Provider>
  );
}

type MatchCardSide = MatchBoxView["left"];
/** About half the width of the centered "MATCH n" title: the leader's top line has faded out by its first letter. */
const MATCH_TITLE_HALF = 26;

/**
 * One match box (TestFlight look, website GolfMatchup compact): MATCH n on top; each side's player(s) against its edge
 * with the match score toward the middle; tee time / THRU n / F in the middle; the leader's top corner glowing in its
 * team color; then the win % bar (Predict on) and FWY GREEN PUTTS SCORE (Player Stats on).
 */
export function MatchCard({ number, status, leader, paint, left, right, winPct, stats, onPress, lifted = true, sideStats }: {
  number: number; status: ReturnType<typeof pairingStatus>; leader: "left" | "right" | null; paint: [TeamPaint, TeamPaint];
  left: MatchCardSide; right: MatchCardSide; winPct: number | null; stats: [GolfMatchSide | undefined, GolfMatchSide | undefined] | null; onPress?: () => void;
  /** Lifted look (project_specs.md "Lifted boxes + corner glow", owner approved 2026-11-29). false = the old flat box, kept for /dev/depth's comparison. */
  lifted?: boolean;
  /**
   * The Golf tab's frosted glass box with each side's FWY / GIR / PPG along the bottom (project_specs.md "Match box
   * bottom row = FWY / GIR / PPG", owner 2026-12-16). null = Player Stats off (labels, no numbers). Left out = the older
   * lifted box with the stats (/dev/depth).
   */
  sideStats?: [MatchSideStats, MatchSideStats] | null;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const glassRow = sideStats !== undefined;
  const body = <MatchCardBody number={number} status={status} leader={leader} paint={paint} left={left} right={right} winPct={winPct} stats={glassRow ? null : stats} />;
  const glow = leader ? { color: paint[leader === "left" ? 0 : 1].glow, corner: leader } : null;
  if (lifted && glassRow) return (
    <Pressable style={styles.matchCardLifted} disabled={!onPress} accessibilityRole={onPress ? "button" : undefined} accessibilityLabel={onPress ? `Open match ${number}` : `Match ${number}, players TBD`} onPress={onPress}>
      <LiftedBox glass corner={MATCH_GLASS_CORNER} topStop={MATCH_TITLE_HALF} glow={glow} contentStyle={styles.matchCardInside}>
        {body}
        <MatchStatsRow stats={sideStats} />
      </LiftedBox>
    </Pressable>
  );
  if (lifted) return (
    <Pressable style={styles.matchCardLifted} disabled={!onPress} accessibilityRole={onPress ? "button" : undefined} accessibilityLabel={onPress ? `Open match ${number}` : `Match ${number}, players TBD`} onPress={onPress}>
      <LiftedBox outline="none" topStop={MATCH_TITLE_HALF} glow={glow} contentStyle={styles.matchCardInside}>{body}</LiftedBox>
    </Pressable>
  );
  return (
    <Pressable style={styles.matchCard} disabled={!onPress} accessibilityRole={onPress ? "button" : undefined} accessibilityLabel={onPress ? `Open match ${number}` : `Match ${number}, players TBD`} onPress={onPress}>
      {leader && <LinearGradient pointerEvents="none" colors={[glowOf(paint[leader === "left" ? 0 : 1].glow), "transparent"]}
        start={{ x: leader === "left" ? 0 : 1, y: 0 }} end={{ x: leader === "left" ? 0.55 : 0.45, y: 0.85 }} style={StyleSheet.absoluteFill} />}
      {body}
    </Pressable>
  );
}

/** The glass match box's rounder corners (the example's score cards). */
export const MATCH_GLASS_CORNER = radius.matchGlass;

/**
 * The glass match box's bottom row (owner 2026-12-16): a faint line, then each side's FWY % / GIR % / PPG against its
 * own edge (the right side mirrored). Always the same height: no numbers yet = the labels only.
 */
function MatchStatsRow({ stats }: { stats: [MatchSideStats, MatchSideStats] | null }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const group = (side: MatchSideStats | undefined, align: "left" | "right") => {
    const cells: [string, string, string][] = [["FWY", side?.fwy ?? "", "fairways"], ["GIR", side?.gir ?? "", "greens in regulation"], ["PPG", side?.ppg ?? "", "putts per green"]];
    const said = cells.filter(([, value]) => value).map(([, value, name]) => `${name} ${value}`).join(", ");
    return (
      <View style={[styles.matchSideStats, align === "left" && styles.matchSideStatsLeft]} accessible accessibilityLabel={said || "No stats yet"}>
        {(align === "right" ? [...cells].reverse() : cells).map(([label, value]) => <View key={label} style={styles.roundStat}>
          <Text style={styles.roundStatLabel}>{label}</Text>
          <Text style={styles.roundStatValue}>{value}</Text>
        </View>)}
      </View>
    );
  };
  return (
    <>
      <View style={styles.matchGlassLine} />
      <View style={styles.matchStatsRow}>{group(stats?.[0], "left")}{group(stats?.[1], "right")}</View>
    </>
  );
}

/**
 * The match slide-up's commenters (owner 2026-12-16: "the commenters should go in the slide up not the box"): up to 4
 * overlapping faces (then how many more) and how many comments. Fixed height: loading = blank.
 */
function MatchCommentsRow({ comments }: { comments: MatchCommentSummary | null }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const faces = comments?.on ? comments.people.slice(0, MATCH_COMMENT_FACES) : [];
  const more = comments?.on ? comments.people.length - faces.length : 0;
  const label = !comments ? "" : comments.on ? commentCountLabel(comments.count) : "COMMENTS OFF";
  return (
    <>
      <View style={styles.matchGlassLine} />
      <View style={styles.matchCommentsRow} accessible={!!label} accessibilityLabel={label ? label.toLowerCase() : undefined}>
        {faces.length > 0 && <View style={styles.matchFaces}>
          {faces.map((person, i) => <View key={person.id} style={[styles.matchFace, i > 0 && styles.matchFaceOverlap]}><Avatar name={person.name} photoUrl={person.photoUrl} size={26} /></View>)}
          {more > 0 && <View style={[styles.matchFace, styles.matchFaceOverlap, styles.matchMore]}><Text style={styles.matchMoreText} numberOfLines={1} adjustsFontSizeToFit>{`+${shortCount(more)}`}</Text></View>}
        </View>}
        {!!label && <Text style={styles.matchCommentCount} numberOfLines={1}>{label}</Text>}
      </View>
    </>
  );
}

/**
 * The match slide-up's top box (owner 2026-12-15: "exactly the match box we have on the Golf tab"): the course and the
 * round's format centered on top, then the Golf tab's own box (MATCH n, each side, the middle, the win bar, the stats).
 */
export function MatchBox({ number, course, format, teamNames, view, paint, comments }: { number: number; course: string | null; format: string | null; teamNames: [string, string]; view: MatchBoxView; paint: [TeamPaint, TeamPaint];
  /** The commenters row along the bottom; left out = none (no trip accounts, e.g. samples). null = still loading. */ comments?: MatchCommentSummary | null }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return (
    <View accessible accessibilityLabel={matchBoxSummary(view, number)}>
      <LiftedBox glass corner={MATCH_GLASS_CORNER} topStop={60} glow={view.leader ? { color: paint[view.leader === "left" ? 0 : 1].glow, corner: view.leader } : null} contentStyle={styles.matchCardInside}>
        {!!course && <Text style={styles.matchBoxCourse} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{courseDisplayName(course)}</Text>}
        {!!format && <Text style={styles.matchBoxFormat} numberOfLines={1}>{format}</Text>}
        <MatchCardBody number={number} status={view.status} leader={view.leader} paint={paint} left={view.left} right={view.right} winPct={view.winPct} stats={view.stats} />
        {comments !== undefined && <MatchCommentsRow comments={comments} />}
      </LiftedBox>
    </View>
  );
}

/**
 * The match slide-up, opened from the Golf tab's match list and from Home's My Day: the match box on top, then the scorecard
 * and the chance to win, each in its own box (TripMatchDetail). The box shows what the Golf tab's list shows for the match.
 */
export function MatchSheet({ match, pairing, number, net, teamNames, paint, predictOn, showStats, roundStarted, course, format, onClose, waiting }: {
  match: GolfMatchPreview; pairing: GolfMatchPairing; number: number; net: boolean; teamNames: [string, string]; paint: [TeamPaint, TeamPaint];
  predictOn: boolean; showStats: boolean; roundStarted: boolean; course: string | null; format: string | null; onClose: () => void;
  /** A match with no players yet (owner 2026-12-30): its Golf tab box as it is (TBD, tee time); everything under it blank. */
  waiting?: MatchBoxView;
}) {
  // Standing, thru and result worked out from the hole scores, as the Golf tab's list does.
  const scored = withHoleStandings({ ...match, matches: [pairing] }).matches[0];
  const view = waiting ?? matchBoxView(scored, { net, roundStarted, predictOn, showStats });
  // A placeholder ("Course TBD", "Format not set") says nothing: leave the line out.
  const real = (text: string | null) => text && !/^(Course TBD|Format not set)$/i.test(text.trim()) ? text : null;
  const formatLine = [real(format), net ? "Net" : null].filter(Boolean).join(" · ") || null;
  // The match's comments (owner 2026-12-16): every comment on its players' rounds for that trip round, each commenter
  // once. No trip accounts (samples, imported trips) = no commenters row.
  const trip = useContext(TripPlayerLive);
  const ids = [...view.left.names, ...view.right.names].map((name) => trip?.profileIdOf(name) ?? null).filter((id): id is string => !!id);
  const players = useMatchComments(trip?.tripId ?? null, pairing.round ?? match.round, ids);
  const comments = !trip || !ids.length ? undefined : players ? matchCommentSummary(ids.map((id) => players[id])) : null;
  // A finished match: Share → Instagram Story sticker or the sticker picture (spec "Integrations pack", Part 1).
  const story = useStoryShare();
  const shareMatch = () => {
    if (view.status.kind !== "final") return;
    const names = (side: typeof view.left) => side.names.length ? side.names.map(firstName) : side.fallback ? [side.fallback] : [];
    story.share({
      kind: "match", eyebrow: `Match ${number}`, course: real(course) ? courseDisplayName(real(course)!) : null,
      teams: [{ name: teamNames[0], color: paint[0].onDark, base: paint[0].base }, { name: teamNames[1], color: paint[1].onDark, base: paint[1].base }],
      players: [names(view.left), names(view.right)], result: view.status.text, winner: matchWinner(view.leader, view.status.text),
    });
  };
  const footer = view.status.kind === "final" ? <View>
    <Button label="Share" icon={SHARE_ICON} variant="primary" disabled={story.busy} onPress={shareMatch} />
    {story.element}
  </View> : undefined;
  return <TripMatchDetail match={match} pairing={pairing} net={net} teamNames={teamNames} paint={paint} onClose={onClose} footer={footer} waiting={!!waiting}
    header={<MatchBox number={number} course={real(course)} format={formatLine} teamNames={teamNames} view={view} paint={paint} comments={comments} />} />;
}

function MatchCardBody({ number, status, leader, paint, left, right, winPct, stats, teamNames }: {
  number: number; status: ReturnType<typeof pairingStatus>; leader: "left" | "right" | null; paint: [TeamPaint, TeamPaint];
  left: MatchCardSide; right: MatchCardSide; winPct: number | null; stats: [GolfMatchSide | undefined, GolfMatchSide | undefined] | null;
  /** The match slide-up's box shows each team's name over its side. */ teamNames?: [string, string];
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const starting = useContext(MatchesStarting);
  const past = useContext(PastTrip) && status.kind === "final";
  return (
    <>
      <Text style={styles.matchNumber}>MATCH {number}</Text>
      {teamNames && <View style={styles.matchTeams}><Text style={styles.matchTeam} numberOfLines={1}>{teamNames[0]}</Text><Text style={[styles.matchTeam, { textAlign: "right" }]} numberOfLines={1}>{teamNames[1]}</Text></View>}
      <View style={styles.matchRow}>
        <MatchCardHalf side={left} align="left" leading={leader === "left"} />
        {/* The middle value (holes / tee time / F) sits on the row's center line, level with the match score and the
            middle of the names; its small label (THRU / TEE TIME) floats just above it. */}
        {/* A finished match only shows "F" (owner 2026-12-17): a narrow middle pulls the points in so longer names fit. */}
        <View style={[styles.matchMiddle, status.kind === "final" && styles.matchMiddleFinal, past && styles.matchMiddlePast]}>
          {past ? null : status.kind === "final" ? <Text style={styles.matchStatus} accessibilityLabel={`Final ${status.text}`}>F</Text>
            : status.kind === "thru" ? <View><Text style={[styles.matchThru, styles.matchAbove]}>THRU</Text><Text style={styles.matchStatus}>{status.holes || " "}</Text></View>
            : <View accessibilityLabel={`Tees off ${teeTimeLabel(status.time) || "time not set"}`}>
                <Text style={[styles.matchThru, styles.matchAbove]} numberOfLines={1}>{starting ? "STARTING" : "TEE TIME"}</Text>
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

export function MatchCardHalf({ side, align, leading, wrap = false, size }: { side: MatchCardSide; align: "left" | "right"; leading: boolean;
  /** Trip Home golf box (owner 2026-12-29): never cut a name off with "..."; long names go onto more lines. */ wrap?: boolean;
  /** Trip Home golf box (owner 2026-12-31): the names and the score in this text size, the box's one size. */ size?: number }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const names = side.names.length ? side.names : [side.fallback ?? "TBD"];
  const sized = size ? { fontSize: size, lineHeight: Math.round(size * 1.35) } : null;
  return (
    <View style={[styles.matchHalf, align === "right" && { flexDirection: "row-reverse" }]}>
      <View style={[styles.matchNames, align === "right" && { alignItems: "flex-end" }]}>
        {names.map((n) => <Text key={n} style={[styles.matchName, align === "right" && { textAlign: "right" }, leading && styles.onGlow, sized]} numberOfLines={wrap ? undefined : names.length > 1 ? 1 : 2}>{n}</Text>)}
      </View>
      <Text style={[styles.matchScore, leading && styles.onGlow, sized]}>{side.score}</Text>
    </View>
  );
}

// The player round sheet's Match tab opens this same slide-up (tap Match twice): handed over here, since that file can't import this one back.
setPlayerCardMatchSheet(MatchSheet);

/** Keep selection above the round's planned and assigned match boxes. */
function MatchDraftLine({ match, onOpen, onMock }: { match: GolfMatchPreview; onOpen?: () => void; onMock?: () => void }) {
  // The same look as Home's Match Selection (owner 2026-12-30): title, gold-outlined round box, two cream buttons.
  return <MatchSelectionCard number={match.round} course={match.course} onOpen={onOpen} onMock={onMock} />;
}

function Empty({ text }: { text: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <LiftedBox style={styles.boardLifted} contentStyle={[styles.boardInside, { alignItems: "center", paddingVertical: 28 }]}><Text style={styles.muted}>{text}</Text></LiftedBox>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  scroll: { paddingBottom: 48 },
  section: { marginTop: 14 },
  username: { fontFamily: fonts.regular, fontSize: 12, color: withAlpha(colors.white, 0.7) },
  statLabel: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.8, color: colors.boardGold, textTransform: "uppercase" },
  statValue: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  navRow: { flexDirection: "row", alignItems: "center", marginTop: 12, marginHorizontal: gutter, gap: 8 },
  switch: { flexDirection: "row", marginHorizontal: gutter, marginTop: 10, padding: 3, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.avatarRing },
  switchTab: { flex: 1, height: 30, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  switchOn: { backgroundColor: colors.goldBright },
  switchText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.boardInk },
  switchTextOn: { color: colors.page },
  rounds: { marginTop: 14, alignItems: "center", gap: 2 },
  roundRow: { marginHorizontal: 0, gap: 4 },
  // Pairs: the Matches / Groups heading under the pairs leaderboard, and a Score trip's group boxes (owner 2026-12-16).
  pairsMatchesTitle: { marginHorizontal: gutter, marginTop: 22, fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1.2, color: colors.boardGold },
  pairsGroup: { marginHorizontal: gutter, padding: 12, gap: 8, borderRadius: radius.control, borderWidth: 1, borderColor: withAlpha(colors.white, 0.14), backgroundColor: withAlpha(colors.white, 0.05) },
  pairsGroupHead: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: colors.boardGold },
  pairsGroupRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  roundCourse: { marginTop: 6, fontFamily: fonts.semibold, fontSize: 15, color: colors.cream, textAlign: "center", paddingHorizontal: gutter },
  // The course and format lines, with room at the right edge for the organizer's gear (it never moves the text).
  roundInfo: { alignSelf: "stretch", alignItems: "center", gap: 2 },
  roundInfoWithGear: { paddingHorizontal: gutter + 40 },
  roundGear: { position: "absolute", right: gutter - 8, top: 6, width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  roundFormat: { fontFamily: fonts.regular, fontSize: 13, color: colors.avatarGold },
  notice: { marginHorizontal: gutter, marginTop: 12, padding: 12, borderRadius: radius.control, backgroundColor: colors.inviteFill, borderWidth: 1, borderColor: colors.avatarRing },
  noticeTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  noticeText: { fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk },
  row: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8, borderTopWidth: 1, borderTopColor: withAlpha(colors.white, 0.08) },
  headRow: { borderTopWidth: 0, paddingVertical: 4 },
  colLabel: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.8, color: colors.boardGold },
  pos: { width: 30 },
  num: { width: 38, textAlign: "center" },
  num2: { width: 38, textAlign: "center", fontFamily: fonts.bold, fontSize: 14, color: colors.cream, fontVariant: ["tabular-nums"] },
  rank: { fontFamily: fonts.bold, fontSize: 13, color: colors.avatarGold },
  player: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 },
  playerName: { fontFamily: fonts.bold, fontSize: 14, color: colors.white },
  muted: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.boardInk },
  cardTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  teeRow: { flexDirection: "row", gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: withAlpha(colors.white, 0.08) },
  teeTime: { width: 84, fontFamily: fonts.bold, fontSize: 14, color: colors.avatarGold },
  teePlayer: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  teamBoxLifted: { marginHorizontal: gutter, marginTop: 12 },
  boardLifted: { marginHorizontal: gutter, marginTop: 12 },
  boardInside: { padding: 12 },
  teamSide: { flex: 1, textAlign: "center" },
  teamName: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 21, color: colors.cream, textAlign: "center", textShadowColor: withAlpha(colors.black, 0.35), textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } },
  // 20% bigger (owner 2026-12-21: 32 → 38) and down a hair.
  teamScore: { fontFamily: fonts.bold, fontSize: 38, color: colors.cream, fontVariant: ["tabular-nums"], transform: [{ translateY: 3 }] },
  toWin: { marginTop: -2, fontFamily: fonts.bold, fontSize: 16, color: colors.tripGold },
  // Match box (website .matchBoardRow .boardBox): gold edge, 16 radius, a touch darker than the page (green app: the board green).
  matchCard: { marginHorizontal: gutter, paddingTop: 5, paddingBottom: 10, borderRadius: radius.card, borderWidth: 1, borderColor: colors.tripBorder, backgroundColor: (colors.darkBackground as string) === maroonMastersColors.darkBackground ? "#2d0a09" : colors.boardBottom, overflow: "hidden" },
  matchCardLifted: { marginHorizontal: gutter },
  matchCardInside: { paddingTop: 5, paddingBottom: 10 },
  // The glass box's bottom row (owner 2026-12-16): a faint line across, then each side's FWY / GIR / PPG. Fixed height.
  matchGlassLine: { height: StyleSheet.hairlineWidth * 2, marginHorizontal: 14, marginTop: 8, backgroundColor: withAlpha(colors.white, 0.14) },
  matchStatsRow: { flexDirection: "row", alignItems: "center", height: 44, paddingHorizontal: 14, paddingTop: 8 },
  matchSideStats: { flex: 1, flexDirection: "row", justifyContent: "space-around" },
  matchSideStatsLeft: { paddingRight: 8, marginRight: 8, borderRightWidth: StyleSheet.hairlineWidth * 2, borderRightColor: withAlpha(colors.white, 0.14) },
  // The match slide-up's commenters row: overlapping faces + "N COMMENTS". Fixed height.
  matchCommentsRow: { flexDirection: "row", alignItems: "center", height: 44, paddingHorizontal: 12, paddingTop: 8, gap: 10 },
  matchFaces: { flexDirection: "row", alignItems: "center" },
  matchFace: { borderRadius: 15, borderWidth: 2, borderColor: withAlpha(colors.black, 0.35) },
  matchFaceOverlap: { marginLeft: -10 },
  matchMore: { width: 30, height: 30, alignItems: "center", justifyContent: "center", backgroundColor: (colors.darkBackground as string) === maroonMastersColors.darkBackground ? "rgba(20,4,6,0.85)" : "rgba(3,16,11,0.85)", paddingHorizontal: 3 },
  matchMoreText: { fontFamily: fonts.bold, fontSize: 11, color: colors.white },
  matchCommentCount: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.8, color: colors.white },
  matchTeams: { flexDirection: "row", gap: 12, paddingHorizontal: 12, marginTop: 4 },
  matchTeam: { flex: 1, fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: colors.tripLabel, textTransform: "uppercase" },
  matchBoxCourse: { marginTop: 8, paddingHorizontal: 14, textAlign: "center", fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: colors.cream },
  matchBoxFormat: { paddingHorizontal: 14, marginBottom: 6, textAlign: "center", fontFamily: fonts.regular, fontSize: 13, color: colors.avatarGold },
  matchNumber: { alignSelf: "center", fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.6, color: colors.tripGold },
  // 10 of air under MATCH n (owner 2026-12-30): the small THRU / TEE TIME label floats above the middle value and was
  // running into the match number. Now MATCH n stands alone, and the label and its value read as one pair. Same in every state.
  matchRow: { flexDirection: "row", alignItems: "center", minHeight: 41, marginTop: 10, paddingHorizontal: 10 },
  matchHalf: { flex: 1, flexDirection: "row", alignItems: "center", gap: 4, minWidth: 0 },
  // Nudged down 2px: with their tight lineHeight the names sat a touch above the match score / middle value.
  matchNames: { flex: 1, minWidth: 0, gap: 1, transform: [{ translateY: 2 }] },
  matchName: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 17, color: colors.white },
  matchScore: { fontFamily: fonts.bold, fontSize: 14, color: colors.white },
  onGlow: { color: colors.cream, textShadowColor: withAlpha(colors.ink, 0.8), textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } },
  matchMiddle: { width: 64, alignItems: "center", justifyContent: "center" },
  matchMiddleFinal: { width: 26 },
  matchMiddlePast: { width: 10 },
  matchAbove: { position: "absolute", bottom: "100%", left: -12, right: -12, marginBottom: 0, textAlign: "center" },
  matchThru: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: colors.white },
  matchStatus: { fontFamily: fonts.bold, fontSize: 14, color: colors.white },
  winTeamBox: { paddingTop: 0 },
  winCompact: { paddingTop: 0, paddingBottom: 6, gap: 3, borderBottomWidth: 0 },
  matchStats: { flexDirection: "row", marginHorizontal: 14, marginTop: 1 },
  roundStats: { flex: 1, flexDirection: "row", justifyContent: "space-around" },
  roundStatsLeft: { paddingRight: 8, marginRight: 8, borderRightWidth: 1, borderRightColor: withAlpha(colors.gold, 0.5) },
  // Label and number as tight as a pair of names on the match box (their gap 1).
  roundStat: { alignItems: "center", gap: 1, minWidth: 0 },
  roundStatLabel: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.1, color: colors.tripLabel },
  roundStatValue: { fontFamily: fonts.bold, fontSize: 14, minHeight: 17, color: colors.tripInk },
  // 16px under the Team / Indi pills (owner 2026-12-01).
  leaderboard: { marginHorizontal: gutter, marginTop: 16, paddingBottom: 5 },
  notInContention: { marginTop: 18, marginBottom: 2, fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: colors.tripLabel },
  dnfLine: { height: 1.5, marginTop: 10, marginBottom: 6, backgroundColor: colors.tripLabel, opacity: 0.6 },
  sitOutLine: { marginHorizontal: gutter, fontFamily: fonts.regular, fontSize: 13, color: colors.tripInk },
  lbScoring: { alignSelf: "flex-end", alignItems: "center", marginBottom: 6 },
  netLabel: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.avatarGold },
  // Labels sit 6px above the line (owner 2026-12-01).
  lbHead: { flexDirection: "row", alignItems: "flex-end", gap: 8, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: withAlpha(colors.white, 0.3) },
  lbCol: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.6, color: withAlpha(colors.white, 0.7), textAlign: "center" },
  lbPos: { width: 30, textAlign: "center" },
  lbNum: { width: 34, textAlign: "center" },
  // The word THRU is a little wider than its 34 column and was cut off (owner 2026-12-30): the label gets 6 more on each
  // side, taken out of the 8 gaps beside it, so it shows whole, still centered on the column, and no column moves.
  lbThruHead: { width: 46, marginHorizontal: -6 },
  // A tee time in the THRU column: the column's 34 plus 8 each side of the gaps around it, so "10:49 AM" has room on one line.
  lbTee: { width: 50, marginHorizontal: -8 },
  // THRU with a start mark: the same 34 column; the small mark sits at the top right of the number.
  lbThru: { width: 34, flexDirection: "row", justifyContent: "center", alignItems: "flex-start" },
  lbMark: { fontFamily: fonts.semibold, fontSize: 10, lineHeight: 12, color: colors.white },
  // A lowercase s is a short letter: lifted so its top lines up with where the * sits (owner 2026-12-30).
  lbMarkS: { marginTop: -2 },
  lbHcp: { width: 28, textAlign: "center" },
  // Same row as the Round leaderboard (components/round/Leaderboard.tsx): thin top line, rank in a cream chip.
  lbRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 12, borderTopWidth: 1, borderTopColor: withAlpha(colors.white, 0.08) },
  lbRankChip: { width: 30, height: 30, borderRadius: radius.chip, backgroundColor: colors.cream, alignItems: "center", justifyContent: "center" },
  pairRecord: { width: 52, textAlign: "center" },
  pairAvatars: { flexDirection: "row", width: 38 },
  pairAvatarBack: { marginLeft: -10 },
  pairRounds: { paddingLeft: 38, paddingBottom: 10, gap: 2 },
  lbRank: { fontFamily: fonts.bold, fontSize: 13, color: colors.page },
  lbName: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 19, color: colors.white },
  lbUser: { fontFamily: fonts.regular, fontSize: 12, color: withAlpha(colors.white, 0.7) },
  // The Predict line under a name: as wide as the name column less 16, so with the row's 8 gap it ends 24 from TOT.
  lbWinLine: { alignSelf: "stretch", marginRight: 16, marginTop: 1, gap: 2 },
  // With the HCP column showing (Net), a full line ends 16 from it (owner 2026-12-30): 8 here + the row's 8 gap.
  lbWinLineHcp: { marginRight: 8 },
  lbWinTrack: { height: 3, borderRadius: 1.5, backgroundColor: withAlpha(colors.white, 0.14), overflow: "hidden" },
  lbWinFill: { height: 3, minWidth: 2, borderRadius: 1.5, backgroundColor: colors.goldBright },
  lbWin: { fontFamily: fonts.regular, fontSize: 12, color: colors.goldBright },
  lbValue: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white, fontVariant: ["tabular-nums"] },
  slider: { flexDirection: "row", width: 132, padding: 2, borderRadius: radius.control, borderWidth: 1, borderColor: withAlpha(colors.gold, 0.6), backgroundColor: colors.page },
  sliderTab: { flex: 1, minHeight: 26, borderRadius: 9, borderWidth: 1, borderColor: "transparent", alignItems: "center", justifyContent: "center" },
  sliderTabOn: { borderColor: withAlpha(colors.avatarGold, 0.8), backgroundColor: withAlpha(colors.avatarGold, 0.1) },
  sliderText: { fontFamily: fonts.bold, fontSize: 11, color: withAlpha(colors.cream, 0.7) },
  sliderTextOn: { color: colors.cream },
  matchScoring: { marginHorizontal: gutter, alignItems: "flex-start" },
  pillSwitch: { flexDirection: "row", padding: 1, borderRadius: radius.pill, borderWidth: 1, borderColor: withAlpha(colors.white, 0.2) },
  pillSwitchTab: { minHeight: 26, paddingHorizontal: 12, borderRadius: radius.pill, justifyContent: "center" },
  pillSwitchOn: { backgroundColor: colors.cream },
  pillSwitchText: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.6, color: withAlpha(colors.white, 0.7) },
  pillSwitchTextOn: { color: colors.page },
  boardTabs: { marginTop: 12 },
  cardCell: { flex: 1, alignItems: "center", gap: 2 },
  cardHole: { fontFamily: fonts.semibold, fontSize: 11, color: colors.boardGold },
  cardPar: { fontFamily: fonts.regular, fontSize: 12, color: colors.boardInk },
  cardScore: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream, minHeight: 20 },
  matchResult: { fontFamily: fonts.bold, fontSize: 14, color: colors.goldBright },
  // 1pt wider than the screen on each side, so the straight side lines sit just off screen: only the bottom line and its
  // curves up into the screen edges show (owner 2026-11-27).
  // Team names centered on the TO WIN block; the scores sit in their own row underneath.
  teamTop: { flexDirection: "row", alignItems: "center", paddingTop: 10, paddingHorizontal: 14 },
  teamScores: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingBottom: 4 },
  projectedRow: { height: 14, marginBottom: 4, flexDirection: "row", alignItems: "center", justifyContent: "center" },
  projectedLabel: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.8, color: colors.tripLabel },
  projectedValue: { fontFamily: fonts.semibold, fontSize: 12, color: colors.tripInk, fontVariant: ["tabular-nums"] },
  toWinGap: { width: 80 },
  // Half the big team numbers (32 → 16), the same font; TODAY uses the TO WIN label's font (owner 2026-12-21).
  todayNum: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream, fontVariant: ["tabular-nums"] },
  // Today's numbers up a hair (owner 2026-12-30) so they sit level with the word TODAY.
  todayLift: { transform: [{ translateY: -1.5 }] },
  // 2px above the % (owner 2026-12-30: down 6, closer to the % number; was 8). The box stays the same height. Every line
  // box the same height so the numbers sit level with the word.
  projectedMid: { height: 20, marginTop: 26, marginBottom: 2, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  // Nudged down a hair (owner 2026-12-21: Spectral's digits sit high next to the caps label).
  projectedNum: { color: colors.white, lineHeight: 20, includeFontPadding: false, textAlignVertical: "center", transform: [{ translateY: 1 }] },
  projectedHalfLeft: { flex: 1, alignItems: "flex-end" },
  projectedHalfRight: { flex: 1, alignItems: "flex-start" },
  projectedWord: { lineHeight: 20, includeFontPadding: false, textAlignVertical: "center" },
  // Up close under TO WIN (owner 2026-12-21), laid over the big numbers' row so they don't move.
  todayMid: { position: "absolute", left: 0, right: 0, top: -2, height: 22, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  toWinBox: { width: 80, flexDirection: "row", justifyContent: "center" },
  toWinPart: { width: 80, alignItems: "center" },
  toWinLabel: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.1, color: colors.tripLabel },
  popup: { position: "absolute", left: gutter, right: gutter, borderRadius: 20, overflow: "hidden", padding: 16, gap: 12 },
  popupGlass: { borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.cream, 0.22) },
  popupSolid: { borderWidth: 1, borderColor: withAlpha(colors.cream, 0.18) },
  popupColumns: { flexDirection: "row", gap: 14 },
  popupTeamHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 6, paddingBottom: 6, marginBottom: 4, borderBottomWidth: 2 },
  popupTeam: { flex: 1, fontFamily: fonts.bold, fontSize: 16 },
  // The open board sits over the rest of the page so its pop-up covers the boxes under it.
  popupHost: { zIndex: 20 },
  // Hangs just under the board, on the page (scrolls with it), as long as it needs.
  popupHang: { top: "100%", marginTop: 8 },
  // See-through catcher over the page around the pop-up: a tap there closes it; scrolling still moves the page.
  popupBackdrop: { position: "absolute", left: 0, right: 0, top: -4000, bottom: -4000 },
  // The stat selector across the pop-up's top: Predict's Overall / Matches tabs (TripPredict paneRow / paneTab).
  popupTabs: { flexDirection: "row", alignSelf: "center", gap: 24 },
  popupTab: { paddingVertical: 6, paddingHorizontal: 2, borderBottomWidth: 2, borderBottomColor: "transparent", alignItems: "center" },
  popupTabOn: { borderBottomColor: colors.goldBright },
  popupTabText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.white },
  popupTabTextOn: { fontFamily: fonts.bold },
  popupRow: { flexDirection: "row", alignItems: "center", gap: 7, minHeight: 34 },
  popupName: { flex: 1, minWidth: 0, fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  popupPoints: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream, fontVariant: ["tabular-nums"] },
  popupZero: { color: withAlpha(colors.cream, 0.4) },
  win: { alignItems: "center", gap: 6, paddingHorizontal: 14, paddingTop: 8, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: withAlpha(colors.gold, 0.35), marginHorizontal: 14 },
  winPct: { fontFamily: fonts.bold, fontSize: 13, color: colors.white },
  winBar: { width: "100%", height: 5, borderRadius: 5, flexDirection: "row", overflow: "hidden", backgroundColor: withAlpha(colors.white, 0.12) },
  teamStats: { flexDirection: "row", paddingTop: 4, paddingBottom: 12, paddingHorizontal: 14 },
  teamStatsSide: { flex: 1, flexDirection: "row", justifyContent: "space-around" },
  teamStatsLeft: { borderRightWidth: 1, borderRightColor: withAlpha(colors.gold, 0.35) },
  teamStatLabel: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.4, color: withAlpha(colors.white, 0.7) },
  draftLine: { marginHorizontal: gutter, marginTop: 14, paddingVertical: 24, gap: 8, alignItems: "center", borderTopWidth: 1, borderTopColor: withAlpha(colors.avatarGold, 0.33) },
  draftTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream, textAlign: "center" },
  draftSub: { fontFamily: fonts.semibold, fontSize: 14, color: colors.avatarGold, textAlign: "center" },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
