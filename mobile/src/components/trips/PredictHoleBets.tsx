import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { GlassGlowBox } from "~/components/GlassGlowBox.tsx";
import { accentFor } from "~/lib/paperAccent.ts";
import { colors, fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";
import type { HoleBet, HoleBetRow, Market } from "@/lib/platform/predictBets";
import { holeScoreKey, holeShotKey, type Pool } from "@/lib/platform/predictPools";
import { canBuy } from "@/lib/platform/predictMarket";

export type HolesMarket = Extract<Market, { kind: "holes" }>;

/**
 * Props → Hole Bets (owner 2026-12-29, project_specs.md "Predict: two new bets"): pick one of the round's holes, then a
 * player: hit or miss the fairway (the 3 random par 4s / 5s) or the green (the par 3s), or over / under their score on it.
 * 🔒 = betting on that hole is closed for that player, or it's a bet on yourself to do worse.
 */
export function PredictHoleBets({ market, pools, onPick, locked, fmt, whenText, place }: {
  market: HolesMarket; pools: Map<string, Pool>; onPick: (pool: Pool, outcome: number) => void;
  locked: (pool: Pool, outcome: number) => boolean; fmt: (p: number) => string; whenText?: string; place: number;
}) {
  const [holePick, setHolePick] = useState<number | null>(null);
  const [score, setScore] = useState(false);
  const [lineOf, setLineOf] = useState<Record<string, number>>({}); // each player's line on each hole, by value
  const holes = market.holes.filter((x) => !x.held);
  const x: HoleBet | undefined = holes.find((h) => h.hole === holePick) ?? holes[0];
  if (!x) return null;
  const shot = x.par === 3 ? "gr" as const : "fw" as const, shotName = shot === "gr" ? "Green" : "Fairway";

  const price = (pool: Pool, o: 0 | 1, words: string) => {
    const won = !!pool.done && pool.chances[o] > 1 - 1e-9, back = !!pool.done && pool.chances[o] > 1e-9 && !won;
    const shut = !!pool.locked || locked(pool, o), off = !!pool.done || shut || !canBuy(pool.chances[o]);
    const text = won ? "Won" : back ? "Back" : pool.done ? "–" : shut ? "🔒" : canBuy(pool.chances[o]) ? fmt(pool.chances[o]) : "–";
    return <Pressable accessibilityRole="button" accessibilityLabel={`${words}, ${won ? "won" : back ? "coins back" : off ? "locked" : text}`} disabled={off} onPress={() => onPick(pool, o)}
      style={({ pressed }) => [styles.price, o ? styles.no : styles.yes, won && styles.won, !!pool.done && !won && styles.dim, pressed && { opacity: 0.6 }]}>
      <Text style={[styles.priceText, { color: o ? "#ffd0d0" : "#bff0cd" }]}>{text}</Text>
    </Pressable>;
  };
  const shotRow = (r: HoleBetRow) => {
    const pool = pools.get(holeShotKey(market.round, x.hole, shot, r.id));
    if (!pool) return null;
    return <View key={r.id} style={styles.row}>
      <Text style={styles.name} numberOfLines={1}>{r.name}</Text>
      {price(pool, 0, `${r.name} hits the ${shotName.toLowerCase()}`)}
      {price(pool, 1, `${r.name} misses the ${shotName.toLowerCase()}`)}
    </View>;
  };
  const scoreRow = (r: HoleBetRow) => {
    const id = `${x.hole}:${r.id}`, found = r.lines.findIndex((l) => l.line === lineOf[id]);
    const at = found >= 0 ? found : Math.max(0, r.lines.findIndex((l) => l.line === r.line)), line = r.lines[at]?.line;
    const pool = line === undefined ? undefined : pools.get(holeScoreKey(market.round, x.hole, r.id, line));
    if (!pool) return null;
    const move = (step: number) => { const next = r.lines[at + step]; if (next) setLineOf((m) => ({ ...m, [id]: next.line })); };
    const arrow = (step: -1 | 1) => { const end = !r.lines[at + step];
      return <Pressable hitSlop={8} disabled={end} onPress={() => move(step)} importantForAccessibility="no"><Text style={[styles.arrow, end && { opacity: 0.25 }]}>{step < 0 ? "‹" : "›"}</Text></Pressable>; };
    return <View key={r.id} style={styles.row}>
      <Text style={styles.name} numberOfLines={1}>{r.name}</Text>
      <View style={styles.line} accessible accessibilityRole="adjustable" accessibilityLabel={`${r.name} line ${line}`}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]} onAccessibilityAction={(e) => move(e.nativeEvent.actionName === "increment" ? 1 : -1)}>
        {arrow(-1)}<Text style={styles.lineText}>{line}</Text>{arrow(1)}
      </View>
      {price(pool, 0, `${r.name} over ${line}`)}
      {price(pool, 1, `${r.name} under ${line}`)}
    </View>;
  };
  return <GlassGlowBox accent={accentFor(place)} style={styles.card} contentStyle={styles.inner}>
    <Text style={styles.title}>Hole Bets</Text>
    <Text style={styles.sub}>Round {market.round + 1}{whenText ? ` · ${whenText}` : ""}</Text>
    <View style={styles.holes} accessibilityRole="tablist" accessibilityLabel="Hole">
      {holes.map((h) => { const on = h === x;
        return <Pressable key={h.hole} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={`Hole ${h.hole}, par ${h.par}`} hitSlop={4} onPress={() => setHolePick(h.hole)} style={[styles.hole, on && styles.holeOn]}>
          <Text style={[styles.holeText, on && styles.holeTextOn]}>{h.hole}</Text>
          <Text style={styles.holePar}>Par {h.par}</Text>
        </Pressable>; })}
    </View>
    <View style={styles.tabs} accessibilityRole="tablist" accessibilityLabel="Which bet">
      {[shotName, "Score"].map((name, i) => { const on = score === (i === 1);
        return <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setScore(i === 1)} style={[styles.tab, on && styles.tabOn]}>
          <Text style={[styles.tabText, on && styles.holeTextOn]}>{name}</Text>
        </Pressable>; })}
    </View>
    <View style={styles.row}>
      <Text style={[styles.head, styles.name, { textAlign: "left" }]}>Hole {x.hole}</Text>
      {score && <Text style={[styles.head, styles.lineWidth]}>Line</Text>}
      <Text style={[styles.head, styles.priceWidth]}>{score ? "Over" : "Hit"}</Text>
      <Text style={[styles.head, styles.priceWidth]}>{score ? "Under" : "Miss"}</Text>
    </View>
    {x.rows.map(score ? scoreRow : shotRow)}
    <Text style={styles.note}>Closes once a player has a score within 3 holes. Coins back if it never gets entered.</Text>
  </GlassGlowBox>;
}

const soft = withAlpha(colors.white, 0.7);
const styles = StyleSheet.create({
  card: { marginHorizontal: gutter },
  inner: { paddingTop: 14, paddingBottom: 12, paddingHorizontal: 16 },
  title: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 27, color: colors.cream, textAlign: "center" },
  sub: { marginTop: 2, fontFamily: fonts.semibold, fontSize: 13, color: colors.cream, textAlign: "center" },
  holes: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 12 },
  hole: { minWidth: 48, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: radius.chip, borderWidth: 1, borderColor: withAlpha(colors.white, 0.2) },
  holeOn: { borderColor: colors.avatarGold, backgroundColor: withAlpha(colors.avatarGold, 0.18) },
  holeText: { fontFamily: fonts.bold, fontSize: 16, color: soft },
  holeTextOn: { color: colors.cream },
  holePar: { fontFamily: fonts.semibold, fontSize: 10, color: soft },
  tabs: { flexDirection: "row", marginTop: 8 },
  tab: { flex: 1, minHeight: 40, alignItems: "center", justifyContent: "center", borderBottomWidth: 2, borderBottomColor: "transparent" },
  tabOn: { borderBottomColor: colors.avatarGold },
  tabText: { fontFamily: fonts.bold, fontSize: 15, color: soft },
  row: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 40 },
  name: { flex: 1, minWidth: 0, fontFamily: fonts.bold, fontSize: 13, color: colors.white },
  head: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.6, color: soft, textAlign: "center" },
  lineWidth: { width: 72 },
  priceWidth: { width: 58 },
  line: { width: 72, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  arrow: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 22, color: colors.goldBright, paddingHorizontal: 4 },
  lineText: { fontFamily: fonts.bold, fontSize: 15, color: colors.white, fontVariant: ["tabular-nums"] },
  price: { width: 58, height: 32, borderRadius: radius.chip, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  yes: { borderColor: "rgba(127,211,154,0.5)", backgroundColor: "rgba(127,211,154,0.12)" },
  no: { borderColor: "rgba(255,154,154,0.45)", backgroundColor: "rgba(255,154,154,0.1)" },
  won: { borderColor: colors.avatarGold, borderWidth: 2 },
  dim: { opacity: 0.4 },
  priceText: { fontFamily: fonts.bold, fontSize: 13, fontVariant: ["tabular-nums"] },
  note: { marginTop: 8, fontFamily: fonts.semibold, fontSize: 12, lineHeight: 17, color: soft, textAlign: "center" },
});
