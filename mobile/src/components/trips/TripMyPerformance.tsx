import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { resolveGolfFormat } from "@/lib/platform/formats";
import { golfDayAssignment, golfDayMatchNames, golfDayRounds, golfDaySummary } from "@/lib/platform/golfDay";
import { rankLeaderboard } from "@/lib/platform/golfLeaderboardOrder";
import { parLabel, teeTimeLabel } from "@/lib/platform/golfTab";
import { plannedRounds, shortTripDate, type GolfTripDraft } from "@/lib/platform/golfTripDraft";
import type { CompetitionStructure } from "@/lib/platform/golfTripNavigation";
import { matchScoring, type GolfMatchPreview } from "@/lib/platform/golfTripPreviewFixture";
import { courseOverviewName } from "@/lib/platform/courseShortName";
import { localDate } from "@/lib/platform/liveRoundDay";
import { matchBoxView } from "@/lib/platform/matchBoxView";
import { withHoleStandings } from "@/lib/platform/matchCenter";
import { shownUsername } from "@/lib/platform/playerUsername";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import { roundFormatLine } from "@/lib/platform/tripTeeSheet";
import { Avatar } from "~/components/Avatar.tsx";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { TripPlayerCard } from "./TripPlayerCard.tsx";
import type { TripStatsView } from "./TripStats.tsx";

/**
 * My Performance on Trip Home (owner 2026-12-14), above Balata Live. Owner 2026-12-22 (Trip Home clarity, one carousel):
 * one calm lifted box, no swiping. On top you (photo, name, @username) with TOT, POS and PTS; under it the whole trip's
 * golf, one short row per round, top to bottom: date, tee time, course, match or format. Today's row is marked and kept
 * to one line (the golf box above is the snapshot); played rounds show their result. Tap you for your trip card.
 */
export function TripMyPerformance({ match, schedule, structure, viewerName, setup, basis, tripStats, showStats }: {
  match: GolfMatchPreview; schedule: GolfTripDraft; structure: CompetitionStructure; viewerName: string | null;
  setup?: Record<string, unknown>; basis?: SetupBasis; tripStats?: TripStatsView; showStats: boolean;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [profileOpen, setProfileOpen] = useState(false);
  const slotKeys = useMemo(() => setup && basis ? new Map(tripSchedule(setup, basis).slots.map((slot) => [slot.number, slot.key])) : null, [setup, basis]);
  const formatOf = (round: number) => { const key = slotKeys?.get(round); return key && setup ? roundFormatLine(setup, key) : null; };
  // Every golf round of the trip, in order. A trip with no planned rounds is the shown round (and its day).
  const rounds = useMemo(() => {
    const planned = plannedRounds(schedule);
    if (!planned.length) return golfDayRounds(match, schedule).map((round) => ({ round, date: round.roundDate ?? match.roundDate }));
    const roundOf = (r: (typeof planned)[number]): GolfMatchPreview => {
      if (r.number === match.round) return match;
      const snapshot = match.roundStandings?.find((x) => x.round === r.number && (x.standingsRound === undefined || x.standingsRound === r.number));
      return { ...match, round: r.number, roundDate: r.date, course: schedule[`round${r.number}Course`] || "Course not set",
        format: schedule[`round${r.number}Format`] || snapshot?.format || "Format not set", formatDef: undefined,
        matches: match.matches.filter((p) => p.round === r.number), leaderboard: snapshot?.leaderboard ?? [] };
    };
    return planned.map((r) => ({ round: roundOf(r), date: r.date }));
  }, [match, schedule]);
  const today = localDate(new Date());
  const summary = golfDaySummary(match, viewerName, structure, false);
  const me = golfDayAssignment(match, viewerName, false).player;
  const stableford = resolveGolfFormat(match.formatDef?.key ?? match.format).scoringMethod === "stableford";
  const net = matchScoring(match) === "Net";
  const row = rankLeaderboard(match.leaderboard, { net, stableford }).find((entry) => entry.golfer.name === viewerName);
  // A played round's result: my match's ("Won 3&2", "Lost 1 UP", "Halved"), else my score that round, else "Played".
  const resultOf = (round: GolfMatchPreview) => {
    const { pairing, ownSide, sides } = golfDayAssignment(withHoleStandings(round), viewerName, false);
    if (pairing) {
      const view = matchBoxView(pairing, { net, roundStarted: true, predictOn: false, showStats: false });
      if (view.status.kind === "final") {
        if (!view.leader) return "Halved";
        const mine = sides[0] === ownSide ? "left" : "right";
        return `${view.leader === mine ? "Won" : "Lost"} ${view[view.leader].score}`.trim();
      }
    }
    const entry = rankLeaderboard(round.leaderboard, { net, stableford }).find((e) => e.golfer.name === viewerName);
    const score = entry ? (net ? entry.netToday : entry.today).trim() : "";
    return score ? parLabel(score) : "Played";
  };
  return (
    <View style={styles.block} accessibilityLabel="My Performance">
      <Text style={styles.title} accessibilityRole="header">My Performance</Text>
      {/* One calm lifted box (owner 2026-12-22, Impeccable critique F18: no living light mid-page). */}
      <LiftedBox style={styles.box} contentStyle={styles.inside}>
      {(viewerName || summary) && <View style={styles.profile}>
        {viewerName && <Pressable accessibilityRole="button" accessibilityLabel="Open your trip profile" onPress={() => setProfileOpen(true)} style={styles.identity}>
          <Avatar name={viewerName} photoUrl={me?.avatarUrl} size={36} />
          <View style={{ flex: 1, minWidth: 0 }}><Text style={styles.name} numberOfLines={1}>{viewerName}</Text>{shownUsername(viewerName, me?.username) ? <Text style={styles.username} numberOfLines={1}>{shownUsername(viewerName, me?.username)}</Text> : null}</View>
        </Pressable>}
        {summary && <View style={styles.summary} accessibilityLabel="Your trip standings">
          <Stat label="TOT" value={summary.total} />
          {structure.individual && <Stat label="POS" value={summary.position.split("/")[0].trim()} />}
          {structure.team && <Stat label="PTS" value={summary.points == null ? "—" : String(summary.points)} />}
        </View>}
      </View>}
      {profileOpen && viewerName && <TripPlayerCard match={match} name={viewerName} avatarUrl={row?.golfer.avatarUrl ?? me?.avatarUrl} username={row?.golfer.username ?? me?.username}
        net={net} stableford={stableford} holes={row?.holes ?? Array<null>(18).fill(null)} tripStats={tripStats} showStats={showStats} sample={false}
        snapshot={row ? { position: row.position, total: stableford && row.pointsTotal !== undefined ? `${row.pointsTotal} PTS` : parLabel(net ? row.netTotal : row.total),
          roundScore: parLabel(net ? row.netToday : row.today), thru: row.thru } : { position: "", total: "", roundScore: "", thru: "" }} onClose={() => setProfileOpen(false)} />}
      {/* The whole trip's golf, stacked (owner 2026-12-22): one row per round. */}
      <View accessibilityLabel="Golf schedule">
        {rounds.map(({ round, date }) => {
          const { player, ownSide } = golfDayAssignment(round, viewerName, false);
          const course = courseOverviewName(player?.course || ownSide?.course || round.course || "Course not set", round.course);
          const format = formatOf(round.round) || round.format || "Format not set";
          const matchup = golfDayMatchNames(round, viewerName);
          const detail = matchup === "No match assigned" ? `${format}, ${matchup}` : matchup;
          const rawTee = player?.teeTime || ownSide?.teeTime || "";
          const tee = rawTee ? teeTimeLabel(rawTee) : "TBD";
          const dated = !!date && /^\d{4}-\d{2}-\d{2}$/.test(date);
          const isToday = dated && date === today;
          const past = dated ? date < today : round.round < match.round;
          const when = dated ? shortTripDate(date) : `Round ${round.round}`;
          if (isToday) return <View key={round.round} style={[styles.round, styles.today]} accessibilityLabel={`Today, round ${round.round}. ${tee}. ${course}`}>
            <Text style={styles.todayMark}>TODAY</Text>
            <Text style={[styles.time, { minWidth: 62 }]} numberOfLines={1}>{tee}</Text>
            <Text style={[styles.course, { flex: 1 }]} numberOfLines={1}>{course}</Text>
          </View>;
          const result = past ? resultOf(round) : null;
          return <View key={round.round} style={styles.round} accessibilityLabel={`Round ${round.round}, ${when}. ${past ? `${course}. ${detail}. ${result}` : `${tee}. ${course}. ${detail}`}`}>
            <View style={styles.whenCol}>
              <Text style={[styles.date, past && styles.dim]} numberOfLines={1}>{when}</Text>
              {!past && <Text style={styles.time} numberOfLines={1}>{tee}</Text>}
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.course, past && styles.dim]} numberOfLines={1}>{course}</Text>
              <Text style={styles.matchup} numberOfLines={1}>{detail}</Text>
            </View>
            {result && <Text style={styles.result} numberOfLines={1}>{result}</Text>}
          </View>;
        })}
      </View>
      </LiftedBox>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={{ alignItems: "center", minWidth: 44 }}><Text style={styles.statLabel}>{label}</Text><Text style={styles.statValue}>{value}</Text></View>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  block: { paddingHorizontal: gutter, marginTop: 28 },
  title: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  box: { marginTop: 12 },
  inside: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 4 },
  profile: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 10 },
  identity: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minWidth: 0, minHeight: 44 },
  name: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  username: { fontFamily: fonts.regular, fontSize: 12, color: withAlpha(colors.white, 0.7) },
  summary: { flexDirection: "row", gap: 8 },
  statLabel: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.8, color: colors.boardGold, textTransform: "uppercase" },
  statValue: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  // One short row per round, a faint line between them.
  round: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.tripLineFaint },
  // Today: one line, lightly lit in gold edge to edge.
  today: { minHeight: 44, marginHorizontal: -14, paddingHorizontal: 14, backgroundColor: withAlpha(colors.gold, 0.1) },
  todayMark: { width: 58, fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.8, color: colors.goldBright },
  whenCol: { width: 82 },
  date: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: colors.boardGold },
  time: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: colors.avatarGold, fontVariant: ["tabular-nums"] },
  course: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: colors.cream },
  matchup: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 17, color: colors.boardInk },
  dim: { opacity: 0.8 },
  result: { maxWidth: 96, fontFamily: fonts.bold, fontSize: 14, color: colors.cream, fontVariant: ["tabular-nums"] },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
