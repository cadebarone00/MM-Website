import React, { useEffect, useMemo, useState } from "react";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { Alert, Pressable, ScrollView as NativeScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { noKey, yesNoPool, type Pool } from "@/lib/platform/predictPools";
import { STAT_LABELS, type StatKey } from "@/lib/platform/predictStats";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { GlassTile, usePredictGlowColor } from "~/components/PredictGlow.tsx";
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { volumeBar } from "~/lib/predictGlow.ts";
import { EmptyMoneyBag } from "~/components/trips/EmptyMoneyBag.tsx";
import { apiRaw } from "~/lib/api.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

type Candle = { outcome: number; t: string; o: number; h: number; l: number; c: number; v: number };
type Bar = { t: number; o: number; h: number; l: number; c: number; v: number };

// Saved candles are 1 minute (owner 2026-12-04); 1H shows them as they are, the longer ranges merge them.
const UP = "#7fd39a", DOWN = "#ff9a9a", FLAT = "rgba(255,255,255,0.4)", TIE = "#8f98a8", BUCKET = 60_000;
// Ranges (owner 2026-12-04): 1H / 6H, Trip = since the first bet on this pool, All Time = every candle on file (odds
// moving with profile rounds before anyone bet, too). 0 = no fixed length.
// 60 candles on every range (owner 2026-12-04): 1H = 1 minute each, 6H = 6 minutes, Trip / All Time = an even share.
const CANDLES = 60;
const RANGES = [["1H", 60], ["6H", 60], ["Trip", 0], ["All Time", 0]] as const;
const SLOT_MS: Record<string, number> = { "1H": BUCKET, "6H": 6 * BUCKET };
const white = (a: number) => `rgba(255,255,255,${a})`;
/** Above the chart line (owner 2026-12-21). */
const IVORY = "#fbf8f1";
/** How strong the green is under the line and on down the sheet; the same value as hex for a plain background. */
const UNDER_ALPHA = 0.55, UNDER_HEX = "8c";
/** The one-line chart line: a deeper gold that reads on ivory and on green. */
const LINE_GOLD = "#a8843f";
/** Candles straddle ivory and green, so mid-strength colors; the price move sits on ivory, so deeper ones. */
const CANDLE_UP = "#3fa463", CANDLE_DOWN = "#e0524a", IVORY_UP = "#2f8a4c", IVORY_DOWN = "#c0392b";
const cents = (p: number) => `${Math.round(p * 100)}¢`;
/** What a winning contract pays per coin: 1 ÷ price (29¢ → 3.4×). */
const multiple = (p: number) => p <= 0 ? "—" : `${(1 / p).toFixed(1)}×`; // always one decimal (owner 2026-12-04)

/**
 * A price move in the unit on show (owner 2026-12-07): cents ("▲ 4¢") on %, or the multiplier's own change on ×
 * ("▼ 0.6×": a price going up makes the multiplier go down). `dir` follows the number shown: up = green, down = red.
 */
export function moveLabel(from: number, to: number, money: "price" | "multiple"): { text: string; dir: number } {
  if (money === "price") {
    // Whole cents, or one decimal under a cent ("▲ 0.4¢"), so small moves still read.
    const raw = (to - from) * 100, d = Math.abs(raw) >= 1 ? Math.round(raw) : Math.round(raw * 10) / 10;
    return { dir: Math.sign(d), text: d === 0 ? "—" : `${d > 0 ? "▲" : "▼"} ${Math.abs(d)}¢` };
  }
  if (from <= 0 || to <= 0) return { dir: 0, text: "—" };
  const raw = 1 / to - 1 / from, d = Math.abs(raw) >= 0.1 ? Math.round(raw * 10) / 10 : Math.round(raw * 100) / 100;
  return { dir: Math.sign(d), text: d === 0 ? "—" : `${d > 0 ? "▲" : "▼"} ${Math.abs(d) >= 0.1 ? Math.abs(d).toFixed(1) : Math.abs(d).toFixed(2)}×` };
}
const clock = (t: number) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
/** "Dec 8": the All Time chart's points (owner 2026-12-08: a date there, not a time). */
const dateOf = (t: number) => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/**
 * Prices this phone has seen in the current 10 minutes, per pool outcome (owner 2026-12-04: "the contract is worth more
 * but the candle didn't move"): the live candle opens at the first price seen this window, not at today's price, so a
 * bet or a score moves it even before the saved history catches up.
 */
// Every 10-minute window this phone has seen while the app is open (owner 2026-12-04: "the candle resets after a few
// minutes"), per pool outcome: past windows stay on the chart even when the saved history hasn't got them.
type Seen = { bucket: number; open: number; high: number; low: number; close: number };
const seen = new Map<string, Seen[]>();
export function notePrices(pools: Iterable<Pool>) {
  const bucket = Math.floor(Date.now() / BUCKET) * BUCKET;
  for (const pool of pools) pool.chances.forEach((price, outcome) => {
    const id = `${pool.key}#${outcome}`, list = seen.get(id) ?? [], last = list[list.length - 1];
    if (!last || last.bucket !== bucket) {
      list.push({ bucket, open: last?.close ?? price, high: Math.max(price, last?.close ?? price), low: Math.min(price, last?.close ?? price), close: price });
      if (list.length > 120) list.shift(); // the last 2 hours of 1-minute windows
      seen.set(id, list);
    } else { last.high = Math.max(last.high, price); last.low = Math.min(last.low, price); last.close = price; }
  });
}

/**
 * Predict → tap a card (owner 2026-12-04, project_specs.md "Predict: a Kalshi-style market"): the bet at the top with its
 * price, a candlestick chart (one candle per 10 minutes: open / high / low / close, green up, red down) with the coins
 * traded under it, then every outcome to buy. Prices are the house's (the model moved by everyone's bets).
 * `items`: the pools this card can chart (e.g. each line or player), picked from the drop-down on the title.
 */
export function PredictBetSheet({ tripId, title, items, sample, volume = {}, focus, money = "price", teamColors, modelOf, onBuy, onClose }: {
  tripId: string; title: string; items: { label: string; pool: Pool }[]; sample: boolean; volume?: Record<string, number[]>;
  /** Opened from a bet button on the card: start on that pool and outcome. */
  focus?: { key: string; outcome: number };
  /** ¢ or × — set by the switch on the Predict screen (owner 2026-12-04). */
  money?: "price" | "multiple";
  /** Each team's line color on a match's chart (left, right). */
  teamColors?: [string, string];
  /** The odds model's own chances for a pool (before betting moves them), shown next to the price (owner 2026-12-04). */
  modelOf?: (key: string) => number[] | undefined;
  onBuy: (pool: Pool, outcome: number) => void; onClose: () => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [item, setItem] = useState(() => Math.max(0, focus ? items.findIndex((it) => it.pool.key === focus.key) : 0));
  // Each option as a name (who) and / or a category (what): a stat line = player + stat; Most / Fewest; a ladder line.
  const partsOf = (it: { label: string; pool: Pool }): { who?: string; what?: string } => {
    const ou = it.pool.outcomes[0]?.match(/^(.*) over (.+)$/);
    if (ou) { const stat = it.pool.key.split(":").find((k) => k in STAT_LABELS) as StatKey | undefined; return { who: ou[1], what: stat ? STAT_LABELS[stat] : undefined }; }
    if (/:(most|least)$/.test(it.pool.key)) return { what: it.pool.key.endsWith(":most") ? "Most" : "Fewest" };
    if (/^(Under|Over) /.test(it.label)) return { what: it.label };
    return { who: it.label };
  };
  const allParts = items.map(partsOf), parts = allParts[Math.min(item, items.length - 1)] ?? {};
  const whos = [...new Set(allParts.flatMap((x) => x.who ? [x.who] : []))];
  const whats = [...new Set(allParts.filter((x) => !parts.who || x.who === parts.who).flatMap((x) => x.what ? [x.what] : []))];
  // Picking a name keeps the category when that name has it (and the other way round).
  const pickParts = (who?: string, what?: string) => {
    const exact = allParts.findIndex((x) => x.who === who && x.what === what);
    const near = exact >= 0 ? exact : allParts.findIndex((x) => (who === undefined || x.who === who));
    if (near >= 0) setItem(near);
  };
  const pool = items[Math.min(item, items.length - 1)]?.pool;
  const [outcome, setOutcome] = useState(() => focus && pool?.key === focus.key ? focus.outcome : topOutcome(pool));
  // Opened from Biggest Movers (a focus): the Trip view, so the move (up to a day back) is on the chart.
  const [range, setRange] = useState<(typeof RANGES)[number][0]>(focus ? "Trip" : "6H");
  const [candles, setCandles] = useState<Candle[]>([]);
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  // Bet log (owner 2026-12-17): the coins on this bet, bottom right of the chart; tap for who bet, how much, when, which side.
  const [log, setLog] = useState<{ name: string; key: string; outcome: number; coins: number; at: number }[] | null>(null);
  const logKeys = pool ? (pool.outcomes.length === 2 ? [pool.key] : [pool.key, ...pool.outcomes.map((_, i) => noKey(pool.key, i))]) : [];
  const totalCoins = logKeys.reduce((sum, key) => sum + (volume[key] ?? []).reduce((a, v) => a + v, 0), 0);
  const [logLoading, setLogLoading] = useState(false);
  const openLog = () => {
    setLog([]);
    if (sample) return;
    setLogLoading(true);
    // apiRaw, not apiGet (owner 2026-12-20: the volume list sat on Loading… forever): the route answers { entries } without
    // the { ok, data } wrapper apiGet expects, same as predict-candles above.
    void apiRaw<{ entries?: { name: string; key: string; outcome: number; coins: number; at: number }[]; error?: string }>(`/api/golf-trips/${tripId}/predict-log?${logKeys.map((k) => `key=${encodeURIComponent(k)}`).join("&")}`)
      .then(({ status, body }) => {
        setLogLoading(false);
        if (status === 200 && Array.isArray(body?.entries)) setLog(body.entries);
        else { setLog(null); Alert.alert("Couldn't load the bets", status === 0 ? "Check your connection." : body?.error || "Try again."); }
      });
  };
  const sideOf = (e: { key: string; outcome: number }) => {
    if (!pool) return "";
    if (e.key !== pool.key) { const i = pool.outcomes.findIndex((_, k) => noKey(pool.key, k) === e.key); return `${pool.outcomes[i] ?? ""} ${e.outcome === 0 ? "Yes" : "No"}`; }
    if (pool.outcomes.length === 2 && pool.outcomes[0] === "Yes") return pool.outcomes[e.outcome] ?? "";
    return pool.outcomes.length === 2 ? pool.outcomes[e.outcome] ?? "" : `${pool.outcomes[e.outcome] ?? ""} Yes`;
  };
  const stamp = (at: number) => new Date(at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const [menu, setMenu] = useState<"item" | "what" | "outcome" | null>(null);

  // This pool's history, refreshed every minute while open.
  useEffect(() => {
    if (!pool || sample) { setCandles([]); return; }
    let live = true;
    // apiRaw, not apiGet (owner 2026-12-07: charts never showed saved history): the route answers { candles } without the
    // { ok, data } wrapper apiGet expects, so apiGet threw the history away and charts drew only what this phone saw.
    const load = () => void apiRaw<{ candles?: Candle[] }>(`/api/golf-trips/${tripId}/predict-candles?key=${encodeURIComponent(pool.key)}`)
      .then(({ status, body }) => { if (live && status === 200) setCandles(Array.isArray(body?.candles) ? body.candles : []); });
    load();
    const timer = setInterval(load, 60_000);
    return () => { live = false; clearInterval(timer); };
  }, [tripId, pool?.key, sample]);
  const firstKey = useState(() => pool?.key)[0];
  // A different line / player picked: start on its favourite (the opening pool keeps the outcome it was opened on).
  useEffect(() => { if (pool?.key !== firstKey) { setOutcome(topOutcome(pool)); setPicked(null); } }, [pool?.key]);

  // Two-sided bets always show their first side (Yes / Over).
  useEffect(() => { if ((pool?.outcomes.length ?? 0) === 2 && outcome !== 0) setOutcome(0); }, [pool?.key, outcome]);
  const now = pool?.chances[outcome] ?? 0;
  // One outcome's candles over the range, ending at its live price.
  const barsFor = (which: number, price: number) => {
    const own = candles.filter((c) => c.outcome === which).map((c) => ({ t: Date.parse(c.t), o: c.o, h: c.h, l: c.l, c: c.c, v: c.v }));
    const now = price;
    // The live price joins the current candle (or opens one), so the chart always ends at today's price.
    const bucket = Math.floor(Date.now() / BUCKET) * BUCKET;
    // Windows this phone saw that the saved history doesn't have (or has without the moves) fill in.
    const local = pool ? seen.get(`${pool.key}#${which}`) ?? [] : [];
    for (const w of local) {
      if (w.bucket === bucket) continue;
      const saved = own.find((b) => b.t === w.bucket);
      if (saved) { saved.h = Math.max(saved.h, w.high); saved.l = Math.min(saved.l, w.low); }
      else own.push({ t: w.bucket, o: w.open, h: w.high, l: w.low, c: w.close, v: 0 });
    }
    own.sort((a, b) => a.t - b.t);
    const last = own[own.length - 1];
    const mineNow = local[local.length - 1], here = mineNow && mineNow.bucket === bucket ? mineNow : undefined;
    if (last && last.t === bucket) Object.assign(last, { h: Math.max(last.h, now, here?.high ?? 0), l: Math.min(last.l, now, here?.low ?? 1), c: now });
    else {
      const open = here?.open ?? last?.c ?? now;
      own.push({ t: bucket, o: open, h: Math.max(now, open, here?.high ?? 0), l: Math.min(now, open, here?.low ?? 1), c: now, v: 0 });
    }
    // Fill the whole chart with 60 candles (owner 2026-12-04): 1H = 1 minute each, 6H = 6 minutes, Trip (since the first
    // bet) and All Time = an even share (whole minutes) — with a flat grey candle wherever nothing moved.
    const count = RANGES.find(([r]) => r === range)![1];
    const firstBet = own.find((b) => b.v > 0)?.t;
    const fixed = SLOT_MS[range];
    const end = fixed ? Math.floor(Date.now() / fixed) * fixed + fixed : bucket + BUCKET;
    const from = fixed ? end - count * fixed : (range === "Trip" ? firstBet : undefined) ?? own[0]?.t ?? bucket;
    const span = end - from;
    const slots = CANDLES;
    const size = fixed ?? Math.max(BUCKET, Math.ceil(span / slots / BUCKET) * BUCKET);
    const start = end - size * slots;
    const out: Bar[] = [];
    let prev = own.filter((b) => b.t < start).pop()?.c ?? own.find((b) => b.t >= start)?.o ?? now;
    for (let i = 0; i < slots; i++) {
      const t0 = start + i * size, part = own.filter((b) => b.t >= t0 && b.t < t0 + size);
      if (!part.length) { out.push({ t: t0, o: prev, h: prev, l: prev, c: prev, v: 0 }); continue; }
      // Each candle starts where the last one ended (owner 2026-12-07: a round's jump between two quiet minutes showed as two
      // flat candles at different heights, easy to miss): the move draws as a tall candle in the minute it landed.
      const bar = { t: t0, o: prev, c: part[part.length - 1].c, h: Math.max(...part.map((b) => b.h)), l: Math.min(...part.map((b) => b.l)), v: part.reduce((a, b) => a + b.v, 0) };
      bar.h = Math.max(bar.h, prev); bar.l = Math.min(bar.l, prev);
      out.push(bar);
      prev = bar.c;
    }
    return out;
  };
  const bars = useMemo(() => barsFor(outcome, now), [candles, outcome, now, range]);
  // A yes / no bet (two outcomes, owner 2026-12-04): a line chart, Yes (the first outcome) green and No red.
  const binary = (pool?.outcomes.length ?? 0) === 2;
  // Two small toggles (owner 2026-12-04): Candles / Line (a yes / no bet opens as lines: Yes green, No red; others as
  // candles; a line on a bet with several options follows the picked option) and ¢ / × (price, or what a winning
  // contract multiplies your coins by: 1 ÷ price).
  const [style, setStyle] = useState<"candles" | "line" | null>(null);
  // Match bets (owner 2026-12-20): lines only, no candles. The winner charts three at once: each team's win and the tie.
  const isMatch = !!pool?.key.startsWith("todayMatches");
  const matchWin = isMatch && pool?.outcomes.length === 3;
  const lineMode = isMatch || (style ?? (binary ? "line" : "candles")) === "line";
  const fmt = (p: number) => money === "price" ? cents(p) : multiple(p);
  const when = (t: number) => range === "All Time" ? dateOf(t) : clock(t);
  // A two-sided bet charts its Yes / Over price only (owner 2026-12-07), green when up over the range, red when down.
  const lines = useMemo(() => !lineMode || !pool ? null : matchWin ? pool.chances.map((price, i) => barsFor(i, price)) : [bars], [lineMode, matchWin, pool, bars]);
  // One line = gold (owner 2026-12-21, green glow); a match keeps its team colors.
  const lineColors = matchWin ? [teamColors?.[0] ?? UP, TIE, teamColors?.[1] ?? DOWN] : [LINE_GOLD];
  const glowColor = usePredictGlowColor();
  // The dark green (maroon on Maroon Masters): text on the ivory, and the base under the chart line.
  const mod = colors !== defaultColors, ink = colors.maroon900;
  const insets = useSafeAreaInsets();

  if (!pool) return null;
  const first = bars[0]?.o ?? now, move = moveLabel(first, now, money);
  const spanOf = lines ? lines.flat().map((b) => b.c) : bars.flatMap((b) => [b.l, b.h]);
  const lo = Math.max(0, Math.min(...spanOf) - 0.02), hi = Math.min(1, Math.max(...spanOf) + 0.02);
  const span = Math.max(0.04, hi - lo), topV = Math.max(1, ...bars.map((b) => b.v));
  // Smaller candles (owner 2026-12-04): a shorter chart, and room for at least 30 candles across.
  const H = 130, VOL = 30, count = lines ? Math.max(...lines.map((l) => l.length)) : bars.length;
  const slot = width && count ? width / count : 0; // the candles fill the chart's width
  const body = Math.max(1, slot - 1); // candles touch, no gaps between them (owner 2026-12-04)
  const y = (p: number) => (1 - (p - lo) / span) * H;
  const CHART_H = H + VOL + 6;
  // Where ivory turns to green: the line (the top line on a match), or the candles' closing prices.
  const edge = Array.from({ length: count }, (_, i) => lines ? Math.min(...lines.map((l) => (l[i] ? y(l[i].c) : H))) : bars[i] ? y(bars[i].c) : H);
  if (!edge.length) edge.push(H);
  const edgePts = edge.map((py, i) => [i * slot + slot / 2, py] as const);
  const tip = picked !== null ? bars[picked] : null;
  const lineTip = lines && picked !== null ? { t: lines[0][picked]?.t ?? 0, prices: lines.map((l) => l[picked]?.c), v: lines.reduce((a, l) => a + (l[picked]?.v ?? 0), 0) } : null;

  return (
    // A pull-down sheet (owner 2026-12-04: "easier to slide down to get out of"): drag the grab bar, the title, or the
    // page when it's scrolled to the top; a tap on the dimmed background closes it too.
    // Ivory from the top of the sheet down to the chart line, the green (maroon) glow under it all the way down; dark text
    // on the ivory; the top light gold + green, or maroon + cream on Maroon Masters (owner 2026-12-21, reference image).
    <SlideUp surface={IVORY} light lightColors={mod ? [colors.maroon900, colors.cream] : ["#c9a86e", glowColor]} onClose={onClose}>
      <SafeAreaView style={styles.page} edges={[]}>
        <View style={styles.top}>
          <Text style={[styles.title, { color: ink }]} numberOfLines={1}>{title}</Text>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          {/* The bet at the top: the outcome, its price and the move over the range. */}
          {/* Picking (owner 2026-12-07: "a player row + side switch", not two drop-downs): the lines / players as a row of
              names, then the options (Over | Under, Yes | No, or the players of a pick-one bet) as an underlined switch.
              One tap on either changes the chart. */}
          <View style={{ gap: 6 }}>
            {/* Names (players, teams, matches) in a drop-down with a small red arrow; categories (Over / Under, Most / Fewest,
                Greens / Fairways / Putts…) as a row, the chosen one white (owner 2026-12-08). */}
            {whos.length > 1 && <Dropdown label={parts.who ?? ""} options={whos} chosen={Math.max(0, whos.indexOf(parts.who ?? ""))} open={menu === "item"}
              onToggle={() => setMenu(menu === "item" ? null : "item")} onPick={(i) => { pickParts(whos[i], parts.what); setMenu(null); }} />}
            {whats.length > 1 && (whats.length <= 5
              ? <CategoryRow options={whats} chosen={Math.max(0, whats.indexOf(parts.what ?? ""))} onPick={(i) => { pickParts(parts.who, whats[i]); setMenu(null); }} label="Option" />
              : <Dropdown label={parts.what ?? ""} options={whats} chosen={Math.max(0, whats.indexOf(parts.what ?? ""))} open={menu === "what"}
                onToggle={() => setMenu(menu === "what" ? null : "what")} onPick={(i) => { pickParts(parts.who, whats[i]); setMenu(null); }} />)}
            {/* A two-sided bet has no switch (owner 2026-12-07): just its line ("O/U 72.5") and the Yes / Over price. */}
            {matchWin ? null : binary ? <Text style={styles.outcome} numberOfLines={1}>{sidesLabel(pool)}</Text>
              : <Dropdown label={pool.outcomes[outcome] ?? ""} options={pool.outcomes} chosen={outcome} open={menu === "outcome"}
                onToggle={() => setMenu(menu === "outcome" ? null : "outcome")} onPick={(i) => { setOutcome(i); setPicked(null); setMenu(null); }} />}
            {matchWin ? <View style={styles.matchLegend}>
              {pool.outcomes.map((name, i) => <View key={i} style={[styles.matchSide, i === 1 && styles.matchTie]}>
                <Text style={[styles.matchName, { color: lineColors[i] }, i === 1 && { textAlign: "center" }, i === 2 && { textAlign: "right" }]} numberOfLines={1}>{i === 1 ? "Tie" : name}</Text>
                <Text style={[styles.matchPrice, i === 1 && { textAlign: "center" }, i === 2 && { textAlign: "right" }]}>{fmt(lineTip?.prices[i] ?? pool.chances[i])}</Text>
              </View>)}
            </View> : <View style={styles.priceRow}>
              <Text style={styles.price}>{fmt(now)}</Text>
              <Text style={[styles.change, { color: move.dir > 0 ? IVORY_UP : move.dir < 0 ? IVORY_DOWN : `${ink}8c` }]}>{move.text}</Text>
              {/* The model's own odds aren't shown (owner 2026-12-08): only the price. */}
              {/* Chart toggle level with the big price (owner 2026-12-04). */}
              {!isMatch && <View style={{ marginLeft: "auto", alignSelf: "center" }}>
                <Toggle options={[<CandleIcon key="c" />, <LineIcon key="l" />]} names={["Candles", "Line"]} value={lineMode ? 1 : 0} onChange={(i) => { setStyle(i ? "line" : "candles"); setPicked(null); }} label="Chart" />
              </View>}
            </View>}
            <Text style={styles.tip}>{lines
              ? lineTip ? `${when(lineTip.t)}   ${matchWin ? "" : `${lineTip.prices.map((p) => (p !== undefined ? fmt(p) : "—")).join("  ")}   `}${Math.round(lineTip.v)} coins` : " "
              : tip ? `${when(tip.t)}   O ${fmt(tip.o)}  H ${fmt(tip.h)}  L ${fmt(tip.l)}  C ${fmt(tip.c)}   ${Math.round(tip.v)} coins` : " "}</Text>
          </View>

          {/* Candlestick chart + volume bars. */}
          <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: CHART_H, marginHorizontal: -gutter }} accessibilityLabel={matchWin ? `Price chart. ${pool.outcomes.map((name, i) => `${i === 1 ? "Tie" : name} ${fmt(pool.chances[i])}`).join(", ")}` : `Price chart, now ${fmt(now)}`}>
            {width > 0 && <>
              {/* Owner 2026-12-21: ivory above the line, the green (maroon on Maroon Masters) glow below it, and that green runs
                  on down the whole sheet behind everything under the chart. Candles split on their closing prices. */}
              <Svg pointerEvents="none" width={width} height={CHART_H} style={StyleSheet.absoluteFill}>
                <Defs>
                  <SvgGradient id="predictUnder" gradientUnits="userSpaceOnUse" x1="0" y1={Math.min(...edge)} x2="0" y2={CHART_H}>
                    <Stop offset="0" stopColor={glowColor} stopOpacity={0.95} />
                    <Stop offset="1" stopColor={glowColor} stopOpacity={UNDER_ALPHA} />
                  </SvgGradient>
                </Defs>
                {[ink, "url(#predictUnder)"].map((fill) => <Path key={fill} fill={fill} d={`M0 ${edge[0]} ${edgePts.map(([px, py]) => `L${px} ${py}`).join(" ")} L${width} ${edge[edge.length - 1]} L${width} ${CHART_H} L0 ${CHART_H} Z`} />)}
              </Svg>
              {/* No y-axis (owner 2026-12-08): no price labels or grid lines; the price now is shown above the chart. */}
              {lines ? <>
                {/* The line (gold, or each team's color on a match), a dot on today's price; tap a column for its numbers; coins as bars. */}
                {/* The line runs edge to edge (owner 2026-12-21). */}
                {lines.map((series, which) => series.length > 0 && <React.Fragment key={`ends-${which}`}>
                  <Segment x1={0} y1={y(series[0].c)} x2={slot / 2} y2={y(series[0].c)} color={lineColors[which]} />
                  <Segment x1={(series.length - 1) * slot + slot / 2} y1={y(series[series.length - 1].c)} x2={width} y2={y(series[series.length - 1].c)} color={lineColors[which]} />
                </React.Fragment>)}
                {lines.map((series, which) => series.slice(1).map((b, i) => (
                  <Segment key={`${which}-${b.t}`} x1={i * slot + slot / 2} y1={y(series[i].c)} x2={(i + 1) * slot + slot / 2} y2={y(b.c)} color={lineColors[which]} />
                )))}
                {!matchWin && lines.map((series, which) => { const last = series[series.length - 1]; return last ? <View key={which} style={[styles.dot, { left: (series.length - 1) * slot + slot / 2 - 4, top: y(last.c) - 4, backgroundColor: lineColors[which] }]} /> : null; })}
                {Array.from({ length: count }, (_, i) => {
                  const v = lines.reduce((a, l) => a + (l[i]?.v ?? 0), 0);
                  const topVol = Math.max(1, ...Array.from({ length: count }, (_, j) => lines.reduce((a, l) => a + (l[j]?.v ?? 0), 0)));
                  return <Pressable key={i} accessibilityRole="button" accessibilityLabel={`Point ${i + 1}`} onPress={() => setPicked(picked === i ? null : i)}
                    style={[styles.column, { left: i * slot, width: slot, height: H + VOL }, picked === i && styles.columnOn]}>
                    {(() => { const vb = volumeBar({ o: lines[0][i]?.o ?? 0, c: lines[0][i]?.c ?? 0, v }, topVol);
                      return vb && <View style={{ position: "absolute", left: (slot - body) / 2, width: body, bottom: 0, height: vb.share * (VOL - 4), backgroundColor: vb.color }} />; })()}
                  </Pressable>;
                })}
              </> : <>
              {bars.map((b, i) => {
                // No movement (open = close): a flat grey line (owner 2026-12-04).
                const x = i * slot, flat = Math.abs(b.c - b.o) < 0.0005, color = flat ? FLAT : b.c > b.o ? CANDLE_UP : CANDLE_DOWN;
                const bodyTop = y(Math.max(b.o, b.c)), bodyH = Math.max(2, Math.abs(y(b.o) - y(b.c)));
                return (
                  <Pressable key={b.t} accessibilityRole="button" accessibilityLabel={`${when(b.t)}: closed ${fmt(b.c)}`} onPress={() => setPicked(picked === i ? null : i)}
                    style={[styles.column, { left: x, width: slot, height: H + VOL }, picked === i && styles.columnOn]}>
                    <View style={{ position: "absolute", left: slot / 2 - 0.5, top: y(b.h), width: 1, height: Math.max(1, y(b.l) - y(b.h)), backgroundColor: color }} />
                    <View style={{ position: "absolute", left: (slot - body) / 2, width: body, top: bodyTop, height: bodyH, backgroundColor: color, borderRadius: 1 }} />
                    {/* Volume (owner 2026-12-21): coins bet in this candle, green up / red down. */}
                    {(() => { const vb = volumeBar(b, topV);
                      return vb && <View style={{ position: "absolute", left: (slot - body) / 2, width: body, bottom: 0, height: vb.share * (VOL - 4), backgroundColor: vb.color }} />; })()}
                  </Pressable>
                );
              })}</>}
            </>}
          </View>
          {/* Everything under the chart sits on the green that flows down from under the line (owner 2026-12-21). */}
          <View style={[styles.under, { backgroundColor: ink, paddingBottom: 40 + insets.bottom }]}>
          <LinearGradient pointerEvents="none" colors={[`${glowColor}${UNDER_HEX}`, `${glowColor}00`]} style={styles.underGlow} />
          <View style={styles.ranges}>
            <Pressable accessibilityRole="button" accessibilityLabel={`${Math.round(totalCoins)} coins bet. Open the bet log`} hitSlop={10} onPress={openLog} style={styles.coinTotal}>
              <Text style={styles.coinTotalText}><Text style={styles.coinTotalLabel}>Vol </Text>{Math.round(totalCoins).toLocaleString()}</Text>
            </Pressable>
            <View style={{ flex: 1 }} />
            {RANGES.map(([r]) => (
              <Pressable key={r} accessibilityRole="tab" accessibilityState={{ selected: r === range }} onPress={() => { setRange(r); setPicked(null); }} style={[styles.range, r === range && styles.chipOn]}>
                <Text style={[styles.rangeText, r === range && styles.chipTextOn]}>{r}</Text>
              </Pressable>
            ))}
          </View>

          {/* Kalshi wording (owner 2026-12-04): every bet is a buy — Yes or No, No = 100¢ − Yes. A two-sided bet is one row;
              a bet with several options gets a row per option. Volume = coins bet on that row (Yes and No). Sell is on Slips. */}
          <GlassTile style={styles.list}>
            <View style={styles.headRow}>
              <Text style={[styles.head, { flex: 1, textAlign: "left" }]}>Option</Text>
              <Text style={[styles.head, { width: 56 }]}>Volume</Text>
              <View style={{ width: 2 * 74 + 10 }} />
            </View>
            {(pool.outcomes.length === 2
              ? [{ name: pool.outcomes[0] === "Yes" ? items[Math.min(item, items.length - 1)].label : pool.outcomes[0], yes: () => onBuy(pool, 0), no: () => onBuy(pool, 1), price: pool.chances[0],
                coins: (volume[pool.key]?.[0] ?? 0) + (volume[pool.key]?.[1] ?? 0) }]
              : pool.outcomes.map((name, i) => ({ name, yes: () => onBuy(pool, i), no: () => onBuy(yesNoPool(pool, i), 1), price: pool.chances[i],
                coins: (volume[pool.key]?.[i] ?? 0) + (volume[noKey(pool.key, i)]?.[0] ?? 0) + (volume[noKey(pool.key, i)]?.[1] ?? 0) }))
            ).map((row, i) => (
              <View key={i} style={styles.row}>
                <Text style={styles.rowName} numberOfLines={1}>{row.name}</Text>
                <Text style={styles.rowVolume}>{Math.round(row.coins).toLocaleString()}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={`Buy Yes on ${row.name} at ${fmt(row.price)}`} onPress={row.yes} style={styles.yesButton}>
                  <Text style={styles.yesText}>{fmt(row.price)}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Buy No on ${row.name} at ${fmt(1 - row.price)}`} onPress={row.no} style={styles.noButton}>
                  <Text style={styles.noText}>{fmt(1 - row.price)}</Text>
                </Pressable>
              </View>
            ))}
          </GlassTile>
          </View>
        </ScrollView>
      </SafeAreaView>
      <Modal visible={log !== null} transparent animationType="fade" onRequestClose={() => setLog(null)}>
        <Pressable style={styles.logOverlay} onPress={() => setLog(null)}>
          <View style={styles.logBox}>
            <Text style={styles.title} numberOfLines={1}>{title}</Text>
            {Math.round(totalCoins) === 0 ? <EmptyMoneyBag /> : <NativeScrollView style={{ flex: 1 }}>
              {logLoading && <Text style={styles.logTip}>Loading…</Text>}
              {(log ?? []).map((e, i) => <View key={i} style={[styles.logRow, i > 0 && styles.logRule]}>
                <View style={{ flex: 1, minWidth: 0 }}><Text style={styles.logName} numberOfLines={1}>{e.name}</Text><Text style={styles.logTip}>{stamp(e.at)}</Text></View>
                <Text style={styles.logSide} numberOfLines={1}>{sideOf(e)}</Text>
                <Text style={styles.logCoins}>{e.coins.toLocaleString()}</Text>
              </View>)}
            </NativeScrollView>}
          </View>
        </Pressable>
      </Modal>
    </SlideUp>
  );
}

/** A title that opens a list under it: the chosen name with ▾; tap a row to pick it (the pick is ticked). */
/** A two-sided bet's line in a few words: "O/U 72.5", "O/U 9.5 GIR", a spread ("Maroon -1.5"), or "Yes". */
function sidesLabel(pool: Pool): string {
  const first = pool.outcomes[0] ?? "";
  const ou = first.match(/ over (.+)$/i);
  if (ou) return `O/U ${ou[1].replace(/\b(gir|fairways|putts|3-putts)\b/gi, (w) => w.toUpperCase())}`;
  if (/(^|\s)Yes$/.test(first)) return "Yes";
  return first;
}

/** A row of categories (Over / Under, Greens / Fairways / Putts…): the chosen one white, the rest grey (owner 2026-12-08). */
function CategoryRow({ options, chosen, onPick, label }: { options: string[]; chosen: number; onPick: (i: number) => void; label: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <NativeScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pickRow} accessibilityRole="tablist" accessibilityLabel={label}>
    {options.map((name, i) => <Pressable key={i} accessibilityRole="tab" accessibilityState={{ selected: i === chosen }} onPress={() => onPick(i)} style={styles.pickItem} hitSlop={6}>
      <Text style={[styles.pickText, i === chosen && styles.pickTextOn]} numberOfLines={1}>{name}</Text>
    </Pressable>)}
  </NativeScrollView>;
}

function Dropdown({ label, options, chosen, open, onToggle, onPick, small = false }: { label: string; options: string[]; chosen: number; open: boolean; onToggle: () => void; onPick: (i: number) => void; small?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View>
    <Pressable accessibilityRole="combobox" accessibilityState={{ expanded: open }} accessibilityLabel={`${label}. Change`} onPress={onToggle} style={styles.dropTitle}>
      {/* The chosen name with a small arrow (owner 2026-12-08: "so you know there's a drop-down"), the same color as the
          name (owner 2026-12-21; was red). */}
      <Text style={[small ? styles.dropSmall : styles.outcome, { flexShrink: 1 }]} numberOfLines={1}>{label}</Text>
      <Text style={[styles.dropArrow, { color: StyleSheet.flatten(small ? styles.dropSmall : styles.outcome)?.color }]}>{open ? "▴" : "▾"}</Text>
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

/** A small two-way switch. */
function Toggle({ options, names, value, onChange, label }: { options: (string | React.ReactElement)[]; names?: string[]; value: number; onChange: (i: number) => void; label: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={styles.toggle} accessibilityRole="tablist" accessibilityLabel={label}>
    {options.map((o, i) => (
      <Pressable key={i} accessibilityRole="tab" accessibilityLabel={names?.[i] ?? (typeof o === "string" ? o : undefined)} accessibilityState={{ selected: i === value }} onPress={() => onChange(i)} style={[styles.toggleItem, i === value && styles.toggleOn]}>
        {typeof o === "string" ? <Text style={[styles.toggleText, i === value && styles.toggleTextOn]}>{o}</Text>
          : React.cloneElement(o as React.ReactElement<{ color?: string }>, { color: i === value ? colors.cream : `${colors.maroon900}8c` })}
      </Pressable>
    ))}
  </View>;
}

/** Tiny chart-style icons for the toggle (owner 2026-12-04): two candlesticks, and a rising trend line. */
const ICON = "#c9b48a";
function CandleIcon({ color = ICON }: { color?: string }) {
  return <View style={{ width: 14, height: 14 }}>
    {[{ x: 2, top: 1, body: [4, 9], wick: [1, 13] }, { x: 8, top: 0, body: [2, 7], wick: [0, 10] }].map((c, i) => (
      <View key={i}>
        <View style={{ position: "absolute", left: c.x + 1.5, top: c.wick[0], width: 1, height: c.wick[1] - c.wick[0], backgroundColor: color }} />
        <View style={{ position: "absolute", left: c.x, top: c.body[0], width: 4, height: c.body[1] - c.body[0], borderRadius: 0.5, backgroundColor: color }} />
      </View>
    ))}
  </View>;
}
function LineIcon({ color = ICON }: { color?: string }) {
  const pts = [[1, 11], [5, 7], [8, 9], [13, 3]];
  return <View style={{ width: 14, height: 14 }}>
    {pts.slice(1).map(([x2, y2], i) => <Segment key={i} x1={pts[i][0]} y1={pts[i][1]} x2={x2} y2={y2} color={color} />)}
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


const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  pickRow: { gap: 18, paddingRight: gutter },
  pickItem: { minHeight: 34, justifyContent: "center", paddingBottom: 4 },
  pickText: { fontFamily: fonts.bold, fontSize: 14, letterSpacing: 0.3, color: `${colors.maroon900}80` },
  pickTextOn: { color: colors.maroon900 },
  pickLine: { position: "absolute", left: 0, right: 0, bottom: 0, height: 2, backgroundColor: "transparent" },
  pickLineOn: { backgroundColor: colors.avatarGold },
  page: { flex: 1 }, // SlideUp draws the background (Liquid Glass on iOS 26)
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingHorizontal: gutter, paddingTop: 4, paddingBottom: 8 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  content: { flexGrow: 1, paddingHorizontal: gutter, gap: 14 },
  // Full width, right up to the sheet's bottom edge (the green under the line carries on down).
  underGlow: { position: "absolute", left: 0, right: 0, top: 0, height: 320 },
  under: { flexGrow: 1, marginHorizontal: -gutter, paddingHorizontal: gutter, marginTop: -14, paddingTop: 14, gap: 14 },
  chip: { minHeight: 34, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: white(0.2), alignItems: "center", justifyContent: "center", maxWidth: 220 },
  chipOn: { backgroundColor: colors.cream, borderColor: colors.cream },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  chipTextOn: { color: colors.maroon900 },
  outcome: { fontFamily: fonts.bold, fontSize: 16, letterSpacing: 0.6, color: colors.maroon900 },
  dropSmall: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.6, color: `${colors.maroon900}99` },
  dropArrow: { fontSize: 13 },
  dropTitle: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", maxWidth: "100%", paddingVertical: 4 },
  underlined: { textDecorationLine: "underline", textDecorationColor: colors.goldBright },
  menu: { marginTop: 4, borderRadius: 10, borderWidth: 1, borderColor: white(0.2), backgroundColor: colors.maroon900, overflow: "hidden" },
  option: { minHeight: 42, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12 },
  optionLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: white(0.15) },
  optionPressed: { backgroundColor: white(0.08) },
  optionText: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  optionOn: { fontFamily: fonts.bold, color: colors.goldBright },
  check: { fontFamily: fonts.bold, fontSize: 14, color: colors.goldBright },
  matchLegend: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
  matchSide: { flex: 1, minWidth: 0 },
  matchTie: { flex: 0, minWidth: 56 },
  matchName: { fontFamily: fonts.bold, fontSize: 14 },
  matchPrice: { fontFamily: fonts.bold, fontSize: 28, color: colors.maroon900, fontVariant: ["tabular-nums"] },
  priceRow: { flexDirection: "row", alignItems: "baseline", gap: 10 },
  price: { fontFamily: fonts.bold, fontSize: 40, color: colors.maroon900, fontVariant: ["tabular-nums"] },
  change: { fontFamily: fonts.bold, fontSize: 16, fontVariant: ["tabular-nums"] },
  model: { fontFamily: fonts.semibold, fontSize: 13, color: white(0.5), fontVariant: ["tabular-nums"] },
  logTip: { fontFamily: fonts.regular, fontSize: 12, color: white(0.55), fontVariant: ["tabular-nums"] },
  tip: { fontFamily: fonts.regular, fontSize: 12, color: `${colors.maroon900}8c`, fontVariant: ["tabular-nums"] },
  coinTotal: { paddingRight: 4 },
  coinTotalText: { fontFamily: fonts.semibold, fontSize: 15, color: white(0.85), fontVariant: ["tabular-nums"] },
  coinTotalLabel: { color: colors.white },
  logOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", alignItems: "center", padding: gutter },
  logBox: { width: "94%", height: "72%", gap: 12, padding: 20, borderRadius: 18, backgroundColor: colors.maroon900, borderWidth: 1, borderColor: white(0.12) },
  logRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  logRule: { borderTopWidth: 1, borderTopColor: white(0.08) },
  logName: { fontFamily: fonts.semibold, fontSize: 14, color: colors.white },
  logSide: { maxWidth: "40%", fontFamily: fonts.regular, fontSize: 13, color: colors.white },
  logCoins: { minWidth: 48, textAlign: "right", fontFamily: fonts.semibold, fontSize: 14, color: colors.white, fontVariant: ["tabular-nums"] },
  grid: { position: "absolute", left: 0, right: 0, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: white(0.12) },
  gridText: { position: "absolute", right: 0, top: -14, fontFamily: fonts.regular, fontSize: 10, color: white(0.4) },
  column: { position: "absolute", top: 0 },
  columnOn: { backgroundColor: white(0.06) },
  dot: { position: "absolute", width: 8, height: 8, borderRadius: 4 },
  axis: { position: "absolute", fontFamily: fonts.regular, fontSize: 11, color: white(0.45) },
  ranges: { flexDirection: "row", gap: 6, alignItems: "center" },
  rangeText: { fontFamily: fonts.semibold, fontSize: 11, color: white(0.7) },
  toggle: { flexDirection: "row", padding: 2, borderRadius: 999, borderWidth: 1, borderColor: `${colors.maroon900}33` },
  toggleItem: { minWidth: 34, height: 26, paddingHorizontal: 10, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  toggleOn: { backgroundColor: colors.maroon900 },
  toggleText: { fontFamily: fonts.semibold, fontSize: 12, color: `${colors.maroon900}b3` },
  toggleTextOn: { color: colors.cream },
  range: { minWidth: 40, paddingHorizontal: 8, height: 24, borderRadius: 999, borderWidth: 1, borderColor: white(0.18), alignItems: "center", justifyContent: "center" }, // small time pills (owner 2026-12-04)
  // A frosted tile in the green glow (owner 2026-12-21); the tile draws the edge.
  list: { gap: 2, paddingTop: 8, paddingBottom: 6, paddingHorizontal: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 46 },
  rowName: { flex: 1, fontFamily: fonts.bold, fontSize: 13, color: colors.cream },
  rowVolume: { width: 56, textAlign: "right", fontFamily: fonts.semibold, fontSize: 14, color: white(0.75), fontVariant: ["tabular-nums"] },
  headRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 4 },
  head: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.6, color: white(0.45), textAlign: "right" },
  // Solid boxes with just the price (owner 2026-12-04: no words): Yes green, No red.
  yesButton: { width: 74, height: 38, borderRadius: 9, backgroundColor: "#2f8f55", alignItems: "center", justifyContent: "center" },
  yesText: { fontFamily: fonts.bold, fontSize: 14, color: "#fff", fontVariant: ["tabular-nums"] },
  noButton: { width: 74, height: 38, borderRadius: 9, backgroundColor: "#b8463f", alignItems: "center", justifyContent: "center" },
  noText: { fontFamily: fonts.bold, fontSize: 14, color: "#fff", fontVariant: ["tabular-nums"] },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
