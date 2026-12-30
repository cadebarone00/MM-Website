import React, { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { Animated, PanResponder, Pressable, ScrollView as NativeScrollView, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import * as Haptics from "expo-haptics";
import { SheetDragContext } from "~/components/dragToClose.ts";
import { labelTops, lengthOf, pointAt, stepPath, stepPoints, type Pt } from "~/lib/predictChart.ts";
import { SafeAreaView } from "react-native-safe-area-context";
import { noKey, yesNoPool, type Pool } from "@/lib/platform/predictPools";
import { holeKeyParts } from "@/lib/platform/predictHoles";
import { STAT_LABELS, type StatKey } from "@/lib/platform/predictStats";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { GlassTile, usePredictGlowColor } from "~/components/PredictGlow.tsx";
import { LineWheel } from "~/components/trips/LineWheel.tsx";
import { halfText, pointsLine, projectedSpread, spreadText } from "~/lib/predictHeadToHead.ts";
import { bestFirst, periodIndex, periodKey, periodLabel, splitTag, type PeriodScope } from "~/lib/predictPeriods.ts";
import { SymbolView } from "expo-symbols";
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Line as SvgLine, Path, Stop } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { goldLine, volumeBar } from "~/lib/predictGlow.ts";
import { EmptyMoneyBag } from "~/components/trips/EmptyMoneyBag.tsx";
import { apiRaw } from "~/lib/api.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, withAlpha, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { showToast } from "~/components/Toast.tsx";

type Candle = { outcome: number; t: string; o: number; h: number; l: number; c: number; v: number };
type Bar = { t: number; o: number; h: number; l: number; c: number; v: number };

// Saved candles are 1 minute (owner 2026-12-04); 1H shows them as they are, the longer ranges merge them.
const UP = defaultColors.gainOnDark, DOWN = defaultColors.lossOnDark, FLAT = "rgba(255,255,255,0.4)", TIE = "#8f98a8", BUCKET = 60_000;
// Ranges (owner 2026-12-04): 1H / 6H, Trip = since the first bet on this pool, All Time = every candle on file (odds
// moving with profile rounds before anyone bet, too). 0 = no fixed length.
// 60 candles on every range (owner 2026-12-04): 1H = 1 minute each, 6H = 6 minutes, Trip / All Time = an even share.
const CANDLES = 60;
const RANGES = [["1H", 60], ["6H", 60], ["Trip", 0], ["All Time", 0]] as const;
const SLOT_MS: Record<string, number> = { "1H": BUCKET, "6H": 6 * BUCKET };
const white = (a: number) => `rgba(255,255,255,${a})`;
/** A one-line chart's line (owner 2026-12-22, Kalshi look on the dark sheet): bright green, bright maroon on Maroon Masters. */
const LINE_GREEN = "#4fd67a", LINE_MAROON = "#e05a6e";
/** Room on the right for each line's name + % (Kalshi look): the lines stop short of it. */
const LABEL_W = 132, LABEL_H = 44;
const CANDLE_UP = "#3fa463", CANDLE_DOWN = "#e0524a";
/** Every chart reads as % chance (owner 2026-12-22): cents and multipliers are on the bet buttons. */
const pct = (p: number) => `${Math.round(p * 100)}%`;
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
 * traded under it, then every outcome to buy. Prices are the odds model's (owner 2026-12-29: bets don't move them).
 * `items`: the pools this card can chart (e.g. each line or player), picked from the drop-down on the title.
 */
export function PredictBetSheet({ heading, options, tripId, title: titleProp, category: categoryProp, when: startsAtProp, h2h: h2hProp, poolOf, items: itemsProp, total: totalProp, after: afterProp, listTitle: listTitleProp, periods, startAt, startKey, openTotal, openRow, partsOnly = false, sample, volume = {}, focus, money = "price", teamColors, onBuy, onClose }: {
  /** A shared box (owner 2026-12-29: Birdies & Doubles, Stats): its name, and the switch between its bets at the very top. `pick` answers the page it moved to. */
  heading?: string; options?: { label: string; on: boolean; pick: () => SheetPeriod | null }[];
  tripId: string; title: string;
  /** The same bet for the Trip, each Day and each Round (owner 2026-12-24): word tabs under the chart, a row per day / round. */
  periods?: SheetPeriod[];
  /** Which period it opens on (its place in `periods`). Left out: the Trip, else the first. */
  startAt?: number;
  /** The pool it opens on when there's no `focus` (the one a card had picked: its Net or Lowest version). */
  startKey?: string;
  /** Opened from a player's total on the box: this line on the chart, and the Total row open on it. */
  openTotal?: string;
  /** Hole Bets (owner 2026-12-30): only the `after` rows under the chart (a row per hole), and the one that starts open ("more:2"). */
  partsOnly?: boolean; openRow?: string;
  /** The bet's group in gold above its name (owner 2026-12-22): "Day 2 Team", "Round 3 Individual", "Trip Props". */
  category?: string;
  /** When the bet starts, in grey under its name (owner 2026-12-22): "Mon, Dec 22, 8:00 AM", or just the date. */
  when?: string;
  /** Team Head to Head (owner 2026-12-22): the Kalshi-style table, then the Spread and Points boxes, instead of the list. */
  h2h?: HeadToHeadInfo; poolOf?: (key: string) => Pool | undefined;
  /** A most / fewest bet's other half (owner 2026-12-24): each player's own line ("Total Birdies"). */
  total?: TotalInfo;
  /** More parts under the list (Individual Finish: Winning Margin, Top 3 Finish), and the list's own gold title ("Winner and Last"). */
  after?: SheetExtra[]; listTitle?: string;
  items: { label: string; pool: Pool }[]; sample: boolean; volume?: Record<string, number[]>;
  /** Opened from a bet button on the card: start on that pool and outcome. */
  focus?: { key: string; outcome: number };
  /** ¢ or × — set by the switch on the Predict screen (owner 2026-12-04). */
  money?: "price" | "multiple";
  /** Each team's line color on a match's chart (left, right). */
  teamColors?: [string, string];
  onBuy: (pool: Pool, outcome: number) => void; onClose: () => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  // The period on show (owner 2026-12-24). One period (or none): the page is the bet it was opened with, no tabs.
  const many = (periods?.length ?? 0) > 1;
  // The open period is remembered by what it is ("round:2"), not its place: the list changes as bets arrive (a round's
  // matches are announced) and the open row must not switch under the finger.
  const [atKey, setAtKey] = useState(() => { const p = periods?.[startAt ?? -1] ?? periods?.find((x) => x.scope === "trip") ?? periods?.[0]; return p ? periodKey(p) : ""; });
  const at = periods ? periodIndex(periods, atKey) : 0;
  const current = many ? periods![at] : undefined;
  const title = current?.title ?? titleProp, category = current ? current.category : categoryProp, startsAt = current ? current.when : startsAtProp;
  const h2h = current ? current.h2h : h2hProp, items = current?.items ?? itemsProp, total = current ? current.total : totalProp;
  const after = (current ? current.after : afterProp) ?? [], listTitle = current ? current.listTitle : listTitleProp;
  const [item, setItem] = useState(() => Math.max(0, items.findIndex((it) => it.pool.key === (focus?.key ?? startKey))));
  // Each option as a name (who) and / or a category (what): a stat line = player + stat; Most / Fewest; a ladder line.
  // A bet's other versions (Net / Gross, Highest / Lowest) are on the same page (owner 2026-12-24): their labels end in
  // "(Net)" and the like, shown as one more category to pick.
  const partsOf = (it: { label: string; pool: Pool }): { who?: string; what?: string } => {
    const { label, tag } = splitTag(it.label);
    const what = (...words: (string | undefined)[]) => words.filter(Boolean).join(" ") || undefined;
    const ou = it.pool.outcomes[0]?.match(/^(.*) over (.+)$/);
    if (ou) { const stat = it.pool.key.split(":").find((k) => k in STAT_LABELS) as StatKey | undefined; return { who: ou[1], what: what(stat ? STAT_LABELS[stat] : undefined, tag) }; }
    if (/:(most|least)$/.test(it.pool.key)) return { what: what(it.pool.key.endsWith(":most") ? "Most" : "Fewest", tag) };
    if (/^(Under|Over) /.test(label)) return { what: what(label, tag) };
    return { who: label, what: tag };
  };
  const allParts = items.map(partsOf), parts = allParts[Math.min(item, items.length - 1)] ?? {};
  const whos = [...new Set(allParts.flatMap((x) => x.who ? [x.who] : []))];
  const whats = [...new Set(allParts.filter((x) => !parts.who || x.who === parts.who).flatMap((x) => x.what ? [x.what] : []))];
  // Picking a name keeps the category when that name has it (and the other way round).
  const pickParts = (who?: string, what?: string) => {
    const exact = allParts.findIndex((x) => x.who === who && x.what === what);
    const near = exact >= 0 ? exact : allParts.findIndex((x) => (who === undefined || x.who === who));
    if (near >= 0) { setItem(near); setChartPool(null); }
  };
  // The pool the list under the chart is for, and the pool on the chart. They differ only on a most / fewest page while a
  // player's Total line is being looked at (owner 2026-12-24: the chart follows what was last touched).
  const listPool = items[Math.min(item, items.length - 1)]?.pool;
  // Opened on a player's line that isn't one of the page's own (its slider was moved on the card): that line's chart.
  const [chartPool, setChartPool] = useState<Pool | null>(() => focus && !items.some((it) => it.pool.key === focus.key) ? poolOf?.(focus.key) ?? null : openTotal ? poolOf?.(openTotal) ?? null : null);
  // (Looked up again each time, so its price stays live.)
  const pool = (chartPool && poolOf ? poolOf(chartPool.key) ?? chartPool : chartPool) ?? listPool;
  // A most / fewest page: its Most | Fewest switch sits in its own part under the chart, not over it.
  const mostFewest = /:(most|least)$/.test(listPool?.key ?? "");
  // A lines-only page (3-Putts): just the Total part under the chart; its player drop-down is in that part, not over the chart.
  const totalOnly = !!total && !mostFewest;
  // The list under the chart has its own gold title, with its switch (Most | Fewest, Winner | Last) under that title.
  const sectionTitle = listTitle ?? (mostFewest ? "Most and Fewest" : undefined);
  const [outcome, setOutcome] = useState(() => focus && pool?.key === focus.key ? focus.outcome : topOutcome(pool));
  // Opened from Biggest Movers (a focus): the Trip view, so the move (up to a day back) is on the chart.
  // Always opens on All Time (owner 2026-12-22: "no matter what"), and goes back to it when another line / player is picked.
  const [range, setRange] = useState<(typeof RANGES)[number][0]>("All Time");
  const [candles, setCandles] = useState<Candle[]>([]);
  // The pool whose history has arrived. Until it has, the chart stays empty (owner 2026-12-24: no flat lines while it
  // loads); then the lines build in from left to right.
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  // A finger on the line chart (owner 2026-12-22, Apple Stocks feel): the page stops scrolling while it's down.
  const [scrubbing, setScrubbing] = useState(false);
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
        else { setLog(null); showToast(`Couldn't load the bets. ${status === 0 ? "Check your connection." : body?.error || "Try again."}`); }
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
  // Another tab or row: its bet from the top (first line, All Time), like opening it fresh.
  const scroller = useRef<React.ComponentRef<typeof NativeScrollView>>(null);
  const scrollY = useRef(0), openHeight = useRef(0);
  // The rows are a list of drop-downs (owner 2026-12-24): "Day 1", "Day 2"… all closed until one is tapped; tapping it
  // opens its picks, tapping it again closes it. A page opened on one pool (Biggest Movers, a notification) starts with
  // that pool's row open.
  const [rowOpen, setRowOpen] = useState(!!focus || !!openTotal);
  // The pick that's open inside the page (owner 2026-12-24: Winner, Winner Spread, Last Place, Top 3 as rows that open).
  // undefined = nothing tapped yet.
  const [openPart, setOpenPart] = useState<string | null | undefined>(openRow ?? (openTotal ? "total" : undefined));
  /** Just this choice on the chart (and back up to it, so the change is seen). */
  const showOnly = (which: number) => { setChartPool(null); setOutcome(which); setSolo(true); setPicked(null); setMenu(null); scroller.current?.scrollTo({ y: 0, animated: true }); };
  const goTo = (next: number, fromRow = false) => {
    if (!periods || !periods[next]) return;
    if (next === at) { if (fromRow) setRowOpen((on) => !on); return; }
    setRowOpen(fromRow);
    // Nothing jumps (owner rule: fixed layout): when the open row above the tapped one closes, the page scrolls up by
    // that row's height, so the tapped row stays under the finger.
    const from = periods[at], to = periods[next];
    if (rowOpen && fromRow && from && from.scope === to.scope && to.scope !== "trip" && at < next && openHeight.current > 0)
      scroller.current?.scrollTo({ y: Math.max(0, scrollY.current - openHeight.current), animated: false });
    // Its favourite from the start (the pool-change effect skips the first pool, so coming back to it needs this too).
    setAtKey(periodKey(to)); setItem(0); setChartPool(null); setOpenPart(null); setOutcome(topOutcome(to.items[0]?.pool)); setPicked(null); setRange("All Time"); setMenu(null); setSolo(false);
  };

  /** Another bet of a shared box: its page from the top, on the same day or round (the row stays open if it was). */
  const pickOption = (i: number) => {
    const o = options?.[i], to = o && !o.on ? o.pick() : null;
    if (!to) return;
    setAtKey(periodKey(to)); setItem(0); setChartPool(null); setOpenPart(null); setOutcome(topOutcome(to.items[0]?.pool)); setPicked(null); setRange("All Time"); setMenu(null); setSolo(false);
  };

  // This pool's history, refreshed every minute while open.
  useEffect(() => {
    if (!pool || sample) { setCandles([]); return; }
    let live = true;
    const key = pool.key;
    // apiRaw, not apiGet (owner 2026-12-07: charts never showed saved history): the route answers { candles } without the
    // { ok, data } wrapper apiGet expects, so apiGet threw the history away and charts drew only what this phone saw.
    const load = () => void apiRaw<{ candles?: Candle[] }>(`/api/golf-trips/${tripId}/predict-candles?key=${encodeURIComponent(pool.key)}`)
      .then(({ status, body }) => {
        if (!live) return;
        if (status === 200) setCandles(Array.isArray(body?.candles) ? body.candles : []);
        // Loaded (or it couldn't be: then what the phone has is shown rather than an empty chart forever).
        setLoadedKey(key);
      });
    load();
    const timer = setInterval(load, 60_000);
    return () => { live = false; clearInterval(timer); };
  }, [tripId, pool?.key, sample]);
  const firstKey = useState(() => pool?.key)[0];
  // A different line / player picked: start on its favourite (the opening pool keeps the outcome it was opened on).
  useEffect(() => { if (pool?.key !== firstKey) { setOutcome(topOutcome(pool)); setPicked(null); setRange("All Time"); setSolo(false); } }, [pool?.key]);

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
  // One choice on its own (owner 2026-12-24): a bet with several choices opens on its lines together (the top 3, or the
  // teams and Tie). Tap a choice's name under the chart ("Collin Ross") and the chart is just that choice, with the
  // Line / Candles switch; "Top 3" goes back. Opened on one pick (Biggest Movers, a notification): starts on that pick.
  const [solo, setSolo] = useState(!!focus);
  // Match bets (owner 2026-12-20): lines only, no candles. The winner charts three at once: each team's win and the tie.
  const isMatch = !!pool?.key.startsWith("todayMatches");
  const matchWin = isMatch && pool?.outcomes.length === 3;
  // Team Winner with a Tie option (owner 2026-12-22): every team's line plus a grey Tie line, like a match winner.
  // (Without a tie it's a plain two-team bet, `bothSides` below.)
  // A player Head To Head's winner (owner 2026-12-29) charts the same way: each player and the Tie.
  const duel = /^headToHead/.test(pool?.key ?? "");
  const teamWin = (duel || /^teamWinner/.test(pool?.key ?? "")) && (pool?.outcomes.length ?? 0) >= 3;
  // Any other pick-one bet with three or more choices (owner 2026-12-24: trip winner and the like): the same chart, with
  // its top 3 choices by price right now as the three lines. A choice that climbs into the top 3 takes the place of the
  // one that dropped out. Every choice is still listed under the chart to buy.
  const topThree = !matchWin && !teamWin && (pool?.outcomes.length ?? 0) >= 3;
  const multi = matchWin || teamWin || topThree;
  const allLines = multi && !solo;
  /** The choices drawn as lines (their places in the pool). */
  const drawn = !allLines || !pool ? [] : topThree ? bestFirst(pool.chances).slice(0, 3) : pool.outcomes.map((_, i) => i);
  const drawnKey = drawn.join(",");
  const tieAt = (matchWin || teamWin) && pool ? pool.outcomes.findIndex((o) => o === "Tie" || o === "Halved") : -1;
  // A two-sided bet charts its Yes / Over price only (owner 2026-12-07), green when up over the range, red when down.
  // Team vs team with no tie (Team Winner, spreads, match margins; owner 2026-12-22, Kalshi look): both teams' lines on
  // one chart. Yes / No and Over / Under bets keep one line. The second side is the first side's mirror (100% minus it).
  const bothSides = !allLines && binary && !!pool && !pool.key.startsWith("holeBets") && pool.outcomes[1] !== "No" && !/\b(over|under)\b/i.test(pool.outcomes.join(" "));
  // Team bets are always lines (owner 2026-12-22, Kalshi look): no Candles / Line switch on them.
  // One choice of a several-choice bet opens as a line, and can be switched to candles.
  const lineMode = allLines || bothSides || (isMatch && !(solo && multi)) || (style ?? (binary || multi ? "line" : "candles")) === "line";
  const fmt = (p: number) => money === "price" ? cents(p) : multiple(p);
  const when = (t: number) => range === "All Time" ? dateOf(t) : clock(t);
  const lines = useMemo(() => !lineMode || !pool ? null : allLines ? drawn.map((i) => barsFor(i, pool.chances[i]))
    : bothSides ? [bars, bars.map((b) => ({ ...b, o: 1 - b.o, c: 1 - b.c, h: 1 - b.l, l: 1 - b.h }))] : [bars], [lineMode, allLines, bothSides, pool, bars, drawnKey]);
  const glowColor = usePredictGlowColor();
  // The whole sheet is the dark green, dark maroon on Maroon Masters (owner 2026-12-22, Kalshi look).
  const mod = colors !== defaultColors, ink = colors.page;
  // One line = bright green, bright maroon on Maroon Masters; a match keeps its team colors.
  // Teams in order get Team A's then Team B's color; the Tie is grey.
  // Two players: brass and the trip's bright colour (they may be on the same team).
  const sideColors: [string, string] | undefined = duel ? [colors.goldBright, mod ? LINE_MAROON : LINE_GREEN] : teamColors;
  const teamColor = (k: number) => sideColors?.[k] ?? (k ? DOWN : UP);
  // The top 3's lines by rank: bright brass for the favourite, then the trip's bright colour, then ivory.
  const lineColors = topThree ? [colors.goldBright, mod ? LINE_MAROON : LINE_GREEN, colors.cream].slice(0, drawn.length)
    : allLines && pool ? pool.outcomes.map((_, i) => (i === tieAt ? TIE : teamColor(tieAt >= 0 && i > tieAt ? i - 1 : i)))
    : bothSides ? [teamColor(0), teamColor(1)] : [mod ? LINE_MAROON : LINE_GREEN];
  // Each line's name at its end (Kalshi look): the teams (and Tie) on a match, otherwise the option being charted.
  const lineNames = !pool ? [] : allLines ? drawn.map((i) => (i === tieAt ? "Tie" : pool.outcomes[i])) : bothSides ? pool.outcomes : [pool.outcomes[binary ? 0 : outcome] ?? ""];
  const insets = useSafeAreaInsets();
  // The line draws itself in from the left whenever the range, bet or option changes (owner 2026-12-22, Stocks feel).
  const draw = useRef(new Animated.Value(1)).current;
  const ready = sample || (!!pool && loadedKey === pool.key);
  useEffect(() => {
    if (!lineMode) return;
    draw.setValue(0);
    if (!ready) return;
    Animated.timing(draw, { toValue: 1, duration: 420, useNativeDriver: false }).start();
  }, [range, pool?.key, outcome, lineMode, draw, ready, solo]);

  if (!pool || !listPool) return null;
  const first = bars[0]?.o ?? now, move = moveLabel(first, now, money);
  const spanOf = lines ? lines.flat().map((b) => b.c) : bars.flatMap((b) => [b.l, b.h]);
  const lo = Math.max(0, Math.min(...spanOf) - 0.02), hi = Math.min(1, Math.max(...spanOf) + 0.02);
  const span = Math.max(0.04, hi - lo), topV = Math.max(1, ...bars.map((b) => b.v));
  // Smaller candles (owner 2026-12-04): a shorter chart, and room for at least 30 candles across. The line chart is
  // taller (owner 2026-12-22, Kalshi look).
  const H = lines ? 190 : 130, VOL = 30, count = lines ? Math.max(...lines.map((l) => l.length)) : bars.length;
  const slot = width && count ? width / count : 0; // the candles fill the chart's width
  // The line (Kalshi look, owner 2026-12-22): starts on the left edge (the start of the range) and stops short of the
  // right edge, where its name and % sit.
  const plotW = Math.max(0, width - LABEL_W);
  const step = lines && count > 1 ? plotW / (count - 1) : slot;
  const px = (i: number) => (lines ? i * step : i * slot + slot / 2);
  const colW = lines ? step : slot; // each tap column (and its volume bar)
  const body = Math.max(1, colW - 1); // candles touch, no gaps between them (owner 2026-12-04)
  const y = (p: number) => (1 - (p - lo) / span) * H;
  const CHART_H = H + VOL + 6;
  // Each line's end, and where its name + % label sits beside it (pushed apart so labels never overlap).
  const ends = lines ? lines.map((series) => (series.length ? y(series[series.length - 1].c) : H)) : [];
  const tops = labelTops(ends, LABEL_H, H + VOL);
  const tip = picked !== null ? bars[picked] : null;
  const lineTip = lines && picked !== null ? { t: lines[0][picked]?.t ?? 0, prices: lines.map((l) => l[picked]?.c), v: lines.reduce((a, l) => a + (l[picked]?.v ?? 0), 0) } : null;
  // While a finger is on the line, the big price and its move show that moment (Stocks feel).
  const shownPrice = !allLines && lineTip?.prices[0] !== undefined ? lineTip.prices[0] : now;
  const shownMove = shownPrice === now ? move : moveLabel(first, shownPrice, money);

  return (
    // A pull-down sheet (owner 2026-12-04: "easier to slide down to get out of"): drag the grab bar, the title, or the
    // page when it's scrolled to the top; a tap on the dimmed background closes it too.
    // Ivory from the top of the sheet down to the chart line, the green (maroon) glow under it all the way down; dark text
    // on the ivory; the top light gold + green, or maroon + cream on Maroon Masters (owner 2026-12-21, reference image).
    <SlideUp surface={ink} light lightColors={mod ? [colors.page, colors.cream] : [goldLine(false), glowColor]} onClose={onClose}>
      <SafeAreaView style={styles.page} edges={[]}>
        {/* Centered at the top (owner 2026-12-22): the bet's group in gold, then the bet in white. */}
        <View style={styles.headBox}>
          {!!category && <Text style={styles.headCategory} numberOfLines={1}>{category}</Text>}
          <Text style={styles.headTitle} numberOfLines={2}>{heading ?? title}</Text>
          {!!startsAt && <Text style={styles.headWhen} numberOfLines={1}>{startsAt}</Text>}
          {options && <View style={[styles.periodTabs, styles.headTabs]} accessibilityRole="tablist" accessibilityLabel={`${heading ?? title}: which bet`}>
            {options.map((o, i) => <Pressable key={o.label} accessibilityRole="tab" accessibilityState={{ selected: o.on }} hitSlop={8} onPress={() => pickOption(i)} style={styles.periodTab}>
              <Text style={[styles.periodTabText, o.on && styles.periodTabTextOn]}>{o.label}</Text>
              <View style={[styles.rangeLine, o.on && styles.rangeLineOn]} />
            </Pressable>)}
          </View>}
        </View>
        <ScrollView ref={scroller} contentContainerStyle={styles.content} scrollEnabled={!scrubbing} scrollEventThrottle={16} onScroll={(e) => { scrollY.current = e.nativeEvent.contentOffset.y; }}>
          {/* Up top, under the header (owner 2026-12-22): the coins bet (tap for the bet log), then the time ranges as plain
              words, the chosen one with a gold line under it (no pills). */}
          <View style={styles.ranges}>
            <Pressable accessibilityRole="button" accessibilityLabel={`${Math.round(totalCoins)} coins bet. Open the bet log`} hitSlop={10} onPress={openLog} style={styles.coinTotal}>
              <Text style={styles.coinTotalText}><Text style={styles.coinTotalLabel}>Vol </Text>{Math.round(totalCoins).toLocaleString()}</Text>
            </Pressable>
            <View style={{ flex: 1 }} />
            <View style={styles.rangeTabs} accessibilityRole="tablist" accessibilityLabel="Chart time range">
              {RANGES.map(([r]) => (
                <Pressable key={r} accessibilityRole="tab" accessibilityState={{ selected: r === range }} hitSlop={6} onPress={() => { setRange(r); setPicked(null); }} style={styles.rangeTab}>
                  <Text style={[styles.rangeText, r === range && styles.rangeTextOn]}>{r}</Text>
                  <View style={[styles.rangeLine, r === range && styles.rangeLineOn]} />
                </Pressable>
              ))}
            </View>
          </View>
          {/* The bet at the top: the outcome, its price and the move over the range. */}
          {/* Picking (owner 2026-12-07: "a player row + side switch", not two drop-downs): the lines / players as a row of
              names, then the options (Over | Under, Yes | No, or the players of a pick-one bet) as an underlined switch.
              One tap on either changes the chart. */}
          <View style={{ gap: 6 }}>
            {/* Names (players, teams, matches) in a drop-down with a small red arrow; categories (Over / Under, Most / Fewest,
                Greens / Fairways / Putts…) as a row, the chosen one white (owner 2026-12-08). */}
            {!totalOnly && whos.length > 1 && <Dropdown label={parts.who ?? ""} options={whos} chosen={Math.max(0, whos.indexOf(parts.who ?? ""))} open={menu === "item"}
              onToggle={() => setMenu(menu === "item" ? null : "item")} onPick={(i) => { pickParts(whos[i], parts.what); setMenu(null); }} />}
            {!sectionTitle && whats.length > 1 && (whats.length <= 5
              ? <CategoryRow options={whats} chosen={Math.max(0, whats.indexOf(parts.what ?? ""))} onPick={(i) => { pickParts(parts.who, whats[i]); setMenu(null); }} label="Option" />
              : <Dropdown label={parts.what ?? ""} options={whats} chosen={Math.max(0, whats.indexOf(parts.what ?? ""))} open={menu === "what"}
                onToggle={() => setMenu(menu === "what" ? null : "what")} onPick={(i) => { pickParts(parts.who, whats[i]); setMenu(null); }} />)}
            {/* A two-sided bet has no switch (owner 2026-12-07): just its line ("O/U 72.5") and the Yes / Over price. */}
            {solo && multi && <Pressable accessibilityRole="button" accessibilityLabel={topThree ? "Back to the top 3 lines" : "Back to all the lines"} hitSlop={10} onPress={() => { setSolo(false); setPicked(null); setMenu(null); }} style={styles.backLines}>
              <Text style={styles.backLinesText}>‹ {topThree ? "Top 3" : "All lines"}</Text>
            </Pressable>}
            {allLines ? null : binary ? <Text style={styles.outcome} numberOfLines={1}>{sidesLabel(pool)}</Text>
              : <Dropdown label={pool.outcomes[outcome] ?? ""} options={pool.outcomes} chosen={outcome} open={menu === "outcome"}
                onToggle={() => setMenu(menu === "outcome" ? null : "outcome")} onPick={(i) => { setOutcome(i); setPicked(null); setMenu(null); }} />}
            {/* Team vs team (owner 2026-12-22, Kalshi look): no legend up here, each team's name and % sit at its line's end. */}
            {allLines ? null : <View style={styles.priceRow}>
              <Text style={styles.price}>{fmt(shownPrice)}</Text>
              <Text style={[styles.change, { color: shownMove.dir > 0 ? UP : shownMove.dir < 0 ? DOWN : white(0.55) }]}>{shownMove.text}</Text>
              {/* The model's own odds aren't shown (owner 2026-12-08): only the price. */}
              {/* Chart toggle level with the big price (owner 2026-12-04). */}
              {(!isMatch || (solo && multi)) && !bothSides && <View style={{ marginLeft: "auto", alignSelf: "center" }}>
                <Toggle options={[<CandleIcon key="c" />, <LineIcon key="l" />]} names={["Candles", "Line"]} value={lineMode ? 1 : 0} onChange={(i) => { setStyle(i ? "line" : "candles"); setPicked(null); }} label="Chart" />
              </View>}
            </View>}
            <Text style={styles.tip}>{lines
              ? lineTip ? `${when(lineTip.t)}   ${Math.round(lineTip.v)} coins` : " "
              : tip ? `${when(tip.t)}   O ${fmt(tip.o)}  H ${fmt(tip.h)}  L ${fmt(tip.l)}  C ${fmt(tip.c)}   ${Math.round(tip.v)} coins` : " "}</Text>
          </View>

          {/* What the chart is showing right now (owner 2026-12-24), small and gold at its top left: the day / round / trip,
              with the player or team when it's just one ("Collin Ross, Day 2"), or "Top 3" when it's the three lines. */}
          {(() => {
            const period = current ? periodLabel(current) : (category ?? "").replace(/ (Team|Individual|Props)$/, "");
            const line = chartPool?.outcomes[0]?.match(/^(.*) over (.+)$/);
            const what = line ? `${line[1]} over ${line[2]}` : solo && multi ? (outcome === tieAt ? "Tie" : pool.outcomes[outcome]) : allLines ? (topThree ? `Top 3${mostFewest && parts.what ? ` ${parts.what.toLowerCase()}` : ""}` : "") : parts.who ?? "";
            const hole = holeKeyParts(pool.key);
            const text = [what, hole && `Hole ${hole.hole}`, period].filter(Boolean).join(", ");
            return text ? <Text style={styles.chartNote} numberOfLines={1}>{text}</Text> : null;
          })()}
          {/* Candlestick chart + volume bars. */}
          <ScrubArea enabled={!!lines} onLayout={(w) => setWidth(w)} style={{ height: CHART_H, marginHorizontal: -gutter }}
            onScrub={(x) => { const i = pointAt(x, step, count); if (i !== picked) { setPicked(i); void Haptics.selectionAsync(); } }}
            onStart={() => setScrubbing(true)} onEnd={() => { setScrubbing(false); setPicked(null); }}
            accessibilityLabel={allLines ? `Price chart${topThree ? ", top 3" : ""}. ${drawn.map((i) => `${i === tieAt ? "Tie" : pool.outcomes[i]} ${pct(pool.chances[i])}`).join(", ")}` : `Price chart, now ${fmt(now)}. Press and drag along the line to see past prices`}>
            {width > 0 && ready && <>
              {/* Kalshi look (owner 2026-12-22): the dark sheet behind, each line a step line with a soft fill of its own
                  color fading down under it. */}
              <Svg pointerEvents="none" width={width} height={CHART_H} style={StyleSheet.absoluteFill}>
                {lines && <Defs>
                  {lines.map((series, which) => <SvgGradient key={which} id={`predictFill${which}`} gradientUnits="userSpaceOnUse" x1="0" y1={Math.min(H, ...series.map((b) => y(b.c)))} x2="0" y2={H}>
                    <Stop offset="0" stopColor={lineColors[which]} stopOpacity={0.24} />
                    <Stop offset="1" stopColor={lineColors[which]} stopOpacity={0} />
                  </SvgGradient>)}
                </Defs>}
                {/* The fill under each line (not the Tie's, so a match doesn't get muddy). */}
                {lines && lines.map((series, which) => series.length > 0 && which !== tieAt &&
                  <Path key={`fill-${which}`} fill={`url(#predictFill${which})`} d={`${stepPath(series.map((b, i) => [px(i), y(b.c)] as const))} L${px(series.length - 1)} ${H} L0 ${H} Z`} />)}
                {/* The line (gold, or each team's color on a match): left edge = the start of the range, its end a little in
                    from the right edge on a ring at today's price (owner 2026-12-22, reference image). It glows: wide faint
                    strokes under it, then the line, then a thin light shine down the middle so it pops. */}
                {lines && lines.map((series, which) => {
                  if (!series.length) return null;
                  // A step line (Kalshi look) that draws itself in from the left when the range changes; crisp, no glow (owner 2026-12-22).
                  const pts: Pt[] = series.map((b, i) => [px(i), y(b.c)]), color = lineColors[which];
                  const dash = lengthOf(stepPoints(pts)) + 20, offset = draw.interpolate({ inputRange: [0, 1], outputRange: [dash, 0] });
                  const stroke = { d: stepPath(pts), fill: "none", strokeLinejoin: "round" as const, strokeLinecap: "round" as const, strokeDasharray: [dash, dash], strokeDashoffset: offset };
                  return <React.Fragment key={`line-${which}`}>
                    <AnimatedPath {...stroke} stroke={color} strokeWidth={2.25} />
                  </React.Fragment>;
                })}
                {/* A dot on each line's end (today), or on the finger's spot with a thin line down the chart. */}
                {lines && picked !== null && <SvgLine x1={px(picked)} y1={0} x2={px(picked)} y2={H + VOL} stroke={white(0.45)} strokeWidth={1} />}
                {lines && lines.map((series, which) => {
                  const at = picked ?? series.length - 1, b = series[at];
                  return b ? <React.Fragment key={`dot-${which}`}>
                    <Circle cx={px(at)} cy={y(b.c)} r={picked !== null ? 11 : 8} fill={lineColors[which]} fillOpacity={0.25} />
                    <Circle cx={px(at)} cy={y(b.c)} r={4.5} fill={lineColors[which]} stroke={ink} strokeWidth={2} />
                  </React.Fragment> : null;
                })}
              </Svg>
              {/* Each line's name and its % chance at the line's end, in the line's color (Kalshi look). Always %, on cents and multipliers alike. */}
              {lines && lines.map((series, which) => series.length > 0 && <View key={`label-${which}`} pointerEvents="none" style={[styles.endLabel, { top: tops[which], left: plotW + 12, width: LABEL_W - 16 }]}>
                <Text style={[styles.endName, { color: lineColors[which] }]} numberOfLines={1}>{lineNames[which]}</Text>
                <Text style={[styles.endPct, { color: lineColors[which] }]} numberOfLines={1} adjustsFontSizeToFit>{pct((picked !== null ? series[picked]?.c : undefined) ?? series[series.length - 1].c)}</Text>
              </View>)}
              {/* No y-axis (owner 2026-12-08): no price labels or grid lines; the price now is shown above the chart. */}
              {lines ? <>
                {/* Coins as bars; press and drag the chart for a moment's numbers (the finger is handled by ScrubArea). */}
                {Array.from({ length: count }, (_, i) => {
                  const v = lines.reduce((a, l) => a + (l[i]?.v ?? 0), 0);
                  const topVol = Math.max(1, ...Array.from({ length: count }, (_, j) => lines.reduce((a, l) => a + (l[j]?.v ?? 0), 0)));
                  return <View key={i} pointerEvents="none" style={[styles.column, { left: px(i) - colW / 2, width: colW, height: H + VOL }]}>
                    {(() => { const vb = volumeBar({ o: lines[0][i]?.o ?? 0, c: lines[0][i]?.c ?? 0, v }, topVol);
                      return vb && <View style={{ position: "absolute", left: (colW - body) / 2, width: body, bottom: 0, height: vb.share * (VOL - 4), backgroundColor: vb.color }} />; })()}
                  </View>;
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
          </ScrubArea>
          {/* Everything under the chart sits on the green that flows down from under the line (owner 2026-12-21). */}
          <View style={[styles.under, { backgroundColor: ink, paddingBottom: 40 + insets.bottom }]}>

          {/* Kalshi wording (owner 2026-12-04): every bet is a buy — Yes or No, No = 100¢ − Yes. A two-sided bet is one row;
              a bet with several options gets a row per option. Volume = coins bet on that row (Yes and No). Sell is on Slips. */}
          {(() => {
          // Under the chart everything is about the list's own pool (the chart may be on a player's Total line).
          const pool = listPool, listMulti = pool.outcomes.length >= 3;
          const content = h2h && poolOf ? <HeadToHeadBoard key={current ? `${current.scope}:${current.n}` : "one"} onSolo={listMulti ? showOnly : undefined} info={h2h} winner={pool} poolOf={poolOf} fmt={fmt} teamColors={sideColors} onBuy={onBuy} /> : <GlassTile style={styles.list}>
            <View style={styles.headRow}>
              <Text style={[styles.head, { flex: 1, textAlign: "left" }]}>Option</Text>
              <Text style={[styles.head, { width: 56 }]}>Vol</Text>
              {/* Yes and No over their buttons (owner 2026-12-24). */}
              <Text style={[styles.head, { width: 74, textAlign: "center" }]}>Yes</Text>
              <Text style={[styles.head, { width: 74, textAlign: "center" }]}>No</Text>
            </View>
            {(pool.outcomes.length === 2
              ? [{ at: undefined as number | undefined, name: pool.outcomes[0] === "Yes" ? items[Math.min(item, items.length - 1)].label : pool.outcomes[0], yes: () => onBuy(pool, 0), no: () => onBuy(pool, 1), price: pool.chances[0],
                coins: (volume[pool.key]?.[0] ?? 0) + (volume[pool.key]?.[1] ?? 0) }]
              : (pool.ids && !/^(teamWinner|matchMargin)/.test(pool.key) ? bestFirst(pool.chances) : pool.outcomes.map((_, i) => i).filter((i) => !pool.key.startsWith("matchMargin") || pool.chances[i] > 0)).map((i) => ({ at: i as number | undefined, name: pool.outcomes[i], yes: () => onBuy(pool, i), no: () => onBuy(yesNoPool(pool, i), 1), price: pool.chances[i],
                coins: (volume[pool.key]?.[i] ?? 0) + (volume[noKey(pool.key, i)]?.[0] ?? 0) + (volume[noKey(pool.key, i)]?.[1] ?? 0) }))
            ).map((row, i) => (
              <View key={i} style={styles.row}>
                {/* A choice's name (owner 2026-12-24): tap it to see just its line (and its candles) on the chart. */}
                <Text style={styles.rowName} numberOfLines={1} suppressHighlighting={false}
                  {...(listMulti && row.at !== undefined ? { onPress: () => showOnly(row.at!), accessibilityRole: "button" as const, accessibilityLabel: `${row.name}: show just this one on the chart` } : {})}>{row.name}</Text>
                <Text style={styles.rowVolume}>{Math.round(row.coins).toLocaleString()}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={`Buy Yes on ${row.name} at ${fmt(row.price)}`} onPress={row.yes} style={styles.yesButton}>
                  <Text style={styles.yesText}>{fmt(row.price)}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Buy No on ${row.name} at ${fmt(1 - row.price)}`} onPress={row.no} style={styles.noButton}>
                  <Text style={styles.noText}>{fmt(1 - row.price)}</Text>
                </Pressable>
              </View>
            ))}
          </GlassTile>;
          // A most / fewest bet (owner 2026-12-24): first each player's own line ("Total Birdies": pick the player, the
          // words follow the wheel, Yes | No), then "Most and Fewest" with its switch and the list of players.
          const partKey = `${title}:${current ? `${current.scope}:${current.n}` : "one"}`;
          const toChart = (p: Pool) => { setChartPool(p); setSolo(false); setPicked(null); };
          // A lines-only bet (Total Scores, 3-Putts): just its Total part. A plain bet: just its list.
          // Anything with several picks inside (owner 2026-12-24): each pick is a row that opens. Individual Finish: Winner,
          // Winner Spread, Last Place, Top 3 Finish. A most / fewest bet: Total <stat>, Most, Fewest. Tap a row and it opens
          // to all the players (or its line and Yes | No); tap it again, or another row, and it closes.
          const whole = totalOnly && poolOf ? <TotalBoard startKey={pool?.key} key={partKey} total={total!} poolOf={poolOf} fmt={fmt} onBuy={onBuy} onChart={toChart} />
            : !sectionTitle && !after.length ? content : (() => {
              // A match: its table and Spread stay open, with Ends By and Team Score as rows under them.
              const open = !!h2h;
              const rows: { key: string; title: string; pick?: () => void; body: ReactNode }[] = [];
              const extra = (x: SheetExtra, i: number) => rows.push({ key: `more:${i}`, title: x.kind === "total" ? x.info.title : x.title,
                body: !poolOf ? null : x.kind === "total" ? <TotalBoard startKey={pool?.key} bare key={`${partKey}:${i}`} total={x.info} poolOf={poolOf} fmt={fmt} onBuy={onBuy} onChart={toChart} />
                  : <YesNoBoard bare key={`${partKey}:${i}`} title={x.title} rows={x.rows} poolOf={poolOf} fmt={fmt} volume={volume} onBuy={onBuy} onChart={toChart} /> });
              if (total && poolOf) rows.push({ key: "total", title: total.title, body: <TotalBoard startKey={pool?.key} bare key={partKey} total={total} poolOf={poolOf} fmt={fmt} onBuy={onBuy} onChart={toChart} /> });
              // The list: one row per side when it has sides (Winner / Last, Most / Fewest), else one row.
              const sides = whats.length > 1 ? whats : [parts.what ?? ""];
              if (!open && !partsOnly) sides.forEach((what, n) => {
                rows.push({ key: `list:${what}`, title: what ? (PART_NAMES[what] ?? what) : sectionTitle ?? title, pick: whats.length > 1 ? () => pickParts(parts.who, what) : undefined, body: content });
                after.forEach((x, i) => { if (x.afterSide === n) extra(x, i); });
              });
              after.forEach((x, i) => { if (open || partsOnly || x.afterSide === undefined || x.afterSide >= sides.length) extra(x, i); });
              // Opened on one pick (Biggest Movers, a notification): that pick's row starts open. Otherwise all closed.
              const openKey = openPart === undefined ? (focus ? `list:${parts.what ?? ""}` : null) : openPart;
              return <View>
                {open && <View style={{ marginBottom: 14 }}>{content}</View>}
                {rows.map((row, i) => { const on = openKey === row.key;
                  return <View key={row.key} style={i > 0 && styles.periodRule}>
                    <Pressable accessibilityRole="button" accessibilityState={{ expanded: on }} accessibilityLabel={row.title}
                      onPress={() => { if (on) { setOpenPart(null); return; } row.pick?.(); setOpenPart(row.key); }} style={({ pressed }) => [styles.partRow, pressed && { opacity: 0.6 }]}>
                      <Text style={styles.h2hBoxTitle}>{row.title}</Text>
                      <View style={{ flex: 1 }} />
                      <SymbolView name={on ? "chevron.up" : "chevron.down"} size={12} weight="semibold" tintColor={colors.goldBright} />
                    </Pressable>
                    {on && <View style={styles.periodOpen}>{row.body}</View>}
                  </View>; })}
              </View>;
            })();
          if (!many || !current) return whole;
          return <PeriodRows periods={periods!} at={at} open={rowOpen} onTab={(i) => goTo(i)} onPick={(i) => goTo(i, true)} onOpenHeight={(h) => { openHeight.current = h; }}>{whole}</PeriodRows>;
          })()}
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
          : React.cloneElement(o as React.ReactElement<{ color?: string }>, { color: i === value ? colors.page : white(0.6) })}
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
/** One period of a bet on its pick page (owner 2026-12-24): the Trip, a Day or a Round, with that period's own bet. */
export type SheetPeriod = { scope: PeriodScope; /** 0 for the trip, the day number, or the round index (0-based). */ n: number;
  tag: "LIVE" | "UPCOMING" | "FINAL" | null; title: string; category?: string; when?: string; h2h?: HeadToHeadInfo; total?: TotalInfo; after?: SheetExtra[]; listTitle?: string; items: { label: string; pool: Pool }[] };

/** One more part of a pick page, under its list: a line with a wheel (Winning Margin), or a yes / no per player (Top 3 Finish). */
export type SheetExtra = ({ kind: "total"; info: TotalInfo } | { kind: "yesNo"; title: string; rows: { name: string; key: string }[] })
  & { /** Its row sits right after this side of the list (0 = after Winner); left out = after every side. */ afterSide?: number };

/** A side's row name when it isn't the side's own word. */
const PART_NAMES: Record<string, string> = { Last: "Last Place", "Last Net": "Last Place Net", "Last Gross": "Last Place Gross" };

/**
 * Each player's own line for a stat (owner 2026-12-24, "Total Birdies"): the other half of a most / fewest bet's page.
 * `lines`: that player's lines, low to high, each with its over / under pool's key; `start`: the line it opens on.
 */
export type TotalInfo = { /** "Total Birdies" */ title: string; /** "birdies" */ noun: string; /** Between the name and the line; left out = "over". */ word?: string; rows: { name: string; start: number; lines: { line: number; key: string; /** How the line reads when it isn't its plain number (a trip score to par: "+6.5"). */ text?: string }[] }[] };

/**
 * The Total part of a most / fewest page, shaped like Team Winner's Spread: its name in gold, the player (a drop-down),
 * the bet in words that follow the wheel ("Collin Ross over 2.5 birdies"), the wheel, then Yes | No (over | under), half
 * the page each. Picking a player or moving the wheel puts that line on the chart.
 */
function TotalBoard({ total, startKey, poolOf, fmt, onBuy, onChart, bare = false }: { /** The line on the chart when this opens: it starts on that player and line. */ startKey?: string; /** Inside a row that already names it: no title of its own. */ bare?: boolean; total: TotalInfo; poolOf: (key: string) => Pool | undefined; fmt: (p: number) => string;
  onBuy: (pool: Pool, outcome: number) => void; onChart: (pool: Pool) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const startRow = total.rows.find((r) => r.lines.some((l) => l.key === startKey)), startLine = startRow?.lines.find((l) => l.key === startKey);
  const [who, setWho] = useState(() => startRow ? total.rows.indexOf(startRow) : 0);
  const [open, setOpen] = useState(false);
  // Each player's line, by value (so a price refresh keeps it); none picked yet = the line it opens on.
  const [picked, setPicked] = useState<Record<string, number>>(() => startRow && startLine ? { [startRow.name]: startLine.line } : {});
  const row = total.rows[Math.min(who, total.rows.length - 1)];
  if (!row) return null;
  const found = row.lines.findIndex((l) => l.line === (picked[row.name] ?? row.start));
  const at = found >= 0 ? found : Math.max(0, row.lines.findIndex((l) => l.line === row.start));
  const line = row.lines[at], pool = line ? poolOf(line.key) : undefined;
  const words = line ? `${row.name} ${total.word ?? "over"} ${line.text ?? String(line.line)} ${total.noun}`.trim() : row.name;
  const show = (r: TotalInfo["rows"][number], value: number) => { const p = poolOf(r.lines.find((l) => l.line === value)?.key ?? ""); if (p) onChart(p); };
  const button = (outcome: 0 | 1) => {
    if (!pool) return <View style={styles.h2hSide} />;
    const won = !!pool.done && pool.chances[outcome] > 1 - 1e-9, word = outcome ? "No" : "Yes";
    return <Pressable accessibilityRole="button" accessibilityLabel={pool.done ? `${words}, ${word}: ${won ? "won" : "lost"}` : `Buy ${word} on ${words} at ${fmt(pool.chances[outcome])}`} disabled={!!pool.done}
      onPress={() => onBuy(pool, outcome)} style={({ pressed }) => [styles.h2hSide, outcome ? styles.h2hNo : styles.h2hYes, !!pool.done && !won && styles.h2hCellLost, pressed && { opacity: 0.7 }]}>
      <Text style={styles.h2hSideWord}>{word}</Text>
      <Text style={styles.h2hSidePrice}>{pool.done ? (won ? "Won" : "–") : fmt(pool.chances[outcome])}</Text>
    </Pressable>;
  };
  return <View style={styles.h2hSection}>
    {!bare && <Text style={styles.h2hBoxTitle}>{total.title}</Text>}
    {/* One line for everybody (Winning Margin): no player to pick. */}
    {total.rows.length > 1 && <Dropdown label={row.name} options={total.rows.map((r) => r.name)} chosen={Math.min(who, total.rows.length - 1)} open={open} onToggle={() => setOpen(!open)}
      onPick={(i) => { setWho(i); setOpen(false); const r = total.rows[i]; if (r) show(r, picked[r.name] ?? r.start); }} />}
    <Text style={styles.h2hWords} numberOfLines={1} adjustsFontSizeToFit>{words}</Text>
    {/* Keyed by player: each has their own lines. */}
    <LineWheel key={row.name} label={words} labels={row.lines.map((l) => l.text ?? String(l.line))} index={at}
      onChange={(i) => { const next = row.lines[i]; if (next) { setPicked((m) => ({ ...m, [row.name]: next.line })); show(row, next.line); } }} />
    <View style={styles.h2hPair}>{button(0)}{button(1)}</View>
  </View>;
}

const SCOPE_WORD: Record<PeriodScope, string> = { trip: "Trip", day: "Day", round: "Round" };

/**
 * Trip, Day, Round as plain words (owner 2026-12-24, like Kalshi's Game Lines / Game Props), then a row per day / round
 * that opens like a drop-down (all closed until tapped; one open at a time; tap it again to close). The chart above
 * shows the row last opened (a tab's live or next one before any is). Trip has no rows.
 */
function PeriodRows({ periods, at, open, onTab, onPick, onOpenHeight, children }: { periods: SheetPeriod[]; at: number; /** Whether the row at `at` is open. */ open: boolean; onTab: (index: number) => void; onPick: (index: number) => void; onOpenHeight: (height: number) => void; children: ReactNode }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const scope = periods[at].scope;
  const scopes = (["trip", "day", "round"] as PeriodScope[]).filter((sc) => periods.some((p) => p.scope === sc));
  // A tab opens on its live day / round, else the next one up, else the last.
  const openOf = (sc: PeriodScope) => {
    const own = periods.map((p, i) => ({ p, i })).filter((x) => x.p.scope === sc);
    return (own.find((x) => x.p.tag === "LIVE") ?? own.find((x) => x.p.tag === "UPCOMING") ?? own.find((x) => x.p.tag === null) ?? own[own.length - 1])?.i ?? at;
  };
  const first = periods.findIndex((p) => p.scope === scope);
  return <View style={{ gap: 10 }}>
    <View style={styles.periodTabs} accessibilityRole="tablist" accessibilityLabel="Trip, day or round">
      {scopes.map((sc) => <Pressable key={sc} accessibilityRole="tab" accessibilityState={{ selected: sc === scope }} hitSlop={8} onPress={() => { if (sc !== scope) onTab(openOf(sc)); }} style={styles.periodTab}>
        <Text style={[styles.periodTabText, sc === scope && styles.periodTabTextOn]}>{SCOPE_WORD[sc]}</Text>
        <View style={[styles.rangeLine, sc === scope && styles.rangeLineOn]} />
      </Pressable>)}
    </View>
    {scope === "trip" ? children : <View>
      {periods.map((p, i) => p.scope !== scope ? null : <View key={`${p.scope}:${p.n}`} style={i !== first && styles.periodRule}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open && i === at }} accessibilityLabel={`${periodLabel(p)}${p.tag ? `, ${p.tag.toLowerCase()}` : ""}`}
          onPress={() => onPick(i)} style={({ pressed }) => [styles.periodRow, p.tag === "FINAL" && styles.periodDone, pressed && { opacity: 0.6 }]}>
          <Text style={styles.periodName}>{periodLabel(p)}</Text>
          {p.tag && <Text style={[styles.periodTag, p.tag === "LIVE" && { color: colors.liveText }]}>{p.tag}</Text>}
          <View style={{ flex: 1 }} />
          <SymbolView name={open && i === at ? "chevron.up" : "chevron.down"} size={13} weight="semibold" tintColor={white(0.7)} />
        </Pressable>
        {open && i === at && <View style={styles.periodOpen} onLayout={(e) => onOpenHeight(e.nativeEvent.layout.height)}>{children}</View>}
      </View>)}
    </View>}
  </View>;
}

/**
 * A yes / no per player (owner 2026-12-24, Top 3 Finish inside Individual Finish): a gold title, then every player with the
 * coins bet and a Yes and a No price. Tap a name: that player's line on the chart.
 */
function YesNoBoard({ title, rows, poolOf, fmt, volume, onBuy, onChart, bare = false }: { bare?: boolean; title: string; rows: { name: string; key: string }[]; poolOf: (key: string) => Pool | undefined; fmt: (p: number) => string;
  volume: Record<string, number[]>; onBuy: (pool: Pool, outcome: number) => void; onChart: (pool: Pool) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const list = rows.flatMap((r) => { const pool = poolOf(r.key); return pool && pool.outcomes.length === 2 ? [{ name: r.name, pool }] : []; });
  if (!list.length) return null;
  return <View style={styles.h2hSection}>
    {!bare && <Text style={styles.h2hBoxTitle}>{title}</Text>}
    <GlassTile style={styles.list}>
      <View style={styles.headRow}>
        <Text style={[styles.head, { flex: 1, textAlign: "left" }]}>Option</Text>
        <Text style={[styles.head, { width: 56 }]}>Vol</Text>
        <Text style={[styles.head, { width: 74, textAlign: "center" }]}>Yes</Text>
        <Text style={[styles.head, { width: 74, textAlign: "center" }]}>No</Text>
      </View>
      {list.map(({ name, pool }) => {
        const won = (o: number) => !!pool.done && pool.chances[o] > 1 - 1e-9, shown = (o: number) => pool.done ? (won(o) ? "Won" : "–") : fmt(pool.chances[o]);
        return <View key={pool.key} style={styles.row}>
          <Text style={styles.rowName} numberOfLines={1} suppressHighlighting={false} accessibilityRole="button" accessibilityLabel={`${name}: show on the chart`} onPress={() => onChart(pool)}>{name}</Text>
          <Text style={styles.rowVolume}>{Math.round((volume[pool.key]?.[0] ?? 0) + (volume[pool.key]?.[1] ?? 0)).toLocaleString()}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={`Buy Yes on ${name}, ${title}, at ${shown(0)}`} disabled={!!pool.done} onPress={() => onBuy(pool, 0)} style={[styles.yesButton, !!pool.done && !won(0) && styles.h2hCellLost]}>
            <Text style={styles.yesText}>{shown(0)}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Buy No on ${name}, ${title}, at ${shown(1)}`} disabled={!!pool.done} onPress={() => onBuy(pool, 1)} style={[styles.noButton, !!pool.done && !won(1) && styles.h2hCellLost]}>
            <Text style={styles.noText}>{shown(1)}</Text>
          </Pressable>
        </View>;
      })}
    </GlassTile>
  </View>;
}

/** What a Team Head to Head bet page needs (from the Predict card): the spread market's lines and the points shared. */
export type HeadToHeadInfo = {
  /** What every spread pool's key starts with: its pools are `${spreadKey}${spread}`. */ spreadKey: string;
  /** Team A's spread lines, smallest first; each Team A / Team B. */ spreads: number[]; defaultSpread: number;
  teams: [string, string];
  /** What the spread is counted in: "holes" in a match (match play), "strokes" for two players (stroke play). */ unit?: "holes" | "strokes";
  /** The table's names when they're longer than the ones in the Spread words (a match's players), and its first column's title. */ rows?: [string, string]; rowTitle?: string;
  /** Where each side's Moneyline is bought, when it isn't in the winner bet (odds saved before the Tie bet). */ money?: [{ key: string; outcome: number }, { key: string; outcome: number }];
  /** The points both teams share (a points trip); unset = no Points column or box. */ total?: number;
  /** Team A's projected points: where the Points box starts. */ projectedA?: number;
};

/**
 * Team Head to Head's bottom half (owner 2026-12-22, Kalshi look): a table with a row per team (Spread, Moneyline,
 * Points), a small Tie row (Moneyline only), then a Spread box and a Points box, each with the line wheel. Every price
 * opens the buy screen. A points line buys the matching spread line (lib/predictHeadToHead.ts).
 * Owner 2026-12-24: no boxes round the three parts; Spread and Points Total are a line of words, the wheel, then Yes | No.
 */
function HeadToHeadBoard({ info, winner, poolOf, fmt, teamColors, onBuy, onSolo }: { /** Tap a team's name (or Tie): just its line on the chart. */ onSolo?: (outcome: number) => void; info: HeadToHeadInfo; winner: Pool; poolOf: (key: string) => Pool | undefined;
  fmt: (p: number) => string; teamColors?: [string, string]; onBuy: (pool: Pool, outcome: number) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const { spreads, teams, total } = info;
  const pointsStart = total === undefined ? info.defaultSpread : projectedSpread(spreads, total, info.projectedA, info.defaultSpread);
  const [spreadAt, setSpreadAt] = useState(() => Math.max(0, spreads.indexOf(info.defaultSpread)));
  // The Points wheel runs low to high points (Team A's points go up as its spread goes down).
  const byPoints = total === undefined ? [] : [...spreads].sort((a, b) => pointsLine(total, a).aOver - pointsLine(total, b).aOver);
  const [pointsAt, setPointsAt] = useState(() => Math.max(0, byPoints.indexOf(pointsStart)));
  // Whose points the Points Total part is about (owner 2026-12-24): either team.
  const [pointsTeam, setPointsTeam] = useState<0 | 1>(0);
  const spreadPool = (spread: number) => poolOf(`${info.spreadKey}${spread}`);
  const tieAt = winner.outcomes.findIndex((o) => o === "Tie" || o === "Halved");
  // Where a side sits in the winner bet: a match and two players have the tie in the middle.
  const winnerAt = (side: 0 | 1) => (side && tieAt === 1 ? 2 : side), rowNames = info.rows ?? teams;
  const teamColor = (side: 0 | 1) => teamColors?.[side] ?? (side ? DOWN : UP);

  /** One price box: a small line on top (when there is one), the price under it. */
  // A decided bet (owner 2026-12-21): the winning box lit up, the rest dimmed; no more betting on it.
  const cell = (pool: Pool | undefined, outcome: number, line: string | null, label: string) => pool
    ? (() => { const won = !!pool.done && pool.chances[outcome] > 1 - 1e-9;
      return <Pressable accessibilityRole="button" accessibilityLabel={pool.done ? `${label}: ${won ? "won" : "lost"}` : `Buy ${label} at ${fmt(pool.chances[outcome])}`} disabled={!!pool.done} onPress={() => onBuy(pool, outcome)}
        style={({ pressed }) => [styles.h2hCell, won && styles.h2hCellWon, !!pool.done && !won && styles.h2hCellLost, pressed && { opacity: 0.6 }]}>
        {line !== null && <Text style={styles.h2hLine} numberOfLines={1}>{line}</Text>}
        <Text style={styles.h2hPrice} numberOfLines={1}>{pool.done ? (won ? "Won" : "–") : fmt(pool.chances[outcome])}</Text>
      </Pressable>; })()
    : <View style={[styles.h2hCell, styles.h2hCellEmpty]} />;

  const baseSpread = spreadPool(info.defaultSpread), basePoints = total === undefined ? undefined : spreadPool(pointsStart);
  const baseLine = total === undefined ? null : pointsLine(total, pointsStart);
  /** A half-width Yes / No button (owner 2026-12-24): the word and its price; Yes green, No red. */
  const side = (pool: Pool | undefined, outcome: number, word: "Yes" | "No", label: string) => {
    if (!pool) return <View style={styles.h2hSide} />;
    const won = !!pool.done && pool.chances[outcome] > 1 - 1e-9;
    return <Pressable accessibilityRole="button" accessibilityLabel={pool.done ? `${label}, ${word}: ${won ? "won" : "lost"}` : `Buy ${word} on ${label} at ${fmt(pool.chances[outcome])}`} disabled={!!pool.done}
      onPress={() => onBuy(pool, outcome)} style={({ pressed }) => [styles.h2hSide, word === "Yes" ? styles.h2hYes : styles.h2hNo, !!pool.done && !won && styles.h2hCellLost, pressed && { opacity: 0.7 }]}>
      <Text style={styles.h2hSideWord}>{word}</Text>
      <Text style={styles.h2hSidePrice}>{pool.done ? (won ? "Won" : "–") : fmt(pool.chances[outcome])}</Text>
    </Pressable>;
  };

  // No boxes (owner 2026-12-24): the table, Spread and Points Total sit straight on the sheet's background.
  return <View style={{ gap: 22 }}>
    {/* The table: the words (Team, each team, Tie) on the left; smaller price boxes on the right. */}
    <View>
      <View style={styles.headRow}>
        <Text style={[styles.head, { flex: 1, textAlign: "left" }]}>{info.rowTitle ?? "Team"}</Text>
        <Text style={[styles.head, styles.h2hHead]}>Spread</Text>
        <Text style={[styles.head, styles.h2hHead]}>Moneyline</Text>
        {total !== undefined && <Text style={[styles.head, styles.h2hHead]}>Points</Text>}
      </View>
      {([0, 1] as const).map((side) => <View key={side} style={styles.h2hRow}>
        <Text style={[styles.rowName, styles.h2hName, { color: teamColor(side) }]} numberOfLines={1} suppressHighlighting={false}
          {...(onSolo ? { onPress: () => onSolo(winnerAt(side)), accessibilityRole: "button" as const, accessibilityLabel: `${rowNames[side]}: show just this one on the chart` } : {})}>{rowNames[side]}</Text>
        {cell(baseSpread, side, spreadText(side ? -info.defaultSpread : info.defaultSpread), `${teams[side]} ${spreadText(side ? -info.defaultSpread : info.defaultSpread)}`)}
        {info.money ? cell(poolOf(info.money[side].key), info.money[side].outcome, null, `${rowNames[side]} to win`) : cell(winner, winnerAt(side), null, `${rowNames[side]} to win`)}
        {total !== undefined && cell(basePoints, side, `O ${halfText(side ? baseLine!.bOver : baseLine!.aOver)}`, `${teams[side]} over ${halfText(side ? baseLine!.bOver : baseLine!.aOver)} points`)}
      </View>)}
      {tieAt >= 0 && <View style={styles.h2hRow}>
        <Text style={[styles.rowName, styles.h2hName]} numberOfLines={1} suppressHighlighting={false}
          {...(onSolo ? { onPress: () => onSolo(tieAt), accessibilityRole: "button" as const, accessibilityLabel: `${winner.outcomes[tieAt]}: show just this one on the chart` } : {})}>{winner.outcomes[tieAt]}</Text>
        <View style={[styles.h2hCell, styles.h2hCellEmpty]} />
        {cell(winner, tieAt, null, winner.outcomes[tieAt])}
        {total !== undefined && <View style={[styles.h2hCell, styles.h2hCellEmpty]} />}
      </View>}
    </View>

    {/* Spread (owner 2026-12-24): its name top left in gold, then the bet in words, centered over the wheel, which they
        follow ("White wins by 2.5"). Every number on the wheel is a plus: left of the middle it is Team A winning by that
        much, right of it Team B, and the words name the team. Yes takes it; No is the other side of it. Then Yes | No,
        half the page each. */}
    {spreads.length > 0 && (() => {
      const spread = spreads[Math.min(spreadAt, spreads.length - 1)], linePool = spreadPool(spread);
      const by = spread < 0 ? 0 : 1, words = `${teams[by]} wins by ${String(Math.abs(spread))}${info.unit ? ` ${info.unit}` : ""}`;
      return <View style={styles.h2hSection}>
        <Text style={styles.h2hBoxTitle}>Spread</Text>
        <Text style={styles.h2hWords} numberOfLines={1} adjustsFontSizeToFit>{words}</Text>
        <LineWheel label={words} labels={spreads.map((sp) => `+${String(Math.abs(sp))}`)} index={Math.min(spreadAt, spreads.length - 1)} onChange={setSpreadAt} />
        <View style={styles.h2hPair}>{side(linePool, by, "Yes", words)}{side(linePool, by ? 0 : 1, "No", words)}</View>
      </View>;
    })()}

    {/* Points Total (owner 2026-12-24): its name in gold, then a pick of the team, then the bet in words that follow the
        wheel ("Maroon over 16 points"), the wheel, and Yes | No. A team's points line buys the matching spread line; the
        other team's lines are the same ones seen from its side (its points go up as the first team's go down). */}
    {total !== undefined && byPoints.length > 0 && (() => {
      const at = Math.min(pointsAt, byPoints.length - 1), last = byPoints.length - 1;
      const spread = byPoints[at], linePool = spreadPool(spread), line = pointsLine(total, spread);
      const over = pointsTeam ? line.bOver : line.aOver, words = `${teams[pointsTeam]} over ${halfText(over)} points`;
      // The wheel runs low to high points for the team picked.
      const order = pointsTeam ? [...byPoints].reverse() : byPoints;
      return <View style={styles.h2hSection}>
        <Text style={styles.h2hBoxTitle}>Points Total</Text>
        <View style={styles.h2hTeams} accessibilityRole="tablist" accessibilityLabel="Team">
          {([0, 1] as const).map((t) => <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: pointsTeam === t }} hitSlop={8} onPress={() => setPointsTeam(t)} style={styles.h2hTeamTab}>
            <Text style={[styles.h2hTeamText, pointsTeam === t && styles.h2hTeamTextOn]} numberOfLines={1}>{teams[t]}</Text>
            <View style={[styles.rangeLine, pointsTeam === t && styles.rangeLineOn]} />
          </Pressable>)}
        </View>
        <Text style={styles.h2hWords} numberOfLines={1} adjustsFontSizeToFit>{words}</Text>
        {/* Keyed by team: the wheel starts again on the same line, seen from the other team's side. */}
        <LineWheel key={pointsTeam} label={words} labels={order.map((sp) => halfText(pointsTeam ? pointsLine(total, sp).bOver : pointsLine(total, sp).aOver))}
          index={pointsTeam ? last - at : at} onChange={(i) => setPointsAt(pointsTeam ? last - i : i)} />
        <View style={styles.h2hPair}>{side(linePool, pointsTeam, "Yes", words)}{side(linePool, pointsTeam ? 0 : 1, "No", words)}</View>
      </View>;
    })()}
  </View>;
}

/** A chart line whose dash can animate (the line drawing itself in). */
const AnimatedPath = Animated.createAnimatedComponent(Path);

/**
 * The chart's touch area (owner 2026-12-22, Apple Stocks feel): press anywhere on the line chart and drag — the finger's
 * spot follows, and the sheet doesn't slide down or scroll while it's held. Lives inside the slide-up so it can tell the
 * sheet to leave the drag alone. Off (`enabled` false) for candles, which keep their taps.
 */
function ScrubArea({ enabled, onScrub, onStart, onEnd, onLayout, style, accessibilityLabel, children }: {
  enabled: boolean; onScrub: (x: number) => void; onStart: () => void; onEnd: () => void; onLayout: (width: number) => void;
  style: object; accessibilityLabel: string; children: ReactNode;
}) {
  const sheet = useContext(SheetDragContext);
  const latest = useRef({ onScrub, onStart, onEnd, sheet });
  latest.current = { onScrub, onStart, onEnd, sheet };
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => { latest.current.sheet?.hold?.(true); latest.current.onStart(); latest.current.onScrub(e.nativeEvent.locationX); },
    onPanResponderMove: (e) => latest.current.onScrub(e.nativeEvent.locationX),
    onPanResponderRelease: () => { latest.current.sheet?.hold?.(false); latest.current.onEnd(); },
    onPanResponderTerminate: () => { latest.current.sheet?.hold?.(false); latest.current.onEnd(); },
  }), []);
  return <View {...(enabled ? pan.panHandlers : {})} onLayout={(e) => onLayout(e.nativeEvent.layout.width)} style={style} accessibilityLabel={accessibilityLabel}>{children}</View>;
}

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
  pickText: { fontFamily: fonts.bold, fontSize: 14, letterSpacing: 0.3, color: white(0.7) },
  pickTextOn: { color: colors.cream },
  pickLine: { position: "absolute", left: 0, right: 0, bottom: 0, height: 2, backgroundColor: "transparent" },
  pickLineOn: { backgroundColor: colors.avatarGold },
  page: { flex: 1 }, // SlideUp draws the background (Liquid Glass on iOS 26)
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingHorizontal: gutter, paddingTop: 4, paddingBottom: 8 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  headBox: { alignItems: "center", gap: 2, paddingHorizontal: gutter, paddingTop: 4, paddingBottom: 10 },
  headCategory: { fontFamily: fonts.semibold, fontSize: 14, letterSpacing: 0.4, color: colors.goldBright, textAlign: "center" },
  headTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream, textAlign: "center" },
  headTabs: { justifyContent: "center", marginTop: 6 },
  headWhen: { fontFamily: fonts.regular, fontSize: 13, color: white(0.7), textAlign: "center", fontVariant: ["tabular-nums"] },
  content: { flexGrow: 1, paddingHorizontal: gutter, gap: 14 },
  // Full width, right up to the sheet's bottom edge (the green under the line carries on down).
  underGlow: { position: "absolute", left: 0, right: 0, top: 0, height: 320 },
  under: { flexGrow: 1, marginHorizontal: -gutter, paddingHorizontal: gutter, marginTop: -14, paddingTop: 14, gap: 14 },
  chip: { minHeight: 34, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: white(0.2), alignItems: "center", justifyContent: "center", maxWidth: 220 },
  chipOn: { backgroundColor: colors.cream, borderColor: colors.cream },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  chipTextOn: { color: colors.page },
  outcome: { fontFamily: fonts.bold, fontSize: 16, letterSpacing: 0.6, color: colors.cream },
  dropSmall: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.6, color: white(0.7) },
  dropArrow: { fontSize: 13 },
  dropTitle: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", maxWidth: "100%", paddingVertical: 4 },
  underlined: { textDecorationLine: "underline", textDecorationColor: colors.goldBright },
  menu: { marginTop: 4, borderRadius: radius.close, borderWidth: 1, borderColor: white(0.2), backgroundColor: colors.page, overflow: "hidden" },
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
  matchPrice: { fontFamily: fonts.bold, fontSize: 28, color: colors.page, fontVariant: ["tabular-nums"] },
  priceRow: { flexDirection: "row", alignItems: "baseline", gap: 10 },
  price: { fontFamily: fonts.bold, fontSize: 40, color: colors.cream, fontVariant: ["tabular-nums"] },
  change: { fontFamily: fonts.bold, fontSize: 16, fontVariant: ["tabular-nums"] },
  model: { fontFamily: fonts.semibold, fontSize: 13, color: white(0.7), fontVariant: ["tabular-nums"] },
  logTip: { fontFamily: fonts.regular, fontSize: 12, color: white(0.7), fontVariant: ["tabular-nums"] },
  tip: { fontFamily: fonts.regular, fontSize: 12, color: white(0.7), fontVariant: ["tabular-nums"] },
  endLabel: { position: "absolute", height: LABEL_H, justifyContent: "center" },
  endName: { fontFamily: fonts.semibold, fontSize: 11 },
  endPct: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 28, fontVariant: ["tabular-nums"] },
  coinTotal: { paddingRight: 4 },
  coinTotalText: { fontFamily: fonts.semibold, fontSize: 15, color: white(0.85), fontVariant: ["tabular-nums"] },
  coinTotalLabel: { color: colors.white },
  logOverlay: { flex: 1, backgroundColor: withAlpha(colors.black, 0.55), justifyContent: "center", alignItems: "center", padding: gutter },
  logBox: { width: "94%", height: "72%", gap: 12, padding: 20, borderRadius: radius.predict, backgroundColor: colors.page, borderWidth: 1, borderColor: white(0.12) },
  logRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  logRule: { borderTopWidth: 1, borderTopColor: white(0.08) },
  logName: { fontFamily: fonts.semibold, fontSize: 14, color: colors.white },
  logSide: { maxWidth: "40%", fontFamily: fonts.regular, fontSize: 13, color: colors.white },
  logCoins: { minWidth: 48, textAlign: "right", fontFamily: fonts.semibold, fontSize: 14, color: colors.white, fontVariant: ["tabular-nums"] },
  grid: { position: "absolute", left: 0, right: 0, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: white(0.12) },
  gridText: { position: "absolute", right: 0, top: -14, fontFamily: fonts.regular, fontSize: 11, color: white(0.62) },
  column: { position: "absolute", top: 0 },
  columnOn: { backgroundColor: white(0.06) },
  dot: { position: "absolute", width: 8, height: 8, borderRadius: 4 },
  axis: { position: "absolute", fontFamily: fonts.regular, fontSize: 11, color: white(0.62) },
  ranges: { flexDirection: "row", gap: 6, alignItems: "center" },
  rangeText: { fontFamily: fonts.semibold, fontSize: 13, color: white(0.7) },
  rangeTextOn: { color: colors.cream },
  rangeTabs: { flexDirection: "row", gap: 14, alignItems: "center" },
  rangeTab: { alignItems: "center", gap: 4, paddingTop: 4 },
  rangeLine: { alignSelf: "stretch", height: 2, borderRadius: 1, backgroundColor: "transparent" },
  rangeLineOn: { backgroundColor: colors.goldBright },
  toggle: { flexDirection: "row", padding: 2, borderRadius: radius.pill, borderWidth: 1, borderColor: white(0.2) },
  toggleItem: { minWidth: 34, height: 26, paddingHorizontal: 10, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  toggleOn: { backgroundColor: colors.cream },
  toggleText: { fontFamily: fonts.semibold, fontSize: 12, color: white(0.7) },
  toggleTextOn: { color: colors.page },
  range: { minWidth: 40, paddingHorizontal: 8, height: 24, borderRadius: radius.pill, borderWidth: 1, borderColor: white(0.18), alignItems: "center", justifyContent: "center" }, // small time pills (owner 2026-12-04)
  // A frosted tile in the green glow (owner 2026-12-21); the tile draws the edge.
  list: { gap: 2, paddingTop: 8, paddingBottom: 6, paddingHorizontal: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 46 },
  rowName: { flex: 1, fontFamily: fonts.bold, fontSize: 13, color: colors.cream },
  rowVolume: { width: 56, textAlign: "right", fontFamily: fonts.semibold, fontSize: 14, color: white(0.75), fontVariant: ["tabular-nums"] },
  headRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 4 },
  head: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.6, color: white(0.7), textAlign: "right" },
  // Team Head to Head (owner 2026-12-22, Kalshi look): price boxes with the line on top, the price under it.
  h2hHead: { width: 66, textAlign: "center" },
  h2hRow: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 50 },
  h2hName: { fontSize: 15, textAlign: "left" },
  h2hTieRow: { minHeight: 44 },
  h2hTieName: { color: white(0.7), fontSize: 12 },
  // A decided bet: the winning box lit up, the rest dimmed.
  h2hCellWon: { backgroundColor: withAlpha(UP, 0.16), borderColor: UP },
  h2hCellLost: { opacity: 0.4 },
  h2hCell: { width: 66, minHeight: 40, borderRadius: radius.close, borderWidth: 1, borderColor: white(0.16), backgroundColor: white(0.05), alignItems: "center", justifyContent: "center", paddingHorizontal: 4, gap: 1 },
  h2hCellEmpty: { borderColor: "transparent", backgroundColor: "transparent" },
  h2hLine: { fontFamily: fonts.semibold, fontSize: 12, color: white(0.7), fontVariant: ["tabular-nums"] },
  h2hPrice: { fontFamily: fonts.bold, fontSize: 15, color: UP, fontVariant: ["tabular-nums"] },
  // Spread / Points Total straight on the background: name, the bet in words, the wheel, Yes | No.
  h2hSection: { gap: 8 },
  partRow: { minHeight: 46, flexDirection: "row", alignItems: "center", gap: 10 },
  chartNote: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.8, color: colors.goldBright, textTransform: "uppercase" },
  backLines: { alignSelf: "flex-start", minHeight: 30, justifyContent: "center" },
  backLinesText: { fontFamily: fonts.bold, fontSize: 14, color: colors.goldBright },
  h2hWords: { fontFamily: fonts.semibold, fontSize: 17, color: colors.cream, textAlign: "center" },
  h2hTeams: { flexDirection: "row", justifyContent: "center", gap: 28 },
  h2hTeamTab: { alignItems: "center", gap: 5, minHeight: 34, paddingTop: 4, maxWidth: "45%" },
  h2hTeamText: { fontFamily: fonts.semibold, fontSize: 15, color: white(0.7) },
  h2hTeamTextOn: { fontFamily: fonts.bold, color: colors.cream },
  h2hSide: { flex: 1, minHeight: 50, borderRadius: radius.control, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  h2hYes: { backgroundColor: "#2f8f55" },
  h2hNo: { backgroundColor: "#b8463f" },
  h2hSideWord: { fontFamily: fonts.bold, fontSize: 15, color: colors.white },
  h2hSidePrice: { fontFamily: fonts.bold, fontSize: 16, color: colors.white, fontVariant: ["tabular-nums"] },
  h2hBoxTitle: { fontFamily: fonts.bold, fontSize: 13, letterSpacing: 0.8, color: colors.goldBright, textTransform: "uppercase" },
  h2hPair: { flexDirection: "row", gap: 16 },
  // Trip, Day, Round (owner 2026-12-24): plain words, the picked one bold with a gold line; then a row per day / round.
  periodTabs: { flexDirection: "row", gap: 26, alignItems: "center" },
  periodTab: { alignItems: "center", gap: 5, paddingTop: 4, minHeight: 36 },
  periodTabText: { fontFamily: fonts.semibold, fontSize: 16, color: white(0.7) },
  periodTabTextOn: { fontFamily: fonts.bold, color: colors.cream },
  periodRule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: white(0.12) },
  periodRow: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10 },
  periodDone: { opacity: 0.62 },
  periodName: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  periodTag: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: white(0.7) },
  periodOpen: { paddingBottom: 14 },
  // Solid boxes with just the price (owner 2026-12-04: no words): Yes green, No red.
  yesButton: { width: 74, height: 38, borderRadius: 9, backgroundColor: "#2f8f55", alignItems: "center", justifyContent: "center" },
  yesText: { fontFamily: fonts.bold, fontSize: 14, color: colors.white, fontVariant: ["tabular-nums"] },
  noButton: { width: 74, height: 38, borderRadius: 9, backgroundColor: "#b8463f", alignItems: "center", justifyContent: "center" },
  noText: { fontFamily: fonts.bold, fontSize: 14, color: colors.white, fontVariant: ["tabular-nums"] },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
