import { Fragment, useId, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import Svg, { Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from "react-native-svg";
import type { LiveRoundHole } from "@/lib/platform/liveRounds";

const INK = "#f0f2ec", MUTED = "#767d76", GRID = "#242b25";
const GREEN = "#b6e7ad", GOLD = "#e4dfa0", RED = "#e69a9d";
const W = 340, L = 35, R = 326, TOP = 18, BOTTOM = 180;
const signed = (n: number) => n === 0 ? "E" : n > 0 ? `+${n}` : `−${Math.abs(n)}`;

/** Preserve the contiguous scoring line: never bridge a missing score or invent a result. */
export function RoundGraphs({ holes, parsKnown }: { holes: LiveRoundHole[]; parsKnown: boolean }) {
  const [graph, setGraph] = useState<"scoring" | "par">("scoring");
  const id = useId().replace(/:/g, "");
  const data = useMemo(() => {
    let total = 0, continuous = true;
    const points: { hole: number; value: number; index: number }[] = [];
    holes.forEach((hole, index) => {
      if (hole.strokes === null || !hole.par) continuous = false;
      if (continuous) { total += hole.strokes! - hole.par; points.push({ hole: hole.hole, value: total, index }); }
    });
    return { points, scored: holes.filter(h => h.strokes !== null && h.par > 0) };
  }, [holes]);
  const slots = Math.max(18, holes.length);
  const x = (index: number) => L + (index + 1) * (R - L) / slots;
  const values = [0, ...data.points.map(p => p.value)];
  const low = Math.min(-1, ...values), high = Math.max(1, ...values);
  const y = (value: number) => TOP + (high - value) * (BOTTOM - TOP) / (high - low);
  const path = [`M ${L} ${y(0)}`, ...data.points.map(p => `L ${x(p.index)} ${y(p.value)}`)].join(" ");
  const last = data.points[data.points.length - 1];
  const extremes = Math.max(1, ...data.scored.map(h => Math.abs(h.strokes! - h.par)));
  const base = (TOP + BOTTOM) / 2, barRange = 65, barWidth = Math.min(9, (R - L) / slots * 0.56);
  const totalStrokes = data.scored.reduce((sum, h) => sum + h.strokes!, 0);
  const toPar = data.scored.reduce((sum, h) => sum + h.strokes! - h.par, 0);
  const ready = parsKnown && data.scored.length > 0;
  const ticks = [...new Set(Array.from({ length: 5 }, (_, i) => Math.round(high - i * (high - low) / 4)))];
  return <View style={styles.wrap}><View style={styles.card}>
    <Text style={styles.title}>{graph === "scoring" ? "Round progress" : "Scoring on par"}</Text>
    <View style={styles.metrics}>
      {[["Score to par", ready ? signed(toPar) : "—"], ["Strokes", ready ? String(totalStrokes) : "—"], ["Holes played", ready ? String(data.scored.length) : "—"]].map(([label, value]) => <View key={label} style={styles.metric}><Text style={styles.metricLabel}>{label}</Text><Text style={styles.metricValue}>{value}</Text></View>)}
    </View>
    <View style={styles.tabs} accessibilityRole="tablist" accessibilityLabel="Choose graph">
      {([["scoring", "Scoring"], ["par", "Scoring on par"]] as const).map(([key, label]) => <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: graph === key }} onPress={() => setGraph(key)} style={styles.tab}><Text style={[styles.tabText, graph === key && styles.tabTextOn]}>{label}</Text><View style={[styles.underline, graph === key && styles.underlineOn]} /></Pressable>)}
    </View>
    {!ready ? <View style={styles.empty}><Text style={styles.note}>{!parsKnown ? "Graphs need confirmed hole pars." : "Graphs will appear as holes are scored."}</Text></View> : <>
      <Svg width="100%" height={224} viewBox={`0 0 ${W} 224`} accessible accessibilityLabel={graph === "scoring" ? "Cumulative score to par by hole. Green under par, yellow even, red over par." : "Strokes by hole relative to par"}>
        <Defs>
          <LinearGradient id={`${id}line`} x1="0" y1={TOP} x2="0" y2={BOTTOM} gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor={RED} /><Stop offset={(high / (high - low)).toString()} stopColor={GOLD} /><Stop offset="1" stopColor={GREEN} /></LinearGradient>
          <LinearGradient id={`${id}fill`} x1="0" y1={TOP} x2="0" y2={BOTTOM} gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor={RED} stopOpacity="0.16" /><Stop offset="0.55" stopColor={GOLD} stopOpacity="0.08" /><Stop offset="1" stopColor={GREEN} stopOpacity="0.01" /></LinearGradient>
          <LinearGradient id={`${id}red`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={RED} /><Stop offset="1" stopColor={RED} stopOpacity="0.35" /></LinearGradient>
          <LinearGradient id={`${id}green`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={GREEN} stopOpacity="0.35" /><Stop offset="1" stopColor={GREEN} /></LinearGradient>
        </Defs>
        {(graph === "scoring" ? ticks : [extremes, 0, -extremes]).map(v => {
          const rowY = graph === "scoring" ? y(v) : base - v / extremes * barRange;
          return <Fragment key={v}><Line x1={L} x2={R} y1={rowY} y2={rowY} stroke={GRID} strokeWidth="0.8" strokeDasharray="3 7" /><SvgText x={L - 10} y={rowY + 4} textAnchor="end" fill={MUTED} fontSize="11">{signed(v)}</SvgText></Fragment>;
        })}
        {graph === "scoring" ? last && <>
          <Path d={`${path} L ${x(last.index)} ${BOTTOM} L ${L} ${BOTTOM} Z`} fill={`url(#${id}fill)`} />
          <Path d={path} fill="none" stroke={`url(#${id}line)`} strokeWidth="5" strokeOpacity="0.07" strokeLinejoin="round" strokeLinecap="round" />
          <Path d={path} fill="none" stroke={`url(#${id}line)`} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
        </> : holes.map((h, i) => {
          if (h.strokes === null || !h.par) return null;
          const diff = h.strokes - h.par, size = Math.abs(diff) / extremes * barRange;
          const barY = diff > 0 ? base - size : base;
          return <Fragment key={i}><Rect x={x(i) - barWidth / 2} y={diff === 0 ? base - 1.5 : barY} width={barWidth} height={diff === 0 ? 3 : size} rx="2.5" fill={diff < 0 ? `url(#${id}green)` : diff > 0 ? `url(#${id}red)` : GOLD} /><SvgText x={x(i)} y={diff > 0 ? barY - 7 : diff < 0 ? base + size + 13 : base - 8} textAnchor="middle" fill={INK} fontSize="11">{h.strokes}</SvgText></Fragment>;
        })}
        {[0, 4, 8, 13, 17].map(i => <SvgText key={i} x={x(i)} y="204" textAnchor="middle" fill={MUTED} fontSize="11">{holes[i]?.hole ?? i + 1}</SvgText>)}
        <SvgText x={(L + R) / 2} y="223" textAnchor="middle" fill={MUTED} fontSize="11">Hole</SvgText>
      </Svg>
      <View style={styles.legend}><View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: GREEN }]} /><Text style={styles.legendText}>Under par</Text></View><View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: GOLD }]} /><Text style={styles.legendText}>Even</Text></View><View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: RED }]} /><Text style={styles.legendText}>Over par</Text></View></View>
      {graph === "scoring" && !last && <Text style={styles.note}>Score the first hole to start the line.</Text>}
      {graph === "scoring" && last && data.points.length < data.scored.length && <Text style={styles.note}>The line pauses at the first unscored hole.</Text>}
    </>}
  </View></View>;
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingBottom: 24 },
  card: { backgroundColor: "#090d0b", borderRadius: 28, paddingHorizontal: 18, paddingTop: 22, paddingBottom: 20, borderWidth: 1, borderColor: "rgba(207,225,210,0.07)", boxShadow: "0 10px 28px rgba(0,0,0,0.28)" },
  title: { fontSize: 17, fontWeight: "500", color: INK, letterSpacing: -0.3 },
  metrics: { flexDirection: "row", gap: 12, marginTop: 20, marginBottom: 16 },
  metric: { flex: 1 },
  metricLabel: { fontSize: 11, color: MUTED, marginBottom: 6 },
  metricValue: { fontSize: 19, fontWeight: "500", color: INK, fontVariant: ["tabular-nums"], letterSpacing: -0.5 },
  tabs: { flexDirection: "row", gap: 24, marginBottom: 16 },
  tab: { minHeight: 44, justifyContent: "center" },
  tabText: { fontSize: 13, color: MUTED },
  tabTextOn: { color: INK },
  underline: { height: 2, marginTop: 7, borderRadius: 2, backgroundColor: "transparent" },
  underlineOn: { backgroundColor: GREEN },
  legend: { flexDirection: "row", justifyContent: "center", gap: 16, marginTop: 12, flexWrap: "wrap" },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  dot: { width: 4, height: 4, borderRadius: 2 },
  legendText: { color: MUTED, fontSize: 11 },
  note: { color: MUTED, fontSize: 11, lineHeight: 17, marginTop: 10 },
  empty: { minHeight: 180, justifyContent: "center", alignItems: "center" },
});
