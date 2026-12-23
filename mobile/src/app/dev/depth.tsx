import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { PageHeader } from "~/components/PageHeader.tsx";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { MatchCard, TeamSummary } from "~/components/trips/TripGolf.tsx";
import { BigBoard } from "~/components/trips/TripHome.tsx";
import { golfTabSample, type GolfSampleState } from "~/lib/golfTabSamples.ts";
import { SAMPLE_HIGHLIGHTS, SAMPLE_LEADER_SCORE, SAMPLE_SPLIT_SCORE, SAMPLE_TEAM_SCORE } from "@/lib/dev/homeSections";
import type { BigBoardScore } from "@/lib/platform/bigBoard";
import type { HomeSlide } from "@/lib/platform/tripHome";
import { teamPaint } from "~/components/trips/teamPaint.ts";
import type { GolfMatchSide } from "@/lib/platform/golfTripPreviewFixture";
import { colors, fonts, gutter, lift, radius } from "~/lib/theme.ts";

/**
 * Dev only (Profile → Building blocks → Box depth): sample lifted boxes on the maroon page, so the Kalshi-style depth
 * can be checked on the phone before any real screen changes (project_specs.md "Lifted boxes + corner glow", Step 1).
 * Match boxes are the Golf tab's real match card (TripGolf MatchCard) in each state: pre round, during, post round.
 * Plain boxes: thin gold outline all round. Leader: team-color corner outline + corner glow. No leader: no outline, depth only.
 * "Flat (today)" shows the current look for comparison.
 */
const TEAM_COLORS: [string, [string | null, string | null]][] = [["Default", [null, null]], ["Maroon / White", ["maroon", "white"]], ["Navy / Red", ["navy", "red"]], ["Green / Gold", ["green", "gold"]]];
const LEFT = ["Cade Barone", "Cam Latto"];
const RIGHT = ["Jack Miller", "Ryan Torres"];

type Status = { kind: "final"; text: string } | { kind: "thru"; holes: number } | { kind: "tee"; time: string };
type Sample = { label: string; status: Status; leader: "left" | "right" | null; scores: [string, string]; winPct: number; stats: boolean; single?: boolean };

const PRE: Sample[] = [
  { label: "Tee time set", status: { kind: "tee", time: "09:00" }, leader: null, scores: ["", ""], winPct: 54, stats: true },
  { label: "Tee time set, one name each side", status: { kind: "tee", time: "13:20" }, leader: null, scores: ["", ""], winPct: 50, stats: true, single: true },
  { label: "No tee time yet", status: { kind: "tee", time: "" }, leader: null, scores: ["", ""], winPct: 50, stats: true },
];
const DURING: Sample[] = [
  { label: "Left side leading", status: { kind: "thru", holes: 12 }, leader: "left", scores: ["2 UP", ""], winPct: 78, stats: true },
  { label: "Right side leading", status: { kind: "thru", holes: 9 }, leader: "right", scores: ["", "1 UP"], winPct: 38, stats: true },
  { label: "One name each side, right leading", status: { kind: "thru", holes: 14 }, leader: "right", scores: ["", "3 UP"], winPct: 22, stats: true, single: true },
  { label: "All square", status: { kind: "thru", holes: 6 }, leader: null, scores: ["AS", "AS"], winPct: 50, stats: true },
  { label: "Round started, no holes yet", status: { kind: "thru", holes: 0 }, leader: null, scores: ["", ""], winPct: 52, stats: true },
];
const POST: Sample[] = [
  { label: "Left side won", status: { kind: "final", text: "3&2" }, leader: "left", scores: ["3&2", ""], winPct: 100, stats: true },
  { label: "Right side won on 18", status: { kind: "final", text: "1 UP" }, leader: "right", scores: ["", "1 UP"], winPct: 0, stats: true },
  { label: "Halved", status: { kind: "final", text: "AS" }, leader: null, scores: ["AS", "AS"], winPct: 50, stats: true },
];

// Big Board (trip Home): what's on top, and two upcoming plans underneath.
const BOARD_TOPS: [string, BigBoardScore | null, boolean][] = [["Team scores", SAMPLE_TEAM_SCORE, false], ["Split", SAMPLE_SPLIT_SCORE, false],
  ["Leader", SAMPLE_LEADER_SCORE, false], ["Highlights", null, true], ["Countdown", null, false]];
const SLIDES: HomeSlide[] = [
  { key: "tee", title: "Troon North · Monument", ariaLabel: "Tee time", kind: "Tee time", icon: "teeTime", status: "NEXT", live: false, when: "Thu · 9:00 AM", detail: "Best Ball · Round 1", opens: "itinerary" },
  { key: "dinner", title: "Mastro's City Hall", ariaLabel: "Dinner", kind: "Dinner", icon: "dining", status: "UPCOMING", live: false, when: "Thu · 7:30 PM", detail: "8 going", opens: "itinerary" },
];
const STANDINGS: [GolfSampleState, string][] = [["scheduled", "Pre-trip (level)"], ["live", "Live round"], ["complete", "Trip over"]];

const statSide = (name: string, fwy: string, gir: string, putts: string, score: string): GolfMatchSide =>
  ({ name, winPct: 50, fairwayPct: fwy, greenPct: gir, putts, score });
const STATS: [GolfMatchSide, GolfMatchSide] = [statSide("Team A", "64%", "50%", "21", "+2"), statSide("Team B", "57%", "42%", "23", "+5")];

export default function DepthSamples() {
  const [lifted, setLifted] = useState(true);
  const [pick, setPick] = useState(0);
  const [predict, setPredict] = useState(true);
  const [stats, setStats] = useState(true);
  const paint = teamPaint({ teamColors: TEAM_COLORS[pick][1] });
  const [boardTop, setBoardTop] = useState(0);
  const [standings, setStandings] = useState<GolfSampleState>("live");
  const team = golfTabSample({ competition: "team", players: 8, state: standings, seed: 1, predict, stats, teamColors: TEAM_COLORS[pick][1] });

  const card = (s: Sample, i: number) => (
    <View key={s.label}>
      <Label text={s.label} />
      <View style={styles.cardRow}>
        <MatchCard lifted={lifted} number={i + 1} status={s.status} leader={s.leader} paint={paint} onPress={() => {}}
          left={{ names: s.single ? LEFT.slice(0, 1) : LEFT, score: s.scores[0] }} right={{ names: s.single ? RIGHT.slice(0, 1) : RIGHT, score: s.scores[1] }}
          winPct={predict ? s.winPct : null} stats={stats && s.stats ? STATS : null} />
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.header}><PageHeader title="Box depth" back tone="dark" /></View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.version}>Sample v16 · big board lead glow</Text>
        <Choice items={[[true, "Lifted (new)"], [false, "Flat (today)"]]} value={lifted} onChange={setLifted} />
        <Choice items={TEAM_COLORS.map(([name], i) => [i, name] as [number, string])} value={pick} onChange={setPick} />
        <Choice items={[[true, "Predict on"], [false, "Predict off"]]} value={predict} onChange={setPredict} />
        <Choice items={[[true, "Player Stats on"], [false, "Player Stats off"]]} value={stats} onChange={setStats} />

        <Heading text="Outlined boxes" />
        <Label text="Big Board · trip Home" />
        <Choice items={BOARD_TOPS.map(([name], i) => [i, name] as [number, string])} value={boardTop} onChange={setBoardTop} />
        <View style={styles.cardRow}>
          <BigBoard score={BOARD_TOPS[boardTop][1]} highlights={BOARD_TOPS[boardTop][2] ? SAMPLE_HIGHLIGHTS : []}
            mom={{ plans: [], rounds: [], afterRound: 0 }} slides={SLIDES} paint={paint} onOpen={() => {}} />
        </View>
        <Label text="Team standings · Golf tab" />
        <Choice items={STANDINGS} value={standings} onChange={setStandings} />
        <View style={styles.cardRow}>
          <TeamSummary match={team.match} predictOn={predict} showStats={stats} paint={paint} />
        </View>

        <Heading text="Match boxes · Pre round" />
        {PRE.map(card)}
        <Heading text="Match boxes · During round" />
        {DURING.map(card)}
        <Heading text="Match boxes · Post round" />
        {POST.map(card)}

        <Heading text="Other boxes" />
        <Label text="Plain box" />
        <Box lifted={lifted} height={96}>
          <Text style={styles.title}>Pebble Beach Trip</Text>
          <Text style={styles.muted}>Mar 12 – 15 · 8 players</Text>
        </Box>
        <Label text="Box with a list" />
        <Box lifted={lifted}>
          {[["1", "Cade B.", "-4"], ["2", "Jack M.", "-2"], ["3", "Cam L.", "E"], ["4", "Ryan T.", "+3"]].map(([pos, name, score]) => (
            <View key={name} style={styles.listRow}>
              <Text style={styles.pos}>{pos}</Text>
              <Text style={[styles.name, { flex: 1 }]}>{name}</Text>
              <Text style={styles.score}>{score}</Text>
            </View>
          ))}
        </Box>
      </ScrollView>
    </SafeAreaView>
  );
}

function Box({ lifted, height, children }: { lifted: boolean; height?: number; children: ReactNode }) {
  if (lifted) return <LiftedBox style={height ? { height } : undefined} contentStyle={styles.boxContent}>{children}</LiftedBox>;
  return <View style={[styles.flat, height ? { height } : null, styles.boxContent]}>{children}</View>;
}

function Heading({ text }: { text: string }) {
  return <Text style={styles.heading}>{text}</Text>;
}

function Label({ text }: { text: string }) {
  return <Text style={styles.label}>{text}</Text>;
}

function Choice<T extends string | number | boolean>({ items, value, onChange }: { items: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={styles.choices}>
      {items.map(([v, text]) => (
        <Pressable key={String(v)} accessibilityRole="button" accessibilityState={{ selected: v === value }} onPress={() => onChange(v)}
          style={[styles.choice, v === value && styles.choiceOn]}>
          <Text style={[styles.choiceText, v === value && styles.choiceTextOn]}>{text}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: lift.page },
  header: { paddingHorizontal: gutter },
  scroll: { paddingHorizontal: gutter, paddingBottom: 48, gap: 10 },
  // The real match card brings its own 16px side margins.
  cardRow: { marginHorizontal: -gutter, marginTop: 6 },
  version: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.tripGold, textTransform: "uppercase" },
  heading: { fontFamily: fonts.bold, fontSize: 20, color: colors.tripInk, marginTop: 22 },
  label: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1, color: colors.tripLabel, marginTop: 8, textTransform: "uppercase" },
  flat: { borderRadius: radius.card, borderWidth: 1, borderColor: colors.tripBorder, backgroundColor: colors.boardBottom, overflow: "hidden" },
  boxContent: { padding: gutter, justifyContent: "center" },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.tripInk },
  muted: { fontFamily: fonts.regular, fontSize: 14, color: colors.tripMuted, marginTop: 2 },
  listRow: { flexDirection: "row", alignItems: "center", paddingVertical: 6 },
  pos: { width: 28, fontFamily: fonts.bold, fontSize: 16, color: colors.tripGold },
  name: { fontFamily: fonts.semibold, fontSize: 16, color: colors.tripInk },
  score: { fontFamily: fonts.bold, fontSize: 16, color: colors.tripInk },
  choices: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  choice: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.tripPillLine },
  choiceOn: { backgroundColor: colors.tripGold, borderColor: colors.tripGold },
  choiceText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.tripInk },
  choiceTextOn: { color: colors.page },
});
