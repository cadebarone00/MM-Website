import { AppModal as Modal } from "~/components/AppModal.tsx";
import { Fragment, useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { holesDone } from "@/lib/platform/golfTab";
import { normalizeCompetitor, type GolfMatchPairing, type GolfMatchPreview } from "@/lib/platform/golfTripPreviewFixture";
import { matchCard, winCurve } from "@/lib/platform/matchCenter";
import { SheetClose } from "~/components/SheetClose.tsx";
import { colors as defaultColors, maroonMastersColors, fonts, gutter } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import type { TeamPaint } from "./teamPaint.ts";

/**
 * One match, opened from the Golf tab's match list (website MatchDetail, project_specs.md Golf Trips part 2d slice 1b):
 * the status (filled in the leading team's color), the hole-by-hole match scorecard (birdie circles, bogey boxes, lead
 * chips in team colors), the chance to win after each hole (same model as Predict) and stats. TestFlight look.
 */
type Curve = ReturnType<typeof winCurve>;
const white = (alpha: number) => `rgba(255,255,255,${alpha})`;
const CELL = 28;

export function TripMatchDetail({ match, pairing, number, round, net, teamNames, showStats, paint, onClose }: {
  match: GolfMatchPreview; pairing: GolfMatchPairing; number: number; round: number; net: boolean; teamNames: [string, string]; showStats: boolean;
  paint: [TeamPaint, TeamPaint]; onClose: () => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const scored = (pairing.round ?? match.round) === match.round;
  const card = useMemo(() => matchCard(scored ? match : { ...match, leaderboard: [] }, pairing, net), [match, pairing, net, scored]);
  // The chance-to-win curve runs Predict's model (about a third of a second), so the sheet slides up first and the
  // curve fills in right after, instead of the tap freezing.
  const [curve, setCurve] = useState<Curve | null>(null);
  useEffect(() => {
    setCurve(null);
    const timer = setTimeout(() => { try { setCurve(winCurve(match, card)); } catch { setCurve([]); } }, 350);
    return () => clearTimeout(timer);
  }, [match, card]);
  const lead = card.played ? card.holes[card.played - 1].lead ?? 0 : 0;
  const leader = lead > 0 ? teamNames[0] : teamNames[1];
  const names = (side: "left" | "right") => (side === "left" ? normalizeCompetitor(pairing.left) : pairing.right ? normalizeCompetitor(pairing.right) : null)?.golfers.map((g) => g.name) ?? [];
  const dataStanding = net ? pairing.net : pairing.gross;
  const status = !scored ? (pairing.result ? (dataStanding?.leader ? `${dataStanding.leader === "left" ? teamNames[0] : teamNames[1]} won ${pairing.result}` : "Halved") : "Not started")
    : card.played === 0 ? "Not started" : card.finished ? (lead === 0 ? "Halved" : `${leader} won ${card.result}`)
    : `${lead === 0 ? "All square" : `${leader} ${Math.abs(lead)} UP`} thru ${card.played}`;
  const statusLead = scored ? (card.played === 0 || lead === 0 ? undefined : lead > 0 ? 0 : 1) : dataStanding?.leader === "left" ? 0 : dataStanding?.leader === "right" ? 1 : undefined;
  const statsFor = (i: 0 | 1) => {
    const side = pairing.sides?.[i];
    const comp = i === 0 ? normalizeCompetitor(pairing.left) : pairing.right ? normalizeCompetitor(pairing.right) : null;
    const holes = holesDone(comp?.thru ?? comp?.golfers[0]?.thru);
    const putts = Number(side?.putts);
    return [["Fairways", side?.fairwayPct || "—"], ["Greens", side?.greenPct || "—"], ["Putts / hole", holes && Number.isFinite(putts) && putts > 0 ? (putts / holes).toFixed(1) : "—"]] as const;
  };
  const now = curve?.at(-1);
  const playerRow = (p: (typeof card.left)[number]) => <View key={p.name} style={styles.row}>
    <Text style={[styles.rowLabel, styles.rowPlayer]} numberOfLines={1}>{p.name.split(/\s+/)[0]}</Text>
    {card.holes.map((h) => {
      const strokes = p.holes[h.hole - 1];
      return <View key={h.hole} style={styles.cellBox}>
        {strokes != null && <ScoreMark strokes={strokes} toPar={strokes - h.par} />}
        {net && p.strokes[h.hole - 1] > 0 && <View style={styles.strokeDot} accessibilityLabel="handicap stroke" />}
      </View>;
    })}
  </View>;

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.page} edges={["bottom"]}>
        <View style={styles.top}><Text style={styles.topText}>Match {number} · Round {round}{net ? " · Net" : ""}</Text><SheetClose onPress={onClose} /></View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 28 }}>
          <View style={styles.head}>
            <View style={styles.headSide}><Text style={styles.team} numberOfLines={1}>{teamNames[0]}</Text>{names("left").map((n) => <Text key={n} style={styles.player} numberOfLines={1}>{n}</Text>)}</View>
            <Text style={[styles.status, statusLead !== undefined && { backgroundColor: paint[statusLead].base, color: paint[statusLead].text }]} accessibilityRole="summary">{status}</Text>
            <View style={[styles.headSide, { alignItems: "flex-end" }]}><Text style={styles.team} numberOfLines={1}>{teamNames[1]}</Text>{names("right").map((n) => <Text key={n} style={[styles.player, { textAlign: "right" }]} numberOfLines={1}>{n}</Text>)}</View>
          </View>

          <View accessibilityLabel="Match scorecard">
            <Text style={styles.title}>Scorecard</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentOffset={{ x: Math.max(0, (card.played - 5) * CELL), y: 0 }}>
              <View>
                <View style={styles.row}><Text style={styles.rowLabel}>Hole</Text>{card.holes.map((h) => <Text key={h.hole} style={[styles.cell, { color: colors.avatarGold, fontSize: 12 }]}>{h.hole}</Text>)}</View>
                <View style={styles.row}><Text style={styles.rowLabel}>Par</Text>{card.holes.map((h) => <Text key={h.hole} style={[styles.cell, { color: white(0.6) }]}>{h.par}</Text>)}</View>
                <View style={styles.rule} />
                {card.left.map(playerRow)}
                <View style={[styles.row, styles.matchRow]}><Text style={styles.rowLabel}>Match</Text>
                  {card.holes.map((h) => <View key={h.hole} style={styles.cellBox}>
                    {h.lead !== null && <Text style={[styles.leadChip, h.lead > 0 && { backgroundColor: paint[0].base, color: paint[0].text }, h.lead < 0 && { backgroundColor: paint[1].base, color: paint[1].text }]}
                      accessibilityLabel={h.winner === "halved" ? "Hole halved" : `Hole won by ${h.winner === "left" ? teamNames[0] : teamNames[1]}`}>{h.lead === 0 ? "AS" : Math.abs(h.lead)}</Text>}
                  </View>)}
                </View>
                {card.right.map(playerRow)}
              </View>
            </ScrollView>
            {!scored ? <Text style={styles.note}>Hole-by-hole scores for this round aren't available yet.</Text>
              : card.played === 0 && <Text style={styles.note}>Scores show here hole by hole once the match starts.</Text>}
          </View>

          <View accessibilityLabel="Chance to win">
            <Text style={styles.title}>Chance to win</Text>
            {scored && curve === null ? <View style={{ height: 140, justifyContent: "center" }}><Text style={styles.note}>Working out the odds…</Text></View>
              : scored && curve && curve.length > 0 && now ? <>
              <WinChart curve={curve} holes={match.par.length || 18} teamNames={teamNames} paint={paint} />
              <View style={styles.chances}>
                <Chance label={teamNames[0]} value={now.left} /><Chance label="Halved" value={now.halved} narrow /><Chance label={teamNames[1]} value={now.right} />
              </View>
              <Text style={styles.note}>From each player's history and handicap, with the holes played so far locked in (same model as Predict).</Text>
            </> : <Text style={styles.note}>Odds show for the round being played.</Text>}
          </View>

          {showStats && <View accessibilityLabel="Team stats">
            <Text style={styles.title}>Stats</Text>
            <View style={styles.statRow}><Text style={styles.statTeam} numberOfLines={1}>{teamNames[0]}</Text><Text style={styles.statLabel} /><Text style={styles.statTeam} numberOfLines={1}>{teamNames[1]}</Text></View>
            {statsFor(0).map(([label, value], i) => <Fragment key={label}><View style={styles.statRow}><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text><Text style={styles.statValue}>{statsFor(1)[i][1]}</Text></View></Fragment>)}
          </View>}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

/** Birdie = circle, eagle or better = double circle, bogey = box, double bogey or worse = double box (website scoreMark). */
function ScoreMark({ strokes, toPar }: { strokes: number; toPar: number }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const round = toPar < 0, double = Math.abs(toPar) >= 2;
  const inner = <Text style={styles.score}>{strokes}</Text>;
  if (toPar === 0) return inner;
  const ring = { borderWidth: 1, borderColor: white(0.75), borderRadius: round ? 999 : 3 };
  return <View style={[styles.mark, double && { padding: 1.5 }, double && ring]}>
    <View style={[styles.markInner, ring]}>{inner}</View>
  </View>;
}

/**
 * The left team's chance after each hole (website WinChart): a dashed 50% line, the area above it in the left team's color
 * and below in the right's, a gold line with dots, the last dot larger. Drawn with plain views (no chart library).
 */
function WinChart({ curve, holes, teamNames, paint }: { curve: Curve; holes: number; teamNames: [string, string]; paint: [TeamPaint, TeamPaint] }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [width, setWidth] = useState(0);
  const H = 140, padX = 10, padY = 14;
  const x = (hole: number) => padX + (hole / holes) * (width - padX * 2);
  const y = (p: number) => padY + (1 - p) * (H - padY * 2);
  const mid = y(0.5);
  const step = (width - padX * 2) / holes;
  return (
    <View style={[styles.chart, { height: H }]} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="image" accessibilityLabel={`${teamNames[0]} chance to win by hole: ${curve.map((pt) => `after ${pt.hole}, ${Math.round(pt.left * 100)}%`).join("; ")}`}>
      {width > 0 && <>
        {[0, 9, 18].filter((h) => h <= holes).map((h) => <View key={`g${h}`} style={[styles.grid, { left: x(h), top: padY, height: H - padY * 2 }]} />)}
        {/* The shaded area: a thin column per hole from the 50% line to the curve. */}
        {curve.slice(1).map((pt, i) => {
          const prev = curve[i], top = y((prev.left + pt.left) / 2);
          return <View key={`a${pt.hole}`} style={{ position: "absolute", left: x(prev.hole), width: Math.max(1, step), top: Math.min(top, mid), height: Math.abs(top - mid),
            backgroundColor: top < mid ? paint[0].base : paint[1].base, opacity: top < mid ? 0.55 : 0.35 }} />;
        })}
        <View style={[styles.midLine, { top: mid, left: padX, right: padX }]} />
        {curve.slice(1).map((pt, i) => {
          const a = { x: x(curve[i].hole), y: y(curve[i].left) }, b = { x: x(pt.hole), y: y(pt.left) };
          const len = Math.hypot(b.x - a.x, b.y - a.y), angle = Math.atan2(b.y - a.y, b.x - a.x);
          return <View key={`l${pt.hole}`} style={[styles.segment, { left: (a.x + b.x) / 2 - len / 2, top: (a.y + b.y) / 2 - 1, width: len, transform: [{ rotate: `${angle}rad` }] }]} />;
        })}
        {curve.map((pt, i) => {
          const r = i === curve.length - 1 ? 4.5 : 2.5;
          return <View key={`d${pt.hole}`} style={[styles.dot, { left: x(pt.hole) - r - 1, top: y(pt.left) - r - 1, width: (r + 1) * 2, height: (r + 1) * 2, borderRadius: r + 1 }]} />;
        })}
        <Text style={[styles.chartLabel, { left: padX, top: 0 }]}>{teamNames[0]} wins</Text>
        <Text style={[styles.chartLabel, { left: padX, bottom: 0 }]}>{teamNames[1]} wins</Text>
        <Text style={[styles.chartLabel, { right: padX, bottom: 0 }]}>Hole {holes}</Text>
      </>}
    </View>
  );
}

function Chance({ label, value, narrow = false }: { label: string; value: number; narrow?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={[styles.chanceBox, narrow ? { paddingHorizontal: 12 } : { flex: 1 }]}><Text style={styles.chanceLabel} numberOfLines={1}>{label}</Text><Text style={styles.chance}>{Math.round(value * 100)}%</Text></View>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, paddingTop: 12, paddingBottom: 8, minHeight: 56 },
  topText: { fontFamily: fonts.capsBold, fontSize: 12, letterSpacing: 1, color: colors.avatarGold, textTransform: "uppercase" },
  head: { flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 10, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: white(0.12) },
  headSide: { flex: 1, minWidth: 0, gap: 2 },
  team: { fontFamily: fonts.semibold, fontSize: 18, color: colors.white },
  player: { fontFamily: fonts.capsSemibold, fontSize: 13, color: white(0.75) },
  status: { maxWidth: 120, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 12, overflow: "hidden", backgroundColor: white(0.08), textAlign: "center", fontFamily: fonts.capsBold, fontSize: 13, lineHeight: 16, color: colors.white },
  title: { marginTop: 18, marginBottom: 8, fontFamily: fonts.capsBold, fontSize: 12, letterSpacing: 1.2, color: colors.avatarGold, textTransform: "uppercase" },
  row: { flexDirection: "row", alignItems: "center", minHeight: 28 },
  rule: { height: 1, backgroundColor: white(0.2), marginTop: 4, marginBottom: 4 },
  matchRow: { borderTopWidth: 1, borderTopColor: white(0.2), borderBottomWidth: 1, borderBottomColor: white(0.2), paddingVertical: 4, marginVertical: 2 },
  rowLabel: { width: 64, paddingRight: 10, fontFamily: fonts.semibold, fontSize: 13, color: colors.white },
  rowPlayer: { fontFamily: fonts.capsSemibold },
  cell: { width: CELL, textAlign: "center", fontFamily: fonts.semibold, fontSize: 13, color: colors.white, fontVariant: ["tabular-nums"] },
  cellBox: { width: CELL, height: 28, alignItems: "center", justifyContent: "center" },
  score: { fontFamily: fonts.semibold, fontSize: 13, color: colors.white, fontVariant: ["tabular-nums"] },
  mark: { alignItems: "center", justifyContent: "center" },
  markInner: { minWidth: 20, height: 20, alignItems: "center", justifyContent: "center" },
  strokeDot: { position: "absolute", top: 3, right: 2, width: 4, height: 4, borderRadius: 2, backgroundColor: colors.avatarGold },
  leadChip: { minWidth: 20, height: 20, paddingHorizontal: 3, borderRadius: 6, overflow: "hidden", backgroundColor: white(0.1), textAlign: "center", lineHeight: 20, fontFamily: fonts.capsBold, fontSize: 11, color: white(0.8) },
  note: { marginTop: 6, fontFamily: fonts.capsSemibold, fontSize: 12, lineHeight: 17, color: white(0.55) },
  chart: { position: "relative", overflow: "hidden" },
  grid: { position: "absolute", width: 1, backgroundColor: white(0.08) },
  midLine: { position: "absolute", height: 0, borderTopWidth: 1, borderStyle: "dashed", borderColor: white(0.35) },
  segment: { position: "absolute", height: 2, borderRadius: 1, backgroundColor: colors.avatarGold },
  dot: { position: "absolute", backgroundColor: colors.avatarGold, borderWidth: 2, borderColor: colors.maroon900 },
  chartLabel: { position: "absolute", fontFamily: fonts.capsSemibold, fontSize: 9, color: white(0.5) },
  chances: { flexDirection: "row", gap: 8, marginTop: 10 },
  chanceBox: { alignItems: "center", gap: 2, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 12, backgroundColor: white(0.05) },
  chanceLabel: { fontFamily: fonts.capsSemibold, fontSize: 11, color: white(0.6) },
  chance: { fontFamily: fonts.capsBold, fontSize: 18, color: colors.white },
  statRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, borderTopWidth: 1, borderTopColor: white(0.08) },
  statTeam: { flex: 1, textAlign: "center", fontFamily: fonts.semibold, fontSize: 14, color: colors.white },
  statValue: { flex: 1, textAlign: "center", fontFamily: fonts.capsBold, fontSize: 16, color: colors.white },
  statLabel: { width: 110, textAlign: "center", fontFamily: fonts.capsSemibold, fontSize: 11, letterSpacing: 0.6, color: white(0.6), textTransform: "uppercase" },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
