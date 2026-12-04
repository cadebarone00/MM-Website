import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Pool } from "@/lib/platform/predictPools";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { apiGet } from "~/lib/api.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";

type Candle = { outcome: number; t: string; o: number; h: number; l: number; c: number; v: number };
type Bar = { t: number; o: number; h: number; l: number; c: number; v: number };

const UP = "#7fd39a", DOWN = "#ff9a9a", BUCKET = 10 * 60_000;
// Ranges (owner 2026-12-04): 1H / 6H, Trip = since the first bet on this pool, All Time = every candle on file (odds
// moving with profile rounds before anyone bet, too). 0 = no fixed length.
const RANGES = [["1H", 6], ["6H", 36], ["Trip", 0], ["All Time", 0]] as const;
const white = (a: number) => `rgba(255,255,255,${a})`;
const cents = (p: number) => `${Math.round(p * 100)}¢`;
const clock = (t: number) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/**
 * Prices this phone has seen in the current 10 minutes, per pool outcome (owner 2026-12-04: "the contract is worth more
 * but the candle didn't move"): the live candle opens at the first price seen this window, not at today's price, so a
 * bet or a score moves it even before the saved history catches up.
 */
const seen = new Map<string, { bucket: number; open: number; high: number; low: number }>();
export function notePrices(pools: Iterable<Pool>) {
  const bucket = Math.floor(Date.now() / BUCKET) * BUCKET;
  for (const pool of pools) pool.chances.forEach((price, outcome) => {
    const id = `${pool.key}#${outcome}`, was = seen.get(id);
    if (!was || was.bucket !== bucket) seen.set(id, { bucket, open: price, high: price, low: price });
    else { was.high = Math.max(was.high, price); was.low = Math.min(was.low, price); }
  });
}

/**
 * Predict → tap a card (owner 2026-12-04, project_specs.md "Predict: a Kalshi-style market"): the bet at the top with its
 * price, a candlestick chart (one candle per 10 minutes: open / high / low / close, green up, red down) with the coins
 * traded under it, then every outcome to buy. Prices are the house's (the model moved by everyone's bets).
 * `items`: the pools this card can chart (e.g. each line or player), picked from the drop-down on the title.
 */
export function PredictBetSheet({ tripId, title, items, sample, volume = {}, focus, holdings, onSell, onBuy, onClose }: {
  tripId: string; title: string; items: { label: string; pool: Pool }[]; sample: boolean; volume?: Record<string, number[]>;
  /** Opened from a bet button on the card: start on that pool and outcome. */
  focus?: { key: string; outcome: number };
  /** My open bets on a pool (index in my wallet, outcome, what it sells for now) and selling one (owner 2026-12-04: Sell next to Buy). */
  holdings?: (key: string) => { index: number; outcome: number; value: number }[]; onSell?: (index: number) => void;
  onBuy: (pool: Pool, outcome: number) => void; onClose: () => void;
}) {
  const [item, setItem] = useState(() => Math.max(0, focus ? items.findIndex((it) => it.pool.key === focus.key) : 0));
  const pool = items[Math.min(item, items.length - 1)]?.pool;
  const [outcome, setOutcome] = useState(() => focus && pool?.key === focus.key ? focus.outcome : topOutcome(pool));
  const [range, setRange] = useState<(typeof RANGES)[number][0]>("6H");
  const [candles, setCandles] = useState<Candle[]>([]);
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [menu, setMenu] = useState<"item" | "outcome" | null>(null);

  // This pool's history, refreshed every minute while open.
  useEffect(() => {
    if (!pool || sample) { setCandles([]); return; }
    let live = true;
    const load = () => void apiGet<{ candles?: Candle[] }>(`/api/golf-trips/${tripId}/predict-candles?key=${encodeURIComponent(pool.key)}`)
      .then((reply) => { if (live && reply.ok) setCandles(Array.isArray(reply.data.candles) ? reply.data.candles : []); });
    load();
    const timer = setInterval(load, 60_000);
    return () => { live = false; clearInterval(timer); };
  }, [tripId, pool?.key, sample]);
  const firstKey = useState(() => pool?.key)[0];
  // A different line / player picked: start on its favourite (the opening pool keeps the outcome it was opened on).
  useEffect(() => { if (pool?.key !== firstKey) { setOutcome(topOutcome(pool)); setPicked(null); } }, [pool?.key]);

  const now = pool?.chances[outcome] ?? 0;
  // One outcome's candles over the range, ending at its live price.
  const barsFor = (which: number, price: number) => {
    const own = candles.filter((c) => c.outcome === which).map((c) => ({ t: Date.parse(c.t), o: c.o, h: c.h, l: c.l, c: c.c, v: c.v }));
    const now = price;
    // The live price joins the current candle (or opens one), so the chart always ends at today's price.
    const bucket = Math.floor(Date.now() / BUCKET) * BUCKET, last = own[own.length - 1];
    const mine = pool ? seen.get(`${pool.key}#${which}`) : undefined, here = mine && mine.bucket === bucket ? mine : undefined;
    if (last && last.t === bucket) Object.assign(last, { h: Math.max(last.h, now, here?.high ?? 0), l: Math.min(last.l, now, here?.low ?? 1), c: now });
    else {
      const open = here?.open ?? last?.c ?? now;
      own.push({ t: bucket, o: open, h: Math.max(now, open, here?.high ?? 0), l: Math.min(now, open, here?.low ?? 1), c: now, v: 0 });
    }
    const count = RANGES.find(([r]) => r === range)![1];
    const firstBet = own.find((b) => b.v > 0)?.t;
    const shown = count ? own.filter((b) => b.t > bucket - count * BUCKET)
      : range === "Trip" && firstBet !== undefined ? own.filter((b) => b.t >= firstBet) : own;
    return group(shown, 60); // at most 60 candles across (a long range merges them into 20-, 30-minute … candles)
  };
  const bars = useMemo(() => barsFor(outcome, now), [candles, outcome, now, range]);
  // A yes / no bet (two outcomes, owner 2026-12-04): a line chart, Yes (the first outcome) green and No red.
  const binary = (pool?.outcomes.length ?? 0) === 2;
  const lines = useMemo(() => binary && pool ? [barsFor(0, pool.chances[0]), barsFor(1, pool.chances[1])] : null, [candles, binary, pool?.chances[0], pool?.chances[1], range]);

  if (!pool) return null;
  const first = bars[0]?.o ?? now, change = Math.round((now - first) * 100);
  const spanOf = lines ? [...lines[0], ...lines[1]].map((b) => b.c) : bars.flatMap((b) => [b.l, b.h]);
  const lo = Math.max(0, Math.min(...spanOf) - 0.02), hi = Math.min(1, Math.max(...spanOf) + 0.02);
  const span = Math.max(0.04, hi - lo), topV = Math.max(1, ...bars.map((b) => b.v));
  // Smaller candles (owner 2026-12-04): a shorter chart, and room for at least 30 candles across.
  const H = 130, VOL = 24, count = lines ? Math.max(lines[0].length, lines[1].length) : bars.length;
  const slot = width && count ? width / Math.max(count, 30) : 0;
  const y = (p: number) => (1 - (p - lo) / span) * H;
  const tip = picked !== null ? bars[picked] : null;
  const lineTip = lines && picked !== null ? { t: (lines[0][picked] ?? lines[1][picked])?.t ?? 0, yes: lines[0][picked]?.c, no: lines[1][picked]?.c, v: (lines[0][picked]?.v ?? 0) + (lines[1][picked]?.v ?? 0) } : null;

  return (
    // A pull-down sheet (owner 2026-12-04: "easier to slide down to get out of"): drag the grab bar, the title, or the
    // page when it's scrolled to the top; a tap on the dimmed background closes it too.
    <SlideUp onClose={onClose}>
      <SafeAreaView style={styles.page} edges={["bottom"]}>
        <View style={styles.top}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          <SheetClose onPress={onClose} />
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          {/* The bet at the top: the outcome, its price and the move over the range. */}
          {/* Drop-downs on the titles (owner 2026-12-04: instead of rows of name pills): which line / player, then which outcome. */}
          <View style={{ gap: 6 }}>
            {items.length > 1 && <Dropdown label={items[Math.min(item, items.length - 1)].label} small open={menu === "item"} onToggle={() => setMenu(menu === "item" ? null : "item")}
              options={items.map((it) => it.label)} chosen={item} onPick={(i) => { setItem(i); setMenu(null); }} />}
            <Dropdown label={pool.outcomes[outcome]} open={menu === "outcome"} onToggle={() => setMenu(menu === "outcome" ? null : "outcome")}
              options={pool.outcomes} chosen={outcome} onPick={(i) => { setOutcome(i); setPicked(null); setMenu(null); }} />
            <View style={styles.priceRow}>
              <Text style={styles.price}>{cents(now)}</Text>
              <Text style={[styles.change, { color: change > 0 ? UP : change < 0 ? DOWN : white(0.55) }]}>{change > 0 ? `▲ ${change}` : change < 0 ? `▼ ${-change}` : "—"}</Text>
            </View>
            <Text style={styles.tip}>{lines
              ? lineTip ? `${clock(lineTip.t)} · ${pool.outcomes[0]} ${lineTip.yes !== undefined ? cents(lineTip.yes) : "—"} · ${pool.outcomes[1]} ${lineTip.no !== undefined ? cents(lineTip.no) : "—"} · ${Math.round(lineTip.v)} coins` : `Green ${pool.outcomes[0]} · Red ${pool.outcomes[1]} · tap for numbers`
              : tip ? `${clock(tip.t)} · O ${cents(tip.o)}  H ${cents(tip.h)}  L ${cents(tip.l)}  C ${cents(tip.c)} · ${Math.round(tip.v)} coins` : "10-minute candles · tap one for its numbers"}</Text>
          </View>

          {/* Candlestick chart + volume bars. */}
          <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: H + VOL + 22 }} accessibilityLabel={`Price chart, now ${cents(now)}`}>
            {width > 0 && <>
              {[hi, (hi + lo) / 2, lo].map((p, i) => <View key={i} style={[styles.grid, { top: y(p) }]}><Text style={styles.gridText}>{cents(p)}</Text></View>)}
              {lines ? <>
                {/* Yes (green) and No (red) lines, a dot on today's price; tap a column for its numbers; coins as bars. */}
                {lines.map((series, which) => series.slice(1).map((b, i) => (
                  <Segment key={`${which}-${b.t}`} x1={i * slot + slot / 2} y1={y(series[i].c)} x2={(i + 1) * slot + slot / 2} y2={y(b.c)} color={which ? DOWN : UP} />
                )))}
                {lines.map((series, which) => { const last = series[series.length - 1]; return last ? <View key={which} style={[styles.dot, { left: (series.length - 1) * slot + slot / 2 - 4, top: y(last.c) - 4, backgroundColor: which ? DOWN : UP }]} /> : null; })}
                {Array.from({ length: count }, (_, i) => {
                  const v = (lines[0][i]?.v ?? 0) + (lines[1][i]?.v ?? 0);
                  const topVol = Math.max(1, ...Array.from({ length: count }, (_, j) => (lines[0][j]?.v ?? 0) + (lines[1][j]?.v ?? 0)));
                  return <Pressable key={i} accessibilityRole="button" accessibilityLabel={`Point ${i + 1}`} onPress={() => setPicked(picked === i ? null : i)}
                    style={[styles.column, { left: i * slot, width: slot, height: H + VOL }, picked === i && styles.columnOn]}>
                    <View style={{ position: "absolute", left: slot * 0.3, width: slot * 0.4, bottom: 0, height: (v / topVol) * (VOL - 4), backgroundColor: white(0.22) }} />
                  </Pressable>;
                })}
              </> : bars.map((b, i) => {
                const x = i * slot, up = b.c >= b.o, color = up ? UP : DOWN;
                const bodyTop = y(Math.max(b.o, b.c)), bodyH = Math.max(2, Math.abs(y(b.o) - y(b.c)));
                return (
                  <Pressable key={b.t} accessibilityRole="button" accessibilityLabel={`${clock(b.t)}: closed ${cents(b.c)}`} onPress={() => setPicked(picked === i ? null : i)}
                    style={[styles.column, { left: x, width: slot, height: H + VOL }, picked === i && styles.columnOn]}>
                    <View style={{ position: "absolute", left: slot / 2 - 0.5, top: y(b.h), width: 1, height: Math.max(1, y(b.l) - y(b.h)), backgroundColor: color }} />
                    <View style={{ position: "absolute", left: slot * 0.3, width: slot * 0.4, top: bodyTop, height: bodyH, backgroundColor: color, borderRadius: 1 }} />
                    <View style={{ position: "absolute", left: slot * 0.3, width: slot * 0.4, bottom: 0, height: (b.v / topV) * (VOL - 4), backgroundColor: white(0.22) }} />
                  </Pressable>
                );
              })}
              <Text style={[styles.axis, { left: 0, top: H + VOL + 4 }]}>{bars[0] ? clock(bars[0].t) : ""}</Text>
              <Text style={[styles.axis, { right: 0, top: H + VOL + 4 }]}>Now</Text>
            </>}
          </View>
          <View style={styles.ranges}>
            {RANGES.map(([r]) => (
              <Pressable key={r} accessibilityRole="tab" accessibilityState={{ selected: r === range }} onPress={() => { setRange(r); setPicked(null); }} style={[styles.range, r === range && styles.chipOn]}>
                <Text style={[styles.chipText, r === range && styles.chipTextOn]}>{r}</Text>
              </Pressable>
            ))}
          </View>

          {/* Every outcome at the house's price, with the coins bet on it (Volume, owner 2026-12-04). */}
          <View style={styles.list}>
            <View style={styles.headRow}>
              <Text style={[styles.head, { flex: 1, textAlign: "left" }]}>Option</Text>
              <Text style={[styles.head, { width: 48 }]}>Price</Text>
              <Text style={[styles.head, { width: 56 }]}>Volume</Text>
              <View style={{ width: 54 }} />
              <View style={{ width: 54 }} />
            </View>
            {pool.outcomes.map((name, i) => (
              <View key={i} style={styles.row}>
                <Text style={styles.rowName} numberOfLines={1}>{name}</Text>
                <Text style={styles.rowPrice}>{cents(pool.chances[i])}</Text>
                <Text style={styles.rowVolume}>{Math.round(volume[pool.key]?.[i] ?? 0).toLocaleString()}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={`Buy ${name} at ${cents(pool.chances[i])}`} onPress={() => onBuy(pool, i)} style={styles.buy}>
                  <Text style={styles.buyText}>Buy</Text>
                </Pressable>
                {(() => {
                  // Sell: cash out my bet on this option at today's price (one bet at a time if I have several). Just "Sell" (owner 2026-12-04).
                  const mine = holdings?.(pool.key).filter((h) => h.outcome === i) ?? [];
                  return <Pressable accessibilityRole="button" accessibilityLabel={mine.length ? `Sell ${name} for ${Math.round(mine[0].value)} coins` : `Nothing to sell on ${name}`}
                    disabled={!mine.length || !onSell} onPress={() => onSell?.(mine[0].index)} style={[styles.sell, !mine.length && styles.sellOff]}>
                    <Text style={styles.sellText}>Sell</Text>
                  </Pressable>;
                })()}
              </View>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </SlideUp>
  );
}

/** A title that opens a list under it: the chosen name with ▾; tap a row to pick it (the pick is ticked). */
function Dropdown({ label, options, chosen, open, onToggle, onPick, small = false }: { label: string; options: string[]; chosen: number; open: boolean; onToggle: () => void; onPick: (i: number) => void; small?: boolean }) {
  return <View>
    <Pressable accessibilityRole="combobox" accessibilityState={{ expanded: open }} accessibilityLabel={`${label}. Change`} onPress={onToggle} style={styles.dropTitle}>
      {/* No arrow: the underlined name says "tap to change" (owner 2026-12-04). */}
      <Text style={[small ? styles.dropSmall : styles.outcome, styles.underlined, { flexShrink: 1 }]} numberOfLines={1}>{label}</Text>
    </Pressable>
    {open && <View style={styles.menu} accessibilityRole="menu">
      <ScrollView style={{ maxHeight: 260 }} nestedScrollEnabled>
        {options.map((name, i) => (
          <Pressable key={i} accessibilityRole="menuitem" accessibilityState={{ selected: i === chosen }} onPress={() => onPick(i)}
            style={({ pressed }) => [styles.option, i > 0 && styles.optionLine, pressed && styles.optionPressed]}>
            <Text style={[styles.optionText, i === chosen && styles.optionOn]} numberOfLines={1}>{name}</Text>
            {i === chosen && <Text style={styles.check}>✓</Text>}
          </Pressable>
        ))}
      </ScrollView>
    </View>}
  </View>;
}

/** One straight piece of a line chart, from (x1, y1) to (x2, y2): a thin bar turned to the right angle. */
function Segment({ x1, y1, x2, y2, color }: { x1: number; y1: number; x2: number; y2: number; color: string }) {
  const length = Math.hypot(x2 - x1, y2 - y1), angle = Math.atan2(y2 - y1, x2 - x1);
  return <View pointerEvents="none" style={{ position: "absolute", left: (x1 + x2) / 2 - length / 2, top: (y1 + y2) / 2 - 1, width: length, height: 2, borderRadius: 1, backgroundColor: color, transform: [{ rotate: `${angle}rad` }] }} />;
}

/** The outcome to chart first: Yes on a yes / no pool, otherwise the favourite. */
function topOutcome(pool?: Pool): number {
  if (!pool || pool.outcomes.length <= 2) return 0;
  return pool.chances.reduce((best, c, i) => (c > pool.chances[best] ? i : best), 0);
}

/** Merges neighbouring candles so at most `max` show (a long trip gets 20-, 30-minute … candles). */
function group(bars: Bar[], max: number): Bar[] {
  if (bars.length <= max) return bars;
  const size = Math.ceil(bars.length / max), out: Bar[] = [];
  for (let i = 0; i < bars.length; i += size) {
    const part = bars.slice(i, i + size);
    out.push({ t: part[0].t, o: part[0].o, c: part[part.length - 1].c, h: Math.max(...part.map((b) => b.h)), l: Math.min(...part.map((b) => b.l)), v: part.reduce((a, b) => a + b.v, 0) });
  }
  return out;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingHorizontal: gutter, paddingTop: 4, paddingBottom: 8 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  content: { paddingHorizontal: gutter, paddingBottom: 40, gap: 14 },
  chip: { minHeight: 34, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: white(0.2), alignItems: "center", justifyContent: "center", maxWidth: 220 },
  chipOn: { backgroundColor: colors.cream, borderColor: colors.cream },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  chipTextOn: { color: colors.maroon900 },
  outcome: { fontFamily: fonts.capsBold, fontSize: 16, letterSpacing: 0.6, color: colors.cream },
  dropSmall: { fontFamily: fonts.capsSemibold, fontSize: 12, letterSpacing: 0.6, color: white(0.6) },
  dropTitle: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", maxWidth: "100%", paddingVertical: 4 },
  underlined: { textDecorationLine: "underline", textDecorationColor: colors.goldBright },
  menu: { marginTop: 4, borderRadius: 10, borderWidth: 1, borderColor: white(0.2), backgroundColor: "rgba(0,0,0,0.35)", overflow: "hidden" },
  option: { minHeight: 42, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12 },
  optionLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: white(0.15) },
  optionPressed: { backgroundColor: white(0.08) },
  optionText: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  optionOn: { fontFamily: fonts.bold, color: colors.goldBright },
  check: { fontFamily: fonts.bold, fontSize: 14, color: colors.goldBright },
  priceRow: { flexDirection: "row", alignItems: "baseline", gap: 10 },
  price: { fontFamily: fonts.bold, fontSize: 40, color: colors.cream, fontVariant: ["tabular-nums"] },
  change: { fontFamily: fonts.bold, fontSize: 16, fontVariant: ["tabular-nums"] },
  tip: { fontFamily: fonts.regular, fontSize: 12, color: white(0.55), fontVariant: ["tabular-nums"] },
  grid: { position: "absolute", left: 0, right: 0, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: white(0.12) },
  gridText: { position: "absolute", right: 0, top: -14, fontFamily: fonts.regular, fontSize: 10, color: white(0.4) },
  column: { position: "absolute", top: 0 },
  columnOn: { backgroundColor: white(0.06) },
  dot: { position: "absolute", width: 8, height: 8, borderRadius: 4 },
  axis: { position: "absolute", fontFamily: fonts.regular, fontSize: 11, color: white(0.45) },
  ranges: { flexDirection: "row", gap: 8, justifyContent: "center" },
  range: { minWidth: 52, paddingHorizontal: 10, minHeight: 32, borderRadius: 999, borderWidth: 1, borderColor: white(0.2), alignItems: "center", justifyContent: "center" },
  list: { gap: 2, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: white(0.15), paddingTop: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 46 },
  rowName: { flex: 1, fontFamily: fonts.capsBold, fontSize: 13, color: colors.cream },
  rowVolume: { width: 56, textAlign: "right", fontFamily: fonts.semibold, fontSize: 14, color: white(0.75), fontVariant: ["tabular-nums"] },
  headRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 4 },
  head: { fontFamily: fonts.capsSemibold, fontSize: 11, letterSpacing: 0.6, color: white(0.45), textAlign: "right" },
  rowPrice: { width: 48, textAlign: "right", fontFamily: fonts.bold, fontSize: 15, color: colors.cream, fontVariant: ["tabular-nums"] },
  sell: { width: 54, height: 34, borderRadius: 8, borderWidth: 1, borderColor: "rgba(255,154,154,0.45)", backgroundColor: "rgba(255,154,154,0.1)", alignItems: "center", justifyContent: "center" },
  sellOff: { opacity: 0.3 },
  sellText: { fontFamily: fonts.capsBold, fontSize: 12, color: "#ffd0d0" },
  buy: { width: 54, height: 34, borderRadius: 8, borderWidth: 1, borderColor: "rgba(127,211,154,0.5)", backgroundColor: "rgba(127,211,154,0.12)", alignItems: "center", justifyContent: "center" },
  buyText: { fontFamily: fonts.capsBold, fontSize: 13, color: "#bff0cd" },
});
