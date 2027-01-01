import { createContext, useContext, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { SymbolView } from "expo-symbols";
import { competitionMatchOffset } from "@/lib/platform/competitionMatchNumber";
import { useFonts, Spectral_500Medium_Italic } from "@expo-google-fonts/spectral";
import { Animated, PanResponder, Pressable, StyleSheet, View, type StyleProp, type TextStyle } from "react-native";
import { Text } from "~/components/Text.tsx";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { formatHandicapIndex } from "@/lib/handicap/format";
import { parLabel } from "@/lib/platform/golfTab";
import { minusSign } from "~/lib/playBoxLook.ts";
import { courseNameSteps } from "@/lib/platform/courseShortName";
import { rankLeaderboard } from "@/lib/platform/golfLeaderboardOrder";
import { normalizeCompetitor, type GolfMatchPairing, type GolfMatchPreview } from "@/lib/platform/golfTripPreviewFixture";
import { nonIndividualRound } from "@/lib/platform/nonIndividualRound";
import { skinsCount } from "@/lib/platform/tripSkins";
import { matchCard, type MatchCard } from "@/lib/platform/matchCenter";
import { roundTeamNames } from "@/lib/platform/matchTeamNames";
import { teamPaint, type TeamPaint } from "@/lib/platform/teamPaint";
import { realEighteen } from "@/lib/platform/tripStats";
import { PLAYER_STAT_DEFS, playerStats, type TripRound } from "@/lib/platform/tripInsights";
import { compareStats, type StatComparison } from "@/lib/platform/liveRoundProfile";
import { roundStats } from "@/lib/profile/roundStats";
import { Avatar } from "~/components/Avatar.tsx";
import { ScoreMark } from "~/components/round/Leaderboard.tsx";
import { RoundGraphs } from "~/components/friends/RoundGraphs.tsx";
import { hasLiveStats, type LiveRoundHole } from "@/lib/platform/liveRounds";
import type { HoleStatus } from "@/lib/platform/holeStatus";
import { SlideUp } from "~/components/SlideUp.tsx";
import { roundKey } from "@/lib/platform/liveRoundEngagement";
import { useEngagementUi } from "~/components/friends/useEngagementUi.tsx";
import { useRoundTopBar } from "~/components/friends/RoundTopBar.tsx";
import { useEngagement } from "~/lib/useEngagement.ts";
import { GlassSegments } from "./GlassSegments.tsx";
import { CourseCardPopup } from "./CourseCardPopup.tsx";
import { GlassBacking, nativeGlass } from "~/components/Glass.tsx";
import { useWatchRound } from "~/lib/useWatchRound.ts";
import { apiGet, apiRaw } from "~/lib/api.ts";
import { tripScoringFromJson } from "@/lib/platform/tripScoring";
import type { MyProfileReply, ProfileModel } from "~/lib/profileTypes.ts";
import { colors as defaultColors, lift as defaultLift, maroonMastersColors, maroonMastersLift, fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";
import { useMaroonMastersMod, useTripColors } from "~/lib/tripModContext.ts";
import { useTripCollapse } from "~/lib/tripScroll.ts";
import { GoldBox } from "./GoldBox.tsx";
import { ShotMapSheet } from "~/components/gps/ShotMapSheet.tsx";
import { useShotMaps } from "~/lib/useShotMaps.ts";
import { shotHoles, type ShotSource } from "~/lib/shotMap.ts";
import { value as statValue, type TripStatsView } from "./TripStats.tsx";

/**
 * A player's public trip profile, opened from a name on the Golf tab's leaderboard (website PlayerPublicTripProfile,
 * TestFlight look): photo + name with Handicap · Sc. Avg. · Career Low from their profile rounds; a pill per round with
 * that round's front / back scorecard (or, for a team-ball round, who they played with and against); the round and
 * overall snapshot; and, with Player Stats on, this trip's numbers with where they rank and their own game numbers.
 */
type Numbers = ReturnType<typeof roundStats>;
type Snapshot = { position: string; total: string; roundScore: string; thru: string };
const cream = (alpha: number) => `rgba(251,248,241,${alpha})`;
/** The pinned bar's height once the big top has tucked away. */
const SLIM_BAR = 64;
/** Room under the top boxes for their drop shadow (the box's wide shadow reaches ~24pt down), so the clip doesn't cut it off. */
const SHADOW_ROOM = 28;
const ordinal = (n: number) => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th");

/** Their profile numbers from the server (someone else's public profile, or mine). Nothing on sample trips (no username). */
function useProfileNumbers(username: string | null | undefined, sample: boolean) {
  const [numbers, setNumbers] = useState<{ handicap: number | null; stats: Numbers; rounds?: TripRound[] } | null>(null);
  useEffect(() => {
    if (!username || sample) return;
    let live = true;
    const fromProfile = (profile: ProfileModel) => {
      const rounds = profile.rounds.status === "ok" ? profile.rounds.value : [];
      const stats = rounds.length ? roundStats(rounds) : null;
      // Their saved rounds too, for a Play round's Overall vs Today (owner 2026-12-07).
      if (live) setNumbers({ handicap: profile.modernStats?.handicapIndex ?? stats?.handicapIndex ?? null, stats, rounds: rounds.map((r) => ({ ...r, profileId: "me" })) });
    };
    void apiGet<{ status: string; profile?: ProfileModel }>(`/api/app/profile?view=user&username=${encodeURIComponent(username)}`).then(async (reply) => {
      if (!reply.ok) return;
      if (reply.data.status === "ok" && reply.data.profile) fromProfile(reply.data.profile);
      else if (reply.data.status === "self") {
        const mine = await apiGet<MyProfileReply>("/api/app/profile");
        if (mine.ok && mine.data.page?.status === "ok") fromProfile(mine.data.page.profile);
      }
    });
    return () => { live = false; };
  }, [username, sample]);
  return numbers;
}

type CardProps = {
  match: GolfMatchPreview; name: string; avatarUrl?: string | null; username?: string | null; net: boolean; stableford: boolean;
  holes: (number | null)[]; snapshot: Snapshot; tripStats?: TripStatsView; showStats: boolean; sample: boolean; sampleNumbers?: { handicap: number | null; stats: Numbers };
  /** One round on its own (a friend's Play round, or an event the viewer can't see): no round pills, no Overall column (owner 2026-12-07). */
  solo?: boolean;
  /** Under the name: a live round's LIVE / FINAL · thru · pace line (the live round sheet, owner 2026-12-07). */
  liveLine?: ReactNode;
  /** Under the snapshot box (the live round sheet's Open Balata Live). */
  footer?: ReactNode;
  /** A Play round in progress (solo): "{Name}'s Stats" = their saved rounds Overall vs this round Today (owner 2026-12-07). */
  today?: TripRound | null;
  /** Live reactions + comments (owner 2026-12-07): a box between the top and the scorecard, a reaction spot at the
   *  scorecard's bottom right (under 15–TOT), and one on each stat row between the stat and Overall. */
  aboveScorecard?: ReactNode;
  /** The round's comments: in the top card on the old card; attached under the scorecard on the live look (owner 2026-12-13). */
  headerContent?: ReactNode;
  /** The course this round is on. Defaults to the match's. */
  course?: string | null;
  /** The date / tee / yardage / rating / slope line. On a trip it's the round being played right now (from the live round). */
  teeDetails?: TeeDetails;
  /** Each round's course (trips): the course line follows the round tab, so each tab is that round's sheet (owner 2026-12-13). */
  courseOf?: (round: number) => string | null;
  /** Each round's date / tee / yardage / rating / slope from Trip Settings (trips, owner 2026-12-23); follows the round tab. */
  teeOf?: (round: number) => TeeDetails | null;
  /** Each round's competition formats (trips), under the course: Indi Comp / Team Comp (owner 2026-12-13). */
  formatsOf?: (round: number) => RoundFormats | null;
  /** Event round formats when the sheet is opened from a League or Tournament live round. */
  roundFormats?: RoundFormats | null;
  /** Round status displayed on the right of the compact header. */
  compactStatus?: string;
  cardReaction?: ReactNode;
  statReaction?: (statId: string, label: string) => ReactNode;
  /** The Play stats table's second column: "Today" while live, "This round" on a saved round (owner 2026-12-07). */
  todayLabel?: string;
  /** Open, shaded stats surface for live and saved round sheets. */
  atmosphericStats?: boolean;
  holeStats?: LiveRoundHole[];
  graphParsKnown?: boolean;
  statsTracking?: { putts: boolean; fairways: boolean; greens: boolean };
  /** The round tab picked (trip player sheet: reactions follow the shown round). */
  onRoundChange?: (round: number) => void;
  /** Tapping the name at the top (trip player sheet): open their real profile (owner 2026-12-16). */
  onNamePress?: () => void;
  /** The live look: tells the sheet when the slim bar (small photo, name, score) is showing, so it can hide its gear. */
  onCompactChange?: (compact: boolean) => void;
  /** Where this player's GPS shots on a round come from: its holes with shots open in 3D (owner 2026-12-31). */
  shotsOf?: (round: number) => ShotSource | null;
};

/**
 * The trip around a player sheet (owner 2026-12-13): which trip, and each player's account id by name. Set by the trip
 * page; with it, a player's sheet shows their live round's per-hole stats and the round's reactions + comments.
 */
export const TripPlayerLive = createContext<{ tripId: string; profileIdOf: (name: string) => string | null; courseOf?: (round: number) => string | null;
  /** The two teams' colors (left, right), for the Match page's card. */ paint?: [TeamPaint, TeamPaint];
  /** A round's course search handle (null = none picked, or typed by hand), for the scorecard-with-yardages pop-up. */ courseRefOf?: (round: number) => string | null;
  formatsOf?: (round: number) => RoundFormats | null; teeOf?: (round: number) => TeeDetails | null;
  /** Where a player's GPS shots on a round come from (tap a hole to see them, owner 2026-12-31). */ shotsOf?: (name: string, round: number) => ShotSource | null } | null>(null);

type TeeDetails = { date?: string | null; tee?: string | null; yards?: number | null; rating?: number | null; slope?: number | null };

/** A trip's "YYYY-MM-DD" shown like Play's round date ("Dec 23, 2026"); a date that's already words stays as it is. */
function sheetDate(date: string | null | undefined) {
  if (!date) return null;
  const when = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T12:00:00`) : /^\d{4}-\d{2}-\d{2}T/.test(date) ? new Date(date) : null;
  if (!when || Number.isNaN(when.getTime())) return date;
  return when.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

/** A round's competition formats: the individual and team format (null = that comp isn't on), or left out of the comp. */
export type RoundFormats = { indi: string | null; team: string | null; out: boolean };

/**
 * A trip player's sheet (owner 2026-12-13: Play's live sheet is the blueprint): the same live look as Play (stats switch
 * and reactions above the scorecard, Stats / Graphs), plus the trip's extras (Round 1 / 2 / … just above the scorecard,
 * Card / Match / Games, the Overall column).
 */
export function TripPlayerCard({ onClose, ...card }: CardProps & { onClose: () => void }) {
  const trip = useContext(TripPlayerLive);
  const profileId = !card.sample ? trip?.profileIdOf(card.name) ?? null : null;
  // The sheet is a pop-up over the trip: close it, then open their profile page (owner 2026-12-16).
  const username = !card.sample ? card.username : null;
  const shotsOf = card.sample ? undefined : (n: number) => trip?.shotsOf?.(card.name, n) ?? null;
  const onNamePress = username ? () => { onClose(); router.push({ pathname: "/profile/[username]", params: { username } }); } : undefined;
  return <SlideUp onClose={onClose} flushTop>
    {trip && profileId ? <TripLiveCard tripId={trip.tripId} profileId={profileId} card={{ courseOf: trip.courseOf, formatsOf: trip.formatsOf, teeOf: trip.teeOf, onNamePress, shotsOf, ...card }} />
      : <TripPlayerCardBody atmosphericStats courseOf={trip?.courseOf} formatsOf={trip?.formatsOf} teeOf={trip?.teeOf} onNamePress={onNamePress} shotsOf={shotsOf} {...card} />}
  </SlideUp>;
}

/** A trip player with an account: their live round (when it's this trip's round) and the shown round's reactions. */
function TripLiveCard({ tripId, profileId, card }: { tripId: string; profileId: string; card: CardProps }) {
  const [shownRound, setShownRound] = useState(card.match.round);
  const watch = useWatchRound(profileId);
  const live = watch.status === "live" && roundKey(watch.round) === `trip:${tripId}:${card.match.round}` ? watch.round : null;
  // The comments box is there from the start and while another round's load (owner 2026-12-13): empty, same size.
  const engagement = useEngagement(profileId, `trip:${tripId}:${shownRound}`);
  // The comments page's round graph (owner 2026-12-20) needs hole scores, which are only in hand for the round being
  // played right now. Another round (yesterday's, Round 1 while on Round 2): tags, no graph, until those scores load here.
  const commentsRound = live && shownRound === card.match.round ? { holes: live.holes, final: live.status === "final", parsKnown: live.parsKnown } : null;
  // Follow / Like / Send / Share on the Comments row, for the round shown (owner 2026-12-24: trips get the same row as Play).
  const bar = useRoundTopBar({ profileId, roundKey: `trip:${tripId}:${shownRound}`, username: card.username ?? null, name: card.name,
    live: !!live && live.status === "live" && shownRound === card.match.round });
  const engagementUi = useEngagementUi(engagement, !engagement.engagement, commentsRound, bar.socialRow);
  // The round being played right now: its own tee line from the live round (owner 2026-12-23), like Play's sheet.
  const liveTee = live ? { date: live.startedAt, tee: live.tee, yards: live.totalYards, rating: live.teeRating, slope: live.teeSlope } : card.teeDetails;
  // The likes / follows / send lists open inside this sheet (iOS shows one pop-up at a time).
  return <>
    <TripPlayerCardBody atmosphericStats {...card} {...engagementUi} teeDetails={liveTee} onRoundChange={setShownRound} course={live?.course || card.match.course}
      holeStats={live?.holes} statsTracking={live?.tracked} graphParsKnown={live?.parsKnown ?? false} />
    {bar.innerSheet}
  </>;
}

const NO_PARS: null[] = Array<null>(18).fill(null);
type MatchSheetProps = { match: GolfMatchPreview; pairing: GolfMatchPairing; number: number; net: boolean; teamNames: [string, string]; paint: [TeamPaint, TeamPaint];
  predictOn: boolean; showStats: boolean; roundStarted: boolean; course: string | null; format: string | null; onClose: () => void };
let MatchSheetView: ComponentType<MatchSheetProps> | null = null;
/** TripGolf.tsx hands over its match slide-up (it imports this file, so this file can't import it back). */
export function setPlayerCardMatchSheet(view: ComponentType<MatchSheetProps>): void { MatchSheetView = view; }
const DEFAULT_MATCH_PAINT = teamPaint(undefined);
/** Formats where a side plays one ball, so it has one score (not one per player). Fourball is not one of them. */
const SHARED_BALL = /alt(ernate)?[\s-]*shot|foursomes?|scramble|shamble|chapman|greensomes?/i;
/** The Card page before it has been measured: the stats switch row (25.6 + 5) and two nines of three 30pt rows, 12 apart. */
const CARD_PAGE_HEIGHT = 223;

/** From the photo's left edge to the sheet's 16pt gutter (2) plus the gap between the photo and the words beside it (24). */
const PHOTO_TO_COURSE = 26;

/**
 * The pars of a trip round that isn't the one on screen and has no scores yet (a round still to come). They are saved
 * with the round when the organizer picks its course, so any trip member can read them. Null = not a trip, no round
 * asked for, or that round has no course / pars yet. Each round is asked for once while the sheet is open.
 */
function useUpcomingRoundPar(roundNumber: number | null): number[] | null {
  const tripId = useContext(TripPlayerLive)?.tripId ?? null;
  const [pars, setPars] = useState<Record<string, number[] | null>>({});
  const key = tripId && roundNumber ? `${tripId}:${roundNumber}` : null;
  const known = key ? key in pars : true;
  useEffect(() => {
    if (!key || known) return;
    let on = true;
    void apiRaw<{ scoring?: unknown }>(`/api/golf-trips/${encodeURIComponent(tripId!)}/scoring?round=${roundNumber}`).then(({ status, body }) => {
      const found = status >= 200 && status < 300 ? tripScoringFromJson(body?.scoring)?.pars?.pars : null;
      if (on) setPars((old) => ({ ...old, [key]: found?.length === 18 ? found : null }));
    }).catch(() => { if (on) setPars((old) => ({ ...old, [key]: null })); });
    return () => { on = false; };
  }, [key, known, tripId, roundNumber]);
  return key ? pars[key] ?? null : null;
}

/** The card itself, for a sheet that's already open (the live round sheet keeps one slide-up while it loads). */
export function TripPlayerCardBody({ match, name, avatarUrl, username, net, stableford, holes, snapshot, tripStats, showStats, sample, sampleNumbers, solo = false, liveLine, footer, today, aboveScorecard, headerContent, course, teeDetails, courseOf, formatsOf, teeOf, compactStatus, cardReaction, statReaction, todayLabel = "Today", atmosphericStats = false, holeStats, graphParsKnown = false, statsTracking, onRoundChange, onNamePress, onCompactChange, shotsOf }: CardProps) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const round = match.round;
  const [selected, setSelected] = useState(round);
  const [statsVisible, setStatsVisible] = useState(false);
  const trackingOff = statsTracking != null && !hasLiveStats(statsTracking, holeStats ?? []);
  const [cardPage, setCardPage] = useState<"Card" | "Match" | "Games">("Card");
  const [statsPage, setStatsPage] = useState<"Stats" | "Graphs">("Stats");
  const loadedNumbers = useProfileNumbers(username, sample);
  const numbers = sample ? sampleNumbers ?? loadedNumbers : loadedNumbers;
  const teamRound = nonIndividualRound(match, selected, name);
  const pairing = !solo ? match.matches.find(p => (p.round ?? round) === selected && [p.left, p.right].some(side => side && normalizeCompetitor(side).golfers.some(g => g.name === name))) : undefined;
  const skins = !solo ? match.skins?.find(g => g.round === selected && (!g.players || g.players.includes(name))) : undefined;
  // Card · Match · Games (owner 2026-12-13): Match is always there between them (blank when this round has no match).
  const cardPages: ("Card" | "Match" | "Games")[] = ["Card", ...(pairing || (atmosphericStats && !solo) ? ["Match" as const] : []), ...(skins ? ["Games" as const] : [])];
  const shownCardPage = cardPages.includes(cardPage) ? cardPage : "Card";
  const past = match.roundStandings?.find((item) => item.round === selected && (item.standingsRound ?? item.round) === selected);
  const pastRow = past ? rankLeaderboard(past.leaderboard, { net, stableford }).find((row) => row.golfer.name === name) : undefined;
  const available = selected === round || !!pastRow;
  const shown: Snapshot = selected !== round && pastRow
    ? { position: pastRow.position, total: parLabel(net ? pastRow.netTotal : pastRow.total), roundScore: parLabel(net ? pastRow.netToday : pastRow.today), thru: pastRow.thru } : snapshot;
  // This round's strokes so far (owner 2026-12-08: the TOT column moved to the snapshot; it counts up as holes go in).
  // A round that hasn't been played yet (owner 2026-12-24): once its course is picked, the card shows that course's pars.
  // That goes for the round the sheet opens on too, when the trip hasn't started and no pars came with the page.
  const hasPar = match.par.some((p) => p != null);
  const upcomingPar = useUpcomingRoundPar(!sample && !past && (selected !== round || !hasPar) ? selected : null);
  // While that course's card loads, the boxes stay and are empty (owner 2026-12-24): never another round's pars.
  const shownPar = selected === round ? (hasPar ? match.par : upcomingPar ?? match.par) : past?.par ?? upcomingPar ?? NO_PARS;
  // The Match page's card: each side's score on every hole (a pair's better ball) and who is up after it, from the same
  // hole scores as the Card page. A round with no pars in hand yet still lays out its 18 boxes.
  const matchPaint = useContext(TripPlayerLive)?.paint ?? DEFAULT_MATCH_PAINT;
  const [cardHeight, setCardHeight] = useState(CARD_PAGE_HEIGHT);
  const matchView = useMemo(() => {
    if (!pairing) return null;
    const known = shownPar.length > 0 && shownPar.every((p): p is number => typeof p === "number");
    const par = known ? shownPar as number[] : Array<number>(18).fill(0);
    const leaderboard = selected === round ? match.leaderboard : past?.leaderboard ?? [];
    return matchCard({ ...match, round: selected, par, leaderboard }, pairing, net && known);
  }, [pairing, shownPar, selected, round, match, past, net]);
  const mySide: "left" | "right" = pairing?.right && normalizeCompetitor(pairing.right).golfers.some((g) => g.name === name) ? "right" : "left";
  // The match slide-up (the Golf tab's, handed over by TripGolf.tsx), for the round and match shown on the Match page.
  const [matchOpen, setMatchOpen] = useState(false);
  const matchSheetProps = (): MatchSheetProps | null => {
    if (!pairing || !matchView) return null;
    const known = shownPar.length > 0 && shownPar.every((p): p is number => typeof p === "number");
    const inRound = match.matches.filter((p) => (p.round ?? round) === selected);
    return {
      match: { ...match, round: selected, par: known ? shownPar as number[] : match.par, leaderboard: selected === round ? match.leaderboard : past?.leaderboard ?? [] },
      pairing, number: competitionMatchOffset(match, selected) + inRound.indexOf(pairing) + 1, net, teamNames: matchNames, paint: matchPaint,
      predictOn: false, showStats, roundStarted: matchView.played > 0, course: courseOf?.(selected) ?? (selected === round ? course ?? match.course : null) ?? null,
      format: formatsOf?.(selected)?.team ?? (selected === round ? match.format : null) ?? null, onClose: () => setMatchOpen(false),
    };
  };
  // Teams with no names yet are Maroon and White (owner 2026-12-24), the same two their colors default to.
  const matchNames = useMemo((): [string, string] => { const [a, b] = roundTeamNames(match, selected); return [a === "Team A" ? "Maroon" : a, b === "Team B" ? "White" : b]; }, [match, selected]);
  const matchFormat = formatsOf?.(selected)?.team ?? (selected === round ? match.format : "") ?? "";
  const sheetProps = MatchSheetView && atmosphericStats ? matchSheetProps() : null;
  const matchSheet = sheetProps && MatchSheetView ? <MatchSheetView {...sheetProps} /> : null;
  const cardHoles = selected === round ? holes : pastRow?.holes ?? Array<null>(18).fill(null);
  const played = cardHoles.filter((h): h is number => typeof h === "number");
  // GPS shots on the shown round: read again when a score goes in.
  const shots = useShotMaps([teamRound ? null : shotsOf?.(selected) ?? null], played.length)[0];
  const [shotHole, setShotHole] = useState<number | null>(null);
  const roundTotal = played.length ? String(played.reduce((a, b) => a + b, 0)) : null;
  // On a trip (owner 2026-12-16): Trip Handicap (the handicap the trip plays them off), Trip Average and Trip Low (real
  // 18-hole trip rounds only). A Play round keeps their profile numbers.
  const tripRow = !solo ? tripStats?.players.find((p) => p.name === name) : undefined;
  const tripLow = tripRow ? (tripStats?.rounds ?? []).filter((r) => r.profileId === tripRow.profileId && realEighteen(r) && r.total != null)
    .reduce<number | null>((low, r) => low == null || r.total! < low ? r.total! : low, null) : null;
  // The handicap the trip used for the round shown (else their latest trip round's, else their handicap now).
  const hcps = tripStats?.handicaps ?? {};
  const latestHcp = Object.keys(hcps).map(Number).sort((a, b) => b - a).map((n) => tripRow ? hcps[n]?.[tripRow.profileId] : undefined).find((v) => v != null);
  // Blank until the trip's first round starts (owner 2026-12-20).
  const tripHcp = tripStats?.started === false ? null : (tripRow ? hcps[selected]?.[tripRow.profileId] : undefined) ?? latestHcp ?? numbers?.handicap ?? null;
  // Short trip labels (owner 2026-12-23): Trip Hdc, Trip Avg, Trip Low.
  const top: [string, string][] = !solo && tripStats ? [["Trip Hdc", formatHandicapIndex(tripHcp)],
    ["Trip Avg", tripRow?.scoringAvg == null || !tripRow.rounds ? "—" : String(tripRow.scoringAvg)], ["Trip Low", tripLow == null ? "—" : String(tripLow)]]
    : [["Handicap", formatHandicapIndex(numbers?.handicap)],
    ["Sc. Avg.", numbers?.stats?.average18 == null ? "—" : String(numbers.stats.average18)], ["Career Low", numbers?.stats?.best18 ? String(numbers.stats.best18.total) : "—"]];
  // Side by side under the profile (owner 2026-12-23): the round on the left, the trip (Overall) on the right.
  const roundSnapshot = atmosphericStats ? <View style={[styles.snapshot, styles.snapshotLive]} accessibilityLabel="Round snapshot">
    {/* A small header on the top left of each box (owner 2026-12-23): Round # and Trip, so you can tell them apart. */}
    {/* A Play round (owner 2026-12-30): the same left box in the same place and size as a trip sheet's, with no header
        over it and no right box (the right half stays empty). */}
    <SnapshotColumn compact hideTitle={solo} title={solo ? "This round" : `Round ${selected}`} cells={[["Tot", !teamRound && available ? roundTotal ?? "—" : "—"], ["+/−", !teamRound && available ? shown.roundScore || "—" : "—"], ["Thru", !teamRound && available ? shown.thru.replace(/^Thru\s*/i, "") || "—" : "—"]]} />
    {/* The Trip box is the whole competition as it stands now (owner 2026-12-30): the same on every round, never that round's standings. */}
    {solo ? <View style={{ flex: 1 }} /> : <SnapshotColumn compact title="Trip" cells={[["Position", snapshot.position || "—"], ["+/−", snapshot.total || "—"]]} />}
  </View> : null;
  const roundCount = Math.max(match.roundCount, round);
  // Scroll down: the big top (photo, name, numbers) tucks away and a slim bar (small photo + name, left) stays pinned;
  // scroll all the way back to the top: the big top comes back (owner 2026-12-06).
  const [topHeight, setTopHeight] = useState(0);
  const scrollY = useRef(new Animated.Value(0)).current;
  const outlineLift = useMaroonMastersMod() ? maroonMastersLift : defaultLift;
  // The big top comes back only at the very top of the list, not on a small scroll up (owner 2026-12-06).
  const collapse = useTripCollapse({ revealAtTop: true, minRange: topHeight });
  const bigTop = topHeight ? { height: collapse.progress.interpolate({ inputRange: [0, 1], outputRange: [topHeight + SHADOW_ROOM, SHADOW_ROOM] }),
    opacity: collapse.progress.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: "clamp" }) } : null;
  const slimBar = { height: collapse.progress.interpolate({ inputRange: [0, 1], outputRange: [SHADOW_ROOM, SLIM_BAR + SHADOW_ROOM] }),
    opacity: collapse.progress.interpolate({ inputRange: [0.4, 1], outputRange: [0, 1], extrapolate: "clamp" }) };

  // The header stays in the scroll content; a compact overlay fades in as the header scrolls away.
  const compactStart = Math.max(0, topHeight - SLIM_BAR - 32);
  const compactEnd = Math.max(compactStart + 1, topHeight - SLIM_BAR);
  const compactOpacity = topHeight ? scrollY.interpolate({ inputRange: [compactStart, compactEnd], outputRange: [0, 1], extrapolate: "clamp" }) : 0;
  // The slim bar starting to show: the sheet's gear goes away (owner 2026-12-19); back at the top it returns.
  const compactNow = useRef(false);
  const liveScroll = (y: number) => {
    scrollY.setValue(y);
    const compact = topHeight > 0 && y > compactStart;
    if (compact !== compactNow.current) { compactNow.current = compact; onCompactChange?.(compact); }
  };
  // Round 1 / 2 / …: inside the card box on the old card; on the live look, out on the page above Card / Match / Games
  // (owner 2026-12-13).
  const pickRound = (n: number) => { setSelected(n); onRoundChange?.(n); };
  const roundNumbers = Array.from({ length: roundCount }, (_, i) => i + 1);
  // The live look (owner 2026-12-13): the Golf tab's round tabs (gold Liquid Glass rounded rectangles), one fixed height.
  const roundTabs = atmosphericStats
    ? <ScrollView horizontal style={styles.roundGlassRow} showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: gutter }}>
      <GlassSegments bare fit corner={radius.control} label="Player rounds" style={styles.roundGlass} value={String(selected)} onPress={(id) => pickRound(Number(id))}
        items={roundNumbers.map((n) => ({ id: String(n), text: `Round ${n}` }))} />
    </ScrollView>
    : <ScrollView horizontal style={styles.roundTabsRow} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.roundTabs} accessibilityRole="tablist" accessibilityLabel="Player rounds">
      {roundNumbers.map((n) => <Pressable key={n} accessibilityRole="tab" accessibilityState={{ selected: selected === n }} onPress={() => pickRound(n)}
        style={[styles.roundTab, selected === n && styles.roundTabOn]}><Text style={[styles.roundTabText, selected === n && styles.roundTabTextOn]}>Round {n}</Text></Pressable>)}
    </ScrollView>;
  // The course of the round shown: today's from the live round, any other from the trip's schedule (owner 2026-12-13).
  const shownCourseFull = (selected === round ? course || courseOf?.(round) || match.course : courseOf?.(selected) || "Course TBD") ?? "";
  // The round shown's date / tee / yardage / rating / slope (owner 2026-12-23): the live round's own for the round being
  // played, filled in from Trip Settings; any other round tab, Trip Settings'.
  const saved = teeOf?.(selected) ?? null;
  const fromLive = selected === round ? teeDetails : undefined;
  const shownTee: TeeDetails = { date: fromLive?.date || saved?.date, tee: fromLive?.tee || saved?.tee, yards: fromLive?.yards ?? saved?.yards,
    rating: fromLive?.rating ?? saved?.rating, slope: fromLive?.slope ?? saved?.slope };
  const shownDate = sheetDate(shownTee.date);
  const ratingSlope = [shownTee.rating != null ? shownTee.rating.toFixed(1) : null, shownTee.slope != null ? String(shownTee.slope) : null].filter(Boolean).join("/");
  // The course line works out how much of the name fits; it starts over when its space changes width.
  const [courseWidth, setCourseWidth] = useState(0);
  // A trip sheet (owner 2026-12-24): the gold boxes sit under the photo row now, so the space under the photo is free and
  // the course name runs the whole width of the sheet, from 16 off the left edge. The date's line above it is always
  // there on a trip sheet (blank with no date): it is what keeps the course line below the photo. A Play round's sheet is
  // laid out the same way (owner 2026-12-30).
  const [photoWidth, setPhotoWidth] = useState(0);
  const courseReach = photoWidth ? { marginLeft: -(photoWidth + PHOTO_TO_COURSE) } : null;
  useFonts({ Spectral_500Medium_Italic });
  // Under the three numbers, the date about 12 below them (owner 2026-12-23, comps taken out): the round's date, course,
  // tee, yardage and rating/slope on the right, like Play's round sheet.
  // Tap the date / course / tee / yardage / rating block on a trip sheet (owner 2026-12-24): the course's scorecard with yardages.
  const courseRefOf = useContext(TripPlayerLive)?.courseRefOf;
  const [courseCardOpen, setCourseCardOpen] = useState(false);
  const opensCourseCard = !solo && !sample && !!courseRefOf && shownCourseFull !== "Course TBD";
  const detailLines = [shownTee.tee || null, shownTee.yards != null ? `${shownTee.yards.toLocaleString()} yds` : null, ratingSlope || null].filter((line): line is string => !!line);
  const roundInfo = atmosphericStats ? <View style={styles.roundInfoLive}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${shownCourseFull}. Shows the scorecard with yardages.`} disabled={!opensCourseCard} onPress={() => setCourseCardOpen(true)}
      style={({ pressed }) => [styles.courseDetailsLive, styles.courseDetailsFixed, pressed && { opacity: 0.7 }]}>
      {/* A trip sheet keeps the date's line even with no date (owner 2026-12-24), so the course name never moves up. */}
      <View style={styles.courseDetailSlot}><Text style={styles.courseDetailText} numberOfLines={1}>{shownDate || " "}</Text></View>
      <View style={[styles.courseWrapLive, courseReach]} onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width); setCourseWidth((old) => old === w ? old : w); }}>
        {courseWidth > 0 && <OneLineCourse key={`${shownCourseFull}-${courseWidth}`} name={shownCourseFull} style={[styles.courseLine, styles.courseLineLive]} />}
      </View>
      {/* Tee, yardage, rating / slope: each in its own measured line. A trip sheet always has all three lines (the missing
          ones blank, at the bottom), so the block is one exact height whatever the round has (owner 2026-12-24). */}
      {[0, 1, 2].map((i) => detailLines[i] ?? " ").map((text, i) =>
        <View key={i} style={styles.courseDetailSlot}><Text style={styles.courseDetailText} numberOfLines={1}>{text}</Text></View>)}
    </Pressable>
  </View> : null;
  const identity = <View style={[styles.headerIdentity, atmosphericStats && styles.headerIdentityLive]}>
    {onNamePress
      ? <Pressable onPress={onNamePress} accessibilityRole="link" accessibilityLabel={`${name}, view profile`} hitSlop={8}><Text style={[styles.name, atmosphericStats && styles.liveName]} numberOfLines={1}>{name}</Text></Pressable>
      : <Text style={[styles.name, atmosphericStats && styles.liveName]} numberOfLines={1}>{name}</Text>}
    <View style={[styles.topStats, atmosphericStats && styles.topStatsLive]} accessibilityLabel="Player numbers">
      {top.map(([label, value]) => <View key={label} style={{ alignItems: "flex-start", gap: 1 }}><Text style={[styles.topValue, atmosphericStats && styles.liveTopValue]}>{value}</Text><Text style={[styles.topLabel, atmosphericStats && styles.liveTopLabel]}>{label}</Text></View>)}
    </View>
    {roundInfo}
    {liveLine}
  </View>;
  const playerHeader = <GoldBox flushTop topGlow={false} outline="none" style={styles.headerBox}>
    <View style={[styles.header, atmosphericStats ? styles.headerLive : headerContent ? { paddingBottom: 16 } : undefined]}>
      {atmosphericStats ? <View style={styles.headerStackLive}>
        <View style={styles.profileRowLive}>
          <View style={styles.photoSnapshotLive} onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width); setPhotoWidth((old) => old === w ? old : w); }}>
            <View style={styles.photoLive}><Avatar name={name} photoUrl={avatarUrl} size={120} /></View>
          </View>
          {identity}
        </View>
        <View style={[styles.snapshotSpaceLive, solo && styles.snapshotSpaceSolo]}>{roundSnapshot}</View>
      </View> : <>
        <Avatar name={name} photoUrl={avatarUrl} size={120} />
        {identity}
      </>}
    </View>
    {!atmosphericStats && headerContent}
  </GoldBox>;

  return (
      <SafeAreaView style={styles.page} edges={[]}>
        {!atmosphericStats && <>
        <Animated.View style={[styles.clip, slimBar]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <GoldBox flushTop topGlow={false} outline="none" corner={0} style={styles.slimBox}>
            <View style={styles.slim}><Avatar name={name} photoUrl={avatarUrl} size={36} /><Text style={styles.slimName} numberOfLines={1}>{name}</Text></View>
            <View pointerEvents="none" style={[styles.slimLine, { backgroundColor: outlineLift.goldLine, height: outlineLift.goldWidth }]} />
          </GoldBox>
        </Animated.View>
        <Animated.View style={[styles.clip, bigTop]}>
          <View onLayout={(e) => { const next = e.nativeEvent.layout.height; setTopHeight((height) => height === next ? height : next); }}>{playerHeader}</View>
        </Animated.View>
        </>}
        <ScrollView onScroll={atmosphericStats ? (event) => liveScroll(Math.max(0, event.nativeEvent.contentOffset.y)) : collapse.onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingTop: atmosphericStats ? 0 : 12, paddingBottom: 40, gap: 12 }}>
          {atmosphericStats && <View onLayout={(event) => { const height = event.nativeEvent.layout.height; setTopHeight((old) => old === height ? old : height); }}>{playerHeader}</View>}
          {aboveScorecard}
          {atmosphericStats && !solo && roundTabs}
          {atmosphericStats && cardPages.length > 1 && <View style={styles.statsTabs} accessibilityRole="tablist" accessibilityLabel="Round card sections">{cardPages.map(tab => {
            // Match, once chosen, shows a small "go there" arrow (owner 2026-12-24): tap Match again and the match slide-up comes up.
            const goes = tab === "Match" && shownCardPage === "Match" && !!matchSheet;
            return <Pressable key={tab} accessibilityRole="tab" accessibilityState={{ selected: shownCardPage === tab }} accessibilityHint={goes ? "Opens the match" : undefined}
              onPress={() => goes ? setMatchOpen(true) : setCardPage(tab)} style={styles.statsTab}><View><Text style={[styles.statsTabText, shownCardPage === tab && styles.statsTabTextOn]}>{tab}</Text>
              {/* Beside the word, not in line with it, so "Match" doesn't move when the arrow shows. */}
              {goes && <View pointerEvents="none" style={styles.statsTabGo}><SymbolView name="arrow.up.right" size={10} weight="bold" tintColor={colors.avatarGold} /></View>}</View><View style={[styles.statsTabLine, shownCardPage === tab && styles.statsTabLineOn]} /></Pressable>; })}</View>}
          <GoldBox outline="none" corner={atmosphericStats ? 0 : undefined} style={[styles.scorecardBox, atmosphericStats && { paddingTop: 8 }]}>
            {(!atmosphericStats || shownCardPage === "Card") && <View onLayout={(e) => { const h = Math.round(e.nativeEvent.layout.height); setCardHeight((old) => old === h ? old : h); }}>
            {(atmosphericStats || cardReaction) && <View style={styles.cardReaction}>
              {atmosphericStats && (trackingOff ? <View style={styles.statsOffPill} accessibilityLabel="Stats off"><Text style={styles.sliderTextOn}>Stats Off</Text></View> : <StatsSlider value={statsVisible} onChange={setStatsVisible} />)}
              <View style={{ flex: 1 }} />
              {cardReaction}
            </View>}
            {!solo && !atmosphericStats && roundTabs}
            {teamRound ? <View accessibilityLabel="Team round summary" style={{ gap: 8 }}>
              <Text style={styles.empty}>No Individual data due to {teamRound.format}</Text>
              <View style={styles.teamRow}><Text style={styles.snapLabel}>Partner</Text><Text style={styles.teamValue}>{teamRound.partners.join(" & ") || "Not assigned"}</Text></View>
              <View style={styles.teamRow}><Text style={styles.snapLabel}>Competitors</Text><Text style={styles.teamValue}>{teamRound.competitors.join(" & ") || "Not assigned"}</Text></View>
              <Text style={styles.teamResult}>{teamRound.result}</Text>
            </View> : <>
              <Scorecard keepEmpty par={shownPar} holes={cardHoles} stats={atmosphericStats && !trackingOff && statsVisible ? (selected === round && holeStats?.length ? holeStats : blankStats(shownPar)) : undefined}
                shotHoles={shotHoles(shots?.holes, cardHoles)} onShotHole={setShotHole} />
            </>}
            </View>}
            {/* The Match page (owner 2026-12-24): the match's own card, exactly as tall as the Card page so nothing moves when you switch. */}
            {atmosphericStats && shownCardPage === "Match" && <MatchScorecard height={cardHeight} card={matchView} par={shownPar} names={matchNames} paint={matchPaint} mine={mySide}
              shared={SHARED_BALL.test(matchFormat)} singles={/singles?/i.test(matchFormat)} />}
            {atmosphericStats && shownCardPage === "Games" && skins && <View style={{ gap: 8 }}><Text style={styles.sectionTitle}>Skins</Text><Text style={styles.teamValue}>{skins.net ? "Net scoring" : "Gross scoring"}</Text>
              {/* The player's skins this round (owner 2026-12-24: off the leaderboard, here instead). */}
              {selected === round && <View style={styles.teamRow}><Text style={styles.snapLabel}>Skins won</Text><Text style={styles.teamValue}>{skinsCount(match)?.get(name) ?? 0}</Text></View>}</View>}
            {/* Comments attached to the card (owner 2026-12-13), every live round sheet. */}
            {atmosphericStats && headerContent ? <View style={styles.cardComments}>{headerContent}</View> : null}
          </GoldBox>
          {atmosphericStats && <GlassSegments label="Round statistics" style={styles.statsSelector} value={statsPage} onPress={setStatsPage}
            items={[{ id: "Stats", text: "Stats" }, { id: "Graphs", text: "Graphs" }]} />}
          <StatsSurface atmospheric={atmosphericStats}>
          {!atmosphericStats && (
          <View style={styles.snapshot} accessibilityLabel="Round snapshot">
            <SnapshotColumn title={solo ? "This round" : `Round ${selected}`} cells={[["Tot", !teamRound && available ? roundTotal ?? "—" : "—"], ["+/−", !teamRound && available ? shown.roundScore || "—" : "—"], ["Thru", !teamRound && available ? shown.thru.replace(/^Thru\s*/i, "") || "—" : "—"]]} />
            {!solo && <View style={styles.snapDivider} />}
            {!solo && <SnapshotColumn title="Overall" cells={[["Position", snapshot.position || "—"], ["+/−", snapshot.total || "—"]]} />}
          </View>
          )}
          {(!atmosphericStats || statsPage === "Stats") ? <>
          {showStats && (solo && today !== undefined ? <TodayNumbers name={name} numbers={numbers} today={today} statReaction={statReaction} label={todayLabel} atmospheric={atmosphericStats} /> : <TripNumbers name={name} stats={tripStats} statReaction={statReaction} atmospheric={atmosphericStats} />)}
          </> : <RoundGraphs holes={selected === round ? holeStats ?? [] : []} parsKnown={selected === round && graphParsKnown} />}
          </StatsSurface>
          {footer}
        </ScrollView>
        {matchOpen && matchSheet}
        {shotHole !== null && shots && <ShotMapSheet hole={shotHole} par={shownPar} players={[{ name, map: shots, scores: cardHoles, source: shotsOf?.(selected) ?? null }]} onClose={() => setShotHole(null)} />}
        {courseCardOpen && <CourseCardPopup courseRef={courseRefOf?.(selected) ?? null} course={shownCourseFull} tee={shownTee.tee ?? null} pars={shownPar} ratingSlope={ratingSlope || null} onClose={() => setCourseCardOpen(false)} />}
        {atmosphericStats && <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.pinnedHeader, { opacity: compactOpacity }]}>
          <GoldBox flushTop topGlow={false} outline="none" corner={0} style={styles.slimBox}>
            <View style={styles.slim}><Avatar name={name} photoUrl={avatarUrl} size={36} /><Text style={styles.slimName} numberOfLines={1}>{name}</Text>{compactStatus ? <Text style={styles.slimStatus} numberOfLines={1}>{compactStatus}</Text> : null}</View>
            <View style={[styles.slimLine, { backgroundColor: outlineLift.goldLine, height: outlineLift.goldWidth }]} />
          </GoldBox>
        </Animated.View>}
      </SafeAreaView>
  );
}

function StatsSlider({ value, onChange }: { value: boolean; onChange: (value: boolean) => void }) {
  const palette = useTripColors();
  const styles = palette === defaultColors ? defaultStyles : modStyles;
  const position = useRef(new Animated.Value(value ? 1 : 0)).current;
  const current = useRef(value);
  current.current = value;
  useEffect(() => { Animated.spring(position, { toValue: value ? 1 : 0, useNativeDriver: true, damping: 20, stiffness: 250 }).start(); }, [value, position]);
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 5 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderMove: (_, g) => position.setValue(Math.max(0, Math.min(1, (current.current ? 1 : 0) + g.dx / 76))),
    onPanResponderRelease: (_, g) => { const next = ((current.current ? 1 : 0) + g.dx / 76) >= 0.5; onChange(next); Animated.spring(position, { toValue: next ? 1 : 0, useNativeDriver: true, damping: 20, stiffness: 250 }).start(); },
    onPanResponderTerminate: () => Animated.spring(position, { toValue: current.current ? 1 : 0, useNativeDriver: true }).start(),
  }), [onChange, position]);
  return <View style={styles.slider} {...pan.panHandlers} accessibilityRole="radiogroup" accessibilityLabel="Scorecard stats">
    <Animated.View pointerEvents="none" style={[styles.sliderSelection, { transform: [{ translateX: position.interpolate({ inputRange: [0, 1], outputRange: [0, 76] }) }] }]} />
    {[false, true].map(on => <Pressable key={String(on)} accessibilityRole="radio" accessibilityState={{ checked: value === on }} onPress={() => onChange(on)} style={styles.sliderOption}><Text style={[styles.sliderText, value === on && styles.sliderTextOn]}>{on ? "Stats On" : "Stats Off"}</Text></Pressable>)}
  </View>;
}

/** Unboxed, softly lit surface is reusable without changing the ordinary trip player card. */
function StatsSurface({ atmospheric, children }: { atmospheric: boolean; children: ReactNode }) {
  const palette = useTripColors();
  const styles = palette === defaultColors ? defaultStyles : modStyles;
  if (!atmospheric) return <GoldBox outline="none" style={styles.restBox}>{children}</GoldBox>;
  return <LinearGradient colors={[palette.tripTileTop, palette.boardTop, palette.darkBackground]} locations={[0, 0.38, 1]} style={styles.restBox}>{children}</LinearGradient>;
}

/** Front nine over back nine, 10 columns each so they line up (OUT, then IN; the total is in the snapshot, owner
 *  2026-12-08); birdies circled, bogeys boxed. Slightly larger type to use the room the TOT column left. */
/** Stats on with no stats yet (owner 2026-12-13): the rows still open, every hole blank. */
/**
 * The Match page's card (owner 2026-12-24), `height` tall (the Card page's height, so switching pages moves nothing).
 * One nine at a time: the front nine first, swipe left for the back nine. The left column (Hole, Par and the names) holds
 * still while the holes slide. The rows fit the format, the player's own side on top:
 *   - own-ball pairs (Fourball): Hole, Par, player, player, their side's score, Match, the other side's score, player, player;
 *   - one against one (Singles): Hole, Par, player, Match, player;
 *   - one ball a side (Alternate Shot, Scramble…): Hole, Par, both names with their one score, Match, both names.
 * Match = a box in the color of the side that is up with how many up in gold; AS when level. `card` null = no match for
 * the player this round: the format's rows with a dash where each name will go. Tapping a name, a side or the Match row opens who is playing who.
 */
function MatchScorecard({ height, card, par, names, paint, mine, shared, singles }: { height: number; card: MatchCard | null; par: (number | null)[]; names: [string, string]; paint: [TeamPaint, TeamPaint]; mine: "left" | "right";
  /** One ball a side: a side has one score, not one per player. */ shared: boolean; /** One against one (only read while no match is picked: the names' rows to hold). */ singles: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [versus, setVersus] = useState(false);
  const [pageWidth, setPageWidth] = useState(0);
  const other = mine === "left" ? "right" : "left";
  const index = (side: "left" | "right") => side === "left" ? 0 : 1;
  const first = (name: string) => name.trim().split(/\s+/)[0] ?? name;
  type Row = { key: string; label: string; color?: string; bold?: boolean; taps?: boolean; look?: "hole" | "par" | "match"; cell: (hole: number) => number | null };
  const sideScore = (side: "left" | "right") => (h: number) => card?.holes[h]?.[side] ?? null;
  const sideRows = (side: "left" | "right"): Row[] => {
    const tint = paint[index(side)].onDark;
    const team: Row = { key: `${side}-team`, label: names[index(side)], color: tint, bold: true, taps: true, cell: sideScore(side) };
    const golfers = card?.[side] ?? [];
    // No match picked yet (owner 2026-12-24): the same rows the format will have, with a dash where each name will go.
    if (!golfers.length) {
      const blank = (i: number): Row => ({ key: `${side}-${i}`, label: "—", cell: () => null });
      if (shared) return [{ ...team, label: "— / —" }];
      if (singles) return [{ ...team, label: "—" }];
      return side === mine ? [blank(0), blank(1), team] : [team, blank(0), blank(1)];
    }
    // One ball a side: both names, one score. One against one: the player's own row is the side's row.
    if (shared || golfers.length === 1) return [{ ...team, label: golfers.map((g) => first(g.name)).join(" / "), cell: shared ? sideScore(side) : (h) => golfers[0].holes[h] ?? null }];
    const players = golfers.map((g, i): Row => ({ key: `${side}-${i}`, label: first(g.name), taps: true, cell: (h) => g.holes[h] ?? null }));
    // The side's own score sits next to the Match row: under its players on top, above them on the bottom.
    return side === mine ? [...players, team] : [team, ...players];
  };
  const rows: Row[] = [
    { key: "hole", label: "Hole", look: "hole", cell: (h) => h + 1 },
    { key: "par", label: "Par", look: "par", cell: (h) => par[h] ?? null },
    ...sideRows(mine),
    { key: "match", label: "Match", look: "match", taps: true, cell: (h) => card?.holes[h]?.lead ?? null },
    ...sideRows(other),
  ];
  const open = card ? () => setVersus(true) : undefined;
  const total = (row: Row, start: number) => {
    const values = Array.from({ length: 9 }, (_, i) => row.cell(start + i));
    return values.every((v) => v !== null) ? (values as number[]).reduce((a, b) => a + b, 0) : null;
  };
  const cells = (row: Row, start: number) => <>
    {Array.from({ length: 9 }, (_, i) => {
      const value = row.cell(start + i);
      if (row.look === "match") {
        const up = value === null || value === 0 ? null : paint[value > 0 ? 0 : 1];
        return <View key={i} style={styles.scCell}>
          {value !== null && <View style={[styles.matchUp, up && { backgroundColor: up.base }]} accessibilityLabel={value === 0 ? "All square" : `${names[value > 0 ? 0 : 1]} ${Math.abs(value)} up`}>
            <Text style={up ? styles.matchUpText : styles.matchLevelText}>{value === 0 ? "AS" : Math.abs(value)}</Text>
          </View>}
        </View>;
      }
      return <View key={i} style={styles.scCell}><Text style={[styles.scText, row.look === "hole" && { color: colors.avatarGold, fontSize: 13 }, row.look === "par" && { color: cream(0.7) }, row.bold && { fontFamily: fonts.bold }]}>{value ?? ""}</Text></View>;
    })}
    <View style={[styles.scCell, styles.scTotal]}>
      <Text style={[styles.scText, { fontFamily: fonts.bold }, row.look === "hole" && { color: colors.avatarGold, fontSize: 13 }, row.look === "par" && { color: cream(0.7) }]}>
        {row.look === "hole" ? (start === 0 ? "OUT" : "IN") : row.look === "match" ? "" : total(row, start) ?? ""}</Text>
    </View>
  </>;
  const line = (row: Row, children: ReactNode) => row.taps && open
    ? <Pressable key={row.key} accessibilityRole="button" accessibilityLabel={`${row.label}. Shows who is playing who.`} onPress={open} style={[styles.scRow, styles.matchCardRow]}>{children}</Pressable>
    : <View key={row.key} style={[styles.scRow, styles.matchCardRow]}>{children}</View>;
  // Who is playing who: each side's names one above the other, "Vs" between them, the player's side on the left. It sits
  // over the card (not a second pop-up: the sheet is already one), and a tap anywhere closes it.
  const people = (side: "left" | "right") => <View style={styles.versusSide}>
    {(card?.[side] ?? []).map((golfer) => <Text key={golfer.name} style={[styles.versusName, { color: paint[index(side)].onDark }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{golfer.name}</Text>)}
  </View>;
  return <View style={{ height, flexDirection: "row" }} accessibilityLabel="Match scorecard">
    {/* Hole, Par and the names: this column holds still. */}
    <View style={styles.matchLabels}>
      {rows.map((row) => line(row, <Text style={[styles.matchLabel, row.color ? { color: row.color } : null, row.bold && { fontFamily: fonts.bold }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{row.label}</Text>))}
    </View>
    {/* The holes: the front nine, then swipe for the back nine, one whole page at a time. */}
    <View style={{ flex: 1, minWidth: 0 }} onLayout={(e) => { const w = Math.floor(e.nativeEvent.layout.width); setPageWidth((old) => old === w ? old : w); }}>
      {pageWidth > 0 && <ScrollView horizontal pagingEnabled bounces={false} showsHorizontalScrollIndicator={false} style={{ height }} accessibilityLabel="Front nine, then back nine">
        {[0, 9].map((start) => <View key={start} style={{ width: pageWidth, height }} accessibilityLabel={start === 0 ? "Front nine" : "Back nine"}>
          {rows.map((row) => line(row, cells(row, start)))}
        </View>)}
      </ScrollView>}
    </View>
    {versus && card && <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setVersus(false)} style={[StyleSheet.absoluteFill, styles.versusOver]}>
      <View style={styles.versusBox} accessibilityRole="summary">
        <GlassBacking radius={22} />
        {people(mine)}
        <Text style={styles.versusVs}>Vs</Text>
        {people(other)}
      </View>
    </Pressable>}
  </View>;
}

const blankStats = (par: (number | null)[]): LiveRoundHole[] => par.map((p, i) => ({ hole: i + 1, par: p ?? 0, yards: null, strokes: null, putts: null, fairway: null, green: null }));

/**
 * THE trip scorecard (the player sheet's; also a record's drop-down, owner 2026-12-24). `lit` = hole numbers outlined in
 * gold (the holes that set a record); `putts` adds a Putts row. A nine with no par (a 9-hole card) is left off.
 */
export function Scorecard({ par, holes, stats, lit, putts, keepEmpty = false, scoreLabel, status, extraRows, shotHoles: withShots, onShotHole }: { par: (number | null)[]; holes: (number | null)[]; stats?: LiveRoundHole[]; lit?: number[]; putts?: (number | null)[];
  /** No pars in hand yet (they are still loading): keep both nines on screen with empty boxes, so the card never goes away and comes back (owner 2026-12-24). */ keepEmpty?: boolean;
  /** Round Summary (owner 2026-12-30): the Score row's name ("YOU"), each hole's attest status (green / red / grey box, 18 long),
   *  and more score rows right under it (the player I keep score for). All optional: without them the card is as it always was. */
  scoreLabel?: string; status?: HoleStatus[]; extraRows?: { label: string; holes: (number | null)[]; status?: HoleStatus[] }[];
  /** Hole numbers with GPS shots; tapping one opens them (owner 2026-12-31). */ shotHoles?: number[]; onShotHole?: (hole: number) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const sum = (values: (number | null | undefined)[]) => { const played = values.filter((v): v is number => typeof v === "number"); return played.length ? played.reduce((a, b) => a + b, 0) : null; };
  type Column = { label: string; par: number | null; score: number | null; putts: number | null; total?: boolean; lit?: boolean };
  const nine = (start: number): Column[] => Array.from({ length: 9 }, (_, i) => ({ label: String(start + i + 1), par: par[start + i] ?? null, score: holes[start + i] ?? null, putts: putts?.[start + i] ?? null, lit: !!lit?.includes(start + i + 1) }));
  const both: Column[][] = [
    [...nine(0), { label: "OUT", par: sum(par.slice(0, 9)), score: sum(holes.slice(0, 9)), putts: sum(putts?.slice(0, 9) ?? []), total: true }],
    [...nine(9), { label: "IN", par: sum(par.slice(9, 18)), score: sum(holes.slice(9, 18)), putts: sum(putts?.slice(9, 18) ?? []), total: true }],
  ];
  // A nine with no pars is a nine that isn't played (a 9-hole round), so it is left out.
  const withPars = both.filter((columns) => columns.some((c) => !c.total && c.par !== null));
  const rows = withPars.length || !keepEmpty ? withPars : both;
  // The rows, top to bottom: Hole, Par, Score, any extra score rows (the player I keep), Putts.
  type Line = { key: "label" | "par" | "score" | "putts"; id: string; head: string; scores?: (number | null)[]; status?: HoleStatus[] };
  const lines: Line[] = [
    { key: "label", id: "label", head: "Hole" }, { key: "par", id: "par", head: "Par" },
    { key: "score", id: "score", head: scoreLabel ?? "Score", status },
    ...(extraRows ?? []).map((row, r): Line => ({ key: "score", id: `extra${r}`, head: row.label, scores: row.holes, status: row.status })),
    ...(putts ? [{ key: "putts", id: "putts", head: "Putts" } as Line] : []),
  ];
  const statusWord = { agreed: "scores match", mismatch: "scores don't match", open: "not finished" } as const;
  return <View style={{ gap: 12 }} accessibilityLabel="Scorecard">
    {rows.map((columns, n) => <View key={n} accessibilityLabel={columns[0].label === "1" ? "Front nine" : "Back nine"}>
      {lines.map((line, k) => <View key={line.id} style={styles.scRow}>
        <Text style={styles.scHead} numberOfLines={1}>{line.head}</Text>
        {columns.map((c, i) => {
          // An extra row carries its own scores; its OUT / IN is the sum of its nine. `from` = this nine's first hole
          // index: on a back-nine card the only row shown is holes 10 to 18, so the row's position can't be used.
          const from = Number(columns[0].label) - 1;
          const own = line.scores ? (c.total ? sum(line.scores.slice(from, from + 9)) : line.scores[from + i] ?? null) : null;
          const value = line.scores ? own : c[line.key];
          const text = value === null || value === "" ? "" : String(value);
          const mark = line.key === "score" && !c.total && typeof value === "number" && c.par !== null ? value - c.par : 0;
          // A record's holes: a thin gold column outline down the nine's rows.
          const litStyle = c.lit && [styles.scLit, k === 0 && styles.scLitTop, k === lines.length - 1 && styles.scLitBottom];
          // Attest status (Round Summary): a tint behind the box, never a size change.
          const state = !c.total && c.par !== null ? line.status?.[from + i] : undefined;
          const opens = !c.total && onShotHole && withShots?.includes(Number(c.label));
          const Cell = opens ? Pressable : View;
          return <Cell key={i} style={[styles.scCell, c.total && styles.scTotal, litStyle, state && styles.scState, state === "agreed" && styles.scAgreed, state === "mismatch" && styles.scMismatch, state === "open" && styles.scOpen]}
            {...(state ? { accessible: true, accessibilityLabel: `Hole ${c.label}: ${text || "no score"}, ${statusWord[state]}` } : null)}
            {...(opens ? { onPress: () => onShotHole(Number(c.label)), hitSlop: 2, ...(line.key === "label" ? { accessibilityRole: "button" as const, accessibilityLabel: `Hole ${c.label}. See the shots.` } : null) } : null)}>
            {mark ? <ScoreMark value={value as number} par={c.par!} size={22} fontSize={15} color={colors.white} ringColor={cream(0.75)} />
              : <Text style={[styles.scText, line.key === "label" && { color: colors.avatarGold, fontSize: 13 }, line.key === "par" && { color: cream(0.7) }, c.total && { fontFamily: fonts.bold }]}>{text}</Text>}
          </Cell>;
        })}
      </View>)}
      {stats && ([ ["FWY", "fairway"], ["GIR", "green"], ["PUT", "putts"] ] as const).map(([label, key]) => <View key={key} style={styles.scRow}>
        <Text style={styles.scHead}>{label}</Text>
        {columns.map((column, i) => {
          if (!column.total && key === "fairway" && column.par === 3) {
            return <View key={i} style={styles.scCell}><Text style={[styles.scText, { color: colors.white }]} accessibilityLabel="Fairway not applicable">–</Text></View>;
          }
          if (column.total && key !== "putts") {
            const attempts = stats.filter(h => h.hole > n * 9 && h.hole <= (n + 1) * 9 && h[key] != null && (key !== "fairway" || h.par >= 4));
            const hits = attempts.filter(h => h[key] === "center").length;
            return <View key={i} style={[styles.scCell, styles.scTotal]} accessible accessibilityLabel={`${label}: ${hits} hits out of ${attempts.length} recorded opportunities`}><View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}><Text style={[styles.scText, { fontSize: 13, fontFamily: fonts.bold, transform: [{ translateY: -3 }] }]}>{hits}</Text><Text style={[styles.scText, { fontSize: 13, transform: [{ translateY: -1 }] }]}>/</Text><Text style={[styles.scText, { fontSize: 13, fontFamily: fonts.bold, transform: [{ translateY: 1 }] }]}>{attempts.length}</Text></View></View>;
          }
          const value = column.total
            ? sum(stats.filter(h => h.hole > n * 9 && h.hole <= (n + 1) * 9).map(h => h.putts))
            : stats.find(h => h.hole === n * 9 + i + 1)?.[key];
          const text = value == null ? "" : typeof value === "number" ? String(value) : ({ center: "\u2713", left: "\u2190", right: "\u2192", up: "\u2191", down: "\u2193" } as const)[value];
          return <View key={i} style={[styles.scCell, column.total && styles.scTotal]}><Text style={[styles.scText, typeof value === "string" && { color: value === "center" ? colors.gainOnDark : colors.lossOnDark }]}>{text}</Text></View>;
        })}
      </View>)}
    </View>)}
  </View>;
}

/**
 * A course's scorecard in the round sheet's look (owner 2026-12-23, the course page from Play's course search): front nine
 * over back nine, OUT / IN, in the same gold box, with the picked tee's yards, Par and Hcp instead of scores.
 */
/** `flush` = square corners, for a card that runs edge to edge like the round sheet's (course page, owner 2026-12-23). */
export function CourseScorecard({ par, yards, hcp, teeName, flush = false }: { par: number[]; yards: (number | null)[]; hcp: (number | null)[]; teeName: string; flush?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const sum = (values: (number | null | undefined)[]) => { const known = values.filter((v): v is number => typeof v === "number"); return known.length ? known.reduce((a, b) => a + b, 0) : null; };
  const hasYards = yards.some((y) => y != null), hasHcp = hcp.some((h) => h != null);
  const nines = par.length > 9 ? [0, 9] : [0];
  const head = { label: "Hole", yards: teeName, par: "Par", hcp: "Hcp" } as const;
  const keys = (["label", ...(hasYards ? ["yards" as const] : []), "par", ...(hasHcp ? ["hcp" as const] : [])] as const);
  return <GoldBox outline="none" corner={flush ? 0 : undefined} style={styles.scorecardBox}>
    <View style={{ gap: 12 }} accessibilityLabel={`Scorecard, ${teeName} tees`}>
      {nines.map((start) => {
        const end = Math.min(start + 9, par.length);
        const cell = (key: (typeof keys)[number], i: number) => key === "label" ? String(i + 1) : key === "par" ? par[i] : key === "yards" ? yards[i] : hcp[i];
        const total = (key: (typeof keys)[number]) => key === "label" ? (nines.length === 2 ? (start ? "IN" : "OUT") : "TOT") : key === "hcp" ? "" : sum((key === "par" ? par : yards).slice(start, end));
        return <View key={start} accessibilityLabel={start ? "Back nine" : "Front nine"}>
          {keys.map((key) => <View key={key} style={styles.scRow}>
            <Text style={styles.scHead} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{head[key]}</Text>
            {[...Array.from({ length: end - start }, (_, n) => cell(key, start + n)), total(key)].map((value, i, all) => {
              const isTotal = i === all.length - 1;
              const text = value == null || value === "" ? (key === "label" || isTotal ? "" : "–") : String(value);
              return <View key={i} style={[styles.scCell, isTotal && styles.scTotal]}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={[styles.scText, key === "label" && { color: colors.avatarGold, fontSize: 13 },
                  (key === "par" || key === "hcp") && { color: cream(0.7) }, key === "yards" && { fontSize: 13 }, isTotal && { fontFamily: fonts.bold }]}>{text}</Text>
              </View>;
            })}
          </View>)}
        </View>;
      })}
    </View>
  </GoldBox>;
}

function SnapshotColumn({ title, cells, hideTitle = false, compact = false }: { title: string; cells: [string, string][]; hideTitle?: boolean; compact?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={[{ flex: 1, minWidth: 0 }, compact && styles.snapshotColumnCompact]} accessibilityLabel={`${title} snapshot`}>
    {!hideTitle && <Text style={[styles.snapTitle, compact && styles.snapTitleCompact]} numberOfLines={1}>{title}</Text>}
    <View style={[styles.snapPill, compact && styles.snapPillCompact]}>{cells.map(([label, value]) => <View key={label} style={{ flex: 1, alignItems: "center" }}><Text style={[styles.snapLabel, compact && styles.snapLabelCompact]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{label}</Text><Text style={[styles.snapValue, compact && styles.snapValueCompact]}>{minusSign(value)}</Text></View>)}</View>
  </View>;
}

/**
 * A Play round's "{Name}'s Stats" (owner 2026-12-07): the 5 boxes from their saved rounds, then every stat as Overall
 * (saved rounds) · Today (this round so far) · effect: ▼ / ▲ by how much, green when today beats their average, red when
 * it's worse. Par 3s / 4s / 5s in strokes (4.87).
 */
function TodayNumbers({ name, numbers, today, statReaction, label = "Today", atmospheric = false }: { name: string; numbers: { stats: Numbers; rounds?: TripRound[] } | null; today: TripRound | null; statReaction?: (statId: string, label: string) => ReactNode; label?: string; atmospheric?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const rows = useMemo(() => compareStats(numbers?.rounds ?? [], today), [numbers, today]);
  const stats = numbers?.stats;
  const boxes: [string, string | null][] = [["Rounds", stats ? String(stats.rounds) : null], ["Avg", stats?.average18 == null ? null : String(stats.average18)],
    ["Putts", stats?.putting?.perRound != null ? stats.putting.perRound.toFixed(1) : null], ["FWY", stats?.driving ? `${stats.driving.fairwayPct}%` : null], ["GIR", stats?.approach ? `${stats.approach.girPct}%` : null]];
  const first = name.trim().split(/\s+/)[0] || name;
  return <View style={styles.section} accessibilityLabel={`${first}'s stats`}>
    <Text style={styles.sectionTitle}>{`${first}'s Stats`}</Text>
    <View style={[styles.tripTop, atmospheric && styles.openGrid]}>
      {boxes.map(([label, shown]) => <View key={label} style={[styles.tripTopCell, atmospheric && styles.openTopCell]}><Text style={styles.cellLabel}>{label}</Text><Text style={styles.cellValue}>{shown ?? "—"}</Text></View>)}
    </View>
    <View style={[styles.statRow, styles.todayHead]}>
      <Text style={[styles.statName, styles.headText]}>Stat</Text>
      {statReaction ? <View style={styles.reactionCell} /> : null}
      <Text style={[styles.todayCell, styles.headText]}>Overall</Text>
      <Text style={[styles.todayCell, styles.headText]} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
      <Text style={[styles.effectCell, styles.headText]} accessibilityLabel="Effect"> </Text>
    </View>
    {rows.map((row) => <View key={row.id} style={styles.statRow} accessibilityLabel={`${row.label}: overall ${shownStat(row, row.overall)}, today ${shownStat(row, row.today)}`}>
      <Text style={styles.statName} numberOfLines={1}>{row.label}</Text>
      {statReaction ? <View style={styles.reactionCell}>{statReaction(row.id, row.label)}</View> : null}
      <Text style={styles.todayCell}>{shownStat(row, row.overall)}</Text>
      <Text style={styles.todayCell}>{shownStat(row, row.today)}</Text>
      <Text style={[styles.effectCell, row.better === true && { color: EFFECT_GOOD }, row.better === false && { color: EFFECT_BAD }]}>{effectText(row)}</Text>
    </View>)}
    <Text style={styles.note}>{label === "Today" ? "Overall from their rounds on Balata · Today from this round so far." : "Overall from their rounds on Balata · This round from this card."}</Text>
  </View>;
}

/** Green = better than their average, red = worse (the Stats tab's tones). */
const EFFECT_GOOD = "#8fd0a5", EFFECT_BAD = "#e08a8a";
function shownStat(row: StatComparison, n: number | null): string {
  if (n === null) return "—";
  if (row.par) return n.toFixed(2);
  return statValue(row.unit, n);
}
/** "▼ .89" / "▲ 1.20" / "▲ 12%": which way today moved from their average, and by how much. */
function effectText(row: StatComparison): string {
  if (row.diff === null || row.diff === 0) return "";
  const size = Math.abs(row.diff);
  // The same decimal places as the stat itself (owner 2026-12-07): par 3s / 4s / 5s 2 (4.87 → .89), scoring average 1
  // (+8.4 → .4), percents whole numbers.
  const places = statDecimals(row);
  const text = size.toFixed(places);
  const amount = row.unit === "pct" ? `${text}%` : size < 1 ? text.replace(/^0/, "") : text;
  return Number(text) === 0 ? "" : `${row.diff < 0 ? "▼" : "▲"} ${amount}`;
}
/** How many decimals the stat shows (shownStat / the Stats tab's value): to par uses 1 once it's 3 or more, like the Overall. */
function statDecimals(row: StatComparison): number {
  if (row.par) return 2;
  if (row.unit === "pct") return 0;
  if (row.unit === "num") return 1;
  return Math.abs(row.overall ?? row.today ?? 0) >= 3 ? 1 : 2;
}

/** "This trip": their row of the Stats tab, then every Individual stat with their place on the trip (ties share a place). */
function TripNumbers({ name, stats, statReaction, atmospheric = false }: { name: string; stats?: TripStatsView; statReaction?: (statId: string, label: string) => ReactNode; atmospheric?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const leaders = useMemo(() => {
    if (!stats?.rounds?.length) return [];
    const names = new Map(stats.players.map((p) => [p.profileId, p.name]));
    return playerStats(stats.rounds, (id) => names.get(id) ?? id);
  }, [stats]);
  const me = stats?.players.find((p) => p.name === name);
  const one = (n: number | null | undefined) => n == null ? null : n.toFixed(1);
  const pct = (n: number | null | undefined) => n == null ? null : `${n}%`;
  return <View style={styles.section} accessibilityLabel="This trip's stats">
    <Text style={styles.sectionTitle}>This trip</Text>
    <View style={[styles.tripTop, atmospheric && styles.openGrid]}>
      {([["Rounds", me ? String(me.rounds) : null], ["Avg", one(me?.scoringAvg)], ["Putts", one(me?.puttsAvg)], ["FWY", pct(me?.fairwayPct)], ["GIR", pct(me?.greenPct)]] as const)
        .map(([label, shown]) => <View key={label} style={[styles.tripTopCell, atmospheric && styles.openTopCell]}><Text style={styles.cellLabel}>{label}</Text><Text style={styles.cellValue}>{shown ?? "—"}</Text></View>)}
    </View>
    {PLAYER_STAT_DEFS.map((def) => {
      const ranking = leaders.find((s) => s.id === def.id)?.ranking ?? [];
      const mine = ranking.find((r) => r.name === name);
      const place = mine ? 1 + ranking.filter((r) => def.higher ? r.value > mine.value : r.value < mine.value).length : null;
      return <View key={def.id} style={styles.statRow}>
        <Text style={styles.statName} numberOfLines={1}>{def.label}</Text>
        {statReaction ? <View style={styles.reactionCell}>{statReaction(def.id, def.label)}</View> : null}
        <Text style={styles.statMine}>{mine ? statValue(def.unit, mine.value) : "—"}</Text>
        <Text style={styles.statPlace}>{place ? `${ordinal(place)} of ${ranking.length}` : ""}</Text>
      </View>;
    })}
    <Text style={styles.note}>{stats?.trip ? "From this trip's submitted rounds." : "Shows once rounds are submitted."}</Text>
  </View>;
}

/**
 * The course on one line (owner 2026-12-19): the longest version of its name that fits. It starts at the everyday name
 * and, each time the words spill onto a second line, steps down to the next shorter one; the shortest gets "…" if even
 * that is too long. The box around it is one line tall, so nothing moves while it works it out.
 */
function OneLineCourse({ name, style }: { name: string; style: StyleProp<TextStyle> }) {
  const steps = useMemo(() => courseNameSteps(name), [name]);
  const [step, setStep] = useState(0);
  const last = step >= steps.length - 1;
  const shown = steps[Math.min(step, steps.length - 1)] ?? "";
  return <Text style={style} numberOfLines={last ? 1 : undefined} accessibilityLabel={steps[0] || undefined}
    onTextLayout={last ? undefined : (event) => { if (event.nativeEvent.lines.length > 1) setStep((now) => now + 1); }}>{shown || " "}</Text>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  headerBox: {},
  pinnedHeader: { position: "absolute", left: 0, right: 0, top: 0, zIndex: 2 },
  // Clips the tucking box but leaves room below it for its shadow; the negative margin keeps the room out of the layout.
  clip: { overflow: "hidden", paddingBottom: SHADOW_ROOM, marginBottom: -SHADOW_ROOM },
  slimBox: { height: SLIM_BAR, justifyContent: "flex-end" },
  // Left-aligned: small photo, then the name. Sits low enough to clear the grab line at the top.
  slim: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: gutter, paddingBottom: 10 },
  slimLine: { position: "absolute", left: 0, right: 0, bottom: 0 },
  slimStatus: { flexShrink: 0, textAlign: "right", fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  slimName: { flex: 1, minWidth: 0, fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  header: { flexDirection: "row", alignItems: "center", gap: 44, paddingHorizontal: gutter, paddingVertical: 24 },
  headerLive: { flexDirection: "row", alignItems: "flex-start", gap: 0, paddingHorizontal: 6, paddingTop: 6, paddingBottom: 0 },
  headerStackLive: { flex: 1, minWidth: 0 },
  profileRowLive: { flexDirection: "row", alignItems: "stretch" },
  photoSnapshotLive: { width: "32%", minWidth: 120, flexShrink: 0, marginLeft: 12, marginTop: 8, alignItems: "stretch" },
  // The two gold boxes, side by side across the sheet, 16 from each edge (the header already pads 6).
  // Tight under the date / course / tee / rating block (owner 2026-12-24): the gold boxes start 12 below its last line.
  // The words beside the photo end 16 above this row and each box's "Round n" / "Trip" header takes 20, so the row is
  // pulled up 24 (16 - 24 + 20 = 12). That leaves the headers nearly level with the rating / slope line, a little below it.
  snapshotSpaceLive: { marginHorizontal: gutter - 6, marginTop: -24, paddingBottom: 12 },
  // A Play round's one box (no header) starts 16 below the course name (owner 2026-12-30), on the left beside the tee /
  // yardage / rating lines, which stay on the right. Those three lines and their gaps take 39 under the course name and
  // the words end 16 above this row, so the row is pulled up 39 (16 + 39 - 39 = 16).
  snapshotSpaceSolo: { marginTop: -39 },
  // Comps (left) and the round's course details (right), one row between the profile and the gold boxes.
  // Right of the photo, under the three numbers; ends 16 from the sheet's edge (the header already pads 6).
  roundInfoLive: { alignSelf: "stretch", flexDirection: "row", marginTop: 12, paddingRight: gutter - 6 },
  photoLive: { width: "100%", flexShrink: 0 },
  headerIdentity: { flexShrink: 1, minWidth: 0, alignItems: "center" },
  headerIdentityLive: { flex: 1, marginLeft: 24, marginTop: 32, marginBottom: 16, alignSelf: "flex-start", alignItems: "flex-start", justifyContent: "flex-start", gap: 0, minWidth: 0 },
  liveName: { alignSelf: "stretch", textAlign: "left", fontSize: 22, lineHeight: 26 },
  courseWrap: { paddingHorizontal: gutter, paddingBottom: 16 },
  // Only as wide as its words (owner 2026-12-23): Indi Comp starts at the round box's left edge, Team Comp close beside
  // it, and the course on the right gets the rest of the row.
  competitionStackLive: { flexShrink: 0, maxWidth: "55%", flexDirection: "row", justifyContent: "flex-start", gap: 10 },
  leftText: { textAlign: "left" },
  formatCol: { alignItems: "flex-start", flexShrink: 1 },
  // Date, course, tees and rating / slope sit on the right (owner 2026-12-19), 16 from the edge of the sheet.
  courseDetailsLive: { flex: 1, minWidth: 0, alignItems: "flex-end", gap: 1 },
  // Each line is 15 tall so the tops and tails of the letters aren't shaved off (owner 2026-12-24; 12 was too tight for
  // this font). The -1.5 above and below keeps every line exactly where it was: 12 of room each, nothing moves.
  // A trip sheet's block is always five lines tall (date, course, tee, yardage, rating / slope: 12 + 22 + 12 + 12 + 12 and
  // four gaps of 1), whatever is missing (owner 2026-12-24): less to read, but the top box and the gold boxes under it
  // never change size or place.
  courseDetailsFixed: { height: 74 },
  // One small line's room: exactly 12, set here and not left to the letters (their own height can come out a hair
  // different from line to line and with the phone's text size, which is what made the boxes below creep).
  courseDetailSlot: { alignSelf: "stretch", height: 12, justifyContent: "center" },
  courseDetailText: { width: "100%", textAlign: "right", fontFamily: fonts.semibold, fontSize: 11, lineHeight: 15, marginVertical: -1.5, color: cream(0.8) },
  courseWrapLive: { alignSelf: "stretch", height: 20, overflow: "hidden", marginTop: 2, paddingHorizontal: 0, paddingBottom: 0 },
  formatOut: { textAlign: "right", fontFamily: fonts.italic, fontSize: 11, lineHeight: 14, color: withAlpha(colors.cream, 0.7) },
  formatLabel: { textAlign: "right", fontFamily: fonts.italic, fontSize: 11, lineHeight: 14, color: withAlpha(colors.cream, 0.7) },
  formatName: { textAlign: "right", fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, color: colors.cream },
  courseLine: { textAlign: "center", fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: colors.cream },
  courseLineLive: { textAlign: "right", fontSize: 15, lineHeight: 20 },
  cardComments: { marginTop: 14, marginHorizontal: -10, marginBottom: -4, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: withAlpha(colors.cream, 0.16) },
  name: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  topStats: { flexDirection: "row", gap: 22, marginTop: 8 },
  // The three numbers sit together on the left (owner 2026-12-23), not spread across the row.
  topStatsLive: { alignSelf: "flex-start", justifyContent: "flex-start", gap: 20, marginTop: 10 },
  liveTopValue: { fontSize: 18, lineHeight: 24, transform: [{ translateY: 0 }] },
  liveTopLabel: { fontSize: 11, lineHeight: 14 },
  topValue: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 22, color: colors.cream },
  topLabel: { fontFamily: fonts.semibold, fontSize: 11, color: colors.avatarGold },
  roundTabs: { gap: 10, paddingHorizontal: gutter, paddingBottom: 16 },
  roundTabsRow: { marginHorizontal: -10 },
  roundGlassRow: { flexGrow: 0, height: 40 },
  roundGlass: { marginHorizontal: 0, gap: 4 },
  roundTab: { minHeight: 32, paddingHorizontal: 15, borderRadius: radius.pill, borderWidth: 1, borderColor: withAlpha(colors.avatarGold, 0.55), justifyContent: "center" },
  roundTabOn: { backgroundColor: colors.avatarGold, borderColor: colors.avatarGold },
  roundTabText: { fontFamily: fonts.bold, fontSize: 13, color: colors.avatarGold },
  roundTabTextOn: { color: colors.page },
  scorecardBox: { paddingVertical: 16, paddingHorizontal: 10 },
  restBox: { paddingTop: 16, paddingBottom: 4 },
  statsTabs: { flexDirection: "row", marginTop: 2, marginBottom: -12, borderBottomWidth: 2, borderBottomColor: withAlpha(colors.cream, 0.18) },
  statsSelector: { marginTop: 2, marginBottom: -4 },
  statsTab: { flex: 1, height: 31, alignItems: "center", marginBottom: -2 },
  statsTabText: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 18, letterSpacing: 0.3, color: withAlpha(colors.white, 0.7) },
  statsTabTextOn: { color: colors.cream, textShadowColor: withAlpha(colors.cream, 0.55), textShadowRadius: 12, textShadowOffset: { width: 0, height: 0 } },
  // The "go there" arrow just right of the chosen Match tab's word.
  statsTabGo: { position: "absolute", left: "100%", top: 3, marginLeft: 4 },
  statsTabLine: { position: "absolute", left: 0, right: 0, bottom: 0, height: 2, backgroundColor: "transparent" },
  statsTabLineOn: { backgroundColor: colors.avatarGold },
  graphsEmpty: { marginHorizontal: gutter, marginBottom: 24, color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 14 },
  scRow: { flexDirection: "row", alignItems: "center", minHeight: 30 },
  // The Match page's rows share the Card page's height between them (four rows a nine instead of three).
  matchCardRow: { flex: 1, minHeight: 0 },
  // The Match page's fixed left column: wide enough for a first name.
  matchLabels: { width: 74 },
  matchLabel: { flex: 1, paddingRight: 4, fontFamily: fonts.semibold, fontSize: 13, color: colors.white },
  matchUp: { width: 19, height: 19, borderRadius: 5, alignItems: "center", justifyContent: "center" },
  matchUpText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 15, color: colors.gold, fontVariant: ["lining-nums", "tabular-nums"] },
  matchLevelText: { fontFamily: fonts.semibold, fontSize: 9, lineHeight: 12, color: cream(0.6) },
  // Who is playing who, over the Match card: a dimmed card and one rounded glass box in the middle.
  versusOver: { alignItems: "center", justifyContent: "center", backgroundColor: withAlpha(colors.page, 0.55) },
  versusBox: { flexDirection: "row", alignItems: "center", gap: 16, maxWidth: "92%", paddingVertical: 16, paddingHorizontal: 22, borderRadius: 22, overflow: "hidden",
    backgroundColor: nativeGlass ? "transparent" : colors.page, borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.cream, 0.25) },
  versusSide: { flexShrink: 1, alignItems: "center", gap: 4 },
  versusName: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22, textAlign: "center" },
  versusVs: { fontFamily: fonts.italic, fontSize: 15, color: cream(0.7) },
  scHead: { width: 48, fontFamily: fonts.semibold, fontSize: 13, color: colors.white },
  scCell: { flex: 1, alignItems: "center", justifyContent: "center", minWidth: 0 },
  scTotal: { flex: 1.3 },
  scLit: { alignSelf: "stretch", borderLeftWidth: 1, borderRightWidth: 1, borderColor: colors.goldBright, backgroundColor: withAlpha(colors.goldBright, 0.12) },
  // Attest status behind a score box (owner 2026-12-30): green = both phones agree, red = they differ, grey = not finished.
  scState: { alignSelf: "stretch", marginHorizontal: 1, borderRadius: 5 },
  scAgreed: { backgroundColor: withAlpha(colors.gainOnDark, 0.34) },
  scMismatch: { backgroundColor: withAlpha(colors.missingScore, 0.55) },
  scOpen: { backgroundColor: withAlpha(colors.white, 0.1) },
  scLitTop: { borderTopWidth: 1, borderTopLeftRadius: 5, borderTopRightRadius: 5 },
  scLitBottom: { borderBottomWidth: 1, borderBottomLeftRadius: 5, borderBottomRightRadius: 5 },
  /** Lifted the same ~2px as ScoreMark's numbers so plain and shaped scores sit on one straight line (owner 2026-12-13). */
  scText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white, fontVariant: ["lining-nums", "tabular-nums"], transform: [{ translateY: -2 }] },
  empty: { marginTop: 4, fontFamily: fonts.semibold, fontSize: 13, color: cream(0.7) },
  teamRow: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  teamValue: { flexShrink: 1, textAlign: "right", fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  teamResult: { fontFamily: fonts.bold, fontSize: 16, color: colors.avatarGold },
  snapshot: { flexDirection: "row", gap: 10, marginHorizontal: gutter, marginTop: 4, marginBottom: 8 },
  snapshotLive: { flexDirection: "row", alignSelf: "stretch", marginHorizontal: 0, marginTop: 0, marginBottom: 0, gap: 10 },
  snapshotColumnCompact: { flex: 1 },
  snapDivider: { width: 1, marginTop: 28, marginBottom: 8, backgroundColor: cream(0.18) },
  snapTitle: { marginBottom: 6, fontFamily: fonts.bold, fontSize: 12, color: colors.avatarGold },
  // 13 (owner 2026-12-24, was 11). Its line is 2 taller, and snapshotSpaceLive is pulled up 2 more to match, so the gold boxes stay put.
  snapTitleCompact: { marginBottom: 4, marginLeft: 2, fontSize: 13, lineHeight: 16, textAlign: "left" },
  snapPill: { flexDirection: "row", gap: 8, paddingVertical: 12, paddingHorizontal: 8, borderRadius: radius.sheet, borderWidth: 1, borderColor: withAlpha(colors.avatarGold, 0.55) },
  snapPillCompact: { gap: 2, paddingVertical: 7, paddingHorizontal: 2, borderRadius: radius.toast },
  snapLabel: { fontFamily: fonts.semibold, fontSize: 11, color: colors.avatarGold },
  snapLabelCompact: { fontSize: 11, lineHeight: 14 },
  snapValue: { marginTop: 6, fontFamily: fonts.bold, fontSize: 22, lineHeight: 26, color: colors.cream },
  snapValueCompact: { marginTop: 1, fontSize: 16, lineHeight: 22 },
  section: { marginHorizontal: gutter, marginBottom: 24 },
  sectionTitle: { marginBottom: 8, fontFamily: fonts.bold, fontSize: 13, color: colors.avatarGold },
  tripTop: { flexDirection: "row", gap: 6 },
  tripTopCell: { flex: 1, alignItems: "center", gap: 4, paddingVertical: 10, paddingHorizontal: 2, borderRadius: radius.toast, borderWidth: 1, borderColor: cream(0.18) },
  cellLabel: { fontFamily: fonts.semibold, fontSize: 11, color: cream(0.7) },
  cellValue: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, color: colors.cream },
  statRow: { flexDirection: "row", alignItems: "baseline", gap: 8, paddingVertical: 9, paddingHorizontal: 2, borderBottomWidth: 1, borderBottomColor: cream(0.12) },
  statName: { flex: 1, fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  statMine: { width: 64, textAlign: "right", fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  statPlace: { width: 64, textAlign: "right", fontFamily: fonts.semibold, fontSize: 11, color: cream(0.7) },
  // A Play round's Overall · Today · effect columns (owner 2026-12-07).
  todayHead: { paddingTop: 14, borderBottomColor: cream(0.25) },
  // Reactions (owner 2026-12-07): the spot under holes 15–TOT, and the little column between a stat and Overall.
  cardReaction: { flexDirection: "row", alignItems: "center", marginBottom: 5 },
  statsOffPill: { height: 25.6, paddingHorizontal: 14, borderRadius: 13, justifyContent: "center", backgroundColor: defaultColors.avatarGold },
  slider: { width: 156, height: 25.6, borderRadius: 12.8, flexDirection: "row", backgroundColor: withAlpha(colors.white, 0.1), padding: 2 },
  sliderSelection: { position: "absolute", top: 2, left: 2, width: 76, height: 21.6, borderRadius: 10.8, backgroundColor: defaultColors.avatarGold },
  sliderOption: { width: 76, alignItems: "center", justifyContent: "center" },
  sliderText: { color: defaultColors.cream, fontFamily: fonts.semibold, fontSize: 11 },
  sliderTextOn: { color: defaultColors.page },
  reactionCell: { minWidth: 52, alignItems: "flex-end", alignSelf: "center" },
  headText: { fontFamily: fonts.semibold, fontSize: 11, color: cream(0.7) },
  todayCell: { width: 58, textAlign: "right", fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  effectCell: { width: 58, textAlign: "right", fontFamily: fonts.bold, fontSize: 13, color: cream(0.7) },
  openGrid: { gap: 4 },
  openTopCell: { borderRadius: 9, borderWidth: 1, borderColor: colors.avatarGold, paddingVertical: 8, paddingHorizontal: 2 },
  note: { marginTop: 8, fontFamily: fonts.semibold, fontSize: 12, color: cream(0.7) },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
