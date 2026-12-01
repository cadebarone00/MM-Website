import { useMemo, useState } from "react";
import * as Haptics from "expo-haptics";
import { Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { pnlTotal, TREND_STATS, trendPoints, type TrendMoney, type TrendPoint, type TrendRound, type TrendStat } from "@/lib/profile/roundTrend";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { colors, fonts, gutter } from "~/lib/theme.ts";

const RANGES: [number | null, string][] = [[5, "5"], [10, "10"], [20, "20"], [null, "All"]];

const money = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}$${Math.abs(n) % 1 ? Math.abs(n).toFixed(2) : Math.abs(n)}`;
const toPar = (n: number) => (n === 0 ? "E" : n > 0 ? `+${n}` : `−${-n}`);
const valueText = (stat: TrendStat, v: number) =>
  stat === "pnl" ? money(v) : stat === "score" ? toPar(v) : stat === "fairways" || stat === "gir" || stat === "scrambling" ? `${v}%` : String(v);
const day = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });

/**
 * Profile → Stats trend graph (owner 2026-11-30): last 5 / 10 / 20 / all rounds, one stat at a time as a line (a dot per
 * round, oldest on the left); tap a dot for its round. P&L (owner only) is the running total of game $, with the range's
 * total on top. Drawn with plain views, like the after-round recap graphs.
 */
export function TrendCard({ rounds, gameMoney }: { rounds: TrendRound[]; gameMoney: TrendMoney[] | null }) {
  const [range, setRange] = useState<number | null>(10);
  const [stat, setStat] = useState<TrendStat>("score");
  const [picked, setPicked] = useState<string | null>(null);
  const [width, setWidth] = useState(0);
  const stats = TREND_STATS.filter((s) => s.id !== "pnl" || gameMoney);
  const points = useMemo(() => trendPoints(rounds, gameMoney ?? [], stat, range), [rounds, gameMoney, stat, range]);
  const shown = points.find((p) => p.id === picked) ?? points.at(-1) ?? null;
  const tap = () => { Haptics.selectionAsync().catch(() => {}); };

  return (
    <GoldBox outline="none" style={styles.card}>
      <View style={styles.top}>
        <Text style={styles.heading}>TRENDS</Text>
        <View style={styles.pills}>
          {RANGES.map(([n, label]) => (
            <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: range === n }} onPress={() => { tap(); setRange(n); setPicked(null); }}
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
          <Pressable key={s.id} accessibilityRole="button" accessibilityState={{ selected: stat === s.id }} onPress={() => { tap(); setStat(s.id); setPicked(null); }}
            style={[styles.chip, stat === s.id && styles.chipOn]}>
            <Text style={[styles.chipText, stat === s.id && styles.chipTextOn]}>{s.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
        {points.length < 2
          ? <Text style={styles.empty}>{points.length ? "Play another round to see a line." : "No rounds with this stat yet."}</Text>
          : width > 0 && <Line points={points} width={width} picked={shown?.id ?? null} onPick={(id) => { tap(); setPicked(id); }} />}
      </View>
      {shown && points.length >= 2 && (
        <Text style={styles.detail} numberOfLines={1}>
          {day(shown.date)}{shown.course ? ` · ${shown.course}` : ""} · <Money text={valueText(stat, shown.value)} />
        </Text>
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

function Line({ points, width, picked, onPick }: { points: TrendPoint[]; width: number; picked: string | null; onPick: (id: string) => void }) {
  const H = 120, pad = 10;
  const values = points.map((p) => p.value);
  const lo = Math.min(...values), hi = Math.max(...values), span = hi - lo || 1;
  const x = (i: number) => pad + (i / (points.length - 1)) * (width - pad * 2);
  const y = (v: number) => pad + (1 - (v - lo) / span) * (H - pad * 2);
  return (
    <View style={{ height: H }} accessibilityLabel={`Line of ${points.length} rounds`}>
      {points.slice(1).map((_, i) => {
        const x1 = x(i), y1 = y(points[i].value), x2 = x(i + 1), y2 = y(points[i + 1].value);
        const len = Math.hypot(x2 - x1, y2 - y1);
        return <View key={`l${i}`} style={[styles.segment, { left: (x1 + x2) / 2 - len / 2, top: (y1 + y2) / 2 - 1, width: len, transform: [{ rotate: `${Math.atan2(y2 - y1, x2 - x1)}rad` }] }]} />;
      })}
      {points.map((p, i) => (
        <Pressable key={p.id} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${p.date} ${p.course}`} onPress={() => onPick(p.id)}
          style={[styles.dot, { left: x(i) - 5, top: y(p.value) - 5 }, picked === p.id && styles.dotOn]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12, padding: gutter },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heading: { fontFamily: fonts.capsSemibold, fontSize: 12, letterSpacing: 1.4, color: colors.avatarGold },
  pills: { flexDirection: "row", gap: 4 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1, borderColor: "rgba(201,168,110,0.45)" },
  pillOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  pillText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.cream },
  pillTextOn: { color: colors.maroon900 },
  pnlRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  pnlLabel: { fontFamily: fonts.regular, fontSize: 12, color: "rgba(251,248,241,0.7)" },
  pnlValue: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  up: { color: colors.goldBright },
  down: { color: colors.errorOnMaroon },
  dollar: { fontFamily: Platform.OS === "ios" ? "System" : undefined, fontWeight: "600" },
  chips: { gap: 6 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: "rgba(251,248,241,0.25)" },
  chipOn: { backgroundColor: colors.cream, borderColor: colors.cream },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  chipTextOn: { color: colors.maroon900 },
  empty: { paddingVertical: 24, textAlign: "center", fontFamily: fonts.regular, fontSize: 14, color: "rgba(251,248,241,0.7)" },
  segment: { position: "absolute", height: 2, borderRadius: 1, backgroundColor: colors.goldBright },
  dot: { position: "absolute", width: 10, height: 10, borderRadius: 5, backgroundColor: colors.maroon900, borderWidth: 2, borderColor: colors.goldBright },
  dotOn: { backgroundColor: colors.goldBright },
  detail: { fontFamily: fonts.regular, fontSize: 13, color: colors.cream },
});
