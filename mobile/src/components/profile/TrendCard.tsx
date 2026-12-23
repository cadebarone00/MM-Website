import { useMemo, useState } from "react";
import * as Haptics from "expo-haptics";
import { Platform, Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { pnlTotal, TREND_STATS, trendAxis, trendBestWorst, trendPoints, type TrendMoney, type TrendPoint, type TrendRound, type TrendStat } from "@/lib/profile/roundTrend";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { colors, fonts, gutter, withAlpha, radius } from "~/lib/theme.ts";

const RANGES: [number | null, string][] = [[5, "5"], [10, "10"], [20, "20"], [null, "All"]];

const money = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}$${Math.abs(n) % 1 ? Math.abs(n).toFixed(2) : Math.abs(n)}`;
const toPar = (n: number) => (n === 0 ? "E" : n > 0 ? `+${n}` : `−${-n}`);
const valueText = (stat: TrendStat, v: number) =>
  stat === "pnl" ? money(v) : stat === "score" ? toPar(v) : stat === "fairways" || stat === "gir" || stat === "scrambling" ? `${v}%` : String(v);

/**
 * Profile → Stats trend graph (owner 2026-11-30): last 5 / 10 / 20 / all rounds, one stat at a time as a line (a dot per
 * round, oldest on the left); tap a dot for its round. P&L (owner only) is the running total of game $, with the range's
 * total on top. Drawn with plain views, like the after-round recap graphs.
 */
export function TrendCard({ rounds, gameMoney }: { rounds: TrendRound[]; gameMoney: TrendMoney[] | null }) {
  const [range, setRange] = useState<number | null>(10);
  const [stat, setStat] = useState<TrendStat>("score");
  const [width, setWidth] = useState(0);
  const stats = TREND_STATS.filter((s) => s.id !== "pnl" || gameMoney);
  const points = useMemo(() => trendPoints(rounds, gameMoney ?? [], stat, range), [rounds, gameMoney, stat, range]);
  const bestWorst = useMemo(() => trendBestWorst(points, stat), [points, stat]);
  const tap = () => { Haptics.selectionAsync().catch(() => {}); };

  return (
    <GoldBox outline="none" style={styles.card}>
      <View style={styles.top}>
        <Text style={styles.heading}>TRENDS</Text>
        <View style={styles.pills}>
          {RANGES.map(([n, label]) => (
            <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: range === n }} onPress={() => { tap(); setRange(n); }}
              style={[styles.pill, range === n && styles.pillOn]}>
              <Text style={[styles.pillText, range === n && styles.pillTextOn]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      {gameMoney && (
        <View style={styles.pnlRow}>
          <Text style={styles.pnlLabel}>P&amp;L</Text>
          <Text style={[styles.pnlValue, pnlTotal(gameMoney, range) > 0 && styles.up, pnlTotal(gameMoney, range) < 0 && styles.down]}>
            <Money text={money(pnlTotal(gameMoney, range))} />
          </Text>
        </View>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {stats.map((s) => (
          <Pressable key={s.id} accessibilityRole="button" accessibilityState={{ selected: stat === s.id }} onPress={() => { tap(); setStat(s.id); }}
            style={[styles.chip, stat === s.id && styles.chipOn]}>
            <Text style={[styles.chipText, stat === s.id && styles.chipTextOn]}>{s.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
        {points.length < 2
          ? <Text style={styles.empty}>{points.length ? "Play another round to see a line." : "No rounds with this stat yet."}</Text>
          : width > 0 && <Line points={points} axis={trendAxis(points, stat)} width={width} label={(v) => valueText(stat, v)} />}
      </View>
      {/* Owner 2026-12-02: no date / course line, just the best and worst number in the range. */}
      {bestWorst && points.length >= 2 && (
        <View style={styles.bestWorst}>
          <Text style={styles.bwText}>Best: <Text style={styles.bwValue}><Money text={valueText(stat, bestWorst.best)} /></Text></Text>
          <Text style={styles.bwText}>Worst: <Text style={styles.bwValue}><Money text={valueText(stat, bestWorst.worst)} /></Text></Text>
        </View>
      )}
    </GoldBox>
  );
}

/** "$" in the system font (the app's font draws it with two lines through it). */
function Money({ text }: { text: string }) {
  if (!text.includes("$")) return <>{text}</>;
  const [before, after] = text.split("$");
  return <>{before}<Text style={styles.dollar}>$</Text>{after}</>;
}

/** The line with a y axis on the left (owner 2026-12-02): top, middle and bottom values, each with a faint guide line. */
function Line({ points, axis: ticks, width, label }: { points: TrendPoint[]; axis: number[]; width: number; label: (v: number) => string }) {
  const H = 120, pad = 10, axis = 44;
  const values = points.map((p) => p.value);
  const lo = Math.min(...values), hi = Math.max(...values), span = hi - lo || 1;
  const w = width - axis;
  const x = (i: number) => axis + pad + (i / (points.length - 1)) * (w - pad * 2);
  const y = (v: number) => (hi === lo ? H / 2 : pad + (1 - (v - lo) / span) * (H - pad * 2));
  return (
    <View style={{ height: H }} accessibilityLabel={`Line of ${points.length} rounds`}>
      {ticks.map((v) => (
        <View key={`a${v}`} style={[styles.tick, { top: Math.max(-8, Math.min(H - 8, y(v) - 8)) }]}>
          <Text style={styles.tickText} numberOfLines={1}><Money text={label(v)} /></Text>
          <View style={styles.grid} />
        </View>
      ))}
      {points.slice(1).map((_, i) => {
        const x1 = x(i), y1 = y(points[i].value), x2 = x(i + 1), y2 = y(points[i + 1].value);
        const len = Math.hypot(x2 - x1, y2 - y1);
        return <View key={`l${i}`} style={[styles.segment, { left: (x1 + x2) / 2 - len / 2, top: (y1 + y2) / 2 - 1, width: len, transform: [{ rotate: `${Math.atan2(y2 - y1, x2 - x1)}rad` }] }]} />;
      })}
      {points.map((p, i) => <View key={p.id} style={[styles.dot, { left: x(i) - 5, top: y(p.value) - 5 }, i === points.length - 1 && styles.dotOn]} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12, padding: gutter },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heading: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1.4, color: colors.avatarGold },
  pills: { flexDirection: "row", gap: 4 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, borderWidth: 1, borderColor: withAlpha(colors.gold, 0.45) },
  pillOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  pillText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.cream },
  pillTextOn: { color: colors.page },
  pnlRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  pnlLabel: { fontFamily: fonts.regular, fontSize: 12, color: withAlpha(colors.cream, 0.7) },
  pnlValue: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  up: { color: colors.goldBright },
  down: { color: colors.errorOnMaroon },
  dollar: { fontFamily: Platform.OS === "ios" ? "System" : undefined, fontWeight: "600" },
  chips: { gap: 6 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: withAlpha(colors.cream, 0.25) },
  chipOn: { backgroundColor: colors.cream, borderColor: colors.cream },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  chipTextOn: { color: colors.page },
  empty: { paddingVertical: 24, textAlign: "center", fontFamily: fonts.regular, fontSize: 14, color: withAlpha(colors.cream, 0.7) },
  segment: { position: "absolute", height: 2, borderRadius: 1, backgroundColor: colors.goldBright },
  dot: { position: "absolute", width: 10, height: 10, borderRadius: 5, backgroundColor: colors.page, borderWidth: 2, borderColor: colors.goldBright },
  dotOn: { backgroundColor: colors.goldBright },
  tick: { position: "absolute", left: 0, right: 0, height: 16, flexDirection: "row", alignItems: "center" },
  tickText: { width: 44, paddingRight: 6, textAlign: "right", fontFamily: fonts.regular, fontSize: 11, color: withAlpha(colors.cream, 0.7) },
  grid: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: withAlpha(colors.cream, 0.15) },
  bestWorst: { flexDirection: "row", justifyContent: "space-between" },
  bwText: { fontFamily: fonts.regular, fontSize: 13, color: withAlpha(colors.cream, 0.7) },
  bwValue: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
});
