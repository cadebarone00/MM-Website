import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { LinearGradient } from "expo-linear-gradient";
import { resolveGolfFormat } from "@/lib/platform/formats";
import { golfDayAssignment, golfDayDateLabel, golfDayMatchNames, golfDayRounds, golfDaySummary } from "@/lib/platform/golfDay";
import { rankLeaderboard } from "@/lib/platform/golfLeaderboardOrder";
import { parLabel } from "@/lib/platform/golfTab";
import { plannedRounds, type GolfTripDraft } from "@/lib/platform/golfTripDraft";
import type { CompetitionStructure } from "@/lib/platform/golfTripNavigation";
import { matchScoring, type GolfMatchPreview } from "@/lib/platform/golfTripPreviewFixture";
import { courseOverviewName } from "@/lib/platform/courseShortName";
import { shownUsername } from "@/lib/platform/playerUsername";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import { roundFormatLine } from "@/lib/platform/tripTeeSheet";
import { Avatar } from "~/components/Avatar.tsx";
import { EdgeGlow } from "~/components/LivingLight.tsx";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { TripPlayerCard } from "./TripPlayerCard.tsx";
import type { TripStatsView } from "./TripStats.tsx";

/**
 * My Performance on Trip Home (owner 2026-12-14), under Balata Live and above Match Selection. It is what used to ride in
 * the Golf tab's slide-down box: you (photo, name, @username, TOT · POS · points earned), then your day (date, and each
 * round's tee time · course / match). Tap you for your trip card.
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
  // One page per golf day (rounds that share a day). A trip with no planned rounds is one page: the shown round.
  const days = useMemo(() => {
    const planned = plannedRounds(schedule);
    if (!planned.length) return [{ key: "day", dayNumber: 0, date: match.roundDate, rounds: golfDayRounds(match, schedule) }];
    const roundOf = (r: (typeof planned)[number]): GolfMatchPreview => {
      if (r.number === match.round) return match;
      const snapshot = match.roundStandings?.find((x) => x.round === r.number && (x.standingsRound === undefined || x.standingsRound === r.number));
      return { ...match, round: r.number, roundDate: r.date, course: schedule[`round${r.number}Course`] || "Course not set",
        format: schedule[`round${r.number}Format`] || snapshot?.format || "Format not set", formatDef: undefined,
        matches: match.matches.filter((p) => p.round === r.number), leaderboard: snapshot?.leaderboard ?? [] };
    };
    const byDay = new Map<number, typeof planned>();
    for (const r of planned) byDay.set(r.dayNumber, [...(byDay.get(r.dayNumber) ?? []), r]);
    return [...byDay.entries()].sort((a, b) => a[0] - b[0]).map(([dayNumber, list]) => ({ key: `day${dayNumber}`, dayNumber, date: list[0].date, rounds: list.map(roundOf) }));
  }, [match, schedule]);
  const startDay = Math.max(0, days.findIndex((d) => d.rounds.some((r) => r.round === match.round)));
  const [dayIndex, setDayIndex] = useState(startDay);
  const track = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const { width } = useWindowDimensions();
  const [pageWidth, setPageWidth] = useState(width - gutter * 4);
  // The measured width settles after the first draw: stay on the same day.
  useEffect(() => { track.current?.scrollTo({ x: dayIndex * pageWidth, animated: false }); }, [pageWidth]); // eslint-disable-line react-hooks/exhaustive-deps
  // Every page is as tall as the fullest day, and never shorter than two rounds, so the box never changes size.
  const slots = Math.max(2, ...days.map((d) => d.rounds.length));
  const pageHeight = DATE_HEIGHT + slots * (ROUND_HEIGHT + ROUND_GAP);
  const summary = golfDaySummary(match, viewerName, structure, false);
  const me = golfDayAssignment(match, viewerName, false).player;
  const stableford = resolveGolfFormat(match.formatDef?.key ?? match.format).scoringMethod === "stableford";
  const net = matchScoring(match) === "Net";
  const row = rankLeaderboard(match.leaderboard, { net, stableford }).find((entry) => entry.golfer.name === viewerName);
  return (
    <View style={styles.block} accessibilityLabel="My Performance">
      <Text style={styles.title} accessibilityRole="header">My Performance</Text>
      {/* No box (owner 2026-12-14): from the name down to the bottom of the tee times the page fades into a lighter maroon,
          and the fade ends in curved bottom corners that run off into the sides of the phone. */}
      <View style={styles.fade}>
      <LinearGradient pointerEvents="none" colors={[withAlpha(colors.gold, 0), withAlpha(colors.gold, 0.16)]} style={StyleSheet.absoluteFill} />
      {/* Living light along the curved bottom (owner 2026-12-21, choice A): small gold + ivory lights drift side to side,
          glowing up from the edge behind the dots. The fade clips it to the curve. Gold is the same in Balata and Maroon Masters. */}
      <EdgeGlow gold={colors.gold} ivory={colors.cream} />
      {(viewerName || summary) && <View style={styles.profile}>
        {viewerName && <Pressable accessibilityRole="button" accessibilityLabel="Open your trip profile" onPress={() => setProfileOpen(true)} style={styles.identity}>
          <Avatar name={viewerName} photoUrl={me?.avatarUrl} size={36} />
          <View style={{ flex: 1, minWidth: 0 }}><Text style={styles.name} numberOfLines={1}>{viewerName}</Text>{shownUsername(viewerName, me?.username) ? <Text style={styles.username} numberOfLines={1}>{shownUsername(viewerName, me?.username)}</Text> : null}</View>
        </Pressable>}
        {summary && <View style={styles.summary} accessibilityLabel="Your trip standings">
          <Stat label="TOT" value={summary.total} />
          {structure.individual && <Stat label="POS" value={summary.position.split("/")[0].trim()} />}
          {structure.team && <Stat label="Pts Ern" value={summary.points == null ? "—" : String(summary.points)} />}
        </View>}
      </View>}
      {profileOpen && viewerName && <TripPlayerCard match={match} name={viewerName} avatarUrl={row?.golfer.avatarUrl ?? me?.avatarUrl} username={row?.golfer.username ?? me?.username}
        net={net} stableford={stableford} holes={row?.holes ?? Array<null>(18).fill(null)} tripStats={tripStats} showStats={showStats} sample={false}
        snapshot={row ? { position: row.position, total: stableford && row.pointsTotal !== undefined ? `${row.pointsTotal} PTS` : parLabel(net ? row.netTotal : row.total),
          roundScore: parLabel(net ? row.netToday : row.today), thru: row.thru } : { position: "", total: "", roundScore: "", thru: "" }} onClose={() => setProfileOpen(false)} />}
      {/* The golf schedule (owner 2026-12-14): one box, one golf day per page; slide to the next day. Same size for 1 or 2 rounds. */}
      <View style={styles.dayInside}>
        <View onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width); if (w && w !== pageWidth) setPageWidth(w); }}>
          <ScrollView ref={track} horizontal pagingEnabled showsHorizontalScrollIndicator={false} contentOffset={{ x: startDay * pageWidth, y: 0 }}
            onMomentumScrollEnd={(e) => setDayIndex(Math.round(e.nativeEvent.contentOffset.x / pageWidth))} accessibilityLabel="Golf schedule by day">
            {days.map((day) => <View key={day.key} style={[styles.page, { width: pageWidth, height: pageHeight }]}>
              <Text style={styles.date} numberOfLines={1}>{golfDayDateLabel(day.date)}</Text>
              {day.rounds.length ? day.rounds.map((round) => {
                const { player, ownSide } = golfDayAssignment(round, viewerName, false);
                const course = courseOverviewName(player?.course || ownSide?.course || round.course || "Course not set", round.course);
                const format = formatOf(round.round) || round.format || "Format not set";
                const matchup = golfDayMatchNames(round, viewerName);
                // No tee time yet (owner 2026-12-29): "–:––" (long dashes, about as wide as numbers), never "TBD" (the data can also hand us "Time TBD").
                const teeTime = player?.teeTime || ownSide?.teeTime || "";
                const time = !teeTime || /TBD/i.test(teeTime) ? "–:––" : teeTime;
                return <View key={round.round} accessibilityLabel={`Round ${round.round} overview`} style={styles.round}>
                  <Text style={styles.time} numberOfLines={1}>{time}</Text>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.course} numberOfLines={1}>{course}</Text>
                    <Text style={styles.matchup} numberOfLines={2}>{matchup === "No match assigned" ? `${format}, ${matchup}` : matchup}</Text>
                  </View>
                </View>;
              }) : <Text style={styles.matchup}>Round not set</Text>}
            </View>)}
          </ScrollView>
        </View>
        {/* One dot per day; the row keeps its height even with one day. */}
        <View style={styles.dots} accessibilityRole="tablist">
          {days.length > 1 && days.map((day, i) => <View key={day.key} style={[styles.dot, i === dayIndex && styles.dotOn]} />)}
        </View>
      </View>
      </View>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={{ alignItems: "center", minWidth: 44 }}><Text style={styles.statLabel}>{label}</Text><Text style={styles.statValue}>{value}</Text></View>;
}

const DATE_HEIGHT = 28, ROUND_HEIGHT = 54, ROUND_GAP = 8;

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  block: { paddingHorizontal: gutter, marginTop: 28 },
  title: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  profile: { flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 14 },
  identity: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minWidth: 0 },
  name: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  username: { fontFamily: fonts.regular, fontSize: 12, color: withAlpha(colors.white, 0.7) },
  summary: { flexDirection: "row", gap: 8 },
  statLabel: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.8, color: colors.boardGold, textTransform: "uppercase" },
  statValue: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  // Full width of the screen, no outline: just the fade and its curved bottom corners.
  fade: { marginHorizontal: -gutter, marginTop: 12, paddingHorizontal: gutter, paddingBottom: 18, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, overflow: "hidden" },
  dayInside: { marginTop: 12 },
  page: { gap: ROUND_GAP },
  // Our font (Spectral), not the small all-caps label type.
  date: { height: DATE_HEIGHT - ROUND_GAP, fontFamily: fonts.bold, fontSize: 16, lineHeight: 20, color: colors.boardGold },
  round: { height: ROUND_HEIGHT, flexDirection: "row", alignItems: "flex-start", gap: 12 },
  dots: { height: 8, marginTop: 6, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: withAlpha(colors.cream, 0.3) },
  dotOn: { width: 16, backgroundColor: colors.boardGold },
  time: { width: 70, fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: colors.avatarGold, fontVariant: ["tabular-nums"] },
  course: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: colors.cream },
  matchup: { fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
