import { AppModal as Modal } from "~/components/AppModal.tsx";
import { ScoreMark as SharedScoreMark } from "~/components/round/Leaderboard.tsx";
import { useContext, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import type { GolfMatchPairing, GolfMatchPreview } from "@/lib/platform/golfTripPreviewFixture";
import { matchCard, winCurve } from "@/lib/platform/matchCenter";
import { canReplay, replayFrame } from "@/lib/platform/matchReplay";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { GoldBox } from "./GoldBox.tsx";
import { ShotMapSheet } from "~/components/gps/ShotMapSheet.tsx";
import { useShotMaps } from "~/lib/useShotMaps.ts";
import { shotHoles } from "~/lib/shotMap.ts";
import { TripPlayerLive } from "./TripPlayerCard.tsx";
import type { TeamPaint } from "./teamPaint.ts";
import { MatchReplay } from "./MatchReplay.tsx";

/**
 * One match, opened from the Golf tab's match list and from Home's My Day (project_specs.md "Trip match sheet — the
 * round-sheet look", owner 2026-12-15). Top to bottom: `header` (the caller's match box: course, format, MATCH n and the
 * Golf tab's match row), the hole-by-hole match scorecard in its own square-cornered box like the round sheets (birdie
 * circles, bogey boxes, lead chips in team colors), and the chance to win after each hole (same model as Predict) in its own box.
 */
type Curve = ReturnType<typeof winCurve>;
const white = (alpha: number) => `rgba(255,255,255,${alpha})`;
const CELL = 28;

export function TripMatchDetail({ match, pairing, net, teamNames, paint, header, footer, onClose, waiting = false }: {
  match: GolfMatchPreview; pairing: GolfMatchPairing; net: boolean; teamNames: [string, string];
  paint: [TeamPaint, TeamPaint]; /** The match box on top (MatchBox in TripGolf.tsx). */ header: ReactNode;
  /** Under everything (a finished match's Share button). */ footer?: ReactNode; onClose: () => void;
  /** No players picked yet (owner 2026-12-30): the same boxes, blank: a TBD row each side, no scores, no odds. */ waiting?: boolean;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const scored = (pairing.round ?? match.round) === match.round;
  const card = useMemo(() => matchCard(scored ? match : { ...match, leaderboard: [] }, pairing, net), [match, pairing, net, scored]);
  // GPS shots (owner 2026-12-31): a hole any of the match's players plotted opens in 3D.
  const trip = useContext(TripPlayerLive);
  const golfers = [...card.left, ...card.right];
  const maps = useShotMaps(golfers.map((g) => (scored && !waiting ? trip?.shotsOf?.(g.name, match.round) ?? null : null)), card.played);
  const withShots = golfers.flatMap((g, i) => { const map = maps[i]; return map ? [{ name: g.name, map, scores: g.holes, source: trip?.shotsOf?.(g.name, match.round) ?? null }] : []; });
  const [shotHole, setShotHole] = useState<number | null>(null);
  const opens = new Set(withShots.flatMap((p) => shotHoles(p.map.holes, p.scores)));
  const published = net ? pairing.net : pairing.gross;
  const replayEnabled = !waiting && scored && canReplay(card, match.formatDef?.key ?? match.format, pairing.result)
    && match.roundScoring?.find((r) => r.round === match.round)?.matchPlay !== false
    && (!pairing.result || published?.leader === card.standing?.leader);
  const [selected, setSelected] = useState<number | null>(null);
  const frame = replayFrame(card, selected, teamNames);
  const scoreScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const replayKey = `${match.round}:${net}:${card.left.map((p) => p.name).join("|")}:${card.right.map((p) => p.name).join("|")}`;
  useEffect(() => { setSelected(null); }, [replayKey]);
  useEffect(() => {
    if (replayEnabled) scoreScroll.current?.scrollTo({ x: Math.max(0, (frame.hole - 4) * CELL), animated: false });
  }, [frame.hole, replayEnabled]);
  const selectedCell = (hole: number) => replayEnabled && hole === frame.hole ? { backgroundColor: colors.avatarFill } : undefined;
  // The chance-to-win curve runs Predict's model (about a third of a second), so the sheet slides up first and the
  // curve fills in right after, instead of the tap freezing.
  const [curve, setCurve] = useState<Curve | null>(null);
  useEffect(() => {
    setCurve(null);
    if (waiting) return; // nobody to work odds out for
    const timer = setTimeout(() => { try { setCurve(winCurve(match, card)); } catch { setCurve([]); } }, 350);
    return () => clearTimeout(timer);
  }, [match, card, waiting]);
  const now = curve?.at(-1);
  // Waiting for players: one empty TBD row on each side, so the card keeps its shape.
  const tbd = { name: "TBD", hcp: null, holes: Array<null>(card.holes.length).fill(null), strokes: Array<number>(card.holes.length).fill(0) };
  const leftRows = waiting && !card.left.length ? [tbd] : card.left, rightRows = waiting && !card.right.length ? [tbd] : card.right;
  const playerRow = (p: (typeof card.left)[number], index: number) => <View key={`${p.name}${index}`} style={styles.row}>
    <Text style={[styles.rowLabel, styles.rowPlayer]} numberOfLines={1}>{p.name.split(/\s+/)[0]}</Text>
    {card.holes.map((h) => {
      const strokes = replayEnabled && h.hole > frame.hole ? null : p.holes[h.hole - 1];
      return <View key={h.hole} style={[styles.cellBox, selectedCell(h.hole)]}>
        {strokes != null && <ScoreMark strokes={strokes} toPar={strokes - h.par} />}
        {net && p.strokes[h.hole - 1] > 0 && <View style={styles.strokeDot} accessibilityLabel="handicap stroke" />}
      </View>;
    })}
  </View>;

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.page} edges={["bottom"]}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: 6, paddingBottom: 28, gap: 14 }}>
          {header}

          {replayEnabled && <MatchReplay card={card} names={teamNames} paint={paint} selected={selected} onSelect={setSelected} />}

          <GoldBox outline="none" corner={0} style={[styles.cardBox, styles.edgeToEdge]} accessibilityLabel="Match scorecard">
            {replayEnabled && <Text style={styles.title}>Scorecard · {frame.hole ? `Through hole ${frame.hole}` : "Before play"}</Text>}
            <ScrollView ref={scoreScroll} horizontal showsHorizontalScrollIndicator={false} contentOffset={{ x: Math.max(0, (card.played - 5) * CELL), y: 0 }}>
              <View>
                <View style={styles.row}><Text style={styles.rowLabel}>Hole</Text>{card.holes.map((h) => opens.has(h.hole)
                  ? <Pressable key={h.hole} accessibilityRole="button" accessibilityLabel={`Hole ${h.hole}. See the shots.`} onPress={() => setShotHole(h.hole)} hitSlop={{ top: 8, bottom: 14 }} style={styles.cellBox}>
                      <Text style={[styles.cell, { color: colors.avatarGold, fontSize: 12 }]}>{h.hole}</Text></Pressable>
                  : <Text key={h.hole} style={[styles.cell, { color: colors.avatarGold, fontSize: 12 }]}>{h.hole}</Text>)}</View>
                <View style={styles.row}><Text style={styles.rowLabel}>Par</Text>{card.holes.map((h) => <Text key={h.hole} style={[styles.cell, { color: white(0.6) }]}>{h.par || ""}</Text>)}</View>
                <View style={styles.rule} />
                {leftRows.map(playerRow)}
                <View style={[styles.row, styles.matchRow]}><Text style={styles.rowLabel}>Match</Text>
                  {card.holes.map((h) => <View key={h.hole} style={[styles.cellBox, selectedCell(h.hole)]}>
                    {h.lead !== null && (!replayEnabled || h.hole <= frame.hole) && <Text style={[styles.leadChip, h.lead > 0 && { backgroundColor: paint[0].base, color: paint[0].text }, h.lead < 0 && { backgroundColor: paint[1].base, color: paint[1].text }]}
                      accessibilityLabel={h.winner === "halved" ? "Hole halved" : `Hole won by ${h.winner === "left" ? teamNames[0] : teamNames[1]}`}>{h.lead === 0 ? "AS" : Math.abs(h.lead)}</Text>}
                  </View>)}
                </View>
                {rightRows.map(playerRow)}
              </View>
            </ScrollView>
            {waiting ? <Text style={styles.note}>Waiting for players. Scores show here hole by hole once the match starts.</Text>
              : !scored ? <Text style={styles.note}>Hole-by-hole scores for this round aren't available yet.</Text>
              : card.played === 0 && <Text style={styles.note}>Scores show here hole by hole once the match starts.</Text>}
          </GoldBox>

          <GoldBox outline="none" corner={0} style={styles.cardBox} accessibilityLabel="Chance to win">
            <Text style={styles.title}>Chance to win</Text>
            {waiting ? <Text style={styles.note}>Waiting for players. Odds show once the match is set.</Text>
              : scored && curve === null ? <View style={{ height: 140, justifyContent: "center" }}><Text style={styles.note}>Working out the odds…</Text></View>
              : scored && curve && curve.length > 0 && now ? <>
              <WinChart curve={curve} holes={match.par.length || 18} teamNames={teamNames} paint={paint} />
              <View style={styles.chances}>
                <Chance label={teamNames[0]} value={now.left} /><Chance label="Halved" value={now.halved} narrow /><Chance label={teamNames[1]} value={now.right} />
              </View>
              <Text style={styles.note}>From each player's history and handicap, with the holes played so far locked in (same model as Predict).</Text>
            </> : <Text style={styles.note}>Odds show for the round being played.</Text>}
          </GoldBox>
          {footer}
        </ScrollView>
        {shotHole !== null && withShots.length > 0 && <ShotMapSheet hole={shotHole} par={card.holes.map((h) => h.par || null)} players={withShots} onClose={() => setShotHole(null)} />}
      </SafeAreaView>
    </Modal>
  );
}

/** The one score mark (owner 2026-12-22, DESIGN.md): thin outlines from round/Leaderboard ScoreMark. */
function ScoreMark({ strokes, toPar }: { strokes: number; toPar: number }) {
  return <SharedScoreMark value={strokes} par={strokes - toPar} size={20} fontSize={13} color={defaultColors.white} ringColor={white(0.75)} />;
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
  page: { flex: 1, backgroundColor: colors.page },
  cardBox: { paddingVertical: 16, paddingHorizontal: 10 },
  // Owner 2026-12-16: the scorecard runs flush to the screen's left and right edges.
  edgeToEdge: { marginHorizontal: -gutter },
  title: { marginBottom: 8, fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1.2, color: colors.avatarGold, textTransform: "uppercase" },
  row: { flexDirection: "row", alignItems: "center", minHeight: 28 },
  rule: { height: 1, backgroundColor: white(0.2), marginTop: 4, marginBottom: 4 },
  matchRow: { borderTopWidth: 1, borderTopColor: white(0.2), borderBottomWidth: 1, borderBottomColor: white(0.2), paddingVertical: 4, marginVertical: 2 },
  rowLabel: { width: 64, paddingRight: 10, fontFamily: fonts.semibold, fontSize: 13, color: colors.white },
  rowPlayer: { fontFamily: fonts.semibold },
  cell: { width: CELL, textAlign: "center", fontFamily: fonts.semibold, fontSize: 13, color: colors.white, fontVariant: ["tabular-nums"] },
  cellBox: { width: CELL, height: 28, alignItems: "center", justifyContent: "center" },
  score: { fontFamily: fonts.semibold, fontSize: 13, color: colors.white, fontVariant: ["tabular-nums"] },
  mark: { alignItems: "center", justifyContent: "center" },
  markInner: { minWidth: 20, height: 20, alignItems: "center", justifyContent: "center" },
  strokeDot: { position: "absolute", top: 3, right: 2, width: 4, height: 4, borderRadius: 2, backgroundColor: colors.avatarGold },
  leadChip: { minWidth: 20, height: 20, paddingHorizontal: 3, borderRadius: 6, overflow: "hidden", backgroundColor: white(0.1), textAlign: "center", lineHeight: 20, fontFamily: fonts.bold, fontSize: 11, color: white(0.8) },
  note: { marginTop: 6, fontFamily: fonts.semibold, fontSize: 12, lineHeight: 17, color: white(0.7) },
  chart: { position: "relative", overflow: "hidden" },
  grid: { position: "absolute", width: 1, backgroundColor: white(0.08) },
  midLine: { position: "absolute", height: 0, borderTopWidth: 1, borderStyle: "dashed", borderColor: white(0.35) },
  segment: { position: "absolute", height: 2, borderRadius: 1, backgroundColor: colors.avatarGold },
  dot: { position: "absolute", backgroundColor: colors.avatarGold, borderWidth: 2, borderColor: colors.page },
  chartLabel: { position: "absolute", fontFamily: fonts.semibold, fontSize: 11, color: white(0.7) },
  chances: { flexDirection: "row", gap: 8, marginTop: 10 },
  chanceBox: { alignItems: "center", gap: 2, paddingVertical: 8, paddingHorizontal: 10, borderRadius: radius.control, backgroundColor: white(0.05) },
  chanceLabel: { fontFamily: fonts.semibold, fontSize: 11, color: white(0.7) },
  chance: { fontFamily: fonts.bold, fontSize: 18, color: colors.white },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
