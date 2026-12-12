import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from "react-native-svg";
import type { LiveRoundHole } from "@/lib/platform/liveRounds";
import { colors, fonts } from "~/lib/theme.ts";

const GOLD = "#e8c26b", MUTED = "#c5b49b", GRID = "rgba(240,224,196,0.16)", RED = "#ed7777", GREEN = "#78d7aa";
const signed = (n: number) => n === 0 ? "E" : n > 0 ? `+${n}` : `−${Math.abs(n)}`;
const W = 340, L = 33, R = 330, TOP = 18, BOTTOM = 158;

/** The score-to-par series stops at the first missing score; the bars show each available hole independently. */
export function RoundGraphs({ holes, parsKnown }: { holes: LiveRoundHole[]; parsKnown: boolean }) {
  const [graph, setGraph] = useState<"scoring" | "par">("scoring");
  const data = useMemo(() => {
    const ordered = [...holes];
    let total = 0, continuous = true;
    const points: { hole: number; value: number; index: number }[] = [];
    ordered.forEach((hole, index) => {
      if (hole.strokes === null || !hole.par) continuous = false;
      if (continuous) { total += hole.strokes! - hole.par; points.push({ hole: hole.hole, value: total, index }); }
    });
    return { ordered, points, scored: ordered.filter(h => h.strokes !== null && h.par > 0) };
  }, [holes]);
  const slots = Math.max(18, data.ordered.length);
  const x = (index: number) => L + (index + 1) * (R - L) / slots;
  const values = [0, ...data.points.map(p => p.value)];
  const low = Math.min(-1, ...values), high = Math.max(1, ...values);
  const y = (value: number) => TOP + (high - value) * (BOTTOM - TOP) / (high - low);
  const path = [`M ${L} ${y(0)}`, ...data.points.map(p => `L ${x(p.index)} ${y(p.value)}`)].join(" ");
  const extremes = Math.max(1, ...data.scored.map(h => Math.abs(h.strokes! - h.par)));
  const base = 103, barRange = 60, barWidth = Math.min(12, (R - L) / slots * 0.65);
  return <View style={styles.wrap}>
    <View style={styles.pills} accessibilityRole="tablist" accessibilityLabel="Choose graph">
      {([["scoring", "Scoring"], ["par", "Scoring on par"]] as const).map(([key, label]) => <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: graph === key }} onPress={() => setGraph(key)} style={[styles.pill, graph === key && styles.pillOn]}><Text style={[styles.pillText, graph === key && styles.pillTextOn]}>{label}</Text></Pressable>)}
    </View>
    {!parsKnown ? <Text style={styles.message}>Graphs need confirmed hole pars.</Text> : !data.scored.length ? <Text style={styles.message}>Graphs will appear as holes are scored.</Text> : graph === "scoring" ? <View style={styles.card}>
      <Text style={styles.eyebrow}>ROUND PROGRESS</Text><Text style={styles.title}>Scoring graph</Text>
      <Text style={styles.subtitle}>Your score to par, hole by hole</Text>
      <Svg width="100%" height={206} viewBox={`0 0 ${W} 206`} accessibilityLabel="Cumulative score to par by hole">
        <Defs><LinearGradient id="roundGraphFill" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={GOLD} stopOpacity="0.27" /><Stop offset="1" stopColor={GOLD} stopOpacity="0" /></LinearGradient></Defs>
        {[high, 0, low].map((v, i) => <Line key={i} x1={L} x2={R} y1={y(v)} y2={y(v)} stroke={GRID} strokeWidth={v === 0 ? 1.4 : 0.7} />)}
        {[high, 0, low].map((v, i) => <SvgText key={i} x={L - 7} y={y(v) + 4} textAnchor="end" fill={MUTED} fontSize="10">{signed(v)}</SvgText>)}
        {data.points.length > 0 && <><Path d={`${path} L ${x(data.points[data.points.length - 1].index)} ${BOTTOM} L ${L} ${BOTTOM} Z`} fill="url(#roundGraphFill)" /><Path d={path} fill="none" stroke={GOLD} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />{data.points.map(p => <Circle key={p.index} cx={x(p.index)} cy={y(p.value)} r="2.6" fill={GOLD} />)}</>}
        {[0, 8, 17].map(i => <SvgText key={i} x={x(i)} y="184" textAnchor="middle" fill={MUTED} fontSize="10">{data.ordered[i]?.hole ?? i + 1}</SvgText>)}
        <SvgText x={(L + R) / 2} y="203" textAnchor="middle" fill={MUTED} fontSize="10">HOLE</SvgText>
      </Svg>
      {!data.points.length && <Text style={styles.note}>Score the first hole to start the line.</Text>}
      {data.points.length > 0 && data.points.length < data.scored.length && <Text style={styles.note}>The line pauses at the first unscored hole.</Text>}
    </View> : <View style={styles.card}>
      <Text style={styles.eyebrow}>HOLE BY HOLE</Text><Text style={styles.title}>Scoring on par</Text>
      <Text style={styles.subtitle}>Strokes on each hole, compared to par</Text>
      <Svg width="100%" height={192} viewBox={`0 0 ${W} 192`} accessibilityLabel="Strokes by hole relative to par">
        <Line x1={L} x2={R} y1={base} y2={base} stroke={GRID} strokeWidth="1.5" />
        <SvgText x={L - 7} y={base + 4} textAnchor="end" fill={MUTED} fontSize="10">PAR</SvgText>
        {data.ordered.map((h, i) => {
          if (h.strokes === null || !h.par) return null;
          const diff = h.strokes - h.par, size = Math.abs(diff) / extremes * barRange;
          const barY = diff > 0 ? base - size : base;
          const labelY = diff > 0 ? barY - 5 : diff < 0 ? base + size + 12 : base - 6;
          return <ReactFragment key={i}><Rect x={x(i) - barWidth / 2} y={diff === 0 ? base - 2 : barY} width={barWidth} height={diff === 0 ? 4 : size} rx="2" fill={diff < 0 ? GREEN : diff > 0 ? RED : GOLD} /><SvgText x={x(i)} y={labelY} textAnchor="middle" fill={colors.cream} fontSize="9" fontWeight="bold">{h.strokes}</SvgText></ReactFragment>;
        })}
        {[0, 8, 17].map(i => <SvgText key={i} x={x(i)} y="189" textAnchor="middle" fill={MUTED} fontSize="10">{data.ordered[i]?.hole ?? i + 1}</SvgText>)}
      </Svg>
      <Text style={styles.note}>Below line: under par · Above line: over par</Text>
    </View>}
  </View>;
}
import { Fragment as ReactFragment } from "react";
const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16, gap: 12, paddingBottom: 20 },
  card: { paddingTop: 4, paddingBottom: 12, minHeight: 280 },
  pills: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  pill: { borderRadius: 18, borderWidth: 1, borderColor: "rgba(232,194,107,0.5)", paddingHorizontal: 14, paddingVertical: 7 },
  pillOn: { backgroundColor: GOLD, borderColor: GOLD },
  pillText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.cream },
  pillTextOn: { color: colors.maroon900 },
  eyebrow: { fontFamily: fonts.capsBold, fontSize: 10, letterSpacing: 1.2, color: GOLD },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream, marginTop: 4 },
  subtitle: { fontFamily: fonts.regular, fontSize: 12, color: MUTED, marginTop: 4, marginBottom: 8 },
  note: { fontFamily: fonts.regular, fontSize: 11, color: MUTED, marginTop: 4 },
  message: { fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted, marginBottom: 24 },
});
